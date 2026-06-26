-- ============================================
-- Stash Database Schema for Supabase
-- Run this in the Supabase SQL Editor
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- Media Items Table
-- ============================================
CREATE TABLE IF NOT EXISTS media_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('video', 'audio', 'epub', 'audiobook', 'other')),
  file_url TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  file_hash TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  storage_tier TEXT NOT NULL DEFAULT 'cloud' CHECK (storage_tier IN ('cloud', 'local', 'both')),
  priority TEXT NOT NULL DEFAULT 'important' CHECK (priority IN ('critical', 'important', 'expendable')),
  archive_locked BOOLEAN DEFAULT FALSE,
  cover_url TEXT,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- User Media Tracking Table
-- ============================================
CREATE TABLE IF NOT EXISTS user_media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  media_id UUID NOT NULL REFERENCES media_items(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'want_to_finish' CHECK (status IN ('want_to_finish', 'in_progress', 'finished', 'dropped', 'on_hold')),
  progress REAL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  current_position REAL DEFAULT 0,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  notes TEXT,
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  last_accessed TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, media_id)
);

-- ============================================
-- Violations Table (Security)
-- ============================================
CREATE TABLE IF NOT EXISTS violations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ip TEXT NOT NULL,
  fingerprint TEXT,
  type TEXT NOT NULL CHECK (type IN ('wrong_password', 'unauthorized_access', 'rate_limit', 'tampering')),
  details TEXT,
  is_banned BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Storage Usage Tracking
-- ============================================
CREATE TABLE IF NOT EXISTS storage_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tier TEXT NOT NULL CHECK (tier IN ('supabase', 'b2', 'local')),
  used_bytes BIGINT NOT NULL DEFAULT 0,
  limit_bytes BIGINT NOT NULL,
  last_checked_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Backup History
-- ============================================
CREATE TABLE IF NOT EXISTS backup_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('auto', 'manual', 'export')),
  file_count INTEGER NOT NULL DEFAULT 0,
  total_bytes BIGINT NOT NULL DEFAULT 0,
  backup_path TEXT,
  integrity_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Indexes
-- ============================================
CREATE INDEX IF NOT EXISTS idx_media_items_type ON media_items(type);
CREATE INDEX IF NOT EXISTS idx_media_items_priority ON media_items(priority);
CREATE INDEX IF NOT EXISTS idx_media_items_created ON media_items(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_media_user ON user_media(user_id);
CREATE INDEX IF NOT EXISTS idx_user_media_media ON user_media(media_id);
CREATE INDEX IF NOT EXISTS idx_user_media_status ON user_media(status);
CREATE INDEX IF NOT EXISTS idx_user_media_last_accessed ON user_media(last_accessed DESC);

CREATE INDEX IF NOT EXISTS idx_violations_ip ON violations(ip);
CREATE INDEX IF NOT EXISTS idx_violations_banned ON violations(is_banned) WHERE is_banned = TRUE;

-- ============================================
-- RLS Policies (Row Level Security)
-- ============================================
ALTER TABLE media_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE backup_history ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read media_items
CREATE POLICY "Allow authenticated read media_items" ON media_items
  FOR SELECT TO authenticated USING (true);

-- Allow authenticated users to insert/update/delete media_items
CREATE POLICY "Allow authenticated manage media_items" ON media_items
  FOR ALL TO authenticated USING (true);

-- Allow users to manage their own user_media records
CREATE POLICY "Users can manage own user_media" ON user_media
  FOR ALL TO authenticated USING (auth.uid() = user_id);

-- Allow service role to manage violations
CREATE POLICY "Service role manages violations" ON violations
  FOR ALL TO service_role USING (true);

-- Allow authenticated to read violations (for admin)
CREATE POLICY "Authenticated can read violations" ON violations
  FOR SELECT TO authenticated USING (true);

-- Allow service role to manage storage_usage
CREATE POLICY "Service role manages storage_usage" ON storage_usage
  FOR ALL TO service_role USING (true);

-- Allow authenticated to read storage_usage
CREATE POLICY "Authenticated can read storage_usage" ON storage_usage
  FOR SELECT TO authenticated USING (true);

-- Allow service role to manage backup_history
CREATE POLICY "Service role manages backup_history" ON backup_history
  FOR ALL TO service_role USING (true);

-- Allow authenticated to read backup_history
CREATE POLICY "Authenticated can read backup_history" ON backup_history
  FOR SELECT TO authenticated USING (true);

-- ============================================
-- Updated_at Trigger
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_media_items_updated_at
  BEFORE UPDATE ON media_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_media_updated_at
  BEFORE UPDATE ON user_media
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Insert Default Storage Limits
-- ============================================
INSERT INTO storage_usage (tier, used_bytes, limit_bytes) VALUES
  ('b2', 0, 10737418240),  -- 10GB B2 free tier
  ('supabase', 0, 1073741824)  -- 1GB Supabase free tier
ON CONFLICT DO NOTHING;
