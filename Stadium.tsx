import { useEffect, useState } from "react";
import { teams, rosters, type Save } from "./functions/game";
import { schedule, type League } from "./functions/league";
export const colors = [
  "#c02238",
  "#a51b4e",
  "#1b50ba",
  "#ce501b",
  "#12427c",
  "#283e65",
  "#bc233c",
  "#525467",
  "#285980",
  "#7c2443",
];
const crestCodes = ["HT", "LG", "SS", "HH", "LT", "OB", "SK", "KT", "NC", "WO"];
export function Crest({ id }: { id: number }) {
  const code = crestCodes[id];
  const [missing, setMissing] = useState("");
  if (code && code !== missing) {
    return (
      <img
        key={code}
        className="team-emblem"
        src={`/emblems/${code}.png`}
        alt=""
        width={81}
        height={59}
        onError={() => setMissing(code)}
      />
    );
  }
  return (
    <span aria-hidden className="crest" style={{ backgroundColor: colors[id] }}>
      {teams[id].split(" ")[0]}
    </span>
  );
}
export function Diamond() {
  return (
    <svg className="diamond" viewBox="0 0 400 360" aria-hidden>
      <defs>
        <pattern
          id="grass"
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="40" height="40" fill="#156052" />
          <rect width="20" height="40" fill="#1c7661" />
        </pattern>
      </defs>
      {[176, 161, 146].map((r) => (
        <circle
          key={r}
          cx="200"
          cy="180"
          r={r}
          fill="none"
          stroke="#addfda"
          strokeOpacity=".3"
          strokeWidth="9"
          strokeDasharray="2 4"
        />
      ))}
      <path
        d="M200 303 L18 121 Q200 -73 382 121Z"
        fill="url(#grass)"
        stroke="#d6c295"
        strokeWidth="6"
      />
      <path d="M200 303L98 201Q200 90 302 201Z" fill="#cb8e64" />
      <path
        d="M200 303l-72 -72 72 -72 72 72z"
        stroke="white"
        fill="#18715a"
        strokeWidth="3"
      />
      <circle cx="200" cy="231" r="13" fill="#d9a47b" />
      {[
        [200, 303],
        [128, 231],
        [200, 159],
        [272, 231],
      ].map(([x, y]) => (
        <rect
          key={x + "-" + y}
          x={x - 6}
          y={y - 6}
          width="12"
          height="12"
          transform={`rotate(45 ${x} ${y})`}
          fill="white"
        />
      ))}
    </svg>
  );
}
export function Dock() {
  const [at, set] = useState("club");
  const links = [
    ["club", "구단"],
    ["match", "경기"],
    ["front", "프런트"],
    ["strategy", "전략실"],
    ["league", "순위"],
    ["training", "훈련"],
  ];
  useEffect(() => {
    const update = () =>
      set(
        links
          .filter(
            ([k]) =>
              (document.getElementById(k)?.getBoundingClientRect().top ??
                Infinity) < 155,
          )
          .pop()?.[0] ?? "club",
      );
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return (
    <nav className="dock" aria-label="게임 메뉴">
      {links.map(([k, v]) => (
        <a
          key={k}
          aria-current={at === k ? "location" : undefined}
          href={"#" + k}
        >
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          >
            <path
              d={
                (
                  {
                    club: "M12 2 3 6v6q1 6 9 10 8-4 9-10V6Z M8 11l3 3 5-5",
                    match: "M12 2 2 12l10 10 10-10Z M12 9l-3 3 3 3 3-3Z",
                    front: "M3 8h18v12H3z M8 8V4h8v4 M3 12h18 M12 11v4",
                    strategy: "M3 3h7v7H3z M14 14h7v7h-7z M14 6h6v4 M4 14v4h6",
                    league: "M3 21V11h6v10M9 21V4h6v17M15 21v-7h6v7Z M2 21h20",
                    training: "M2 8v8M6 5v14M6 12h12M18 5v14M22 8v8",
                  } as Record<string, string>
                )[k]
              }
            />
          </svg>
          {v}
        </a>
      ))}
    </nav>
  );
}
type Box = NonNullable<League["box"]>;
export function Replay({ box, s }: { box: Box; s: Save }) {
  const end = Math.max(9, ...box.lines.map((x) => x.runs.length));
  const [step, set] = useState(end),
    [auto, play] = useState(false);
  useEffect(() => {
    if (!auto) return;
    if (step >= end) {
      play(false);
      return;
    }
    const timer = setTimeout(() => set(step + 1), 1150);
    return () => clearTimeout(timer);
  }, [auto, step, end]);
  const clubs = rosters(s),
    totals = box.lines.map((v) =>
      v.runs.slice(0, step).reduce((a, b) => a + b, 0),
    ),
    events = box.events.filter((v) => parseInt(v) <= step);
  return (
    <>
      <div className="duel">
        {box.teams.map((id, i) => (
          <div key={id} className={totals[i] > totals[1 - i] ? "ahead" : ""}>
            <Crest id={id} />
            <strong>{teams[id]}</strong>
            <span>{totals[i]}</span>
          </div>
        ))}
        <small>{step === end ? "FINAL" : step + "회"}</small>
      </div>
      <div className="scrollBox">
        <table aria-label="이닝별 전광판">
          <thead>
            <tr>
              {[
                "팀",
                ...Array.from({ length: end }, (_, i) => i + 1),
                "R",
                "H",
                "BB",
              ].map((v) => (
                <th key={v}>{v}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {box.lines.map((line, i) => (
              <tr key={i}>
                <th>{teams[box.teams[i]].split(" ")[0]}</th>
                {Array.from({ length: end }, (_, k) => (
                  <td
                    key={k}
                    className={k < step && line.runs[k] ? "scoreRun" : ""}
                  >
                    {k >= step ? "·" : (line.runs[k] ?? "×")}
                  </td>
                ))}
                <td>{totals[i]}</td>
                <td>{step === end ? line.hits : "–"}</td>
                <td>{step === end ? line.bb : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => {
          if (step === end) set(0);
          play(!auto);
        }}
      >
        {auto ? "일시정지" : step === end ? "득점 다시보기" : "이어서 보기"}
      </button>
      <button
        onClick={() => {
          play(false);
          set(end);
        }}
      >
        최종 결과
      </button>
      <details>
        <summary>득점 기록 · 최근 {events.length}건</summary>
        {events.map((v, i) => (
          <p key={i}>
            {v.replace(
              /(\d+)번 슬롯/,
              (_, n) =>
                clubs[box.teams[v.includes("회말") ? 1 : 0]].players[+n - 1]
                  ?.name ?? "타자",
            )}
          </p>
        ))}
      </details>
    </>
  );
}
export function Stadium({
  s,
  busy,
  go,
}: {
  s: Save;
  busy: boolean;
  go: () => void;
}) {
  const r = s.league?.round ?? 0,
    box = s.league?.box,
    club = s.league?.clubs[s.team],
    champ = s.club?.champ ?? -1;
  const pair = schedule(r).find((x) => x.includes(s.team))!;
  return (
    <section id="match" className="broadcast">
      <div className="strip">
        <b>{s.club?.year ?? 2027} / 정규시즌</b>
        <span>
          {club?.w ?? 0}승 {club?.l ?? 0}패 {club?.d ?? 0}무
        </span>
        <span>{r} / 144</span>
      </div>
      <progress aria-label="시즌 진행" max={144} value={r} />
      {champ >= 0 && (
        <div className="trophy">
          ★ KOREAN SERIES CHAMPIONS <h2>{teams[champ]} 우승</h2>
        </div>
      )}
      {box && <Replay box={box} key={r} s={s} />}
      {r < 144 ? (
        <div className="fixture54">
          <div className="gameNo">
            NEXT GAME / {String(r + 1).padStart(3, "0")}{" "}
            <span>다음 경기 · 선발 예고</span>
          </div>
          <div className="pitchers54">
            {pair.map((id, i) => {
              const team = rosters(s)[id],
                p = team.players[9 + (team.rotation?.[r % 5] ?? r % 5)];
              return (
                <div
                  key={id}
                  style={{ "--stripe": colors[id] } as React.CSSProperties}
                >
                  <small>{i ? "HOME · 홈" : "AWAY · 원정"}</small>
                  <Crest id={id} />
                  <strong>{teams[id]}</strong>
                  <span>
                    {p.name} · OVR {p.ovr}
                  </span>
                </div>
              );
            })}
            <b aria-hidden="true">VS</b>
          </div>
          <button disabled={busy} className="go" onClick={go}>
            정규시즌 1경기 →
          </button>
        </div>
      ) : (
        <a href="#front">가을 야구 · 재계약 · 드래프트로 이동 ↓</a>
      )}
    </section>
  );
}
export function CardFace({ label }: { label: string }) {
  const [season, detail = ""] = label.split(" · ");
  const id = teams.findIndex((t) => detail.startsWith(t + " "));
  if (id < 0) return <strong>{label}</strong>;
  return (
    <div className="cardFace">
      <small>{season}</small>
      <Crest id={id} />
      <strong>{detail.slice(teams[id].length + 1).split(" #")[0]}</strong>
      <span>{teams[id]}</span>
    </div>
  );
}
export function Pulls({ cards }: { cards: string[] }) {
  return (
    <section aria-label="카드 개봉 결과">
      <div className="pack52" role="status">
        <b>최근 개봉 · {cards.length}장</b>
        <span>
          MVP {cards.filter((k) => k.includes(" MVP ")).length} · 올스타{" "}
          {cards.filter((k) => k.includes(" 올스타 ")).length}
        </span>
      </div>
      <div className="pulls">
        {cards.map((k, i) => (
          <div
            key={i}
            style={{ animationDelay: i * 70 + "ms" }}
            data-rank={k.includes(" MVP ") ? 2 : k.includes(" 올스타 ") ? 1 : 0}
          >
            <span aria-hidden="true" className="crest52">
              {k.includes(" MVP ") ? "♛" : k.includes(" 올스타 ") ? "★" : "◆"}
            </span>
            <CardFace label={k} />
          </div>
        ))}
      </div>
    </section>
  );
}
