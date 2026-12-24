# MW 實驗室（`/lab/`）

用比較新、比較吃硬體的網頁技術（WebGPU）做的遊戲。大廳的卡片（鍵 X）通往這裡的小大廳 `lab/index.html`。

## 小大廳 `lab/index.html`
- 單一檔案，藍圖方格風格；上方會偵測瀏覽器有沒有 WebGPU（`navigator.gpu.requestAdapter()`），顯示在 `#gpu`。
- 「可以玩」：MW 大街 · WebGPU 版（`street/`）、沙之實驗室（`sand/`）、深海探險隊（`deep/`）、銀河建造師（`galaxy/`）、萬軍對決 3D（`army/`）、夜雨賽車（`nightrace/`）、星塵彈幕（`bullet/`）、造物主之島（`terra/`）。
- 原本規劃的五款都做完了。之後新增作品：加資料夾、`hall_shot.jpg`（640×360）、在「可以玩了」加一張 `<a class="card">`；想先記下的點子可以放回「規劃中」區塊。

| 資料夾 | 遊戲 | 技術 |
|---|---|---|
| `street/` | MW 大街 · WebGPU 版 | three.js 0.187 WebGPURenderer |
| `nightrace/` | 夜雨賽車 | three.js 0.187＋SSR、TSL compute（雨、水花） |
| `army/` | 萬軍對決 3D | three.js 0.187；模擬在 CPU，士兵動畫在頂點 shader |
| `galaxy/` | 銀河建造師 | three.js 0.187＋TSL compute（受限 N 體星系） |
| `deep/` | 深海探險隊 | three.js 0.187 WebGPURenderer＋TSL compute（魚群） |
| `terra/` | 造物主之島 | three.js 0.187＋TSL compute（虛擬水管水流＋沖刷）寫進 `StorageTexture`；沒有 WebGPU 時 CPU 跑同一套 |
| `bullet/` | 星塵彈幕 | three.js 0.187；子彈和爆炸火花的位置都是公式，直接在頂點 shader 裡算（`uniformArray` 放發射器參數） |
| `sand/` | 沙之實驗室 | 直接用 WebGPU API（WGSL compute）；沒有 WebGPU 時用 CPU 跑同一套規則 |

## 共用：看圖就會玩 `kit/`
七款遊戲（`street/` 以外）共用一份，給還不認字的孩子：
| 檔案 | 內容 |
|---|---|
| `kit/how.js` | 會動的小圖引擎（`HowStrip`），內容和 `boom/how.js` 一樣 |
| `kit/lesson.js` | 第一次用手指玩的手勢示範（`Lesson`），內容和 `racing/lesson.js` 一樣，只有 z-index 不同 |
| `kit/guide.js` | ES 模組入口：載入上面兩個，加上 ❓ 圖解面板 `openGuide()`、常用的大手 `tapHand`／`holdHand`／`dragHand()`、「先按這顆工具」的格子 `pickCell()` |

每款自己的圖在各自的 `js/howto.js`（`cell` 每一格畫什麼、`ROWS` 面板的每一排），示範步驟是 `main.js` 的 `teach()`。看過了記在各自存檔的 `taught`（舊存檔沒有這欄，會看到一次；用滑鼠玩不會跳示範）。

## 共通原則
- 3D 的作品用 three.js **0.187.0**（`three.webgpu.js`＋`three.tsl.js`，importmap 從 jsdelivr）。和其他遊戲的 0.160 分開，不要混用。
- `WebGPURenderer` 沒有 WebGPU 時會自動退回 WebGL2（「WebGL 相容模式」）。要能在相容模式下也開得起來：粒子、人數要降，compute shader 不要讀長度不同的 storage buffer（見 `street/README.md`）。
- 不做離線包（`tools/offline-manifest.mjs` 的 `SKIP` 有 `lab`）：引擎從 CDN 載入，素材借用 `/street/assets/`。
- 版本：`lab/releases.json`（整個實驗室共用一條，`node tools/release.mjs lab …`）。
