import { useState, useRef } from "react";
import { ops, logout, google } from "./client";
import { teams } from "./functions/game";
import "./admin.css";
const help =
  "balance 가격 MVP% 올스타% 강화7개확률 사유 / gift 금액(만원) 시간 제목 (이전 전체 우편 교체) / " +
  "roster · player P12345 구단번호 슬롯 이름 OVR KBO주소 사유 · removeplayer P12345 사유 (구단 0~9, 타자 0~8, 선발 9~13, 불펜 14~16, 신규 게임만 반영) / " +
  "status · 저장 수 / show UID · 구단 조회 / adjust UID 금액 사유 · 자금 조정(만원) / logs · 최근 30건 / clear · find 닉네임 · parts|guards UID 수량 사유 · block|unblock|backup|restore UID 사유 · notice|maintenance on|off 사유 · config";
export function Admin() {
  const [lines, set] = useState([help]),
    [text, input] = useState(""),
    [busy, lock] = useState(false);
  const history = useRef<string[]>([]),
    pos = useRef(0);
  async function run(line: string) {
    if (busy || !line.trim()) return;
    const [cmd, uid, n, ...rest] = line.trim().split(/\s+/);
    const reason = rest.join(" "),
      delta = Number(n);
    if (cmd === "clear") {
      set([help]);
      input("");
      return;
    }
    lock(true);
    input("");
    history.current.push(line);
    pos.current = history.current.length;
    const out = (s: string) => set((v) => [...v.slice(-59), s]);
    out("rs > " + line);
    try {
      if (["player", "removeplayer", "roster"].includes(cmd)) {
        const snapshot = (await ops({ cmd: "roster" })).data as any;
        if (cmd === "roster") {
          out(JSON.stringify(snapshot, null, 2));
          return;
        }
        const [slot, name, ovr, source, ...why] = rest;
        const data =
          cmd === "player"
            ? {
                row: {
                  id: uid,
                  team: Number(n),
                  slot: Number(slot),
                  name,
                  ovr: Number(ovr),
                  source,
                },
                reason: why.join(" "),
              }
            : { reason: [n, ...rest].join(" ") };
        if (confirm(`선수 원본 변경 (신규 게임만 적용)\n${line}`))
          out(
            JSON.stringify(
              (await ops({ cmd, uid, rev: snapshot.revision, ...data })).data,
            ),
          );
        return;
      }
      if (["balance", "gift"].includes(cmd)) {
        const current = (await ops({ cmd: "config" })).data as any;
        const args = [uid, n, ...rest];
        const params =
          cmd === "balance"
            ? {
                rev: current.rules?.version ?? 0,
                values: args.slice(0, 10).map(Number),
                reason: args.slice(10).join(" "),
              }
            : {
                rev: current.mail?.version ?? 0,
                delta: Number(uid),
                hours: Number(n),
                reason: rest.join(" "),
              };
        if (confirm(`전체 계정에 적용 · 기존 설정 교체\n${line}`))
          out(JSON.stringify((await ops({ cmd, ...params })).data));
        return;
      }
      if (cmd === "logout") {
        await logout();
        history.current = [];
        pos.current = 0;
        set([help]);
        return;
      }
      if (
        [
          "find",
          "config",
          "parts",
          "guards",
          "block",
          "unblock",
          "backup",
          "restore",
          "notice",
          "maintenance",
        ].includes(cmd)
      ) {
        const query = ["find", "config"].includes(cmd),
          global = ["notice", "maintenance"].includes(cmd),
          item = ["parts", "guards"].includes(cmd);
        const why = item ? reason : [n, ...rest].join(" ");
        const info =
          query || global
            ? null
            : ((await ops({ cmd: "show", uid })).data as any);
        if (
          !query &&
          !confirm(
            `${line}\n${info?.name ?? "전체 서버"} · 백업은 기존 슬롯을 대체하며 복원은 현재 저장과 교환합니다. 실행하시겠습니까?`,
          )
        )
          return;
        out(
          JSON.stringify(
            (
              await ops({
                cmd,
                uid: uid ?? "",
                reason: why,
                delta: item ? delta : 0,
                rev: info?.rev ?? 0,
              })
            ).data,
            null,
            2,
          ),
        );
        return;
      }
      if (cmd === "login") await google();
      if (!["status", "login", "logs", "show", "adjust"].includes(cmd)) {
        out(help);
        return;
      }
      const res = await ops({
        cmd: cmd === "login" ? "status" : cmd === "adjust" ? "show" : cmd,
        uid: uid ?? "",
      });
      const data = res.data as Record<string, unknown>;
      if (cmd === "adjust") {
        if (
          !Number.isSafeInteger(delta) ||
          !delta ||
          Math.abs(delta) > 10000 ||
          reason.length < 4 ||
          reason.length > 120
        )
          throw Error("금액 ±1~10000, 사유 4~120자");
        if (
          !confirm(
            `${uid} · ${data.name} / ${teams[Number(data.team)]}\n${data.funds} → ${Number(data.funds) + delta}만원\n${reason}\n변경 이력이 기록됩니다.`,
          )
        ) {
          out("취소됨");
          return;
        }
        out(
          JSON.stringify(
            (await ops({ cmd, uid, delta, reason, rev: data.rev })).data,
            null,
            2,
          ),
        );
      } else
        out(
          JSON.stringify(
            cmd === "show" ? { ...data, team: teams[Number(data.team)] } : data,
            null,
            2,
          ),
        );
    } catch (e) {
      out("! " + (e instanceof Error ? e.message : "요청 실패"));
    } finally {
      lock(false);
    }
  }
  return (
    <main className="ops">
      <header>
        <strong>RS / OPS</strong>
        <b>{import.meta.env.VITE_TARGET === "live" ? "LIVE" : "EMULATOR"}</b>
        <a href="/">게임으로</a>
      </header>
      <aside>
        {[
          "find",
          "parts",
          "guards",
          "block",
          "unblock",
          "backup",
          "restore",
          "notice",
          "maintenance",
          "config",
        ].map((k) => (
          <button key={k} onClick={() => input(k + " ")}>
            {k}
          </button>
        ))}
        {Object.entries({
          login: "Google 인증",
          status: "현황",
          show: "UID 조회",
          adjust: "재화 조정",
          logs: "감사 기록",
          clear: "지우기",
          logout: "로그아웃",
        }).map(([key, v]) => (
          <button
            key={key}
            disabled={busy}
            onClick={() => {
              if (["show", "adjust"].includes(key)) {
                input(key + " ");
                document.getElementById("cmd")?.focus();
              } else run(key);
            }}
          >
            {v}
          </button>
        ))}
      </aside>
      <section>
        <small>OPERATIONS / 관리자 전용 · ↑ ↓ 명령 기록</small>
        <div
          role="log"
          ref={(el) => {
            if (el) el.scrollTop = el.scrollHeight;
          }}
        >
          {lines.map((s, i) => (
            <pre key={i}>{s}</pre>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(text);
          }}
        >
          <b>rs &gt;</b>
          <input
            autoComplete="off"
            id="cmd"
            aria-label="명령어"
            value={text}
            placeholder="help"
            onKeyDown={(e) => {
              if (["ArrowUp", "ArrowDown"].includes(e.key)) {
                e.preventDefault();
                pos.current = Math.max(
                  0,
                  Math.min(
                    history.current.length,
                    pos.current + (e.key === "ArrowUp" ? -1 : 1),
                  ),
                );
                input(history.current[pos.current] ?? "");
              }
            }}
            onChange={(e) => input(e.target.value)}
          />
          <button disabled={busy}>{busy ? "처리 중" : "실행"}</button>
        </form>
      </section>
    </main>
  );
}
