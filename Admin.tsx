import { useState, useRef } from "react";
import { ops, logout, google } from "./client";
import { teams } from "./functions/game";
import "./admin.css";
const help =
  "status · 저장 수 / show UID · 구단 조회 / adjust UID 금액 사유 · 자금 조정(만원) / logs · 최근 30건 / clear";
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
      if (cmd === "logout") {
        await logout();
        history.current = [];
        pos.current = 0;
        set([help]);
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
