import { HEADERS, fixedTextBlock, leadingColumnWidth, placesImageOutsideBody } from "./manifest.mjs?v=04c354447011";

const fontFamilies = {
  song: '"Songti SC", "Noto Serif CJK SC", SimSun, serif',
  sans: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
  kai: '"Kaiti SC", KaiTi, serif',
  brush: '"Xingkai SC", "Kaiti SC", KaiTi, serif'
};

const samples = {
  short: {
    date: "摘录于 2026/12/02",
    excerpt: [
      "走到窗前，我才发觉这一整天，都是在等这场雨。",
      "雨落下来，街上的灯就一盏一盏地亮了。"
    ],
    book: "微光手记",
    chapter: "第十二章 · 等雨",
    author: "林序",
    note: "我想记下的是等雨的那一刻。"
  },
  long: {
    date: "摘录于 2026/12/02",
    excerpt: [
      "天还没亮，渡口已经有人等船。卖茶的人支起炉子，第一壶水开了，白汽顺着江风往街上走。",
      "我在檐下等了一会儿。那封写到一半的信还放在衣袋里，纸角已经磨白，里面的话却总觉得还有一句没有说完。",
      "船来了以后，大家把脚边的篮子依次递过去。一个孩子问什么时候才能看见对岸，大人指了指水面，说再等一会儿，雾散些就看见了。",
      "后来我想起那个早晨，最清楚的是茶壶落回炉子时轻轻的一响，还有风把河边的草吹向同一边。"
    ],
    book: "远路",
    chapter: "第五章 · 渡口",
    author: "林序",
    note: "这里适合用长摘录试一下行距和段间距。"
  }
};

const graphemes = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("zh", { granularity: "grapheme" }) : null;
const sentences = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("zh", { granularity: "sentence" }) : null;
const characters = value => graphemes
  ? Array.from(graphemes.segment(value), item => item.segment) : Array.from(value);

const verticalForms = {
  "《": "︽", "》": "︾", "〈": "︿", "〉": "﹀", "「": "﹁", "」": "﹂",
  "『": "﹃", "』": "﹄", "（": "︵", "）": "︶", "、": "︑", "。": "︒",
  "，": "︐", "：": "︓", "；": "︔", "！": "︕", "？": "︖"
};
const closingPunctuation = /^[、。，．！？；：）】》〉」』”’]/u;
const openingPunctuation = /[（【《〈「『“‘]$/u;

const sampleDate = new Date(Date.UTC(2026, 11, 2));
const calendarSample = [
  String(sampleDate.getUTCDate()),
  new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", timeZone: "UTC" }).format(sampleDate),
  new Intl.DateTimeFormat("zh-CN", { weekday: "long", timeZone: "UTC" }).format(sampleDate)
];

function setFont(context, style, customFonts) {
  const custom = customFonts.get(style.family);
  const family = custom ? '"' + custom.family + '", "Songti SC", serif' : fontFamilies[style.family];
  context.font = (style.italic ? "italic " : "") + style.weight + " " + style.size + "px " + (family || fontFamilies.song);
}

function textWidth(context, text, spacing) {
  return context.measureText(text).width + Math.max(0, characters(text).length - 1) * spacing;
}

function wrapParagraph(context, paragraph, width, style) {
  const indent = style.indent * style.size;
  const wrap = [];
  let line = "";
  const tokens = [];
  const parts = paragraph.match(/[A-Za-z0-9]+(?:[’'-][A-Za-z0-9]+)*|[^A-Za-z0-9\s]|\s+/gu) ?? [];
  for (const part of parts) {
    const previous = tokens.at(-1);
    if (previous?.trim() && (closingPunctuation.test(part) || openingPunctuation.test(previous))) {
      tokens[tokens.length - 1] += part;
    } else {
      tokens.push(part);
    }
  }
  const available = () => wrap.length ? width : width - indent;
  function finishLine() {
    wrap.push({ text: line.trimEnd(), inset: wrap.length ? 0 : indent, last: false });
    line = "";
  }
  for (const token of tokens) {
    if (!line && !token.trim()) continue;
    if (line && textWidth(context, line + token, style.letterSpacing) > available()) finishLine();
    if (!line && !token.trim()) continue;
    if (textWidth(context, token, style.letterSpacing) <= available() - textWidth(context, line, style.letterSpacing) || token.length <= 1) {
      line += token;
    } else {
      for (const char of characters(token)) {
        if (line && textWidth(context, line + char, style.letterSpacing) > available()) finishLine();
        line += char;
      }
    }
  }
  if (line || !wrap.length) finishLine();
  wrap.at(-1).last = true;
  return wrap;
}

function textBlock(context, kind, paragraphs, width, style, customFonts, emphasis) {
  setFont(context, style, customFonts);
  const metrics = context.measureText("国Ag");
  const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
  const fontHeight = ascent + (metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent);
  const lineHeight = Math.max(fontHeight, style.size * style.lineHeight);
  let height = 0;
  const lines = [];
  const emphasizedParagraph = emphasis === "first" ? 0 : paragraphs.length - 1;
  paragraphs.forEach((paragraph, index) => {
    if (index) height += style.paragraphSpacing;
    let highlight;
    if (emphasis && index === emphasizedParagraph) {
      const segments = sentences ? Array.from(sentences.segment(paragraph))
        : Array.from(paragraph.matchAll(/[^。！？]+[。！？]*/g), match => ({ segment: match[0], index: match.index }));
      const chosen = emphasis === "first" ? segments[0] : segments.at(-1);
      if (chosen) highlight = [chosen.index, chosen.index + chosen.segment.trimEnd().length];
    }
    let cursor = 0;
    for (const line of wrapParagraph(context, paragraph, width, style)) {
      const result = { ...line, y: height + (lineHeight - fontHeight) / 2 + ascent };
      if (highlight) {
        const offset = paragraph.indexOf(line.text, cursor);
        if (offset >= 0) {
          cursor = offset + line.text.length;
          const start = Math.max(offset, highlight[0]);
          const end = Math.min(cursor, highlight[1]);
          if (start < end) result.underline = [start - offset, end - offset];
        }
      }
      lines.push(result);
      height += lineHeight;
    }
  });
  return { kind, paragraphs, height: Math.ceil(height), style, lines };
}

function blocksForSample(context, template, resources, sample, width, includesNote) {
  const credit = ["《" + sample.book + "》", sample.author];
  const compactDate = template.layout ? sample.date.slice(-10).replaceAll("/", ".") : sample.date;
  const paragraphs = {
    date: [compactDate], excerpt: sample.excerpt,
    bookCredit: template.layout === "chapterTab" ? [sample.author]
      : template.creditLayout === "inline" ? [credit.join(" · ")] : credit,
    note: includesNote ? [sample.note] : []
  };
  const boxes = [];
  for (const { type, enabled } of template.blocks) {
    if (!enabled || type === fixedTextBlock(template)) continue;
    if (type === "divider") boxes.push({ kind: type, height: 1 });
    else if (type === "quotation") boxes.push({ kind: type, height: 39 });
    else if (paragraphs[type]?.length) {
      const emphasis = type === "excerpt" && template.layout === "manuscript" ? template.emphasis ?? "last" : undefined;
      boxes.push(textBlock(context, type, paragraphs[type], width, template.typography[type], resources.fonts, emphasis));
    }
  }
  return boxes;
}

function headerForSample(context, template, resources, sample) {
  const { header, canvas: { width, paddingX, paddingY } } = template;
  const column = width - 2 * paddingX;
  if (template.layout === "bookplate") {
    const style = template.typography.bookCredit;
    const coverWidth = Math.min(68, Math.floor(column * .32));
    const coverHeight = Math.ceil(coverWidth * 1.36);
    const labelWidth = column - coverWidth - 16;
    const title = textBlock(context, "bookCredit", [sample.book], labelWidth, style, resources.fonts);
    const authorStyle = { ...style, size: Math.max(9, Math.min(16, style.size * .56)), weight: "400" };
    const author = textBlock(context, "bookCredit", [sample.author], labelWidth, authorStyle, resources.fonts);
    const rowHeight = Math.max(coverHeight, title.height + 4 + author.height);
    return {
      kind: "bookplate", spoken: [sample.book, sample.author], title, author, rowHeight, labelWidth,
      coverWidth, coverHeight, height: paddingY + rowHeight + 16
    };
  }
  if (!header) return null;
  const style = template.typography[HEADERS[header]];
  if (header === "calendar") {
    const sizes = [Math.min(style.size * 3.35, width * .26), style.size, Math.max(9, style.size * .68)];
    let top = paddingY;
    const labels = calendarSample.map((text, index) => {
      const size = sizes[index];
      const height = Math.ceil(size * 1.22);
      const label = { text, size, x: width / 2, y: top + height / 2, width: column };
      top += height + (index === 0 ? 5 : 3);
      return label;
    });
    const ruleY = top + 11;
    return { kind: header, style, labels, spoken: calendarSample, height: ruleY + 1, ruleY };
  }

  const spoken = ["《" + sample.book + "》", sample.author].filter(Boolean);
  const groups = spoken.map(characters);
  const inset = Math.min(68, Math.max(24, paddingY));
  const cell = Math.max(style.size * 1.2, style.size * style.lineHeight + style.letterSpacing);
  const pitch = Math.min(Math.max(style.size * 1.42, style.size + 8), column / groups.length);
  const maxColumns = Math.max(groups.length, Math.floor(column / pitch + .00001));
  const glyphCount = groups.reduce((count, group) => count + group.length, 0);
  // Grow the header vertically when the metadata needs more room than the default columns.
  const rows = Math.max(6, Math.floor((Math.max(width * .62, 220) - 2 * inset) / cell),
    Math.ceil(glyphCount / (maxColumns - groups.length + 1)));
  const counts = groups.map(group => Math.ceil(group.length / rows));
  const span = pitch * counts.reduce((sum, count) => sum + count, 0);
  let left = paddingX;
  if (style.alignment === "center") left += (column - span) / 2;
  if (style.alignment === "right") left += column - span;
  const labels = groups.flatMap((group, groupIndex) => {
    const count = counts[groupIndex];
    const output = group.map((char, index) => {
      const columnIndex = Math.floor(index * count / group.length);
      const first = Math.ceil(columnIndex * group.length / count);
      return {
        text: verticalForms[char] ?? char,
        size: style.size,
        x: left + (count - columnIndex - .5) * pitch,
        y: inset + (index - first + .5) * cell,
        width: pitch
      };
    });
    left += count * pitch;
    return output;
  });
  const usedRows = Math.max(...groups.map((group, index) => Math.ceil(group.length / counts[index])));
  const photoHeight = header === "photo" ? Math.ceil(width * .66) : 0;
  return { kind: header, style, labels, spoken, height: Math.max(photoHeight, Math.ceil(2 * inset + usedRows * cell)) };
}

function paintCover(context, image, width, height) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
}

function inkOnAccent(accent) {
  const value = Number.parseInt(accent.slice(1), 16);
  const luma = ((value >> 16) & 255) * .2126 + ((value >> 8) & 255) * .7152 + (value & 255) * .0722;
  return luma > 145 ? "#242820" : "#F6EAD4";
}

function paintBookplate(context, header, paper, resources) {
  const { paddingX: x, paddingY: y, accent, width } = paper;
  const { title, author, rowHeight, coverWidth, coverHeight, labelWidth } = header;
  const coverTop = y + (rowHeight - coverHeight) / 2;
  context.save();
  context.beginPath();
  context.rect(x, coverTop, coverWidth, coverHeight);
  context.clip();
  context.fillStyle = accent;
  context.fillRect(x, coverTop, coverWidth, coverHeight);
  context.fillStyle = "#14231945";
  context.fillRect(x, coverTop, 4, coverHeight);
  const ink = inkOnAccent(accent);
  context.strokeStyle = ink + "80";
  context.lineWidth = 2;
  for (const offset of [0, 13]) {
    context.beginPath();
    context.moveTo(x + 4, coverTop + coverHeight - 8 + offset);
    context.lineTo(x + coverWidth, coverTop + coverHeight - 34 + offset);
    context.stroke();
  }
  context.fillStyle = ink;
  context.beginPath();
  context.arc(x + coverWidth * .81, coverTop + coverHeight * .72, 3, 0, 2 * Math.PI);
  context.fill();
  context.font = '13px "Songti SC", serif';
  context.textAlign = "left";
  context.textBaseline = "top";
  const name = characters(header.spoken[0]);
  context.fillText(name.slice(0, 2).join(""), x + 11, coverTop + 10);
  if (name.length > 2) context.fillText(name.slice(2).join(""), x + 11, coverTop + 27, coverWidth - 15);
  context.restore();

  const labelX = x + coverWidth + 16;
  const labelTop = y + (rowHeight - title.height - author.height - 4) / 2;
  paintText(context, title, resources, labelX, labelTop, labelWidth);
  paintText(context, author, resources, labelX, labelTop + title.height + 4, labelWidth);
  context.fillStyle = accent + "50";
  context.fillRect(x, header.height - 1, width - 2 * x, 1);
}

function paintSide(context, template, resources, sample, leading, photoHeight, height) {
  const { canvas: paper, layout } = template;
  if (layout === "manuscript") {
    context.fillStyle = paper.accent + "66";
    context.fillRect(Math.max(0, paper.paddingX - 17), 0, 1, height);
    return;
  }
  if (!leading) return;
  context.fillStyle = paper.accent;
  context.fillRect(0, 0, leading, height);
  if (layout === "postcard") {
    const image = resources.background?.image;
    if (!image) return;
    context.save();
    context.beginPath();
    context.rect(0, 0, leading, photoHeight);
    context.clip();
    context.globalAlpha = paper.imageOpacity / 100;
    paintCover(context, image, leading, photoHeight);
    context.restore();
    return;
  }
  const top = Math.max(21, paper.paddingY);
  const ink = inkOnAccent(paper.accent);
  for (const [text, fraction, size, step] of [
    [sample.chapter, .31, 12, 15],
    [sample.book, .67, 19, 23]
  ]) {
    context.fillStyle = size === 12 ? ink + "DB" : ink;
    context.font = size + 'px "Songti SC", serif';
    context.textAlign = "center";
    context.textBaseline = "middle";
    characters(text).forEach((char, index) => {
      context.fillText(verticalForms[char] ?? char, leading * fraction, top + (index + .5) * step, leading * .33);
    });
  }
}

function paintHeader(context, header, paper, resources) {
  if (header.kind === "bookplate") {
    paintBookplate(context, header, paper, resources);
    return;
  }
  const { width } = paper;
  if (header.kind === "photo") {
    context.save();
    context.beginPath();
    context.rect(0, 0, width, header.height);
    context.clip();
    context.fillStyle = paper.accent;
    context.fillRect(0, 0, width, header.height);
    if (resources.background?.image) {
      context.globalAlpha = paper.imageOpacity / 100;
      paintCover(context, resources.background.image, width, header.height);
      context.globalAlpha = 1;
      const shade = context.createLinearGradient(0, 0, width, 0);
      shade.addColorStop(0, paper.accent + "99");
      shade.addColorStop(1, paper.accent + "14");
      context.fillStyle = shade;
      context.fillRect(0, 0, width, header.height);
    }
    context.restore();
  }

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = header.style.color;
  for (const label of header.labels) {
    setFont(context, { ...header.style, size: label.size }, resources.fonts);
    context.fillText(label.text, label.x, label.y, label.width);
  }
  if (header.ruleY != null) {
    const ruleWidth = Math.min(50, (width - 2 * paper.paddingX) * .24);
    context.fillStyle = paper.accent;
    context.fillRect((width - ruleWidth) / 2, header.ruleY, ruleWidth, 1);
  }
}

function paintPaper(context, paper, image, width, height) {
  context.fillStyle = paper.background;
  context.fillRect(0, 0, width, height);

  if (paper.texture !== "plain") {
    context.save();
    const spacing = paper.texture === "grid" ? 20 : 28;
    context.globalAlpha = .16;
    context.strokeStyle = paper.accent;
    context.lineWidth = .5;
    context.beginPath();
    for (let y = .25; y < height; y += spacing) {
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    if (paper.texture === "grid") {
      for (let x = .25; x < width; x += spacing) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
    }
    context.stroke();
    context.restore();
  }

  if (image && paper.imageOpacity > 0) {
    context.save();
    context.globalAlpha = paper.imageOpacity / 100;
    const imageWidth = image.naturalWidth;
    const imageHeight = image.naturalHeight;
    if (paper.imageMode === "tile") {
      const scale = Math.min(120 / imageWidth, 360 / imageHeight);
      const tile = document.createElement("canvas");
      tile.width = Math.max(1, Math.ceil(imageWidth * scale));
      tile.height = Math.max(1, Math.ceil(imageHeight * scale));
      tile.getContext("2d").drawImage(image, 0, 0, tile.width, tile.height);
      context.fillStyle = context.createPattern(tile, "repeat");
      context.fillRect(0, 0, width, height);
    } else if (paper.imageMode === "width") {
      context.drawImage(image, 0, 0, width, width * imageHeight / imageWidth);
    } else {
      paintCover(context, image, width, height);
    }
    context.restore();
  }
}

function paintText(context, box, resources, x, top, width, accent) {
  const { style } = box;
  setFont(context, style, resources.fonts);
  context.fillStyle = style.color;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  for (const line of box.lines) {
    const remaining = width - line.inset - textWidth(context, line.text, style.letterSpacing);
    const alignmentOffset = style.alignment === "right" ? remaining : style.alignment === "center" ? remaining / 2 : 0;
    let start = x + line.inset + Math.max(0, alignmentOffset);
    const charList = characters(line.text);
    const justification = style.alignment === "justify" && !line.last && charList.length > 1
      ? Math.max(0, remaining) / (charList.length - 1) : 0;
    const spacing = style.letterSpacing + justification;
    if (line.underline) {
      const [from, to] = line.underline;
      const distance = index => index === 0 ? 0 : textWidth(context, line.text.slice(0, index), spacing) + spacing;
      const x1 = start + distance(from);
      const x2 = start + Math.min(width - line.inset, distance(to));
      const y = top + line.y + Math.max(2, style.size * .12);
      context.save();
      context.strokeStyle = accent;
      context.lineWidth = Math.max(1.5, style.size * .1);
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(x1, y);
      context.quadraticCurveTo((x1 + x2) / 2, y + .8, x2, y - .4);
      context.stroke();
      context.restore();
    }
    if (spacing === 0) {
      context.fillText(line.text, start, top + line.y);
      continue;
    }
    for (const char of charList) {
      context.fillText(char, start, top + line.y);
      start += context.measureText(char).width + spacing;
    }
  }
}

export function renderCard(canvas, template, resources, { sample = "short", includesNote = false, thumbnail = false } = {}) {
  const paper = template.canvas;
  const width = paper.width;
  const context = canvas.getContext("2d", { alpha: false });
  const shown = samples[sample];
  const leading = leadingColumnWidth(width, template.layout);
  const column = width - leading - 2 * paper.paddingX;
  const header = headerForSample(context, template, resources, shown);
  const boxes = blocksForSample(context, template, resources, shown, column, includesNote);
  const photo = header?.kind === "photo";
  const bodyTop = header ? header.height + (photo ? paper.paddingY : paper.blockSpacing) : paper.paddingY;
  const naturalHeight = bodyTop + paper.paddingY + boxes.reduce((sum, box) => sum + box.height, 0)
    + Math.max(0, boxes.length - 1) * paper.blockSpacing;
  const postcardHeight = template.layout === "postcard" ? Math.ceil(leading * .8) : 0;
  let minimumHeight = postcardHeight;
  if (template.layout === "manuscript") minimumHeight = Math.ceil(width * .82);
  if (template.layout === "chapterTab") {
    minimumHeight = Math.max(Math.ceil(width * .85), Math.max(21, paper.paddingY) + Math.max(
      characters(shown.book).length * 23, characters(shown.chapter).length * 15
    ) + paper.paddingY);
  }
  const height = Math.ceil(Math.max(minimumHeight, naturalHeight));
  const ratio = thumbnail ? Math.min(1.5, 600 / Math.max(width, height))
    : Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.ceil(width * ratio));
  canvas.height = Math.max(1, Math.ceil(height * ratio));
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  context.imageSmoothingQuality = "high";
  paintPaper(context, paper, placesImageOutsideBody(template) ? null : resources.background?.image, width, height);
  paintSide(context, template, resources, shown, leading, postcardHeight, height);
  if (header) paintHeader(context, header, paper, resources);
  if (paper.frame) {
    context.strokeStyle = paper.accent;
    context.lineWidth = 1;
    context.strokeRect(5.5, 5.5, width - 11, height - 11);
  }

  let top = bodyTop;
  const x = leading + paper.paddingX;
  const slack = Math.max(0, minimumHeight - naturalHeight);
  const footer = boxes.at(-1)?.kind === "bookCredit" ? boxes.length - 1 : -1;
  const beforeFooter = footer > 0 && boxes[footer - 1].kind === "divider" ? footer - 1 : footer;
  const beforeBody = boxes.findIndex(box => box.kind === "excerpt");
  for (const [index, box] of boxes.entries()) {
    if (beforeFooter > beforeBody && (index === beforeBody || index === beforeFooter)) top += slack / 2;
    if (box.kind === "divider") {
      const manuscript = template.layout === "manuscript";
      context.fillStyle = manuscript ? paper.accent + "80" : paper.accent;
      context.fillRect(x, top, manuscript ? Math.min(110, column) : column, 1);
    } else if (box.kind === "quotation") {
      context.font = '44px Georgia, serif';
      context.fillStyle = paper.accent;
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      context.fillText("“", x, top + 36);
    } else {
      paintText(context, box, resources, x, top, column, paper.accent);
    }
    top += box.height + paper.blockSpacing;
  }
  if (!thumbnail) {
    canvas.style.width = width + "px";
    const rail = template.layout === "chapterTab" ? [shown.book, shown.chapter] : [];
    const text = [...rail, ...(header?.spoken ?? []), ...boxes.flatMap(box => box.paragraphs ?? [])];
    canvas.setAttribute("aria-label", "示例书摘 · " + text.join(" "));
  }
  return { width, height };
}

export async function thumbnailFor(template, resources, includesNote) {
  const canvas = document.createElement("canvas");
  renderCard(canvas, template, resources, { thumbnail: true, includesNote });
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("无法生成模板预览图。")), "image/png");
  });
}
