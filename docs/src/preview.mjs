const fontFamilies = {
  song: '"Songti SC", "Noto Serif CJK SC", SimSun, serif',
  sans: '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
  kai: '"Kaiti SC", KaiTi, serif',
  brush: '"Xingkai SC", "Kaiti SC", KaiTi, serif'
};

const samples = {
  short: {
    date: "摘录于 2026/12/01",
    excerpt: [
      "走到窗前，我才发觉这一整天，都是在等这场雨。",
      "雨落下来，街上的灯就一盏一盏地亮了。"
    ],
    book: "微光手记",
    author: "林序",
    note: "我想记下的是等雨的那一刻。"
  },
  long: {
    date: "摘录于 2026/12/01",
    excerpt: [
      "天还没亮，渡口已经有人等船。卖茶的人支起炉子，第一壶水开了，白汽顺着江风往街上走。",
      "我在檐下等了一会儿。那封写到一半的信还放在衣袋里，纸角已经磨白，里面的话却总觉得还有一句没有说完。",
      "船来了以后，大家把脚边的篮子依次递过去。一个孩子问什么时候才能看见对岸，大人指了指水面，说再等一会儿，雾散些就看见了。",
      "后来我想起那个早晨，最清楚的是茶壶落回炉子时轻轻的一响，还有风把河边的草吹向同一边。"
    ],
    book: "远路",
    author: "林序",
    note: "这里适合用长摘录试一下行距和段间距。"
  }
};

const graphemes = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("zh", { granularity: "grapheme" }) : null;
const characters = value => graphemes
  ? Array.from(graphemes.segment(value), item => item.segment) : Array.from(value);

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
  const tokens = paragraph.match(/[A-Za-z0-9]+(?:[’'-][A-Za-z0-9]+)*|[^A-Za-z0-9\s]|\s+/gu) ?? [];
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

function textBlock(context, kind, paragraphs, width, style, customFonts) {
  setFont(context, style, customFonts);
  const metrics = context.measureText("国Ag");
  const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent;
  const fontHeight = ascent + (metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent);
  const lineHeight = Math.max(fontHeight, style.size * style.lineHeight);
  let height = 0;
  const lines = [];
  paragraphs.forEach((paragraph, index) => {
    if (index) height += style.paragraphSpacing;
    for (const line of wrapParagraph(context, paragraph, width, style)) {
      lines.push({ ...line, y: height + (lineHeight - fontHeight) / 2 + ascent });
      height += lineHeight;
    }
  });
  return { kind, paragraphs, height: Math.ceil(height), style, lines };
}

function blocksForSample(context, template, resources, sampleKey, includesNote) {
  const sample = samples[sampleKey];
  const width = template.canvas.width - 2 * template.canvas.paddingX;
  const credit = ["《" + sample.book + "》", sample.author];
  const paragraphs = {
    date: [sample.date], excerpt: sample.excerpt,
    bookCredit: template.creditLayout === "inline" ? [credit.join(" · ")] : credit,
    note: includesNote ? [sample.note] : []
  };
  const boxes = [];
  for (const { type, enabled } of template.blocks) {
    if (!enabled) continue;
    if (type === "divider") boxes.push({ kind: type, height: 1 });
    else if (type === "quotation") boxes.push({ kind: type, height: 39 });
    else if (paragraphs[type]?.length) boxes.push(textBlock(context, type, paragraphs[type], width, template.typography[type], resources.fonts));
  }
  return boxes;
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
      const scale = Math.max(width / imageWidth, height / imageHeight);
      const w = imageWidth * scale;
      const h = imageHeight * scale;
      context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
    }
    context.restore();
  }

  if (paper.frame) {
    context.strokeStyle = paper.accent;
    context.lineWidth = 1;
    context.strokeRect(5.5, 5.5, width - 11, height - 11);
  }
}

function paintText(context, box, resources, x, top, width) {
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
  const boxes = blocksForSample(context, template, resources, sample, includesNote);
  const height = Math.ceil(2 * paper.paddingY + boxes.reduce((sum, box) => sum + box.height, 0)
    + Math.max(0, boxes.length - 1) * paper.blockSpacing);
  const ratio = thumbnail ? Math.min(1.5, 600 / Math.max(width, height))
    : Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.ceil(width * ratio));
  canvas.height = Math.max(1, Math.ceil(height * ratio));
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  context.imageSmoothingQuality = "high";
  paintPaper(context, paper, resources.background?.image, width, height);

  let top = paper.paddingY;
  const x = paper.paddingX;
  const column = width - 2 * x;
  for (const box of boxes) {
    if (box.kind === "divider") {
      context.fillStyle = paper.accent;
      context.fillRect(x, top, column, 1);
    } else if (box.kind === "quotation") {
      context.font = '44px Georgia, serif';
      context.fillStyle = paper.accent;
      context.textAlign = "left";
      context.textBaseline = "alphabetic";
      context.fillText("“", x, top + 36);
    } else {
      paintText(context, box, resources, x, top, column);
    }
    top += box.height + paper.blockSpacing;
  }
  if (!thumbnail) {
    canvas.style.width = width + "px";
    canvas.setAttribute("aria-label", "示例书摘 · " + boxes.flatMap(box => box.paragraphs ?? []).join(" "));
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
