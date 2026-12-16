# Zenith Journal

A full-stack personal journaling app built with **React (Vite)**, **Node.js (Express)**, and **PostgreSQL (Prisma ORM)**.

## Features

- **User Authentication:** Sign up and log in with JWT authentication and `bcryptjs` password hashing.
- **Rich Markdown Editor:** Write entries with formatting shortcuts, live Markdown preview, word count, and reading-time estimates.
- **Timeline & Calendar Views:** Browse entries chronologically or jump to any date on a monthly calendar with mood indicators.
- **Search & Filtering:** Filter entries by keyword, mood, category, tag, or favorites, and sort newest/oldest.
- **Writing Streaks & Insights:** Track current/longest journaling streaks, total words, favorites, and mood distribution.
- **Light & Dark Theme:** Responsive layout for desktop and mobile with in-app modals.

## Tech Stack

- **Frontend (`client/`):** React 18, Vite 5, Lucide Icons, custom CSS variables
- **Backend (`server/`):** Node.js, Express 4, Prisma ORM 5, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Database:** PostgreSQL

## Project Structure

```text
Journal/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # Navbar, AuthModal, RichEditor, CalendarView, EntryCard, StatsModal, ConfirmModal
│   │   ├── context/        # AuthProvider & useAuth hook
│   │   ├── services/       # API client (supports VITE_API_URL)
│   │   └── utils/          # Markdown renderer & mood definitions
│   └── vite.config.js      # Dev proxy (/api -> http://localhost:5000)
└── server/                 # Express + Prisma backend
    ├── prisma/
    │   └── schema.prisma   # User & Entry models
    └── src/
        ├── middleware/     # JWT auth middleware
        └── routes/         # /api/auth, /api/entries, /api/stats
```

---

## Run Locally

### Prerequisites
- Node.js 18+ (or 20+/24+)
- PostgreSQL (local install or a hosted Postgres URL such as Neon/Supabase)

### 1. Configure & Start the Backend
```powershell
cd server
npm install
copy .env.example .env
```

Edit `server/.env` with your PostgreSQL connection string and a JWT secret:
```env
PORT=5000
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/journaldb?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
CLIENT_URL="http://localhost:5173"
```

Push the Prisma schema and start the backend:
```powershell
npx prisma generate
npx prisma db push
npm run dev
```
Check `http://localhost:5000/api/health` — it should return `"database": "connected"`.

### 2. Start the Frontend
In a second terminal:
```powershell
cd client
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

---

## Host for Free (GitHub + Neon + Render + Cloudflare Pages / Vercel)

### Step 1: Push Your Code to GitHub
Create an **empty** repository on GitHub, then from the `Journal` root folder run:
```powershell
git config user.name "Your Name"
git config user.email "your-email@example.com"
git commit -m "Initial commit: Zenith Journal"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

### Step 2: Create a Free PostgreSQL Database on Neon
1. Sign up at [neon.tech](https://neon.tech) and create a new project.
2. Copy the **Connection String** (e.g., `postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require`).
   > Avoid Render's free PostgreSQL for long-term hosting because it expires after 30 days.

### Step 3: Deploy the Backend (`server/`) on Render
1. Sign up at [render.com](https://render.com) and click **New + → Web Service**.
2. Connect your GitHub repository and configure:
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npx prisma generate && npx prisma db push`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
3. Add **Environment Variables**:
   - `DATABASE_URL`: your Neon PostgreSQL connection string
   - `JWT_SECRET`: a long random secret string (32+ characters)
   - `CLIENT_URL`: temporary placeholder for now (you will update it in Step 5 once your frontend URL is created)
4. Deploy and wait until `https://YOUR-BACKEND.onrender.com/api/health` returns `"database": "connected"`.

### Step 4: Deploy the Frontend (`client/`) on Cloudflare Pages (or Vercel)

#### Option A: Cloudflare Pages (Unlimited static bandwidth)
1. Go to [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select your repo and configure:
   - **Root directory (Path):** `client`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add an **Environment Variable** (for Production & Preview):
   - `VITE_API_URL`: `https://YOUR-BACKEND.onrender.com/api` *(include `/api` with no trailing slash)*
4. Deploy and copy your live frontend URL (e.g., `https://zenith-journal.pages.dev`).

#### Option B: Vercel (Hobby tier — personal/non-commercial projects)
1. Import your GitHub repo at [vercel.com](https://vercel.com).
2. Set **Root Directory** to `client` (Framework Preset: **Vite**).
3. Add **Environment Variable**:
   - `VITE_API_URL`: `https://YOUR-BACKEND.onrender.com/api`
4. Deploy and copy your live frontend URL (e.g., `https://zenith-journal.vercel.app`).

### Step 5: Connect CORS on the Backend
1. Go back to your **Render** Web Service → **Environment**.
2. Set `CLIENT_URL` to your exact frontend URL **without a trailing slash**, for example:
   ```env
   CLIENT_URL=https://zenith-journal.pages.dev
   ```
3. Save and redeploy the Render service so Express CORS accepts requests from your live frontend.

> **Note on free-tier cold starts:** Render's free web service spins down after 15 minutes of inactivity, so the first request after idle takes ~30–50 seconds to wake up.
