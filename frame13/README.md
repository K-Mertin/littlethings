# 第十三格底片

懸疑推理的長篇互動故事，給大人和大孩子，沒有兇殺和血腥。回山城處理阿公的照相館，找到一捲寫著「不要洗」的底片。十章、八個結局；線索會記進筆記本，關鍵處要自己把線索拿出來。

- 十章和八個結局都寫好了；大綱、那一晚的時間表、分支圖在 `tools/OUTLINE.md`（有雷）。
- 引擎、故事稿寫法、檢查工具：`tools/story/README.md`。改完跑 `node tools/story/sync.mjs --check && node tools/story/check.mjs frame13`。
- 圖全部是照片：場景用 Blender 算圖，人物手畫光影，一起洗成銀鹽的樣子。`img/` 是成品，做法在 `tools/render/README.md`，`art1.js` 接進遊戲，介面圖示也在裡面。
- 存檔 localStorage `frame13:v1`。
