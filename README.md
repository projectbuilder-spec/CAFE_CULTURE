# Cafe Culture – Bites n Brews (Shivamogga)

Full-stack restaurant website, bilingual digital menu (`English | ಕನ್ನಡ`), WhatsApp ordering platform, table reservation system, and admin dashboard for **Cafe Culture – Bites n Brews**, Vinoba Nagara, Shivamogga.

## Running Locally

### 1. Start the Backend API (Port 4000)
```powershell
cd server
npm.cmd run dev
```

### 2. Start the Frontend (Port 5173)
```powershell
cd client
npm.cmd run dev
```

## Deploying Publicly (Render + Vercel)

1. Push this repository to GitHub.
2. **Backend (Render):** Deploy `server/` using `render.yaml` (https://dashboard.render.com/select-repo?type=web) and attach a persistent disk for `cafe_culture.db` and `uploads/`.
3. **Update `client/vercel.json`:** Replace `https://YOUR_BACKEND_URL.onrender.com` with your live Render backend URL.
4. **Frontend (Vercel):** Import the repo on Vercel (https://vercel.com/new), set **Root Directory** to `client`, and click **Deploy**.

## Admin & Staff Portal
Visit `/admin` on the frontend:
- **Admin**: `admin` / `CafeAdmin@2026`
- **Staff**: `staff` / `CafeStaff@2026`
