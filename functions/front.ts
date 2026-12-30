import type { Save } from "./game";
export function archive(s: Save, clubs: Save[]) {
  if (!s.league || s.league.round !== 144 || !s.club || s.club.champ < 0)
    throw Error("미완료 시즌");
  return {
    year: s.club.year,
    champ: s.club.champ,
    ...(s.club.october ? { october: s.club.october } : {}),
    teams: s.league.clubs.map((c, i) => ({
      ...c,
      players: clubs[i].players.map((p) => ({
        name: p.name,
        pos: p.pos,
        id: p.playerId ?? null,
        ...(p.rookieYear ? { rookieYear: p.rookieYear } : {}),
      })),
    })),
  };
}
export type Archive = ReturnType<typeof archive>;
export function cardFits(s: Save, i: number, k: string) {
  const p = s.players[i];
  if (!p || !s.club?.cards[k]) return false;
  const id = s.club.cardIds?.[k];
  if (id) return p.playerId === id;
  return (
    k.endsWith(" " + p.name) &&
    s.players.filter((x) => k.endsWith(" " + x.name)).length === 1
  );
}
export function bonuses(s: Save, names: string[]) {
  const c = s.club,
    active = c?.equipped ?? {},
    keys = Object.entries(active)
      .filter(([i, k]) => cardFits(s, +i, k))
      .map(([, k]) => k);
  const color =
    keys.filter((k) => k.includes(" · " + names[s.team] + " ")).length >= 3
      ? 1
      : 0;
  return s.players.map((p, i) => {
    const k = active[i];
    return (
      color +
      (k && c?.cards[k] && cardFits(s, i, k)
        ? (k.includes(" MVP ") ? 3 : k.includes(" 올스타 ") ? 2 : 1) +
          Math.floor((c.levels?.[k] ?? 0) / 2)
        : 0)
    );
  });
}
export function quote(s: Save, clubs: Save[], other: number, mask: number) {
  if (
    !Number.isInteger(other) ||
    !clubs[other] ||
    other === s.team ||
    !Number.isInteger(mask) ||
    mask <= 0 ||
    mask >= 2 ** 17
  )
    throw Error("교환 조건 오류");
  const slots = s.players.map((_, i) => i).filter((i) => mask & (1 << i));
  if (slots.length < 2 || slots.length > 3) throw Error("2~3명 선택");
  const value = (p: Save["players"][number]) =>
    p.ovr + (p.gear ?? []).reduce((a, b) => a + b, 0) / 4 - (p.hurt ? 2 : 0);
  const delta = slots.reduce(
    (n, i) => n + value(clubs[other].players[i]) - value(s.players[i]),
    0,
  );
  return {
    slots,
    cost: 300 * slots.length + Math.ceil(Math.max(0, delta) * 200),
    accepted: delta <= 3 * slots.length,
  };
}
