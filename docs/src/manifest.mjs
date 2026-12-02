import { SOURCE_LANGUAGE, StudioError, translate } from "./localization.mjs?v=1419425949dd";

export const TEMPLATE_TYPE = "purelibro.excerpt-template";
export const TEMPLATE_VERSION = 1;
export const HEADERS = Object.freeze({ vertical: "bookCredit", photo: "bookCredit", calendar: "date" });
export const LAYOUTS = Object.freeze(["manuscript", "chapterTab", "postcard", "bookplate"]);
export const MiB = 1024 * 1024;
export const LIMITS = Object.freeze({
  manifest: 64 * 1024,
  archive: 96 * MiB,
  image: 16 * MiB,
  font: 48 * MiB,
  entries: 64,
  fonts: 8,
  imageDimension: 12000,
  imagePixels: 40_000_000
});

export const BLOCKS = Object.freeze({
  date: { labelKey: "date", symbol: "◷" },
  quotation: { labelKey: "quotation", symbol: "“" },
  excerpt: { labelKey: "excerpt", symbol: "¶" },
  divider: { labelKey: "divider", symbol: "—" },
  bookCredit: { labelKey: "bookCredit", symbol: "▤" },
  note: { labelKey: "note", symbol: "✎" }
});
export const TEXT_BLOCKS = ["excerpt", "date", "bookCredit", "note"];
export const BUILTIN_FONTS = Object.freeze({
  song: "font.song",
  sans: "font.sans",
  kai: "font.kai",
  brush: "font.brush"
});
export const IMAGE_TYPES = Object.freeze({
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp"
});
export const FONT_TYPES = Object.freeze({ ttf: "font/ttf", otf: "font/otf" });
export const NUMERIC_CANVAS = Object.freeze({
  width: [280, 720, 1],
  paddingX: [0, 100, 1],
  paddingY: [0, 120, 1],
  blockSpacing: [0, 80, 1],
  imageOpacity: [0, 100, 1]
});
export const NUMERIC_TEXT = Object.freeze({
  size: [9, 60, .1],
  lineHeight: [1, 3, .05],
  letterSpacing: [-2, 8, .1],
  paragraphSpacing: [0, 80, .5],
  indent: [0, 4, .25]
});

const encoder = new TextEncoder();
const graphemeCounter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh") : null;
const nativeCanvas = {
  width: 420, paddingX: 30, paddingY: 34, blockSpacing: 16, background: "#F3E8D2",
  accent: "#896348", texture: "plain", frame: false, imageMode: "cover", imageOpacity: 55
};

export function defaultTextStyle(kind) {
  return {
    family: kind === "date" || kind === "bookCredit" ? "sans" : "song",
    size: kind === "excerpt" ? 19 : kind === "date" ? 12 : 14,
    weight: "400",
    color: kind === "excerpt" ? "#302720" : "#674F3D",
    lineHeight: 1.65,
    letterSpacing: 0,
    alignment: kind === "bookCredit" ? "right" : "left",
    italic: false,
    paragraphSpacing: kind === "excerpt" ? 10 : 0,
    indent: 0
  };
}

export function newTemplate(name = translate(SOURCE_LANGUAGE, "untitledTemplate")) {
  const typography = Object.fromEntries(TEXT_BLOCKS.map(kind => [kind, defaultTextStyle(kind)]));
  Object.assign(typography.excerpt, { size: 22, lineHeight: 1.75, paragraphSpacing: 14, indent: 1 });
  Object.assign(typography.date, { color: "#78604C", letterSpacing: 1 });
  Object.assign(typography.bookCredit, { family: "song", color: "#69503D" });
  const enabledBlocks = ["excerpt", "bookCredit", "note"];
  return {
    type: TEMPLATE_TYPE,
    version: TEMPLATE_VERSION,
    id: "studio." + crypto.randomUUID(),
    name,
    author: "",
    canvas: { ...nativeCanvas, background: "#FFFFFF", accent: "#333333" },
    blocks: Object.keys(BLOCKS).map(type => ({ type, enabled: enabledBlocks.includes(type) })),
    creditLayout: "stacked",
    typography
  };
}

function object(value, fieldKey) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new StudioError("error.invalidObject", fieldKey);
  }
  return value;
}

function ranged(value, fieldKey, [min, max]) {
  if (!Number.isFinite(value) || value < min || value > max) throw new StudioError("error.range", fieldKey);
  return value;
}

function choice(value, choices, fieldKey) {
  if (!choices.includes(value)) throw new StudioError("error.choice", fieldKey);
  return value;
}

function flag(value, fieldKey) {
  if (typeof value !== "boolean") throw new StudioError("error.flag", fieldKey);
  return value;
}

function color(value) {
  if (typeof value !== "string" || !/^#[\da-fA-F]{6}$/.test(value)) throw new StudioError("error.color");
  return value.toUpperCase();
}

function textLength(value) {
  return Array.from(graphemeCounter ? graphemeCounter.segment(value) : value).length;
}

export function templateName(value) {
  if (typeof value !== "string" || !value.trim() || textLength(value) > 80) {
    throw new StudioError("error.templateName");
  }
  return value.trim();
}

function templateAuthor(value) {
  if (typeof value !== "string" || textLength(value) > 80) throw new StudioError("error.authorName");
  return value.trim();
}

function boundedID(value, limit, fieldKey) {
  if (typeof value !== "string" || !value || encoder.encode(value).length > limit) {
    throw new StudioError("error.identifier", fieldKey);
  }
  return value;
}

export function fileExtension(path) {
  return /\.([^.\/]+)$/.exec(path)?.[1]?.toLowerCase() ?? "";
}

export function fileName(path) {
  return path.split("/").at(-1);
}

export function validPath(path, root) {
  if (typeof path !== "string" || encoder.encode(path).length > 240) return false;
  const parts = path.split("/");
  return parts.length > 1 && parts[0] === root &&
    parts.every(part => part && part !== "." && part !== ".." && !/[\u0000\\:]/.test(part));
}

function assetPath(path, types) {
  if (!validPath(path, "assets") || !Object.hasOwn(types, fileExtension(path))) {
    throw new StudioError("error.assetPath");
  }
  return path;
}

function normalizeAssets(value) {
  const source = object(value ?? {}, "field.assets");
  const assets = {};
  if (source.image != null) assets.image = assetPath(source.image, IMAGE_TYPES);
  if (source.preview != null) assets.preview = assetPath(source.preview, IMAGE_TYPES);

  const fonts = Object.entries(object(source.fonts ?? {}, "field.fontMap"));
  if (fonts.length > LIMITS.fonts) throw new StudioError("error.maxFonts");
  if (fonts.length) {
    assets.fonts = Object.fromEntries(fonts.map(([id, path]) => {
      boundedID(id, 80, "field.fontID");
      if (Object.hasOwn(BUILTIN_FONTS, id)) throw new StudioError("error.fontIDConflict");
      return [id, assetPath(path, FONT_TYPES)];
    }));
  }
  assetReferences(assets);
  return assets;
}

export function assetReferences(assets = {}) {
  const references = new Map();
  const canonicalPaths = new Map();
  const add = (path, limit) => {
    if (!path) return;
    const key = path.normalize("NFC").toLowerCase();
    if (canonicalPaths.has(key) && canonicalPaths.get(key) !== path) throw new StudioError("error.assetNameConflict");
    canonicalPaths.set(key, path);
    references.set(path, limit);
  };
  add(assets.image, LIMITS.image);
  add(assets.preview, LIMITS.image);
  for (const path of Object.values(assets.fonts ?? {})) add(path, LIMITS.font);
  return references;
}

export function leadingColumnWidth(width, layout) {
  if (layout === "chapterTab") return Math.max(62, Math.min(88, Math.floor(width * .2)));
  if (layout === "postcard") return Math.min(Math.floor(width * .43), width - 160);
  return 0;
}

export function fixedTextBlock(template) {
  return HEADERS[template.header] ?? (template.layout === "bookplate" ? "bookCredit" : null);
}

export function placesImageOutsideBody(template) {
  return template.header === "photo" || template.layout === "postcard";
}

function normalizeCanvas(source, layout) {
  const canvas = { ...nativeCanvas };
  for (const [key, range] of Object.entries(NUMERIC_CANVAS)) {
    if (source[key] != null) canvas[key] = ranged(source[key], "field.canvasGeometry", range);
  }
  if (canvas.width - leadingColumnWidth(canvas.width, layout) - 2 * canvas.paddingX < 160) {
    throw new StudioError("error.bodyWidth");
  }
  for (const key of ["background", "accent"]) {
    if (source[key] != null) canvas[key] = color(source[key]);
  }
  if (source.texture != null) canvas.texture = choice(source.texture, ["plain", "ruled", "grid"], "texture");
  if (source.imageMode != null) canvas.imageMode = choice(source.imageMode, ["cover", "width", "tile"], "imagePlacement");
  if (source.frame != null) canvas.frame = flag(source.frame, "frame");
  return canvas;
}

function normalizeStyle(source, kind, fonts) {
  const style = defaultTextStyle(kind);
  for (const [key, range] of Object.entries(NUMERIC_TEXT)) {
    if (source[key] != null) style[key] = ranged(source[key], "field.textStyle", range);
  }
  if (source.family != null) {
    if (typeof source.family !== "string" || (!Object.hasOwn(BUILTIN_FONTS, source.family) && !Object.hasOwn(fonts, source.family))) {
      throw new StudioError("error.missingFont");
    }
    style.family = source.family;
  }
  if (source.color != null) style.color = color(source.color);
  if (source.weight != null) style.weight = choice(source.weight, ["400", "500", "700"], "fontWeight");
  if (source.alignment != null) style.alignment = choice(source.alignment, ["left", "center", "right", "justify"], "alignment");
  if (source.italic != null) style.italic = flag(source.italic, "italic");
  return style;
}

function normalizeBlocks(source) {
  if (!Array.isArray(source) || source.length > Object.keys(BLOCKS).length) throw new StudioError("error.blocks");
  const seen = new Set();
  const blocks = source.map(block => {
    const { type, enabled } = object(block, "field.block");
    if (!Object.hasOwn(BLOCKS, type) || seen.has(type)) throw new StudioError("error.blockConflict");
    seen.add(type);
    const visible = enabled == null ? true : flag(enabled, "field.blockVisibility");
    return { type, enabled: type === "note" || visible };
  });
  if (!blocks.some(block => block.type === "excerpt" && block.enabled)) throw new StudioError("error.requiredExcerpt");
  if (!seen.has("note")) blocks.push({ type: "note", enabled: true });
  for (const type of Object.keys(BLOCKS)) {
    if (type !== "note" && !seen.has(type)) blocks.push({ type, enabled: false });
  }
  return blocks;
}

export function normalizeTemplate(raw) {
  const source = object(raw, "template");
  if (source.type !== TEMPLATE_TYPE) throw new StudioError("error.templateType");
  if (source.version !== TEMPLATE_VERSION) throw new StudioError("error.templateVersion");
  if (source.header != null && source.layout != null) throw new StudioError("error.structureConflict");
  const header = source.header == null ? undefined : choice(source.header, Object.keys(HEADERS), "field.header");
  const layout = source.layout == null ? undefined : choice(source.layout, LAYOUTS, "cardStructure");
  const emphasis = layout === "manuscript" ? choice(source.emphasis ?? "last", ["first", "last"], "emphasisSentence") : undefined;
  if (!emphasis && source.emphasis != null) throw new StudioError("error.emphasisStructure");
  const assets = normalizeAssets(source.assets);
  const rawStyles = object(source.typography ?? {}, "field.textStyle");
  if (Object.keys(rawStyles).some(key => !TEXT_BLOCKS.includes(key))) throw new StudioError("error.unknownTextBlock");
  const typography = Object.fromEntries(TEXT_BLOCKS.map(kind => [
    kind,
    normalizeStyle(Object.hasOwn(rawStyles, kind) ? object(rawStyles[kind], "textBlock") : {}, kind, assets.fonts ?? {})
  ]));
  return {
    type: TEMPLATE_TYPE,
    version: TEMPLATE_VERSION,
    ...(header ? { header } : {}),
    ...(layout ? { layout } : {}),
    ...(emphasis ? { emphasis } : {}),
    id: boundedID(source.id, 128, "field.templateID"),
    name: templateName(source.name),
    author: templateAuthor(source.author ?? ""),
    canvas: normalizeCanvas(object(source.canvas, "canvas"), layout),
    blocks: normalizeBlocks(source.blocks),
    creditLayout: choice(source.creditLayout ?? "inline", ["inline", "stacked"], "field.creditLayout"),
    typography,
    assets
  };
}

export function safeFileName(value, fallback = "文件") {
  return Array.from(value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").trim().replace(/[. ]+$/g, "")).slice(0, 60).join("") || fallback;
}
