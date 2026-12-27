# 第十三格底片：第一章的圖怎麼來的

全部是自己捏的：Blender（`bpy`，Cycles CPU，2 執行緒）打光算圖，再用 numpy 洗成銀鹽照片。沒有用任何現成圖片或模型。

| 檔案 | 做什麼 |
| --- | --- |
| `base.py` | 材質、燈、霧、鏡頭、算圖。`K` 是尺寸倍率（1 = 1400×1168），`S` 是取樣倍率，`OUT` 是原始 PNG 的資料夾 |
| `town.py` | 照相館、車站（鐘的時間用 `station(m, 時, 分)` 給）、路燈、電線桿 |
| `people.py`、`figure.py` | 用距離場捏臉和身體；頭髮是一根一根算的 |
| `portrait.py`、`portrait.shot.js` | 對話用的人像：手畫的光影形狀，再加炭筆紋和顆粒。先 `svg`，再用瀏覽器轉 PNG，最後 `print`。第十三格的林秋月也在這裡（`f13`，要先 `NOBODY=1 python scenes.py f13` 算空的門口） |
| `cast.py` | 舊的 3D 捏臉，看起來像木偶，已經不用；遠景的小人還用 `people.py`、`figure.py` |
| `scenes.py` | `python scenes.py street st_view cover …`：背景（`st_view` 存成 `station.png`）、老照片 `f13 f09 f07`、印樣用的小圖 `s1`–`s10` |
| `stills.py` | 線索的小靜物 |
| `grade.py` | `bg｜char｜photo｜icon 名字…`、`extra`（霧、顆粒、灰塵、紙）：曝光、刷痕、光暈、暗角、顆粒、刮痕、調色，寫到 `frame13/img/*.webp` |

需要：`pip install bpy numpy scipy scikit-image pillow`，字型 Noto Serif TC（`base.py` 的 `FONT`）。
順序：`K=.62 S=.55 python scenes.py cover` → `python grade.py bg cover`。印樣要等 `f13 f09 f07 noodle s1…s10 ic_book` 都算好再 `python grade.py photo sheet`。

規矩：整個畫面只有黑白，紅色只給安全燈和要讀者注意的地方。鐘的時間跟著劇情，不能隨便改（第十三格是十點十分，現在的車站是四點二十）。
`art1.js` 把這些圖接進遊戲；第二章以後還沒重畫的舊圖，在那裡先收掉顏色。
