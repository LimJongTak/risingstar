export const defaults = {
  price: 250,
  mvp: 5,
  star: 20,
  rates: [100, 90, 80, 65, 50, 35, 25],
  version: 0,
};
export function tune(nums: number[], version: number) {
  const [price, mvp, star, ...rates] = nums;
  if (
    !Array.isArray(nums) ||
    nums.length !== 10 ||
    !nums.every(Number.isSafeInteger) ||
    price < 1 ||
    price > 10000 ||
    mvp < 0 ||
    star < 0 ||
    star + mvp > 100 ||
    rates[0] !== 100 ||
    rates.some((v, i) => v < 1 || (i > 0 && v > rates[i - 1]))
  )
    throw Error(
      "가격 1~10000, 등급 합계 100% 이하, 강화 100부터 내림차순 1% 이상",
    );
  return { price, mvp, star, rates, version: version + 1 };
}
export function dayKST(at: number) {
  return new Date(at + 32400000).toISOString().slice(0, 10);
}
export function award(
  type: string,
  at: number,
  mail?: { id: string; amount: number; until: number },
) {
  if (type === "daily") return { key: "day-" + dayKST(at), amount: 100 };
  if (!mail || at >= mail.until) throw Error("진행 중인 이벤트가 없습니다.");
  return { key: "mail-" + mail.id, amount: mail.amount };
}
