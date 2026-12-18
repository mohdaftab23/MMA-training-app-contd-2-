# FightLab – Your Personal MMA Coach

## Live Website

[Open FightLab – Your Personal MMA Coach](https://fightlab-your-personal-mma-coach-1036071513125.asia-east1.run.app/)

FightLab is a personal, safety-conscious MMA training web application built with **React, TypeScript, Tailwind CSS, Vite, Recharts, Zod, IndexedDB**, and the official **`@google/genai`** SDK running strictly server-side.

It is designed for complete beginners training at home with minimal equipment (exercise mat + skipping rope), prioritizing **Muay Thai, boxing, kickboxing, and MMA striking fundamentals**, paired with **wrestling stance, level changes, and solo grappling foundations**.

## Key Features

- **Personalized Dashboard (`Today's Mission`)**: Shows only real saved user data — zero fake history or fabricated achievements.
- **Adaptive 7-Day Training Planner**: Varied intensity across Monday–Saturday with Sunday automatically reserved for active recovery. Supports duration adjustments (`30 / 45 / 60 min`) and AI regeneration.
- **Automatic Difficulty Adaptation**: Adjusts challenge gradually based on real completion, fatigue, difficulty ratings, and pain flags — never increases difficulty solely because of a streak.
- **Visual Exercise Library (25+ Articulated SVG Animations)**: Play, pause, replay, slow motion (`0.45×`), and step-by-step phase scrubbing with cues, breathing, mistakes, safety warnings, and BJJ/Judo/Self-Defence guides.
- **Focused Workout Session Mode**: Live elapsed/rest timers, set & rep controls, spoken cues, mid-session auto-persistence (survives refresh), and post-workout feedback.
- **AI MMA Coach (Text + Voice Push-to-Talk + Striking Video Form Analysis)**:
  - Context-aware multi-turn chat powered by server-side Gemini (`@google/genai` Interactions API).
  - Explicit push-to-talk speech recognition and text-to-speech playback with graceful text fallback.
  - Client-side keyframe extraction for uploaded workout videos (`MP4 / WebM / MOV`) with structured striking form critique.
- **Safety-First Local Sparring Partner Finder**: Create a local Partner Profile Card, share/verify `FIGHTLAB-PARTNER:` invite codes securely (zero fake strangers), and complete mandatory supervised-gym pre-meeting safety checklists.
- **Progress Tracking & Gamification**: Weekly/monthly Recharts visualizations clearly separating measured metrics from self-reported skill ratings, plus Levels 1–5 and earned badges.
- **Nutrition & Recovery**: Hydration tracker, sleep log, and balanced everyday nutrition guidance supporting commonly available Indian foods.
- **Local-First Persistence**: All user data lives in IndexedDB inside your browser with JSON export, import, and delete-all reset.

---

## 1. Local Setup

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Install & Run
```bash
npm install
cp .env.example .env.local
```

Edit `.env.local` and set your server-side key:
```env
GEMINI_API_KEY=your_real_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash
PORT=3000
```

Start the development server (serves both the React frontend and `/api/*` endpoints on port 3000):
```bash
npm run dev
```

Open `http://localhost:3000`.

---

## 2. Gemini API Key Security

- `GEMINI_API_KEY` and `GEMINI_MODEL` are read and validated **strictly on the server** inside `server/geminiConfig.ts` (shared by AI Coach, Training Plan, Nutrition, and Video Analysis).
- Never place your API key in frontend code, HTML, `VITE_*` variables, or browser storage.
- `.env.local` is ignored by `.gitignore`. Only `.env.example` (with placeholders) belongs in Git.
- If `GEMINI_API_KEY` is missing, FightLab remains fully usable locally (plans, animations, timers, logs, checklists) and clearly notes how to enable AI features.

---

## 3. Run Checks & Build

```bash
# Unit tests for training progression & adaptation logic
npx --yes tsx --test src/lib/progression.test.ts

# TypeScript check
npm run lint

# Production build
npm run build
```

---

## 4. Push to GitHub

1. Initialize Git (if not already initialized):
   ```bash
   git init
   git add .
   git commit -m "Initial FightLab MVP"
   ```
2. Create a new GitHub repository and push:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```
3. Double-check `.env.local` is **not** committed.

---

## 5. Deploy to Vercel

1. Sign in to [Vercel](https://vercel.com/) and click **Add New → Project**.
2. Import your GitHub repository.
3. Keep the detected Vite build settings (`Build Command`: `npm run build`, `Output Directory`: `dist`). `vercel.json` routes `/api/*` requests to the included serverless handlers in `/api`.
4. Open **Project Settings → Environment Variables** and add:
   - `GEMINI_API_KEY` = your Gemini API key (mark as Secret / Production & Preview)
   - `GEMINI_MODEL` = `gemini-3.8-flash` (optional — defaults to `gemini-3.8-flash`)
5. Click **Deploy**.

---

## 6. Troubleshooting

- **AI Coach says `GEMINI_API_KEY is not configured`**: Confirm the key is set in `.env.local` (restart `npm run dev`) or in Vercel Environment Variables (trigger a redeploy).
- **AI Coach says `GEMINI_MODEL appears to contain a secret key/token`**: Make sure your API key is ONLY in `GEMINI_API_KEY` and `GEMINI_MODEL` is set to `gemini-3.8-flash` (or left unset), then redeploy.
- **Voice mic button unavailable**: Some browsers block Web Speech recognition or require HTTPS. FightLab automatically provides full text-chat fallback.
- **Video upload fails frame extraction**: Keep clips under 40 MB (10–30s MP4 or WebM works best) filmed in good lighting.
- **Data missing after switching devices**: IndexedDB is browser/device-local. Use **Settings → Export My Data (JSON)** and **Import Backup** to move your history.

---

## Safety Disclaimer

FightLab is an educational training companion, not a substitute for qualified coaching or medical advice. Never engage in unsupervised sparring, punch hard surfaces, practice throws/submissions alone, or train through pain or dizziness. Always seek supervised in-person coaching before amateur competition.
