const { test, expect } = require("./fixtures");

test.beforeEach(async ({ page }) => { page.setDefaultTimeout(3000); });

test("exibição alterna rótulos, notas e intervalos sem alterar o documento", async ({ fretboard: b }) => {
  await b.activate(1, 11);
  await b.setLabel("X");
  const original = await b.serializedDiagram();
  const mode = b.page.locator("#notation");
  const label = b.svg.locator('[data-diagram-layer="markers"] text');
  await mode.selectOption("intervals");
  await expect(label).toHaveText("3m");
  await b.page.locator(".guide input").check();
  await expect(b.cell(1, 8).locator("span")).toHaveText("1");
  await mode.selectOption("notes");
  await expect(label).toHaveText("D#");
  await mode.selectOption("auto");
  await expect(label).toHaveText("X");
  expect(await b.serializedDiagram()).toBe(original);
});

test("biblioteca por categoria e transposição da tríade nas doze tonalidades", async ({ fretboard: b }) => {
  const library = b.page.locator("#examples");
  await expect(library.locator("optgroup")).toHaveCount(5, { timeout: 1800 });
  await library.selectOption({ index: 6 });
  const keys = b.page.locator("#tonic");
  for (let root = 0; root < 12; root++) {
    await keys.selectOption(String(root));
    const markers = await b.markers();
    expect(markers.map(m => ([4,11,7][m.stringIndex]+m.fret+12-root)%12)).toEqual([0,4,7]);
  }
  await b.undo.click();
  await expect(keys).toHaveValue("10");
  await b.redo.click();
  await expect(keys).toHaveValue("11");
  const saved = await b.serializedDiagram();
  await library.selectOption({ index: 13 });
  await expect(keys).toHaveValue("9");
  expect(await b.importDiagramDocument(saved)).toBe(true);
  await expect(keys).toHaveValue("11");
});

test("tela cheia mantém a edição e Escape devolve o foco", async ({ fretboard: b }) => {
  const toggle = b.page.locator("#fullscreen");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed","true");
  await b.activate(1, 3);
  await b.page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-pressed","false");
  await expect(toggle).toBeFocused();
  expect(await b.markers()).toHaveLength(1);
});

for (const width of [390, 1360]) {
  test.describe("CAGED em " + width, () => {
    test.use({ viewport: {width, height: 900} });
    test("une cinco formas sem duplicar notas e transpõe até a casa 24", async ({ fretboard: b }) => {
      await b.page.locator("#examples").selectOption({label:"CAGED · Cinco formas conectadas"});
      const markers = await b.markers();
      expect(markers).toHaveLength(36);
      expect(new Set(markers.map(m => [m.stringIndex,m.fret].join())).size).toBe(36);
      const visible = b.svg.locator('[data-diagram-layer="markers"] circle');
      await expect(visible).toHaveCount(36);
      await expect(b.svg.locator("[data-shape]")).toHaveCount(5);
      await b.page.locator("#tonic").selectOption("11");
      expect(Math.max(...(await b.markers()).map(m => m.fret))).toBe(24);
      await expect(visible).toHaveCount(36);
      expect(await b.page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await b.page.locator("#examples").selectOption({index:1});
      expect((await b.state()).editor.visibleFrets).toBe(width===390?6:12);
    });
  });
}

test.describe("navegação no celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a barra em tela cheia mantém tom e exibição acima das ferramentas", async ({ fretboard: b }) => {
    await b.page.locator("#examples").selectOption({index:15});
    await b.page.locator("#fullscreen").click();
    const key = await b.page.locator("#tonic").boundingBox();
    const tools = await b.page.locator(".mobile-quick").boundingBox();
    expect(tools.y).toBeGreaterThanOrEqual(key.y + key.height);
    await b.page.locator("#tonic").selectOption("5");
    await b.page.locator("#fullscreen").click();
    await expect(b.page.locator("#fullscreen")).toHaveAttribute("aria-pressed", "false");
  });

  test("atalhos CAGED centralizam a forma sem alterar a exportação", async ({ fretboard: b }) => {
    const bar = b.page.getByRole("group", { name: "Formas CAGED" });
    await b.page.locator("#examples").selectOption({ index: 15 });
    const before = await b.exportedSvg();
    await bar.getByRole("button", { name: "Forma D" }).click();
    await expect(b.cell(2, 13)).toBeInViewport();
    await expect(b.svg.locator("[data-shape=D]")).toBeInViewport();
    await bar.getByRole("button", { name: "Forma C" }).click();
    await expect(b.cell(1, 0)).toBeInViewport();
    expect(await b.exportedSvg()).toBe(before);
    await b.page.locator("#examples").selectOption({ index: 3 });
    await expect(bar).toBeHidden();
  });

  test("desfazer a troca de tonalidade traz a forma de volta à janela", async ({ fretboard: b }) => {
    await b.page.locator("#examples").selectOption({ index: 1 });
    await b.page.locator("#tonic").selectOption("11");
    await expect(b.svg.locator('[data-diagram-layer="markers"] circle')).toHaveCount(12);
    await b.undo.click();
    await expect(b.svg.locator('[data-diagram-layer="markers"] circle')).toHaveCount(12, {timeout:1500});
    await b.redo.click();
    await expect(b.svg.locator('[data-diagram-layer="markers"] circle')).toHaveCount(12);
  });
});

test("campos inválidos de estudo não substituem o diagrama aberto", async ({fretboard: b}) => {
  await b.page.locator("#examples").selectOption({index: 15});
  const before = await b.serializedDiagram();
  for (const fields of [{root: -1}, {root: 12}, {root: "0"}, {connected: "true"}, {root: undefined}]) {
    const bad = JSON.stringify({...JSON.parse(before), ...fields});
    expect(await b.importDiagramDocument(bad)).toBe(false);
    expect(await b.serializedDiagram()).toBe(before);
  }
});

test("uma forma de ponta a ponta não permite trocar o tom", async ({fretboard: b}) => {
  await b.activate(1,0);
  await b.startFret.fill("13");
  await b.activate(1,24);
  const before = await b.serializedDiagram();
  const key = b.page.locator("#tonic");
  await key.selectOption("1");
  await expect(key).toHaveValue("0");
  await expect(b.status).toContainText("não cabe");
  expect(await b.serializedDiagram()).toBe(before);
});

test("desfazer a visão conectada restaura a visibilidade da tríade", async ({fretboard: b}) => {
  const examples = b.page.locator("#examples");
  await examples.selectOption({index:8});
  await examples.selectOption({index:15});
  await b.undo.click();
  await expect(b.svg.locator('[data-diagram-layer="markers"] circle')).toHaveCount(3, {timeout:1500});
});
