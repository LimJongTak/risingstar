import { teams, type Save } from "./functions/game";
import type { Archive } from "./functions/front";
import { awards } from "./functions/awards";
import { ledger, cap } from "./functions/payroll";
import "./winter.css";
export function Ceremony({ data }: { data: Archive }) {
  return (
    <section className="winter">
      <small>RISING STAR / {data.year}</small>
      <h2>정규시즌 개인 시상식</h2>
      <p>
        타율·출루율·장타율 446타석 이상 / ERA·WHIP 144이닝 이상 · 공동 수상 포함
      </p>
      <details>
        <summary>종합상 선정 기준 · 게임 내 기여점수</summary>
        <p>
          100타석 이상 타자: 총루타 + 안타 + 볼넷 + 타점 + 홈런×2
          <br />
          30이닝 이상 투수: 아웃 + 탈삼진 + 승×10 + 세이브×8 + 홀드×5 − 자책×3
          <br />
          신인왕은 해당 시즌 입단한 드래프트 선수만 대상입니다. 골든글러브는
          등록 포지션별로 선정합니다.
        </p>
      </details>
      <div className="honors">
        {awards(data).map((a) => (
          <div
            key={a.title}
            className={
              a.title.includes("MVP") || a.title === "신인왕" ? "laureate" : ""
            }
          >
            <small>{a.title}</small>
            <strong>{a.value}</strong>
            <details open={a.winners.length <= 3}>
              <summary>
                {a.winners.length ? `수상 ${a.winners.length}명` : "기록 없음"}
              </summary>
              {a.winners.map((w, i) => (
                <div key={i}>
                  {w.name} · {teams[w.team].split(" ")[0]}
                </div>
              ))}
            </details>
          </div>
        ))}
      </div>
    </section>
  );
}
export function Contracts({
  s,
  go,
}: {
  s: Save;
  go: (type: string, id: number, years: number) => void;
}) {
  const book = ledger(s),
    open = (s.club?.champ ?? -1) >= 0;
  return (
    <div className="winter">
      <small>FRONT OFFICE / PAYROLL</small>
      <h2>연봉과 재계약</h2>
      <p>게임용 기준 · 단위 만원 · 1군과 등록된 2군 합산</p>
      <div className="honors">
        {[
          ["올해 미지급 연봉", book.bill],
          ["내년 연봉 총액", book.total],
          ["초과 부담금", book.tax],
          ["정산 후 잔액", s.funds - book.due],
        ].map(([key, v]) => (
          <div key={key}>
            <small>{key}</small>
            <strong>{v.toLocaleString()}</strong>
          </div>
        ))}
      </div>
      <p>
        내년 기준선 {cap.toLocaleString()}만원 초과분의 30%를 시즌 전환 시 함께
        정산합니다. 선납 FA는 중복 청구하지 않습니다.
      </p>
      <p>
        {open
          ? "만료 선수는 기간을 선택하세요. 미선택 시 1년 자동 연장됩니다."
          : "포스트시즌 종료 후 재계약 가능합니다. 예상 연봉은 OVR과 시즌 성적에 따라 달라집니다."}
      </p>
      <div className="salaryTable">
        <table>
          <thead>
            <tr>
              {["선수", "연봉", "만료", "내년", "연장 조건 (기간 / 연봉)"].map(
                (k) => (
                  <th key={k}>{k}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {book.rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.id >= 17 ? "2군 " : ""}
                  {r.p.name}
                </td>
                <td>
                  {r.d.salary}
                  {r.d.paid ? " 선납" : ""}
                </td>
                <td>{r.d.until}</td>
                <td>{r.next}</td>
                <td>
                  {r.renewal
                    ? `${r.renewal.until}년까지 연장`
                    : !r.exp
                      ? "계약 유지"
                      : !open
                        ? "시즌 종료 후 협상"
                        : [1, 2, 3].map((y) => {
                            const price = Math.ceil(
                              (r.demand * (100 + (y - 1) * 5)) / 100,
                            );
                            return (
                              <button
                                key={y}
                                onClick={() =>
                                  confirm(
                                    `${r.p.name} · ${y}년 / 연 ${price}만원 · 확정 후 취소 불가`,
                                  ) && go("renew", r.id, y)
                                }
                              >
                                {y}년 / {price}
                              </button>
                            );
                          })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {s.club?.settlements?.map((v) => <p key={v}>{v}</p>)}
    </div>
  );
}
