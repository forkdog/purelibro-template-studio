export const TEMPLATE_TYPE = "purelibro.excerpt-template";
export const TEMPLATE_VERSION = 1;
export const TEMPLATE_HEADER_VERSION = 2;
export const TEMPLATE_LAYOUT_VERSION = 3;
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
  date: { label: "日期", symbol: "◷" },
  quotation: { label: "引号", symbol: "“" },
  excerpt: { label: "摘录正文", symbol: "文" },
  divider: { label: "分隔线", symbol: "—" },
  bookCredit: { label: "书名与作者", symbol: "▤" },
  note: { label: "笔记", symbol: "✎" }
});
export const TEXT_BLOCKS = ["excerpt", "date", "bookCredit", "note"];
export const BUILTIN_FONTS = Object.freeze({
  song: "宋体",
  sans: "无衬线",
  kai: "楷体",
  brush: "行楷"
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

export function newTemplate() {
  const typography = Object.fromEntries(TEXT_BLOCKS.map(kind => [kind, defaultTextStyle(kind)]));
  Object.assign(typography.excerpt, { size: 22, lineHeight: 1.75, paragraphSpacing: 14, indent: 1 });
  Object.assign(typography.date, { color: "#78604C", letterSpacing: 1 });
  Object.assign(typography.bookCredit, { family: "song", color: "#69503D" });
  return {
    type: TEMPLATE_TYPE,
    version: TEMPLATE_VERSION,
    id: "studio." + crypto.randomUUID(),
    name: "页边札记",
    author: "",
    canvas: { ...nativeCanvas, background: "#F5EBD9", accent: "#9B795F", frame: true },
    blocks: Object.keys(BLOCKS).map(type => ({ type, enabled: true })),
    creditLayout: "stacked",
    typography
  };
}

function object(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(label + "格式无效。");
  }
  return value;
}

function ranged(value, label, [min, max]) {
  if (!Number.isFinite(value) || value < min || value > max) throw new Error(label + "超出模板格式支持的范围。");
  return value;
}

function choice(value, choices, label) {
  if (!choices.includes(value)) throw new Error(label + "包含不支持的选项。");
  return value;
}

function flag(value, label) {
  if (typeof value !== "boolean") throw new Error(label + "设置无效。");
  return value;
}

function color(value) {
  if (typeof value !== "string" || !/^#[\da-fA-F]{6}$/.test(value)) throw new Error("模板包含无效的颜色。");
  return value.toUpperCase();
}

function textLength(value) {
  return Array.from(graphemeCounter ? graphemeCounter.segment(value) : value).length;
}

export function templateName(value) {
  if (typeof value !== "string" || !value.trim() || textLength(value) > 80) {
    throw new Error("请输入模板名称，最多 80 个字。");
  }
  return value.trim();
}

function templateAuthor(value) {
  if (typeof value !== "string" || textLength(value) > 80) throw new Error("作者名称最多 80 个字。");
  return value.trim();
}

function boundedID(value, limit, label) {
  if (typeof value !== "string" || !value || encoder.encode(value).length > limit) {
    throw new Error(label + "无效。");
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
    throw new Error("模板的图片或字体文件路径无效。");
  }
  return path;
}

function normalizeAssets(value) {
  const source = object(value ?? {}, "素材");
  const assets = {};
  if (source.image != null) assets.image = assetPath(source.image, IMAGE_TYPES);
  if (source.preview != null) assets.preview = assetPath(source.preview, IMAGE_TYPES);

  const fonts = Object.entries(object(source.fonts ?? {}, "字体表"));
  if (fonts.length > LIMITS.fonts) throw new Error("每份模板最多包含 8 个自定义字体。");
  if (fonts.length) {
    assets.fonts = Object.fromEntries(fonts.map(([id, path]) => {
      boundedID(id, 80, "字体标识");
      if (Object.hasOwn(BUILTIN_FONTS, id)) throw new Error("自定义字体标识与系统字体冲突。");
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
    if (canonicalPaths.has(key) && canonicalPaths.get(key) !== path) throw new Error("模板包含冲突的素材文件名。");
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
    if (source[key] != null) canvas[key] = ranged(source[key], "画布尺寸或间距", range);
  }
  if (canvas.width - leadingColumnWidth(canvas.width, layout) - 2 * canvas.paddingX < 160) {
    throw new Error("正文宽度至少需要 160，请调整画布和左右留白。");
  }
  for (const key of ["background", "accent"]) {
    if (source[key] != null) canvas[key] = color(source[key]);
  }
  if (source.texture != null) canvas.texture = choice(source.texture, ["plain", "ruled", "grid"], "纸纹");
  if (source.imageMode != null) canvas.imageMode = choice(source.imageMode, ["cover", "width", "tile"], "图片铺设方式");
  if (source.frame != null) canvas.frame = flag(source.frame, "边框");
  return canvas;
}

function normalizeStyle(source, kind, fonts) {
  const style = defaultTextStyle(kind);
  for (const [key, range] of Object.entries(NUMERIC_TEXT)) {
    if (source[key] != null) style[key] = ranged(source[key], "文字样式", range);
  }
  if (source.family != null) {
    if (typeof source.family !== "string" || (!Object.hasOwn(BUILTIN_FONTS, source.family) && !Object.hasOwn(fonts, source.family))) {
      throw new Error("模板引用的字体没有打包在文件中。");
    }
    style.family = source.family;
  }
  if (source.color != null) style.color = color(source.color);
  if (source.weight != null) style.weight = choice(source.weight, ["400", "500", "700"], "字重");
  if (source.alignment != null) style.alignment = choice(source.alignment, ["left", "center", "right", "justify"], "对齐");
  if (source.italic != null) style.italic = flag(source.italic, "斜体");
  return style;
}

function normalizeBlocks(source) {
  if (!Array.isArray(source) || source.length > Object.keys(BLOCKS).length) throw new Error("模板区块无效。");
  const seen = new Set();
  const blocks = source.map(block => {
    const { type, enabled } = object(block, "区块");
    if (!Object.hasOwn(BLOCKS, type) || seen.has(type)) throw new Error("模板含有重复或未知的区块。");
    seen.add(type);
    const visible = enabled == null ? true : flag(enabled, "区块显隐");
    return { type, enabled: type === "note" || visible };
  });
  if (!blocks.some(block => block.type === "excerpt" && block.enabled)) throw new Error("模板必须启用摘录正文。");
  if (!seen.has("note")) blocks.push({ type: "note", enabled: true });
  for (const type of Object.keys(BLOCKS)) {
    if (type !== "note" && !seen.has(type)) blocks.push({ type, enabled: false });
  }
  return blocks;
}

export function normalizeTemplate(raw) {
  const source = object(raw, "模板");
  if (source.type !== TEMPLATE_TYPE) throw new Error("请选择一个 PureLibro 书摘模板。");
  if (![TEMPLATE_VERSION, TEMPLATE_HEADER_VERSION, TEMPLATE_LAYOUT_VERSION].includes(source.version)) {
    throw new Error("这份模板使用了制作页暂不支持的格式版本。");
  }
  const header = source.version === TEMPLATE_HEADER_VERSION
    ? choice(source.header, Object.keys(HEADERS), "页眉") : undefined;
  if (!header && source.header != null) throw new Error("此模板需要新版格式才能使用页眉。");
  const layout = source.version === TEMPLATE_LAYOUT_VERSION
    ? choice(source.layout, LAYOUTS, "卡片结构") : undefined;
  if (!layout && source.layout != null) throw new Error("此模板需要新版格式才能使用卡片结构。");
  const emphasis = layout === "manuscript" ? choice(source.emphasis ?? "last", ["first", "last"], "划线句子") : undefined;
  if (!emphasis && source.emphasis != null) throw new Error("只有划线手稿使用划线句子设置。");
  const assets = normalizeAssets(source.assets);
  const rawStyles = object(source.typography ?? {}, "文字样式");
  if (Object.keys(rawStyles).some(key => !TEXT_BLOCKS.includes(key))) throw new Error("模板包含未知的文字区块。");
  const typography = Object.fromEntries(TEXT_BLOCKS.map(kind => [
    kind,
    normalizeStyle(Object.hasOwn(rawStyles, kind) ? object(rawStyles[kind], "文字区块") : {}, kind, assets.fonts ?? {})
  ]));
  return {
    type: TEMPLATE_TYPE,
    version: source.version,
    ...(header ? { header } : {}),
    ...(layout ? { layout } : {}),
    ...(emphasis ? { emphasis } : {}),
    id: boundedID(source.id, 128, "模板标识"),
    name: templateName(source.name),
    author: templateAuthor(source.author ?? ""),
    canvas: normalizeCanvas(object(source.canvas, "画布"), layout),
    blocks: normalizeBlocks(source.blocks),
    creditLayout: choice(source.creditLayout ?? "inline", ["inline", "stacked"], "书名与作者排布"),
    typography,
    assets
  };
}

export function safeFileName(value, fallback = "文件") {
  return Array.from(value.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").trim().replace(/[. ]+$/g, "")).slice(0, 60).join("") || fallback;
}
