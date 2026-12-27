import { describe, expect, it } from "vitest";
import {
  FIRESTORE_DATABASE_ID,
  getMissingFirebaseEnvKeys,
  validateFirebaseConfig,
} from "../firebase";

const EMPTY_SNAPSHOT = {
  VITE_FIREBASE_API_KEY: "",
  VITE_FIREBASE_AUTH_DOMAIN: "",
  VITE_FIREBASE_PROJECT_ID: "",
  VITE_FIREBASE_STORAGE_BUCKET: "",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "",
  VITE_FIREBASE_APP_ID: "",
  VITE_FIREBASE_MEASUREMENT_ID: "",
  VITE_FIREBASE_DATABASE_ID: "",
};

const VALID_SNAPSHOT = {
  VITE_FIREBASE_API_KEY: "test-api-key",
  VITE_FIREBASE_AUTH_DOMAIN: "test-project.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "test-project",
  VITE_FIREBASE_STORAGE_BUCKET: "test-project.firebasestorage.app",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "1234567890",
  VITE_FIREBASE_APP_ID: "1:1234567890:web:abcdef",
  VITE_FIREBASE_MEASUREMENT_ID: "",
  VITE_FIREBASE_DATABASE_ID: "",
};

describe("Strict Firebase environment separation", () => {
  it("reports all 6 required VITE_FIREBASE_* keys when unset", () => {
    expect(getMissingFirebaseEnvKeys(EMPTY_SNAPSHOT)).toEqual([
      "VITE_FIREBASE_API_KEY",
      "VITE_FIREBASE_AUTH_DOMAIN",
      "VITE_FIREBASE_PROJECT_ID",
      "VITE_FIREBASE_STORAGE_BUCKET",
      "VITE_FIREBASE_MESSAGING_SENDER_ID",
      "VITE_FIREBASE_APP_ID",
    ]);
  });

  it("throws an actionable fail-fast error outside demo/test mode when required env vars are missing", () => {
    expect(() =>
      validateFirebaseConfig({
        envSnapshot: EMPTY_SNAPSHOT,
        demoMode: false,
        testMode: false,
      }),
    ).toThrow(/Missing required Firebase environment variable\(s\):.*VITE_FIREBASE_API_KEY/);
  });

  it("skips fail-fast throw cleanly in demo mode or test mode", () => {
    expect(
      validateFirebaseConfig({
        envSnapshot: EMPTY_SNAPSHOT,
        demoMode: true,
        testMode: false,
      }),
    ).toBeNull();

    expect(
      validateFirebaseConfig({
        envSnapshot: EMPTY_SNAPSHOT,
        demoMode: false,
        testMode: true,
      }),
    ).toBeNull();
  });

  it("builds FirebaseOptions strictly from VITE_FIREBASE_* and defaults database ID to (default)", () => {
    const config = validateFirebaseConfig({
      envSnapshot: VALID_SNAPSHOT,
      demoMode: false,
      testMode: false,
    });
    expect(config).toEqual({
      apiKey: "test-api-key",
      authDomain: "test-project.firebaseapp.com",
      projectId: "test-project",
      storageBucket: "test-project.firebasestorage.app",
      messagingSenderId: "1234567890",
      appId: "1:1234567890:web:abcdef",
    });
    expect(FIRESTORE_DATABASE_ID).toBe("(default)");
  });
});
