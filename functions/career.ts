import type { Save } from "./game";
export const signings: Record<number, Record<number, string>> = {
  0: { 0: "김태군", 7: "홍창기" },
  1: { 3: "박민", 4: "박지훈" },
  2: { 3: "전병우", 9: "원태인", 14: "박시후" },
  3: { 14: "박상원" },
  4: {},
  5: { 0: "박동원", 6: "정수빈", 7: "배정대", 8: "양의지" },
  6: { 1: "오태곤", 5: "구자욱", 6: "최지훈", 9: "문승원" },
  7: { 0: "김기연", 2: "김상수", 5: "천현재" },
  8: {},
  9: { 6: "김호령" },
};
export const market = [
  "김민혁",
  "오윤석",
  "김민수",
  "한승혁",
  "최재훈",
  "권희동",
  "박치국",
];
export const slots = [5, 2, 14, 15, 0, 7, 14];
export function career() {
  return {
    year: 2027,
    parts: 5,
    guards: 0,
    history: [] as string[],
    cards: {} as Record<string, number>,
    bench: {} as Record<string, Save["players"][number]>,
    other: {} as Record<string, Save["players"][number]>,
    signed: [] as number[],
    log: [] as string[],
    champ: -1,
  };
}
export type Career = ReturnType<typeof career>;
export const odds = [100, 90, 80, 65, 50, 35, 25],
  prices = [160, 540, 1300, 2700, 4900, 8200, 13000],
  materials = [1, 3, 6, 10, 16, 24, 36];
export const grades = [
  "연습용",
  "루키",
  "블루 스톰",
  "팬텀",
  "인페르노",
  "골든 크라운",
  "시그니처",
  "다이아 레전드",
];
export function backup(s: Save, i: number) {
  return (
    s.club?.bench[i] ?? {
      name: `유망주 ${i + 1}`,
      pos: s.players[i].pos,
      ovr: 53 + (i % 9),
      xp: 0,
    }
  );
}
export function action(
  s: Save,
  type: string,
  i: number,
  j: number,
  clubs: Save[],
  names: string[],
  rng: () => number,
) {
  const c = (s.club ??= career()),
    round = s.league?.round ?? 0;
  const check = (v: boolean) => {
    if (!v) throw Error("현재 조건에서 진행할 수 없습니다.");
  };
  const pay = (n: number) => {
    check(s.funds >= n);
    s.funds -= n;
  };
  if (type === "next") {
    check(c.champ >= 0);
    c.history.unshift(`${c.year} ${names[c.champ]} 우승`);
    c.history.length = Math.min(20, c.history.length);
    c.year++;
    c.champ = -1;
    delete s.league;
    s.actions = 3;
    s.last = "새 시즌 · 개막 전 이적 가능";
    return;
  }
  if (type === "post") {
    check(round === 144 && c.champ < 0);
    const rank = s
      .league!.clubs.map((a, id) => ({
        id,
        p: a.w / Math.max(1, a.w + a.l),
        diff: a.rf - a.ra,
      }))
      .sort((a, b) => b.p - a.p || b.diff - a.diff);
    const power = clubs.map(
      (t) =>
        t.players.reduce(
          (a, p) =>
            a +
            p.ovr +
            (p.gear ?? []).reduce((u, v) => u + v, 0) / 4 -
            (p.hurt ? 10 : 0),
          0,
        ) / 17,
    );
    let w = rank[4].id;
    c.log = [];
    for (let r = 3; r >= 0; r--) {
      const h = rank[r].id,
        n = [4, 3, 3, 2][r];
      let a = r === 3 ? 1 : 0,
        b = 0;
      while (a < n && b < n) {
        if (rng() < 1 / (1 + Math.exp((power[w] - power[h]) / 8))) a++;
        else b++;
      }
      c.log.push(
        `${["한국시리즈", "PO", "준PO", "WC"][r]} · ${names[h]} ${a}:${b} ${names[w]}`,
      );
      if (a > b) w = h;
    }
    c.champ = w;
    s.last = names[w] + " 우승";
    if (w === s.team) s.funds += 5000;
    return;
  }
  if (type === "ticket") {
    pay(800);
    c.guards++;
    s.last = "보호권 구매";
    return;
  }
  if (type === "pack") {
    pay(250);
    const n = rng(),
      team = Math.floor(rng() * 10),
      id = Math.floor(rng() * 17),
      key = `${c.year} ${n < 0.05 ? "MVP" : n < 0.25 ? "올스타" : "시즌"} · ${names[team]} ${clubs[team].players[id].name}`;
    check(c.cards[key] > 0 || Object.keys(c.cards).length < 500);
    c.cards[key] = (c.cards[key] ?? 0) + 1;
    s.last = key;
    return;
  }
  check(Number.isInteger(i) && i >= 0 && i < 17);
  const p = s.players[i];
  if (type === "forge" || type === "guard") {
    check(Number.isInteger(j) && j >= 0 && j < 5);
    const gear = (p.gear ??= [0, 0, 0, 0, 0]),
      n = gear[j],
      guard = type === "guard";
    check(
      n < 7 && c.parts >= materials[n] && (!guard || (c.guards > 0 && n > 0)),
    );
    pay(prices[n]);
    c.parts -= materials[n];
    if (guard) c.guards--;
    const ok = rng() * 100 < odds[n];
    gear[j] = ok ? n + 1 : guard ? n : 0;
    s.last = `${p.name} ${ok ? "성공" : guard ? "보호 발동" : "실패"} +${n} → +${gear[j]}`;
    return;
  }
  check(round === 0);
  if (type === "swap") {
    const q = backup(s, i);
    c.bench[i] = p;
    s.players[i] = q;
    s.last = q.name + " 1군 등록";
    return;
  }
  check(Number.isInteger(j));
  if (type === "trade") {
    check(j !== s.team && j >= 0 && j < 10);
    const q = clubs[j].players[i];
    check(q.ovr <= p.ovr + 3);
    pay(300 + Math.max(0, q.ovr - p.ovr) * 200);
    c.other[j + "_" + i] = p;
    s.players[i] = q;
    s.last = p.name + " ↔ " + q.name;
    return;
  }
  if (type === "fa") {
    check(slots[j] === i && !c.signed.includes(j) && !c.bench[i]);
    pay(1200);
    c.bench[i] = p;
    s.players[i] = { name: market[j], ovr: 70, pos: p.pos, xp: 0 };
    c.signed.push(j);
    s.last = market[j] + " 영입";
    return;
  }
  throw Error("잘못된 요청");
}
