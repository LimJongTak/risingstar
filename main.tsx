import "./next.css";
import { PlayerArt, Portrait } from "./PlayerArt";
import FrontOffice from "./FrontOffice";
import { archive } from "./functions/front";
import { rosters } from "./functions/game";
import { defaults } from "./functions/live";
import { CareerPanel } from "./Career";
import { ratings, cost, potential, labels } from "./functions/skills";
import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { apply, start, teams, type Save } from "./functions/game";
import "./style.css";
import { LeaguePanel } from "./LeaguePanel";
import { Crest, Diamond, Dock, Stadium, colors } from "./Stadium";
import "./stadium.css";
const key = "rs.club.v1";
function ClubBrief({ id }: { id: number }) {
  const roster = start(id, "미리보기").players;
  const avg = (a: typeof roster) =>
    (a.reduce((v, p) => v + p.ovr, 0) / a.length).toFixed(1);
  return (
    <div className="clubBrief" aria-live="polite">
      <div className="briefTitle">
        <Crest id={id} />
        <div>
          <small>선택 구단 · 기본 명단 기준</small>
          <h3>{teams[id]}</h3>
        </div>
      </div>
      <div className="briefStats">
        {[roster, roster.slice(0, 9), roster.slice(9)].map((a, i) => (
          <div key={i}>
            <small>{["평균 OVR", "타자", "투수"][i]}</small>
            <strong>{avg(a)}</strong>
          </div>
        ))}
      </div>
      <details>
        <summary>
          기본 선수 {roster.length}명 보기 · 온라인 명단과 다를 수 있습니다
        </summary>
        <div>
          {roster.map((p, i) => (
            <span key={i}>
              {p.pos} · {p.name} <b>{p.ovr}</b>
            </span>
          ))}
        </div>
      </details>
    </div>
  );
}
function activePage() {
  const route = location.hash.slice(1);
  return ["match", "front", "strategy", "league", "training"].includes(route)
    ? route
    : "club";
}
function App() {
  const [screen, setScreen] = useState(activePage);
  useEffect(() => {
    const change = () => setScreen(activePage());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    document
      .querySelector<HTMLElement>(".gameView:not([hidden])")
      ?.focus({ preventScroll: true });
  }, [screen]);
  const [mode, M] = useState("home"),
    [s, S] = useState<Save | null | undefined>(),
    [login, L] = useState(false),
    [busy, B] = useState(false),
    [err, E] = useState(""),
    [filter, F] = useState(0),
    [team, T] = useState(0),
    [name, N] = useState(""),
    [signup, A] = useState(false);
  const fail = (e: unknown) => E(e instanceof Error ? e.message : "연결 실패");
  async function run(fn: () => Promise<unknown>) {
    if (busy) return;
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    if (mode !== "cloud") return;
    let active = true,
      stop = () => {};
    import("./client")
      .then((c) => {
        if (active)
          stop = c.watch((v, l) => {
            S(v);
            L(l);
          }, fail);
      })
      .catch(fail);
    return () => {
      active = false;
      stop();
    };
  }, [mode]);
  const [rules, configure] = useState(defaults),
    [mail, inbox] = useState<{
      id: string;
      amount: number;
      title: string;
      until: number;
    } | null>(null);
  const [away, setAway] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!login || mode !== "cloud") return;
    let ok = true;
    const refresh = () =>
      import("./client")
        .then((c) => c.bulletin())
        .then(({ data }) => {
          if (ok) {
            configure(data.rules ?? defaults);
            inbox(data.mail);
          }
          if (ok)
            setNotice((data.maintenance ? "[점검 중] " : "") + data.notice);
        })
        .catch(() => {});
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      ok = false;
      window.removeEventListener("focus", refresh);
      setNotice("");
      configure(defaults);
      inbox(null);
    };
  }, [login, mode]);
  function command(type: string, id?: number, focus?: number) {
    run(async () => {
      const data = {
        version: rules.version,
        mailId: mail?.id,
        type,
        team,
        name,
        id,
        focus,
        rev: s?.rev,
      };
      if (mode === "cloud")
        return (await import("./client")).send(
          JSON.parse(JSON.stringify(data)),
        );
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      const next = apply(saved, data);
      if (type === "next") {
        const copy = archive(saved, rosters(saved));
        localStorage.setItem(key + "." + copy.year, JSON.stringify(copy));
      }
      localStorage.setItem(key, JSON.stringify(next));
      S(next);
    });
  }
  return (
    <main
      className="rs5"
      style={{ "--club": colors[s?.team ?? team] } as React.CSSProperties}
    >
      <header>
        <strong>
          RISING <i>STAR</i>
        </strong>
        <small>5.5.2 / CLUB</small>
        {mode !== "home" && (
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (login) await (await import("./client")).logout();
                M("home");
                L(false);
                S(undefined);
                F(0);
              })
            }
          >
            {login ? "로그아웃" : "처음으로"}
          </button>
        )}
      </header>
      {notice && <section role="status">{notice}</section>}
      {err && <p role="alert">{err}</p>}
      {mode === "home" ? (
        <section className="hero kickoff">
          <Diamond />
          <b>BASEBALL / CLUB MANAGER</b>
          <h1>
            내가 키운 선수로
            <br />
            <em>승리</em>를 만들다.
          </h1>
          <p>10개 구단 · KBO 실명 선수단 · 144경기 정규시즌</p>
          <button
            className="go"
            onClick={() =>
              run(async () => {
                S(JSON.parse(localStorage.getItem(key) || "null"));
                M("local");
              })
            }
          >
            로컬 시작 / 이어하기 →
          </button>
          <button
            onClick={() => {
              E("");
              M("cloud");
            }}
          >
            {import.meta.env.VITE_TARGET === "live"
              ? "계정 로그인"
              : "계정 테스트 · 에뮬레이터"}
          </button>
          <p>로컬 기록은 이 브라우저에만 저장되며 계정에 이전되지 않습니다.</p>
        </section>
      ) : mode === "cloud" && !login ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            run(async () =>
              (await import("./client")).email(
                signup,
                String(f.get("email")),
                String(f.get("password")),
              ),
            );
          }}
        >
          <h2>{signup ? "회원가입" : "구단주 로그인"}</h2>
          <input name="email" type="email" placeholder="이메일" required />
          <input
            name="password"
            type="password"
            minLength={6}
            placeholder="비밀번호"
            required
          />
          <button className="go" disabled={busy}>
            {signup ? "가입" : "로그인"}
          </button>
          <button type="button" onClick={() => A(!signup)}>
            {signup ? "기존 계정" : "회원가입"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(async () => (await import("./client")).google())}
          >
            Google 로그인
          </button>
        </form>
      ) : s === undefined ? (
        <p>계정 기록을 확인하는 중입니다…</p>
      ) : s === null ? (
        <section>
          <b>01 / NEW CLUB</b>
          <h2>어느 구단을 맡으시겠어요?</h2>
          <input
            placeholder="구단주 이름 (2~12자)"
            maxLength={12}
            value={name}
            onChange={(e) => N(e.target.value)}
          />
          <div className="clubs">
            {teams.map((t, i) => (
              <button key={t} aria-pressed={team === i} onClick={() => T(i)}>
                <Crest id={i} />
                {t}
              </button>
            ))}
          </div>
          <ClubBrief id={team} />
          <p>선택한 구단은 시작 후 변경할 수 없습니다.</p>
          <button
            className="go"
            disabled={busy || name.length < 2}
            onClick={() => command("start")}
          >
            구단 운영 시작
          </button>
        </section>
      ) : (
        <>
          <Dock at={screen} />
          {screen !== "club" && (
            <div className="ticker55" role="status">
              {s.last}
            </div>
          )}
          <div
            tabIndex={-1}
            className="gameView"
            aria-label="구단"
            hidden={screen !== "club"}
          >
            <section id="club" className="hero">
              <Diamond />
              <b>
                DAY {s.day} / {s.name} 구단주 ·{" "}
                {mode === "local" ? "로컬" : "계정"}
              </b>
              <h1 className="franchise">
                <Crest id={s.team} />
                {teams[s.team]}
              </h1>
              <h3>
                연습 경기 · {s.wins}승 {s.day - 1 - s.wins - s.draws}패{" "}
                {s.draws}무
              </h3>
              <button
                className="go"
                disabled={busy}
                onClick={() => command("play")}
              >
                연습 경기 →
              </button>
              <p className="resultBar" key={s.rev} role="status">
                {s.last}
              </p>
            </section>
            <a className="play55" href="#match">
              경기장 입장 · 정규시즌 {s.league?.round ?? 0} / 144 →
            </a>
            <div className="clubPulse" aria-label="구단 현황">
              {[
                ["구단 자금", s.funds.toLocaleString() + "만원", "front"],
                ["훈련 기회", s.actions + " / 3", "training"],
                [
                  "체력 60 미만",
                  s.players.filter((p) => (p.energy ?? 100) < 60).length + "명",
                  "front",
                ],
                [
                  "부상 선수",
                  s.players.filter((p) => p.hurt).length + "명",
                  "front",
                ],
              ].map(([label, data, to]) => (
                <a href={"#" + to} key={label}>
                  <small>{label} ↗</small>
                  <strong>{data}</strong>
                </a>
              ))}
            </div>
            {mode === "cloud" && (
              <section>
                <b>보상함</b>
                <button disabled={busy} onClick={() => command("daily")}>
                  오늘의 출석 · 100만원
                </button>
                {mail && mail.until > Date.now() && (
                  <button disabled={busy} onClick={() => command("mail")}>
                    {mail.title} · {mail.amount}만원 수령
                  </button>
                )}
              </section>
            )}
          </div>
          <div
            tabIndex={-1}
            className="gameView"
            aria-label="경기"
            hidden={screen !== "match"}
          >
            <Stadium s={s} busy={busy} go={() => command("season", 1)} />
          </div>
          <div
            tabIndex={-1}
            className="gameView"
            aria-label="프런트"
            hidden={screen !== "front"}
          >
            <div id="front" />
            <CareerPanel rules={rules} s={s} busy={busy} go={command} />
          </div>
          <div
            tabIndex={-1}
            className="gameView"
            aria-label="전략실"
            hidden={screen !== "strategy"}
          >
            <div id="strategy" />
            <FrontOffice
              s={s}
              busy={busy}
              go={command}
              local={mode === "local"}
            />{" "}
          </div>
          <div
            tabIndex={-1}
            className="gameView"
            aria-label="순위"
            hidden={screen !== "league"}
          >
            <div id="league" />
            <LeaguePanel s={s} busy={busy} command={command} />
          </div>
          <div
            tabIndex={-1}
            className="gameView"
            aria-label="훈련"
            hidden={screen !== "training"}
          >
            <h2 id="training">선수단 · 훈련 {s.actions}/3</h2>
            <button
              type="button"
              aria-pressed={away}
              onClick={() => setAway((v) => !v)}
            >
              유니폼 미리보기 · {away ? "원정 → 홈" : "홈 → 원정"}
            </button>
            <p>
              1회 50만원 · 숙련도가 차면 종합 능력치가 1 상승합니다. 경기 후
              훈련 기회가 회복됩니다.
            </p>
            {["전체", "타자", "투수"].map((t, i) => (
              <button key={t} aria-pressed={filter === i} onClick={() => F(i)}>
                {t}
              </button>
            ))}
            <div className="grid">
              {s.players.map((p, i) =>
                filter && filter !== (i < 9 ? 1 : 2) ? null : (
                  <article key={i}>
                    <PlayerArt
                      away={away}
                      pid={p.playerId}
                      team={s.team}
                      name={p.name}
                      slot={i}
                    />
                    <Portrait name={p.name} pid={p.playerId} />
                    <div className="athleteClub">
                      <Crest id={s.team} />
                      {teams[s.team]}
                      <small
                        className={
                          (p.energy ?? 100) < 60 || p.hurt
                            ? "fitness low"
                            : "fitness"
                        }
                      >
                        {p.hurt
                          ? `경상 ${p.hurt}경기`
                          : `체력 ${p.energy ?? 100}`}
                      </small>
                    </div>
                    <b>{p.ovr}</b>
                    <strong>
                      {p.name} · {p.pos}
                    </strong>
                    <small title="잠재력 도달 후 훈련 4회 추가">
                      잠재 {p.ceiling ?? potential(s.team, i)}
                    </small>
                    <div
                      style={{
                        gridColumn: "1/-1",
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                      }}
                    >
                      {ratings(p, s.team, i).map((v, j) => (
                        <button
                          key={j}
                          aria-pressed={p.focus === j}
                          disabled={
                            busy ||
                            !s.actions ||
                            s.funds < 50 ||
                            v >= 99 ||
                            (p.focus !== undefined && p.focus !== j)
                          }
                          onClick={() => command("train", i, j)}
                        >
                          {labels(i)[j]} <b>{v}</b>
                          <progress
                            style={{ display: "block" }}
                            max={99}
                            value={v}
                            aria-label={labels(i)[j]}
                          />
                        </button>
                      ))}
                    </div>
                    <small style={{ gridColumn: "1/-1" }}>
                      {p.focus === undefined
                        ? "능력치를 눌러 훈련"
                        : labels(i)[p.focus] + " 집중 훈련"}{" "}
                      · 회당 50만원
                    </small>
                    <progress
                      aria-label={p.name + " 숙련도"}
                      value={p.xp}
                      max={cost(p, s.team, i)}
                    />
                    <small>
                      숙련도 {p.xp} / {cost(p, s.team, i)}
                    </small>
                  </article>
                ),
              )}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
const root = createRoot(document.getElementById("root")!);
if (location.pathname.replace(/\/$/, "") === "/admin")
  import("./Admin")
    .then(({ Admin }) => root.render(<Admin />))
    .catch(() => root.render(<p>관리 콘솔 설정을 확인하세요.</p>));
else root.render(<App />);
