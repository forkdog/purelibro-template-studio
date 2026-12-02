import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { LANGUAGES, resolveLanguage, translate } from "../docs/src/localization.mjs";
import { BLOCKS, BUILTIN_FONTS, newTemplate, normalizeTemplate } from "../docs/src/manifest.mjs";
import { PAPER_PRESETS } from "../docs/src/paper-presets.mjs";
import { previewSample } from "../docs/src/preview-samples.mjs";
import { TEMPLATE_THEMES } from "../docs/src/themes.mjs";

test("matches device languages by preference, Chinese script and region", () => {
  for (const [preferences, expected] of [
    [["zh"], "zh-Hans"], [["zh-CN"], "zh-Hans"], [["zh-Hans-TW"], "zh-Hans"],
    [["zh-TW"], "zh-Hant"], [["zh-HK"], "zh-Hant"], [["zh-MO"], "zh-Hant"], [["zh-Hant-CN"], "zh-Hant"],
    [["en-GB", "ja-JP"], "en"], [["ja-JP"], "ja"], [["fr-FR", "zh-HK"], "zh-Hant"],
    [["de-DE"], "en"], [[], "en"]
  ]) {
    assert.equal(resolveLanguage(preferences), expected, preferences.join(", "));
  }
  assert.equal(resolveLanguage(["ja-JP"], "zh-Hans"), "zh-Hans");
  assert.equal(resolveLanguage(["ja-JP"], "auto"), "ja");
  assert.equal(resolveLanguage(["ja-JP"], "unsupported"), "ja");
});

test("provides editor labels, theme captions and sample content in all four languages", async () => {
  const html = await readFile(new URL("../docs/index.html", import.meta.url), "utf8");
  const keys = new Set([
    ...Array.from(html.matchAll(/\bdata-i18n(?:-[\w-]+)?="([^"]+)"/g), match => match[1]),
    ...Object.values(BLOCKS).map(block => block.labelKey),
    ...Object.values(BUILTIN_FONTS),
    ...Array.from(PAPER_PRESETS.values(), preset => preset.labelKey),
    ...TEMPLATE_THEMES.flatMap(({ id }) => ["theme." + id, "themeCaption." + id])
  ]);
  const initialText = [];
  for (const language of LANGUAGES) {
    for (const key of keys) {
      assert.ok(translate(language, key).trim(), language + " " + key);
    }
    const short = previewSample(language, "short");
    initialText.push(short.excerpt[0]);
    assert.equal(short.calendar.length, 3);
    assert.ok(previewSample(language, "long").excerpt.length > short.excerpt.length);
  }
  assert.equal(new Set(initialText).size, LANGUAGES.length);
});

test("localizes archive validation errors with their field context", () => {
  const template = newTemplate();
  template.canvas.width = 1;
  assert.throws(() => normalizeTemplate(template), error => {
    assert.equal(error.key, "error.range");
    assert.equal(error.fieldKey, "field.canvasGeometry");
    assert.equal(error.messageFor("en"), "Canvas size or spacing is outside the supported range.");
    assert.equal(error.messageFor("zh-Hant"), "畫布尺寸或間距超出範本格式支援的範圍。");
    return true;
  });
});
