const { test, expect } = require("./fixtures");

test.use({ colorScheme: "light" });

test("o tema acompanha o sistema até a escolha manual e não altera o diagrama", async ({ fretboard: b, page }) => {
  const toggle = page.getByRole("button", { name: "Modo escuro" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false", { timeout: 1800 });
  await page.locator("#examples").selectOption({ index: 15 });
  const state = await b.state();
  const svg = await b.exportedSvg();
  const background = b.svg.locator(":scope > rect").first();
  const light = await background.evaluate(el => getComputedStyle(el).fill);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(background).not.toHaveCSS("fill", light);
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await page.locator("#notation").selectOption("intervals");
  await page.locator("#notation").selectOption("auto");
  expect(await b.exportedSvg()).toEqual(svg);
  expect(await b.state()).toEqual(state);
  await page.emulateMedia({ media: "print" });
  await expect(background).toHaveCSS("fill", light);
  await page.emulateMedia({ media: "screen" });
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(background).toHaveCSS("fill", light);
  await page.emulateMedia({colorScheme: "light"});
  await page.emulateMedia({colorScheme: "dark"});
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  expect(await b.markers()).toHaveLength(0);
  await toggle.click();
  await page.emulateMedia({colorScheme:"light"});
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(["fretboard.theme"]);
});

test.describe("tela estreita", () => {
  test.use({ viewport: {width: 320, height: 800}, colorScheme: "dark" });
  test("tema e menu permanecem acessíveis no celular", async ({ page, fretboard: b }) => {
    const toggle = page.getByRole("button", { name: "Modo escuro" });
    await expect(toggle).toHaveAttribute("aria-pressed","true", { timeout: 1800 });
    const box = await toggle.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await b.openExportMenu();
    await expect(b.importJson).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed","false");
  });
});


test("sem armazenamento o tema ainda pode ser trocado", async ({ page, fretboard: b }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Blocked", "SecurityError"); }
  }));
  await page.reload();
  const toggle = page.getByRole("button", { name: "Modo escuro" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false", {timeout:1800});
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(b.status).toContainText("nesta aba");
  expect(b.consoleErrors).toEqual([]);
});
