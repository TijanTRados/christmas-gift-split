// Runs on Netlify at build time: turns environment variables into public/config.js.
// The admin code itself never ships; only its SHA-256 hash does.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";

const env = process.env;
const need = ["FIREBASE_API_KEY", "FIREBASE_AUTH_DOMAIN", "FIREBASE_PROJECT_ID", "FIREBASE_APP_ID", "ADMIN_CODE"];
const missing = need.filter((k) => !env[k]);
if (missing.length) {
  console.error("Missing environment variables: " + missing.join(", "));
  process.exit(1);
}

const config = {
  firebase: {
    apiKey: env.FIREBASE_API_KEY,
    authDomain: env.FIREBASE_AUTH_DOMAIN,
    projectId: env.FIREBASE_PROJECT_ID,
    storageBucket: env.FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || "",
    appId: env.FIREBASE_APP_ID,
  },
  adminHash: createHash("sha256").update(env.ADMIN_CODE).digest("hex"),
};

writeFileSync("public/config.js", "window.APP_CONFIG = " + JSON.stringify(config, null, 2) + ";\n");
console.log("public/config.js written");
