import type { VercelRequest, VercelResponse } from "@vercel/node";
import { removeSubscription, saveSubscription, sendPush, sendPushToUser, sdk, verify } from "./pushNotifications.js";

async function requireManager(uid: string) {
  const snap = await sdk().db.collection("dapuk_users").doc(uid).get();
  const data = snap.data();
  if (!data || data.isActive === false || (data.role !== "ADMIN" && data.role !== "PIMPINAN")) {
    throw new Error("forbidden");
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const user = await verify(req);
    const action = String(req.query.action || (req.body as { action?: string } | undefined)?.action || "");

    if (req.method === "POST" && action === "subscribe") {
      await saveSubscription(user.uid, req.body.subscription);
      return res.status(200).json({ ok: true });
    }

    if ((req.method === "POST" || req.method === "DELETE") && action === "unsubscribe") {
      await removeSubscription(user.uid, req.body.endpoint);
      return res.status(200).json({ ok: true });
    }

    if (req.method === "POST" && action === "test") {
      const result = await sendPushToUser(user.uid, {
        title: "DAPuK Sampung",
        body: "Notifikasi push berhasil diaktifkan.",
        url: "/notifikasi",
        tag: "dapuk-test",
      });
      return res.status(200).json({ ok: true, ...result });
    }

    if (req.method === "POST" && action === "send") {
      await requireManager(user.uid);
      const body = (req.body || {}) as { userId?: string; title?: string; body?: string; url?: string; tag?: string };
      const targetUserId = String(body.userId || "").trim();
      if (!targetUserId) return res.status(400).json({ error: "userId wajib diisi" });
      const result = await sendPushToUser(targetUserId, {
        title: body.title || "DAPuK Sampung",
        body: body.body || "Ada pembaruan disposisi.",
        url: body.url || "/dashboard",
        tag: body.tag || "dapuk-notification",
      });
      return res.status(200).json({ ok: true, ...result });
    }

    if (req.method === "POST" && action === "broadcast") {
      await requireManager(user.uid);
      const body = (req.body || {}) as { title?: string; body?: string; url?: string; tag?: string };
      const result = await sendPush({
        title: body.title || "DAPuK Sampung",
        body: body.body || "Ada pembaruan disposisi.",
        url: body.url || "/dashboard",
        tag: body.tag || "dapuk-broadcast",
      });
      return res.status(200).json({ ok: true, ...result });
    }

    return res.status(400).json({ error: "invalid action" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memproses notifikasi";
    const status = message === "unauthorized" ? 401 : message === "forbidden" ? 403 : 500;
    return res.status(status).json({ error: message });
  }
}
