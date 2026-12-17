# The Car Castle – Goa | Production Deployment Audit & Checklist

**Target Stack Requested:** Frontend on **Vercel** · Node.js/Express Backend on **Render** · Database on **MongoDB Atlas** · Custom Domain (`https://thecarcastle.com`)

---

## 1. Project & Architecture Audit

| Check | Current State in Codebase |
|---|---|
| **Frontend Root Directory** | `.` (Project root — pure HTML5 / CSS3 / Vanilla JS; no React/Vite/Next app) |
| **Frontend Build Command** | None (Static HTML/CSS/JS; Vercel Output Directory: `.`) |
| **Backend Root Directory** | `.` (Project root; `package.json` and `server/server.js` are in the same repo) |
| **Backend Start Command** | `npm start` (`node server/server.js`) |
| **Active Database in Frontend** | **Supabase** (`https://scociaoahftnjodcltom.supabase.co` via `js/supabase-client.js`) |
| **Standby Database in Backend** | **MongoDB Atlas** (`car_castle_goa` via `server/config/db.js`, requires `MONGO_URL` in `.env`) |
| **CORS Configuration** | `server/server.js` checks a single `process.env.CORS_ORIGIN` string |
| **Auth & Cookies** | Express: HMAC-SHA256 cookie `carcastle_admin_session` with `sameSite: "lax"` (`server/routes/auth.js`); Active frontend: Supabase Auth |
| **Image Uploads & Storage** | Active admin: Supabase Storage (`car-images` bucket); Express `multer`: local `assets/uploads/` |
| **Real-Time / Socket.IO** | None (uses tab-focus `visibilitychange` revalidation) |
| **API Routes** | `/api/admin`, `/api/auth`, `/api/vehicles`, `/api/enquiries`, `/api/settings`, `/api/blog` |
| **Blog & SEO** | `blog.html`, `blog-post.html`, `js/blog.js` (JSON-LD, OG, Twitter Cards, canonicals); Express SSR `/blog/:slug` & `/blog-sitemap.xml` |
| **Sitemap & Robots** | `sitemap.xml` and `robots.txt` (`Disallow: /admin/`, `Disallow: /api/`, `Allow: /blog`) |
| **Direct URL / Refresh Handling** | Express handles `/blog`, `/blog/:slug`, `/admin/blog`; no `vercel.json` exists yet for Vercel rewrites |
| **Hardcoded `localhost` URLs** | Console logs only in `server/server.js` (`http://localhost:${PORT}`); none in frontend API calls |
| **Secrets Exposure** | `.env` excluded in `.gitignore`; no MongoDB URI or `SESSION_SECRET` in frontend code |

---

## 2. Blocking Issues Before Vercel + Render Deployment

1. **Frontend–Backend Mismatch:** Frontend JS (`admin/js/admin.js`, `js/our-cars.js`, `js/components.js`, `js/blog.js`) currently talks to **Supabase**, not the Render Express `/api/*` endpoints. Before deploying to Render, wire a configurable `API_BASE_URL` or keep Supabase as the active database.
2. **Cross-Origin Cookie Block (`sameSite: "lax"`):** `server/routes/auth.js` sets `sameSite: "lax"` on `carcastle_admin_session`. Cross-origin requests from `https://thecarcastle.com` (Vercel) to `https://<service>.onrender.com` (Render) will drop `lax` cookies unless updated to `sameSite: "none", secure: true` with `app.set("trust proxy", 1)`, **or** proxied via `vercel.json` rewrites.
3. **Ephemeral Image Uploads on Render:** `multer` in `server/routes/vehicles.js` writes to local `assets/uploads/`, which is wiped on every Render redeploy. Keep Supabase Storage or use Cloudinary/S3.
4. **Implicit Bind & Single CORS Origin:** `server/server.js` needs `app.listen(PORT, "0.0.0.0", ...)` and comma-separated `CORS_ORIGIN` parsing to allow both `https://thecarcastle.com` and `https://*.vercel.app`.
5. **Missing `vercel.json`:** Needed on Vercel to rewrite `/blog/:slug` → `/blog-post.html` and `/admin/blog` → `/admin/index.html`.

---

## 3. Exact Deployment Commands

### Render (Node.js Backend)
- **Root Directory:** `.`
- **Build Command:** `npm install`
- **Start Command:** `npm start`

### Vercel (Static Frontend)
- **Framework Preset:** `Other`
- **Root Directory:** `.`
- **Build Command:** *(leave empty)*
- **Output Directory:** `.`

---

## 4. Required Environment Variables (Render)

| Variable | Value / Description |
|---|---|
| `MONGO_URL` | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `DB_NAME` | `car_castle_goa` |
| `NODE_ENV` | `production` |
| `SESSION_SECRET` | Long random 64-character secret for signing admin session cookies |
| `CORS_ORIGIN` | `https://thecarcastle.com,https://<your-app>.vercel.app` |
| `PORT` | Injected automatically by Render (do not hardcode) |

---

## 5. Production Deployment Checklist

- [ ] Choose single database source of truth (MongoDB Atlas via Render **or** Supabase) and configure frontend `API_BASE_URL` accordingly.
- [ ] Update `server/server.js` to bind `0.0.0.0`, enable `app.set("trust proxy", 1)`, and allow multiple origins in `CORS_ORIGIN`.
- [ ] Update `server/routes/auth.js` cookie settings (`sameSite: "none"`, `secure: true`) or add Vercel `/api/*` proxy rewrites.
- [ ] Use persistent cloud storage for car & blog images (Supabase Storage / Cloudinary / S3) instead of local `assets/uploads/`.
- [ ] Add `vercel.json` with clean rewrites for `/blog`, `/blog/:slug`, and `/admin/blog`.
- [ ] Configure MongoDB Atlas Network Access for Render and verify strong database user credentials.
- [ ] Verify `/api/vehicles`, `/api/blog`, `/api/enquiries`, admin login, `sitemap.xml`, `robots.txt`, and HTTPS on `https://thecarcastle.com`.
