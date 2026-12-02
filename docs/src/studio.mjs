import {
  BLOCKS, TEXT_BLOCKS, BUILTIN_FONTS, IMAGE_TYPES, LIMITS, NUMERIC_TEXT, NUMERIC_CANVAS,
  LAYOUTS, fixedTextBlock, leadingColumnWidth,
  placesImageOutsideBody, defaultTextStyle, fileExtension, newTemplate, safeFileName, templateName
} from "./manifest.mjs?v=b93311aa5bf4";
import { checkBackground, checkFont, readPackage, writePackage } from "./archive.mjs?v=24a450daff71";
import { PAPER_PRESETS, fetchPaperPreset, identifyPaperPreset } from "./paper-presets.mjs?v=9a333bd78b1d";
import { renderCard, thumbnailFor } from "./preview.mjs?v=9b9f604995f9";
import { styleForTheme, TEMPLATE_THEMES } from "./themes.mjs?v=12b6c274ec3b";
import { LANGUAGES, StudioError, resolveLanguage, translate } from "./localization.mjs?v=1419425949dd";

const byID = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const fields = {
  name: byID("template-name"), author: byID("template-author"),
  list: byID("block-list"), up: byID("move-up"), down: byID("move-down"),
  textBlock: byID("text-block"), family: byID("font-family"),
  credit: byID("credit-layout"), structure: byID("header-layout"), emphasis: byID("emphasis-mode"),
  text: all("[data-text]"), paper: all("[data-canvas]"),
  texture: byID("paper-texture"), imageMode: byID("image-mode"),
  preview: byID("preview"), previewSize: byID("preview-size"), note: byID("show-note"),
  previewImage: byID("preview-image"),
  tabs: all("[data-tab]"), samples: all("[data-sample]"), alignment: all("[data-align]"),
  status: byID("status"), open: byID("open-template"), export: byID("export-template"),
  chooseTheme: byID("choose-theme"), themeDialog: byID("theme-dialog"), themeGrid: byID("theme-grid"),
  templateFile: byID("template-file"), fontFile: byID("font-file"), imageFile: byID("image-file"),
  licenseFile: byID("license-file"), language: byID("language")
};

const languageStorageKey = "purelibro-template-studio.language";
const deviceLanguages = () => [...(navigator.languages ?? []), navigator.language];
let languageMode = readLanguageMode();
let language = resolveLanguage(deviceLanguages(), languageMode);
let template = newTemplate(t("untitledTemplate"));
let usesUntitledName = true;
let resources = { background: null, fonts: new Map(), licenses: [] };
let activeBlock = "excerpt";
let activeTextBlock = "excerpt";
let sample = "short";
let renderFrame = 0;
let nextFace = 0;
let busy = false;
let noticeTimer;
let currentNotice;

function readLanguageMode() {
  try {
    const saved = localStorage.getItem(languageStorageKey);
    if (LANGUAGES.includes(saved)) return saved;
  } catch {
    // Device preferences also work when storage is unavailable.
  }
  return "auto";
}

function t(key, values) {
  return translate(language, key, values);
}

function applyLanguage() {
  language = resolveLanguage(deviceLanguages(), languageMode);
  fields.language.value = languageMode;
  document.documentElement.lang = language;
  document.title = t("studioTitle") + " · PureLibro";
  for (const element of all("[data-i18n]")) element.textContent = t(element.dataset.i18n);
  for (const [source, destination] of [
    ["data-i18n-label", "aria-label"], ["data-i18n-placeholder", "placeholder"],
    ["data-i18n-option-label", "label"], ["data-i18n-content", "content"]
  ]) {
    for (const element of all("[" + source + "]")) element.setAttribute(destination, t(element.getAttribute(source)));
  }
  if (usesUntitledName) template.name = t("untitledTemplate");
  syncTemplate();
  if (fields.themeDialog.open) renderThemeCards();
  if (currentNotice) fields.status.textContent = currentNotice();
}

function notice(message, failure = false) {
  clearTimeout(noticeTimer);
  currentNotice = typeof message === "function" ? message : () => t(message);
  fields.status.textContent = currentNotice();
  fields.status.classList.toggle("is-error", failure);
  fields.status.setAttribute("aria-live", failure ? "assertive" : "polite");
  if (!fields.status.textContent.endsWith("…")) {
    noticeTimer = setTimeout(() => {
      currentNotice = undefined;
      fields.status.textContent = "";
    }, failure ? 11000 : 4700);
  }
}

function queueRender() {
  if (!renderFrame) {
    renderFrame = requestAnimationFrame(() => {
      renderFrame = 0;
      const { width, height } = renderCard(fields.preview, template, resources, {
        sample, includesNote: fields.note.checked, language
      });
      fields.previewSize.textContent = Math.round(width) + " × " + height;
    });
  }
}

function option(label, value) {
  const element = document.createElement("option");
  element.textContent = label;
  element.value = value;
  return element;
}

function showPanel(panel, focus = false) {
  for (const tab of fields.tabs) {
    const selected = tab.dataset.tab === panel;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    byID(tab.getAttribute("aria-controls")).hidden = !selected;
    if (selected && focus) tab.focus();
  }
}

function chooseBlock(kind) {
  activeBlock = kind;
  if (TEXT_BLOCKS.includes(kind)) {
    activeTextBlock = kind;
    showPanel("type");
    syncTextFields();
  } else {
    showPanel("layout");
  }
  syncBlocks();
}

const blockRows = new Map(Object.entries(BLOCKS).map(([kind, { symbol }]) => {
  const row = document.createElement("li");
  row.className = "block-row";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "block-button";
  const icon = document.createElement("span");
  icon.className = "block-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = symbol;
  const buttonLabel = document.createTextNode("");
  button.append(icon, buttonLabel);
  button.addEventListener("click", () => chooseBlock(kind));
  row.append(button);
  let toggle;
  if (kind !== "excerpt" && kind !== "note") {
    toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "block-visibility";
    toggle.addEventListener("change", () => {
      template.blocks.find(block => block.type === kind).enabled = toggle.checked;
      syncBlocks();
      queueRender();
    });
    row.append(toggle);
  }
  return [kind, { row, button, buttonLabel, toggle }];
}));

function blockLabel(kind) {
  if (kind === "bookCredit" && template.layout === "chapterTab") return t("author");
  const block = t(BLOCKS[kind].labelKey);
  if (kind === fixedTextBlock(template)) {
    return t(template.layout === "bookplate" ? "coverBlock" : "headerBlock", { block });
  }
  return block;
}

function syncBlocks() {
  const header = fixedTextBlock(template);
  const movable = template.blocks.filter(block => block.type !== header);
  const ordered = header ? [template.blocks.find(block => block.type === header), ...movable] : movable;
  const selectedIndex = movable.findIndex(block => block.type === activeBlock);
  const focus = fields.list.contains(document.activeElement) ? document.activeElement : null;
  const rows = ordered.map(({ type, enabled }) => {
    const { row, button, buttonLabel, toggle } = blockRows.get(type);
    const isHeader = type === header;
    const block = blockLabel(type);
    buttonLabel.data = block;
    row.classList.toggle("is-selected", activeBlock === type);
    row.classList.toggle("is-disabled", !enabled && !isHeader);
    button.setAttribute("aria-pressed", String(activeBlock === type));
    if (toggle) {
      toggle.hidden = isHeader;
      toggle.checked = enabled;
      toggle.setAttribute("aria-label", t("showBlock", { block }));
    }
    return row;
  });
  if (rows.some((row, index) => fields.list.children[index] !== row)) {
    fields.list.replaceChildren(...rows);
    focus?.focus({ preventScroll: true });
  }
  fields.up.disabled = selectedIndex < 1;
  fields.down.disabled = selectedIndex < 0 || selectedIndex === movable.length - 1;
}

function moveBlock(delta) {
  const header = fixedTextBlock(template);
  const movable = template.blocks.filter(block => block.type !== header);
  const index = movable.findIndex(block => block.type === activeBlock);
  const destination = movable[index + delta];
  if (index < 0 || !destination) return;
  const from = template.blocks.indexOf(movable[index]);
  const to = template.blocks.indexOf(destination);
  [template.blocks[from], template.blocks[to]] = [template.blocks[to], template.blocks[from]];
  syncBlocks();
  queueRender();
}

function syncFieldReadout(input, value) {
  if (input.type === "range") {
    const text = input.dataset.canvas === "imageOpacity" ? value + "%" : String(value);
    input.parentElement.querySelector("output").value = text;
    input.setAttribute("aria-valuetext", text);
  } else if (input.type === "color") {
    input.nextElementSibling.value = value.toUpperCase();
  }
}

function syncField(input, value) {
  if (input.type === "checkbox") input.checked = value;
  else input.value = input.type === "color" ? value.toLowerCase() : value;
  // Imported values can fall between the slider's steps.
  syncFieldReadout(input, value);
}

function syncTextFields() {
  const style = template.typography[activeTextBlock];
  const header = fixedTextBlock(template);
  const isHeader = activeTextBlock === header;
  const calendar = isHeader && template.header === "calendar";
  for (const item of fields.textBlock.options) {
    item.textContent = blockLabel(item.value);
  }
  fields.textBlock.value = activeTextBlock;
  fields.family.replaceChildren(
    ...Object.entries(BUILTIN_FONTS).map(([key, labelKey]) => option(t(labelKey), key)),
    ...Array.from(resources.fonts, ([key, font]) => option(font.file.name, key))
  );
  const hiddenSettings = isHeader
    ? (calendar ? ["paragraphSpacing", "indent", "lineHeight", "letterSpacing"] : ["paragraphSpacing", "indent"])
    : [];
  for (const input of fields.text) {
    syncField(input, style[input.dataset.text]);
    const range = input.closest(".range-field");
    if (range) range.hidden = hiddenSettings.includes(input.dataset.text);
  }
  byID("text-alignment").hidden = calendar;
  for (const button of fields.alignment) {
    button.hidden = isHeader && button.dataset.align === "justify";
    button.setAttribute("aria-pressed", String(button.dataset.align === style.alignment));
  }
  byID("remove-font").hidden = !resources.fonts.has(style.family);
  const count = resources.fonts.size;
  byID("font-count").textContent = count ? t("customFontCount", { count }) : "TTF / OTF";
}

function maxHorizontalPadding(width) {
  return Math.min(NUMERIC_CANVAS.paddingX[1], (width - leadingColumnWidth(width, template.layout) - 160) / 2);
}

function imageLabel() {
  if (template.layout === "postcard") return t("photo");
  return t(template.header === "photo" ? "coverImage" : "backgroundImage");
}

function syncImageFields() {
  const photo = placesImageOutsideBody(template);
  const image = resources.background;
  const preset = photo ? null : PAPER_PRESETS.get(image?.preset);
  const name = preset ? t(preset.labelKey) : image?.file.name;
  const imageText = imageLabel();
  const action = t(image ? "replaceImage" : "importImage", { image: imageText });
  fields.texture.value = preset ? image.preset : template.canvas.texture;
  byID("paper-presets").hidden = photo;
  byID("paper-presets").disabled = photo;
  byID("accent-label").textContent = t(template.layout === "postcard" ? "photoColumnColor" : photo ? "coverColor" : "accentColor");
  fields.previewImage.hidden = !photo;
  fields.previewImage.textContent = action;
  byID("image-action").textContent = action;
  byID("image-name").textContent = name ?? "PNG / JPG / WebP";
  byID("image-name").title = name ?? "";
  byID("remove-image").textContent = preset ? t("removeTexture") : t("removeImage", { image: imageText });
  byID("remove-image").hidden = !image;
  byID("image-settings").hidden = !image;
  byID("image-placement").hidden = photo;
}

function syncLicenseList() {
  byID("license-count").textContent = resources.licenses.length ? String(resources.licenses.length) : "";
  const items = resources.licenses.map((file, index) => {
    const row = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = file.name;
    name.title = file.name;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "text-button";
    remove.textContent = t("remove");
    remove.setAttribute("aria-label", t("removeFile", { name: file.name }));
    remove.addEventListener("click", () => {
      resources.licenses.splice(index, 1);
      syncLicenseList();
      byID("choose-license").focus();
    });
    row.append(name, remove);
    return row;
  });
  byID("license-list").replaceChildren(...items);
}

function syncTemplate() {
  fields.name.value = template.name;
  fields.author.value = template.author;
  fields.credit.value = template.creditLayout;
  fields.credit.closest(".field").hidden = fixedTextBlock(template) === "bookCredit" || template.layout === "chapterTab";
  fields.structure.value = template.layout ?? template.header ?? "";
  fields.emphasis.value = template.emphasis ?? "last";
  byID("emphasis-settings").hidden = template.layout !== "manuscript";
  const padding = fields.paper.find(input => input.dataset.canvas === "paddingX");
  padding.max = maxHorizontalPadding(template.canvas.width);
  for (const input of fields.paper) syncField(input, template.canvas[input.dataset.canvas]);
  syncBlocks();
  syncTextFields();
  syncImageFields();
  syncLicenseList();
  queueRender();
}

function bindControls(inputs, attribute, ranges, getState) {
  for (const input of inputs) {
    const key = input.dataset[attribute];
    const range = ranges[key];
    if (range) {
      [input.min, input.max, input.step] = range;
    }
    input.addEventListener("input", () => {
      const state = getState();
      if (range) {
        const value = input.valueAsNumber;
        if (!Number.isFinite(value) || value < Number(input.min) || value > Number(input.max)) return;
        state[key] = value;
      } else {
        state[key] = input.type === "checkbox" ? input.checked : input.value;
      }
      if (key === "width" && attribute === "canvas") {
        const padding = fields.paper.find(control => control.dataset.canvas === "paddingX");
        padding.max = maxHorizontalPadding(state.width);
        state.paddingX = Math.min(state.paddingX, Number(padding.max));
        padding.value = state.paddingX;
      }
      syncFieldReadout(input, state[key]);
      if (key === "family") byID("remove-font").hidden = !resources.fonts.has(state.family);
      queueRender();
    });
    if (range) input.addEventListener("change", () => syncField(input, getState()[key]));
  }
}

function chooseFile(buttonID, input, callback) {
  byID(buttonID).addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    const files = Array.from(input.files);
    input.value = "";
    if (files.length) callback(files);
  });
}

async function loadBackground(file) {
  checkBackground(file);
  const extension = fileExtension(file.name);
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const signatures = {
    png: () => [137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => header[i] === byte),
    webp: () => String.fromCharCode(...header.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...header.slice(8, 12)) === "WEBP",
    jpeg: () => header[0] === 255 && header[1] === 216 && header[2] === 255
  };
  if (!signatures[extension === "jpg" ? "jpeg" : extension]()) {
    throw new StudioError("error.imageSignature");
  }
  const url = URL.createObjectURL(new Blob([file], { type: IMAGE_TYPES[extension] }));
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new StudioError("error.unreadableImage"));
      image.src = url;
    });
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height || width > LIMITS.imageDimension || height > LIMITS.imageDimension || width * height > LIMITS.imagePixels) {
      throw new StudioError("error.imageDimensions");
    }
    return { image, file };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const bundledBackgrounds = new Map();

function loadBundledBackground(filename, fetchFile, isPaper = false) {
  if (!bundledBackgrounds.has(filename)) {
    const background = fetchFile(filename)
      .then(loadBackground)
      .then(image => isPaper ? { ...image, preset: filename } : image)
      .catch(error => {
        bundledBackgrounds.delete(filename);
        throw error;
      });
    bundledBackgrounds.set(filename, background);
  }
  return bundledBackgrounds.get(filename);
}

function loadPaperBackground(filename) {
  return loadBundledBackground(filename, fetchPaperPreset, true);
}

async function fetchThemeImage(filename) {
  const response = await fetch(new URL("../assets/themes/" + filename, import.meta.url));
  if (!response.ok) throw new StudioError("error.themeImage");
  const blob = await response.blob();
  return new File([blob], filename, { type: blob.type });
}

function loadThemeBackground(theme) {
  if (theme.paper) return loadPaperBackground(theme.paper);
  return theme.image ? loadBundledBackground(theme.image, fetchThemeImage) : null;
}

async function loadFont(file) {
  checkFont(file);
  const family = "PureLibroStudioFont" + ++nextFace;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const header = String.fromCharCode(...bytes.slice(0, 4));
    const trueType = bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0;
    if (!trueType && header !== "OTTO" && header !== "true" && header !== "typ1") throw new Error("Unsupported font");
    const face = new FontFace(family, bytes);
    await face.load();
    document.fonts.add(face);
    return { face, file, family };
  } catch {
    throw new StudioError("error.unreadableFont");
  }
}

async function runArchive(action, input) {
  let worker;
  try {
    worker = new Worker(new URL("./archive-worker.mjs?v=b6d29f9a79bb", import.meta.url), { type: "module" });
    const reply = await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onerror = event => { event.preventDefault(); reject(event); };
      worker.onmessageerror = reject;
      worker.postMessage({ action, input });
    });
    if (reply.error) throw new StudioError(reply.error.key, reply.error.fieldKey);
    return reply.result;
  } catch (error) {
    if (error instanceof Error && error.name !== "SecurityError" && error.name !== "NotSupportedError") throw error;
    return action === "open" ? readPackage(input) : writePackage(input);
  } finally {
    worker?.terminate();
  }
}

async function withFiles(message, work) {
  if (busy) return;
  busy = true;
  const controls = [fields.open, fields.export, fields.chooseTheme, fields.previewImage, fields.texture, byID("choose-font"),
                    byID("choose-image"), byID("choose-license"), byID("remove-font"), byID("remove-image")];
  controls.forEach(control => { control.disabled = true; });
  notice(message);
  try {
    await work();
  } catch (error) {
    notice(() => error instanceof StudioError ? error.messageFor(language) : t("error.operation"), true);
  } finally {
    busy = false;
    controls.forEach(control => { control.disabled = false; });
  }
}

async function changeTexture() {
  const value = fields.texture.value;
  const preset = PAPER_PRESETS.get(value);
  if (preset) {
    await withFiles("status.loadingTexture", async () => {
      resources.background = await loadPaperBackground(value);
      template.canvas.texture = "plain";
      template.canvas.imageMode = "tile";
      fields.imageMode.value = "tile";
      notice(() => t("status.textureApplied", { name: t(preset.labelKey) }));
    });
  } else {
    if (!placesImageOutsideBody(template) && resources.background?.preset) resources.background = null;
    template.canvas.texture = value;
  }
  syncImageFields();
  queueRender();
}

function renderThemeCards() {
  const cards = TEMPLATE_THEMES.map(theme => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "theme-card";
    const preview = document.createElement("span");
    preview.className = "theme-preview";
    preview.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "theme-label";
    label.textContent = t("theme." + theme.id);
    const caption = document.createElement("span");
    caption.className = "theme-caption";
    caption.textContent = t("themeCaption." + theme.id);
    button.append(preview, label, caption);
    button.addEventListener("click", () => applyTheme(theme));

    const style = styleForTheme(theme);
    const render = background => {
      const canvas = document.createElement("canvas");
      renderCard(canvas, style, { background, fonts: new Map() }, {
        thumbnail: true, includesNote: theme.previewNote, language
      });
      preview.replaceChildren(canvas);
    };
    const background = loadThemeBackground(theme);
    if (background) {
      preview.textContent = t("status.loadingPreview");
      background.then(render).catch(() => { preview.textContent = t("status.previewUnavailable"); });
    } else {
      render(null);
    }
    return button;
  });
  fields.themeGrid.replaceChildren(...cards);
}

function showThemes() {
  renderThemeCards();
  fields.themeDialog.showModal();
}

function applyTheme(theme) {
  fields.themeDialog.close();
  withFiles("status.applyingTheme", async () => {
    const background = await loadThemeBackground(theme);
    delete template.header;
    delete template.layout;
    delete template.emphasis;
    Object.assign(template, styleForTheme(theme));
    resources.background = background;
    fields.note.checked = theme.previewNote ?? false;
    syncTemplate();
    const stage = byID("stage");
    stage.scrollTop = 0;
    stage.focus({ preventScroll: true });
    const previewTitle = byID("preview-title");
    if (previewTitle.getBoundingClientRect().bottom < 0) previewTitle.scrollIntoView({ block: "start" });
    notice(() => t("status.themeApplied", { name: t("theme." + theme.id) }));
  });
}

async function openTemplate(file) {
  const opened = await runArchive("open", file);
  const nextResources = { background: null, fonts: new Map(), licenses: opened.licenses };
  try {
    if (opened.background) {
      nextResources.background = await loadBackground(opened.background);
      if (!placesImageOutsideBody(opened.template) && opened.template.canvas.texture === "plain") {
        nextResources.background.preset = await identifyPaperPreset(opened.background);
      }
    }
    for (const [id, font] of opened.fonts) nextResources.fonts.set(id, await loadFont(font));
  } catch (error) {
    for (const font of nextResources.fonts.values()) document.fonts.delete(font.face);
    throw error;
  }
  for (const font of resources.fonts.values()) document.fonts.delete(font.face);
  resources = nextResources;
  template = opened.template;
  usesUntitledName = false;
  activeBlock = "excerpt";
  activeTextBlock = "excerpt";
  syncTemplate();
  const { name } = template;
  notice(() => t("status.templateOpened", { name }));
}

async function exportTemplate() {
  const snapshot = JSON.parse(JSON.stringify(template));
  snapshot.name = templateName(snapshot.name);
  const snapshotResources = {
    background: resources.background,
    fonts: new Map(resources.fonts),
    licenses: resources.licenses.slice()
  };
  const preview = await thumbnailFor(snapshot, snapshotResources, { includesNote: fields.note.checked, language });
  const bytes = await runArchive("export", {
    template: snapshot,
    background: snapshotResources.background?.file,
    fonts: new Map(Array.from(snapshotResources.fonts, ([id, asset]) => [id, asset.file])),
    licenses: snapshotResources.licenses,
    preview
  });
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = safeFileName(snapshot.name, t("excerptTemplate")) + ".purelibroexcerpt";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  notice("status.templateExported");
}

for (const kind of TEXT_BLOCKS) fields.textBlock.append(option("", kind));
for (const [filename, { labelKey }] of PAPER_PRESETS) {
  const item = option("", filename);
  item.dataset.i18n = labelKey;
  byID("paper-presets").append(item);
}
fields.language.addEventListener("change", () => {
  languageMode = fields.language.value;
  try {
    if (languageMode === "auto") localStorage.removeItem(languageStorageKey);
    else localStorage.setItem(languageStorageKey, languageMode);
  } catch {
    // The current page can still use the selected language.
  }
  applyLanguage();
});
window.addEventListener("languagechange", () => {
  if (languageMode === "auto") applyLanguage();
});
fields.chooseTheme.addEventListener("click", showThemes);
fields.texture.addEventListener("change", changeTexture);
fields.textBlock.addEventListener("change", () => chooseBlock(fields.textBlock.value));
fields.name.addEventListener("input", () => {
  usesUntitledName = false;
  template.name = fields.name.value;
});
fields.author.addEventListener("input", () => { template.author = fields.author.value; });
fields.credit.addEventListener("change", () => { template.creditLayout = fields.credit.value; queueRender(); });
fields.structure.addEventListener("change", () => {
  const selected = fields.structure.value;
  delete template.header;
  delete template.layout;
  delete template.emphasis;
  if (LAYOUTS.includes(selected)) {
    template.layout = selected;
    if (selected === "manuscript") template.emphasis = "last";
  } else if (selected) {
    template.header = selected;
  }
  template.canvas.paddingX = Math.min(template.canvas.paddingX, maxHorizontalPadding(template.canvas.width));
  syncTemplate();
});
fields.emphasis.addEventListener("change", () => {
  template.emphasis = fields.emphasis.value;
  queueRender();
});
fields.up.addEventListener("click", () => moveBlock(-1));
fields.down.addEventListener("click", () => moveBlock(1));
fields.note.addEventListener("change", queueRender);

bindControls(fields.text, "text", NUMERIC_TEXT, () => template.typography[activeTextBlock]);
bindControls(fields.paper, "canvas", NUMERIC_CANVAS, () => template.canvas);
for (const button of fields.alignment) {
  button.addEventListener("click", () => {
    template.typography[activeTextBlock].alignment = button.dataset.align;
    button.parentElement.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    queueRender();
  });
}
for (const button of fields.samples) {
  button.addEventListener("click", () => {
    sample = button.dataset.sample;
    for (const item of fields.samples) item.setAttribute("aria-pressed", String(item === button));
    byID("stage").scrollTop = 0;
    queueRender();
  });
}
fields.tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => showPanel(tab.dataset.tab));
  tab.addEventListener("keydown", event => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const last = fields.tabs.length - 1;
    const target = event.key === "Home" ? 0 : event.key === "End" ? last
      : (index + (event.key === "ArrowLeft" ? -1 : 1) + fields.tabs.length) % fields.tabs.length;
    showPanel(fields.tabs[target].dataset.tab, true);
  });
});

chooseFile("open-template", fields.templateFile, ([file]) => withFiles("status.openingTemplate", () => openTemplate(file)));
fields.previewImage.addEventListener("click", () => fields.imageFile.click());
chooseFile("choose-image", fields.imageFile, ([file]) => withFiles(() => t("status.loadingImage", { image: imageLabel() }), async () => {
  const background = await loadBackground(file);
  if (!placesImageOutsideBody(template) && (!resources.background || resources.background.preset)) {
    template.canvas.imageMode = "width";
    fields.imageMode.value = "width";
  }
  const action = resources.background ? "status.imageReplaced" : "status.imageImported";
  resources.background = background;
  syncImageFields();
  queueRender();
  notice(() => t(action, { image: imageLabel() }));
}));
chooseFile("choose-font", fields.fontFile, ([file]) => withFiles("status.loadingFont", async () => {
  if (resources.fonts.size >= LIMITS.fonts) throw new StudioError("error.addFontLimit");
  const kind = activeTextBlock;
  const font = await loadFont(file);
  const key = "font-" + crypto.randomUUID();
  resources.fonts.set(key, font);
  template.typography[kind].family = key;
  syncTextFields();
  queueRender();
  notice(() => t("status.fontApplied", { block: t(BLOCKS[kind].labelKey) }));
}));
chooseFile("choose-license", fields.licenseFile, files => {
  const added = files.filter(file => file.size && ["txt", "md"].includes(fileExtension(file.name)));
  if (!added.length) {
    notice("status.invalidLicense", true);
    return;
  }
  resources.licenses.push(...added);
  syncLicenseList();
});
byID("remove-image").addEventListener("click", () => {
  resources.background = null;
  syncImageFields();
  queueRender();
  byID("choose-image").focus();
});
byID("remove-font").addEventListener("click", () => {
  const id = template.typography[activeTextBlock].family;
  const font = resources.fonts.get(id);
  if (!font) return;
  document.fonts.delete(font.face);
  resources.fonts.delete(id);
  for (const kind of TEXT_BLOCKS) {
    if (template.typography[kind].family === id) template.typography[kind].family = defaultTextStyle(kind).family;
  }
  syncTextFields();
  queueRender();
  fields.family.focus();
});
fields.export.addEventListener("click", () => withFiles("status.exportingTemplate", exportTemplate));

applyLanguage();
document.fonts.ready.then(queueRender);
