import { newTemplate, normalizeTemplate, TEMPLATE_HEADER_VERSION, TEMPLATE_LAYOUT_VERSION } from "./manifest.mjs?v=1f7481e32bfc";

export const TEMPLATE_THEMES = [
  {
    name: "划线手稿",
    caption: "保留整段摘录，给重点句加红线",
    layout: "manuscript",
    paper: "paper-fine-grain.png",
    canvas: {
      width: 400, paddingX: 43, paddingY: 25, blockSpacing: 15,
      background: "#FAF2E4", accent: "#A7503F", imageOpacity: 32, frame: false
    },
    blocks: ["date", "excerpt", "divider", "bookCredit"],
    creditLayout: "inline",
    typography: {
      excerpt: { family: "kai", size: 24, color: "#352C23", alignment: "left", lineHeight: 1.72, paragraphSpacing: 16, indent: 0 },
      date: { size: 13, color: "#775C48", alignment: "right", letterSpacing: .75 },
      bookCredit: { family: "sans", size: 12, color: "#6E4B39", alignment: "left" },
      note: { family: "kai", color: "#6E4B39" }
    }
  },
  {
    name: "章节侧签",
    caption: "左栏竖排书名与章名，右栏排正文",
    layout: "chapterTab",
    canvas: {
      width: 400, paddingX: 25, paddingY: 26, blockSpacing: 19,
      background: "#FAF9F5", accent: "#293548", frame: false
    },
    blocks: ["excerpt", "bookCredit"],
    typography: {
      excerpt: { size: 22, color: "#262B34", alignment: "left", lineHeight: 1.8, paragraphSpacing: 17, indent: 0 },
      bookCredit: { family: "sans", size: 12, color: "#5A636F" },
      note: { color: "#5A636F" }
    }
  },
  {
    name: "横版明信片",
    caption: "左图右文，出处放在右下角",
    layout: "postcard",
    image: "misty-estuary.jpg",
    canvas: {
      width: 680, paddingX: 24, paddingY: 23, blockSpacing: 15,
      background: "#FAF7EB", accent: "#365C55", imageOpacity: 100, frame: false
    },
    blocks: ["date", "excerpt", "bookCredit"],
    creditLayout: "inline",
    typography: {
      excerpt: { size: 18, color: "#223B3A", alignment: "left", lineHeight: 1.62, paragraphSpacing: 11, indent: 0 },
      date: { size: 12, color: "#536D60", alignment: "right", letterSpacing: .9 },
      bookCredit: { family: "sans", size: 12, color: "#536356", alignment: "right" },
      note: { color: "#536356" }
    }
  },
  {
    name: "藏书卡",
    caption: "书封、书名和作者并排放在页首",
    layout: "bookplate",
    canvas: {
      width: 400, paddingX: 25, paddingY: 22, blockSpacing: 15,
      background: "#F8F3E8", accent: "#385344", frame: false
    },
    blocks: ["excerpt", "date"],
    typography: {
      excerpt: { size: 19, color: "#302F2A", alignment: "left", lineHeight: 1.68, paragraphSpacing: 11, indent: 0 },
      date: { size: 12, color: "#695E4F", alignment: "right" },
      bookCredit: { family: "song", size: 25, color: "#302F2A", alignment: "left", lineHeight: 1.25 },
      note: { color: "#695E4F" }
    }
  },
  {
    name: "竖排题签",
    caption: "书名、作者分列竖排",
    header: "vertical",
    canvas: {
      width: 432, paddingX: 36, paddingY: 40, blockSpacing: 23,
      background: "#22201E", accent: "#9F8261", frame: false
    },
    blocks: ["excerpt"],
    typography: {
      excerpt: { family: "song", size: 20, color: "#E9E0D0", lineHeight: 1.75, paragraphSpacing: 16, indent: 0 },
      bookCredit: {
        family: "song", size: 28, weight: "700", color: "#E7C69D",
        alignment: "left", lineHeight: 1.2, letterSpacing: 1
      },
      date: { color: "#D7C1A6" },
      note: { color: "#D7C1A6" }
    }
  },
  {
    name: "照片封页",
    caption: "封面大图，书名叠在图上",
    header: "photo",
    image: "misty-estuary.jpg",
    canvas: {
      width: 440, paddingX: 38, paddingY: 32, blockSpacing: 20,
      background: "#F7F4EE", accent: "#203A41", imageOpacity: 100, frame: false
    },
    blocks: ["excerpt"],
    typography: {
      excerpt: { family: "song", size: 20, color: "#252F2E", lineHeight: 1.75, paragraphSpacing: 16, indent: 0 },
      bookCredit: {
        family: "song", size: 28, weight: "700", color: "#FBF6EA",
        alignment: "left", lineHeight: 1.2, letterSpacing: 1
      },
      date: { color: "#495F60" },
      note: { color: "#495F60" }
    }
  },
  {
    name: "一页日历",
    caption: "大号日期、年月和星期",
    header: "calendar",
    canvas: {
      width: 432, paddingX: 36, paddingY: 34, blockSpacing: 26,
      background: "#F8F5EE", accent: "#A17D60", frame: false
    },
    blocks: ["excerpt", "bookCredit"],
    typography: {
      excerpt: { family: "sans", size: 20, color: "#302824", lineHeight: 1.6, paragraphSpacing: 15, indent: 0 },
      date: { family: "sans", size: 24, weight: "700", color: "#49342B" },
      bookCredit: { family: "sans", size: 12, color: "#675B50" },
      note: { color: "#675B50" }
    }
  },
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
  if (theme.header) {
    draft.header = theme.header;
    draft.version = TEMPLATE_HEADER_VERSION;
  }
  if (theme.layout) {
    draft.layout = theme.layout;
    draft.version = TEMPLATE_LAYOUT_VERSION;
  }
  Object.assign(draft.canvas, theme.canvas);
  if (theme.paper) draft.canvas.imageMode = "tile";
  if (theme.blocks) draft.blocks = theme.blocks.map(type => ({ type, enabled: true }));
  if (theme.creditLayout) draft.creditLayout = theme.creditLayout;
  for (const [kind, style] of Object.entries(theme.typography ?? {})) {
    Object.assign(draft.typography[kind], style);
  }
  const { version, header, layout, emphasis, canvas, blocks, creditLayout, typography } = normalizeTemplate(draft);
  return {
    version, ...(header ? { header } : {}), ...(layout ? { layout } : {}), ...(emphasis ? { emphasis } : {}),
    canvas, blocks, creditLayout, typography
  };
}
