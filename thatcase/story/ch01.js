// 第一章　報到
window.STORY.texts.c1 = { start: 't_lobby', text: `
== t_lobby
~music lobby
~bg lobby
星期一，八點四十分。你提早二十分鐘到，因為網路上說第一印象很重要。
招牌寫著：*大概可以股份有限公司*。
你面試了三次，三次都有問同一個問題：「請問公司主要是做什麼的？」
第一位主管說，我們做整合。第二位說，我們做平台。第三位想了很久，說，這個問題很好。
你錄取了。
~show quan calm center
~set met.quan
@quan: 名字？
你報上名字。警衛大叔翻開一本厚厚的登記簿，從第一頁慢慢找到最後一頁。
@quan think: 沒有你。
@quan: 可是有一個今天報到的。*測試帳號 02*。是你嗎？
* 不是，應該是弄錯了 -> t_wrong
* ……應該是我 -> t_right | set boss += 1

== t_wrong
@quan: 那你不能進去。
@quan: 測試帳號 02 可以進去。
你們兩個安靜地看著對方。牆上的鐘走到八點四十八分。
@quan: 你是測試帳號 02 嗎？
* 是 -> t_right2
* 我可以等有人來處理 -> t_wait | set late; soul += 1

== t_wait
你坐在沙發上等有人來處理。
八點五十五分，沒有人來處理。九點整，沒有人來處理。
九點十分，一個經過的人對你說：「你怎麼還在這裡？要開會了。」你問他是誰，他說：「不好意思，我也在等人處理。」
@quan sad: 他等了兩年了。
你站起來，走回櫃台，說：我是測試帳號 02。
~goto t_right2

== t_right
@quan smile: 上道。
~goto t_right2

== t_right2
~sfx ding
閘門亮了綠燈。不只你面前這一道，*整排都亮了*。
@quan shock: 哦？
他低頭在登記簿寫了幾個字，用手遮著，不讓你看。
~goto t_joy

== t_joy
~bg office
~show joy happy center
~set met.joy
@joy happy: 歡迎加入！我是喬伊，幸福推進專員！今天一到十分，你有多幸福？
* 七分 -> t_joy7
* 我才剛進門 -> t_joy0 | set soul += 1
* 十分！ -> t_joy10 | set boss += 1; soul -= 1

== t_joy7
@joy worry: 七分喔……
她在平板上按了幾下，表情很凝重。
@joy: 低於八分要填改善計畫。沒關係，我先幫你填八分，你欠我一分。
~goto t_badge

== t_joy0
@joy happy: 好的，「剛進門」，我幫你歸類在*期待*。期待是九分。
~goto t_badge

== t_joy10
@joy happy: 太好了！上一個十分的人，第三天就——
@joy smile: ——總之，太好了！
~goto t_badge

== t_badge
她把識別證掛到你脖子上。
~get badge
照片是你的。名字是「測試帳號 02」。
你指著名字。她看了看，點點頭，像醫生看見一個很常見的症狀。
@joy: 改名字很簡單！用你本人的帳號，送一張更名單就好。
@joy: 你本人的帳號是「測試帳號 02」。更名單的申請人，不能是測試帳號。
@joy happy: 很簡單吧！
從這一刻起，全公司都叫你*小二*。
~goto t_seat

== t_seat
~bg seat
~hide all
你的座位很乾淨，乾淨得像有人匆忙離開過。
仙人掌是上一個人的。「加油」的杯子也是上一個人的。隔板上貼著幾張便利貼，其中一張寫著「不要問」，另一張寫著「不要關」。
你還沒坐下，後面就有人說話了。
~show hao smile center
~set met.hao
@hao smile: 小二是吧！我是你主管，郝有為。我們這裡很扁平，叫我郝經理就好。
@hao: 對了，*那個案子*，進度怎麼樣？
你{late|九點二十三分|九點零三分}才坐下。現在是{late|九點二十四分|九點零四分}。
* 不好意思，請問是哪個案子？ -> t_ask | set asked; soul += 1
* 目前都在掌握中 -> t_grip | set boss += 1; soul -= 1
* 我剛到，正在了解 -> t_learn

== t_ask
空氣停了。
附近三個人同時停下打字。其中一個，手還舉在半空中。
@hao shock: ……哪個案子？
@hao worry: 就是……*那個*案子啊。
他看著你，你看著他。你發現他額頭上有汗。
@hao smile: 哈哈，會開玩笑，很好。十點會議上你先報告一下。
~goto t_who

== t_grip
@hao happy: 很好！我就喜歡這種態度。
他拍拍你的肩膀，明顯鬆了一口氣，像一個把燙手的鍋子交出去的人。
@hao: 十點會議上你先報告一下。
~goto t_who

== t_learn
@hao: 了解很重要。這個不急。
@hao smile: 十點給我就好。
~goto t_who

== t_who
~hide all
~sfx type
你打開電腦。測試帳號 02，密碼已經幫你填好了。信箱裡有 *1,847* 封未讀，全部跟「那個案子」有關。
~card mail | RE: RE: RE: FW: RE: 那個案子 | 寄件人：全體同仁　收件人：全體同仁
同意樓上。

> 如題，請協助。

>> 收到，請問現在是誰在負責？

>>> 如附件。

（附件已於 104 年移除）
~~
離十點還有{late|半個小時|四十分鐘}。你決定問清楚。
~goto t_hub

== t_hub
* 問總務美惠姐 -> t_mei | once
* 問工程師阿哲 -> t_zhe | once
* 問業務凱文 -> t_kai | once
* 不問了，直接去開會 -> t_meet
* 三個都問完了，去開會 -> t_meet_wise | if seen.t_mei && seen.t_zhe && seen.t_kai

== t_mei
~bg office
~show mei calm center
~set met.mei
美惠姐在幫椅子貼標籤。她抬頭看了一眼你的識別證，又看了一眼你坐的方向。
@mei worry: 你坐那個位子喔。
@mei: 椅子還好坐嗎？那張椅子很好。前面四個都說很好。
你問她，那個案子到底是什麼。
@mei shock: 噓！
她把你拉到影印機後面。影印機立刻開始印東西，她一掌拍下去，它就停了。
@mei: 我來十七年，教你三件事。第一，冰箱裡有寫名字的不能吃，沒寫名字的更不能吃。
@mei: 第二，會議室的門要用拉的，上面寫推。
@mei: 第三，那個案子，*你去問阿哲*。
~goto t_hub_back

== t_zhe
~bg office
~show zhe calm center
~set met.zhe
阿哲戴著耳機，沒有接任何東西。他看到你，撕下一張便利貼，貼在你手臂上。
~sfx page
~card note
有事？
~~
你問他，那個案子是什麼。
他寫了很久。撕下來，想了想，揉掉，又寫一張。
~card note
那個案子的系統是我寫的。
功能是顯示「系統維護中」。
七年沒有當機過。
~~
你問，那它原本要做什麼？
~card note
問郝經理。
~~
~if seen.t_mei
郝經理要你報告，美惠姐要你問阿哲，阿哲要你問郝經理。你在紙上畫了一個圓。畫得很圓。
~clue nobody
~endif
~goto t_hub_back

== t_kai
~bg office
~show kai happy center
~set met.kai
@kai happy: 小二！兄弟！那個案子有你我就放心了！
@kai: 我已經跟客戶說了，下個月上線。
你問，客戶是誰？
@kai shock: 欸？
@kai think: 你這個問題……很有高度。
@kai happy: 沒有啦，客戶那邊我來顧，你只要把東西做出來就好。
* 要做什麼東西？ -> t_kai2
* 好，沒問題 -> t_kai3 | set team += 1; soul -= 1

== t_kai2
@kai: 就是客戶要的東西啊。
@kai: 欸我有電話。
他沒有電話。他把香蕉放在耳邊，走掉了。
~goto t_hub_back

== t_kai3
@kai happy: 就是這個精神！
他當場打給客戶，說「我們小二說沒問題」。你聽見電話那頭也說了一句：「好，那個案子終於有進度了。」
原來客戶也叫它那個案子。
~goto t_hub_back

== t_hub_back
~bg seat
~hide all
?{!(seen.t_mei && seen.t_zhe && seen.t_kai)} 你回到座位。桌上多了兩張便利貼，都寫著：「進度？」
?{seen.t_mei && seen.t_zhe && seen.t_kai} 你回到座位。三個人，三個方向，最後都指回你的椅子。
~if seen.t_mei && seen.t_zhe && !clue.nobody
~clue nobody
~endif
~goto t_hub

== t_meet_wise
你明白了一件事：*沒有人知道*。
而且，每一個人都以為只有自己不知道。
這種心情你很熟，你從今天早上八點四十分就是這樣。
~set team += 1
~goto t_meet

== t_meet
~bg meeting
~music absurd
會議室的門寫著「推」。
?{seen.t_mei} 你用拉的，門開了。後面兩個同事用推的，撞在一起。
?{!seen.t_mei} 你推了三次，門沒有動。美惠姐從後面伸手，拉開。她看了你一眼，眼神很溫柔，像在看第五個。
長桌旁坐了十四個人。投影幕上寫著：進度百分之九十七。
~show hao smile left
@hao smile: 好，我們先對齊一下。那個案子，上禮拜是百分之九十七，這禮拜是多少？
你看見投影片右下角的日期。七年前的。
牆上的螢幕裡是總經理。西裝筆挺，微微點頭的姿勢，看起來非常專注。
四十分鐘過去了，他沒有眨過眼睛。
~clue boss1
~sfx ding
@hao: 那麼，請新的負責人說明一下。小二？
十四個人轉過來看你。
@hao worry: 那個案子……到底會長什麼樣子？
你聽得出來。他不是在考你。他是真的*很想知道*。
你張開嘴巴。不管你接下來說什麼，它就會是真的。
* 「是一個 App。」 -> t_app | set what = 1
* 「是一台機器。」 -> t_machine | set what = 2
* 「是一場活動。」 -> t_event | set what = 3

== t_app
「是一個 App。」你說。
會議室安靜了三秒。
@hao happy: App！對！就是 App！
@kai happy: 我就說嘛！我跟客戶也是這樣講的！
阿哲舉起一張便利貼：*「它會顯示什麼？」*
你說：「它會……提醒大家。」
「提醒什麼？」
「提醒那件事。」
所有人都低頭寫下來。有人寫了兩頁。
~goto t_own

== t_machine
「是一台機器。」你說。
會議室安靜了三秒。
@hao happy: 機器！對！我一直都說要有硬體！
@kai happy: 客戶最喜歡看得到摸得到的東西了！
阿哲舉起一張便利貼：*「多大？」*
你用手比了一下。你本來只是想伸個懶腰。
美惠姐立刻記下：「一百六十公分。要先量電梯。」
~goto t_own

== t_event
「是一場活動。」你說。
會議室安靜了三秒。
@hao happy: 活動！對！就是要把大家聚在一起！
@joy happy: 我可以帶氣球！
阿哲舉起一張便利貼：*「慶祝什麼？」*
你說：「慶祝……這個案子。」
沒有人覺得哪裡不對。喬伊已經在算氣球了。
~goto t_own

== t_own
~show hao happy left
@hao happy: 七年了！第一次有人把它講得這麼清楚！
有人開始鼓掌。鼓掌慢慢變成一種禮貌，沒有人敢先停。
~sfx win
@hao: 那就這樣定案，那個案子由小二全權負責。
@hao smile: 對了，全權負責需要用印。用印要找*陳協理*簽。他今天在。他每天都在。
~get form
螢幕裡的總經理，還是保持著那個點頭的姿勢。
~goto t_lunch

== t_lunch
~bg pantry
~music lobby
~hide all
中午十二點零一分，辦公室裡忽然一個人都沒有。
你手上有一張第八版的用印申請單、一個空空的胃，和一個小時。
* 跟大家一起去吃飯 -> t_eat | set team += 2
* 留下來把 1,847 封信看完 -> t_mails | set liver -= 2; boss += 1
* 趴在桌上睡一下 -> t_nap | set liver += 1

== t_eat
~show mei smile left
~show kai happy right
你們擠在巷口的自助餐。美惠姐幫你多夾了一塊滷豆腐。
@mei: 你講得很好。App 也好、機器也好、活動也好，有一個樣子，大家才睡得著。
@kai: 對啊，我七年沒睡好了。
你問，前面四個負責人後來去哪了？
筷子停了一下。
@mei calm: 第一個升官。第二個創業。第三個去種咖啡。
@mei worry: 第四個……沒有人記得他離職。
@kai: 誰？
@mei: 就坐小二那個位子的。
@kai think: 那個位子之前有人？
~goto t_sign

== t_mails
~bg seat
~sfx type
你從最舊的一封開始看。
七年裡，這個案子換了四個名字、十一種顏色、三十六個版本。有人為了它的簡稱開過六次會，最後決定簡稱「那個」。
第 1,846 封是昨天寄的。寄件人：*測試帳號 01*。
~card mail | （無主旨） | 寄件人：測試帳號 01　收件人：測試帳號 02
你會坐到我的位子。
抽屜拉出來，看底下。
~~
昨天，你還沒有報到。
~goto t_sign

== t_nap
~bg seat
你趴下來，額頭碰到桌面，發現桌面有一個淺淺的凹痕，剛好是額頭的形狀。
前面的人，也是這樣睡的。
你睡得很好。夢裡有一個人坐在你旁邊，跟你說了一句很重要的話，醒來就忘了。
桌上多了一張便利貼，是阿哲的字：*「你會說夢話。你說：排骨。」*
~goto t_sign

== t_sign
~bg tree
~music hush
~show tree calm center
~set met.tree
協理辦公室在走廊盡頭。你敲門，沒有人應。你推門進去。
辦公桌後面，沒有人。
辦公桌旁邊，有一棵發財樹。
你等了五分鐘，才看到花盆上的名牌。
*陳協理。行政中心。*
牆上掛著他的考績：優等，連續五年。你認真回想郝經理說的話。「他今天在。他每天都在。」
桌上貼著一張公文流程：「請將申請單置於盆底。葉落為准，不落為退。」
~goto t_tree

== t_tree
* 照規定，把申請單放在盆底，等 -> t_tree_wait
* 先幫他澆一杯水 -> t_tree_water | set watered; tree += 2
* 自己拔一片葉子 -> t_tree_pull | set tree -= 1; soul -= 1; boss += 1

== t_tree_wait
你坐下來等。下午一點半，兩點，兩點半。
這是你今天最安靜的一個小時。沒有人問你進度。
~sfx page
一片葉子掉了下來，剛好落在「核准」那一格。
你站起來，不知道為什麼，鞠了一個躬。
~goto t_afternoon

== t_tree_water
~sfx water
~show tree happy center
土已經乾得裂開了。你倒了一杯水，慢慢地澆。
沒有人幫一個協理澆過水。大家只跟他要簽名。
你坐在旁邊，跟他講了一下你早上的事。他聽得很專心，一次都沒有打斷你。
~sfx page
三片葉子一起掉下來。*准、准、速辦。*
~goto t_afternoon

== t_tree_pull
你左右看了看，沒有人。你伸手，拔了一片。
~fx shake
~sfx creak
~show tree sad center
整棵樹晃了一下。旁邊的葉子慢慢垂下來。
申請單過了，可是你走出去的時候，覺得背後有人在看你。
下午三點，行政中心發了一封公告：「請同仁尊重主管。」
~goto t_afternoon

== t_afternoon
~bg seat
~music busy
~hide all
下午像一條輸送帶。
~card chat | 那個案子（48 人）
郝經理：那個案子有簽了嗎
>小二：簽了
郝經理：讚
凱文：客戶問可不可以有兩個
喬伊：大家今天幾分幸福呢（笑臉）
有人收回了訊息
郝經理：小二，順便做一份簡報，不急
郝經理：六點前給我就好
~~
現在是五點五十八分。
~goto t_six

== t_six
~sfx ding
六點整。
鐘響了，*沒有一個人動*。
四十幾個人盯著螢幕，打字的聲音忽然變得很大。你旁邊的人在打：「ㄚㄚㄚㄚㄚㄚㄚ」。
郝經理的辦公室燈亮著。簡報還沒有做。
* 站起來，下班 -> t_go | set left; soul += 1; boss -= 1; liver += 1
* 留下來做簡報 -> t_stay | set liver -= 2; boss += 2
* 用一分鐘做完簡報，然後下班 -> t_one | set left; team += 1

== t_go
你站起來。椅子發出很大的聲音。
四十幾個人抬起頭。沒有人說話。有人的眼神像看見有人走出監獄，有人像看見有人走進去。
你說：「我先走了，大家辛苦了。」
阿哲慢慢舉起一張便利貼：*「可以這樣嗎？」*
~bg exit
~music warm
外面的天還是亮的。你已經忘記，六點的天是亮的。
~goto t_drawer_out

== t_one
~sfx type
你打開簡報，第一頁打上「那個案子」，第二頁打上「持續推進中」，第三頁打上「謝謝聆聽」。寄出。
十秒後，郝經理回信：「很完整。」
你站起來下班。阿哲看著你的背影，默默把你的簡報存成範本。
~bg exit
~music warm
外面的天還是亮的。
~goto t_drawer_out

== t_stay
~bg night
~music dark
八點。九點。十點。
人一個一個走了，每個人經過都跟你說「辛苦了」，說得像在掃墓。
簡報做到第六十頁的時候，你發現你在解釋一個不存在的東西，而且解釋得越來越合理。
你有一點害怕，也有一點驕傲。
~goto t_drawer

== t_drawer_out
~show quan smile center
走過大門的時候，全叔叫住你。
@quan: 小二，六點零五分下班。七年來第二個。
@quan think: 第一個是上次那個測試帳號 01。他報到那天也是六點零五分走。
你問，那他最後一天是幾點走的？
全叔翻開登記簿，翻了很久，把簿子轉過來給你看。
測試帳號 01，今年三月四日，上午八點五十二分，*進*。
後面那一格，是空的。
@quan worry: 他沒有出來過。
~clue zero1
~goto t_end

== t_drawer
~hide all
你伸手到抽屜找計算機，手指摸到抽屜底下，貼著一張紙。
~sfx page
~card note
那個案子，
不要說你知道。

　　　　測試帳號 01
~~
~get sticky
太晚了。你早上十點半，就說了。
~sfx phone
螢幕自己亮了起來，跳出一個對話框。
~card chat | 測試帳號 01
測試帳號 01：還在嗎
~~
~clue zero1
~goto t_end

== t_end
~if left
你走進捷運站，手機震了一下。公司群組，郝經理。
~else
你還沒回，手機先震了。公司群組，郝經理。
~endif
~card chat | 那個案子（48 人）
郝經理：各位，客戶剛剛來信
郝經理：他們非常喜歡小二的想法
~~
~goto t_end2

== t_end2
?{what == 1} 「他們說，*他們一直以來要的就是一個 App*。」
?{what == 2} 「他們說，*他們一直以來要的就是一台機器*。」
?{what == 3} 「他們說，*他們一直以來要的就是一場活動*。」
「下個月五號看成品。這個不急。」
今天是第一天。
~next
` };
