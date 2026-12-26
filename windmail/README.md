# 風的小郵差

給孩子的長篇互動故事（圖畫書），不識字也能玩：每一句都會唸，選項是圖卡，點一次先聽、再點一次才選。
風停了，小禾撿到風的郵包，和一隻不敢飛的鴿子把七封信送完。八章、七個結局，選過的事後面都會記得。

- 八章、七個結局都寫完了；大綱、分支圖、記住的事在 `tools/OUTLINE.md`（有雷）。
- 引擎、故事稿寫法、檢查工具：`tools/story/README.md`。改完跑 `node tools/story/sync.mjs --check && node tools/story/check.mjs windmail`。
- 圖全部在 `art.js`（第一章、共用零件）和 `art2.js`（第二章以後、結局）（SVG）；語音目前用裝置內建的聲音，之後可以預錄（`node tools/story/lines.mjs windmail`）。
- 存檔 localStorage `windmail:v1`。
