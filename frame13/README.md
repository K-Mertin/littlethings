# 第十三格底片

懸疑推理的長篇互動故事，給大人和大孩子，沒有兇殺和血腥。回山城處理阿公的照相館，找到一捲寫著「不要洗」的底片。十章、八個結局；線索會記進筆記本，關鍵處要自己把線索拿出來。

- 十章和八個結局都寫好了；大綱、那一晚的時間表、分支圖在 `tools/OUTLINE.md`（有雷）。
- 引擎、故事稿寫法、檢查工具：`tools/story/README.md`。改完跑 `node tools/story/sync.mjs --check && node tools/story/check.mjs frame13`。
- 第一章和封面是照片：Blender 算圖再洗成銀鹽的樣子，`img/` 是成品，做法在 `tools/render/README.md`，`art1.js` 接進遊戲。第二章以後還是 SVG（`art.js`、`art2.js`），由 `art1.js` 先收掉顏色。
- 存檔 localStorage `frame13:v1`。
