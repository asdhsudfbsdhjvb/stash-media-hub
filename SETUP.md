# Stash - Setup Guide

## Quick Start

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your **Project URL** and **Anon Key** from Settings > API
3. Note your **Service Role Key** from Settings > API

### 2. Run the Database Schema
1. In Supabase dashboard, go to SQL Editor
2. Copy the contents of `supabase-schema.sql`
3. Run the SQL

### 3. Set Up Backblaze B2 (Free, No Credit Card)
1. Go to [backblaze.com/b2](https://www.backblaze.com/b2/cloud-storage) and sign up (free)
2. Go to **Buckets** > **Create a Bucket**
3. Name it `stash-media`, set to **Private** (files are accessed via secure signed URLs)
4. Go to **Application Keys** > **Add a New Application Key**
5. Name it `stash-app`, give it **Read and Write** access to the bucket
6. Note your **Key ID** and **Application Key**

### 4. Configure Environment Variables
1. Copy `.env.local.example` to `.env.local`
2. Fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

B2_KEY_ID=your_b2_key_id
B2_APP_KEY=your_b2_app_key
B2_BUCKET_NAME=stash-media
B2_PUBLIC_URL=https://f004.backblazeb2.com/file/stash-media

ACCESS_PASSWORD=Kingcake2242012!
ENCRYPTION_PASSWORD=Kingcake2242012!
```

### 5. Run the App

```bash
# Install dependencies
npm install

# Development
npm run dev

# Production build
npm run build
npm start
```

### 6. Deploy to Vercel
1. Push to GitHub
2. Connect to [Vercel](https://vercel.com)
3. Add environment variables in Vercel dashboard
4. Deploy

## Features

### Media Theatre
- **Video Player**: MP4, MKV, WebM - with keyboard shortcuts (Space=play, arrows=seek, F=fullscreen, M=mute)
- **Audio Player**: MP3, WAV, FLAC, AAC - with progress tracking
- **EPUB Reader**: E-books with page navigation, font size adjustment, dark/light mode

### Media Tracker
- Status tracking: Want to Watch, In Progress, Finished, Dropped, On Hold
- Progress tracking with cross-device sync
- Completion statistics and charts

### Security System
- Password gate with 3-attempt limit
- Automatic permanent ban after max attempts
- Self-unban with master password
- Admin panel for ban management
- IP and fingerprint tracking

### Storage Management
- 3-tier redundancy: Cloud (B2) + Local (IndexedDB) + Export (ZIP)
- AES-256 encryption for local storage
- SHA-256 integrity verification
- Storage monitoring with warnings at 75% and 90%
- Smart cleanup suggestions based on priority
- Priority tags: Critical, Important, Expendable
- Archive lock to prevent auto-deletion

### Offline Support
- PWA installable on mobile and desktop
- Service worker for caching
- Auto-sync when back online
- Offline indicator

### Admin Panel
- View and manage bans
- Storage usage dashboard
- Violation history
- Data export as encrypted ZIP

## File Structure

```
src/
├── app/
│   ├── page.tsx              # Password gate
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Global styles
│   ├── library/
│   │   ├── page.tsx          # Media library
│   │   └── [id]/page.tsx     # Media detail + player
│   ├── tracker/page.tsx      # Tracking dashboard
│   └── admin/page.tsx        # Admin panel
├── components/
│   ├── MediaCard.tsx          # Media card component
│   ├── SearchBar.tsx          # Search and filter
│   ├── OfflineIndicator.tsx   # Online/offline status
│   ├── StorageMonitor.tsx     # Storage usage display
│   ├── players/
│   │   ├── VideoPlayer.tsx    # Video player
│   │   ├── AudioPlayer.tsx    # Audio player
│   │   └── EpubReader.tsx     # EPUB reader
│   └── ui/                    # UI components
├── lib/
│   ├── supabase.ts           # Supabase client
│   ├── r2.ts                 # Backblaze B2 client
│   ├── crypto.ts             # AES-256 encryption
│   ├── local-store.ts        # IndexedDB + OPFS
│   ├── storage-manager.ts    # Storage limits + cleanup
│   ├── sync-engine.ts        # Cloud ↔ local sync
│   ├── security.ts           # Violation tracking
│   ├── types.ts              # TypeScript types
│   ├── constants.ts          # App constants
│   └── utils.ts              # Utility functions
└── store/
    └── useStore.ts           # Zustand state management
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space / K | Play / Pause |
| Left Arrow | Seek backward 10s |
| Right Arrow | Seek forward 10s |
| Up Arrow | Volume up |
| Down Arrow | Volume down |
| F | Toggle fullscreen |
| M | Toggle mute |
| Escape | Close player |
| PageDown | Next page (EPUB) |
| PageUp | Previous page (EPUB) |

## Storage Limits (All Free)

| Service | Free Limit | Credit Card Required |
|---------|-----------|---------------------|
| Supabase DB | 1 GB | No |
| Backblaze B2 | 10 GB | No |
| Vercel Bandwidth | 100 GB/month | No |
| IndexedDB | ~50% disk space | No |

## Security

- Password: `Kingcake2242012!` (change in `.env.local`)
- Encryption: AES-256-GCM with PBKDF2 key derivation (600,000 iterations)
- Hashing: SHA-256 for file integrity
- Ban system: 3 failed attempts = permanent ban
- Self-unban: Available with master password
