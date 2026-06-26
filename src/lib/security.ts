import { getSupabase } from "./supabase";
import { ACCESS_PASSWORD, MAX_PASSWORD_ATTEMPTS } from "./constants";
import { generateFingerprint, hash } from "./crypto";
import { getSetting, setSetting } from "./local-store";
import type { Violation, ViolationType } from "./types";

interface AttemptRecord {
  count: number;
  firstAttempt: string;
  lastAttempt: string;
}

export async function checkPassword(input: string): Promise<{
  success: boolean;
  reason?: string;
  banned?: boolean;
}> {
  const supabase = getSupabase();
  const ip = await getClientIp();
  const fingerprint = generateFingerprint();

  const isBanned = await checkBanStatus(ip, fingerprint);
  if (isBanned) {
    return {
      success: false,
      reason: "This device has been permanently banned.",
      banned: true,
    };
  }

  const attempts = await getAttemptCount(ip);
  if (attempts >= MAX_PASSWORD_ATTEMPTS) {
    await createViolation("rate_limit", ip, fingerprint, "Max attempts exceeded");
    await banDevice(ip, fingerprint);
    return {
      success: false,
      reason: "Too many failed attempts. Device has been permanently banned.",
      banned: true,
    };
  }

  if (input === ACCESS_PASSWORD) {
    await clearAttempts(ip);
    return { success: true };
  }

  await incrementAttempts(ip);
  await createViolation("wrong_password", ip, fingerprint, "Wrong password entered");

  const remaining = MAX_PASSWORD_ATTEMPTS - (attempts + 1);
  return {
    success: false,
    reason: `Wrong password. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining before permanent ban.`,
  };
}

export async function adminUnban(
  adminPassword: string,
  targetIp?: string,
  targetFingerprint?: string
): Promise<{ success: boolean; message: string }> {
  if (adminPassword !== ACCESS_PASSWORD) {
    return { success: false, message: "Invalid admin password." };
  }

  const supabase = getSupabase();

  let query = supabase.from("violations").update({
    resolved_at: new Date().toISOString(),
    resolved_by: "admin",
  }).eq("is_banned", true);

  if (targetIp) {
    query = query.eq("ip", targetIp);
  }
  if (targetFingerprint) {
    query = query.eq("fingerprint", targetFingerprint);
  }

  const { error } = await query;

  if (error) {
    return { success: false, message: "Failed to unban: " + error.message };
  }

  return { success: true, message: "Device unbanned successfully." };
}

export async function selfUnban(
  password: string
): Promise<{ success: boolean; message: string }> {
  if (password !== ACCESS_PASSWORD) {
    return { success: false, message: "Invalid password." };
  }

  const ip = await getClientIp();
  const fingerprint = generateFingerprint();
  const supabase = getSupabase();

  const { data: violations } = await supabase
    .from("violations")
    .select("*")
    .eq("is_banned", true)
    .eq("ip", ip)
    .eq("fingerprint", fingerprint);

  if (!violations || violations.length === 0) {
    return { success: false, message: "No active ban found for this device." };
  }

  const { error } = await supabase
    .from("violations")
    .update({
      resolved_at: new Date().toISOString(),
      resolved_by: "self_unban",
    })
    .eq("is_banned", true)
    .eq("ip", ip)
    .eq("fingerprint", fingerprint);

  if (error) {
    return { success: false, message: "Failed to unban: " + error.message };
  }

  await clearAttempts(ip);

  return {
    success: true,
    message: "Self-unban successful. You may now access the app.",
  };
}

export async function getViolations(): Promise<Violation[]> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("violations")
    .select("*")
    .order("created_at", { ascending: false });
  return data || [];
}

export async function getActiveBans(): Promise<Violation[]> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("violations")
    .select("*")
    .eq("is_banned", true)
    .is("resolved_at", null)
    .order("created_at", { ascending: false });
  return data || [];
}

async function checkBanStatus(ip: string, fingerprint: string): Promise<boolean> {
  const supabase = getSupabase();
  const { data } = await supabase
    .from("violations")
    .select("id")
    .eq("is_banned", true)
    .is("resolved_at", null)
    .or(`ip.eq.${ip},fingerprint.eq.${fingerprint}`)
    .limit(1);

  return (data?.length ?? 0) > 0;
}

async function createViolation(
  type: ViolationType,
  ip: string,
  fingerprint: string,
  details?: string
): Promise<void> {
  const supabase = getSupabase();
  await supabase.from("violations").insert({
    type,
    ip,
    fingerprint,
    details,
    is_banned: false,
  });
}

async function banDevice(ip: string, fingerprint: string): Promise<void> {
  const supabase = getSupabase();
  await supabase.from("violations").insert({
    type: "rate_limit",
    ip,
    fingerprint,
    details: "Device permanently banned after max failed attempts",
    is_banned: true,
  });
}

async function getAttemptCount(ip: string): Promise<number> {
  const record = await getSetting<AttemptRecord>(`attempts_${ip}`);
  if (!record) return 0;

  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  if (new Date(record.firstAttempt).getTime() < oneHourAgo) {
    await clearAttempts(ip);
    return 0;
  }

  return record.count;
}

async function incrementAttempts(ip: string): Promise<void> {
  const record = await getSetting<AttemptRecord>(`attempts_${ip}`);
  const now = new Date().toISOString();

  await setSetting<AttemptRecord>(`attempts_${ip}`, {
    count: (record?.count || 0) + 1,
    firstAttempt: record?.firstAttempt || now,
    lastAttempt: now,
  });
}

async function clearAttempts(ip: string): Promise<void> {
  await setSetting(`attempts_${ip}`, null);
}

async function getClientIp(): Promise<string> {
  try {
    const res = await fetch("https://api.ipify.org?format=json");
    const data = await res.json();
    return data.ip || "unknown";
  } catch {
    return "unknown";
  }
}
