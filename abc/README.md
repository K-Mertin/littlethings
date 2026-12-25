# ABC Island（ABC 小島）

給幼兒園孩子（約 5 歲、已認得字母）的英文遊戲。小狐狸 Pip 用語音帶著孩子玩，不需要識字。所有東西都在 `index.html` 一個檔案裡：沒有建置步驟、沒有圖片或音檔、不需要任何函式庫（只從 Google Fonts 載入字型，離線時會改用系統字型）。

平板優先（Android 平板橫放或直放都可以），手機和電腦也能玩。

## 活動
首頁最上面是 **🌟 Today**（2026-12 新增）：依孩子的進度建議今天玩的 1～3 個活動，一按就直接進去：
- ✏️ 還沒拿滿三顆星的字母（Write a ☆☆☆，小寫都寫完換大寫）；有常答錯的開頭音時，一半的日子改成 First Letter
- 一個還沒玩過的活動（標 New!，照首頁順序由淺到深）；都玩過了就挑最久沒玩的。難度慢慢開放：一般的玩過 6 個才會建議 ⭐，⭐ 的玩過 4 個才會建議 ⭐⭐
- 有貼紙之後：正在收集的那一頁貼紙簿（顯示 📒 12 / 15），直接打開那一頁；還沒有貼紙就再建議一個活動

同一天建議的固定不變（隔天半夜換新的）。玩完一輪拿到貼紙那格就打 ✔（從 Today 或從下面的格子點進去都算）；全部打 ✔ 時 Today 變金色，回到首頁 Pip 說「Great job!」（只說一次）。

下面分成四區，往下滑可以看到全部活動，每個遊戲都一按就開始（沒有「Games」「Challenge」這種中間選單）：

- 🔤 **Letters**：Write、Phonics、First Letter、Big & Small、ABC Order、What's Missing?
- 🧩 **Words**：Things（24 組名詞，進去選一組）、Actions、Describing、My Day、More actions、Describing 2、Spell、Spell+ ⭐、Blends、Magic e ⭐、ee, oa, ai ⭐、Sight Words、Sight Words 2 ⭐、Sight Words 3 ⭐、Rhyme、Opposites、Odd One Out、Two Words, One Word ⭐
- 📝 **Sentences**：a or an?、He / She / They、How?、What can it do?、Where is it?、One or many?、Is or are?、What, Who, Where?、Behind, between ⭐、How do I feel?、Make a Sentence、Big, bigger, biggest ⭐、This or that?、Can or can't?、Yesterday ⭐、Stories、Reading ⭐、Sentences ⭐、Listen ⭐
- 🚀 **Next Level** ⭐⭐：Dictation、Read It!、Change a Letter、ar, or, ow、I am ___ing、Went, ate, saw、Stories ⭐⭐
- 🎉 **Play**：Talk、Memory、Simon Says、Find it!、Story Order、Stickers

⭐ 是比較難的挑戰，⭐⭐ 是下一階段；玩過的格子右上角有 ✔。從遊戲回到首頁會停在原本滑到的位置。

| 活動 | 內容 |
|---|---|
| ✏️ Write | 描 26 個小寫和 26 個大寫字母（格子最後一格切換 abc／ABC；🔊 會唸出字母名、字母音和例字）。每個字母三個階段：跟著虛線和箭頭描 → 只有淡淡的字 → 自己寫。有綠色起點和筆順，按 👀 可以看示範。每階段一顆星。每一筆在手指離開時整筆檢查（跟ㄅㄆㄇ 小島一樣）：起點、終點要對，中間依序經過筆畫上的點，偏離不超過 15%；寫對的那一筆留下孩子自己的線，寫錯的會消失、要重寫 |
| 🔊 Phonics | 自然發音：點 26 個字母，聽「字母名＋字母音＋例字」（s says /s/, sun）。🎯 聽音找字母：Pip 發出 /m/，點出 m |
| 🔗 Blends | 連音：**c·a·t** 一個音一個音唸、再唸快一點，連成單字後選出圖片；**sh ch th bl fl st sn fr tr** 九組組合音，每組有例字；🎯 聽單字選出開頭是哪組音 |
| 🔤 First Letter | 看圖聽單字，找出開頭的字母（sun → s）。答錯會再示範一次，正確答案會發亮，並在這一輪稍後再考一次 |
| 🧩 Spell | 看圖拼三個字母的單字（cat、dog、sun…），拼完會一個字母一個字母唸出來。格子裡有淡色提示字（可在家長區關閉） |
| 🖼️ Words | 19 組單字（農場動物、野生動物、海洋、昆蟲、水果、蔬菜、食物、顏色、數字、形狀、身體、衣服、玩具、家裡、學校、交通工具、自然、職業、心情），每組 8～16 個字。一輪 8 題，交錯兩種題型：Pip 說一個字、點出對的圖；或看圖選出對的英文字（選錯會唸出選到的字）。看圖選字時，每張字卡右上角有 🔊，按了只唸那個字、不算作答。另外在首頁有：🏃 Actions（動詞 -ing，「Who is running?」）、🌶️ Describing（形容詞，「Which one is hot?」），以及填空句子遊戲：a / an、he / she / they、副詞 fast / slowly…、can / can't、介系詞 in / on / under / next to。Pip 唸句子和每個選項，選對整句再唸一次 |
| 📝 句型（2026-10 新增） | 都是填空句子，Pip 唸句子和選項，每組都有 📖 Learn：**One or many?**（one cat / three cats，看圖上有幾個）、**Is or are?**（The dog is… / The dogs are…）、**What, Who, Where?**（東西用 what、人用 who、地方用 where，答句一起唸）、**Big, bigger, biggest**（同一樣東西由小排到大，👇 指著的那個要選 big / bigger / the biggest；也有 small / smaller / the smallest） |
| ✨ Magic e | 進階自然發音：字尾加 e，母音唸成字母名（cap → cape、pin → pine、kit → kite、cub → cube…）。看圖選字；Learn 會一組一組示範「Cap. Add a magic e. Cape!」 |
| 👀 Sight Words 2 | 第二級常見字 30 個（are、was、they、have、with、what、this、that…），玩法同 Sight Words |
| 📝 句型第三批 | **This or that?**（小孩旁邊的是 this，路的另一頭變小的是 that）、**Can or can't?**（A fish can swim. / A fish can't fly.，角落小圖示意動作）、**Yesterday**（過去式 -ed：Yesterday I played. / Today I play.，圖上有 Yesterday / Today 標籤）。每組都有 📖 Learn |
| 🐐 ee, oa, ai | 母音組合：看圖，單字中間空兩格（b __ t），選 ee / oa / ai。Pip 唸單字再唸選項的兩個字母。Learn 一次教一組（bee、tree、feet…） |
| 👀 Sight Words 3 | 第三級常見字 30 個（after、again、could、every、know、thank、when…） |
| 📚 第二級故事書 ⭐ | The Lost Kitten、Pip's Garden、The Big Race：每本 8 頁，句子比較長、用到 Sight Words 2 的字，書單上標 ⭐ |
| 🚀 Next Level ⭐⭐ | 下一階段（2026-11）：**👂 Dictation 聽寫**（沒有圖、沒有提示字，只聽 Pip 唸單字再拼，三個字母和進階單字混合，多 3 個干擾字母；拼完才出現圖）。**📰 Read It!**（只顯示一句話、Pip 不唸，自己讀完選圖：The duck is under the table.／I see three cats.／I am swimming.；選項是同一隻動物不同位置或不同動物、不同數量、不同動作，要每個字都讀懂；錯兩次 Pip 才唸出來）。**🪜 Change a Letter**（cat → hat：看兩張圖，新字缺一個字母，選出要換的字母）。**🦉 ar, or, ow**（第二組母音組合：car、fork、cow…）。**🏃 I am ___ing**（I can run.／Look at me! I am running.）。**🚌 Went, ate, saw**（不規則過去式，Yesterday／Today 標籤）。後四組都有 📖 Learn。**📚 第三級故事書 ⭐⭐**：Pip and the Storm、Lily's First Day，題目會問 why |
| 📖 Learn | 先教再玩。Words 每一組（含 Actions、Describing）、Sentences 區的五組填空，和 Rhyme、Opposites、Big & Small，進到遊戲後上方有「📖 Learn」按鈕（不會自動跳出）。上課照「我說、一起說、你來」：一次一張大圖＋字，Pip 唸出來，再說「Say it with me!」（點圖可以再聽，按 🎤 可以跟著唸，Pip 會回應）；每教 3～4 個，就用剛教的內容出 1～2 題小確認（答錯會唸出選到的是什麼，錯兩次提示答案）。教完按 ▶️ Play 直接進遊戲，🔁 再上一次。一次教 8 個，下次打開接著教後面的 |
| 🎲 Games | 小遊戲區（7 個）：🎵 Rhyme 押韻（22 組字族）、🃏 Memory 翻牌（任一組單字的 6 對圖）、🙋 Simon Says（聽指令點身體部位）、↔️ Opposites 相反詞（12 組）、❓ What's Missing?（看圖補字母，多半是中間的母音）、🔡 ABC Order（「a b _」接下一個字母）、🅰️ Big & Small（大寫配小寫，常混入 b/d/p/q 這類長得像的字母） |
| 🎨 情境插圖（ART） | 💬 What do you say? 和 🌅 Morning to Night 的 26 個情境是用 image-studio（Gemini）生的繪本風插圖：水粉加色鉛筆畫風，固定七個角色：主角「你」以女生 Ella 為主、男生 Leo 為輔，朋友 Mia（女）和 Ben（男），加上媽媽、爸爸、奶奶，每張都照句子畫，例如只穿襪子站在門口、氣球卡在樹上。圖片在 `abc/art/*.webp`（800×600），生圖設定和提示詞在 `tools/studio/`（見 SCENES.md）。另外 Actions、More actions、My Day 的 42 張單字卡和 How do I feel? 的 15 個情境也換成同一組角色的插圖（`cards.tsv`）；Describing、Describing 2、Feelings 的 38 張單字卡和 How?、What can it do?、Can or can't? 的句型圖也換了（`cards2.tsv`）。14 本故事書全部換成繪本插圖（`story-<書>-<頁>.webp`，第 0 頁也是書架上的封面；Pip 有自己的定稿圖）旁邊講話的 Pip 也換成同一隻繪本狐狸：三張去背圖（`pip-idle`、`pip-talk`、`pip-blink`），講話時嘴巴開合、偶爾眨眼、頭輕輕晃；圖載不到時退回程式畫的 SVG。嘴巴和眼睛是從另外生成的圖只取那一小塊貼回同一張底圖，切換時臉不會跳動。。Spell／Spell+／Dictation 也有 📖 Learn 了：看圖、Pip 唸單字再一個字母一個字母拼出來，小確認問第一個字母和哪個字。沒有圖片的地方，照舊用 emoji 或程式畫的 SVG |
| 🆕 2026-11 日常用語 | Sentences 區新增 **🌅 Morning to Night**（一天從早到晚的生活用語，題目照時間順序：早上兩題、下午兩題、晚上兩題，圖上有 🌅 Morning／☀️ Afternoon／🌙 Night 標籤；Pip 說「It is morning. The alarm rings. Mom opens the door. What do we say?」→ Time to get up!；共 13 句：Let's brush our teeth.、What's for breakfast?、Put on your shoes.、Wash your hands.、Time for lunch!、Clean up your toys.、Time for a bath.、Can you read me a story?、Sweet dreams!…）、**🙋 Ask and Answer**（日常問答：Pip 問、孩子選回答，How are you?／Are you hungry?／Can you swim?／Do you like apples?／What time is it?…14 組；答案用不同的小字 am、can、do、isn't，只有一個說得通）。兩組都有 Learn |
| 🆕 2026-11 單字與片語 | **Things 新增 5 組**：🍳 In the kitchen、🏞️ Places、🎸 Music、⚽ Sports、🌦️ Weather（「It is sunny.」「What is the weather like?」）。Words 區新增 **🎣 More actions**（cooking、fishing、juggling…）、**🧸 Describing 2**（heavy、soft、sharp、smelly…），都有 Learn。**🙃 Odd One Out**（四張圖找出不同類的：Which one is not something to eat?／an animal／for music…；選錯會說「Banana. It is something to eat.」）。**🌻 Two Words, One Word ⭐**（複合字：看向日葵 🌻，sun ___ 選 flower；sunflower、rainbow、cupcake、butterfly、toothbrush…12 個；會組成別的真字的選項不出現）。Sentences 區新增 **💬 What do you say?**（生活用語：看情境選要說的話——Thank you!、Bless you!、I'm sorry.、Excuse me.、Nice to meet you!…13 句；也算對的說法不會同時當選項）、**🪁 Word Pairs**（動詞搭配：I can ___ a kite → fly；ride a bike、brush my teeth、take a bath…13 組）。三組新填空都有 Learn |
| 🆕 2026-10-28 | **🪥 My Day**（Words 區，日常作息：waking up、brushing teeth、taking a bath、going to bed…12 個，每張圖都是孩子在做那件事，有 Learn）。**🧸 Behind, between ⭐**（behind／in front of／between／next to the box，箱子和動物分層畫：behind 被箱子擋住一半、between 是兩個箱子中間；選項是整個片語）。**😊 How do I feel?**（看發生了什麼事推想心情：My balloon flew away. I feel ___；選項附表情，意思相近的心情不會同時出現；Learn 用新的情境出確認題）。**🧱 Make a Sentence**（看圖把字卡排成句子，例如 The dog / is / running.，多一張和圖不符的字卡；選錯會說「Look at the picture again」或「What comes first?」）。**🔎 Find it!**（聽力：公園、房間、農場、海邊四張大圖，每次換一張；前三題「Find the dog.」，後三題要聽位置、顏色、大小才分得出來：the cat under the tree／the cat next to the house、the red balloon、the big sheep；泡泡不顯示題目）。**🔢 Story Order**（Pip 講三段小故事，孩子依 First／Next／Last 排圖；剩最後一張時自動放上，不問沒有意義的題目；12 個故事，有 Learn）。手機橫拿時，填空和排句子畫面縮小圖片、🔊 改放在字卡旁，不再被切掉 |
| 👀 Sight Words | 常見字（I、the、see、can、like…共 30 個）：先看字、聽 Pip 唸，再從三張字卡找出來；之後只聽不看再找一次。答對會聽到一句用到這個字的例句 |
| 📚 Stories | 8 本原創小故事書（每本 6～7 頁）：Pip's Hat、The Big Red Bus、Little Duck、Bedtime for Pip、The Hungry Monkey、Rainy Day、Pip at the Farm、The Snowman。Pip 唸的時候字會一個個亮起來，點任何一個字可以聽那個字；讀完回答 3 題（選項順序隨機） |
| 💬 Talk | 和 Pip 用英文聊天的 19 個情境：打招呼、顏色、動物、點心、數數、天氣、心情、家人、玩具和動作、在哪裡（in／on／next to）、生日派對、早安日常（刷牙、早餐、please／thank you）、穿衣服（冷／熱）、形狀、公園（輪流：Can I have a turn?）、商店（買東西、數硬幣付錢）、Ouch!（哪裡痛、身體部位）、睡前（數綿羊、說晚安）、餵動物（猴子吃什麼？）。可以點圖片回答，也可以按 🎤 用說的 |
| ⭐ Challenge | 進階挑戰：🧩 Spell+（4～5 個字母、有連音的單字，沒有提示字，多 3 個干擾字母）、📖 Reading（只顯示字、不唸出來，自己讀再選圖，選項是長得像的字）、📝 Sentences（聽 Pip 說一句話，把字卡排成句子，多一張干擾字卡）、👂 Listen（聽較長的指令，例如 Find the small blue star.／Find three red hearts.，選出對的圖） |
| 📒 Stickers | 貼紙簿：20 個主題頁，共 274 種貼紙，每頁有自己的場景。動物住在牠真正的生活環境：Swamp 沼澤（鱷魚、青蛙、河馬、紅鶴、天鵝、海狸…）、Savanna 草原（獅子、斑馬、長頸鹿、大象、犀牛、花豹、水牛）、Desert 沙漠（駱駝、仙人掌、蠍子、蜥蜴）、Jungle 雨林（老虎、猴子、猩猩、樹懶、蛇、鸚鵡、孔雀）、Forest、Under the Sea、Farm、Garden、Snow Land，其他主題頁：Island、Mermaid Lagoon、Town、Party、Space、Dino Land、Fairy Tale、Music Show、Sports Day、Bakery、Building Site。每完成一輪得到一張，優先補齊正在收集的那一頁，收齊所有貼紙之前不會重複；新貼紙先貼在牠自己的頁。頁面下方的收集欄有兩個分頁：🗂️ 這一頁的貼紙（沒拿到的是灰色剪影），🎒 全部收集到的貼紙——**任何貼紙都可以貼到任何一頁**（每張貼紙只算一份，貼在一頁就不能同時貼在另一頁，拖回收集欄就收起來）。把動物貼到牠住的那一頁，Pip 會說「A crocodile lives in the swamp!」。點貼紙會唸出英文。**收齊一頁**（2026-12）：拿到那一頁最後一張貼紙時，拿貼紙的視窗變成金框、彈出「Page complete!」緞帶和搖擺的 🏅、多放兩波彩帶，Pip 說「You finished the farm page! Great job!」，📒 按鈕一直跳；打開那一頁時獎牌彈出來、金框閃一下。之後那一頁一直有金框和 🏅，頁籤也是淡金色加 🏅。每頁只慶祝一次（記在 `S.book.done`）。存檔 `S.book.v`：版本 2 起貼紙可以跨頁放；舊存檔第一次載入時，被重新分類的貼紙會搬到新的頁（只做一次） |

任何時候點 Pip，他會再說一次題目。

## 設計原則
- 語音優先：說明都由 Pip 用英文說，沒有中文提示。
- 不懲罰：沒有扣分、沒有倒數、沒有失敗畫面；答錯就再示範一次。
- 大按鈕（至少 64px），只用點和畫。
- 預設 15 分鐘提醒休息。

## 小螢幕（2026-12-24）
- 選項放不下時 `fitQuiz()` 會把題目區塊縮小，答案不會被 Pip 的泡泡蓋住
- 寬度 380px 以下字母格縮小，五排字母都在畫面裡；選單頁（故事、聊天、Blends…）比畫面高時從最上面開始排，可以往下捲
- 直拿、高度 740px 以下，貼紙簿的分頁排成一排左右滑，場景比較大；手機橫拿時 Write 左邊的字卡和按鈕排緊一點
- 手機橫拿時字母表三排剛好放進畫面（`.lgrid .lbtn` 的高度照螢幕算），貼紙簿的分頁和「這一頁／全部」按得到的範圍加大；手機直拿時選大小寫的畫面不顯示標題（放不下）。

## 家長區
按住右上角的 ⚙️ 兩秒，再答一題加法，就能進入：
- 進度：貼紙（幾種、收齊幾頁）、每個字母的星星、拼過的單字、需要多練的開頭音、今天玩了多久
- 設定：提示字、英文語速、英文聲音、麥克風、休息提醒、全螢幕、清除進度、回遊戲大廳

進度存在瀏覽器的 localStorage（key `abc-island-v1`）。2026-12 新增的欄位（舊存檔載入時自動補上，不改舊欄位）：
- `S.last`：每個活動最後一次從首頁點進去的日期（`'fill:mage': '2026-12-17'`），Today 用來挑「最久沒玩的」
- `S.daily`：`{ day, picks, done, cheer }`，今天 Today 挑的活動、哪些打了 ✔、Pip 稱讚過了沒
- `S.book.done`：已經慶祝過收齊的貼紙頁（頁 id → 日期）。舊存檔第一次載入時，已經收齊的頁直接記成 `'old'`：有獎牌但不會突然跳出慶祝（當初收齊時 Pip 已經恭喜過）

## AI 提示
- 第二次答錯、正確的卡片亮起來時，遊戲把 Pip 的題目（`Pip.again()` 會重念的那句）、正確答案、孩子選的送到 `/api/tutor`，Pip 用很簡單的英文補一句提示（例如 "Look at the first sound!"），聲音是 Azure 的 en-US-JennyNeural（`/api/tts?v=en`）。家長區可以關（`S.settings.ai`）。
- 統一監看 `.shake` 之後 1.5 秒內出現的 `.glow`，所以新的活動照「答錯加 .shake、第二次答錯讓正確答案加 .glow、設定 Pip.again」就會自動有提示。

## 語音
- Pip 的聲音是預先錄好的音檔（`audio/`），用開源模型 Kokoro-82M（Apache-2.0）的 af_heart 聲音錄製（語速 0.8），小朋友角色用 af_sky（0.9）。字母的純音（自然發音）是家長錄的真人聲音。遊戲用 Web Audio 播放，所以不依賴瀏覽器的語音功能（Mac 上的 Chrome 就叫不出系統語音）。
- 題目唸得比一般句子慢一點（`ASK_RATE` = 0.87，再乘上家長區設定的語速），音高不變：有問號的句子、Find…／Let's spell…／Listen…／Where…這類提示，還有填空句和它的選項、Learn 的小確認題。慢速的句子用 `<audio>` 播放（保留音高）；播放失敗時改回一般速度。教學、稱讚、故事朗讀維持原本速度。
- 沒有音檔的句子才改用瀏覽器內建語音（`speechSynthesis`）。中文提示已關閉（`zh()` 一律回傳 null）。
- 自然發音的字母音（⟦s⟧）和連音是家長用 `tools/soundbank/recorder.html` 錄的，原始錄音和處理方法在 `tools/soundbank/`。
- 只有一個字的台詞（例如 "frog."）用 `tools/kokoro-short.mjs` 錄：唸三次取最後一次，避免 Kokoro 在很短的輸入前面多出一個 a 音。
- 單獨唸一個字母（例如拼字時的 ‹b›）是用 Kokoro 連唸三次「b. b. b.」再切出最後一次，因為只給一個音節時 Kokoro 會唸得很怪。
- 台詞清單在 `audio/phrases.tsv`：`id`、聲音（pip／kid／zh）、文字。字母寫成 `‹a›`，錄音時會照字母名稱唸（a 唸「ay」）。`id` 是「聲音|文字」的 FNV-1a 32-bit 雜湊。
- 錄音工具在 `tools/`：
  - `try-voices.sh`：做一個比較 Kokoro 和 macOS 聲音的試聽頁
  - `kokoro-record.mjs all phrases.tsv <資料夾> af_heart af_sky 0.8 0.9`：用 Kokoro 錄全部英文（純音除外；需要 Node.js，第一次會下載模型；沒有 afconvert 時用 ffmpeg）
  - `soundbank/`：產生 35 個字母純音
  - `trim-silence.sh <資料夾>`：剪掉 Kokoro 音檔前後多餘的靜音（需要 ffmpeg）
  - `make-audio.sh`：用 macOS `say` 錄
- 聊天的 🎤 用 `SpeechRecognition`（Android 的 Chrome、桌機 Chrome、Safari 支援）。只比對關鍵字，聽不懂就讓孩子選圖片，不判錯。Chrome 的語音辨識會把聲音送到 Google 處理；遊戲本身不錄音、不儲存任何聲音或對話。語音辨識需要 https 或 localhost。

## 遊玩
```sh
python3 -m http.server 8000   # 在 littlethings 根目錄，然後打開 http://localhost:8000/abc/
```
