const { test, expect } = require("./fixtures");

test.use({ viewport: { width: 320, height: 800 } });

test("exemplos editáveis cabem na janela e respeitam as notas de cada estudo", async ({ fretboard: b }) => {
  const examples = b.page.getByRole("combobox", { name: "Exemplos" });
  await expect(examples).toBeVisible({ timeout: 1800 });
  await b.chooseTuning("drop-d");
  await b.activate(6, 3);
  const previous = (await b.state()).content;
  const openStrings = [4, 11, 7, 2, 9, 4];
  const studies = [
    ...Array.from("CAGED", (shape, i) => [`Forma ${shape}`, [0, 2, 4, 7, 9], 12, [0, 2, 5, 7, 9][i]]),
    ...[0, 4, 7].map(bass => ["Dó maior", [0, 4, 7], 3, null, bass]),
    ...[0, 3, 7].map(bass => ["Dó menor", [0, 3, 7], 3, null, bass]),
    ["Escala de Dó maior", [0, 2, 4, 5, 7, 9, 11], 17],
    ["Blues de Lá menor", [0, 2, 3, 4, 7, 9], 15]
  ];
  for (const [i, [title, notes, count, start, bass]] of studies.entries()) {
    await examples.selectOption({ index: i + 1 });
    const { content, editor } = await b.state();
    expect(content.diagramTitle).toContain(title);
    expect(content.tuningPresetId).toBe("standard");
    expect(content.markers).toHaveLength(count);
    if (start != null) expect(editor.startFret).toBe(start);
    const pitch = m => (openStrings[m.stringIndex] + m.fret) % 12;
    expect([...new Set(content.markers.map(pitch))].sort((a, b) => a - b)).toEqual(notes);
    if (bass != null) expect(pitch(content.markers.find(m => m.stringIndex === 2))).toBe(bass);
    for (const m of content.markers) {
      expect(m.fret).toBeGreaterThanOrEqual(editor.startFret);
      expect(m.fret).toBeLessThan(editor.startFret + 6);
      expect(m.type).toBe(pitch(m) === (i === 12 ? 9 : 0) ? "filled" : "outline");
    }
    const json = await b.serializedDiagram();
    expect(await b.importDiagramDocument(json)).toBe(true);
    expect(await b.serializedDiagram()).toBe(json);
    if (!i) {
      await b.undo.click();
      expect((await b.state()).content).toEqual(previous);
      await b.redo.click();
    }
  }
  expect(await b.page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
