# TillThen — Shared Countdowns for Two (iOS)

A warm, minimalist iOS app built with **Expo (React Native)** and **Supabase** so you and your girlfriend can create, share, and watch live countdowns together. Built to be developed from Windows and run on iPhones using **Expo Go** or cloud iOS builds via **EAS**.

---

## Features

- **Private Invite Code & Magic Link Pairing** — Strictly capped at **2 people** per space. One person creates a space and shares a 6-character code (e.g., `A7K9MP`) or magic link (`tillthen://join/A7K9MP`) via the native iOS Share Sheet.
- **Instant Real-Time Sync** — Powered by Supabase Realtime + Row Level Security (RLS). Adding, editing, pinning, or deleting a countdown updates both iPhones automatically.
- **Anonymous Auth (Zero Friction)** — No passwords or email confirmation loops required to pair.
- **Live Ticking Countdowns** — Featured hero card with live `HRS : MIN : SEC` ticker, 8 curated gradient themes, emoji picker, all-day or exact date/time events, optional notes, and creator attribution.
- **Past Memories Archive** — Events automatically move to **Memories** once they pass, showing how many days ago they happened.
- **Light & Dark Mode** — Warm linen palette in light mode, deep espresso charcoal in dark mode.
- **Built-in Demo Mode** — Runs immediately out of the box with local sample countdowns before you even connect Supabase.

---

## 1. Run Immediately on Your iPhone (From Windows)

1. Install **Expo Go** from the App Store on your iPhone (and your girlfriend's).
2. Make sure your PC and iPhone are on the same Wi-Fi (or use `--tunnel` if on different networks).
3. Start the dev server:

```powershell
cd C:\Users\sathv\.gemini\antigravity\scratch\till-then
npm start
```

4. Scan the QR code shown in the terminal using the iPhone Camera app — it opens **TillThen** directly in Expo Go!

> Tip: If your Wi-Fi blocks local connections, run `npx expo start --tunnel`.

---

## 2. Connect Supabase for Live Sync Between Both Phones

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
   - Creates `spaces`, `space_members`, and `countdowns` tables
   - Enables Row Level Security (RLS) so only the 2 paired users can read/write
   - Adds atomic RPC functions enforcing the 2-person limit
   - Enables Supabase Realtime publications
3. Open **Authentication → Providers → Anonymous Sign-Ins** and toggle **Enable**.
4. Copy `.env.example` to `.env` and fill in your credentials from **Project Settings → API**:

```powershell
Copy-Item .env.example .env
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

5. Restart Expo (`npm start`) — the `Demo Mode` badge disappears and both phones sync live!

---

## 3. Run 24/7 With Your Laptop Off (Free!)

Your Supabase database already lives in the cloud 24/7. To make the app itself reachable anytime with your laptop closed, you have **both** free options preconfigured:

### Option A — iPhone Home Screen Web App (PWA) *(Recommended)*

1. Build the production web app (includes iPhone Home Screen icon, full-screen standalone mode, and `https://.../?code=CODE` magic links):
   ```powershell
   npm run build:web
   ```
2. Deploy `dist/` for free on **Vercel** or **Netlify** (both [vercel.json](./vercel.json) and [netlify.toml](./netlify.toml) are already configured!):
   - **Quickest with Vercel CLI:**
     ```powershell
     npx vercel --prod
     ```
     *(Add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel Project Settings → Environment Variables.)*
   - **Or Netlify Drop / GitHub:** Connect the folder/repo on Netlify — it uses `npm run build:web` and publishes `dist/`.
3. On both iPhones, open your live URL in **Safari → Share → Add to Home Screen**.

### Option B — Expo Go 24/7 via EAS Update

Publish the JS bundle to Expo's cloud so you can open it in Expo Go anytime without `npm start`:

```powershell
npm install -g eas-cli
eas login
eas init
eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://YOUR-PROJECT-REF.supabase.co" --environment preview --visibility plaintext
eas env:create --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "sb_publishable_..." --environment preview --visibility plaintext
eas update --branch preview --message "Initial release"
```

*(Note: After running `eas init`, run `eas update:configure` once if prompted to add your `projectId` and `updates.url` to `app.json`.)*

---

## 4. Build a Standalone iOS App / TestFlight (Optional)

Requires an Apple Developer Program account (\$99/yr), built in the cloud with no Mac needed:

```powershell
eas build --platform ios --profile production
eas submit --platform ios --latest
```

---

## Project Structure

```text
till-then/
├── App.tsx                        # Session bootstrap, magic link listener, Realtime sync
├── app.json                       # Expo config (tillthen:// URL scheme, iOS metadata)
├── eas.json                       # Cloud iOS build profiles
├── .env.example                   # Supabase environment variables template
├── supabase/
│   └── schema.sql                 # Database tables, RLS policies, RPCs, Realtime setup
└── src/
    ├── types.ts                   # Shared TypeScript interfaces
    ├── lib/supabase.ts            # Supabase client + Demo Mode detection
    ├── hooks/
    │   ├── useNow.ts              # Live 1s ticker that pauses in background
    │   └── useTheme.ts            # Automatic light/dark surface palette
    ├── theme/palettes.ts          # 8 curated countdown gradients & emoji presets
    ├── utils/
    │   ├── invite.ts              # 6-char invite codes & deep link parsing
    │   └── time.ts                # Countdown math, formatting & share messages
    ├── services/
    │   ├── countdownService.ts    # Unified Supabase + Demo API & Realtime subscription
    │   └── demoStore.ts           # Local AsyncStorage persistence for Demo Mode
    ├── components/
    │   ├── HeroCountdownCard.tsx  # Featured gradient hero card with live ticker
    │   ├── CountdownRowCard.tsx   # Compact list card for Upcoming & Memories
    │   ├── CountdownEditorModal.tsx # Add/edit modal with live preview & date picker
    │   ├── CountdownDetailModal.tsx # Full-screen gradient detail view & share action
    │   └── SettingsModal.tsx      # Space name, members, invite code & magic link card
    └── screens/
        ├── PairingScreen.tsx      # Create Space / Join with Invite Code onboarding
        └── HomeScreen.tsx         # Main countdown dashboard
```
