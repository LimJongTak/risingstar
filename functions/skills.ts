export type Athlete = {
  age?: number;
  rookieYear?: number;
  ceiling?: number;
  deal?: { salary: number; until: number; paid: boolean };
  renewal?: { salary: number; until: number; paid: boolean };
  playerId?: string;
  gear?: number[];
  hurt?: number;
  energy?: number;
  ovr: number;
  xp: number;
  skills?: number[];
  focus?: number;
};
export function labels(id: number) {
  return id < 9
    ? ["컨택", "파워", "선구안", "주력"]
    : ["구위", "장타 억제", "제구", "결정구"];
}
export function ratings(
  p: { ovr: number; skills?: number[] },
  team: number,
  id: number,
) {
  if (p.skills) return p.skills.slice();
  const seed = team * 17 + id,
    d = Math.min(99 - p.ovr, 6 + (seed % 5)),
    a = Math.min(3, d);
  return [0, 1, 2, 3].map((i) => p.ovr + [d, a, -d, -a][(i + seed) % 4]);
}
export function potential(team: number, id: number) {
  return 80 + ((team * 11 + id * 7) % 20);
}
export function cost(p: Athlete, team: number, id: number) {
  return (
    Math.floor(p.ovr / 10) +
    (p.ovr >= (p.ceiling ?? potential(team, id)) ? 4 : 0)
  );
}
export function train(p: Athlete, team: number, id: number, focus: number) {
  if (!Number.isInteger(focus) || focus < 0 || focus > 3)
    throw Error("훈련 항목 오류");
  const stats = ratings(p, team, id);
  if (stats[focus] >= 99) throw Error("해당 능력치는 최대입니다.");
  if (p.xp && p.focus !== undefined && p.focus !== focus)
    throw Error("진행 중인 훈련을 마쳐 주세요.");
  p.focus = focus;
  if (++p.xp < cost(p, team, id)) return false;
  p.xp = 0;
  delete p.focus;
  for (let k = 0; k < 4; k++) {
    const i = stats[focus] < 99 ? focus : stats.indexOf(Math.min(...stats));
    stats[i]++;
  }
  p.skills = stats;
  p.ovr++;
  return true;
}
export function thresholds(b: number[], p: number[]) {
  const walk = 0.085 + (b[2] - p[2]) * 0.0008;
  const hit = walk + 0.25 + (b[0] - p[0]) * 0.0016;
  return {
    walk,
    hit,
    hr: walk + 0.03 + (b[1] - p[1]) * 0.00055,
    triple: 0.005 + (b[3] - 60) * 0.0001,
    k: hit + 0.205 + (p[3] - b[2]) * 0.0014,
  };
}
