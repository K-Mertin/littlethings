// 第五章　迷路的雲
window.STORY.texts.c5 = { start: 'c_start', text: `
== c_start
~music dawn
~bg rainfield
~show he calm left
~show gu happy right
第三天早上，太陽好大。
阿咕走在前面，今天心情特別好。
@gu happy: 我跟你說，今天一定不會下雨。
~sfx drip
滴。
@gu calm: 那是鳥。
@he think: 你就是鳥呀。
~sfx water
嘩啦啦啦！
到處都是太陽。只有他們走進來的這一塊田，在下雨。
旁邊的向日葵，全部轉過頭來看。
@gu grumpy: 我的帽子濕了。我的腳濕了。我的心情也濕了。
@he shock: 你看！雨是從那裡來的！
田的上面，有一朵小小的雲，低低的，灰灰的。
~hide gu
~show nube sad right
~set met.nube
@nube sad: 嗚……嗚嗚……
它哭一聲，雨就大一點。
@he calm: 你好，你怎麼了？
@nube sad: 我找不到媽媽。
@nube sad: 我們本來手牽手，跟著風走。後來風停了。
@nube sad: 我在看一隻蝴蝶。一回頭，大家都不見了。
@nube worry: 我自己不會走。沒有風，雲就不會走。
嘩啦啦。田裡的水，快要淹到小禾的膝蓋了。
要先怎麼做呢？
* (joke) 講笑話，讓它不要哭 -> c_joke
* (crywith) 坐下來，陪它哭一下 -> c_cry

== c_joke
~show gu calm center
@gu calm: 我來。我很好笑的。
@gu calm: 為什麼鴿子過馬路，要看左邊和右邊？
@nube sad: 為……為什麼？
@gu calm: 因為後面看不到。
沒有人笑。連青蛙都沒有叫。
@gu worry: ……這是我最好笑的一個。
噗。小雲笑了一下。
@nube smile: 不好笑。可是你的臉好好笑。
雨變小了，只剩下一滴，兩滴。
~goto c_mail

== c_cry
小禾在水裡坐下來。
小禾想到奶奶的晚餐，想到自己的枕頭。
@he sad: 其實，我也有一點想家。
一滴眼淚，掉下來了。
@nube shock: 咦？你也會下雨？
@he smile: 會呀。每個人都會。
@nube sad: 那，下完了會怎麼樣？
@he smile: 就會……有一點餓。
他們一起哭了一下下。雨慢慢變小，變成毛毛雨。
阿咕也有哭。可是牠說，那是帽子在滴水。
~goto c_mail

== c_mail
~hide gu
~show nube worry right
@he calm: 對了，第五封信，就是畫雲！是給你的嗎？
@nube shock: 我？
~sfx thud
~fx flash
轟隆！遠遠的地方打了一個雷。
好亮好亮的光，照過信封。
信裡面的字，一個一個，透出來了。
只要眼睛轉過去，就看得到。
* (peeklight) 看一眼 -> c_peek | set peek += 1
* (shut) 把信抱在懷裡 -> c_nopeek

== c_peek
只有一眼。可是一眼，就看到了好多字。
@he worry: 我不是故意的。是光太亮了。
@nube calm: 你看到什麼？
@he worry: ……看到一隻蝸牛。
信都還沒有打開，小雲就知道是蝸牛寫的了。
驚喜，少了一半。
~goto c_read

== c_nopeek
小禾把信緊緊抱在胸口，連光都照不進去。
@nube smile: 你在抱我的信。
@he smile: 對呀。它也怕打雷。
~goto c_read

== c_read
~sfx page
~card letter | 給天上的小朋友
那天好熱，我走不動了。
你剛好在我上面，停了五分鐘。
那是整個夏天，最涼的五分鐘。

　　　　　　　一隻蝸牛
~~
@nube shock: 五分鐘？我只是停下來看牠！牠走得好慢！
@nube smile: 我都不知道，我可以幫到別人。
它的顏色，從灰灰的，變成白白的。
@gu shock: 小禾，你看地上。
田邊的小路上，有一隻蝸牛，爬得滿頭大汗。
牠看到小雲，就舉起一隻觸角，揮一揮。
@he shock: 牠自己來了！那牠為什麼還要寄信？
@gu calm: 牠怕自己走得太慢，所以先寄。
@gu calm: 結果，差不多一起到。
~goto c_choose

== c_choose
~show gu grumpy center
@gu grumpy: 信送到了。我好冷，我們可以走了嗎？
@gu worry: 我是說……它好像還沒有回家喔。
阿咕說完，自己也不太好意思。
* (helpcloud) 我們送它回家 -> c_home | set pal_nube; pals += 1
* (wetgo) 告訴它方向，我們先走 -> c_direct

== c_direct
@he calm: 你看，太陽那邊，有好多雲。你媽媽應該在那裡。
@nube calm: 喔。好。
@nube worry: ……可是我不會走。
@he worry: 那，等一下風就來了。應該吧。
小禾走了幾步。後面沒有哭聲。
沒有哭聲，反而讓人一直想回頭。
~bg cloudhill
~music hush
~show he sad left
~show gu sad right
走到山坡上，他們看見小雲。
一群燕子圍著它，一起推，一起推，慢慢往天上去。
@gu calm: 還好，有燕子。
@he sad: 嗯。還好，有別人。
~goto c_end

== c_home
@nube shock: 真的嗎？可是我不會走。
@he think: 你不會走，我們會走呀。
要怎麼帶一朵雲回家呢？
* (leash) 用繩子牽著，走上山坡 -> c_walk
* (flyup) 阿咕飛上去帶路 -> c_fly | if brave >= 3 | set brave += 1; flew | hint 阿咕的腳還在發抖，牠還不敢
* (kite) 把小帆布做成風箏，拉著它 -> c_kite | if item.vane

== c_walk
~bg cloudhill
~music wander
~show he smile left
~show nube smile center
小禾找到一條長長的草繩，一頭綁在小雲的腳上。
雲有腳嗎？小雲說有，藏在裡面。
@gu calm: 我帶過狗散步。沒有帶過天氣。
走呀走。小雲飄呀飄。
每經過一朵花，它就停下來，幫花澆一點水。
@nube happy: 這個是紅的！這個是黃的！這個在睡覺！
@gu worry: 照這樣走，要走到明年。
可是阿咕自己，也停下來聞了三朵。
~goto c_sheep

== c_fly
~bg cloudhill
~music wander
~show nube calm center
~show gu worry right
阿咕看著天空。天空好高，好空。
@gu worry: 小禾。我跟你說一個秘密。
@gu sad: 我以前飛過。有一次，風太大，我掉下來了。
@gu sad: 後來我就說，我喜歡走路。
@nube sad: 我也掉過下來。我掉下來的時候，變成雨。
@nube smile: 然後就又上去了。
阿咕看了小雲很久。牠把帽子，交給小禾。
@gu calm: 幫我拿著。
~sfx flap
啪。啪啪。啪啪啪！
飛起來了！歪歪的，低低的，可是真的飛起來了！
@he happy: 阿咕！阿咕在天上！
@gu shock: 不要跟我說話！我在專心！
~sfx magic
牠咬著一根線，拉著小雲，一點一點往上。
在最高的地方，牠看見了一大群，好白好白的雲。
@gu happy: 在那邊！山頂那邊！小禾，快跟上！
小禾在地上跑，抬著頭，一直跑，一直跑。
~goto c_sheep

== c_kite
~bg cloudhill
~music wander
~show he happy left
~show nube shock center
小禾把小帆布綁上樹枝，做成一個風箏。
@he smile: 風車爺爺說，風最喜歡推這種布。
小禾拉著線，在山坡上跑。跑，跑，跑！
~sfx wind
跑得夠快，就有一點點風！
風箏上去了，小雲抱著風箏的尾巴，也上去了！
@nube happy: 哇！好像在盪鞦韆！
@gu shock: 跑快一點！它要掉下來了！
小禾跑了八圈，跌倒兩次，滿身都是草。
~goto c_sheep

== c_sheep
~show nube shock center
@nube shock: 等一下！有一朵雲掉在地上了！
草地上，真的有一團白白的東西。
@nube happy: 媽媽！
那一團東西轉過來，嘴巴裡還咬著草。
咩。
@he shock: 是一隻羊！
@nube sad: 不是媽媽……
小羊吸吸鼻子。牠說，牠又迷路了。
@he think: 又？你是不是……寫信給山的那隻小羊？
~if pal_mount
@he smile: 山睡得好好的。你抬頭看看。
小羊抬起頭。遠遠的，大大的山，正在打呼。
~else
@he smile: 山把你的信聽完了。你抬頭看看。
小羊抬起頭。遠遠的，大大的山，站在那裡。
~endif
咩！家在那一邊！小羊開心得跳起來，跑錯了方向。
@gu calm: 沒關係。牠等一下會再抬頭的。
@nube smile: 抬頭就看得到家，好好喔。
@he happy: 那你也抬頭看看呀！
~goto c_top

== c_top
~bg cloudsky
~music magic
~sfx magic
~show nube shock center
山頂上，好多好多的雲。胖的，瘦的，長的。
有一朵最大的，一直在轉圈圈，一直在找。
~goto c_which

== c_which
@nube shock: 糟糕。每一朵，都好像媽媽。
@he think: 你媽媽長什麼樣子？
@nube worry: 我不知道。我每天都在她的懷裡。
@nube worry: 從裡面看，就是白白的，暖暖的。
@nube sad: 我沒有從外面看過她。
那要怎麼找呢？
* (song) 大家一起喊媽媽 -> c_call
* (crywith) 下一點點小雨，讓她聽見 -> c_rain

== c_call
@he happy: 一、二、三！
媽——媽——！
所有的大雲，全部都回頭了。
@gu shock: 太多了！每一個都是別人的媽媽！
可是，只有一朵，回頭以後，就開始跑。
~goto c_found

== c_rain
小雲閉上眼睛，擠呀擠，擠出一滴雨。
滴答。
又一滴。滴答，滴答。
@he calm: 這麼小聲，她聽得到嗎？
大雲們還在聊天。可是有一朵，突然不說話了。
別人聽起來，那只是雨。
她聽起來，那是她的小孩。
~goto c_found

== c_found
@nube shock: 媽媽！
轟隆隆！大雲衝過來，把小雲整個抱住。
抱得好緊，擠出來三滴雨。
@nube happy: 媽媽，這是小禾，這是阿咕！他們帶我回家！
@nube happy: 小禾也會下雨喔！我教他的！
大家都笑了。山坡上，出現一道小小的彩虹。
?{flew} 小禾把帽子還給阿咕。阿咕戴得好正，好正。
大雲媽媽，輕輕的，在小禾頭上遮了一下太陽。
剛剛好，五分鐘。
@nube smile: 以後你往上看，如果有一朵雲在跳，那就是我。
~goto c_end

== c_end
~bg cloudhill
~music hush
~hide nube
~show he calm left
~show gu calm right
他們坐在山坡上，把鞋子裡的水倒出來。
?{flew} 阿咕的翅膀還在抖。可是牠一直笑，一直笑。
?{flew} @gu happy: 你有沒有看到？你有沒有看到？你再說一次你看到什麼。
?{!flew} 阿咕看著天空，看了好久。
?{!flew} @gu calm: 上面……看起來，很涼喔。
第六封信，畫著魚的尾巴。
@he shock: 啊！郵包也濕了！
小禾趕快打開來看。
第七封，乾乾的，亮亮的，一點事都沒有。
可是第六封，濕得像一塊海帶。
~sfx sad
@he worry: 糟糕……
~next
` };
