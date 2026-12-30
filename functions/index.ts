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

import { getAuth } from "firebase-admin/auth";
import { FieldValue } from "firebase-admin/firestore";
import { adjustment } from "./policy";
export const operations = onCall(
  { region: "asia-northeast3", maxInstances: 2 },
  async (req) => {
    const actor = req.auth?.uid;
    if (!actor || req.auth?.token.admin !== true)
      throw new HttpsError("permission-denied", "관리자 전용입니다.");
    const user = await getAuth().getUser(actor);
    if (user.disabled || user.customClaims?.admin !== true)
      throw new HttpsError("permission-denied", "권한이 없습니다.");
    const db = getFirestore(),
      saves = db.collection("saves"),
      logs = db.collection("adminLogs");
    const { cmd, uid, delta, reason, rev } = req.data ?? {};
    if (cmd === "status")
      return {
        saves: (await saves.count().get()).data().count,
        operator: actor,
      };
    if (cmd === "logs")
      return (await logs.orderBy("time", "desc").limit(30).get()).docs.map(
        (d) => ({ ...d.data(), time: d.get("time").toDate().toISOString() }),
      );
    if (typeof uid !== "string" || !/^[-A-Za-z0-9_]{1,128}$/.test(uid))
      throw new HttpsError("invalid-argument", "UID 오류");
    const ref = saves.doc(uid);
    return db.runTransaction(async (tx) => {
      const s = (await tx.get(ref)).data() as Save | undefined;
      if (!s) throw new HttpsError("not-found", "저장 기록 없음");
      if (cmd === "show")
        return {
          uid,
          name: s.name,
          team: s.team,
          year: s.club?.year ?? 2027,
          round: s.league?.round ?? 0,
          funds: s.funds,
          rev: s.rev,
        };
      if (cmd !== "adjust" || uid === actor || rev !== s.rev)
        throw new HttpsError(
          "failed-precondition",
          "본인 변경 불가 · 최신 상태를 조회하세요.",
        );
      let after: number;
      try {
        after = adjustment(s.funds, delta, reason);
      } catch {
        throw new HttpsError(
          "invalid-argument",
          "금액 ±1~10000, 사유 4~120자, 잔액 확인",
        );
      }
      tx.update(ref, {
        funds: after,
        rev: rev + 1,
        last: `운영자 정산 ${delta}만원`,
      });
      tx.create(logs.doc(), {
        actor,
        uid,
        delta,
        reason,
        before: s.funds,
        after,
        rev,
        time: FieldValue.serverTimestamp(),
      });
      return { uid, before: s.funds, after, rev: rev + 1 };
    });
  },
);
