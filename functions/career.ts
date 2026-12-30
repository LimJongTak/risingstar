import { cardFits } from "./front";
import { rollover, selectRookie, type Development } from "./lifecycle";
import { negotiate } from "./payroll";
import { defaults } from "./live";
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
// Fictional compensation tiers; not a claim about real KBO registrations.
export function feeQuote(index: number) {
  const tier = ["C", "B", "B", "A", "A", "B", "C"][index];
  const salary = [120, 180, 200, 300, 280, 220, 150][index];
  return {
    tier,
    salary,
    cash: salary * (tier === "A" ? 3 : tier === "B" ? 2 : 1.5),
  };
}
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
import { advance, newLeague, type League } from "./league";
export const stages = ["한국시리즈", "PO", "준PO", "WC"];
type October = {
  seeds: number[];
  stage: number;
  challenger: number;
  high: number;
  low: number;
  stats: League;
  games: { stage: number; box: NonNullable<League["box"]>; winner: number }[];
  baseline: Record<number, number[]>;
  mvp: string;
};
function merit(c: League["clubs"][number]) {
  return [
    ...c.bat.map((b) => b.bases + b.rbi + b.r + b.bb + b.sb),
    ...c.pitch.map((p) => p.outs + p.k - 3 * p.er + 3 * p.save + 2 * p.hld),
  ];
}
import { bonuses, quote } from "./front";
export function career() {
  return {
    year: 2027,
    development: { report: [], picks: [], retired: [] } as Development,
    settlements: [] as string[],
    equipped: {} as Record<number, string>,
    levels: {} as Record<string, number>,
    packRev: 0,
    latest: [] as string[],
    forgeEffect: null as null | {
      rev: number;
      name: string;
      slot: number;
      from: number;
      to: number;
      guard: boolean;
      ok: boolean;
    },
    forgeLog: [] as string[],
    contracts: [] as string[],
    bids: {} as Record<number, number>,
    parts: 5,
    guards: 0,
    history: [] as string[],
    cardIds: {} as Record<string, string>,
    cards: {} as Record<string, number>,
    bench: {} as Record<string, Save["players"][number]>,
    other: {} as Record<string, Save["players"][number]>,
    signed: [] as number[],
    log: [] as string[],
    champ: -1,
    october: null as October | null,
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
  rules = defaults,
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
  if (type === "equip") {
    check(Number.isInteger(i) && !!s.players[i] && Number.isInteger(j));
    const active = (c.equipped ??= {});
    if (j === -1) {
      delete active[i];
      s.last = "카드 해제";
      return;
    }
    const k = Object.keys(c.cards).sort()[j];
    check(
      !!k &&
        c.cards[k] > 0 &&
        cardFits(s, i, k) &&
        !Object.values(active).includes(k),
    );
    active[i] = k;
    s.last = "카드 장착 · " + k;
    return;
  }
  if (type === "bundle") {
    check(round === 0);
    const deal = quote(s, clubs, j, i);
    check(deal.accepted);
    pay(deal.cost);
    for (const n of deal.slots) {
      c.other[j + "_" + n] = s.players[n];
      s.players[n] = clubs[j].players[n];
      if (c.equipped) delete c.equipped[n];
    }
    s.last =
      names[j] +
      " · " +
      deal.slots.length +
      "대" +
      deal.slots.length +
      " 교환 완료";
    return;
  }
  if (type === "draft") {
    selectRookie(s, i);
    return;
  }
  if (type === "renew") {
    negotiate(s, i, j);
    return;
  }
  if (type === "next") {
    check(c.champ >= 0);
    rollover(s, clubs, names);
    c.history.unshift(`${c.year} ${names[c.champ]} 우승`);
    c.history.length = Math.min(20, c.history.length);
    c.year++;
    c.bids = {};
    c.champ = -1;
    c.october = null;
    c.log = [];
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
    const extra = bonuses(s, names);
    if (!c.october) {
      c.log = [];
      c.october = {
        seeds: rank.slice(0, 5).map((x) => x.id),
        stage: 3,
        challenger: rank[4].id,
        high: 1,
        low: 0,
        stats: newLeague(),
        games: [],
        baseline: {},
        mvp: "",
      };
    }
    const ps = c.october;
    do {
      const r = ps.stage,
        h = ps.seeds[r],
        v = ps.challenger,
        target = [4, 3, 3, 2][r];
      const game = ps.high + ps.low - (r === 3 ? 1 : 0),
        host = r === 3 || game < 2 || game >= (r === 0 ? 5 : 4);
      if (!game)
        for (const id of [h, v]) ps.baseline[id] = merit(ps.stats.clubs[id]);
      advance(ps.stats, clubs, s.team, rng, extra, host ? [v, h] : [h, v]);
      const box = ps.stats.box!,
        [a, b] = box.lines.map((line) => line.runs.reduce((x, y) => x + y, 0));
      // Game rule: a tie after 15 innings grants the series point to the higher seed.
      const winner = a === b ? h : box.teams[a > b ? 0 : 1];
      ps.games.push({ stage: r, box, winner });
      if (winner === h) ps.high++;
      else ps.low++;
      s.last = `${stages[r]} ${game + 1}차전 · ${names[box.teams[0]]} ${a}:${b} ${names[box.teams[1]]}${a === b ? " · 동점 상위 시드 우선" : ""}`;
      if (ps.high === target || ps.low === target) {
        const startScores = ps.baseline[winner];
        const delta = merit(ps.stats.clubs[winner]).map(
          (v, k) => v - (startScores?.[k] ?? 0),
        );
        const star = startScores
          ? clubs[winner].players[delta.indexOf(Math.max(...delta))].name
          : "";
        c.log.push(
          `${stages[r]} · ${names[h]} ${ps.high}:${ps.low} ${names[v]}${star ? ` · MVP ${star}` : ""}`,
        );
        if (!r) {
          c.champ = winner;
          ps.mvp = star;
          s.last = `${names[winner]} 우승 · 한국시리즈 MVP ${ps.mvp}`;
          if (winner === s.team) s.funds += 5000;
          break;
        }
        ps.challenger = winner;
        ps.stage--;
        ps.high = 0;
        ps.low = 0;
      }
    } while (i !== 1);
    return;
  }
  if (type === "ticket") {
    pay(800);
    c.guards++;
    s.last = "보호권 구매";
    return;
  }
  if (type === "boost" || type === "merge") {
    const keys = Object.keys(c.cards).sort();
    check(Number.isInteger(i) && i >= 0 && i < keys.length);
    const key = keys[i],
      levels = (c.levels ??= {});
    const value = levels[key] ?? 0;
    if (type === "boost") {
      check(c.cards[key] >= 2 && value < 5);
      c.cards[key]--;
      levels[key] = value + 1;
      s.last = `${key} 수집 강화 +${value + 1}`;
    } else {
      let target = key.replace(
        /^(\d+) (시즌|올스타) · /,
        (_, year, tier) =>
          year + " " + (tier === "시즌" ? "올스타" : "MVP") + " · ",
      );
      const source = c.cardIds?.[key];
      if (target !== key && c.cards[target] && c.cardIds?.[target] !== source)
        target += ` #${source ?? "legacy"}`;
      check(!c.cards[target] || c.cardIds?.[target] === source);
      if (source) (c.cardIds ??= {})[target] = source;
      check(
        target !== key &&
          c.cards[key] >= 4 &&
          (!!c.cards[target] || keys.length < 500),
      );
      c.cards[key] -= 3;
      c.cards[target] = (c.cards[target] ?? 0) + 1;
      s.last = target + " 합성 완료";
    }
    return;
  }
  if (type === "pack" || type === "pack10") {
    const count = type === "pack" ? 1 : 10;
    pay(count * rules.price);
    c.packRev = s.rev;
    c.latest = [];
    for (let draw = 0; draw < count; draw++) {
      const roll = rng(),
        team = Math.floor(rng() * 10),
        id = Math.floor(rng() * 17),
        label = `${c.year} ${roll < rules.mvp / 100 ? "MVP" : roll < (rules.mvp + rules.star) / 100 ? "올스타" : "시즌"} · ${names[team]} ${clubs[team].players[id].name}`;
      const pid = clubs[team].players[id].playerId;
      const key =
        c.cards[label] && c.cardIds?.[label] !== pid
          ? label + " #" + (pid ?? "legacy")
          : label;
      check(!c.cards[key] || c.cardIds?.[key] === pid);
      if (pid) (c.cardIds ??= {})[key] = pid;
      check(c.cards[key] > 0 || Object.keys(c.cards).length < 500);
      c.cards[key] = (c.cards[key] ?? 0) + 1;
      c.latest.push(key);
    }
    s.last =
      count === 1
        ? c.latest[0]
        : `10장 획득 · MVP ${c.latest.filter((v) => v.includes(" MVP ")).length}장`;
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
    const ok = rng() * 100 < rules.rates[n];
    gear[j] = ok ? n + 1 : guard ? n : 0;
    c.forgeEffect = {
      rev: s.rev,
      name: p.name,
      slot: j,
      from: n,
      to: gear[j],
      guard: !!guard,
      ok,
    };
    const log = (c.forgeLog ??= []);
    log.unshift(
      `${c.year} · ${p.name} · 장비 ${j + 1} · +${n} → +${gear[j]} ${guard ? "보호권 사용" : ""}`,
    );
    log.splice(30);
    s.last = `${p.name} ${ok ? "성공" : guard ? "보호 발동" : "실패"} +${n} → +${gear[j]}`;
    return;
  }
  check(round === 0);
  if (type === "swap") {
    const q = backup(s, i);
    if (c.equipped) delete c.equipped[i];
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
    if (c.equipped) delete c.equipped[i];
    c.other[j + "_" + i] = p;
    s.players[i] = q;
    s.last = p.name + " ↔ " + q.name;
    return;
  }
  if (type === "fa" || type === "fa3" || type === "fa4") {
    check(j >= 0 && j < market.length);
    const years = type === "fa" ? 2 : type === "fa3" ? 3 : 4,
      amount = [0, 0, 1200, 2000, 3000][years];
    const fee = feeQuote(j);
    check(s.funds >= amount + fee.cash);
    check(slots[j] === i && !c.signed.includes(j) && !c.bench[i]);
    const bids = (c.bids ??= {});
    const rival = (bids[j] ??= rng() < 0.4 ? 1200 : rng() < 0.6 ? 2000 : 3000);
    if (amount < rival) {
      s.last = `${market[j]} 보류 · 경쟁 제안 ${rival}만원 · 지출 없음`;
      return;
    }
    pay(amount + fee.cash);
    (c.contracts ??= []).unshift(
      `${market[j]} · ${c.year}~${c.year + years - 1} · ${amount}만원 선납 · ${fee.tier}등급 현금 보상 ${fee.cash}만원`,
    );
    c.bench[i] = p;
    s.players[i] = {
      deal: { salary: amount / years, until: c.year + years - 1, paid: true },
      name: market[j],
      ovr: 70,
      pos: p.pos,
      xp: 0,
    };
    if (c.equipped) delete c.equipped[i];
    c.signed.push(j);
    s.last = market[j] + " 영입";
    return;
  }
  throw Error("잘못된 요청");
}
