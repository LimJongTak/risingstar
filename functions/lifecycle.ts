import type { Save } from "./game";
import { ledger, settle } from "./payroll";
import { ratings } from "./skills";
type P = Save["players"][number];
export type Development = {
  pending?: number;
  usedIds?: string[];
  retired: string[];
  picks: string[];
  report: string[];
};
export function age(p: P, i: number) {
  return p.age ?? 22 + ((i * 7 + p.name.charCodeAt(0)) % 14);
}
import { poolIds, registry, identity } from "./kbo";
function available(s: Save) {
  const used = new Set([
    ...(s.club?.development?.usedIds ?? []),
    ...(s.master ?? []).map(r => r.id),
    ...[...s.players, ...Object.values(s.club?.bench ?? {}), ...Object.values(s.club?.other ?? {})].map(p => p.playerId),
  ]);
  const ids = poolIds.filter(id => !used.has(id));
  return (slot: number) => {
    const group = slot === 0 ? "포수" : slot < 5 ? "내야수" : slot < 8 ? "외야수" : "투수";
    const i = ids.findIndex(id => {
      const pos = registry.get(id)!.position;
      return slot === 8 ? pos !== "투수" : pos === group;
    });
    return i < 0 ? undefined : ids.splice(i, 1)[0];
  };
}
export function prospects(s: Save) {
  const year = (s.club?.year ?? 2027) + 1;
  const take = available(s);
  return Array.from({ length: 34 }, (_, id) => id).flatMap(id => {
    const slot = id % 17,
      z = (year * 73 + id * 137) % 997,
      ceiling = 80 + (z % 20);
    const pid = take(slot);
    if (!pid) return [];
    const player: P = {
      ...identity(pid),
      pos: s.players[slot].pos,
      ovr: 52 + (Math.floor(z / 4) % 15),
      ceiling,
      age: 19,
      xp: 0,
      rookieYear: year,
      deal: { salary: 80, until: year + 2, paid: false },
    };
    return { slot, id, player, fee: 100 + 10 * (ceiling - 80) };
  });
}
export function draft(s: Save, id?: number, finish = false) {
  const pool = prospects(s),
    results = [] as (ReturnType<typeof prospects>[number] & { team: number })[];
  const order = s
    .league!.clubs.map((c, i) => ({ i, rate: c.w / Math.max(1, c.w + c.l) }))
    .sort((a, b) => a.rate - b.rate || a.i - b.i);
  for (const { i } of order) {
    if (i === s.team && id === undefined) {
      if (finish) continue;
      break;
    }
    if (!pool.length) break;
    pool.sort(
      (a, b) =>
        b.player.ovr + b.player.ceiling! - a.player.ovr - a.player.ceiling!,
    );
    const n = i === s.team ? pool.findIndex((p) => p.id === id) : 0;
    if (n < 0) throw Error("지명 불가");
    results.push({ ...pool.splice(n, 1)[0], team: i });
  }
  return { pool, results };
}
function state(s: Save) {
  return (s.club!.development ??= {
    picks: [],
    retired: [],
    report: [],
  } as Development);
}
export function selectRookie(s: Save, id: number) {
  const d = state(s);
  if (s.club!.champ < 0 || s.league?.round !== 144 || d.pending !== undefined)
    throw Error("시즌 종료 후 1회 지명");
  const q = draft(s).pool.find((p) => p.id === id);
  if (!q || s.club!.bench[q.slot] || s.funds < ledger(s).due + q.fee)
    throw Error("계약금 또는 2군 자리 확인");
  d.pending = id;
  s.funds -= q.fee;
  s.last = q.player.name + " 지명 · 계약금 " + q.fee + "만원";
}
function grow(p: P, i: number, team: number) {
  p.age = age(p, i) + 1;
  const d =
    p.age <= 23 && p.ovr < 99
      ? 1
      : p.age >= 34
        ? Math.max(40 - p.ovr, p.age >= 38 ? -2 : -1)
        : 0;
  if (!d) return;
  const a = ratings(p, team, i);
  for (let n = 0; n < Math.abs(d) * 4; n++)
    a[a.indexOf(d > 0 ? Math.min(...a) : Math.max(...a))] += Math.sign(d);
  p.skills = a;
  p.ovr += d;
  if (p.focus !== undefined && a[p.focus] === 99) delete p.focus;
}
export function rollover(s: Save, clubs: Save[], names: string[]) {
  const c = s.club!,
    d = state(s),
    year = c.year + 1,
    retiring = new Set(
      ledger(s)
        .rows.filter((r) => r.exp && !r.renewal)
        .map((r) => r.p),
    );
  settle(s);
  d.report = [];
  const picks = draft(s, d.pending, true).results;
  delete d.pending;
  const used = (d.usedIds ??= []);
  for (const q of picks) used.push(q.player.playerId!);
  const take = available(s);
  for (const [k, p] of Object.entries(c.bench)) {
    grow(p, +k, s.team);
    if (p.age! >= 40 && retiring.has(p)) {
      d.retired.unshift(`${c.year} ${p.name} · 2군 은퇴`);
      delete c.bench[k];
    }
  }
  for (const q of picks) {
    d.picks.unshift(
      `${year} ${names[q.team]} · ${q.player.name} ${q.player.pos}`,
    );
    if (q.team === s.team) c.bench[q.slot] = q.player;
  }
  clubs.forEach((club, team) =>
    club.players.forEach((p, i) => {
      const before = p.ovr;
      grow(p, i, team);
      let next = p;
      const pick = picks.find((q) => q.team === team && q.slot === i);
      if (
        p.age! >= 40 &&
        (team === s.team
          ? retiring.has(p)
          : (p.deal?.until ?? c.year) <= c.year)
      ) {
        const successor = team === s.team ? c.bench[i] : pick?.player;
        const pid = successor ? undefined : take(i);
        if (successor || pid) {
          d.retired.unshift(`${c.year} ${names[team]} ${p.name} · ${p.pos} OVR ${before}`);
          if (pid) used.push(pid);
          next = successor ?? { ...identity(pid!), pos: p.pos, ovr: 54, xp: 0, age: 19, rookieYear: year };
        } else d.report.push(`${p.name} · 대체 선수 부족으로 은퇴 유예`);
        if (next !== p) {
        if (team === s.team) {
          delete c.bench[i];
          if (c.equipped) delete c.equipped[i];
        }
        if (p.gear)
          next.gear = p.gear.map((v, j) => Math.max(v, next.gear?.[j] ?? 0));
        }
      } else if (team !== s.team && pick && pick.player.ovr > p.ovr && !p.deal)
        next = pick.player;
      if (team === s.team) {
        s.players[i] = next;
        if (next !== p || before !== p.ovr)
          d.report.push(`${p.name} ${before} → ${next.name} ${next.ovr}`);
      } else c.other[team + "_" + i] = next;
    }),
  );
  d.retired = d.retired.slice(0, 100);
  d.picks = d.picks.slice(0, 100);
}
