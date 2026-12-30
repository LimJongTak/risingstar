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
        r: 0,
        sb: 0,
        cs: 0,
        hbp: 0,
        sf: 0,
        gdp: 0,
        doubles: 0,
        triples: 0,
        h: 0,
        hr: 0,
        bases: 0,
        rbi: 0,
        bb: 0,
        k: 0,
      })),
      pitch: Array.from({ length: 8 }, () => ({
        outs: 0,
        g: 0,
        gs: 0,
        cg: 0,
        sho: 0,
        hld: 0,
        bs: 0,
        hr: 0,
        np: 0,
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
  matchup?: [number, number],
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
  for (const [away, home] of matchup ? [matchup] : schedule(l.round)) {
    const lines = [0, 1].map(() => ({ runs: [] as number[], hits: 0, bb: 0 })),
      events: string[] = [];
    const starters = [away, home].map((id) => {
        const c = l.clubs[id],
          slot = (matchup ? c.w + c.l + c.d : l.round) % 5;
        return clubs[id].rotation?.[slot] ?? slot;
      }),
      active = starters.slice(),
      allowed = [0, 0];
    let winner = 0,
      loser = 0;
    const usage = starters.map(() => ({
      count: 0,
      innings: 0,
      save: false,
      holds: [] as number[],
    }));
    const runs = [0, 0],
      next = [0, 0],
      ids = [away, home];
    for (
      let inning = 1;
      inning <= 9 || (matchup && inning <= 15 && runs[0] === runs[1]);
      inning++
    )
      for (const side of [0, 1]) {
        if (side === 1 && inning >= 9 && runs[1] > runs[0]) break;
        const offense = ids[side],
          defense = ids[1 - side],
          pitching = 1 - side,
          u = usage[pitching],
          lead = runs[pitching] - runs[side],
          starter = starters[pitching];
        let pi = active[pitching];
        const stamina = clubs[defense].players[9 + starter].energy ?? 100;
        const stretch = lead >= 4 && allowed[pitching] <= 2 && stamina >= 70;
        if (
          pi === starter &&
          inning > 5 &&
          (allowed[pitching] >= 5 ||
            u.count >= Math.round(65 + 0.35 * stamina) + (stretch ? 10 : 0) ||
            (inning > 6 && !stretch))
        )
          pi = 5;
        if (pi >= 5 && pi !== 7 && inning >= 8)
          pi = inning >= 9 && lead > 0 && lead <= 3 ? 7 : 6;
        const pitcher = l.clubs[defense].pitch[pi];
        if (inning === 1 || pi !== active[pitching]) {
          if (u.save) u.holds.push(active[pitching]);
          u.save = pi >= 5 && lead > 0 && lead <= 3;
          pitcher.g = (pitcher.g ?? 0) + 1;
          if (pi === starter) pitcher.gs = (pitcher.gs ?? 0) + 1;
        }
        if (pi === starter) u.innings++;
        active[pitching] = pi;
        lines[side].runs.push(0);
        const lineupStats = l.clubs[offense].bat;
        const bases = [-1, -1, -1];
        let outs = 0;
        while (outs < 3) {
          const runner = bases[0];
          if (runner >= 0 && bases[1] < 0 && next[side] < 150) {
            const speed = profiles[offense][runner][3];
            if (rng() < 0.025 + Math.max(0, speed - 45) * 0.003) {
              bases[0] = -1;
              const r = lineupStats[runner];
              if (rng() < 0.4 + 0.0045 * speed) {
                bases[1] = runner;
                r.sb = (r.sb ?? 0) + 1;
              } else {
                r.cs = (r.cs ?? 0) + 1;
                pitcher.outs++;
                if (++outs === 3) break;
              }
            }
          }
          const slot = next[side]++ % 9,
            i = clubs[offense].order?.[slot] ?? slot,
            b = l.clubs[offense].bat[i];
          const odds = thresholds(
            profiles[offense][i],
            profiles[defense][9 + pi],
          );
          const v = next[side] > 150 ? 1 : rng();
          const pitches =
            v < odds.walk ? 6 : v >= odds.hit && v < odds.k ? 5 : 3;
          pitcher.np = (pitcher.np ?? 0) + pitches;
          if (pi === starter) u.count += pitches;
          let scored = 0;
          function score(id: number, hr = false) {
            if (
              id < 0 ||
              (!hr && side === 1 && inning >= 9 && runs[1] + scored > runs[0])
            )
              return;
            const runner = lineupStats[id];
            runner.r = (runner.r ?? 0) + 1;
            scored++;
          }
          if (v < odds.walk || (v >= odds.k && v < odds.k + 0.009)) {
            if (v < odds.walk) {
              b.bb++;
              pitcher.bb++;
              lines[side].bb++;
            } else b.hbp = (b.hbp ?? 0) + 1;
            let forced = i;
            for (let j = 0; j < 3 && forced >= 0; j++) {
              const old = bases[j];
              bases[j] = forced;
              forced = old;
            }
            score(forced);
          } else if (v < odds.hit) {
            b.ab++;
            b.h++;
            pitcher.h++;
            lines[side].hits++;
            let n =
              v < odds.hr
                ? 4
                : v < odds.hr + odds.triple
                  ? 3
                  : v < odds.hr + odds.triple + 0.05
                    ? 2
                    : 1;
            if (side === 1 && inning >= 9 && n < 4) {
              const decisive = bases.filter((x) => x >= 0).reverse()[
                runs[0] - runs[1]
              ];
              if (decisive !== undefined)
                n = Math.min(n, 3 - bases.indexOf(decisive));
            }
            if (typeof b.bases === "number") b.bases += n;
            if (n === 4) {
              b.hr++;
              pitcher.hr = (pitcher.hr ?? 0) + 1;
            }
            if (n === 2) b.doubles = (b.doubles ?? 0) + 1;
            if (n === 3) b.triples = (b.triples ?? 0) + 1;
            for (let j = 2; j >= 0; j--) {
              const id = bases[j];
              bases[j] = -1;
              if (j + n >= 3) score(id, n === 4);
              else bases[j + n] = id;
            }
            if (n === 4) score(i, true);
            else bases[n - 1] = i;
          } else {
            outs++;
            pitcher.outs++;
            if (v < odds.k) {
              b.ab++;
              pitcher.k++;
              b.k++;
            } else if (outs < 3 && bases[0] >= 0 && rng() < 0.19) {
              b.ab++;
              outs++;
              pitcher.outs++;
              bases[0] = -1;
              b.gdp = (b.gdp ?? 0) + 1;
            } else if (outs < 3 && bases[2] >= 0 && rng() < 0.32) {
              score(bases[2]);
              bases[2] = -1;
              b.sf = (b.sf ?? 0) + 1;
            } else b.ab++;
          }
          if (scored) {
            if (
              runs[side] <= runs[pitching] &&
              runs[side] + scored > runs[pitching]
            ) {
              winner = active[side];
              loser = pi;
            }
            if (pi === starter) allowed[pitching] += scored;
            if (u.save && runs[side] + scored >= runs[pitching]) {
              u.save = false;
              pitcher.bs = (pitcher.bs ?? 0) + 1;
            }
            lines[side].runs[inning - 1] += scored;
            events.push(
              `${inning}회${side ? "말" : "초"} · ${i + 1}번 슬롯 · +${scored}점 · ${runs[0] + (side ? 0 : scored)} : ${runs[1] + (side ? scored : 0)}`,
            );
          }
          runs[side] += scored;
          b.rbi += scored;
          pitcher.er += scored;
          if (side === 1 && inning >= 9 && runs[1] > runs[0]) break;
        }
      }
    if (matchup || ids.includes(user))
      l.box = { teams: ids, lines, events: events.slice(-20) };
    ids.forEach((id, i) => {
      const staff = l.clubs[id].pitch,
        starter = staff[starters[i]];
      const u = usage[i],
        last = staff[active[i]],
        margin = runs[i] - runs[1 - i];
      for (const j of u.holds)
        if (!(margin > 0 && winner === j) && !(margin < 0 && loser === j))
          staff[j].hld = (staff[j].hld ?? 0) + 1;
      if (last === starter) {
        starter.cg = (starter.cg ?? 0) + 1;
        if (margin > 0 && !runs[1 - i]) starter.sho = (starter.sho ?? 0) + 1;
      }
      if (u.innings >= 6 && allowed[i] <= 3) starter.qs = (starter.qs ?? 0) + 1;
      if (runs[i] > runs[1 - i]) {
        staff[winner].w = (staff[winner].w ?? 0) + 1;
        if (u.save && winner !== active[i]) last.save = (last.save ?? 0) + 1;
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
    if (matchup || ids.includes(user))
      l.last = `${away}:${runs[0]}:${runs[1]}:${home}`;
  }
  l.round++;
}

type ClubStats = ReturnType<typeof newLeague>["clubs"][number];
export const batTitles =
  "타율 안타 홈런 타점 볼넷 삼진 타수 출루율 장타율 OPS 득점 도루 도루실패 도루성공률 2루타 3루타 사구 희생플라이 병살타 총루타".split(
    " ",
  );
export const pitchTitles =
  "ERA 탈삼진 WHIP 이닝 피안타 볼넷 자책 승 패 세이브 QS 홀드 블론세이브 완투 완봉 피홈런 등판 선발 K/9 K/BB".split(
    " ",
  );
export function appearances(b: ClubStats["bat"][number]) {
  return b.ab + b.bb + (b.hbp ?? 0) + (b.sf ?? 0);
}
export function onBase(b: ClubStats["bat"][number]) {
  return (b.h + b.bb + (b.hbp ?? 0)) / (appearances(b) || NaN);
}
export function batValues(b: ClubStats["bat"][number]) {
  const ob = onBase(b),
    sl = b.bases / (b.ab || NaN);
  return [
    b.h / (b.ab || NaN),
    b.h,
    b.hr,
    b.rbi,
    b.bb,
    b.k,
    b.ab,
    ob,
    sl,
    ob + sl,
    b.r,
    b.sb,
    b.cs,
    (100 * b.sb) / (b.sb + b.cs || NaN),
    b.doubles,
    b.triples,
    b.hbp,
    b.sf,
    b.gdp,
    b.bases,
  ].map((v) => v ?? NaN);
}
export function pitchValues(p: ClubStats["pitch"][number]) {
  const outs = p.outs || NaN;
  return [
    (27 * p.er) / outs,
    p.k,
    (3 * (p.h + p.bb)) / outs,
    p.outs,
    p.h,
    p.bb,
    p.er,
    p.w,
    p.loss,
    p.save,
    p.qs,
    p.hld,
    p.bs,
    p.cg,
    p.sho,
    p.hr,
    p.g,
    p.gs,
    (27 * p.k) / outs,
    p.k / (p.bb || NaN),
  ].map((v) => v ?? NaN);
}
