import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4180, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4180");
  await page.getByRole("button", { name: /로컬 시작/ }).click();
  const marks = page.locator(".clubs img.team-emblem");
  await marks.first().waitFor();
  assert.equal(await marks.count(), 10);
  await marks.evaluateAll((nodes) =>
    Promise.all(nodes.map((node) => node.decode())),
  );
  assert.equal(
    await marks.evaluateAll((nodes) => new Set(nodes.map((n) => n.src)).size),
    10,
  );
  const codes = ["HT", "LG", "SS", "HH", "LT", "OB", "SK", "KT", "NC", "WO"];
  assert.deepEqual(
    await marks.evaluateAll((nodes) =>
      nodes.map((n) => new URL(n.src).pathname),
    ),
    codes.map((c) => `/emblems/${c}.png`),
  );
  for (const [width, columns] of [
    [390, 2],
    [1280, 5],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    const grid = await page.locator(".clubs").evaluate((el) => ({
      columns: getComputedStyle(el).gridTemplateColumns.split(" ").length,
      fits: el.scrollWidth <= el.clientWidth,
    }));
    assert.deepEqual(grid, { columns, fits: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".clubs button").nth(2).click();
  assert.match(await page.locator(".clubBrief").innerText(), /삼성 라이온즈/);
  const kia = page.locator(".clubs button").first();
  await kia
    .locator("img")
    .evaluate((img) => img.dispatchEvent(new Event("error")));
  await kia.locator(".crest").waitFor();
  assert.equal(await kia.locator(".crest").textContent(), "KIA");
  assert.equal(await marks.count(), 9);
  await page.reload();
  // Previous version: 4/5 XP, no skills or focus fields.
  await page.evaluate(() =>
    localStorage.setItem(
      "rs.club.v1",
      JSON.stringify({
        team: 0,
        name: "감독",
        rev: 0,
        day: 1,
        actions: 3,
        wins: 0,
        draws: 0,
        last: "",
        funds: 1500,
        players: Array.from({ length: 17 }, (_, i) => ({
          name: `선수${i}`,
          pos: i < 9 ? "타자" : "투수",
          ovr: 55,
          xp: i ? 0 : 4,
        })),
      }),
    ),
  );
  const enter = () => page.getByRole("button", { name: /로컬 시작/ }).click();
  await enter();
  await page.locator(".clubPulse a").first().waitFor();
  assert.equal(await page.locator(".clubPulse a").count(), 4);
  const navigate = async (id) => {
    await page.locator(`.dock a[href="#${id}"]`).click();
    await page.locator(`.dock a[aria-current][href="#${id}"]`).waitFor();
    assert.equal(await page.locator(".gameView:visible").count(), 1);
  };
  await navigate("strategy");
  await navigate("club");
  await navigate("match");
  for (const width of [1280, 360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await page.locator(".pitchers54 strong").count(), 2);
    assert.ok(
      await page
        .locator(".fixture54,.dock")
        .evaluateAll(
          (nodes) =>
            nodes.length === 2 &&
            nodes.every((n) => n.scrollWidth <= n.clientWidth + 1),
        ),
    );
  }
  assert.match(await page.locator(".gameNo").innerText(), /001/);
  await navigate("training");
  const pics = page.locator("article svg.playerArt");
  assert.equal(await pics.count(), 17);
  assert.equal(
    await pics.evaluateAll((ns) => new Set(ns.map((n) => n.dataset.pose)).size),
    7,
  );
  await page.goBack();
  await page.locator(".gameNo").waitFor();
  await navigate("training");

  await page
    .locator("article")
    .first()
    .getByRole("button", { name: /파워/ })
    .click();
  await page.waitForFunction(
    () => JSON.parse(localStorage.getItem("rs.club.v1")).rev === 1,
  );
  await page.reload();
  await enter();
  await page
    .locator("article")
    .first()
    .getByText("56", { exact: true })
    .first()
    .waitFor();
  const save = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("rs.club.v1")),
  );
  await navigate("match");
  assert.equal(save.funds, 1450);
  assert.equal(save.players[0].skills[1], 62);
  await page
    .getByRole("button", { name: "정규시즌 1경기 →", exact: true })
    .click();
  await page.getByRole("table", { name: "이닝별 전광판" }).waitFor();
  await navigate("league");
  const field = page.locator(".grass55 button");
  assert.equal(await field.count(), 9);
  for (const [i, pos] of [
    "포수",
    "1루수",
    "2루수",
    "3루수",
    "유격수",
    "좌익수",
    "중견수",
    "우익수",
    "선발",
  ].entries())
    assert.ok((await field.nth(i).innerText()).includes(pos));
  await field.first().click();
  await page.locator(".scout55").getByText(/포수/).waitFor();
  await page.locator(".def55>button").click();
  await page
    .locator(".scout55")
    .getByText(/지명타자/)
    .waitFor();
  assert.equal(
    await page.locator(".scrollLeague tbody .rankClub img").count(),
    10,
  );
  await navigate("match");
  assert.match(await page.locator(".gameNo").innerText(), /002/);
  const badges = page.locator("#match .duel img.team-emblem");
  assert.equal(await badges.count(), 2);
  await badges.evaluateAll((nodes) =>
    Promise.all(nodes.map((n) => n.decode())),
  );
  assert.ok(
    await badges.evaluateAll((nodes) =>
      nodes.every((n) => n.getBoundingClientRect().width > 0),
    ),
  );
  await page.getByRole("button", { name: "득점 다시보기" }).click();
  await page.getByRole("button", { name: "최종 결과" }).click();
  assert.equal(await page.locator("#match tbody tr").count(), 2);
  assert.equal(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("rs.club.v1")).league.round,
    ),
    1,
  );
  await navigate("front");
  await page.getByRole("button", { name: "강화 공방", exact: true }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "강화 도전", exact: true }).click();
  await page.locator('.spark52[data-outcome="success"]').waitFor();
  await page.getByRole("button", { name: "시즌 카드", exact: true }).click();
  await page.getByRole("button", { name: /1장 뽑기/ }).click();
  await page.locator(".pulls .crest52").waitFor();
  assert.equal(await page.locator(".pulls [data-rank]").count(), 1);
  await page.locator(".pulls .cardFace img").first().waitFor();
  await page.locator(".albumCard .cardFace img").first().waitFor();
  const faces = page.locator(".pulls .playerArt,.albumCard .playerArt");
  assert.equal(await faces.count(), 2);
  assert.ok(
    await faces.evaluateAll((ns) =>
      ns.every(
        (n) =>
          n.getBoundingClientRect().height > 20 &&
          n.dataset.pose === ns[0].dataset.pose,
      ),
    ),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator(".pulls [data-rank]")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.httpServer.close();
}
