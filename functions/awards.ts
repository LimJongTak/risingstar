import type { Archive } from "./front";
import { appearances, onBase } from "./league";
export function awards(a: Archive) {
  const bats = a.teams.flatMap((c, team) =>
    c.bat.map((b, i) => ({ ...b, team, slot: i, name: c.players[i].name })),
  );
  const arms = a.teams.flatMap((c, team) =>
    c.pitch.map((p, i) => ({
      ...p,
      team,
      slot: i + 9,
      name: c.players[i + 9].name,
    })),
  );
  function top<T extends { team: number; name: string; slot: number }>(
    title: string,
    list: T[],
    score: (p: T) => number,
    dec = 0,
    low = false,
  ) {
    const valid = list.filter((p) => Number.isFinite(score(p)));
    const best = (low ? Math.min : Math.max)(...valid.map(score));
    return {
      title,
      value: valid.length
        ? dec === -1
          ? `${Math.floor(best / 3)}.${best % 3}`
          : best.toFixed(dec)
        : "—",
      winners: valid
        .filter((p) => score(p) === best)
        .map((p) => ({ team: p.team, slot: p.slot, name: p.name })),
    };
  }
  const qualified = bats.filter((p) => appearances(p) >= 446 && p.ab > 0),
    starters = arms.filter((p) => p.outs >= 432);
  // Game-specific contribution points, shared by rookie, MVP and position awards.
  const candidates = [
    ...bats
      .filter((b) => appearances(b) >= 100)
      .map((b) => ({ ...b, points: b.bases + b.h + b.bb + b.rbi + 2 * b.hr })),
    ...arms
      .filter((p) => p.outs >= 90)
      .map((p) => ({
        ...p,
        points: p.outs + p.k + 10 * p.w + 8 * p.save + 5 * p.hld - 3 * p.er,
      })),
  ]
    .filter((p) => Number.isFinite(p.points))
    .map((p) => ({ ...p, player: a.teams[p.team].players[p.slot] }));
  type Candidate = (typeof candidates)[number];
  const points = (p: Candidate) => p.points;
  const positions =
    "투수 포수 1루수 2루수 3루수 유격수 좌익수 중견수 우익수 지명타자".split(
      " ",
    );
  return [
    top("타격왕", qualified, (p) => p.h / p.ab, 3),
    top(
      "홈런왕",
      bats.filter((p) => p.hr > 0),
      (p) => p.hr,
    ),
    top(
      "타점왕",
      bats.filter((p) => p.rbi > 0),
      (p) => p.rbi,
    ),
    top(
      "최다 안타",
      bats.filter((p) => p.h > 0),
      (p) => p.h,
    ),
    top("출루율", qualified, onBase, 3),
    top("장타율", qualified, (p) => p.bases / p.ab, 3),
    top("평균자책점", starters, (p) => (27 * p.er) / p.outs, 2, true),
    top(
      "탈삼진왕",
      arms.filter((p) => p.k > 0),
      (p) => p.k,
    ),
    top(
      "최다 이닝",
      arms.filter((p) => p.outs > 0),
      (p) => p.outs,
      -1,
    ),
    top(
      "다승왕",
      arms.filter((p) => p.w > 0),
      (p) => p.w,
    ),
    top(
      "세이브왕",
      arms.filter((p) => p.save > 0),
      (p) => p.save,
    ),
    top(
      "QS 1위",
      arms.filter((p) => p.qs > 0),
      (p) => p.qs,
    ),
    top("WHIP", starters, (p) => (3 * (p.h + p.bb)) / p.outs, 3, true),
    top(
      "도루왕",
      bats.filter((p) => p.sb > 0),
      (p) => p.sb,
    ),
    top(
      "홀드왕",
      arms.filter((p) => p.hld > 0),
      (p) => p.hld,
    ),
    top(
      "득점왕",
      bats.filter((p) => p.r > 0),
      (p) => p.r,
    ),
    top("정규시즌 MVP", candidates, points),
    top(
      "신인왕",
      candidates.filter((p) => p.player.rookieYear === a.year || p.player.id?.startsWith(`rookie-${a.year}-`)),
      points,
    ),
    ...positions.map((pos) =>
      top(
        `골든글러브 · ${pos}`,
        candidates.filter((p) => (p.slot >= 9 ? "투수" : p.player.pos) === pos),
        points,
      ),
    ),
  ];
}

// Only combine seasons with stable player identity. Legacy rows are season-scoped.
export function hallOfFame(input: Archive[]) {
  const years = [...new Map(input.map((a) => [a.year, a])).values()].sort(
    (a, b) => b.year - a.year,
  );
  const roster = new Map<
    string,
    {
      key: string;
      name: string;
      team: number;
      linked: boolean;
      seasons: number;
      ab: number;
      bases: number;
      bb: number;
      hbp: number;
      sf: number;
      runs: number;
      steals: number;
      rbi: number;
      outs: number;
      er: number;
      walks: number;
      allowed: number;
      saves: number;
      holds: number;
      hits: number;
      homers: number;
      wins: number;
      strikeouts: number;
      titles: string[];
    }
  >();
  const history = years.map((a) => {
    const honors = awards(a);
    a.teams.forEach((c, team) =>
      c.players.forEach((p, slot) => {
        const key = p.id ? "id:" + p.id : `slot:${a.year}:${team}:${slot}`;
        const row = roster.get(key) ?? {
          key,
          name: p.name,
          team,
          linked: !!p.id,
          seasons: 0,
          ab: 0,
          bases: 0,
          bb: 0,
          hbp: 0,
          sf: 0,
          runs: 0,
          steals: 0,
          rbi: 0,
          outs: 0,
          er: 0,
          walks: 0,
          allowed: 0,
          saves: 0,
          holds: 0,
          hits: 0,
          homers: 0,
          wins: 0,
          strikeouts: 0,
          titles: [] as string[],
        };
        row.seasons++;
        // Missing legacy columns propagate as unavailable rather than partial career totals.

        const bat = c.bat[slot],
          arm = c.pitch[slot - 9];
        if (bat) {
          row.ab += bat.ab;
          row.bases += bat.bases;
          row.bb += bat.bb;
          row.hbp += bat.hbp;
          row.sf += bat.sf;
          row.runs += bat.r;
          row.steals += bat.sb;
          row.rbi += bat.rbi;
        }
        if (arm) {
          row.outs += arm.outs;
          row.er += arm.er;
          row.walks += arm.bb;
          row.allowed += arm.h;
          row.saves += arm.save;
          row.holds += arm.hld;
        }
        row.hits += bat?.h ?? 0;
        row.homers += bat?.hr ?? 0;
        row.wins += arm?.w ?? 0;
        row.strikeouts += arm?.k ?? 0;
        for (const h of honors)
          if (h.winners.some((w) => w.team === team && w.slot === slot))
            row.titles.push(`${a.year} ${h.title}`);
        roster.set(key, row);
      }),
    );
    return {
      year: a.year,
      champ: a.champ,
      mvp: honors.find((h) => h.title === "정규시즌 MVP")!.winners,
    };
  });
  return {
    history,
    players: [...roster.values()]
      .map((p) => {
        const avg = p.hits / (p.ab || NaN),
          obp = (p.hits + p.bb + p.hbp) / (p.ab + p.bb + p.hbp + p.sf || NaN),
          slg = p.bases / (p.ab || NaN);
        return {
          ...p,
          avg,
          obp,
          slg,
          ops: obp + slg,
          era: (27 * p.er) / (p.outs || NaN),
          whip: (3 * (p.allowed + p.walks)) / (p.outs || NaN),
        };
      })
      .sort(
        (a, b) =>
          b.titles.length - a.titles.length ||
          a.name.localeCompare(b.name, "ko"),
      ),
  };
}
