# 那個案子

職場荒謬劇的長篇互動故事，給大人。到職第一天，全公司都在問「那個案子」的進度，沒有人知道那是什麼。十章、八個結局；第一章你說它是什麼，後面就照那個寫。公司和人物都是虛構的。

- 十章、八個結局都寫完了，一趟約一個小時；大綱和分支圖在 `tools/OUTLINE.md`（有雷）。
- 畫面是三色印刷的雜誌插畫：`art1.js` 接 `img/`（`r-*` 是房間和結局，`p-*` 是照片，其餘是人和表情）。每章要先抓的圖，`art1.js` 會自己從故事稿讀。
- 重做圖：`tools/press/`，圖在 `/tmp/rooms/` 過一手，再由 `bake.py` 存成 webp。
  - 房間：`rooms.py`（第一章）、`rooms2.py`（第二章以後）用 Blender 排場面和光 → `bake.py rooms <名字>` 描線、拆三色版、印。
  - 平面的圖（便當、領帶、照片）：`stills.py` → `bake.py stills <名字>`。`gmscreen`、`e_tree` 的人像也在這裡疊進房間。
  - 人物：`people.py` → `bake.py people`（會把表情的位置寫回 `art1.js`）。
- 字型三份，改了文字要重跑：內文 `tools/story/font.py thatcase <NotoSerifTC 400> ming4`、標題 `tools/head_font.py <NotoSerifTC 900>`、手寫字條 `tools/hand_font.py <Iansui>`（都是 OFL）。
- 四個數值：長官緣、同事緣、良心、肝。
- 引擎、故事稿寫法、檢查工具：`tools/story/README.md`。改完跑 `node tools/story/sync.mjs --check && node tools/story/check.mjs thatcase`。
- 存檔 localStorage `thatcase:v1`。
