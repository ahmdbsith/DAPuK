import assert from "node:assert/strict";

type FirestoreValue = { stringValue: string } | { integerValue: string };
type FirestoreFields = Record<string, FirestoreValue>;

const firestore = process.env.FIRESTORE_EMULATOR_HOST;
const storage = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
const auth = process.env.FIREBASE_AUTH_EMULATOR_HOST;
assert.ok(firestore, "FIRESTORE_EMULATOR_HOST belum tersedia");
assert.ok(storage, "FIREBASE_STORAGE_EMULATOR_HOST belum tersedia");
assert.ok(auth, "FIREBASE_AUTH_EMULATOR_HOST belum tersedia");

const projectId = process.env.GCLOUD_PROJECT ?? process.env.GCP_PROJECT ?? "dapuk-test";
const firestoreBase = `http://${firestore}/v1/projects/${projectId}/databases/(default)/documents`;
const authResponse = await fetch(`http://${auth}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=emulator-key`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: `rules-${crypto.randomUUID()}@example.test`,
    password: `Rules-${crypto.randomUUID()}-test`,
    returnSecureToken: true,
  }),
});
const authPayload = await authResponse.json();
assert.equal(authResponse.status, 200, `Auth emulator gagal membuat user: ${JSON.stringify(authPayload)}`);
const { localId, idToken } = authPayload as { localId: string; idToken: string };

async function seedDocument(path: string, fields: FirestoreFields) {
  const [collectionName, documentId] = path.split("/");
  assert.ok(collectionName && documentId, `Path dokumen tidak valid: ${path}`);
  const response = await fetch(`${firestoreBase}/${collectionName}?documentId=${encodeURIComponent(documentId)}`, {
    method: "POST",
    headers: {
      Authorization: "Bearer owner",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields }),
  });
  assert.equal(response.status, 200, `Gagal menyiapkan ${path}: ${await response.text()}`);
}

async function updateDocument(path: string, fields: FirestoreFields, updateMask: string[]) {
  const query = new URLSearchParams();
  for (const field of updateMask) query.append("updateMask.fieldPaths", field);
  return fetch(`${firestoreBase}/${path}?${query}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields }),
  });
}

await seedDocument(`dapuk_users/${localId}`, {
  role: { stringValue: "PIMPINAN" },
  displayName: { stringValue: "Pimpinan Rules Test" },
});

const validId = `rules-valid-${crypto.randomUUID()}`;
await seedDocument(`dapuk_disposisi/${validId}`, {
  picId: { stringValue: "pic-test" },
  status: { stringValue: "BELUM_DIBACA" },
  progress: { integerValue: "0" },
  arahanTeknis: { stringValue: "" },
  tenggatWaktu: { stringValue: "2099-01-01T00:00:00.000Z" },
});

const validUpdate = await updateDocument(`dapuk_disposisi/${validId}`, {
  arahanTeknis: { stringValue: "Selesaikan tindak lanjut sesuai arahan." },
  diverifikasiAdminId: { stringValue: localId },
  diverifikasiAdminNama: { stringValue: "Pimpinan Rules Test" },
  updatedAt: { stringValue: new Date().toISOString() },
}, ["arahanTeknis", "diverifikasiAdminId", "diverifikasiAdminNama", "updatedAt"]);
assert.equal(validUpdate.status, 200, `Pimpinan seharusnya boleh mengisi parameter kosong: ${await validUpdate.text()}`);

const overwrite = await updateDocument(`dapuk_disposisi/${validId}`, {
  arahanTeknis: { stringValue: "Arahan yang ditimpa." },
}, ["arahanTeknis"]);
assert.equal(overwrite.status, 403, `Pimpinan tidak boleh menimpa arahan yang sudah disimpan: ${await overwrite.text()}`);

const bothEmptyId = `rules-both-${crypto.randomUUID()}`;
await seedDocument(`dapuk_disposisi/${bothEmptyId}`, {
  picId: { stringValue: "pic-test" },
  status: { stringValue: "BELUM_DIBACA" },
  progress: { integerValue: "0" },
  arahanTeknis: { stringValue: "" },
  tenggatWaktu: { stringValue: "" },
});
const completeBoth = await updateDocument(`dapuk_disposisi/${bothEmptyId}`, {
  arahanTeknis: { stringValue: "Arahan teknis lengkap." },
  tenggatWaktu: { stringValue: "2099-01-01T00:00:00.000Z" },
  diverifikasiAdminId: { stringValue: localId },
  diverifikasiAdminNama: { stringValue: "Pimpinan Rules Test" },
  updatedAt: { stringValue: new Date().toISOString() },
}, ["arahanTeknis", "tenggatWaktu", "diverifikasiAdminId", "diverifikasiAdminNama", "updatedAt"]);
assert.equal(completeBoth.status, 200, `Pimpinan seharusnya boleh mengisi kedua parameter kosong: ${await completeBoth.text()}`);

const picChangeId = `rules-pic-${crypto.randomUUID()}`;
await seedDocument(`dapuk_disposisi/${picChangeId}`, {
  picId: { stringValue: "pic-asli" },
  status: { stringValue: "BELUM_DIBACA" },
  progress: { integerValue: "0" },
  arahanTeknis: { stringValue: "" },
  tenggatWaktu: { stringValue: "" },
});
const changePic = await updateDocument(`dapuk_disposisi/${picChangeId}`, {
  picId: { stringValue: "pic-lain" },
  arahanTeknis: { stringValue: "Arahan valid." },
  tenggatWaktu: { stringValue: "2099-01-01T00:00:00.000Z" },
  diverifikasiAdminId: { stringValue: localId },
  diverifikasiAdminNama: { stringValue: "Pimpinan Rules Test" },
  updatedAt: { stringValue: new Date().toISOString() },
}, ["picId", "arahanTeknis", "tenggatWaktu", "diverifikasiAdminId", "diverifikasiAdminNama", "updatedAt"]);
assert.equal(changePic.status, 403, `Pimpinan tidak boleh mengganti PIC: ${await changePic.text()}`);

console.log("Firestore Rules passed: Pimpinan can complete blank parameters but cannot overwrite them or change PIC.");
