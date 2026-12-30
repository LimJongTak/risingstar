export function adjustment(before: number, delta: number, reason: string) {
  if (
    !Number.isSafeInteger(before) ||
    !Number.isSafeInteger(delta) ||
    !delta ||
    Math.abs(delta) > 10000 ||
    typeof reason !== "string" ||
    reason.trim().length < 4 ||
    reason.length > 120 ||
    !Number.isSafeInteger(before + delta) ||
    before + delta < 0
  )
    throw Error("금액 또는 사유를 확인하세요.");
  return before + delta;
}
