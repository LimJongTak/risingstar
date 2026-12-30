import { Ceremony } from "./Winter";
import { hallOfFame } from "./functions/awards";
import { archive, cardFits } from "./functions/front";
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
      <Hall
        key={`${local}-${s.name}-${s.club?.year}-${s.club?.champ}`}
        s={s}
        local={local}
      />
      <details>
        <summary>
          실전 카드 · 팀 컬러 {count}/3 {count >= 3 ? "활성" : ""}
        </summary>
        <p>
          선수 ID 일치 시 장착 · ID 없는 카드는 1군 내 이름이 유일해야 합니다.
          자팀 카드 3장부터 전원 +1 · 강화 2단계마다 +1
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
                .filter((k) => cardFits(s, i, k))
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

function Hall({ s, local }: { s: Save; local: boolean }) {
  const [data, setData] = useState<ReturnType<typeof hallOfFame>>(),
    [loading, setLoading] = useState(false),
    [notice, setNotice] = useState(""),
    [query, setQuery] = useState(""),
    [metric, setMetric] = useState(0);
  const stats = [
    "hits",
    "homers",
    "wins",
    "strikeouts",
    "runs",
    "steals",
    "rbi",
    "saves",
    "holds",
    "avg",
    "obp",
    "slg",
    "ops",
    "era",
    "whip",
  ] as const;
  async function load() {
    if (loading) return;
    setLoading(true);
    setNotice("");
    setData(undefined);
    try {
      const list: Archive[] = [],
        missing: number[] = [];
      if (s.club && s.club.champ >= 0 && s.league?.round === 144)
        list.push(archive(s, rosters(s)));
      const end = s.club?.year ?? 2027;
      for (let year = end - 1; year >= Math.max(2027, end - 20); year--) {
        try {
          const a: Archive | undefined = local
            ? JSON.parse(localStorage.getItem("rs.club.v1." + year) ?? "null")
            : await (await import("./client")).season(year);
          if (a?.year === year && a.teams.length === 10) list.push(a);
          else missing.push(year);
        } catch {
          missing.push(year);
        }
      }
      setData(hallOfFame(list));
      if (missing.length)
        setNotice("미보관 또는 조회 실패: " + missing.join(", "));
    } catch {
      setNotice("기록을 처리할 수 없습니다.");
    } finally {
      setLoading(false);
    }
  }
  const value = (p: ReturnType<typeof hallOfFame>["players"][number]) =>
    metric === 0 ? p.titles.length : p[stats[metric - 1]];
  const lower = metric >= 14;
  const fmt = (n: number, d = 0) => (Number.isFinite(n) ? n.toFixed(d) : "–");
  const rows = (data?.players ?? [])
    .filter(
      (p) =>
        p.name.includes(query.trim()) &&
        Number.isFinite(value(p)) &&
        (lower
          ? p.outs >= 432
          : metric >= 10
            ? p.ab + p.bb + (p.hbp || 0) + (p.sf || 0) >= 446
            : value(p) > 0),
    )
    .sort((a, b) => (lower ? 1 : -1) * (value(a) - value(b)));
  return (
    <details className="winter hall">
      <summary>명예의 전당 · 역대 수상자와 통산 기록</summary>
      <p>
        최근 보관 20시즌과 우승팀이 확정된 현재 시즌을 집계합니다. ★는 3회 이상
        수상자입니다. ID 없는 기록은 연도별로 분리합니다.
      </p>
      <button disabled={loading} onClick={load}>
        {loading ? "집계 중…" : "명예의 전당 조회"}
      </button>
      <p role="status">{notice}</p>
      {data &&
        (data.history.length === 0 ? (
          <p>한국시리즈 종료 후 첫 기록이 표시됩니다.</p>
        ) : (
          <>
            <h3>우승과 MVP · {data.history.length}시즌</h3>
            {data.history.map((h) => (
              <p key={h.year}>
                {h.year} · {teams[h.champ]} 우승 ／ MVP{" "}
                {h.mvp.map((w) => w.name).join(", ") || "기록 없음"}
              </p>
            ))}
            <select
              aria-label="통산 기록 기준"
              value={metric}
              onChange={(e) => setMetric(+e.target.value)}
            >
              {[
                "수상 횟수",
                "안타",
                "홈런",
                "승리",
                "탈삼진",
                "득점",
                "도루",
                "타점",
                "세이브",
                "홀드",
                "타율",
                "출루율",
                "장타율",
                "OPS",
                "ERA",
                "WHIP",
              ].map((label, i) => (
                <option key={label} value={i}>
                  {label}
                </option>
              ))}
            </select>
            <input
              aria-label="명예의 전당 선수 검색"
              placeholder="선수 이름 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <p>
              집계된 시즌 기준 상위 10명 · 최근 소속 · 비율 순위는 통산 446타석
              또는 144이닝 이상 · 미기록 –
            </p>
            {!rows.length && <p>일치하는 기록 없음</p>}
            {rows.slice(0, 10).map((p) => (
              <details key={p.key}>
                <summary>
                  {p.titles.length >= 3 ? "★ " : ""}
                  {p.name} · {teams[p.team]} ·{" "}
                  {fmt(value(p), lower ? 2 : metric >= 10 ? 3 : 0)}
                </summary>
                <p>
                  {p.seasons}시즌 {!p.linked ? "(ID 없음)" : ""} · 안타 {p.hits}{" "}
                  / 홈런 {p.homers} / 승 {p.wins} / 탈삼진 {p.strikeouts}
                  {p.ab > 0 && (
                    <>
                      <br />
                      타율 {fmt(p.avg, 3)} · 출루율 {fmt(p.obp, 3)} · 장타율{" "}
                      {fmt(p.slg, 3)} · OPS {fmt(p.ops, 3)}
                      <br />
                      득점 {fmt(p.runs)} · 도루 {fmt(p.steals)} · 타점{" "}
                      {fmt(p.rbi)}
                    </>
                  )}
                  {p.outs > 0 && (
                    <>
                      <br />
                      {Math.floor(p.outs / 3)}.{p.outs % 3}이닝 · ERA{" "}
                      {fmt(p.era, 2)} · WHIP {fmt(p.whip, 2)} · 세이브{" "}
                      {fmt(p.saves)} · 홀드 {fmt(p.holds)}
                    </>
                  )}
                </p>
                {p.titles.map((title) => (
                  <div key={title}>{title}</div>
                ))}
              </details>
            ))}
          </>
        ))}{" "}
    </details>
  );
}
