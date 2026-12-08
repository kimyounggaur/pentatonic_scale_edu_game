import { expect, test, type Page, type Locator } from "@playwright/test";
import {
  MISSION_IDS, SAVE_KEY, correctAnswer, makeSheet, makeReviewSheet, makeRetryQuestions, answerSpace, confirmLabel,
  label, missionName, optionLabel, text, type Question,
} from "../src/engine";

const widths = [
  [320, 568], [360, 640], [390, 844], [412, 915],
] as const;
const seed = 31;

function button(page: Page, name: string): Locator {
  return page.getByRole("button", { name, exact: true });
}
function captureErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") errors.push(msg.text());
  });
  return errors;
}
async function noOverflow(page: Page) {
  await page.evaluate(async () => { await document.fonts.ready; });
  expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth))
    .toBeLessThanOrEqual(1);
}
async function goHome(page: Page, suffix = "") {
  await page.goto("/" + suffix);
  await expect(page.getByRole("button", { name: /^(시작하기|이어 하기)$/ })).toBeVisible();
}
async function openMap(page: Page) {
  await page.getByRole("button", { name: /^(시작하기|이어 하기)$/ }).click();
  await expect(page.getByText(missionName("1-1"), { exact: false }).first()).toBeVisible();
}
async function skipIntro(page: Page) {
  const skip = button(page, label("L-07"));
  const exit = button(page, label("L-18"));
  await expect(skip.or(exit)).toBeVisible();
  if (await skip.isVisible()) await skip.click();
  await expect(exit).toBeVisible();
}
async function openMission(page: Page, id: string) {
  await page.getByRole("button", { name: new RegExp(missionName(id)) }).first().click();
  await skipIntro(page);
}
async function hitCell(page: Page, slot: number) {
  // aria-label derives from engine barSpeech; labels are accessible and unique by position.
  const cell = page.locator(`button[data-cell="${slot}"]`);
  await expect(cell).toHaveAccessibleName(new RegExp("^자리 " + slot + "(?:,|$)"));
  await expect(cell).toBeVisible();
  await cell.click();
}
async function answerQuestion(page: Page, q: Question) {
  await expect(page.locator("[data-q]")).toHaveAttribute("data-q", q.type);
  const ans = correctAnswer(q);
  if (q.type === "Q-09") {
    // Echo uses a visible-light/audio demonstration; no answer is accepted until it finishes.
    await page.waitForTimeout(q.answer.length * 650 + 750);
    for (const cell of q.answer) await hitCell(page, cell);
  } else if (q.type === "Q-04a" || q.type === "Q-04b" || q.type === "Q-06" || q.type === "Q-11" || q.type === "Q-07" || q.type === "Q-08" || q.type === "Q-14") {
    const choices = Array.isArray(ans) ? ans : [ans];
    for (const a of choices) {
      const idx = typeof a === "number" ? a : q.options.indexOf(a as never);
      const option = optionLabel(q, idx);
      const target = page.locator(`[data-option="${idx}"]`);
      if (await target.count()) await target.click();
      else await button(page, option).click();
    }
  } else {
    const cells = Array.isArray(ans) ? ans : [ans];
    for (const cell of cells) await hitCell(page, cell as number);
  }
  const key = confirmLabel(q);
  if (key) {
    const confirm = button(page, label(key));
    await expect(confirm).toBeVisible();
    // The confirm control must remain wholly visible without vertical scrolling.
    const rect = await confirm.boundingBox();
    const height = page.viewportSize()!.height;
    expect(rect && rect.y >= -1 && rect.y + rect.height <= height + 1).toBeTruthy();
    await confirm.click();
  }
  const next = button(page, label("L-08"));
  // Reduced-motion layouts may still play feedback; skip only an active feedback animation.
  const skip = button(page, label("L-07"));
  await expect(next.or(skip)).toBeVisible();
  if (await skip.isVisible()) await skip.click();
  await expect(next).toBeVisible();
  await next.click();
}
async function finishMission(page: Page, id: string) {
  for (const q of makeSheet(id, 0, seed).questions) {
    await answerQuestion(page, q);
  }
  await expect(button(page, label("L-15"))).toBeVisible();
}
async function checkStoredStars(page: Page, id: string) {
  const count = await page.evaluate(({ key, mission }) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).stars?.[mission] : 0;
  }, { key: SAVE_KEY, mission: id });
  expect(count).toBe(3);
}

for (const [width, height] of widths) {
  test(`${width}×${height}: 홈·지도·판·결과·놀이터·설정 및 1-1 완주`, async ({ page }) => {
    const errors = captureErrors(page);
    await page.setViewportSize({ width, height });
    await goHome(page, "?seed=31&sound=off");
    await noOverflow(page);
    await button(page, label("L-03")).click();
    await expect(page.getByRole("tab", { name: label("L-25"), exact: true })).toBeVisible();
    await noOverflow(page);
    await page.getByRole("tab", { name: label("L-26"), exact: true }).click();
    await expect(button(page, label("L-11"))).toBeVisible();
    await noOverflow(page);
    await goHome(page, "?seed=31&sound=off");
    await button(page, label("L-05")).click();
    await expect(page.getByText(label("L-28"), { exact: true })).toBeVisible();
    await noOverflow(page);
    await goHome(page, "?seed=31&sound=off");
    await openMap(page);
    await noOverflow(page);
    await openMission(page, "1-1");
    await noOverflow(page);
    await finishMission(page, "1-1");
    await noOverflow(page);
    await checkStoredStars(page, "1-1");
    await button(page, label("L-17")).click();
    await expect(page.getByText("★ 3 / 45")).toBeVisible();
    await goHome(page, "?seed=31&sound=off");
    await expect(button(page, label("L-02"))).toBeVisible();
    if (width === 390) {
      await button(page, label("L-05")).click();
      const sound = page.getByRole("switch", { name: /^소리/ });
      await expect(sound).toHaveAttribute("aria-checked", "true");
      await sound.click();
      await expect(sound).toHaveAttribute("aria-checked", "false");
      await button(page, label("L-33")).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await button(page, label("L-44")).click();
      await expect(sound).toHaveAttribute("aria-checked", "false");
      await goHome(page);
      await expect(button(page, label("L-01"))).toBeVisible();
      await openMap(page);
      await expect(page.getByText("★ 0 / 45")).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}

test("수업 링크: 판 바로 열기, 모든 단원 열기, 씨앗 고정 및 음소거 설정 유지", async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto("/?open=5&stage=2-3&seed=31&sound=off");
  await skipIntro(page);
  await expect(page.getByText(missionName("2-3"), { exact: true })).toBeVisible();
  const question = makeSheet("2-3", 0, seed).questions[0];
  expect(question.type).toBe("Q-02");
  await expect(button(page, label("L-11"))).toBeVisible();
  await button(page, label("L-18")).click();
  await expect(page.getByText(missionName("5-3"), { exact: false }).first()).toBeVisible();
  const storedSound = await page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).settings?.sound : true;
  }, SAVE_KEY);
  expect(storedSound).toBe(true);
  expect(errors).toEqual([]);
});

for (const id of MISSION_IDS.filter((id) => id !== "1-1")) {
  test(`음소거 수업 링크에서 ${id} 처음부터 끝까지 완주`, async ({ page }) => {
    const errors = captureErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?open=5&stage=${id}&seed=${seed}&sound=off`);
    await skipIntro(page);
    await finishMission(page, id);
    await checkStoredStars(page, id);
    expect(errors).toEqual([]);
  });
}

for (const unit of [1, 2, 3, 4, 5]) {
  test(`복습 R${unit}: 여덟 문제 완주·죽순 저장`, async ({ page }) => {
    const errors = captureErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await goHome(page, "?open=5&seed=31&sound=off");
    await openMap(page);
    await button(page, label("L-35")).nth(unit - 1).click();
    await expect(button(page, label("L-18"))).toBeVisible();
    const sheet = makeReviewSheet(unit, 0, {}, seed);
    for (const q of sheet.questions) await answerQuestion(page, q);
    await expect(button(page, label("L-15"))).toBeVisible();
    await expect(page.getByText(text("T-93"), { exact: true })).toBeVisible();
    const shoot = await page.evaluate(({ key, unit }) => {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data).shoots[String(unit)] : false;
    }, { key: SAVE_KEY, unit });
    expect(shoot).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("두 번 오답: 피드백·정답 공개·재도전과 별 두 개 저장", async ({ page }) => {
  const errors = captureErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?stage=1-1&seed=31&sound=off");
  await skipIntro(page);
  const sheet = makeSheet("1-1", 0, seed);
  const q = sheet.questions[0];
  const correct = correctAnswer(q);
  const wrong = answerSpace(q)?.find((a) => JSON.stringify(a) !== JSON.stringify(correct));
  expect(Array.isArray(wrong)).toBeTruthy();
  const confirm = button(page, label("L-10"));
  const fxSkip = button(page, label("L-07"));
  for (const slot of wrong as number[]) {
    const key = page.locator(`button[data-cell="${slot}"]`);
    await key.focus();
    await key.press("Space");
  }
  await confirm.press("Enter");
  await expect(fxSkip.or(confirm)).toBeVisible();
  if (await fxSkip.isVisible()) await fxSkip.click();
  await expect(confirm).toBeVisible();
  for (const cell of wrong as number[]) await hitCell(page, cell);
  await confirm.click();
  const next = button(page, label("L-08"));
  await expect(next.or(fxSkip)).toBeVisible();
  if (await fxSkip.isVisible()) await fxSkip.click();
  await next.click();
  for (const remaining of sheet.questions.slice(1)) await answerQuestion(page, remaining);
  await expect(page.getByText(/다시 풀기 1/)).toBeVisible();
  for (const retry of makeRetryQuestions(sheet, [0])) await answerQuestion(page, retry);
  await expect(button(page, label("L-15"))).toBeVisible();
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}").stars?.["1-1"], SAVE_KEY);
  expect(stored).toBe(2);
  expect(errors).toEqual([]);
});
