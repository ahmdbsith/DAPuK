import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getCredential() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT belum dikonfigurasi di server.");
  const parsed = JSON.parse(raw) as { project_id: string; client_email: string; private_key: string };
  return cert({ projectId: parsed.project_id, clientEmail: parsed.client_email, privateKey: parsed.private_key.replace(/\\n/g, "\n") });
}

const app = getApps()[0] ?? initializeApp({ credential: getCredential() });
export const adminAuth = getAuth(app);
export const adminDb = getFirestore(app);
