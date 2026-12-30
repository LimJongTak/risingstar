import { archive } from "./front";
import { rosters } from "./game";
import { defaults } from "./live";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { career } from "./career";
import { apply, Save } from "./game";
import { seedRoster, confirmedRows } from "./game";
import { updateRoster, type RecordRow } from "./master";
import { award, tune } from "./live";
initializeApp();
export const manageClub = onCall(
  { region: "asia-northeast3", maxInstances: 3 },
  async (req) => {
    if (!req.auth)
      throw new HttpsError("unauthenticated", "로그인이 필요합니다.");
    const db = getFirestore(),
      ref = db.collection("saves").doc(req.auth.uid);
    await db.runTransaction(async (tx) => {
      const conf = (await tx.get(db.doc("operations/live"))).data();
      if (conf?.maintenance)
        throw new HttpsError("unavailable", conf.notice || "점검 중입니다.");
      if (
        (await tx.get(db.collection("restrictions").doc(ref.id))).get(
          "blocked",
        ) === true
      )
        throw new HttpsError("permission-denied", "게임 이용 제한 중입니다.");
      const old = (await tx.get(ref)).data() as Save | undefined;
      try {
        const rules = conf?.rules ?? defaults;
        if (
          ["pack", "pack10", "forge", "guard"].includes(req.data?.type) &&
          req.data.version !== rules.version
        )
          throw Error("운영 설정이 변경됐습니다. 새로고침 후 다시 확인하세요.");
        let next: Save;
        if (["daily", "mail"].includes(req.data?.type)) {
          if (!old || req.data.rev !== old.rev) throw Error("저장 상태 확인");
          const { amount, key } = award(req.data.type, Date.now(), conf?.mail);
          if (req.data.type === "mail" && key !== "mail-" + req.data.mailId)
            throw Error("이벤트 변경 · 새로고침 필요");
          const receipt = ref.collection("receipts").doc(key);
          if ((await tx.get(receipt)).exists) throw Error("이미 수령했습니다.");
          next = {
            ...old,
            rev: old.rev + 1,
            funds: old.funds + amount,
            last: `보상 수령 · ${amount}만원`,
          };
          tx.create(receipt, { amount, at: FieldValue.serverTimestamp() });
        } else next = apply(old, req.data, Math.random, rules);
        if (!old) {
          const rows: RecordRow[] =
            (await tx.get(db.doc("catalog/active"))).get("rows") ?? [];
          next.master = confirmedRows(rows);
          seedRoster(next, next.master);
        }
        if (old && req.data.type === "next")
          tx.set(
            ref.collection("seasons").doc(String(old.club!.year)),
            archive(old, rosters(old)),
          );
        tx.set(ref, next);
        tx.set(db.collection("activity").doc(ref.id), { last: Date.now() });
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
import { adjustment, itemBalance } from "./policy";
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
    const config = db.doc("operations/live");
    if (cmd === "roster" || cmd === "player" || cmd === "removeplayer") {
      const ref = db.doc("catalog/active");
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref),
          rows: RecordRow[] = snap.get("rows") ?? [],
          revision: number = snap.get("revision") ?? 0;
        if (cmd === "roster") return { revision, rows };
        if (
          revision !== rev ||
          typeof reason !== "string" ||
          reason.trim().length < 4 ||
          reason.length > 120
        )
          throw new HttpsError("failed-precondition", "버전 또는 사유 확인");
        let updated: RecordRow[];
        try {
          updated =
            cmd === "player"
              ? updateRoster(rows, req.data.row)
              : rows.filter((p) => p.id !== uid);
          if (cmd === "removeplayer" && updated.length === rows.length)
            throw Error("등록 ID 없음");
        } catch (e) {
          throw new HttpsError("invalid-argument", String(e));
        }
        const id = cmd === "player" ? req.data.row.id : uid;
        tx.set(ref, { revision: revision + 1, rows: updated });
        tx.create(logs.doc(), {
          actor,
          cmd,
          reason,
          before: rows.find((r) => r.id === id) ?? null,
          after: updated.find((r) => r.id === id) ?? null,
          time: FieldValue.serverTimestamp(),
        });
        return { revision: revision + 1, count: updated.length };
      });
    }
    if (["balance", "gift"].includes(cmd))
      return db.runTransaction(async (tx) => {
        const active = (await tx.get(config)).data() ?? {};
        const log = logs.doc();
        if (
          typeof reason !== "string" ||
          reason.trim().length < 4 ||
          reason.length > 120
        )
          throw new HttpsError("invalid-argument", "사유 4~120자");
        const key = cmd === "balance" ? "rules" : "mail";
        const before = active[key] ?? null;
        if ((before?.version ?? 0) !== rev)
          throw new HttpsError("aborted", "설정 변경됨");
        let after;
        if (cmd === "balance") {
          try {
            after = tune(req.data.values, rev);
          } catch (e) {
            throw new HttpsError("invalid-argument", String(e));
          }
        } else {
          const hours = req.data.hours;
          if (
            !Number.isInteger(hours) ||
            hours < 1 ||
            hours > 168 ||
            !Number.isInteger(delta) ||
            delta < 1 ||
            delta > 10000
          )
            throw new HttpsError(
              "invalid-argument",
              "보상 1~10000만원 · 1~168시간",
            );
          after = {
            version: rev + 1,
            id: log.id,
            amount: delta,
            until: Date.now() + hours * 3600000,
            title: reason,
          };
        }
        tx.set(config, { [key]: after }, { merge: true });
        tx.create(log, {
          actor,
          cmd,
          before,
          after,
          reason,
          time: FieldValue.serverTimestamp(),
        });
        return after;
      });
    if (cmd === "find") {
      if (typeof uid !== "string" || !uid || uid.length > 12)
        throw new HttpsError("invalid-argument", "닉네임 입력");
      return (await saves.where("name", "==", uid).limit(30).get()).docs.map(
        (d) => ({ uid: d.id, team: d.get("team"), name: d.get("name") }),
      );
    }
    if (cmd === "config") return (await config.get()).data() ?? {};
    if (cmd === "notice" || cmd === "maintenance") {
      if (
        typeof reason !== "string" ||
        reason.length < 4 ||
        reason.length > 120 ||
        !["on", "off"].includes(uid)
      )
        throw new HttpsError("invalid-argument", "on/off 및 사유 4~120자");
      return db.runTransaction(async (tx) => {
        const before = (await tx.get(config)).data() ?? {};
        const after = {
          ...before,
          [cmd]: cmd === "notice" ? (uid === "on" ? reason : "") : uid === "on",
        };
        tx.set(config, after);
        tx.create(logs.doc(), {
          actor,
          cmd,
          reason,
          before,
          after,
          time: FieldValue.serverTimestamp(),
        });
        return after;
      });
    }
    const active = async (days: number) =>
      (
        await db
          .collection("activity")
          .where("last", ">=", Date.now() - days * 86400000)
          .count()
          .get()
      ).data().count;
    if (cmd === "status")
      return {
        saves: (await saves.count().get()).data().count,
        operator: actor,
        active24h: await active(1),
        active30d: await active(30),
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
          parts: s.club?.parts ?? 5,
          guards: s.club?.guards ?? 0,
          blocked:
            (await tx.get(db.collection("restrictions").doc(uid))).get(
              "blocked",
            ) === true,
          rev: s.rev,
        };
      if (
        ["parts", "guards", "block", "unblock", "backup", "restore"].includes(
          cmd,
        )
      ) {
        if (
          uid === actor ||
          rev !== s.rev ||
          typeof reason !== "string" ||
          reason.trim().length < 4 ||
          reason.length > 120
        )
          throw new HttpsError(
            "failed-precondition",
            "본인 변경 금지 · 버전 및 사유 확인",
          );
        const snap = db.collection("backups").doc(uid),
          ban = db.collection("restrictions").doc(uid);
        let before: number | boolean = s.rev,
          after: number | boolean = s.rev + 1;
        if (cmd === "backup") {
          tx.set(snap, { save: s, actor, time: FieldValue.serverTimestamp() });
          after = s.rev;
        } else if (cmd === "restore") {
          const saved = (await tx.get(snap)).get("save") as Save | undefined;
          if (!saved) throw new HttpsError("not-found", "백업 없음");
          tx.set(ref, { ...saved, rev: s.rev + 1, last: "운영 백업 복원" });
          tx.set(snap, { save: s, actor, time: FieldValue.serverTimestamp() });
        } else if (cmd === "block" || cmd === "unblock") {
          before = (await tx.get(ban)).get("blocked") === true;
          after = cmd === "block";
          tx.set(ban, { blocked: after });
          tx.update(ref, { rev: s.rev + 1 });
        } else {
          const club = s.club ?? career(),
            key = cmd === "parts" ? "parts" : "guards";
          before = club[key];
          try {
            const balance = itemBalance(club[key], delta);
            club[key] = balance;
            after = balance;
          } catch {
            throw new HttpsError(
              "invalid-argument",
              "수량 ±1~500 및 잔량 확인",
            );
          }
          tx.update(ref, {
            club,
            rev: s.rev + 1,
            last: `운영자 ${key} 조정 ${delta}`,
          });
        }
        tx.create(logs.doc(), {
          actor,
          uid,
          cmd,
          rev,
          reason,
          before,
          after,
          time: FieldValue.serverTimestamp(),
        });
        return { uid, cmd, before, after };
      }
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

export const bulletin = onCall(
  { region: "asia-northeast3", maxInstances: 2 },
  async (req) => {
    if (!req.auth) throw new HttpsError("unauthenticated", "로그인 필요");
    const d = (await getFirestore().doc("operations/live").get()).data();
    return {
      rules: d?.rules ?? defaults,
      mail: d?.mail ?? null,
      notice: d?.notice || "",
      maintenance: d?.maintenance === true,
    };
  },
);
