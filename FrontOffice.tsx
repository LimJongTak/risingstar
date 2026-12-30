import { Ceremony } from "./Winter";
import { useState } from "react";
import { type Save, teams, rosters } from "./functions/game";
import { quote, bonuses, type Archive } from "./functions/front";
import "./office.css";
export default function FrontOffice({
  s,
  busy,
  go,
  local,
}: {
  s: Save;
  busy: boolean;
  go: (type: string, id: number, focus: number) => void;
  local: boolean;
}) {
  const [other, O] = useState((s.team + 1) % 10),
    [mask, M] = useState(0),
    [year, Y] = useState((s.club?.year ?? 2027) - 1),
    [a, A] = useState<Archive>(),
    [team, T] = useState(s.team),
    [msg, E] = useState("");
  const clubs = rosters(s),
    keys = Object.keys(s.club?.cards ?? {}).sort(),
    active = s.club?.equipped ?? {},
    boost = bonuses(s, teams),
    count = Object.values(active).filter((k) =>
      k.includes(" · " + teams[s.team] + " "),
    ).length;
  const n = s.players.filter((_, i) => mask & (1 << i)).length,
    deal = n >= 2 ? quote(s, clubs, other, mask) : null,
    record = a?.teams[team];
  return (
    <section className="office">
      <b>구단 전략실</b>
      <details>
        <summary>
          실전 카드 · 팀 컬러 {count}/3 {count >= 3 ? "활성" : ""}
        </summary>
        <p>
          같은 이름의 선수에게 장착하세요. 자팀 카드 3장부터 전원 +1 · 강화
          2단계마다 +1
        </p>
        {s.players.map((p, i) => (
          <label key={i}>
            {p.name} · 실전 +{boost[i]}
            <select
              disabled={busy}
              value={active[i] ?? ""}
              onChange={(e) => go("equip", i, keys.indexOf(e.target.value))}
            >
              <option value="">미장착</option>
              {keys
                .filter((k) => k.endsWith(" " + p.name))
                .map((k) => (
                  <option
                    key={k}
                    disabled={
                      active[i] !== k && Object.values(active).includes(k)
                    }
                  >
                    {k}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </details>
      <details>
        <summary>복수 트레이드 · 개막 전</summary>
        <select
          value={other}
          onChange={(e) => {
            O(+e.target.value);
            M(0);
          }}
        >
          {teams.map(
            (v, i) =>
              i !== s.team && (
                <option value={i} key={i}>
                  {v}
                </option>
              ),
          )}
        </select>
        <p>같은 자리의 선수 2~3쌍 선택 · 숫자는 OVR</p>
        {s.players.map((p, i) => {
          const q = clubs[other].players[i];
          return (
            <button
              key={i}
              aria-pressed={!!(mask & (1 << i))}
              disabled={busy || (!(mask & (1 << i)) && n === 3)}
              onClick={() => M(mask ^ (1 << i))}
            >
              {p.pos} · {p.name} {p.ovr} ↔ {q.name} {q.ovr}
            </button>
          );
        })}
        {deal && (
          <button
            className="go"
            disabled={
              busy || !deal.accepted || !!s.league?.round || s.funds < deal.cost
            }
            onClick={() => {
              if (
                confirm("선택한 선수 및 장비를 교환하고 카드를 해제할까요?")
              ) {
                go("bundle", mask, other);
                M(0);
              }
            }}
          >
            {deal.accepted
              ? `${n}대${n} 교환 · ${deal.cost}만원`
              : "전력 차이로 거절"}
          </button>
        )}
      </details>
      <details>
        <summary>역대 시즌 기록실</summary>
        <input
          type="number"
          aria-label="시즌 연도"
          value={year}
          onChange={(e) => Y(+e.target.value)}
        />
        <button
          onClick={async () => {
            A(undefined);
            try {
              const data = local
                ? JSON.parse(
                    localStorage.getItem("rs.club.v1." + year) ?? "null",
                  )
                : await (await import("./client")).season(year);
              A(data);
              E(data ? "" : "보관 기록 없음");
            } catch {
              E("조회 실패");
            }
          }}
        >
          기록 조회
        </button>
        {msg}
        {a && record && (
          <>
            <h3>
              {a.year} 우승 · {teams[a.champ]}
            </h3>
            <Ceremony data={a} />
            <select value={team} onChange={(e) => T(+e.target.value)}>
              {teams.map((v, i) => (
                <option key={i} value={i}>
                  {v}
                </option>
              ))}
            </select>
            <p>
              {record.w}승 {record.l}패 {record.d}무 · 득점 {record.rf} / 실점{" "}
              {record.ra}
            </p>
            {record.bat.map((p, i) => (
              <div key={i}>
                {record.players[i].name} ·{" "}
                {p.ab ? (p.h / p.ab).toFixed(3) : "—"} · {p.h}안타 {p.hr}홈런{" "}
                {p.rbi}타점 {p.bb}볼넷 {p.k}삼진
              </div>
            ))}
            <hr />
            {record.pitch.map((p, i) => (
              <div key={i}>
                {record.players[i + 9].name} · ERA{" "}
                {p.outs ? ((27 * p.er) / p.outs).toFixed(2) : "—"} ·{" "}
                {Math.floor(p.outs / 3)}.{p.outs % 3}이닝 {p.er}자책 {p.h}피안타{" "}
                {p.bb}볼넷 {p.k}K
              </div>
            ))}
          </>
        )}
      </details>
    </section>
  );
}
