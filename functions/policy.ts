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

export function itemBalance(before: number, delta: unknown): number {
  if (
    typeof delta !== "number" ||
    !Number.isSafeInteger(delta) ||
    !delta ||
    Math.abs(delta) > 500 ||
    !Number.isSafeInteger(before) ||
    before < 0 ||
    before + delta < 0 ||
    !Number.isSafeInteger(before + delta)
  )
    throw Error("수량 ±1~500 및 잔량 확인");
  return before + delta;
}
