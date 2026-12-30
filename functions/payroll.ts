import type { Save } from "./game";
type Player = Save["players"][number];
export const cap = 5500;
export function deal(s: Save, p: Player) {
  if (p.deal) return p.deal;
  // Read legacy prepaid FA contracts only when the name matches the full prefix.
  const entry = s.club?.contracts?.find((v) => v.startsWith(p.name + " · "));
  const match = entry?.match(/(\d{4})~(\d{4}) · (\d+)만원 선납/);
  if (match)
    return {
      until: +match[2],
      salary: Math.round(+match[3] / (+match[2] - +match[1] + 1)),
      paid: true,
    };
  return {
    until: s.club?.year ?? 2027,
    salary: Math.max(65, (p.ovr - 40) * 5),
    paid: false,
  };
}
export function staff(s: Save) {
  return [...s.players, ...Object.values(s.club?.bench ?? {})];
}
export function ask(s: Save, id: number) {
  const p = staff(s)[id],
    team = s.league?.clubs[s.team];
  let bonus = 0;
  if (team && id < 17) {
    if (id < 9) {
      const b = team.bat[id];
      bonus = b.hr * 2 + Math.floor((b.h + b.rbi) / 6);
    } else {
      const q = team.pitch[id - 9];
      bonus = Math.floor((q.k + q.outs / 3) / 4);
    }
  }
  return Math.max(65, (p.ovr - 40) * 5) + bonus;
}
export function ledger(s: Save) {
  const year = s.club?.year ?? 2027;
  const rows = staff(s).map((p, id) => {
    const d = deal(s, p);
    const exp = d.until <= year;
    const renewal = exp ? p.renewal : undefined;
    const demand = ask(s, id);
    return {
      id,
      p,
      d,
      exp,
      renewal,
      demand,
      next: exp ? (renewal?.salary ?? demand) : d.salary,
    };
  });
  const bill = rows.reduce((a, r) => a + (r.d.paid ? 0 : r.d.salary), 0),
    total = rows.reduce((a, r) => a + r.next, 0);
  const tax = Math.ceil(Math.max(0, total - cap) * 0.3);
  return { rows, bill, total, tax, due: bill + tax };
}
export function negotiate(s: Save, id: number, years: number) {
  if (
    !s.club ||
    s.club.champ < 0 ||
    !Number.isInteger(id) ||
    ![1, 2, 3].includes(years)
  )
    throw Error("시즌 종료 후 계약 가능");
  const row = ledger(s).rows[id];
  if (!row?.exp || row.renewal) throw Error("계약 대상이 아닙니다");
  const salary = Math.ceil((row.demand * (100 + 5 * (years - 1))) / 100);
  row.p.renewal = { salary, until: s.club.year + years, paid: false };
  s.last = `${row.p.name} · ${years}년 재계약 · 연봉 ${salary}만원`;
}
export function settle(s: Save) {
  const c = s.club!,
    book = ledger(s);
  if (s.funds < book.due)
    throw Error("정산 자금 부족 · 연습 경기로 자금을 확보하세요");
  s.funds -= book.due;
  for (const r of book.rows) {
    r.p.deal = r.exp
      ? (r.renewal ?? { salary: r.next, until: c.year + 1, paid: false })
      : r.d;
    delete r.p.renewal;
    r.p.energy = 100;
    r.p.hurt = 0;
  }
  c.settlements = [
    `${c.year} 연봉 ${book.bill} + 초과 부담금 ${book.tax} = ${book.due}만원`,
    ...(c.settlements ?? []),
  ].slice(0, 20);
}
