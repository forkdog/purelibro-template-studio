import { newTemplate, normalizeTemplate } from "./manifest.mjs";

export const TEMPLATE_THEMES = [
  { name: "页边札记" },
  {
    name: "极简黑白",
    canvas: {
      paddingX: 44, paddingY: 44, blockSpacing: 24, background: "#FFFFFF", accent: "#A4A8AD", frame: false
    },
    blocks: ["excerpt", "divider", "bookCredit"],
    creditLayout: "inline",
    typography: {
      excerpt: { family: "sans", size: 22, weight: "500", color: "#202124", lineHeight: 1.6, paragraphSpacing: 17, indent: 0 },
      date: { color: "#565C64", weight: "500" },
      bookCredit: { family: "sans", size: 12, alignment: "left", color: "#454C54" },
      note: { family: "sans", color: "#565C64" }
    }
  },
  {
    name: "蓝调杂志",
    canvas: {
      width: 444, paddingX: 36, paddingY: 34, blockSpacing: 14,
      background: "#E9F0F6", accent: "#587698", texture: "grid", frame: false
    },
    blocks: ["date", "divider", "excerpt", "bookCredit"],
    creditLayout: "inline",
    typography: {
      excerpt: { size: 26, weight: "700", color: "#192E47", lineHeight: 1.55, paragraphSpacing: 12, indent: 0 },
      date: { size: 12, weight: "700", color: "#405F82", letterSpacing: 1.5 },
      bookCredit: { family: "sans", size: 12, weight: "500", alignment: "left", color: "#405F82" },
      note: { family: "sans", color: "#354D66" }
    }
  },
  {
    name: "宣纸手记",
    paper: "paper-xuan-fibers.png",
    canvas: {
      paddingX: 36, paddingY: 40, blockSpacing: 18, background: "#F8F3E8", accent: "#93896F", imageOpacity: 44
    },
    blocks: ["date", "excerpt", "bookCredit"],
    typography: {
      excerpt: { family: "kai", size: 24, color: "#332E22", lineHeight: 1.8, alignment: "justify", paragraphSpacing: 15 },
      date: { family: "kai", size: 14, color: "#635641" },
      bookCredit: { family: "brush", size: 17, color: "#584C39" },
      note: { family: "kai", color: "#635641" }
    }
  },
  {
    name: "牛皮信笺",
    paper: "paper-kraft.png",
    canvas: {
      width: 408, paddingX: 33, paddingY: 34, blockSpacing: 16,
      background: "#FBEDD9", accent: "#936644", imageOpacity: 51, frame: false
    },
    blocks: ["date", "quotation", "excerpt", "divider", "bookCredit"],
    typography: {
      excerpt: { size: 21, color: "#36261B", lineHeight: 1.65, paragraphSpacing: 13 },
      date: { family: "kai", size: 14, color: "#593F2C" },
      bookCredit: { alignment: "left", color: "#593F2C" },
      note: { color: "#593F2C" }
    }
  },
  {
    name: "深夜阅读",
    canvas: {
      paddingX: 32, paddingY: 40, blockSpacing: 21, background: "#1C2739", accent: "#849DBE", frame: false
    },
    blocks: ["date", "excerpt", "divider", "bookCredit"],
    creditLayout: "inline",
    typography: {
      excerpt: { size: 24, color: "#F3ECE0", lineHeight: 1.65, paragraphSpacing: 18, alignment: "center", indent: 0 },
      date: { alignment: "center", color: "#B8CAE1" },
      bookCredit: { family: "sans", size: 12, alignment: "center", color: "#B8CAE1" },
      note: { alignment: "center", color: "#CFD9E8" }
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
