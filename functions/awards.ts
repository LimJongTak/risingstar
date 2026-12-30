import type { Archive } from "./front";
import { appearances, onBase } from "./league";
export function awards(a: Archive) {
  const bats = a.teams.flatMap((c, team) =>
    c.bat.map((b, i) => ({ ...b, team, name: c.players[i].name })),
  );
  const arms = a.teams.flatMap((c, team) =>
    c.pitch.map((p, i) => ({ ...p, team, name: c.players[i + 9].name })),
  );
  function top<T extends { team: number; name: string }>(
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
        .map((p) => ({ team: p.team, name: p.name })),
    };
  }
  const qualified = bats.filter((p) => appearances(p) >= 446 && p.ab > 0),
    starters = arms.filter((p) => p.outs >= 432);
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
  ];
}
