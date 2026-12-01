import { newTemplate, normalizeTemplate } from "./manifest.mjs";

export const TEMPLATE_THEMES = [
  { name: "页边札记", caption: "日期开篇，出处靠右" },
  {
    name: "窄幅书签",
    caption: "竖长画幅，放大引号",
    canvas: {
      width: 286, paddingX: 32, paddingY: 36, blockSpacing: 14,
      background: "#22242B", accent: "#D6B892", frame: false
    },
    blocks: ["quotation", "excerpt", "divider", "bookCredit"],
    typography: {
      excerpt: { size: 21, color: "#FAF4E9", lineHeight: 1.65, paragraphSpacing: 15, indent: 0 },
      date: { color: "#D6B892" },
      bookCredit: { family: "sans", size: 12, color: "#E8CFAE" },
      note: { color: "#E8CFAE" }
    }
  },
  {
    name: "横幅金句",
    caption: "宽幅居中，出处单行",
    canvas: {
      width: 680, paddingX: 48, paddingY: 35, blockSpacing: 20,
      background: "#EDF1F6", accent: "#637B96", frame: false
    },
    blocks: ["excerpt", "bookCredit"],
    creditLayout: "inline",
    typography: {
      excerpt: {
        family: "sans", size: 26, weight: "700", color: "#233348",
        alignment: "center", lineHeight: 1.4, paragraphSpacing: 4, indent: 0
      },
      date: { alignment: "center", color: "#4C6079" },
      bookCredit: { family: "sans", size: 13, alignment: "center", color: "#4C6079" },
      note: { alignment: "center", color: "#4C6079" }
    }
  },
  {
    name: "书名扉页",
    caption: "书名置顶，分隔正文",
    canvas: {
      width: 446, paddingX: 42, paddingY: 38, blockSpacing: 16,
      background: "#FEFCF7", accent: "#617A86", frame: false
    },
    blocks: ["bookCredit", "date", "divider", "excerpt"],
    creditLayout: "inline",
    typography: {
      excerpt: { size: 20, color: "#29343B", lineHeight: 1.7, paragraphSpacing: 13, indent: 0 },
      date: { color: "#596A71", letterSpacing: .5 },
      bookCredit: { size: 26, weight: "700", color: "#253F4E", alignment: "left", lineHeight: 1.3 },
      note: { color: "#43555F" }
    }
  },
  {
    name: "留白诗笺",
    caption: "居中排版，上下宽留白",
    paper: "paper-xuan-fibers.png",
    canvas: {
      width: 440, paddingX: 58, paddingY: 76, blockSpacing: 30,
      background: "#F9F6EF", accent: "#8D796B", imageOpacity: 38, frame: false
    },
    blocks: ["excerpt", "bookCredit"],
    typography: {
      excerpt: {
        family: "kai", size: 22, color: "#3C342F", alignment: "center",
        lineHeight: 1.9, letterSpacing: .4, paragraphSpacing: 21, indent: 0
      },
      date: { alignment: "center", color: "#66574F" },
      bookCredit: { family: "kai", size: 13, alignment: "center", color: "#66574F" },
      note: { family: "kai", alignment: "center", color: "#66574F" }
    }
  },
  {
    name: "摘录与批注",
    caption: "分隔摘录和阅读笔记",
    previewNote: true,
    canvas: {
      width: 458, paddingX: 38, paddingY: 36, blockSpacing: 16,
      background: "#F8F9FB", accent: "#7D8D9D", texture: "grid", frame: false
    },
    blocks: ["excerpt", "divider", "note", "bookCredit"],
    creditLayout: "inline",
    typography: {
      excerpt: { size: 20, color: "#232A33", lineHeight: 1.65, paragraphSpacing: 12, indent: 0 },
      date: { color: "#526171" },
      bookCredit: { family: "sans", size: 12, color: "#526171" },
      note: { family: "kai", size: 18, color: "#34536F", lineHeight: 1.55 }
    }
  }
];

export function styleForTheme(theme) {
  const draft = newTemplate();
  Object.assign(draft.canvas, theme.canvas);
  if (theme.paper) draft.canvas.imageMode = "tile";
  if (theme.blocks) draft.blocks = theme.blocks.map(type => ({ type, enabled: true }));
  if (theme.creditLayout) draft.creditLayout = theme.creditLayout;
  for (const [kind, style] of Object.entries(theme.typography ?? {})) {
    Object.assign(draft.typography[kind], style);
  }
  const { canvas, blocks, creditLayout, typography } = normalizeTemplate(draft);
  return { canvas, blocks, creditLayout, typography };
}
