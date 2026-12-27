import {
  initializeApp,
  getApps,
  getApp,
  type FirebaseApp,
  type FirebaseOptions,
} from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  setLogLevel,
  type Firestore,
} from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";
import { getFunctions, type Functions } from "firebase/functions";
import appletFirebaseConfig from "../../firebase-applet-config.json";
import { isDemoMode } from "./demo-config";

const REQUIRED_FIREBASE_ENV_KEYS = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
] as const;

type RequiredFirebaseEnvKey = (typeof REQUIRED_FIREBASE_ENV_KEYS)[number];

interface AppletFirebaseConfigShape {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

function readEnvValue(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function isTestEnvironment(): boolean {
  if (import.meta.env.MODE === "test" || Boolean(import.meta.env.VITEST)) {
    return true;
  }
  if (typeof process !== "undefined" && process.env) {
    return process.env.VITEST === "true" || process.env.NODE_ENV === "test";
  }
  return false;
}

function hasValidAppletConfig(cfg: AppletFirebaseConfigShape | undefined): boolean {
  if (!cfg) return false;
  const projectId = readEnvValue(cfg.projectId);
  const apiKey = readEnvValue(cfg.apiKey);
  if (!projectId || !apiKey || projectId === "remixed-project-id") {
    return false;
  }
  return Boolean(
    readEnvValue(cfg.authDomain) &&
    readEnvValue(cfg.storageBucket) &&
    readEnvValue(cfg.messagingSenderId) &&
    readEnvValue(cfg.appId),
  );
}

export function getFirebaseEnvSnapshot(): Record<RequiredFirebaseEnvKey, string> & {
  VITE_FIREBASE_MEASUREMENT_ID: string;
  VITE_FIREBASE_DATABASE_ID: string;
} {
  const envOnly = {
    VITE_FIREBASE_API_KEY: readEnvValue(import.meta.env.VITE_FIREBASE_API_KEY),
    VITE_FIREBASE_AUTH_DOMAIN: readEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
    VITE_FIREBASE_PROJECT_ID: readEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID),
    VITE_FIREBASE_STORAGE_BUCKET: readEnvValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
    VITE_FIREBASE_MESSAGING_SENDER_ID: readEnvValue(
      import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    ),
    VITE_FIREBASE_APP_ID: readEnvValue(import.meta.env.VITE_FIREBASE_APP_ID),
    VITE_FIREBASE_MEASUREMENT_ID: readEnvValue(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID),
    VITE_FIREBASE_DATABASE_ID: readEnvValue(import.meta.env.VITE_FIREBASE_DATABASE_ID),
  };

  const hasExplicitViteEnv = REQUIRED_FIREBASE_ENV_KEYS.some((key) => Boolean(envOnly[key]));
  const bundledConfig = appletFirebaseConfig as AppletFirebaseConfigShape;

  if (!hasExplicitViteEnv && !isTestEnvironment() && hasValidAppletConfig(bundledConfig)) {
    return {
      VITE_FIREBASE_API_KEY: readEnvValue(bundledConfig.apiKey),
      VITE_FIREBASE_AUTH_DOMAIN: readEnvValue(bundledConfig.authDomain),
      VITE_FIREBASE_PROJECT_ID: readEnvValue(bundledConfig.projectId),
      VITE_FIREBASE_STORAGE_BUCKET: readEnvValue(bundledConfig.storageBucket),
      VITE_FIREBASE_MESSAGING_SENDER_ID: readEnvValue(bundledConfig.messagingSenderId),
      VITE_FIREBASE_APP_ID: readEnvValue(bundledConfig.appId),
      VITE_FIREBASE_MEASUREMENT_ID: readEnvValue(bundledConfig.measurementId),
      VITE_FIREBASE_DATABASE_ID: readEnvValue(bundledConfig.firestoreDatabaseId),
    };
  }

  return envOnly;
}

export function getMissingFirebaseEnvKeys(
  envSnapshot = getFirebaseEnvSnapshot(),
): RequiredFirebaseEnvKey[] {
  return REQUIRED_FIREBASE_ENV_KEYS.filter((key) => !envSnapshot[key]);
}

export function buildFirebaseConfig(envSnapshot = getFirebaseEnvSnapshot()): FirebaseOptions {
  const config: FirebaseOptions = {
    apiKey: envSnapshot.VITE_FIREBASE_API_KEY,
    authDomain: envSnapshot.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: envSnapshot.VITE_FIREBASE_PROJECT_ID,
    storageBucket: envSnapshot.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: envSnapshot.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: envSnapshot.VITE_FIREBASE_APP_ID,
  };
  if (envSnapshot.VITE_FIREBASE_MEASUREMENT_ID) {
    config.measurementId = envSnapshot.VITE_FIREBASE_MEASUREMENT_ID;
  }
  return config;
}

/**
 * Fail-fast validation for required VITE_FIREBASE_* environment variables.
 * Throws an actionable configuration error when any required key is missing
 * outside of demo mode (VITE_APP_MODE=demo) and test environments.
 */
export function validateFirebaseConfig(options?: {
  envSnapshot?: ReturnType<typeof getFirebaseEnvSnapshot>;
  demoMode?: boolean;
  testMode?: boolean;
}): FirebaseOptions | null {
  const demoMode = options?.demoMode ?? isDemoMode();
  if (demoMode) {
    return null;
  }

  const snapshot = options?.envSnapshot ?? getFirebaseEnvSnapshot();
  const missing = getMissingFirebaseEnvKeys(snapshot);
  const bypassValidation = options?.testMode ?? isTestEnvironment();

  if (missing.length > 0) {
    if (bypassValidation) {
      return null;
    }
    throw new Error(
      `[Vescio Vector] Missing required Firebase environment variable(s): ${missing.join(", ")}. ` +
        `Configure all required VITE_FIREBASE_* keys (see .env.example) before starting the application.`,
    );
  }

  return buildFirebaseConfig(snapshot);
}

const envSnapshot = getFirebaseEnvSnapshot();

export const FIRESTORE_DATABASE_ID: string = envSnapshot.VITE_FIREBASE_DATABASE_ID || "(default)";

export const firebaseConfig: FirebaseOptions = buildFirebaseConfig(envSnapshot);

// Validate fail-fast on browser startup (SSR / build-time prerender skips client SDK initialization)
const validatedBrowserConfig: FirebaseOptions | null =
  typeof window !== "undefined" ? validateFirebaseConfig({ envSnapshot }) : null;

const app: FirebaseApp | null =
  typeof window !== "undefined" && validatedBrowserConfig
    ? getApps().length > 0
      ? getApp()
      : initializeApp(validatedBrowserConfig)
    : null;

if (typeof window !== "undefined" && app) {
  setLogLevel("silent"); // Suppress Firebase offline warnings
}

function createFirestoreInstance(): Firestore {
  if (typeof window === "undefined" || !app) {
    return {} as unknown as Firestore;
  }

  const targetDatabaseId = FIRESTORE_DATABASE_ID;
  const useNamedDatabase = Boolean(targetDatabaseId && targetDatabaseId !== "(default)");

  // 1. Check window cache to prevent re-initialization during Vite HMR
  const win = window as unknown as { __vv_firestore_instances?: Record<string, Firestore> };
  win.__vv_firestore_instances = win.__vv_firestore_instances || {};
  if (win.__vv_firestore_instances[targetDatabaseId]) {
    return win.__vv_firestore_instances[targetDatabaseId];
  }

  // 2. Initialize Firestore FIRST with multi-tab persistent IndexedDB cache, falling back to getFirestore only if already initialized during hot reload
  let firestoreInstance: Firestore;
  try {
    const localCache =
      typeof indexedDB !== "undefined"
        ? persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          })
        : memoryLocalCache();

    const settings = {
      localCache,
      experimentalAutoDetectLongPolling: true,
      ignoreUndefinedProperties: true,
    };

    firestoreInstance = useNamedDatabase
      ? initializeFirestore(app, settings, targetDatabaseId)
      : initializeFirestore(app, settings);
  } catch (err: unknown) {
    console.warn("initializeFirestore already called, returning getFirestore instance:", err);
    firestoreInstance = useNamedDatabase ? getFirestore(app, targetDatabaseId) : getFirestore(app);
  }

  win.__vv_firestore_instances[targetDatabaseId] = firestoreInstance;
  return firestoreInstance;
}

export const db: Firestore = createFirestoreInstance();

export const auth: Auth =
  typeof window !== "undefined" && app
    ? ((window as unknown as { __vv_auth?: Auth }).__vv_auth =
        (window as unknown as { __vv_auth?: Auth }).__vv_auth || getAuth(app))
    : ({} as unknown as Auth);

export const storage: FirebaseStorage =
  typeof window !== "undefined" && app
    ? ((window as unknown as { __vv_storage?: FirebaseStorage }).__vv_storage =
        (window as unknown as { __vv_storage?: FirebaseStorage }).__vv_storage || getStorage(app))
    : ({} as unknown as FirebaseStorage);

export const functions: Functions =
  typeof window !== "undefined" && app
    ? ((window as unknown as { __vv_functions?: Functions }).__vv_functions =
        (window as unknown as { __vv_functions?: Functions }).__vv_functions ||
        getFunctions(app, "europe-west2"))
    : ({} as unknown as Functions);
