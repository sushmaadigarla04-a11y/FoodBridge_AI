/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_SOCKET_URL: string;
  readonly VITE_SITE_URL: string;
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID: string;
  readonly VITE_FIREBASE_APP_ID: string;
  readonly VITE_DEFAULT_MAP_LAT: string;
  readonly VITE_DEFAULT_MAP_LNG: string;
  readonly VITE_DEFAULT_MAP_ZOOM: string;
  readonly VITE_DEMO_MODE: string;
  readonly VITE_DEMO_SIMULATOR: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
