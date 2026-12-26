// 第六章　燈塔和鯨魚
window.STORY.texts.c6 = { start: 's_start', text: `
== s_start
~music fog
~bg shoredark
~show he worry left
~show gu worry right
走到海邊的時候，天已經黑了。
海好大。大得像把天空倒過來放。
~if item.pebble
口袋裡叩了一下。小禾把小石頭拿出來，放在沙灘上。
@he smile: 到了。這就是海。
河也剛剛流到這裡，伸出手，摸摸它的頭。
小石頭在月光下，看起來笑笑的。
~lose pebble
~endif
第六封信，掛在小禾的手指上晾乾。
字都不見了，只剩下藍藍的一片。
@he sad: 怎麼辦？我把信弄壞了。
@gu worry: 我當郵差這麼久，也沒有遇過。
@gu calm: 其實，我當郵差只有三個月。
海的中間，傳來長長的聲音。
嗚——嗚——
~hide gu
~show keeper worry right
~set met.keeper
@keeper worry: 是她，是鯨魚。她來了，可是燈塔不亮。
@keeper sad: 沒有風，燈就轉不動。沒有燈，她不知道岸在哪裡。
@keeper worry: 我在這裡點燈四十年，她每天晚上都來。從來沒有一天沒看到燈。
嗚——
那個聲音，越來越遠了。
@he shock: 快！我們去把燈轉起來！
~goto s_lamp

== s_lamp
~bg lamproom
~music tense
~show he calm left
~show keeper worry right
燈塔的樓梯，一百二十階。阿咕數到四十，就改成用抱的。
燈在最上面，好大一顆，黑黑的，冷冷的。
@keeper sad: 裡面生鏽了，我也老了，推不動。
要怎麼讓燈塔亮起來呢？
* (oil) 滴一滴小油壺的油 -> s_oil | if item.oil
* (button) 用巨人的金鈕扣，反射月光 -> s_button | if item.button
* (crank) 大家一起，用手轉 -> s_crank

== s_oil
小禾拿出紅紅的小油壺。
~sfx drip
一滴。兩滴。
~sfx creak
吱……呀……咕嚕。
@he happy: 跟風車爺爺一樣的聲音！
@keeper shock: 動了！輕輕一推，就動了！
燈亮起來，慢慢的轉，像一隻打開的大眼睛。
~goto s_lit

== s_button
小禾把金色的鈕扣抱出來。它跟盤子一樣大，亮晶晶的。
@he think: 月亮在那裡……鈕扣在這裡……
~sfx magic
唰！月光照在鈕扣上，彈了出去，變成一條長長的光！
@keeper shock: 這是哪一家的鈕扣？
@he happy: 一個很大很大的朋友！
月亮在天上，也特別用力，亮了一下。
~goto s_lit

== s_crank
@he calm: 我推這邊，爺爺推那邊，阿咕……
@gu calm: 我加油。我很會加油。
~sfx creak
一圈。好重。
兩圈。手好酸。
三圈的時候，阿咕也跳下來，用屁股一起推。
@gu angry: 咕——嘿！咕——嘿！
~sfx creak
燈亮了！一閃，一閃，跟著他們的腳步。
@keeper smile: 我一個人推了四十年。原來一起推，這麼好玩。
~goto s_lit

== s_lit
~bg shorelit
~music magic
~show he happy left
~sfx water
嘩！海面上，長出一座小山。
小山會呼吸，還有一隻溫柔的眼睛。
~show whale smile right
~set met.whale
@whale happy: 燈亮了。我還以為，今天沒有人在家。
@he shock: 你好大！
@whale smile: 你好小。小的東西，我都要很小心看。
@whale calm: 你背著郵包。有我的信嗎？
@whale calm: 我游過七個海。信都在岸上，沒有人送到海裡來。
@whale smile: 所以，我一直在等我的第一封信。
小禾的手，藏在背後。
手裡那一封，藍藍的，什麼字都沒有。
要怎麼辦呢？
* (tellwhale) 說實話，信濕掉了 -> s_truth
* (makeup) 自己編一封，唸給她聽 -> s_make

== s_truth
~show he sad left
@he sad: 對不起。你的信，被雨淋濕了。
@he sad: 字都不見了。是我沒有保護好。
小禾的眼淚，掉進海裡。海又多了一點點鹹。
鯨魚沒有生氣。她慢慢靠過來。
@whale calm: 把信放到水裡，好嗎？
小禾把信放下去。藍色的墨水，一絲一絲，游走了。
@whale smile: 啊。我嚐得到。
@whale smile: 有一點鹹，有一點煤油的味道，還有……烤魚。
@whale think: 寫這封信的人，寫了很久，擦掉很多次。
@he shock: 你怎麼知道？
@whale smile: 每一次擦掉，都會留下一點點想念。
@whale think: 可是，會是誰呢？
~goto s_keeper

== s_make
~show he worry left
小禾把空空的信打開，假裝在看字。
@he worry: 親……親愛的鯨魚。你好漂亮。
@he worry: 你的……尾巴，很像……尾巴。
阿咕用翅膀蓋住臉。
@he think: 我很喜歡你。你要多吃飯。再見。
@whale happy: 哇。這是我聽過最好聽的信。
@whale smile: 是誰寫給我的呢？
小禾張開嘴巴。沒有想到這一題。
肚子裡，好像有一顆小石頭。
?{fib} 它跟上次那一顆，剛好可以做朋友。
* (confess) 其實，是我編的 -> s_confess
* (quietly) 上面沒有寫名字 -> s_lie | set fib2

== s_confess
@he sad: 沒有人寫的。是我編的。
@he sad: 真的那封，被雨淋濕了，字都不見了。
小石頭不見了。肚子輕輕的。
@whale smile: 我就想，怎麼會有人說，尾巴像尾巴。
@whale smile: 可是「多吃飯」那一句，我喜歡。那是你真的想說的。
@whale calm: 把信放到水裡，好嗎？也許我嚐得到。
藍色的墨水，一絲一絲，游走了。
@whale think: 有鹹鹹的味道，有煤油……還有烤魚。這會是誰呢？
~goto s_keeper

== s_keeper
燈塔的門口，有人咳了一聲。
~show keeper worry right
@keeper worry: 咳。那個……烤魚……
燈塔爺爺把帽子拿下來，又戴上去，又拿下來。
@keeper worry: 是我寫的。
@gu shock: 咕？！你們不是每天見面嗎？
@keeper sad: 每天見面，才不敢說呀。
@keeper sad: 我寫了四十年。每年寫一封，每年都沒有寄。今年，風把它拿走了。
@he calm: 上面寫什麼？你可以自己唸給她聽呀。
燈塔爺爺的耳朵，比燈塔的紅色還要紅。
@gu calm: 我也有很多不敢的事。你閉上眼睛說，會比較簡單。
燈塔爺爺閉上了眼睛。
~card letter | 給每天晚上都來的你
大家都說，是我在照顧你。
其實，我一個人住在這裡，
是你每天晚上，來陪我的。
謝謝你。

　　　　　　　燈塔裡的人
~~
海安靜了好久。
@whale smile: 我也有一個秘密。
@whale smile: 我早就認得岸在哪裡了。我三十九年前，就認得了。
@keeper shock: 那你為什麼還每天來？
@whale happy: 來看你呀。
燈塔的光，轉過來，轉過去，一直照在他們兩個身上。
~set pal_whale; pals += 1
~goto s_seven

== s_lie
@he worry: 上面……沒有寫名字。
@whale smile: 這樣啊。那，我就想成是大家寫的。
她把那幾句話，小聲的，又說了好幾遍。
你要多吃飯。你要多吃飯。
燈塔的窗戶後面，有一個人站在那裡。
他把帽子拿下來，好像要說什麼。
可是他又戴上帽子，把窗戶關起來了。
@gu sad: 小禾，你有沒有看到……
@he sad: 有。
肚子裡的小石頭，變大了一點點。
~goto s_seven

== s_seven
~bg shorelit
~music hush
~hide all
~show he calm left
~show gu calm right
那天晚上，他們睡在沙灘上。
海一下一下的，拍著岸，好像在哄誰睡覺。
郵包裡面，只剩下最後一封信。
它一直亮，一直亮，亮得小禾睡不著。
@gu calm: 風每次都把它放在最下面。每次都假裝沒有看到。
小禾把它拿出來。好輕喔，比一根羽毛還要輕。
* (glowletter) 打開看看 -> s_open | set peek += 1
* (keep) 抱著它睡覺 -> s_hug

== s_open
~sfx page
小禾打開信封。
往裡面看。再往裡面看。把它倒過來，搖一搖。
@he shock: 是空的！
裡面什麼都沒有。連一個字，一個點，都沒有。
@gu shock: 空的？風每天抱著一個空的信封？
他們想了好久。海浪來了又走，走了又來。
沒有人知道為什麼。
~goto s_go

== s_hug
小禾把它放在胸口，用手蓋著。
它慢慢的，不閃了，變成淡淡的光。
@he calm: 它好像很冷。
@gu calm: 信怎麼會冷？
@he calm: 不知道。就是覺得，它等了很久。
阿咕靠過來，把一邊的翅膀，也蓋在上面。
~goto s_go

== s_go
~bg seaback
~music wander
~show he smile left
~show gu worry right
天快亮的時候，鯨魚來了。
@whaleb: 風的家，在海的後面。上來吧，坐好喔。
鯨魚的背，滑滑的，涼涼的，像一條會游泳的路。
~sfx water
嘩——出發了！
@gu shock: 太快了！太快了！我的帽子！
鯨魚越游越累，越游越慢。
@whaleb: 以前有風，會在後面幫我推一把……
@he think: 要是有一片帆就好了。
大家都看著阿咕。阿咕的翅膀，剛好很大。
* (sail) 阿咕，張開翅膀當帆 -> s_sail | set brave += 1
* (hide) 小禾用手幫忙划水 -> s_paddle

== s_sail
@gu worry: 我會被吹走。
@he smile: 我抓著你的腳。兩隻都抓著。
阿咕吸了一口氣，把翅膀打開，打開，全部打開。
@gu shock: 咕——！
好大！小禾從來不知道，阿咕的翅膀這麼大。
~sfx wind
海上的一點點風，全部跑進牠的翅膀裡。
@whaleb: 哇！我游得跟小時候一樣快！
@gu happy: 我是一艘船！我是一艘船！
~goto s_arrive

== s_paddle
小禾趴下來，用兩隻手划水。
@he happy: 一、二！一、二！
阿咕躲在帽子下面，只露出兩隻腳。
@gu worry: 到了再叫我。
鯨魚知道小禾的手很小，划不動什麼。
可是她覺得，好像真的輕了一點。
~goto s_arrive

== s_arrive
太陽從海裡跳出來，滴滴答答的。
前面，有一條白白的、安靜的海岸。
沒有海鳥。沒有海浪。
@whaleb: 我只能送到這裡。再過去，就沒有聲音了。
@he worry: 沒有聲音？
@whaleb: 你看到風的時候，幫我跟它說……
鯨魚想了一想。
@whaleb: 就說，它不在，海都不好玩了。
~next
` };
