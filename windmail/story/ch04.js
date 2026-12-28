// 第四章　怕黑的巨人
window.STORY.texts.c4 = { start: 'g_start', text: `
== g_start
~music dark
~bg darktown
~show he worry left
~show gu worry right
前面有一個小村子。沒有燈，也沒有月亮。
@he worry: 有人嗎？
~sfx thud
叩！有人撞到門。哎喲！有人撞到人。
@gu shock: 誰踩到我的腳！
@he worry: 是我。對不起。
~hide gu
~show owl grumpy right
~set met.owl
@owl grumpy: 走路小心。我是貓頭鷹，這裡只有我看得到。
@owl grumpy: 月亮不見了！昨天半夜就不見了！
@owl worry: 我送了十二個小孩回家，一個一個送。我快要累扁了。
@he think: 月亮怎麼會不見呢？
@owl think: 我看到了好大的腳印，往山洞那邊走。
~if item.stonew
小禾的口袋裡，有一點點光。是山送的石頭。
~else
小禾牽著阿咕的翅膀，一步一步，用腳摸著路走。
~endif
@he shock: 第四封信，畫的就是大腳印！
~goto g_road

== g_road
這麼黑，要怎麼走到山洞呢？
* (owl) 請貓頭鷹帶路 -> g_owlway
* (print2) 用腳去摸大腳印 -> g_footway

== g_owlway
@owl calm: 跟我來。左邊有樹。
~sfx thud
@gu shock: 哎喲！
@owl calm: 右邊有石頭。
~sfx thud
@gu shock: 哎喲！
@owl grumpy: 我說的時候，你要聽，不是要去撞。
@gu grumpy: 你說得太慢了！
兩隻鳥一路吵架。吵著吵著，就不覺得黑了。
@owl worry: 山洞到了。我只送到這裡。我……我還有事。
~goto g_cave

== g_footway
~hide owl
~show gu calm right
小禾伸出一隻腳，踩踩看。平的。平的。平的。
~sfx water
撲通！不平了！
@he shock: 我掉進去了！是一個水池！
水只有到膝蓋。好多小小的東西，在腳邊鑽來鑽去。
@he happy: 哈哈哈，好癢！是小魚！
@gu think: 腳印裡面，怎麼會有魚？
一個腳印，一池水。一個腳印，又一池水。
踩呀踩，走呀走，前面出現了一點點光。
~goto g_cave

== g_cave
~bg giantcave
~music hush
~show giantm worry center
~set met.giant
山洞裡面，好亮好亮。
有一個很大很大的巨人，躲在棉被旁邊。
他抱著月亮，抱得好緊。
月亮的臉，有一點扁扁的。
@giantm shock: 不要進來！
@giantm worry: 我……我很可怕喔！吼！
吼得好小聲，像在打嗝。
@gu worry: 他在發抖。整個山洞都在發抖。
@he calm: 你好。我是小禾，我來送信。你還好嗎？
巨人看看小禾，又看看後面黑黑的洞口。
@giantm sad: ……外面很黑。
@giantm sad: 以前晚上，風會從洞口走過去，呼，呼，像在說我在這裡。
@giantm sad: 現在什麼聲音都沒有。好黑，好安靜。
@giantm worry: 我只是想借月亮一下下。
月亮在他懷裡，用嘴巴做了兩個字的形狀。
@gu think: 它說……救命？
@giantm shock: 啊！對不起！我抱太緊了嗎？
他鬆開一點點。只有一點點。
小禾懂這種感覺。關燈以後，衣櫃的門會變得好大。
要怎麼幫忙呢？
* (firefly) 請螢火蟲來當小夜燈 -> g_fly
* (starsky) 牽著他，出去看看黑黑的外面 -> g_dark
* (stonew) 送他會亮的小石頭 -> g_stone | if item.stonew

== g_fly
~bg darkhill
~music wander
~show he smile left
~show gu calm right
小禾跑到草地上。草裡面，有好多小小的光。
@he calm: 螢火蟲，你們可以幫忙嗎？有一個巨人怕黑。
螢火蟲飛成一個問號。
@gu think: 牠們問，怕黑的巨人，有多大？
@he happy: 比大樹還要大！
螢火蟲笑得一閃一閃的。
@gu calm: 牠們說，牠們也怕黑。所以才要自己帶燈。
~bg giantcave
~show giantm shock center
螢火蟲排成一排，飛進山洞裡。
一隻停在枕頭上，一隻停在巨人的鼻子上。
@giantm shock: 哈……哈……哈啾！
~fx shake
月亮從他懷裡跳了出來，滾了三圈。
~show giant shock center
~hide giantm
@giant shock: 咦？還是亮的？
@giant smile: 小小的亮。剛剛好的亮。
~goto g_letter

== g_dark
@he calm: 我也怕黑。可是兩個人一起，就只剩一半怕。
@gu calm: 三個人。只剩一點點。
巨人伸出一根手指頭。小禾用兩隻手牽住它。
~bg darkhill
~music magic
~show giantm worry center
~show he calm left
他們慢慢走到外面。巨人把眼睛閉得緊緊的。
@he calm: 不要用看的，先用聽的。
唧唧唧。草在說話。
呱。遠遠的，有青蛙。
@giantm shock: 那個咚咚咚是什麼？
@he smile: 是你的心跳呀。它也在陪你。
巨人把眼睛打開一條縫。然後，再打開一點點。
@giantm shock: 好多……好多星星！
@giantm shock: 我抱著月亮的時候，一顆都看不到！
他的手慢慢鬆開。月亮自己跳到草地上，伸了一個懶腰。
~show giant smile center
~hide giantm
@giant smile: 原來黑黑的，是給星星用的。
~goto g_letter

== g_stone
小禾把口袋裡的小石頭，放在巨人的手心。
~lose stonew
在他的手裡，石頭小得像一粒米。
可是它亮了。溫溫的，像有人在裡面留一盞燈。
@he calm: 這是山給我的。我睡不著的時候，都握著它。
@giantm worry: 給了我，那你怎麼辦？
@he smile: 我有阿咕呀。
阿咕突然忙著整理羽毛。
巨人看著小石頭，看了好久。
月亮輕輕的，從他的手裡滑出來。
~show giant smile center
~hide giantm
@giant smile: 它好小，可是它不怕。
~goto g_letter

== g_letter
@he calm: 這是給你的信。
@giant worry: 給我的？從來沒有人寫信給我。是不是罵我的？
@giant worry: 你可以唸給我聽嗎？我要躲在棉被裡面聽。
~sfx page
~card letter | 給腳很大的人
下雨以後，你走過的地方，
就變成我們的池塘。
我們住在你的腳印裡，很舒服。

　　　　　　　二十三條小魚
~~
棉被裡面，好久都沒有聲音。
@giant sad: 我一直覺得，我走路太重了。
@giant sad: 我都用腳尖走，怕吵到別人。
@giant smile: 原來有人，在等我走過去。
?{seen.g_footway} @he happy: 我剛剛有踩到！牠們好癢！
他吸了一下鼻子。那聲音，好像打雷。
~goto g_moon

== g_moon
~bg darkhill
~music wander
~show giant calm center
~show he calm left
@he calm: 月亮，要還給大家了。
@giant smile: 嗯。我來丟。我丟東西很準。
巨人抱起月亮，蹲下來，用力一丟！
~sfx wind
咻……
~sfx pop
啵。月亮卡在松樹上面了。
@giant shock: 啊。
@giant worry: 太近了，我一伸手，樹會斷掉。
月亮掛在樹頂，只差一點點，就可以飛上去。
* (jump) 阿咕上去，幫它推一下 -> g_push | set brave += 1
* (climb) 小禾坐在巨人手上，去推 -> g_lift

== g_push
~show gu worry right
@gu worry: 我是郵差。郵差不送月亮。
@he smile: 可是它好像迷路的信喔。
阿咕看看月亮。月亮也看看阿咕，臉紅紅的。
@gu calm: ……地址是哪裡？
@he happy: 天上！
~sfx flap
啪啪！第一根樹枝。啪啪！第二根。
阿咕站在最高最高的地方，用屁股頂住月亮。
@gu shock: 一、二、三，咕！
月亮輕輕一跳，回到天空去了。
@gu happy: 送到了！請簽收！
~goto g_up

== g_lift
巨人把手放在地上。小禾坐上去，阿咕也擠上去。
手慢慢升高，像坐電梯。
@gu shock: 我先說，我不往下看喔！
月亮就在前面。摸起來涼涼的，像剛洗好的盤子。
@he smile: 一、二、三，推！
月亮輕輕一跳，回到天空去了。
@he happy: 我推了月亮！
~goto g_up

== g_up
~bg moontown
~music magic
~sfx magic
~show he happy left
~show owl shock right
村子一下子亮了起來。
門一扇一扇打開，小孩都跑出來了。
@owl shock: 月亮回來了！是誰拿走的？到底是誰？
大家都看著小禾。
後面的大樹後面，躲著一個人。樹太小了，根本躲不住。
小禾要怎麼說呢？
* (invite) 他怕黑，我們去陪他好不好 -> g_invite | set pal_giant; pals += 1
* (secret) 月亮自己回來的 -> g_secret | set pal_giant; pals += 1; g_kept
* (truth) 是巨人拿走的 -> g_told

== g_invite
@he calm: 有一個人，很大，可是很怕黑。他不是故意的。
@he calm: 我也怕黑。你們怕不怕？
好安靜。然後，最小的那個小孩，舉起手。
又一個。又一個。貓頭鷹也偷偷舉起翅膀。
@owl worry: 看什麼。我是值夜班，才學會不怕的。
~hide owl
~show giant shock center
十二個小孩跑到樹後面，把巨人拉出來。
@giant shock: 你們……不怕我？
有一個小孩說：你可以當我們的路燈嗎？
@giant happy: 我可以！我最會站著了！
~goto g_gift

== g_secret
@he smile: 月亮去散步，走累了，就回來了。
月亮在天上，眨了一下眼睛。
@owl think: 是這樣嗎？
貓頭鷹看看那棵發抖的大樹，沒有再問。
~hide owl
後來，大家都回家睡覺了。
~show giant smile center
@giant smile: 你幫我保守秘密。
@giant smile: 明天，我要自己去跟他們說對不起。我現在敢了。
~goto g_gift

== g_gift
@giant smile: 這個送給你。是我衣服上最亮的一顆。
是一顆金色的鈕扣，跟盤子一樣大。
~get button
@giant happy: 下次你怕黑，就叫我。我會走得很大聲過來！
~goto g_end

== g_told
@he calm: 是巨人拿走的。他在那棵樹後面。
~show owl angry right
@owl angry: 巨人！大家快進去，把門鎖起來！
~sfx door
門一扇一扇，全部關起來了。
~hide owl
~show giant sad center
大樹後面，巨人蹲了下來，蹲得好小好小。
@giant sad: 沒關係。我本來就應該說對不起的。
@he worry: 我不是那個意思……
@giant sad: 我知道。你說的是真的。
他用腳尖，輕輕的，走回山洞去了。
小禾說的，每一個字都是真的。
可是好像，少說了一句什麼。
~goto g_end

== g_end
~bg moontown
~music hush
~show he calm left
~show gu calm right
?{pal_giant} 那天晚上，村子裡每一扇窗戶，都亮著小小的燈。
?{!pal_giant} 那天晚上，小禾在山洞口，放了一朵花。
@gu calm: 小禾，你怕黑，為什麼還敢走進去？
@he think: 因為信在我這裡呀。
阿咕點點頭，好像在想一件很遠的事。
還有兩封信。喔，不對，還有三封。
最下面那一封，又偷偷亮了一下。
這一次，小禾看見了。
~next
` };
