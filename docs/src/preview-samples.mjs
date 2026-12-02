import { translate } from "./localization.mjs?v=1419425949dd";

const sampleText = {
  "zh-Hans": {
    author: "林序",
    short: {
      excerpt: ["走到窗前，我才发觉这一整天，都是在等这场雨。", "雨落下来，街上的灯就一盏一盏地亮了。"],
      book: "微光手记",
      chapter: "第十二章 · 等雨",
      note: "我想记下的是等雨的那一刻。"
    },
    long: {
      excerpt: [
        "天还没亮，渡口已经有人等船。卖茶的人支起炉子，第一壶水开了，白汽顺着江风往街上走。",
        "我在檐下等了一会儿。那封写到一半的信还放在衣袋里，纸角已经磨白，里面的话却总觉得还有一句没有说完。",
        "船来了以后，大家把脚边的篮子依次递过去。一个孩子问什么时候才能看见对岸，大人指了指水面，说再等一会儿，雾散些就看见了。",
        "后来我想起那个早晨，最清楚的是茶壶落回炉子时轻轻的一响，还有风把河边的草吹向同一边。"
      ],
      book: "远路",
      chapter: "第五章 · 渡口",
      note: "这里适合用长摘录试一下行距和段间距。"
    }
  },
  "zh-Hant": {
    author: "林序",
    short: {
      excerpt: ["走到窗前，我才發覺這一整天，都是在等這場雨。", "雨落下來，街上的燈就一盞一盞地亮了。"],
      book: "微光手記",
      chapter: "第十二章 · 等雨",
      note: "我想記下的是等雨的那一刻。"
    },
    long: {
      excerpt: [
        "天還沒亮，渡口已經有人等船。賣茶的人架起爐子，第一壺水開了，白色的蒸氣順著江風飄向街上。",
        "我在屋簷下等了一會兒。那封寫到一半的信還放在口袋裡，紙角已經磨白，信裡的話卻總覺得還有一句沒說完。",
        "船來了以後，大家把腳邊的籃子依序遞過去。一個孩子問什麼時候才能看見對岸，大人指了指水面，說再等一會兒，霧散一點就看得見了。",
        "後來我想起那個早晨，記得最清楚的是茶壺放回爐子時輕輕的一響，還有風吹得河邊的草全朝同一邊倒。"
      ],
      book: "遠路",
      chapter: "第五章 · 渡口",
      note: "可以用這段長摘錄試試行高和段落間距。"
    }
  },
  en: {
    author: "Lin Xu",
    short: {
      excerpt: [
        "Only when I went to the window did I realize I’d been waiting for rain all day.",
        "As the rain fell, the streetlights came on one by one."
      ],
      book: "Afterglow",
      chapter: "Ch. 12 · Rain",
      note: "What I wanted to remember was the moment before the rain."
    },
    long: {
      excerpt: [
        "People were waiting for the ferry before dawn. The tea seller lit his stove. When the first kettle boiled, steam drifted toward the street on the river breeze.",
        "I waited under the eaves. The letter I’d left half written was still in my pocket, worn white at the corners. I felt there was one more sentence I needed to write.",
        "When the ferry arrived, everyone passed their baskets aboard. A child asked when they would see the far shore. A grown-up pointed to the water and said they would see it when the mist began to lift.",
        "What I remember most clearly about that morning is the quiet clink of the kettle being set back on the stove, and the wind bending the riverside grass all in one direction."
      ],
      book: "Crossing",
      chapter: "Ch. 5 · Ferry",
      note: "Use the long excerpt to try different line heights and paragraph spacing."
    }
  },
  ja: {
    author: "林 序",
    short: {
      excerpt: ["窓辺に立ってようやく、今日一日、この雨を待っていたのだと気づいた。", "雨が降り出すと、通りの灯りが一つずつともった。"],
      book: "ほのかな灯り",
      chapter: "第十二章 · 雨を待つ",
      note: "書き留めておきたかったのは、雨を待っていたあのひとときだ。"
    },
    long: {
      excerpt: [
        "夜が明ける前から、渡し場には船を待つ人がいた。茶売りが火をおこし、最初のやかんが沸くと、白い湯気が川風に乗って通りへ流れていった。",
        "私は軒下でしばらく待った。書きかけの手紙はまだポケットにあって、角は擦れて白くなっていた。どうしても、あと一文書き残した気がした。",
        "船が着くと、みんなは足元のかごを順に渡した。子どもが、向こう岸はいつ見えるのと聞いた。大人は水面を指して、もう少し待てば霧が晴れて見えるよと言った。",
        "後になってあの朝を思い出すと、いちばんはっきり覚えているのは、やかんを火に戻したときの小さな音と、川辺の草が風に吹かれて同じ方になびいていたことだった。"
      ],
      book: "遠い道",
      chapter: "第五章 · 渡し場",
      note: "長い引用では行の高さや段落間隔を確認できます。"
    }
  }
};

const sampleDate = new Date(Date.UTC(2026, 11, 2));
const calendarLabels = new Map();

export function previewSample(language, length) {
  const { author, [length]: sample } = sampleText[language];
  if (!calendarLabels.has(language)) {
    const format = options => new Intl.DateTimeFormat(language, { ...options, timeZone: "UTC" }).format(sampleDate);
    calendarLabels.set(language, {
      date: translate(language, "sampleDate", { date: format({ year: "numeric", month: "2-digit", day: "2-digit" }) }),
      compactDate: "2026.12.02",
      calendar: [
        String(sampleDate.getUTCDate()),
        format({ year: "numeric", month: "long" }),
        format({ weekday: "long" })
      ]
    });
  }
  return {
    ...sample, ...calendarLabels.get(language), author,
    bookTitle: translate(language, "sampleBookTitle", { book: sample.book })
  };
}
