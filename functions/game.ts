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
export function start(team: number, name: string) {
  if (
    !Number.isInteger(team) ||
    !teams[team] ||
    typeof name !== "string" ||
    !/^[가-힣a-zA-Z0-9_]{2,12}$/.test(name)
  )
    throw Error("구단과 닉네임을 확인하세요.");
  const players =
    "포수 1루수 2루수 3루수 유격수 좌익수 중견수 우익수 지명타자 선발 선발 선발 선발 선발 중계 중계 마무리"
      .split(" ")
      .map((pos, i) => ({
        pos,
        name:
          "김이박최한윤정강조송장임오권배전신"[(team + i) % 17] +
          "지호 민재 도윤 서준 시우 태민 현준 예준 준수 건우 우진 정민 민호 승현 주원 지훈 동혁".split(
            " ",
          )[i],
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
    last: "첫 연습 경기를 준비하세요.",
  };
}
export type Save = ReturnType<typeof start>;
export function apply(
  old: Save | undefined,
  d: any,
  random = Math.random,
): Save {
  if (!old && d?.type === "start") return start(d.team, d.name);
  if (!old || old.rev !== d?.rev)
    throw Error("저장 상태가 바뀌었습니다. 새로고침하세요.");
  const s = structuredClone(old);
  s.rev++;
  if (d.type === "train") {
    if (!Number.isInteger(d.id)) throw Error("선수 번호 오류");
    const p = s.players[d.id];
    if (!p || !s.actions || s.funds < 50 || p.ovr >= 99)
      throw Error("훈련 조건을 확인하세요.");
    s.actions--;
    s.funds -= 50;
    p.xp++;
    if (p.xp >= Math.floor(p.ovr / 10)) {
      p.xp = 0;
      p.ovr++;
    }
    s.last = p.name + " 훈련 완료 · 숙련도 +1";
  } else if (d.type === "play") {
    const power =
      s.players.reduce((sum, p) => sum + p.ovr, 0) / s.players.length;
    const a = Math.floor(random() * 9 + Math.max(0, power - 62) / 10),
      b = Math.floor(random() * 9);
    if (a > b) s.wins++;
    if (a === b) s.draws++;
    const prize = a > b ? 150 : 90;
    s.last = `연습 경기 ${a} : ${b} · ${a > b ? "승리" : a === b ? "무승부" : "패배"} · +${prize}만원`;
    s.day++;
    s.actions = 3;
    s.funds += prize;
  } else throw Error("잘못된 요청입니다.");
  return s;
}
