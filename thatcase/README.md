# 那個案子

職場荒謬劇的長篇互動故事，給大人。到職第一天，全公司都在問「那個案子」的進度，沒有人知道那是什麼。十章、八個結局；第一章你說它是什麼，後面就照那個寫。公司和人物都是虛構的。

- 十章、八個結局都寫完了，一趟約一個小時；大綱和分支圖在 `tools/OUTLINE.md`（有雷）。
- 圖分兩份：`art.js`（第一章和共用零件）、`art2.js`（第二章以後）。
- 四個數值：長官緣、同事緣、良心、肝。
- 引擎、故事稿寫法、檢查工具：`tools/story/README.md`。改完跑 `node tools/story/sync.mjs --check && node tools/story/check.mjs thatcase`。
- 存檔 localStorage `thatcase:v1`。
