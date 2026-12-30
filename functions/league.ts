import { ratings, thresholds } from "./skills";
type Club = {
  order?: number[];
  rotation?: number[];
  players: import("./skills").Athlete[];
};
export function newLeague() {
  return {
    round: 0,
    last: "",
    box: null as null | {
      teams: number[];
      lines: { runs: number[]; hits: number; bb: number }[];
      events: string[];
    },
    clubs: Array.from({ length: 10 }, () => ({
      w: 0,
      l: 0,
      d: 0,
      rf: 0,
      ra: 0,
      bat: Array.from({ length: 9 }, () => ({
        ab: 0,
        h: 0,
        hr: 0,
        bases: 0,
        rbi: 0,
        bb: 0,
        k: 0,
      })),
      pitch: Array.from({ length: 8 }, () => ({
        outs: 0,
        w: 0,
        loss: 0,
        save: 0,
        qs: 0,
        er: 0,
        k: 0,
        h: 0,
        bb: 0,
      })),
    })),
  };
}
export type League = ReturnType<typeof newLeague>;
export function schedule(round: number) {
  const ring = Array.from({ length: 9 }, (_, i) => (i + round) % 9);
  ring.push(9);
  return Array.from({ length: 5 }, (_, i) => {
    const a = ring[i],
      b = ring[9 - i];
    return Math.floor(round / 9) % 2 ? [b, a] : [a, b];
  });
}
export function advance(
  l: League,
  clubs: Club[],
  user: number,
  rng: () => number,
  boosts: number[] = [],
) {
  if (l.round >= 144) throw Error("시즌 종료");
  const profiles = clubs.map((c, j) =>
    c.players.map((p, i) =>
      ratings(p, j, i).map((v, k) =>
        Math.max(
          20,
          Math.min(
            99,
            v +
              (j === user ? (boosts[i] ?? 0) : 0) +
              (p.gear?.[k] ?? 0) +
              (p.gear?.[4] ?? 0) * 0.25 -
              (p.hurt ? 12 : 0) -
              Math.max(0, 60 - (p.energy ?? 100)) * 0.15,
          ),
        ),
      ),
    ),
  );
  for (const [away, home] of schedule(l.round)) {
    const lines = [0, 1].map(() => ({ runs: [] as number[], hits: 0, bb: 0 })),
      events: string[] = [];
    const starters = [away, home].map(
        (id) => clubs[id].rotation?.[l.round % 5] ?? l.round % 5,
      ),
      active = starters.slice(),
      allowed = [0, 0];
    let winner = 0,
      loser = 0,
      saveChance = false;
    const runs = [0, 0],
      next = [0, 0],
      ids = [away, home];
    for (let inning = 1; inning <= 9; inning++)
      for (const side of [0, 1]) {
        if (side === 1 && inning === 9 && runs[1] > runs[0]) break;
        const offense = ids[side],
          defense = ids[1 - side],
          pi =
            inning <= 6
              ? (clubs[defense].rotation?.[l.round % 5] ?? l.round % 5)
              : inning - 2;
        const pitching = 1 - side;
        active[pitching] = pi;
        lines[side].runs.push(0);
        if (
          inning === 9 &&
          runs[pitching] > runs[side] &&
          runs[pitching] - runs[side] <= 3
        )
          saveChance = true;
        const pitcher = l.clubs[defense].pitch[pi];
        let bases = 0,
          outs = 0;
        while (outs < 3) {
          const slot = next[side]++ % 9,
            i = clubs[offense].order?.[slot] ?? slot,
            b = l.clubs[offense].bat[i];
          const odds = thresholds(
            profiles[offense][i],
            profiles[defense][9 + pi],
          );
          const v = next[side] > 150 ? 1 : rng();
          let scored = 0;
          if (v < odds.walk) {
            b.bb++;
            pitcher.bb++;
            lines[side].bb++;
            if (bases === 7) scored = 1;
            bases |= (bases + 1) & 7;
          } else {
            b.ab++;
            if (v < odds.hit) {
              b.h++;
              pitcher.h++;
              lines[side].hits++;
              const n =
                v < odds.hr
                  ? 4
                  : v < odds.hr + odds.triple
                    ? 3
                    : v < odds.hr + odds.triple + 0.05
                      ? 2
                      : 1;
              if (typeof b.bases === "number") b.bases += n;
              if (n === 4) b.hr++;
              // Bits 1..3 represent occupied bases; runners crossing home score.
              const shifted = (bases * 2 + 1) << n;
              bases = (shifted >> 1) & 7;
              for (let x = shifted >> 4; x; x >>= 1) scored += x & 1;
            } else {
              outs++;
              pitcher.outs++;
              if (v < odds.k) {
                pitcher.k++;
                b.k++;
              }
            }
          }
          if (scored) {
            if (
              runs[side] <= runs[pitching] &&
              runs[side] + scored > runs[pitching]
            ) {
              winner = active[side];
              loser = pi;
            }
            if (inning <= 6) allowed[pitching] += scored;
            lines[side].runs[inning - 1] += scored;
            events.push(
              `${inning}회${side ? "말" : "초"} · ${i + 1}번 슬롯 · +${scored}점 · ${runs[0] + (side ? 0 : scored)} : ${runs[1] + (side ? scored : 0)}`,
            );
          }
          runs[side] += scored;
          b.rbi += scored;
          pitcher.er += scored;
          if (side === 1 && inning === 9 && runs[1] > runs[0]) break;
        }
      }
    if (ids.includes(user))
      l.box = { teams: ids, lines, events: events.slice(-20) };
    ids.forEach((id, i) => {
      const staff = l.clubs[id].pitch,
        starter = staff[starters[i]];
      if (allowed[i] <= 3) starter.qs = (starter.qs ?? 0) + 1;
      if (runs[i] > runs[1 - i]) {
        staff[winner].w = (staff[winner].w ?? 0) + 1;
        if (saveChance && active[i] === 7 && winner !== 7)
          staff[7].save = (staff[7].save ?? 0) + 1;
      }
      if (runs[i] < runs[1 - i])
        staff[loser].loss = (staff[loser].loss ?? 0) + 1;
      const c = l.clubs[id],
        a = runs[i],
        b = runs[1 - i];
      c.rf += a;
      c.ra += b;
      c[a > b ? "w" : a < b ? "l" : "d"]++;
    });
    if (ids.includes(user)) l.last = `${away}:${runs[0]}:${runs[1]}:${home}`;
  }
  l.round++;
}
