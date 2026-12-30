import { bonuses } from "./front";
import { defaults } from "./live";
import { career, action, type Career } from "./career";
import { advance, newLeague, type League } from "./league";
import { train, labels, type Athlete } from "./skills";
import {squads,identity,registry} from "./kbo";
export const teams = [
  "KIA 타이거즈",
  "LG 트윈스",
  "삼성 라이온즈",
  "한화 이글스",
  "롯데 자이언츠",
  "두산 베어스",
  "SSG 랜더스",
  "KT 위즈",
  "NC 다이노스",
  "키움 히어로즈",
];
export const slotPositions =
  "포수 1루수 2루수 3루수 유격수 좌익수 중견수 우익수 지명타자 선발 선발 선발 선발 선발 중계 중계 마무리".split(
    " ",
  );
export function start(team: number, name: string) {
  if (
    !Number.isInteger(team) ||
    !teams[team] ||
    typeof name !== "string" ||
    !/^[가-힣a-zA-Z0-9_]{2,12}$/.test(name)
  )
    throw Error("구단과 닉네임을 확인하세요.");
  const players: (Athlete & { name: string; pos: string })[] =
    slotPositions.map((pos, i) => ({
      pos,
      ...identity(squads[team][i]),
      ovr: 55 + ((i * 7 + team) % 16),
      xp: 0,
    }));
  return {
    team,
    name,
    players,
    funds: 1500,
    rev: 0,
    day: 1,
    actions: 3,
    wins: 0,
    draws: 0,
    last: "첫 경기를 준비하세요.",
  };
}
import type { RecordRow } from "./master";
export type Save = ReturnType<typeof start> & {
  master?: RecordRow[];
  league?: League;
  club?: Career;
  order?: number[];
  rotation?: number[];
};
export function confirmedRows(rows: RecordRow[]) {
  return rows.filter(r => r.slot >= 0 && r.slot < 17 && squads[r.team]?.[r.slot] === r.id && registry.get(r.id)?.name === r.name);
}
export function seedRoster(s: Save, rows: RecordRow[]) {
  for (const row of rows)
    if (row.team === s.team)
      Object.assign(s.players[row.slot], {
        playerId: row.id,
        name: row.name,
        ovr: row.ovr,
      });
  return s;
}
export function lineup(s: Save) {
  return {
    order: s.order ?? [0, 1, 2, 3, 4, 5, 6, 7, 8],
    rotation: s.rotation ?? [0, 1, 2, 3, 4],
  };
}
export function rosters(s: Save) {
  return teams.map((_, i) => {
    if (i === s.team) return s;
    const a = seedRoster(start(i, "감독"), s.master ?? []);
    a.players = a.players.map((p, j) => s.club?.other[i + "_" + j] ?? p);
    return a;
  });
}
export function apply(
  old: Save | undefined,
  d: any,
  random = Math.random,
  rules = defaults,
): Save {
  if (!old && d?.type === "start") return start(d.team, d.name);
  if (!old || old.rev !== d?.rev)
    throw Error("저장 상태가 바뀌었습니다. 새로고침하세요.");
  const s = structuredClone(old);
  s.rev++;
  if (d.type === "order" || d.type === "rotation") {
    const field = d.type === "order" ? "order" : "rotation",
      list = lineup(s)[field],
      i = d.id;
    if (!Number.isInteger(i) || i < 0 || i >= list.length - 1)
      throw Error("편성 범위 오류");
    const tmp = list[i];
    list[i] = list[i + 1];
    list[i + 1] = tmp;
    s[field] = list;
    s.last = "편성 저장 완료";
  } else if (d.type === "season") {
    if (d.id !== 1 && d.id !== 7) throw Error("경기 수 오류");
    const l = (s.league ??= newLeague()),
      clubs = rosters(s),
      end = Math.min(144, l.round + d.id);
    if (l.round >= 144) throw Error("시즌 종료");
    const count = end - l.round;
    const c = (s.club ??= career());
    c.parts += count * 2;
    while (l.round < end) {
      const before = l.clubs[s.team].pitch.map((p) => p.np ?? 0);
      advance(l, clubs, s.team, random, bonuses(s, teams));
      s.players.forEach((p, i) => {
        const thrown =
          i < 9 ? 0 : (l.clubs[s.team].pitch[i - 9].np ?? 0) - before[i - 9];
        const used = i < 9 || thrown > 0;
        p.energy = Math.min(
          100,
          Math.max(
            0,
            (p.energy ?? 100) +
              (p.hurt || !used ? 12 : i >= 9 ? -Math.ceil(thrown / 3) : -3) +
              (l.round % 6 === 0 ? 16 : 0),
          ),
        );
        p.hurt = p.hurt
          ? p.hurt - 1
          : used && p.energy < 55 && random() < 0.03
            ? 3
            : 0;
      });
    }
    s.actions = 3;
    s.funds += 100 * count;
    s.last = `정규시즌 ${count}경기 · +${100 * count}만원 · 훈련 기회 회복`;
  } else if (d.type === "train") {
    if (!Number.isInteger(d.id)) throw Error("선수 번호 오류");
    const p = s.players[d.id];
    if (!p || !s.actions || s.funds < 50 || p.ovr >= 99)
      throw Error("훈련 조건을 확인하세요.");
    s.actions--;
    s.funds -= 50;
    const focus = d.focus === undefined ? (p.focus ?? 0) : d.focus;
    const grew = train(p, s.team, d.id, focus);
    s.last =
      p.name +
      " · " +
      labels(d.id)[focus] +
      (grew ? " 성장 완료 · OVR +1" : " 훈련 · 숙련도 +1");
  } else if (d.type === "play") {
    const power =
      s.players.reduce((sum, p) => sum + p.ovr, 0) / s.players.length;
    const a = Math.floor(random() * 9 + Math.max(0, power - 62) / 10),
      b = Math.floor(random() * 9);
    if (a > b) s.wins++;
    if (a === b) s.draws++;
    const prize = a > b ? 150 : 90;
    s.last = `연습 경기 ${a} : ${b} · ${a > b ? "승리" : a === b ? "무승부" : "패배"} · +${prize}만원`;
    s.players.forEach((p) => {
      p.energy = Math.min(100, (p.energy ?? 100) + 15);
      p.hurt = Math.max(0, (p.hurt ?? 0) - 1);
    });
    s.day++;
    s.actions = 3;
    s.funds += prize;
  } else action(s, d.type, d.id, d.focus, rosters(s), teams, random, rules);
  return s;
}
