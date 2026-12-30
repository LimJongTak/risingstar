import { CardFace, Pulls, Replay } from "./Stadium";
import { feeQuote, stages } from "./functions/career";
import { Draft } from "./Draft";
import { Contracts, Ceremony } from "./Winter";
import { archive } from "./functions/front";
import { ledger } from "./functions/payroll";
import { defaults } from "./functions/live";
import { GearGallery } from "./GearGallery";
import { useState } from "react";
import { teams, rosters, type Save } from "./functions/game";
import {
  backup,
  career,
  odds,
  prices,
  materials,
  grades,
  market,
  slots,
} from "./functions/career";
export function CareerPanel({
  rules = defaults,
  s,
  busy,
  go,
}: {
  rules?: typeof defaults;
  s: Save;
  busy: boolean;
  go: (t: string, id?: number, j?: number) => void;
}) {
  const [i, I] = useState(0),
    [j, J] = useState(0),
    [tab, T] = useState(0),
    [guard, G] = useState(false),
    [collection, setCollection] = useState(-1),
    [deal, setDeal] = useState(0);
  const c = s.club ?? career(),
    p = s.players[i],
    r = s.league?.round ?? 0,
    n = p.gear?.[j] ?? 0,
    q = backup(s, i),
    clubs = rosters(s);
  function cardSlot(k: string) {
    const pid = c.cardIds?.[k];
    if (pid) {
      for (const club of clubs) {
        const idx = club.players.findIndex((a) => a.playerId === pid);
        if (idx >= 0) return idx;
      }
      return -1;
    }
    const label = k.split(" · ")[1] ?? "";
    const team = teams.findIndex((n) => label.startsWith(n + " "));
    if (team < 0) return -1;
    const match = clubs[team].players
      .map((p, i) => (p.name === label.slice(teams[team].length + 1) ? i : -1))
      .filter((i) => i >= 0);
    return match.length === 1 ? match[0] : -1;
  }
  const ps = c.october;
  const fx = c.forgeEffect;
  const send = (type: string, id?: number, x?: number) => {
    if (!busy) go(type, id, x);
  };
  return (
    <section className="bureau" style={{ margin: "18px 0" }}>
      <b>{c.year} · 구단 프런트</b>
      <p>
        2026.12.27 보도 기준 일부 실명 + 가상 선수 · 계약 및 능력치는 게임용
      </p>
      {[
        "선수 관리",
        "가을 야구",
        "강화 공방",
        "시즌 카드",
        "이적 시장",
        "연봉·재계약",
        "신인 지명",
      ].map((v, k) => (
        <button key={v} aria-pressed={tab === k} onClick={() => T(k)}>
          {v}
        </button>
      ))}
      <fieldset
        disabled={busy}
        style={{ border: 0, padding: "16px 0", minWidth: 0 }}
      >
        {tab === 6 && <Draft s={s} go={send} />}
        {tab === 5 && <Contracts s={s} go={send} />}
        {[0, 2, 4].includes(tab) && (
          <select
            aria-label="관리 선수"
            style={{ padding: 12, fontSize: 16, maxWidth: "100%" }}
            value={i}
            onChange={(e) => {
              I(+e.target.value);
              G(false);
            }}
          >
            {s.players.map((a, k) => (
              <option key={k} value={k}>
                {a.pos} · {a.name} / OVR {a.ovr}
              </option>
            ))}
          </select>
        )}
        {tab === 0 && (
          <>
            <h3>
              체력 {p.energy ?? 100} · {p.hurt ? `경상 ${p.hurt}경기` : "정상"}
            </h3>
            <p>
              체력 60 미만 및 경상 시 경기력 감소 · 연습 경기로 체력 15 회복
            </p>
            <p>
              2군 {q.name} · OVR {q.ovr}
            </p>
            <button disabled={!!r} onClick={() => send("swap", i)}>
              1·2군 교체 · 개막 전만 가능
            </button>
          </>
        )}
        {tab === 1 && (
          <>
            <p>
              상위 5팀 · 와일드카드 4위 1승 우선 → 준PO·PO 3선승 → 한국시리즈
              4선승. 9회 동점 시 최대 15회까지 연장하며 이후 동점은 상위 시드에
              1승을 부여합니다.
            </p>
            {ps && (
              <>
                <h3>
                  {c.champ < 0
                    ? `${stages[ps.stage]} · ${teams[ps.seeds[ps.stage]]} ${ps.high} : ${ps.low} ${teams[ps.challenger]}`
                    : `🏆 ${teams[c.champ]} 우승`}
                </h3>
                {ps.mvp && (
                  <div className="spark52" data-outcome="legend">
                    <strong>★ 한국시리즈 MVP · {ps.mvp}</strong>
                  </div>
                )}
                {c.log.map((v) => (
                  <p key={v}>{v}</p>
                ))}
                <details>
                  <summary>포스트시즌 개인 기록 · 정규시즌 제외</summary>
                  {ps.seeds.map((id) => {
                    const club = ps.stats.clubs[id];
                    return (
                      <details key={id}>
                        <summary>
                          {teams[id]} · {club.w + club.l + club.d}경기
                        </summary>
                        <div className="scrollBox">
                          <table>
                            <thead>
                              <tr>
                                {[
                                  "타자",
                                  "타수",
                                  "안타",
                                  "홈런",
                                  "타점",
                                  "도루",
                                ].map((k) => (
                                  <th key={k}>{k}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {club.bat.map((p, i) => (
                                <tr key={i}>
                                  <td>{clubs[id].players[i].name}</td>
                                  <td>{p.ab}</td>
                                  <td>{p.h}</td>
                                  <td>{p.hr}</td>
                                  <td>{p.rbi}</td>
                                  <td>{p.sb}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <table>
                            <thead>
                              <tr>
                                {[
                                  "투수",
                                  "이닝",
                                  "자책",
                                  "삼진",
                                  "승",
                                  "세이브",
                                ].map((k) => (
                                  <th key={k}>{k}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {club.pitch.map((p, i) => (
                                <tr key={i}>
                                  <td>{clubs[id].players[i + 9].name}</td>
                                  <td>
                                    {Math.floor(p.outs / 3)}.{p.outs % 3}
                                  </td>
                                  <td>{p.er}</td>
                                  <td>{p.k}</td>
                                  <td>{p.w}</td>
                                  <td>{p.save}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    );
                  })}
                </details>
                <details key={ps.games.length}>
                  <summary>
                    경기별 전광판 · 다시보기 ({ps.games.length})
                  </summary>
                  {ps.games
                    .slice()
                    .reverse()
                    .map(({ stage, box, winner }, idx) => (
                      <details key={idx}>
                        <summary>
                          {stages[stage]} ·{" "}
                          {box.teams
                            .map(
                              (id, i) =>
                                teams[id] +
                                " " +
                                box.lines[i].runs.reduce((a, b) => a + b, 0),
                            )
                            .join(" : ")}{" "}
                          · {teams[winner]} 승
                        </summary>
                        <Replay box={box} s={s} />
                      </details>
                    ))}
                </details>
              </>
            )}
            {c.champ < 0 ? (
              <>
                <button
                  disabled={busy || r !== 144}
                  onClick={() => send("post", 1)}
                >
                  포스트시즌 1경기 {r < 144 ? `(${r}/144)` : ""}
                </button>
                <button
                  disabled={busy || r !== 144}
                  onClick={() => {
                    if (
                      confirm(
                        "한국시리즈 종료까지 남은 경기를 모두 진행할까요?",
                      )
                    )
                      send("post", 0);
                  }}
                >
                  남은 경기 일괄 진행
                </button>
              </>
            ) : (
              <>
                {!ps && (
                  <>
                    <b>{teams[c.champ]} 우승</b>
                    {c.log.map((v) => (
                      <p key={v}>{v}</p>
                    ))}
                  </>
                )}
                {s.league?.round === 144 && (
                  <Ceremony data={archive(s, clubs)} />
                )}
                <p>
                  연봉 및 부담금 {ledger(s).due.toLocaleString()}만원 · 미협상
                  선수는 1년 자동 연장
                </p>
                <button onClick={() => T(6)}>신인 지명</button>
                <button onClick={() => T(5)}>재계약 검토</button>
                <button
                  onClick={() =>
                    confirm(
                      `${c.development?.pending === undefined ? "신인 지명을 건너뜁니다. " : ""}기록을 보관하고 ${ledger(s).due}만원 정산 후 다음 시즌으로 이동할까요? 미협상 선수는 자동 연장됩니다.`,
                    ) && send("next")
                  }
                >
                  다음 시즌
                </button>
              </>
            )}
            {c.history.map((v) => (
              <p key={v}>{v}</p>
            ))}
          </>
        )}
        {tab === 2 && (
          <>
            <p>
              부품 {c.parts}개 · 보호권 {c.guards}장
            </p>
            {(i < 9
              ? ["타격 장갑", "배트", "헬멧", "스파이크", "수비 글러브"]
              : ["투수 글러브", "그립 볼", "제구 밴드", "피칭 스파이크", "모자"]
            ).map((v, k) => (
              <button
                key={v}
                aria-pressed={j === k}
                onClick={() => {
                  J(k);
                  G(false);
                }}
              >
                {v} +{p.gear?.[k] ?? 0}
              </button>
            ))}
            <h3>
              {grades[n]} +{n}
            </h3>
            <GearGallery player={i} slot={j} level={n} />
            <button disabled={s.funds < 800} onClick={() => send("ticket")}>
              보호권 구매 800만원
            </button>
            {n < 7 && (
              <>
                <p>
                  {grades[n + 1]} 성공 {rules.rates[n]}% · {prices[n]}만원 ·
                  부품 {materials[n]}개
                </p>
                <button
                  disabled={!n || !c.guards}
                  aria-pressed={guard && !!c.guards}
                  onClick={() => G(!guard)}
                >
                  보호권 {guard && c.guards ? "사용" : "미사용"}
                </button>
                <button
                  disabled={s.funds < prices[n] || c.parts < materials[n]}
                  onClick={() => {
                    const use = guard && c.guards && n;
                    if (
                      confirm(
                        use
                          ? "성공과 실패 모두 보호권 1장 차감 · 실패 시 단계 유지"
                          : "실패하면 0강으로 초기화합니다. 도전할까요?",
                      )
                    ) {
                      send(use ? "guard" : "forge", i, j);
                      G(false);
                    }
                  }}
                >
                  강화 도전
                </button>
              </>
            )}
          </>
        )}
        {tab === 2 && fx && (
          <div
            key={fx.rev}
            className="spark52"
            role="status"
            data-outcome={
              fx.ok
                ? fx.to === 7
                  ? "legend"
                  : "success"
                : fx.guard
                  ? "protected"
                  : "reset"
            }
          >
            <div aria-hidden="true" className="seal52">
              {fx.ok ? (fx.to === 7 ? "✦" : "✧") : fx.guard ? "⬡" : "×"}
            </div>
            <div>
              <small>
                최근 강화 · {fx.name} / 장비 {fx.slot + 1}
              </small>
              <br />
              <strong>
                {fx.ok
                  ? fx.to === 7
                    ? "다이아 레전드 달성"
                    : "강화 성공"
                  : fx.guard
                    ? "보호 발동"
                    : "강화 실패"}{" "}
                · +{fx.from} → +{fx.to}
              </strong>
              {fx.guard && <div>보호권 1장 사용</div>}
            </div>
          </div>
        )}
        {tab === 2 && (
          <details>
            <summary>최근 강화 30건</summary>
            {c.forgeLog?.map((v, k) => <p key={k}>{v}</p>)}
          </details>
        )}
        {tab === 3 && (
          <>
            <p>
              전략실에서 장착 가능 · 시즌 {100 - rules.star - rules.mvp}% /
              올스타 {rules.star}% / MVP {rules.mvp}%
            </p>
            <button
              disabled={
                s.funds < rules.price || Object.keys(c.cards).length >= 500
              }
              onClick={() => send("pack")}
            >
              1장 뽑기 · {rules.price}만원
            </button>
            <button
              disabled={
                s.funds < rules.price * 10 || Object.keys(c.cards).length >= 500
              }
              onClick={() =>
                confirm(`${rules.price * 10}만원으로 10장을 뽑을까요?`) &&
                send("pack10")
              }
            >
              10장 · {rules.price * 10}만원
            </button>
            {c.latest?.length ? (
              <Pulls
                key={c.packRev ?? c.latest.join()}
                cards={c.latest}
                slot={cardSlot}
              />
            ) : (
              <p>최근 뽑기 기록 없음</p>
            )}
            <p>
              수집 강화는 여분 1장, 상위 등급 합성은 여분 3장을 사용합니다. 보관
              한도 500종.
            </p>
            <div className="grid">
              <details>
                <summary>
                  시즌 카드 도감 · {Object.keys(c.cards).length} / 500종
                </summary>
                <p>구단별 보유 종류 · 중복 제외</p>
                {teams.map((team, id) => (
                  <button
                    key={team}
                    aria-pressed={collection === id}
                    onClick={() => setCollection(id)}
                  >
                    {team} ·{" "}
                    {
                      Object.keys(c.cards).filter((k) =>
                        k.includes(" · " + team + " "),
                      ).length
                    }
                  </button>
                ))}
                <button onClick={() => setCollection(-1)}>전체 보기</button>
              </details>
              {Object.keys(c.cards)
                .sort()
                .map((k, id) => {
                  if (
                    collection >= 0 &&
                    !k.includes(" · " + teams[collection] + " ")
                  )
                    return null;
                  const lvl = c.levels?.[k] ?? 0,
                    v = c.cards[k],
                    mvp = k.includes(" MVP ");
                  return (
                    <div
                      className="albumCard"
                      data-tier={mvp ? 2 : k.includes(" 올스타 ") ? 1 : 0}
                      key={k}
                      style={{
                        borderRadius: 14,
                        padding: 16,
                        background: `linear-gradient(135deg,${mvp ? "#825610" : k.includes(" 올스타 ") ? "#563780" : "#204977"},#0d1729)`,
                      }}
                    >
                      <CardFace label={k} slot={cardSlot(k)} />
                      <div className="albumLevel">
                        <b>+{lvl}</b>
                        <progress
                          aria-label="카드 강화 단계"
                          max={5}
                          value={lvl}
                        />
                        보유 {v}장
                      </div>
                      <button
                        disabled={v < 2 || lvl >= 5}
                        onClick={() => send("boost", id)}
                      >
                        강화
                      </button>
                      <button
                        disabled={v < 4 || mvp}
                        onClick={() =>
                          confirm("여분 3장을 사용해 합성할까요?") &&
                          send("merge", id)
                        }
                      >
                        합성
                      </button>
                    </div>
                  );
                })}
            </div>
          </>
        )}
        {tab === 4 && (
          <>
            <p>
              시즌 개막 전 한정 · 동일 포지션 교환 · 상대 OVR이 4 이상 높으면
              거절
            </p>
            {clubs.map((a, k) => {
              const v = a.players[i],
                d = v.ovr - p.ovr,
                fee = 300 + Math.max(0, d) * 200;
              return k === s.team ? null : (
                <button
                  key={k}
                  disabled={!!r || d > 3 || s.funds < fee}
                  onClick={() =>
                    confirm(`${p.name} ↔ ${v.name} 장비 포함 교환?`) &&
                    send("trade", i, k)
                  }
                >
                  {teams[k]} {v.name} {v.ovr} · {fee}만원
                </button>
              );
            })}
            <h3>모의 FA · 총액 선납 + 현금 보상</h3>
            {[1200, 2000, 3000].map((v, z) => (
              <button
                key={z}
                aria-pressed={z === deal}
                onClick={() => setDeal(z)}
              >
                {z + 2}년 · {v}만원
              </button>
            ))}
            <p>
              가상 등급·전년도 연봉 기준 현금 보상 A 300% / B 200% / C 150% ·
              경쟁 제안 미달 시 차감 없음
            </p>
            {c.contracts?.map((v) => <p key={v}>{v}</p>)}
            <p>
              해당 포지션의 기존 선수는 2군 이동 · 2군 자리가 차면 영입 불가
            </p>
            {market.map((v, k) => (
              <button
                key={k}
                disabled={
                  !!r ||
                  s.funds < [1200, 2000, 3000][deal] + feeQuote(k).cash ||
                  !!c.bench[slots[k]] ||
                  c.signed.includes(k)
                }
                onClick={() =>
                  confirm(
                    `${v} · ${deal + 2}년 ${[1200, 2000, 3000][deal]}만원 + 보상 ${feeQuote(k).cash}만원 제안?`,
                  ) && send(["fa", "fa3", "fa4"][deal], slots[k], k)
                }
              >
                {v} · {s.players[slots[k]].pos} · {feeQuote(k).tier}등급 · 보상{" "}
                {feeQuote(k).cash}만원 · 총{" "}
                {[1200, 2000, 3000][deal] + feeQuote(k).cash}만원{" "}
                {c.bids?.[k] ? `경쟁 ${c.bids[k]}만원` : ""}
              </button>
            ))}
          </>
        )}
      </fieldset>
    </section>
  );
}
