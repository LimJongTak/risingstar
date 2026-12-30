export type RecordRow = {
  id: string;
  team: number;
  slot: number;
  name: string;
  ovr: number;
  source: string;
};
export function validateRow(row: RecordRow) {
  const { id, team, slot, name, ovr, source } = row;
  if (
    typeof id !== "string" ||
    !/^P[0-9]{4,10}$/.test(id) ||
    typeof name !== "string" ||
    !/^([가-힣A-Za-z·.-]){2,24}$/.test(name) ||
    ![team, slot, ovr].every(Number.isInteger) ||
    team < 0 ||
    team > 9 ||
    slot < 0 ||
    slot > 16 ||
    ovr < 40 ||
    ovr > 99 ||
    typeof source !== "string" ||
    source.length > 300 ||
    !/^https:\/\/([a-z0-9-]+\.)*koreabaseball\.com\//i.test(source)
  )
    throw Error(
      "선수 ID, 구단, 슬롯, 이름, OVR 또는 KBO 출처 주소를 확인하세요.",
    );
  return { id, team, slot, name, ovr, source };
}
export function updateRoster(rows: RecordRow[], item: RecordRow) {
  const r = validateRow(item);
  const others = rows.filter((p) => p.id !== r.id);
  if (others.some((p) => p.team === r.team && p.slot === r.slot))
    throw Error("이미 등록된 슬롯입니다.");
  return [...others, r];
}
