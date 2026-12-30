import { Defense } from "./Defense";
import { Crest } from "./Stadium";
import { useState } from "react";
import { lineup, rosters, teams, type Save } from "./functions/game";
import {
  schedule,
  newLeague,
  batValues,
  pitchValues,
  batTitles,
  pitchTitles,
  appearances,
} from "./functions/league";
import "./league.css";
export function LeaguePanel({
  s,
  busy,
  command,
}: {
  s: Save;
  busy: boolean;
  command: (t: string, id: number) => void;
}) {
  const [tab, T] = useState(0),
    [col, C] = useState(0),
    [mine, M] = useState(false);
  const l = s.league ?? newLeague(),
    clubs = rosters(s),
    r = l.round;
  const [a, x, y, h] = l.last.split(":").map(Number),
    pair = schedule(r).find((p) => p.includes(s.team))!;
  const orders = lineup(s);
  const titles = ["승률 승 패 무 득점 실점".split(" "), batTitles, pitchTitles][
    tab
  ];
  const rows: { id: number; name: string; v: number[] }[] = [];
  l.clubs.forEach((c, id) => {
    const add = (name: string, ...v: number[]) => rows.push({ name, id, v });
    if (!tab) add(teams[id], c.w / (c.w + c.l), c.w, c.l, c.d, c.rf, c.ra);
    if (tab === 1)
      c.bat.forEach((b, i) => {
        if (
          ![0, 7, 8, 9].includes(col) ||
          appearances(b) >= Math.floor(3.1 * r)
        )
          add(clubs[id].players[i].name, ...batValues(b));
      });
    if (tab === 2)
      c.pitch.forEach((p, i) => {
        if (![0, 2, 18, 19].includes(col) || p.outs >= 3 * r)
          add(clubs[id].players[9 + i].name, ...pitchValues(p));
      });
  });
  const asc = tab === 2 && (col === 0 || col === 2);
  rows.sort(
    (a, b) =>
      Number(isNaN(a.v[col])) - Number(isNaN(b.v[col])) ||
      (asc ? 1 : -1) * (a.v[col] - b.v[col]),
  );
  function fmt(n: number, i: number) {
    if (!Number.isFinite(n)) return "–";
    if (tab === 2 && i === 3) return `${Math.floor(n / 3)}.${n % 3}`;
    if (tab === 2 && [0, 2, 18, 19].includes(i)) return n.toFixed(2);
    if (tab === 1 && i === 13) return n.toFixed(1) + "%";
    return i === 0 || (tab === 1 && [7, 8, 9].includes(i)) ? n.toFixed(3) : n;
  }
  let rank = 0;
  return (
    <section className="league">
      <b>REGULAR SEASON · {r} / 144</b>
      {r > 0 && (
        <h2>
          {teams[a]} {x} : {y} {teams[h]}
        </h2>
      )}
      {r === 144 ? (
        <h3>정규시즌 종료</h3>
      ) : (
        <>
          <p>
            다음 경기 · {teams[pair[0]]} @ {teams[pair[1]]}
          </p>
          <button
            className="go"
            disabled={busy}
            onClick={() => command("season", 1)}
          >
            1경기 진행
          </button>
          <button disabled={busy} onClick={() => command("season", 7)}>
            최대 7경기 진행
          </button>
        </>
      )}
      <Defense s={s} />{" "}
      <details>
        <summary style={{ cursor: "pointer", padding: "12px 0" }}>
          타순 · 선발 로테이션 편성{" "}
          {r < 144 &&
            ` / 다음 선발 ${s.players[9 + orders.rotation[r % 5]].name}`}
        </summary>
        <div className="grid">
          {(["order", "rotation"] as const).map((field) => (
            <div key={field}>
              <h3>{field === "order" ? "타순" : "선발 순서"}</h3>
              {orders[field].map((id, i) => {
                const p = s.players[id + (field === "order" ? 0 : 9)];
                return (
                  <div key={id}>
                    <button
                      aria-label={p.name + " 위로"}
                      disabled={busy || !i}
                      onClick={() => command(field, i - 1)}
                    >
                      ↑
                    </button>
                    <button
                      aria-label={p.name + " 아래로"}
                      disabled={busy || i === orders[field].length - 1}
                      onClick={() => command(field, i)}
                    >
                      ↓
                    </button>{" "}
                    {i + 1}. {p.name} · {p.pos} <b>{p.ovr}</b>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </details>
      <p>
        9이닝 무승부 허용 · 경기당 100만원 · 일괄 진행 중에는 훈련할 수
        없습니다.
      </p>
      {["팀 순위", "타자", "투수"].map((t, i) => (
        <button
          key={t}
          aria-pressed={i === tab}
          onClick={() => {
            T(i);
            C(0);
          }}
        >
          {t}
        </button>
      ))}
      <button aria-pressed={mine} onClick={() => M(!mine)}>
        내 구단만
      </button>
      <p>
        {tab === 0
          ? "승률은 무승부 제외"
          : tab === 1
            ? `타율·출루율·장타율·OPS 기준 ${Math.floor(3.1 * r)}타석 이상`
            : `ERA·WHIP·K/9·K/BB 기준 ${r}이닝 이상`}{" "}
        · 항목을 눌러 정렬
      </p>
      {!r ? (
        <p>첫 경기를 진행하면 순위가 표시됩니다.</p>
      ) : (
        <div className="scrollLeague">
          <table>
            <thead>
              <tr>
                <th>순위</th>
                <th>{tab ? "선수" : "구단"}</th>
                {titles.map((t, i) => (
                  <th key={t}>
                    <button aria-pressed={col === i} onClick={() => C(i)}>
                      {t}
                      {col === i ? (asc ? " ↑" : " ↓") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ name, id, v }, i) => {
                if (!i || !Object.is(rows[i - 1].v[col], v[col])) rank = i + 1;
                if (mine && id !== s.team) return null;
                return (
                  <tr
                    key={`${id}-${name}-${i}`}
                    className={id === s.team ? "myClub" : ""}
                  >
                    <td>
                      <b
                        className="rankChip"
                        data-place={Number.isFinite(v[col]) ? rank : 0}
                      >
                        {Number.isFinite(v[col]) ? rank : "–"}
                      </b>
                    </td>
                    <td>
                      <span className="rankClub">
                        <Crest id={id} />
                        {name}
                        {tab !== 0 && <small>{teams[id].split(" ")[0]}</small>}
                      </span>
                    </td>
                    {v.map((n, j) => (
                      <td className={col === j ? "statHighlight" : ""} key={j}>
                        {fmt(n, j)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
