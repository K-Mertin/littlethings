# 棋牌桌遊 · Board & Card

經典棋牌和益智遊戲的專區。`index.html` 是專區首頁，每款遊戲是一個獨立的 HTML 頁，共用 `common.js`／`common.css`。大多一個人跟電腦玩，棋類也能兩個人在同一台輪流下；象棋、暗棋、五子棋、麻將可以線上對戰（要網路）。其他都能離線玩。

沒有建置步驟、沒有外部函式庫，聲音用 WebAudio 合成。電腦思考放在 Web Worker（`TB.worker()`），不會卡畫面。畫面配色和元件規範寫在 [`DESIGN.md`](DESIGN.md)，新頁面照它做。

## 有哪些
| 頁面 | 內容 |
|---|---|
| `xiangqi.html` 象棋 | 電腦 5 種棋力（入門～大師）、兩人同一台、線上對戰；悔棋、提示、覆盤 |
| `xq-learn.html` 象棋教室 | 4 章 18 課（課程在 `xq-lessons.js`） |
| `xq-puzzle.html` 象棋殘局 | 74 道連將殺，分 5 組；星星、解鎖、每日一題（題庫 `xq-puzzles.js`） |
| `banqi.html` 暗棋 | 電腦 3 種強度、兩人同一台、線上對戰 |
| `chess.html` 西洋棋 | 入堡、吃過路兵、升變；電腦 5 種棋力、兩人同一台 |
| `chess-learn.html` 西洋棋教室 | 6 章 25 課（`chess-lessons.js`，規則共用 `chess-logic.js`） |
| `chess-puzzle.html` 西洋棋殺棋 | 56 題，分一步／兩步／三步殺 3 組，每日一題（`chess-puzzles.js`） |
| `gomoku.html` 五子棋 | 15 路；電腦 4 種強度、兩人、線上對戰；一般規則或黑棋禁手 |
| `reversi.html` 黑白棋 | 電腦 4 種強度、兩人；可顯示可以下的位置 |
| `go.html` 圍棋 | 9／13 路跟電腦下（4 種強度，MCTS）、可讓子；19 路兩人；自動點目、下載棋譜；覆盤可以「講解這一手」 |
| `go-learn.html` 圍棋教室 | 14 課＋吃子遊戲 |
| `go-puzzle.html` 圍棋死活 | 96 題，分入門／初級／中級／進階／手筋／多步死活 6 組；每日一題（`go-puzzles.js`） |
| `checkers.html` 跳棋 | 中國跳棋，2／3／4／6 人，每個位置可以是真人或電腦（3 種強度） |
| `ludo.html` 飛行棋 | 給幼兒園孩子和家人一起玩：2～4 人，每個顏色可以是真人或電腦（簡單／普通）；小朋友模式（2 架、5 或 6 起飛）和標準模式（4 架、6 才起飛）；會動的圖解「怎麼玩」 |
| `poker.html` 撲克牌 | 8 種玩法：新接龍（有每日一局）、蜘蛛紙牌、空當接龍、金字塔、大老二、撿紅點、拱豬、心臟病 |
| `mahjong.html` 麻將 | 台灣 16 張，跟三家電腦打（3 種強度），自動算台；也能 2～4 人線上對戰，空位電腦補 |
| `sudoku.html` 數獨 | 60 關「數獨之路」（`sudoku-puzzles.js` 的 `SDPATH`）、每日一題、自由練習 |
| `mines.html` 踩地雷 | 30 關異形盤面闖關（`CAMP`）、每日挑戰，保證無猜 |
| `badges.html` 成就 | 68 個成就徽章（`badges.js`），只讀各遊戲的存檔來判斷 |

首頁卡片會顯示自己的戰績（玩過幾局、贏幾局、等級分、解開幾題），可以分組篩選，並記「最近玩過」。

## 飛行棋（`ludo.html`）
- **規則**（`ludo-logic.js`，純邏輯，node 也能載入）：每架飛機用「自己走了幾格」表示：-1 機庫、0 停機坪、1～50 外圈、51～55 終點跑道、56 到家；`outer(c, s)` 換算成外圈 52 格的編號。停在同色格跳 4 格，第 18 格是捷徑口、直接飛到第 30 格，跳完可以接著飛、飛完可以再跳。停下來的每一格都會把落單的別人撞回家；同色疊兩架以上有護盾，撞不動，對方就停在同一格。擲 6 再擲一次。
- **選項**：每人 2／4 架、5・6 或只有 6 起飛、終點（超過也算到／彈回／要剛好）、只有一架能走時自動走、第一名到就結束或比完名次、上面兩位的面板轉 180°（圍著平板坐）。「5・6 起飛」有保底：連續 3 次沒飛機能走，下一次一定可以起飛（每個人都一樣，包括電腦）。
- **電腦**：簡單六成亂走；普通挑分數最高的（撞人、起飛、進跑道、躲開後面 6 格內的飛機、疊子）。
- **畫面**（`ludo-art.js`）：飛行員、飛機、棋盤都是 canvas 畫的，棋盤座標以正中央為 0、一格為 1。四個人的面板在自己機庫的角落，骰子（CSS 3D）會跑到輪到的人面前。點數擲出來、棋走完都先存檔再播動畫，中途離開不會重擲。
- **圖解**：`how.js` 和砰砰小隊的 `how.js` 是同一份引擎，圖在 `ludo.html` 的 `HOW`。

## 共用功能（`common.js`，全域 `TB`）
- `TB.store`：localStorage，key 一律加前綴 `tb:`。
- `TB.sfx(name)`：落子、吃子、翻牌、勝負等音效；`tb:muted` 靜音。
- `TB.dialog()`／`TB.seg()`／`TB.segVal()`：新局對話框和分段按鈕（內容比畫面長時在對話框裡捲，按鈕固定在底部）。`TB.toast()` 小提示。
- `TB.bump(game, key)`／`TB.stats(game)`：戰績，存 `tb:stats:<遊戲>`；有變動會延遲載入 `badges.js` 檢查成就並跳通知。
- `TB.elo`：跟電腦下棋的等級分天梯。電腦最弱 600、最強 1900 分，用 Elo 公式更新，稱號從「新手」到「五段」；存 `tb:elo:<遊戲>`（`{ r, n, best }`）。
- `TB.worker(fn)`：把電腦思考的函式丟進 Web Worker，不支援時退回主執行緒。
- 會設 CSS 變數 `--appH`（看得到的高度），手機網址列收合時通知各頁重新排版。

## 操作
全部支援觸控和滑鼠（點選棋子、再點目的地）。鍵盤捷徑：
| 頁面 | 按鍵 |
|---|---|
| 象棋、西洋棋 | 覆盤時 ← → 一步一步看、Home／End 到頭尾、Esc 離開（棋盤上左右滑也可以） |
| 圍棋 | 覆盤時 ← → ↑ ↓、Home／End、Esc；Ctrl／⌘+Z 悔棋 |
| 黑白棋 | 覆盤時 ← →、Home／End、Esc；Ctrl／⌘+Z 悔棋 |
| 五子棋 | Ctrl／⌘+Z 悔棋 |
| 數獨 | 1–9 填數字、Backspace／Delete／0 清除、N 切筆記、方向鍵移動、Ctrl／⌘+Z 復原 |
| 撲克牌 | Ctrl／⌘+Z 復原、H 提示；心臟病按空白鍵拍 |
| 飛行棋 | 空白鍵／Enter 擲骰子、1～4 選飛機 |
| 踩地雷 | F 切換挖／插旗、N 或 F2 新局 |

## 線上對戰（`online.js`）
象棋、暗棋、五子棋用 `TB.online({...})`：開房的人是房主，房主的網頁當裁判（客人送「我要走這步」，房主檢查合法後把局面發給雙方），有房號和 QR code。連線沿用「連線一起玩」的 `../link/net.js` 和 `/api/link/room`（需要時才載入），`?net=local` 可以用同一台電腦兩個分頁測。麻將的線上版寫在 `mahjong.html` 的 `OL` 區塊，房主只把每個人看得到的局面分別送出去，別家手牌不外送。

圍棋覆盤的「講解這一手」會把局面和勝率送到 `/api/tutor`（由 worker 呼叫 AI），沒網路時這個功能不能用。

## 檔案結構
| 檔案 | 內容 |
|---|---|
| `index.html` | 專區首頁：卡片、分組篩選、最近玩過、戰績 |
| `*.html` | 每款一頁（見上表），規則、電腦對手、畫面都在同一個檔案 |
| `common.js`／`common.css` | 共用工具（見上）與樣式 |
| `online.js` | 兩人線上對戰的共用模組 |
| `badges.js` | 成就定義與判斷（`TBBadges`），首頁和各頁共用 |
| `ludo-logic.js`／`ludo-art.js` | 飛行棋的規則＋電腦、圖（見上） |
| `how.js` | 會動的圖解引擎（目前只有飛行棋用） |
| `xq-logic.js` | 象棋規則（教室、殘局頁用） |
| `chess-logic.js` | 西洋棋規則（教室、殺棋頁用） |
| `xq-lessons.js`／`chess-lessons.js` | 兩個教室的課程資料 |
| `xq-puzzles.js`／`chess-puzzles.js`／`go-puzzles.js`／`sudoku-puzzles.js` | 題庫（程式產生並驗證過；象棋、西洋棋、數獨題庫的產生程式不在 repo 裡（未確認）） |
| `tools/go-puzzle-src.mjs` | 圍棋死活的題目原始資料 |
| `tools/go-puzzle-check.mjs` | 驗證死活題並產生 `go-puzzles.js`（`--dry` 只驗證） |
| `tools/go-engine.mjs` | 死活解題器，確認正解在白棋所有應手下都成立 |
| `tools/gen.mjs`／`gen-tac.mjs`／`gen-snap.mjs`／`gen-ld.mjs` | 開發時產生圍棋候選題 |
| `tools/chess-lessons-check.mjs` | 檢查西洋棋教室每一題：局面合法、正解合法、錯的答案會判錯 |
| `tools/ludo-sim.mjs` | 飛行棋模擬：檢查規則、跑很多局看會不會卡死、四個位置公不公平、一局多長 |
| `DESIGN.md` | 視覺規範 |

### 驗證
```sh
node table/tools/chess-lessons-check.mjs     # 改了 chess-lessons.js
node table/tools/ludo-sim.mjs                 # 改了 ludo-logic.js（可加局數，預設 1000）
node table/tools/go-puzzle-check.mjs         # 改了 tools/go-puzzle-src.mjs（會重寫 go-puzzles.js）
```
`go-puzzles.js` 不要手改，改 `tools/go-puzzle-src.mjs` 再跑上面那行。

## 存檔
全部在 localStorage，前綴 `tb:`，值是 JSON。
| key | 內容 |
|---|---|
| `tb:stats:<遊戲>` | 戰績（played、won 等） |
| `tb:elo:<遊戲>` | 等級分 `{ r, n, best }` |
| `tb:<遊戲>:game` | 進行中的一局，下次打開接著下（象棋、暗棋、西洋棋、圍棋、五子棋、黑白棋、跳棋、數獨） |
| `tb:ludo:game`、`tb:ludo:set`、`tb:ludo:seen` | 飛行棋進行中的一局（`ludo-logic.js` 的局面物件，`v: 1`）、上次的人數和選項、看過第一次的圖解；戰績多記 `family`（兩個真人以上的局數）、`fly`、`hit`（真人飛捷徑、撞人的次數） |
| `tb:<遊戲>:lastgame` | 上一局，給覆盤用（象棋、西洋棋、圍棋、黑白棋） |
| `tb:<遊戲>:settings`／`:set`／`:pref` | 新局設定和顯示偏好 |
| `tb:xql:done`、`tb:xql:cur` | 象棋教室進度 |
| `tb:chl:done`、`tb:chl:cur` | 西洋棋教室進度 |
| `tb:go-learn`、`tb:go-learn-capcfg` | 圍棋教室進度、吃子遊戲設定 |
| `tb:xqp:*`、`tb:gop:*`、`tb:chp:*` | 殘局／死活／殺棋的星星（`stars`）、每日一題（`daily`）、連續天數（`streak`）、目前題目（`cur`） |
| `tb:poker:mode`、`tb:poker:<玩法>`、`tb:poker:opt:<玩法>`、`tb:poker:best:<玩法>`、`tb:poker:kdaily`、`tb:poker:kdaily-streak` | 撲克牌：上次玩法、進行中的牌局、設定、最佳紀錄、新接龍每日一局 |
| `tb:mahjong:state`、`tb:mahjong:opt`、`tb:mahjong:maxTai`、`tb:mahjong:tlimit` | 麻將牌局、設定、最高台數、線上打牌限時 |
| `tb:online:id`、`tb:online:name`、`tb:online:<遊戲>` | 線上對戰的身分、名字、房主的對局 |
| `tb:sudoku:path`、`:pathbest`、`:daily`、`:streak`、`:best:<難度>` | 數獨之路進度、每日一題、最佳時間 |
| `tb:mines:camp`、`:campbest`、`:daily`、`:streak`、`:best:<難度>`、`:cfg`、`:play` | 踩地雷闖關星數、每日挑戰、最佳時間、經典模式設定、上次玩的模式（經典／闖關／每日） |
| `tb:badges` | 已取得的成就；第一次會把已達成的默默記下，不會一次跳一大串 |
| `tb:recent`、`tb:hub:filter` | 首頁的最近玩過、分組篩選 |
| `tb:muted` | 靜音 |

加欄位要相容舊存檔；成就是讀上面這些 key 算出來的，改 key 名稱要一起改 `badges.js`。
