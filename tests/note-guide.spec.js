const { test, expect } = require("./fixtures");

test("guia acompanha a afinação e deixa os marcadores livres", async ({ fretboard: board }) => {
  const toggle = board.page.getByRole("checkbox", { name: "Mostrar notas" });
  const guide = board.cell(6, 1).locator("span");
  await expect(toggle).not.toBeChecked();
  await expect(guide).toBeHidden();
  const diagram = await board.exportedSvg();
  await toggle.check();
  await expect(guide).toBeVisible();
  await expect(guide).toHaveText("F");
  expect(await board.exportedSvg()).toBe(diagram);
  await board.chooseTuning("drop-d");
  await expect(guide).toBeVisible();
  await expect(guide).toHaveText("D#");
  await board.activate(6, 1);
  await expect(guide).toHaveCount(0);
  const next = board.cell(6, 2).locator("span");
  await expect(next).toBeVisible();
  await toggle.uncheck();
  await expect(next).toBeHidden();
});
