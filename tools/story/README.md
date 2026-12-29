# 長篇故事引擎

三款長篇互動故事共用：`windmail/`（風的小郵差）、`frame13/`（第十三格底片）、`thatcase/`（那個案子）。
引擎正本在 `tools/story/engine/`，每款資料夾裡的 `engine/` 是複製品（每款自成一體，離線包才抓得到）。

| 檔案 | 作用 |
|---|---|
| `engine/core.js` | 把故事稿編譯成場景、條件式、一步一步執行。瀏覽器和檢查工具共用 |
| `engine/reader.js`、`reader.css` | 閱讀畫面、選項、存檔、章節、結局收藏、設定 |
| `engine/audio.js` | 旁白語音（預錄 → 瀏覽器語音）、即時合成的音樂和音效 |
| `engine/draw.js` | 用參數畫半身人物（表情可換） |
| `sync.mjs` | 正本複製到三款。**改完引擎一定要跑**；`--check` 只檢查 |
| `check.mjs` | 走遍所有分支：卡住、繞圈、走不到的場景／結局、打錯的名字、簡體字。`--paths` 印出每個結局的走法 |
| `play.mjs` | 真的在瀏覽器裡隨機玩（含重新整理、回上一步） |
| `lines.mjs` | 列出要錄音的句子（寫到 `<遊戲>/tools/voice/lines.json`） |
| `voice/record.py` | 在 Mac 上把句子錄成自然的語音，見 `docs/audio.md` |

## 每款的檔案
`index.html`（列出要載入的檔案，新章節要加一行）、`theme.css`、`art.js`（全部 SVG）、`story/meta.js`（角色、東西、線索、變數、章節、結局）、`story/chNN.js`（故事稿）、`tools/OUTLINE.md`（大綱，有雷，不會上傳）。

## 故事稿的寫法
```
== 場景id
~bg town            換背景（角色會清空）      ~music dawn   ~sfx door   ~fx shake|flash|dark
~show he smile left 角色上場 表情 位置        ~hide he|all
旁白一句一行。*星號* 是強調。{條件|成立時|不成立時} 可以放在句子裡。
@he worry: 台詞     說話的人自動上場
?{brave >= 2} 這一行只有條件成立才出現
~if 條件 … ~else … ~endif
~set brave += 1; met_mo; !angry; way = 2
~get 東西　~lose 東西　~clue 線索
~card letter|note|mail|chat | 標題 | 副標    …內容…    ~~（收尾）   chat 裡「>名字：」是自己說的
~photo 照片id | 說明
~goto 場景　~end 結局　~next（下一章）
* (圖示) 選項文字 -> 場景 | if 條件 | set 變數 | once | hint 還不能選時的說明
~ask 問題            接著寫：= clue.xxx -> 場景　和一定要有的　= * -> 場景
```
條件可以用變數、`item.x`、`clue.x`、`seen.場景`、`! && || >= <= == ( )`。沒寫 `hint` 的選項，條件不成立時不會出現。

## 存檔
localStorage `<遊戲>:v1`：`{ v, cur, trail, ch, ends, read, set, how }`。`cur` 記場景 id 和第幾行；改稿後場景不見，會從那一章的開頭接。
**已上線的場景 id 不要改名**，變數只加不改意思。
