import { unzipSync, zipSync } from "../vendor/fflate.mjs";
import {
  LIMITS, FONT_TYPES, IMAGE_TYPES, assetReferences, fileExtension, fileName,
  normalizeTemplate, safeFileName, validPath
} from "./manifest.mjs?v=284e70b0fe85";

const manifestPath = "manifest.json";
const utf8 = new TextEncoder();

function resourceName(folder, file, usedPaths) {
  const extension = fileExtension(file.name);
  const shortName = safeFileName(file.name.replace(/\.[^.]+$/, ""), "素材");
  const stem = Array.from(shortName).slice(0, 42).join("");
  const original = folder + "/" + stem;
  let path = original + (extension ? "." + extension : "");
  let suffix = 1;
  while (usedPaths.has(path.normalize("NFC").toLowerCase())) {
    suffix += 1;
    path = original + "-" + suffix + (extension ? "." + extension : "");
  }
  usedPaths.add(path.normalize("NFC").toLowerCase());
  return path;
}

function checkFile(file, fileTypes, limit, label) {
  if (!file || !Object.hasOwn(fileTypes, fileExtension(file.name))) {
    throw new Error(label + "格式不受支持。");
  }
  if (!file.size || file.size > limit) throw new Error(label + "为空或超过大小上限。");
}

export function checkBackground(file) {
  checkFile(file, IMAGE_TYPES, LIMITS.image, "背景图");
}

export function checkFont(file) {
  checkFile(file, FONT_TYPES, LIMITS.font, "字体文件");
}

export async function writePackage({ template, background, fonts, preview, licenses }) {
  const assets = {};
  const packed = new Map();
  const usedPaths = new Set();

  if (background) {
    checkBackground(background);
    assets.image = resourceName("assets/background", background, usedPaths);
    packed.set(assets.image, { file: background, level: 0 });
  }
  if (preview) {
    if (preview.type !== "image/png" || !preview.size || preview.size > LIMITS.image) {
      throw new Error("无法生成合适大小的模板预览图。");
    }
    assets.preview = "assets/preview.png";
    packed.set(assets.preview, { file: preview, level: 0 });
  }
  const usedFonts = new Set(Object.values(template.typography).map(style => style.family));
  const fontPaths = [];
  for (const [id, file] of fonts) {
    if (!usedFonts.has(id)) continue;
    checkFont(file);
    const path = resourceName("assets/fonts", file, usedPaths);
    packed.set(path, { file, level: 5 });
    fontPaths.push([id, path]);
  }
  if (fontPaths.length) assets.fonts = Object.fromEntries(fontPaths);
  for (const file of licenses) {
    packed.set(resourceName("licenses", file, usedPaths), { file, level: 5 });
  }
  const manifest = normalizeTemplate({ ...template, assets });
  if (!manifest.author) delete manifest.author;
  if (!Object.keys(assets).length) delete manifest.assets;
  const json = utf8.encode(JSON.stringify(manifest, null, 2));
  if (json.byteLength > LIMITS.manifest || packed.size + 1 > LIMITS.entries) {
    throw new Error("模板中包含过多的配置或文件。");
  }
  const contentSize = Array.from(packed.values()).reduce((size, item) => size + item.file.size, 0);
  if (contentSize > LIMITS.archive) throw new Error("模板素材合计超过 96 MiB，请移除部分素材再导出。");

  const entries = Object.create(null);
  entries[manifestPath] = json;
  for (const [path, { file, level }] of packed) {
    entries[path] = [new Uint8Array(await file.arrayBuffer()), { level }];
  }
  const archive = zipSync(entries, { level: 5 });
  if (archive.byteLength > LIMITS.archive) throw new Error("导出文件超过 96 MiB，请移除部分素材再导出。");
  return archive;
}

function extract(bytes, filter) {
  try {
    return unzipSync(bytes, { filter });
  } catch (error) {
    if (typeof error.code !== "number") throw error;
    throw new Error("模板压缩包无法读取。");
  }
}

function findSizedEntry(directory, path, limit) {
  const entries = directory.get(path);
  if (entries?.length !== 1) throw new Error("模板缺少素材或包含重复文件。");
  const { originalSize, size, compression } = entries[0];
  if (!Number.isSafeInteger(originalSize) || originalSize <= 0 || originalSize > limit || size > LIMITS.archive) {
    throw new Error("模板中的图片、字体或清单超过大小上限。");
  }
  if (![0, 8].includes(compression)) throw new Error("模板使用了不支持的压缩格式。");
  return originalSize;
}

export async function readPackage(file) {
  if (!file?.size || file.size > LIMITS.archive) throw new Error("请选择小于或等于 96 MiB 的模板文件。");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length < 22) throw new Error("模板压缩包不完整。");
  const directory = new Map();
  let entryCount = 0;
  const manifestFile = extract(bytes, entry => {
    entryCount += 1;
    if (entryCount > LIMITS.entries) throw new Error("模板最多可以包含 64 个文件条目。");
    if (!directory.has(entry.name)) directory.set(entry.name, []);
    directory.get(entry.name).push(entry);
    if (entry.name !== manifestPath) return false;
    findSizedEntry(directory, manifestPath, LIMITS.manifest);
    return true;
  })[manifestPath];
  if (!manifestFile) throw new Error("模板压缩包的根目录缺少 manifest.json。");
  let rawManifest;
  try {
    rawManifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestFile));
  } catch {
    throw new Error("模板清单无法读取。");
  }
  const template = normalizeTemplate(rawManifest);
  const references = assetReferences(template.assets);
  const licensePaths = [];
  for (const [path, entries] of directory) {
    if (validPath(path, "licenses") && entries[0].originalSize > 0) {
      licensePaths.push(path);
      references.set(path, LIMITS.archive);
    }
  }
  const lengths = new Map();
  let contentSize = 0;
  for (const [path, limit] of references) {
    const length = findSizedEntry(directory, path, limit);
    lengths.set(path, length);
    contentSize += length;
    if (contentSize > LIMITS.archive) throw new Error("解包后的模板素材合计超过 96 MiB。");
  }
  const assets = extract(bytes, entry => references.has(entry.name));
  for (const [path, length] of lengths) {
    if (assets[path]?.byteLength !== length) throw new Error("模板素材读取不完整。");
  }

  const makeFile = (path, types) => new File([assets[path]], fileName(path), { type: types[fileExtension(path)] });
  const background = template.assets.image ? makeFile(template.assets.image, IMAGE_TYPES) : null;
  const fonts = new Map(Object.entries(template.assets.fonts ?? {}).map(([id, path]) => [id, makeFile(path, FONT_TYPES)]));
  const licenses = licensePaths.map(path => makeFile(path, {}));
  delete template.assets;
  return { template, background, fonts, licenses };
}
