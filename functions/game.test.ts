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
