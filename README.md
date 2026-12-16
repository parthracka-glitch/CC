# The Car Castle – Goa Self Drive Car Rentals

Full-stack web application and Admin Dashboard for **The Car Castle – Goa**, built with **HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and MongoDB Atlas (Mongoose)**.

---

## 1. Project Structure

- `index.html` & `our-cars.html` — Public customer website (Hero, Booking Search, Fleet, Goa Drives Modal, Testimonials, Footer).
- `admin/` — Protected SaaS Admin Dashboard (`login.html`, `index.html`, `css/admin.css`, `js/`).
- `server/` — Express REST API & MongoDB Atlas integration (`server.js`, `config/db.js`, `models/`, `routes/`, `middleware/`, `seed.js`).
- `assets/` — WebP/SVG images and uploaded vehicle/logo assets (`assets/uploads/`).

---

## 2. Environment Variables

Copy `.env.example` to `.env` and configure your credentials:

```env
MONGO_URL=YOUR_ROTATED_MONGODB_ATLAS_CONNECTION_STRING
DB_NAME=car_castle_goa
NODE_ENV=production
PORT=8123
SESSION_SECRET=replace-with-a-long-random-secret
CORS_ORIGIN=https://your-production-domain.com
```

> **Security:** Never commit `.env` or real MongoDB credentials to version control. `.gitignore` excludes `.env`.

---

## 3. Installation & Startup

```bash
npm install
npm start
```

- **Public Website**: `http://localhost:8123/`
- **Our Cars Page**: `http://localhost:8123/our-cars.html`
- **Admin Dashboard**: `http://localhost:8123/admin/`
  - Initial seeded admin (when `admin_users` collection is empty): `admin@thecarcastle.com` / `CarCastle@2026`
  - Change this password immediately in **Settings -> Change Password**.

---

## 4. MongoDB Atlas Collections

1. `admin_users` — Admin accounts (`bcryptjs` hashed passwords, roles, status)
2. `vehicles` — Fleet inventory (specs, pricing, gallery, availability, indexed by `category` & `available`)
3. `enquiries` — Website booking enquiries (`New`, `Contacted`, `Confirmed`, `Closed`, indexed by `status` & `submittedAt`)
4. `settings` — Business contact details, logo, WhatsApp number, and social links

---

## 5. Production Deployment Checklist

- [ ] Set `MONGO_URL`, `DB_NAME=car_castle_goa`, `NODE_ENV=production`, `SESSION_SECRET`, and `CORS_ORIGIN` in host environment variables.
- [ ] Allowlist your production server IP (or VPC peering) in **MongoDB Atlas → Network Access**.
- [ ] Enable automated daily snapshots in **MongoDB Atlas → Backup**.
- [ ] Serve behind HTTPS (Nginx / Render / Railway / Cloud Run) so `Secure` HTTP-only cookies are enforced.
- [ ] Update `<link rel="canonical">` in `index.html` / `our-cars.html`, `robots.txt`, and `sitemap.xml` to your production domain.
- [ ] Persist `assets/uploads/` on a durable volume or object storage (e.g., S3 / Cloudinary) if using ephemeral containers.
