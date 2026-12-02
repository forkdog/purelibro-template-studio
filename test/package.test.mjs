import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { readPackage, writePackage } from "../docs/src/archive.mjs";
import {
  newTemplate, normalizeTemplate, TEMPLATE_TYPE, TEMPLATE_VERSION
} from "../docs/src/manifest.mjs";
import { identifyPaperPreset, PAPER_PRESETS } from "../docs/src/paper-presets.mjs";
import { styleForTheme, TEMPLATE_THEMES } from "../docs/src/themes.mjs";
import { SOURCE_LANGUAGE, translate } from "../docs/src/localization.mjs";
import { unzipSync, zipSync } from "../docs/vendor/fflate.mjs";

const text = new TextEncoder();
const packageData = template => ({ template, background: null, fonts: new Map(), preview: null, licenses: [] });
const archiveFile = entries => new File([zipSync(entries)], "模板.purelibroexcerpt");

test("starts with a plain draft and leaves Margin Notes out of the theme picker", () => {
  const draft = normalizeTemplate(newTemplate());
  assert.equal(draft.name, "未命名模板");
  assert.equal(draft.canvas.background, "#FFFFFF");
  assert.equal(draft.canvas.frame, false);
  assert.deepEqual(draft.blocks.filter(block => block.enabled).map(block => block.type), ["excerpt", "bookCredit", "note"]);
  assert.ok(!TEMPLATE_THEMES.some(theme => translate(SOURCE_LANGUAGE, "theme." + theme.id) === "页边札记"));
});

test("exports the PureLibro v1 manifest and restores editable settings", async () => {
  const draft = newTemplate();
  draft.name = " 雨夜手记 ";
  draft.canvas.width = 560;
  draft.canvas.paddingX = 50;
  draft.typography.excerpt.lineHeight = 2.2;
  draft.typography.excerpt.alignment = "justify";
  draft.blocks.reverse();
  const bytes = await writePackage(packageData(draft));
  const files = unzipSync(bytes);
  assert.deepEqual(Object.keys(files), ["manifest.json"]);
  const manifest = JSON.parse(new TextDecoder().decode(files["manifest.json"]));
  assert.equal(manifest.type, TEMPLATE_TYPE);
  assert.equal(manifest.version, 1);
  assert.equal(manifest.name, "雨夜手记");
  const { template } = await readPackage(new File([bytes], "雨夜手记.purelibroexcerpt"));
  assert.equal(template.id, draft.id);
  assert.deepEqual(template.canvas, draft.canvas);
  assert.deepEqual(template.typography, draft.typography);
  assert.deepEqual(template.blocks, draft.blocks);
});

test("packages the referenced font, background, preview, and license bytes", async () => {
  const draft = newTemplate();
  draft.typography.excerpt.family = "custom";
  const result = await writePackage({
    template: draft,
    background: new File(["image bytes"], "纸张.png", { type: "image/png" }),
    fonts: new Map([
      ["custom", new File(["font bytes"], "手写体.ttf", { type: "font/ttf" })],
      ["unused", new File(["unused"], "备用.otf", { type: "font/otf" })]
    ]),
    preview: new Blob(["preview bytes"], { type: "image/png" }),
    licenses: [new File(["license bytes"], "OFL.txt")]
  });
  const entries = unzipSync(result);
  const manifest = JSON.parse(new TextDecoder().decode(entries["manifest.json"]));
  assert.deepEqual(manifest.assets.fonts, { custom: "assets/fonts/手写体.ttf" });
  assert.equal(manifest.assets.image, "assets/background/纸张.png");
  assert.equal(manifest.assets.preview, "assets/preview.png");
  const restored = await readPackage(new File([result], "样例.purelibroexcerpt"));
  assert.equal(await restored.background.text(), "image bytes");
  assert.equal(await restored.fonts.get("custom").text(), "font bytes");
  assert.equal(await restored.licenses[0].text(), "license bytes");
});

test("restores bundled paper presets as background images", async () => {
  for (const name of PAPER_PRESETS.keys()) {
    const image = await readFile(new URL("../docs/assets/paper/" + name, import.meta.url));
    const draft = newTemplate();
    draft.canvas.imageMode = "tile";
    const background = new File([image], name, { type: "image/png" });
    const bytes = await writePackage({ ...packageData(draft), background });
    const restored = await readPackage(new File([bytes], "纸纹.purelibroexcerpt"));
    assert.equal(restored.template.canvas.texture, "plain");
    assert.equal(restored.template.canvas.imageMode, "tile");
    assert.equal(await identifyPaperPreset(restored.background), name);
  }
  const custom = new File(["custom"], PAPER_PRESETS.keys().next().value, { type: "image/png" });
  assert.equal(await identifyPaperPreset(custom), null);
});

test("round-trips every theme including its header, canvas, typography and background", async () => {
  const layouts = new Set();
  const blockOrders = new Set();
  for (const theme of TEMPLATE_THEMES) {
    const style = styleForTheme(theme);
    const blockOrder = style.blocks.filter(block => block.enabled).map(block => block.type).join(",");
    const { width, paddingX, paddingY, blockSpacing } = style.canvas;
    layouts.add(JSON.stringify({
      header: style.header, layout: style.layout, width, paddingX, paddingY, blockSpacing, blockOrder, creditLayout: style.creditLayout,
      excerptAlignment: style.typography.excerpt.alignment
    }));
    blockOrders.add(blockOrder);
    const name = translate(SOURCE_LANGUAGE, "theme." + theme.id);
    const draft = { ...newTemplate(), ...style, name };
    let background = null;
    const filename = theme.image ?? theme.paper;
    if (filename) {
      const path = theme.image ? "themes/" : "paper/";
      const bytes = await readFile(new URL("../docs/assets/" + path + filename, import.meta.url));
      background = new File([bytes], filename, { type: theme.image ? "image/jpeg" : "image/png" });
    }
    const bytes = await writePackage({ ...packageData(draft), background });
    const restored = await readPackage(new File([bytes], name + ".purelibroexcerpt"));
    assert.equal(restored.template.version, TEMPLATE_VERSION);
    assert.deepEqual(restored.template, draft);
    assert.equal(restored.background?.name, filename);
    if (theme.paper) {
      assert.equal(await identifyPaperPreset(restored.background), theme.paper);
      assert.equal(restored.template.canvas.imageMode, "tile");
    }
  }
  assert.equal(layouts.size, TEMPLATE_THEMES.length);
  assert.ok(blockOrders.size >= 5);
});

test("accepts one card structure", () => {
  const draft = newTemplate();
  assert.equal(normalizeTemplate({ ...draft, header: "photo" }).header, "photo");
  assert.equal(normalizeTemplate({ ...draft, layout: "postcard" }).layout, "postcard");
  assert.throws(() => normalizeTemplate({ ...draft, header: "photo", layout: "postcard" }), /一种卡片结构/);
  assert.throws(() => normalizeTemplate({ ...draft, header: "unrecognized" }), /页眉/);
});

test("rejects packages outside the current format version", async () => {
  const unsupported = [
    { version: 2, header: "photo" },
    { version: 3, layout: "manuscript", emphasis: "first" },
    { version: 4 }
  ];
  for (const structure of unsupported) {
    const manifest = { ...newTemplate(), ...structure };
    const file = archiveFile({ "manifest.json": text.encode(JSON.stringify(manifest)) });
    await assert.rejects(readPackage(file), /版本/);
  }
});

test("preserves the chosen sentence and validates the remaining body column", async () => {
  const draft = { ...newTemplate(), layout: "manuscript" };
  assert.equal(normalizeTemplate(draft).emphasis, "last");
  const bytes = await writePackage(packageData({ ...draft, emphasis: "first" }));
  const { template } = await readPackage(new File([bytes], "手稿.purelibroexcerpt"));
  assert.equal(template.layout, "manuscript");
  assert.equal(template.emphasis, "first");
  assert.throws(() => normalizeTemplate({ ...draft, layout: "chapterTab", emphasis: "first" }), /划线句子/);
  assert.throws(() => normalizeTemplate({ ...draft, layout: "postcard", canvas: { width: 280, paddingX: 5 } }), /正文宽度/);
});

test("opens a minimal manifest with native defaults", async () => {
  const file = archiveFile({
    "manifest.json": text.encode(JSON.stringify({
      type: TEMPLATE_TYPE, version: TEMPLATE_VERSION, id: "outside.editor", name: "素页",
      canvas: {}, blocks: [{ type: "excerpt" }]
    }))
  });
  const { template } = await readPackage(file);
  assert.equal(template.canvas.width, 420);
  assert.equal(template.typography.excerpt.size, 19);
  assert.equal(template.blocks.find(block => block.type === "note").enabled, true);
  assert.equal(template.blocks.find(block => block.type === "date").enabled, false);
});

test("rejects incomplete archives and impossible layout values", async () => {
  const draft = newTemplate();
  const missingAsset = archiveFile({
    "manifest.json": text.encode(JSON.stringify({ ...draft, assets: { image: "assets/not-present.png" } }))
  });
  await assert.rejects(readPackage(missingAsset), /缺少素材/);
  assert.throws(() => normalizeTemplate({ ...draft, assets: { image: "assets/../paper.png" } }), /路径无效/);
  assert.throws(() => normalizeTemplate({ ...draft, canvas: { width: 280, paddingX: 100 } }), /正文宽度/);
});
