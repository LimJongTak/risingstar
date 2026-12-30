import type { Save } from "./functions/game";
import { age, draft, prospects } from "./functions/lifecycle";
import { ledger } from "./functions/payroll";
export function Draft({
  s,
  go,
}: {
  s: Save;
  go: (type: string, i: number) => void;
}) {
  const c = s.club,
    d = c?.development,
    board = c && c.champ >= 0 && s.league?.round === 144 ? draft(s) : null;
  const pick = d?.pending === undefined ? null : prospects(s).find(p => p.id === d.pending);
  return (
    <div className="draftBoard">
      <h2>{(c?.year ?? 2027) + 1} 신인 지명</h2>
      <p>
        실명 후보 기반 게임용 1라운드 · 승률 역순 · 계약금 즉시 차감, 내년 2군 합류, 3년간 연봉
        80만원. 미지명 시 우리 구단만 포기하고 다른 구단은 후보가 남아 있으면 지명합니다.
      </p>
      {!board ? (
        <p>한국시리즈 종료 후 최대 후보 34명 중 남은 선수를 확인하세요.</p>
      ) : pick ? (
        <b>
          지명 완료 · {pick.player.name} / {pick.player.pos}
        </b>
      ) : (
        <>
          <h3>
            전체 {board.results.length + 1}순위 · 정산 후 가용액{" "}
            {(s.funds - ledger(s).due).toLocaleString()}만원
          </h3>
          <div className="rookies">
            {board.pool
              .sort((a, b) => b.player.ceiling! - a.player.ceiling!)
              .map((q) => (
                <button
                  key={q.id}
                  disabled={
                    !!c?.bench[q.slot] || q.fee + ledger(s).due > s.funds
                  }
                  onClick={() =>
                    confirm(
                      `${q.player.name} · 계약금 ${q.fee}만원, 지명을 확정할까요?`,
                    ) && go("draft", q.id)
                  }
                >
                  <small>{q.player.pos} · 19세</small>
                  <strong>{q.player.name}</strong>OVR {q.player.ovr} · 잠재{" "}
                  {q.player.ceiling}
                  <br />
                  {c?.bench[q.slot] ? "2군 자리 없음" : `${q.fee}만원`}
                </button>
              ))}
          </div>
        </>
      )}
      <details>
        <summary>구단별 지명 기록</summary>
        {d?.picks?.map((v, i) => <p key={i}>{v}</p>)}
      </details>
      <details>
        <summary>선수 나이와 전력 변화</summary>
        <p>
          게임 나이 기준 23세 이하 +1, 34세부터 −1, 38세부터 −2. 40세 이상은
          재계약 없이 계약 종료 시 은퇴합니다.
        </p>
        {s.players.map((p, i) => (
          <span className="ageRow" key={i}>
            {p.name} {age(p, i)}세
          </span>
        ))}
        {d?.report?.map((v, i) => <p key={i}>{v}</p>)}
      </details>
      <details>
        <summary>은퇴 기록 · 최근 100명</summary>
        {d?.retired?.map((v, i) => <p key={i}>{v}</p>)}
      </details>
    </div>
  );
}
