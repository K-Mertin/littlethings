# 風的小郵差

給孩子的長篇互動故事（圖畫書），不識字也能玩：每一句都會唸，選項是圖卡，點一次先聽、再點一次才選。
風停了，小禾撿到風的郵包，和一隻不敢飛的鴿子把七封信送完。八章、七個結局，選過的事後面都會記得。

- 八章、七個結局都寫完了；大綱、分支圖、記住的事在 `tools/OUTLINE.md`（有雷）。
- 引擎、故事稿寫法、檢查工具：`tools/story/README.md`。改完跑 `node tools/story/sync.mjs --check && node tools/story/check.mjs windmail`。
- 圖是粗筆手繪卡通：筆在 `brush.js`，角色和圖示在 `art1.js`（第一章、共用零件）和 `art3.js`（第二章以後），背景先畫好烤成 `img/`（`tools/scenes.js`、`scenes2.js` 畫，`bake.js`、`pack.py` 烤）；語音是預錄的（`tools/voice/cast.json` 是配音表，錄法見 `docs/audio.md`），沒錄到的句子用裝置內建的聲音。
- 存檔 localStorage `windmail:v1`。
