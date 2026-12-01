# FoodBridge Deployment Guide

This document outlines the step-by-step production deployment instructions for FoodBridge across client, server, database, and custom domain setup.

---

## 1. Architecture Overview

- **Frontend**: Single-Page Application (Vite + React + TypeScript + Tailwind CSS) deployed to Firebase Hosting or Vercel.
- **Backend**: Node.js + Express + Socket.IO + MongoDB (Mongoose) containerized with Docker or deployed to Render / Google Cloud Run.
- **Database**: MongoDB Atlas (v7.0+) with 2dsphere geospatial indexes.
- **Authentication**: Firebase Authentication (Email/Password, Phone OTP) with ID token verification on the backend.

---

## 2. Environment Variables

### Client (`/client/.env.production`)
```env
VITE_SITE_URL=https://foodbridge.example.com
VITE_API_BASE_URL=https://api.foodbridge.example.com
VITE_SOCKET_URL=https://api.foodbridge.example.com
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=foodbridge-prod.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=foodbridge-prod
VITE_FIREBASE_STORAGE_BUCKET=foodbridge-prod.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:...
VITE_DEFAULT_MAP_LAT=9.9252
VITE_DEFAULT_MAP_LNG=78.1198
VITE_DEFAULT_MAP_ZOOM=13
VITE_DEMO_MODE=false
VITE_DEMO_SIMULATOR=false
```

### Server (`/server/.env.production`)
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.foodbridge.mongodb.net/foodbridge?retryWrites=true&w=majority
FIREBASE_PROJECT_ID=foodbridge-prod
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@foodbridge-prod.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
CORS_ORIGIN=https://foodbridge.example.com
JWT_SECRET=super_secure_random_jwt_secret_here
OTP_SALT=super_secure_random_otp_salt_here
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.example_key
SMTP_FROM=no-reply@foodbridge.example.com
UPLOAD_DIR=/app/uploads
MAX_UPLOAD_SIZE_MB=5
OSRM_BASE_URL=https://router.project-osrm.org
NOMINATIM_BASE_URL=https://nominatim.openstreetmap.org
FUEL_COST_PER_KM=12
DEFAULT_MAP_LAT=9.9252
DEFAULT_MAP_LNG=78.1198
DEFAULT_MAP_ZOOM=13
NODE_ENV=production
```

---

## 3. Database Setup (MongoDB Atlas)

1. Create a MongoDB Atlas cluster (M0 free tier or dedicated).
2. Create database user and allowlist IP addresses (or allow all `0.0.0.0/0` with strong authentication).
3. Connect and confirm 2dsphere indexes are created on `Donation.pickupLocation` and `User.location`.

---

## 4. Backend Deployment (Render or Cloud Run)

### Option A: Render
1. Create a new **Web Service** connecting your repository.
2. Root directory: `server`.
3. Build Command: `npm install && npm run build`.
4. Start Command: `npm start`.
5. Add all Server environment variables in Render Dashboard.
6. **Important**: Ensure WebSocket support is enabled (standard on Render HTTP/HTTPS).

### Option B: Google Cloud Run
1. Build container image using `/server/Dockerfile`.
2. Deploy to Cloud Run with `gcloud run deploy`.
3. Set min instances to 1 if maintaining active WebSocket state, or configure Cloud Run session affinity and WebSocket streaming.

---

## 5. Client Deployment (Firebase Hosting or Vercel)

### Option A: Firebase Hosting
1. Run `npm run build` in `/client`.
2. Configure `firebase.json`:
   ```json
   {
     "hosting": {
       "public": "dist",
       "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
       "rewrites": [{ "source": "**", "destination": "/index.html" }]
     }
   }
   ```
3. Deploy: `firebase deploy --only hosting`.

### Option B: Vercel
1. Import repository on Vercel.
2. Root directory: `client`.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Add client environment variables.

---

## 6. Custom Domain & DNS Setup

1. In the hosting provider (Firebase Hosting / Vercel), click **Add Custom Domain** and enter `foodbridge.example.com`.
2. In your DNS registrar (e.g. Cloudflare, Namecheap, GoDaddy):
   - Add **A Record**: Point `@` or subdomain to the IP addresses provided by the host.
   - Add **CNAME Record**: For `www` or subdomains pointing to the host domain target.
   - Add **TXT Record**: For SSL certificate and domain ownership verification.
3. Wait for SSL certificate provisioning (usually 5 to 60 minutes).
4. **Firebase Auth Configuration**:
   - Go to Firebase Console -> Authentication -> Settings -> Authorized domains.
   - Add your custom domain: `foodbridge.example.com`.
5. **Geolocation & Permissions**:
   - Geolocation APIs (`navigator.geolocation.watchPosition`) require a valid HTTPS connection. HTTPS is strictly enforced by the browser.

---

## 7. Socket.IO & Real-time Live Tracking

- Socket.IO requires full duplex WebSocket transport.
- Ensure any CDN or reverse proxy (e.g., Cloudflare, NGINX) has WebSocket upgrade enabled (`Upgrade: websocket`, `Connection: Upgrade`).
