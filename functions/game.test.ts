import test from "node:test";
import assert from "node:assert/strict";
import { start, apply, teams } from "./game";
const s = start(0, "감독"),
  cmd = { type: "train", id: 0, rev: 0, funds: 9999 };
test("clubs", () => {
  assert.equal(teams.length, 10);
  teams.forEach((_, i) => assert.equal(start(i, "감독").players.length, 17));
  assert.throws(() => start(10, "감독"));
  assert.throws(() => start(1, ""));
});
test("training and stale request", () => {
  const n = apply(s, cmd);
  assert.equal(n.funds, 1450);
  assert.equal(n.players[0].xp, 1);
  assert.equal(s.players[0].xp, 0);
  assert.throws(() => apply(n, cmd));
});
test("limits", () => {
  assert.throws(() => apply({ ...s, actions: 0 }, cmd));
  assert.throws(() => apply({ ...s, funds: 0 }, cmd));
  assert.throws(() => apply(s, { ...cmd, id: -1 }));
});
test("match", () => {
  const n = apply({ ...s, actions: 0 }, { type: "play", rev: 0 }, () => 0);
  assert.equal(n.day, 2);
  assert.equal(n.draws, 1);
  assert.equal(n.funds, 1590);
  assert.equal(n.actions, 3);
});
test("no reset or arbitrary writes", () => {
  for (const type of ["start", "credit"])
    assert.throws(() => apply(s, { type, rev: 0 }));
});
test("level up", () => {
  const n = structuredClone(s);
  n.players[0].xp = 4;
  assert.equal(apply(n, cmd).players[0].ovr, 56);
});
import { schedule } from "./league";
test("balanced 720-game schedule", () => {
  const counts = Array.from({ length: 10 }, () => Array(10).fill(0));
  for (let r = 0; r < 144; r++) {
    const pairs = schedule(r);
    assert.equal(new Set(pairs.flat()).size, 10);
    for (const [a, b] of pairs) counts[a][b]++;
  }
  counts.forEach((row, a) =>
    row.forEach((v, b) => assert.equal(v, a === b ? 0 : 8)),
  );
});
test("lineup slots do not move player identities", () => {
  const n = apply(apply(s, { type: "order", id: 0, rev: 0 }), {
    type: "rotation",
    id: 0,
    rev: 1,
  });
  assert.deepEqual(n.players, s.players);
  assert.equal(n.order?.[0], 1);
  assert.throws(() => apply(n, { type: "rotation", id: 4, rev: 2 }));
  let first = true;
  const c = apply(n, { type: "season", id: 1, rev: 2 }, () => {
    if (first) {
      first = false;
      return 0.1;
    }
    return 0.8;
  }).league!.clubs[0];
  assert.equal(c.pitch[1].outs, 18);
  assert.equal(c.pitch[0].outs, 0);
  assert.equal(c.bat[1].hr, 1);
});
test("full season reconciles records, rewards and cap", () => {
  let n: ReturnType<typeof apply> = s,
    seed = 47;
  for (let i = 0; i < 21; i++)
    n = apply(
      n,
      { type: "season", id: 7, rev: n.rev },
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    );
  assert.equal(n.league!.round, 144);
  assert.equal(n.funds, s.funds + 14400);
  assert.throws(() => apply(n, { type: "season", id: 1, rev: n.rev }));
  const cs = n.league!.clubs;
  for (const c of cs) {
    assert.equal(c.w + c.l + c.d, 144);
    assert.equal(
      c.bat.reduce((a, b) => a + b.rbi, 0),
      c.rf,
    );
    assert.equal(
      c.pitch.reduce((a, b) => a + b.er, 0),
      c.ra,
    );
  }
  assert.equal(
    cs.reduce((a, b) => a + b.w - b.l, 0),
    0,
  );
  assert.equal(
    cs.reduce((a, b) => a + b.rf - b.ra, 0),
    0,
  );
  for (const key of ["h", "bb", "k"] as const)
    assert.equal(
      cs.flatMap((c) => c.bat).reduce((a, b) => a + b[key], 0),
      cs.flatMap((c) => c.pitch).reduce((a, b) => a + b[key], 0),
    );
});

import { ratings, thresholds, cost, train } from "./skills";
test("legacy progress and focused growth", () => {
  const old = structuredClone(s);
  old.players[0].xp = 4;
  const before = ratings(old.players[0], 0, 0);
  const n = apply(old, { ...cmd, focus: 1 });
  assert.equal(n.players[0].skills![1], before[1] + 4);
  assert.equal(n.players[0].ovr, 56);
  assert.equal(old.players[0].xp, 4);
  assert.throws(() => apply(s, { ...cmd, focus: 4 }));
  assert.throws(() => apply(apply(s, cmd), { ...cmd, rev: 1, focus: 2 }));
});
test("cap and potential", () => {
  const p = { ovr: 98, xp: 12 };
  assert.equal(cost(p, 0, 0), 13);
  train(p, 0, 0, 2);
  assert.deepEqual(ratings(p, 0, 0), [99, 99, 99, 99]);
});
test("same overall different hitting profiles", () => {
  const p = [70, 70, 70, 70];
  const a = thresholds([80, 60, 70, 70], p),
    b = thresholds([60, 80, 70, 70], p);
  assert.ok(a.hit > b.hit && a.hr < b.hr);
});

import { itemBalance } from "./policy";
test("operator quantities: exact limits, no overdraft or coercion", () => {
  assert.equal(itemBalance(0, 500), 500);
  assert.equal(itemBalance(500, -500), 0);
  for (const d of [0, 501, -501, -2, 0.5, true, "1", NaN, Infinity, null])
    assert.throws(() => itemBalance(1, d));
  assert.throws(() => itemBalance(Number.MAX_SAFE_INTEGER, 1));
});

import type { Save } from "./game";
function play(a: Save, type: string, id = 0, focus = 0, v = 0.99) {
  return apply(a, { type, id, focus, rev: a.rev }, () => v);
}
test("packs, collection cap, fusion and stale picks", () => {
  const a = play({ ...s, funds: 3000 }, "pack10");
  assert.equal(a.funds, 500);
  const k = Object.keys(a.club!.cards)[0];
  assert.equal(a.club!.cards[k], 10);
  const n = play(play(a, "boost"), "merge");
  assert.equal(n.club!.cards[k], 6);
  assert.equal(n.club!.levels[k], 1);
  assert.equal(n.club!.cards[k.replace("시즌", "올스타")], 1);
  assert.throws(() => play(n, "boost", -1));
  assert.throws(() => play(s, "pack10"));
});
test("failed FA bid stays fixed and charges only on success", () => {
  const a = play({ ...s, funds: 4000 }, "fa", 5);
  assert.equal(a.funds, 4000);
  const c = play(a, "fa3", 5, 0, 0);
  assert.equal(c.funds, 4000);
  const d = play(c, "fa4", 5);
  assert.equal(d.funds, 820); // 3000 prepaid + 180 compensation
  assert.equal(d.players[5].name, "김민혁");
  assert.throws(() => play(d, "fa", 5));
});
test("gear reset vs guard protection and history", () => {
  const a = play({ ...s, funds: 5000 }, "forge");
  assert.equal(play(a, "forge").players[0].gear![0], 0);
  const safe = play(play(a, "ticket"), "guard");
  assert.equal(safe.players[0].gear![0], 1);
  assert.equal(a.club!.forgeEffect?.ok, true);
  assert.equal(a.club!.forgeEffect?.rev, a.rev);
  assert.equal(play(a, "forge").club!.forgeEffect?.to, 0);
  assert.equal(safe.club!.forgeEffect?.guard, true);
  assert.equal(safe.club!.forgeEffect?.ok, false);
  assert.equal(safe.club!.forgeEffect?.to, 1);
  assert.equal(safe.club!.guards, 0);
  assert.equal(safe.club!.forgeLog.length, 2);
  assert.throws(() => play(a, "guard"));
});

import { seedRoster, rosters as allTeams } from "./game";
import { updateRoster } from "./master";
test("catalog ID uniqueness, transfer, snapshot and opponent", () => {
  const p = {
    id: "P12345",
    team: 1,
    slot: 4,
    name: "테스트",
    ovr: 78,
    source: "https://www.koreabaseball.com/",
  };
  const rows = updateRoster([], p);
  assert.throws(() => updateRoster(rows, { ...p, id: "P11111" }));
  assert.throws(() => updateRoster(rows, { ...p, team: 10 }));
  const next = updateRoster(rows, { ...p, team: 0 });
  assert.equal(next.length, 1);
  assert.equal(allTeams({ ...s, master: rows })[1].players[4].name, p.name);
  assert.equal(seedRoster(structuredClone(s), next).players[4].playerId, p.id);
});

import { tune, award } from "./live";
test("balance prices and probabilities applied by game", () => {
  const values = [120, 100, 0, 100, 90, 80, 70, 60, 50, 40];
  const a = apply(s, { type: "pack", rev: 0 }, () => 0.7, tune(values, 1));
  assert.equal(a.funds, 1380);
  assert.match(a.last, /MVP/);
  assert.throws(() => tune([120, 100, 1, ...values.slice(3)], 1));
});
test("KST reset and expired mail", () => {
  const midnight = Date.parse("2026-12-30T15:00Z");
  assert.notEqual(
    award("daily", midnight - 1).key,
    award("daily", midnight).key,
  );
  assert.throws(() =>
    award("mail", midnight, { amount: 1, id: "e", until: midnight }),
  );
});

import { archive, bonuses, quote } from "./front";
import { career } from "./career";
test("card identity and team color", () => {
  let n: Save = { ...structuredClone(s), club: career() };
  const cards = n.players
    .slice(0, 3)
    .map((p) => `2027 MVP · ${teams[0]} ${p.name}`);
  cards.forEach((k) => (n.club!.cards[k] = 1));
  assert.throws(() => play(n, "equip", 8, 0));
  for (let i = 0; i < 3; i++)
    n = play(n, "equip", i, [...cards].sort().indexOf(cards[i]));
  assert.equal(bonuses(n, teams)[0], 4);
  assert.equal(bonuses(n, teams)[8], 1);
  assert.equal(bonuses(play(n, "equip", 0, -1), teams)[8], 0);
});
test("bundle identities and limits", () => {
  const a = { ...s, funds: 50000 };
  const clubs = allTeams(a);
  const j = teams.findIndex((_, i) => i > 0 && quote(a, clubs, i, 3).accepted);
  const n = play(a, "bundle", 3, j);
  assert.equal(n.players[0].name, clubs[j].players[0].name);
  assert.equal(allTeams(n)[j].players[1].name, s.players[1].name);
  assert.throws(() => play(a, "bundle", 15, j));
  assert.throws(() => play(play(n, "season", 1), "bundle", 3, j));
  assert.throws(() => play({ ...a, funds: 0 }, "bundle", 3, j));
});
test("archive 170 player records", () => {
  let n: Save = structuredClone(s);
  assert.throws(() => archive(n, allTeams(n)));
  while ((n.league?.round ?? 0) < 144) n = play(n, "season", 7);
  n = play(n, "post");
  const frozen = archive(n, allTeams(n));
  const next = play(n, "next");
  assert.equal(next.club!.year, 2028);
  assert.equal(frozen.teams.flatMap((c) => c.players).length, 170);
  assert.equal(frozen.teams[0].bat[0].ab, n.league!.clubs[0].bat[0].ab);
});

import { ledger, deal } from "./payroll";
import { awards } from "./awards";
function offseason() {
  let n: Save = structuredClone(s);
  while ((n.league?.round ?? 0) < 144) n = play(n, "season", 7);
  return play(n, "post");
}
test("multi-year renewal, invalid terms, automatic one-year and atomic billing", () => {
  const a = offseason();
  assert.throws(() => play(s, "renew", 0, 2));
  assert.throws(() => play(a, "renew", 0, 4));
  const n = play(a, "renew", 0, 3);
  assert.throws(() => play(n, "renew", 0, 1));
  const next = play(n, "next");
  assert.equal(next.funds, n.funds - ledger(n).due);
  assert.equal(next.players[0].deal?.until, 2030);
  assert.equal(next.players[1].deal?.until, 2028);
  assert.throws(() => play({ ...n, funds: 0 }, "next"));
  assert.throws(() => play(next, "next"));
});
test("prepaid FA is not billed twice, even on legacy save", () => {
  const a = play({ ...s, funds: 8000 }, "fa4", 5);
  assert.equal(ledger(a).bill, ledger(s).bill);
  delete a.players[5].deal;
  assert.equal(deal(a, a.players[5]).until, 2030);
  assert.equal(ledger(a).bill, ledger(s).bill);
});
test("qualification, ties, ERA and missing historical bases", () => {
  const n = offseason(),
    a = archive(n, allTeams(n));
  const c = a.teams[0];
  for (const b of c.bat.slice(0, 2))
    Object.assign(b, { ab: 446, h: 223, bases: 300 });
  Object.assign(c.bat[2], { ab: 1, h: 1, bb: 0 });
  for (const club of a.teams)
    for (const pitcher of club.pitch) pitcher.outs = 431;
  Object.assign(c.pitch[0], { outs: 432, er: 16 });
  const titles = awards(a);
  assert.equal(titles[0].winners.length, 2);
  assert.equal(titles[0].value, "0.500");
  assert.equal(titles[6].value, "1.00");
  for (const v of a.teams)
    for (const b of v.bat) Reflect.deleteProperty(b, "bases");
  assert.equal(awards(a)[5].value, "—");
});

test("over-cap levy and prepaid expiry", () => {
  const n = offseason();
  for (const p of n.players) p.deal = { salary: 400, until: 2029, paid: true };
  const total = ledger(n);
  assert.equal(total.total, 6800);
  assert.equal(total.tax, 390);
  assert.equal(total.bill, 0);
  n.players[0].deal!.until = 2027;
  const next = play(n, "next");
  assert.equal(next.players[0].deal!.paid, false);
  assert.equal(ledger(next).bill, next.players[0].deal!.salary);
});

import { draft } from "./lifecycle";
test("rookie joins reserve once", () => {
  const a = offseason(),
    q = draft(a).pool[0];
  assert.equal(new Set(draft(a, q.id).results.map((r) => r.id)).size, 10);
  assert.throws(() => play({ ...a, funds: 0 }, "draft", q.id));
  const n = play(a, "draft", q.id);
  assert.throws(() => play(n, "draft", q.id));
  assert.equal(play(n, "next").club!.bench[q.slot].playerId, q.player.playerId);
});
test("renewal protects veteran; retirement keeps gear", () => {
  const a = offseason();
  a.players[0].age = 39;
  a.players[0].gear = [5];
  a.players[1].age = 19;
  const n = play(a, "next");
  assert.notEqual(n.players[0].name, a.players[0].name);
  assert.equal(n.players[0].gear![0], 5);
  assert.equal(n.players[1].ovr, a.players[1].ovr + 1);
  assert.equal(play(play(a, "renew", 0, 1), "next").players[0].age, 40);
});

import { feeQuote } from "./career";
test("cash compensation tiers and affordability", () => {
  assert.deepEqual(
    [0, 1, 3].map((i) => feeQuote(i).cash),
    [180, 360, 900],
  );
  assert.throws(() => play({ ...s, funds: 3179 }, "fa4", 5));
  assert.equal(play({ ...s, funds: 3180 }, "fa4", 5).funds, 0);
});
test("pitcher decisions reconcile and box matches final", () => {
  let a: Save = structuredClone(s);
  while ((a.league?.round ?? 0) < 144) {
    a = play(a, "season", 7);
    const z = a.league!,
      box = z.box!;
    const scores = z.last.split(":").map(Number);
    box.lines.forEach((line, i) =>
      assert.equal(
        line.runs.reduce((a, b) => a + b, 0),
        scores[i + 1],
      ),
    );
  }
  for (const c of a.league!.clubs) {
    assert.equal(
      c.pitch.reduce((n, p) => n + p.w, 0),
      c.w,
    );
    assert.equal(
      c.pitch.reduce((n, p) => n + p.loss, 0),
      c.l,
    );
    assert.ok(c.pitch.reduce((n, p) => n + p.save, 0) <= c.w);
  }
});

test("passing draft keeps nine independent AI picks", () => {
  const a = offseason(),
    picks = draft(a, undefined, true).results;
  assert.equal(new Set(picks.map((x) => x.id)).size, 9);
  assert.ok(picks.every((x) => x.team !== a.team));
  assert.equal(play(a, "next").club!.development!.picks.length, 9);
});

test("runner identities, total bases and plate appearances reconcile over 720 games", () => {
  const cs = variedSeason().league!.clubs;
  let outs = 0;
  for (const c of cs) {
    let runs = 0;
    for (const b of c.bat) {
      assert.equal(b.bases, b.h + b.doubles + 2 * b.triples + 3 * b.hr);
      runs += b.r;
      outs += b.ab - b.h + b.sf + b.cs + b.gdp;
    }
    assert.equal(runs, c.rf);
  }
  assert.equal(
    outs,
    cs.flatMap((c) => c.pitch).reduce((n, p) => n + p.outs, 0),
  );
  for (const key of ["sb", "cs", "sf", "gdp", "hbp"] as const)
    assert.ok(
      cs.some((c) => c.bat.some((b) => b[key] > 0)),
      key,
    );
});

function variedSeason() {
  let seed = 51,
    n: Save = structuredClone(s);
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  while ((n.league?.round ?? 0) < 144)
    n = apply(n, { type: "season", id: 7, rev: n.rev }, rng);
  return n;
}

test("pitching workload and decisions over 720 games", () => {
  const clubs = variedSeason().league!.clubs,
    all = clubs.flatMap((c) => c.pitch);
  for (const c of clubs) {
    assert.equal(
      c.pitch.reduce((n, p) => n + p.gs, 0),
      144,
    );
    for (const p of c.pitch) {
      assert.ok(p.sho <= p.cg && p.cg <= p.gs && p.gs <= p.g && p.qs <= p.gs);
      assert.ok(p.hld + p.bs + p.save <= p.g - p.gs);
      assert.ok(!p.g || p.np > 0);
    }
  }
  for (const key of ["cg", "sho", "hld", "bs", "save"] as const)
    assert.ok(
      all.some((p) => p[key] > 0),
      key,
    );
  assert.equal(
    all.reduce((n, p) => n + p.hr, 0),
    clubs.flatMap((c) => c.bat).reduce((n, b) => n + b.hr, 0),
  );
});
test("one-run lead produces two holds, one save and rest for unused starters", () => {
  const a = start(0, "감독");
  a.players[10].energy = 60;
  let first = true;
  const result = apply(a, { type: "season", id: 1, rev: 0 }, () =>
    first ? ((first = false), 0.09) : 0.8,
  );
  const c = result.league!.clubs[0];
  assert.deepEqual([c.rf, c.ra], [1, 0]);
  assert.equal(c.pitch[7].save, 1);
  assert.equal(c.pitch[5].hld + c.pitch[6].hld, 2);
  assert.equal(result.players[10].energy, 72);
});

import {
  newLeague,
  batTitles,
  pitchTitles,
  batValues,
  pitchValues,
  appearances,
} from "./league";
test("40 ranking columns, HBP/SF denominators and undefined ratios", () => {
  const c = newLeague().clubs[0],
    b = c.bat[0],
    p = c.pitch[0];
  Object.assign(b, {
    ab: 8,
    h: 3,
    bases: 6,
    bb: 1,
    hbp: 1,
    sf: 2,
    sb: 3,
    cs: 1,
  });
  Object.assign(p, { outs: 27, k: 9, bb: 3 });
  assert.deepEqual(
    [
      batTitles.length,
      pitchTitles.length,
      batValues(b).length,
      pitchValues(p).length,
    ],
    [20, 20, 20, 20],
  );
  assert.equal(appearances(b), 12);
  assert.equal(batValues(b)[7], 5 / 12);
  assert.equal(batValues(b)[13], 75);
  assert.deepEqual(pitchValues(p).slice(-2), [9, 3]);
  assert.ok(Number.isNaN(pitchValues(c.pitch[1])[19]));
  assert.ok(Number.isNaN(batValues(c.bat[1])[13]));
});

test("season honors: ties, draft cohort, position, missing stats", () => {
  const s = variedSeason();
  s.club = offseason().club;
  const a = archive(s, allTeams(s)),
    c = a.teams[0];
  c.players[0].id = `rookie-${a.year}-1`;
  c.players[1].id = `rookie-${a.year - 1}-2`;
  c.bat[1].bases = 9999;
  c.bat[1].sb = c.bat[0].sb = 888;
  c.pitch[6].hld = 555;
  const result = awards(a),
    find = (k: string) => result.find((x) => x.title === k)!;
  assert.equal(result.length, 28);
  assert.equal(find("도루왕").winners.length, 2);
  assert.equal(find("홀드왕").value, "555");
  assert.equal(find("신인왕").winners[0].slot, 0);
  assert.equal(find("정규시즌 MVP").winners[0].slot, 1);
  assert.equal(find("골든글러브 · 1루수").winners[0].team, 0);
  c.players[0].id = null;
  for (const team of a.teams)
    for (const p of team.pitch) Reflect.deleteProperty(p, "hld");
  assert.ok(
    awards(a)
      .filter((x) => ["신인왕", "홀드왕"].includes(x.title))
      .every((x) => !x.winners.length),
  );
});

import { hallOfFame } from "./awards";
test("hall deduplicates years and tracks a traded player without merging namesakes", () => {
  const s = offseason(),
    a = archive(s, allTeams(s));
  const p = a.teams[0].players[0];
  p.id = "stable";
  p.name = "동명";
  a.teams[1].players[0].id = null;
  a.teams[1].players[0].name = "동명";
  a.teams[0].bat[0].h = 500;
  const b = structuredClone(a);
  b.year++;
  [b.teams[0], b.teams[1]] = [b.teams[1], b.teams[0]];
  const h = hallOfFame([a, b, a]),
    row = h.players.find((p) => p.key === "id:stable")!;
  assert.equal(h.history.length, 2);
  assert.equal(row.team, 1);
  assert.equal(row.hits, 1000);
  assert.equal(row.seasons, 2);
  assert.equal(row.titles.filter((x) => x.includes("최다 안타")).length, 2);
  assert.equal(
    h.players.filter((p) => p.name === "동명" && !p.linked).length,
    2,
  );
  assert.equal(hallOfFame([]).players.length, 0);
});

test("career ratios use combined denominators and preserve missing columns", () => {
  const s = offseason(),
    a = archive(s, allTeams(s));
  a.teams[0].players[0].id = "bat";
  a.teams[0].players[9].id = "arm";
  const b = structuredClone(a);
  b.year++;
  for (const c of [a, b]) {
    Object.assign(c.teams[0].bat[0], {
      ab: c === a ? 10 : 90,
      h: 5,
      bases: 8,
      bb: 1,
      hbp: 1,
      sf: 0,
    });
    Object.assign(c.teams[0].pitch[0], {
      outs: c === a ? 9 : 45,
      er: 1,
      bb: 1,
      h: 2,
    });
  }
  Reflect.deleteProperty(a.teams[0].bat[0], "sb");
  const h = hallOfFame([a, b]).players,
    x = h.find((p) => p.key === "id:bat")!,
    y = h.find((p) => p.key === "id:arm")!;
  assert.equal(x.avg, 0.1);
  assert.equal(x.ops, 14 / 104 + 0.16);
  assert.ok(Number.isNaN(x.steals));
  assert.equal(y.era, 1);
  assert.equal(y.whip, 1 / 3);
});

test("repeat pulls trigger a new reveal even for identical results", () => {
  const a = play(s, "pack"),
    b = play(a, "pack");
  assert.deepEqual(a.club!.latest, b.club!.latest);
  assert.equal(b.club!.packRev, b.rev);
  assert.notEqual(a.club!.packRev, b.club!.packRev);
});

test("ID cards reject namesakes, preserve identity through merge and rename", () => {
  const a: Save = structuredClone(s);
  a.funds = 10000;
  a.players[0].playerId = "player0";
  a.players[1].name = a.players[0].name;
  a.players[1].playerId = "player1";
  const n = apply(a, { type: "pack10", rev: a.rev }, () => 0.0001);
  assert.throws(() => play(n, "equip", 1, 0));
  n.players[0].name = "새이름";
  const e = play(n, "equip", 0, 0);
  assert.equal(bonuses(e, teams)[0], 3);
  e.players[0].playerId = "wrong";
  assert.equal(bonuses(e, teams)[0], 0);
  let draw = 0;
  const c = apply(a, { type: "pack10", rev: a.rev }, () =>
    draw++ % 3 === 0 ? 0.99 : 0,
  );
  const merged = play(c, "merge");
  assert.deepEqual(Object.values(merged.club!.cardIds), ["player0", "player0"]);
});

test("October: independent box scores, series progression, resume, MVP and single payout", () => {
  const a = variedSeason();
  let seed = 15;
  const step = (s: Save, id: number) =>
    apply(
      s,
      { type: "post", id, rev: s.rev },
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    );
  let n = step(a, 1);
  assert.equal(n.club!.october!.games.length, 1);
  assert.throws(() => play(n, "next"));
  assert.throws(() => play(s, "post"));
  while (n.club!.champ < 0) {
    assert.ok(n.club!.october!.games.length < 19);
    n = step(JSON.parse(JSON.stringify(n)), 1);
  }
  const c = n.club!,
    ps = c.october!;
  assert.deepEqual(n.league, a.league);
  assert.equal(c.log.length, 4);
  assert.equal(ps.stats.round, ps.games.length);
  assert.equal(ps.games.at(-1)!.winner, c.champ);
  assert.ok(ps.mvp);
  assert.deepEqual(archive(n, allTeams(n)).october, ps);
  assert.equal(n.funds, a.funds + (c.champ === a.team ? 5000 : 0));
  assert.throws(() => step(n, 1));
  assert.equal(play(n, "next").club!.october, null);
  for (const [id, club] of ps.stats.clubs.entries()) {
    const games = ps.games.filter((g) => g.box.teams.includes(id));
    assert.equal(
      club.pitch.reduce((n, p) => n + p.gs, 0),
      games.length,
    );
    assert.equal(
      club.rf,
      games
        .flatMap((g) => g.box.lines[g.box.teams.indexOf(id)].runs)
        .reduce((x, y) => x + y, 0),
    );
  }
  seed = 15;
  assert.deepEqual(step(a, 0).club!.october, ps);
});

test("October ties reach 15 innings; capped games preserve higher seed and series awards", () => {
  const a = variedSeason();
  const c = play(a, "post", 0, 0, 0.8).club!,
    ps = c.october!;
  assert.equal(c.champ, ps.seeds[0]);
  assert.equal(ps.games.length, 11);
  for (const game of ps.games) {
    assert.deepEqual(
      game.box.lines.map((x) => x.runs.length),
      [15, 15],
    );
    assert.equal(game.winner, ps.seeds[game.stage]);
  }
  assert.ok(c.log.every((x) => x.includes("MVP ")));
  assert.ok(c.log[3].endsWith(ps.mvp));
});
