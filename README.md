# FoodBridge

FoodBridge is an open-source web platform connecting food donors with verified non-governmental organisations (NGOs). Donors list surplus cooked food with photos, NGOs claim and collect it using their own fleet, and every step is tracked live on an OpenStreetMap map with one-time password (OTP) verification and photo proof of distribution returned to the donor.

The entire interface is localized in four languages: English, Telugu, Tamil, and Hindi.

**Live app:** [FoodBridgeAI](https://foodbridgeai-app.vercel.app/donor)

---

## 1. Scope

### In Scope
- Food listing with photos (1 to 3 photos, client and server magic byte validation, EXIF stripped, compressed to 1600 px).
- Two-tier safety assessment (deterministic rules and synthetic model inference) with hard safety overrides.
- Atomic NGO claims and radius-based listing feeds (urgent sort for near-expiry food).
- Delivery Partner registration with NGO selection, invite code support, and mobile phone validation.
- NGO Driver Approval flow: join requests queue with priority for invite code users, vehicle capacity assignment, real-time Socket.IO notifications, and suspension/removal guards.
- Capacity-based vehicle recommendation by weight (Bike, Auto, Big Van).
- Nearest online driver dispatch using OSRM Table API and shortest road route calculation.
- Live OpenStreetMap tracking via Socket.IO with flat SVG markers and vertical timeline.
- Dual OTP verification: 6-digit pickup OTP (donor to driver) and arrival OTP (NGO coordinator to driver).
- Mandatory distribution proof: 1 to 5 distribution photos, beneficiary counts, location, and consent declaration before completing.
- Role-based dashboards for Donor, NGO Coordinator, Driver, and Admin.
- Full localization in English, Telugu, Tamil, and Hindi with zero-flicker language switching.
- Statutory compliance pages adhering to India Digital Personal Data Protection Act (DPDPA) 2023.

### Unsafe Food Handling
If food is assessed as unsafe, listing is blocked and the donor is presented with:
> "This food is not safe to donate. Please dispose of it safely."

Photos uploaded during listing are strictly for human visual inspection by NGO staff and drivers.

---

## 2. Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router v6, react-i18next, react-leaflet, Leaflet, Zod, Lucide React, Framer Motion (subtle interactions only), React Three Fiber (low-poly isometric hero scene with accessible SVG fallback).
- **Backend**: Node.js, Express, MongoDB (Mongoose with 2dsphere geospatial indexing), Socket.IO for real-time tracking, Zod request validation, Helmet (strict Content Security Policy), CORS, express-rate-limit, Multer, Sharp image processor, node-cron, Nodemailer, bcryptjs.
- **Routing and Geocoding**: OSRM public API (driving profile) with a 6-second timeout and Haversine fallback labelled "Approximate". Nominatim geocoding filtered to India (`countrycodes=in`) with 600 ms client debounce. No Google Maps API key required.
- **Localization**: react-i18next with 100% key parity across English (`en`), Telugu (`te`), Tamil (`ta`), and Hindi (`hi`).

---

## 3. Quick Start

### Option A: Docker Compose (Recommended)

1. Clone the repository and enter the directory:
   ```bash
   cd FoodBridgeAI
   ```

2. Copy the environment template files:
   ```bash
   cp client/.env.example client/.env
   cp server/.env.example server/.env
   ```

3. Launch all services (MongoDB, Express API, Vite Client):
   ```bash
   docker compose up --build
   ```

4. Access the web platform:
   - Web App: `http://localhost:3000`
   - Backend API: `http://localhost:5000`

---

### Option B: Local Development

#### Prerequisites
- Node.js 20+
- MongoDB 7.0+ running locally on port 27017 (or a MongoDB Atlas connection string)

#### Setup Steps

1. Install root, client, and server dependencies:
   ```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   cd ..
   ```

2. Configure environment variables:
   - In `client/.env`:
     ```env
     VITE_API_BASE_URL=http://localhost:5000/api
     VITE_SOCKET_URL=http://localhost:5000
     VITE_SITE_URL=http://localhost:3000
     VITE_DEFAULT_MAP_LAT=9.9252
     VITE_DEFAULT_MAP_LNG=78.1198
     VITE_DEFAULT_MAP_ZOOM=13
     VITE_DEMO_MODE=true
     VITE_DEMO_SIMULATOR=false
     ```
   - In `server/.env`:
     ```env
     PORT=5000
     MONGODB_URI=mongodb://localhost:27017/foodbridge
     CORS_ORIGIN=http://localhost:3000
     JWT_SECRET=development_jwt_secret_change_in_production
     OTP_SALT=development_otp_salt_change_in_production
     UPLOAD_DIR=uploads
     MAX_UPLOAD_SIZE_MB=5
     OSRM_BASE_URL=https://router.project-osrm.org
     NOMINATIM_BASE_URL=https://nominatim.openstreetmap.org
     FUEL_COST_PER_KM=8.50
     DEFAULT_MAP_LAT=9.9252
     DEFAULT_MAP_LNG=78.1198
     DEFAULT_MAP_ZOOM=13
     NODE_ENV=development
     ```

3. Seed demo accounts and baseline data:
   ```bash
   npm run seed
   ```

4. Start both client and server:
   ```bash
   npm run dev
   ```

---

## 4. Labelled Demo Accounts

All demo accounts share the password: `demo1234`

| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Donor** | `donor@foodbridge.org` | Create listings, view safety check, display pickup OTP, inspect proof gallery |
| **NGO Coordinator** | `ngo@foodbridge.org` | Browse radius feed, claim food, dispatch nearest driver, display arrival OTP, submit proof |
| **Delivery Partner (Driver)** | `driver@foodbridge.org` | Toggle online/offline, verify checklist, enter pickup OTP, navigate road route, enter arrival OTP |
| **Administrator** | `admin@foodbridge.org` | Verify NGOs, monitor live dispatch rooms, inspect overdue proof flags, moderate reports |

*Note: Demo accounts and database seeding are automatically blocked when `NODE_ENV=production`.*

---

## 5. Food Safety Model and Advisory Notice

The food safety assessment module combines deterministic food hygiene rules with a classifier trained on synthetic data.

### Hard Safety Overrides
- Cooked food held at room temperature exceeding 4 hours is classified as `SPOILED`.
- Any food item past its best-before timestamp is classified as `SPOILED`.
- Dairy items held open exceeding 2 hours are classified as `SPOILED`.
- Any item evaluated as `SPOILED` is blocked from donation immediately (`REJECTED_UNSAFE`).

### Mandatory Advisory Notice
Every safety assessment displays the statutory notice:
> "Advisory estimate based on time, temperature and food type. It does not replace inspection."

*The model uses synthetic training data and deterministic rules. Photos uploaded during listing are strictly for human visual inspection by NGO coordinators and drivers.*

---

## 6. Vehicle Recommendation Rule

Vehicle recommendations are calculated from aggregate batch weight using a single pure function:

| Weight Range | Recommended Vehicle |
| :--- | :--- |
| Up to 10 kg | Bike |
| Above 10 kg up to 100 kg | Auto |
| Above 100 kg up to 500 kg | Big Van |
| Above 500 kg | Split required (Donor must divide batch into multiple listings) |

---

## 7. Mandatory Distribution Proof

The state machine blocks completion of any delivery until authentic distribution proof is recorded:
1. Status advances to `DELIVERED_PENDING_PROOF` upon arrival verification.
2. The NGO or driver must upload 1 to 5 distribution photos, beneficiary count, distribution site address, and sign the statutory consent declaration:
   > "No identifiable children are shown, and anyone identifiable has agreed to be photographed."
3. The server rejects transition to `COMPLETED` if proof photos are absent.
4. Any proof pending beyond 24 hours is automatically flagged to the admin dashboard via cron.
5. Impact counters (meals served, kilograms saved) update only after `COMPLETED`.

---

## 8. Design System and Interface Standards

The platform follows strict design guidelines:
- **Surfaces**: Solid surfaces with 1 px borders. Deep forest green primary palette (`#1b4332`), warm ochre accent (`#b7791f`), charcoal text (`#1a202c`), and crisp light backgrounds (`#f8fafc`).
- **Surfaces**: Solid opaque surfaces with 1 px crisp borders. Deep forest green primary palette (`#1b4332`), warm ochre accent (`#b7791f`), charcoal text (`#1a202c`), and crisp light backgrounds (`#f8fafc`). Strictly flat surfaces without color blends, blur effects, or rounded pills.
- **Shapes**: Rectangular interactive elements (buttons, inputs, badges, and tags use 4 to 6 px border radius; cards use 8 px; no `rounded-full` controls).
- **Typography and Language**: Dedicated line-height expansion (`leading-relaxed` / `leading-loose`) for Telugu and Tamil scripts to prevent diacritic clipping.
- **Copy Restrictions**: Zero emojis anywhere in copy, user interfaces, logs, or commits. Hyphens, colons, or commas used instead of em dashes or en dashes.
- **Real Statistics**: Live database metrics only. No placeholder numbers, fake testimonials, or artificial partner logos.

---

## 9. Fill Before Launch (Legal and Linguistic Checklist)

Before deploying this software to production in the Republic of India:

1. **Legal Review**:
   - The Privacy Policy (`client/src/pages/PrivacyPage.tsx`) and Terms of Service (`client/src/pages/TermsPage.tsx`) contain placeholder tokens: `[Company Name]`, `[Company Address]`, and `[Grievance Email]`. Replace these with registered entity information.
   - The Privacy Policy and Terms of Service must be reviewed and certified by a qualified Indian advocate under the Digital Personal Data Protection Act (DPDPA) 2023 before accepting live donor or recipient information.
2. **Linguistic Verification**:
   - Telugu (`te.json`), Tamil (`ta.json`), and Hindi (`hi.json`) translation catalogs were created for 100% key and placeholder parity. A native speaker of each language must perform final validation of regional idioms and terms before production rollout.
3. **Security Hardening**:
   - Replace development JWT and OTP secrets with cryptographically random 256-bit keys.
   - Configure a dedicated SMTP provider for operational alerts and OTP fallbacks.
   - Restrict CORS origins strictly to your production domain name.

---

## 10. Repository Structure

```
FoodBridgeAI/
├── client/                     # Frontend Vite + React + TypeScript application
│   ├── public/                 # Static assets and icons
│   ├── src/
│   │   ├── assets/             # SVGs and styling assets
│   │   ├── components/         # UI component library, Layout, Home, 3D Hero
│   │   ├── contexts/           # Auth and Socket state providers
│   │   ├── locales/            # i18n catalogs (en, te, ta, hi)
│   │   ├── pages/              # Role dashboards, listings, tracking, legal
│   │   ├── services/           # API and Socket client services
│   │   ├── utils/              # Pure vehicle, safety, and haversine rules
│   │   └── App.tsx             # Root router and role guards
│   ├── Dockerfile              # Multi-stage production Nginx container
│   └── package.json
├── server/                     # Backend Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── config/             # Database and security configurations
│   │   ├── middleware/         # Auth verification, rate limiting, upload checks
│   │   ├── models/             # Mongoose schemas (User, Donation, Vehicle, etc.)
│   │   ├── routes/             # REST endpoints (auth, donations, tracking)
│   │   ├── services/           # Safety rule engine, OTP, routing, cron
│   │   ├── index.ts            # Application entrypoint
│   │   └── seed.ts             # Demo data seeder
│   ├── Dockerfile              # Multi-stage Node.js container
│   └── package.json
├── docs/                       # Technical architecture and compliance docs
│   ├── deployment.md           # Production deployment procedures
│   ├── firebase-rules.md       # Security rules documentation
│   └── i18n-checklist.md       # Locale parity verification matrix
├── scripts/                    # Audit and test validation utilities
│   ├── audit_forbidden.py      # Automated scan for emoji, dashes, and forbidden terms
│   └── fix_imports.py          # Static asset and module resolution check
├── docker-compose.yml          # Container orchestration configuration
└── README.md                   # System documentation
```

---

## 11. Testing and Verification

To execute test suites across client and server:

```bash
# Run all unit and integration tests
npm test

# Verify 100% translation key and parameter parity
npm run i18n:check

# Run forbidden text, dash, and emoji audit
python scripts/audit_forbidden.py

# Build production artifacts for client and server
npm run build
```

---

## 12. Geolocation Development and Mobile Testing (HTTPS)

Web browsers strictly restrict `navigator.geolocation` to Secure Contexts (`window.isSecureContext === true`).

- **Localhost Development**: When accessing via `http://localhost:3000` or `http://127.0.0.1:3000`, modern desktop browsers treat localhost as a secure origin, allowing geolocation to work directly.
- **Mobile Device Testing over LAN**: If accessing the development server from a mobile phone on the local network (such as `http://192.168.x.x:3000`), mobile browsers (Chrome on Android, Safari on iOS) will block geolocation because plain HTTP on LAN IPs is not considered a secure context (`window.isSecureContext` is false).
- **Enabling HTTPS for Mobile Testing**:
  1. **Option 1: Vite Basic SSL Plugin**:
     Install `@vitejs/plugin-basic-ssl` in the client directory:
     ```bash
     cd client && npm install -D @vitejs/plugin-basic-ssl
     ```
     Add `basicSsl()` to `client/vite.config.ts`. Vite will serve over HTTPS with a self-signed certificate (`https://<LAN-IP>:3000`). Accept the self-signed certificate prompt on your mobile browser.
  2. **Option 2: Secure Tunneling (ngrok or Cloudflare Tunnel)**:
     Launch a secure HTTPS tunnel to your local Vite port:
     ```bash
     npx ngrok http 3000
     ```
     Open the generated HTTPS URL (`https://<subdomain>.ngrok-free.app`) on your mobile device.

