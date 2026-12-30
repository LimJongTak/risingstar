import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { apply, Save } from "./game";
initializeApp();
export const manageClub = onCall(
  { region: "asia-northeast3", maxInstances: 3 },
  async (req) => {
    if (!req.auth)
      throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
    const db = getFirestore(),
      ref = db.collection("saves").doc(req.auth.uid);
    await db.runTransaction(async (tx) => {
      const old = (await tx.get(ref)).data() as Save | undefined;
      try {
        tx.set(ref, apply(old, req.data));
      } catch (err) {
        throw new HttpsError(
          "failed-precondition",
          err instanceof Error ? err.message : "요청 실패",
        );
      }
    });
    return { ok: true };
  },
);
