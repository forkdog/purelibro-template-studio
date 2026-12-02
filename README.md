# PureLibro 书摘模板制作

为 PureLibro 制作可以反复套用的书摘模板。打开已有模板继续编辑，或从默认版式开始调整文字、区块和背景。导入的素材与模板打包都在浏览器中处理。

[打开书摘模板制作](https://forkdog.github.io/purelibro-template-studio/)

## 使用

1. 给模板命名。按区块设置字体、字号、对齐、行高、字间距和段间距，可导入 TTF 或 OTF 字体。
2. 选择区块显隐和顺序，调整画布、留白、背景图、透明度和铺设方式。用长、短示例摘录检查效果。
3. 点击「导出模板」下载 `.purelibroexcerpt` 文件。打开 PureLibro 的书摘分享页面，点「书摘模板」和「导入」，再选取文件并确认加入。
4. 在制作页点「打开模板」，可以重新编辑 `.purelibroexcerpt` 或 ZIP 文件。

制作页使用示例内容预览。PureLibro 套用模板时会填入读者选中的实际书摘。浏览器和 iOS 上可用的字体以及文字换行可能不同。

## 开发与发布

用本地 HTTP 服务器查看 `docs/`。

```sh
python3 -m http.server 8080 --directory docs
```

运行模板格式和文件往返测试。

```sh
node --test
```

GitHub Pages 从 `main` 分支的 `/docs` 发布。模板包包含根目录 `manifest.json`、选用的素材和用于模板图库的 PNG 预览。作者还可以随包附带素材许可文件。

常规版式导出为 v1。页眉版式导出为 v2，需要支持新版模板的 PureLibro。v2 的 `header` 可取 `vertical`、`photo` 或 `calendar`，分别从书名和作者或摘录日期生成页眉。照片封页将 `assets.image` 铺在顶部的封面区域，正文纸张使用画布底色和纸纹。

四种新结构导出为 v3，由 `layout` 指定。划线手稿（`manuscript`）的 `emphasis` 选择第一句（`first`）或最后一句（`last`，默认）。章节侧签（`chapterTab`）读取实际书名和章名。横版明信片（`postcard`）把 `assets.image` 放在左侧的固定照片区域。藏书卡（`bookplate`）读取阅读中的书封、书名和作者。

ZIP 读写使用 [fflate 0.8.3](https://github.com/101arrowz/fflate/tree/v0.8.3) 的浏览器版本。[fflate 许可](docs/vendor/fflate-LICENSE.txt)
