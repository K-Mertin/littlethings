// 第三章　忘了歌的河
window.STORY.texts.c3 = { start: 'r_start', text: `
== r_start
~music hush
~bg riverstill
~show he calm left
~show gu calm right
山的後面，有一條寬寬的大河。
它沒有在流。
魚不知道要往哪邊游，全部都在轉圈圈。
@gu shock: 有一條魚倒著游！
@he think: 牠好像不知道自己倒著。
@gu calm: 那不要告訴牠。牠會不好意思。
@he calm: 你好？有人在嗎？有信喔！
~sfx drip
咚。水面中間，慢慢站起來一個人。
~hide all
~show river sad center
~set met.river
她的頭髮是水，裙子也是水，裡面還有一條小魚。
@river think: 我認識你嗎？
@he smile: 還不認識。我是小禾，來送信的。
@river smile: 我是河。
@river sad: 我好像……忘記了一件事。一件好重要的事。
@river worry: 我每天都會唱一首歌。唱著唱著，就往前流了。
@river sad: 風都幫我起頭，第一個音，是風唱的。
@river sad: 現在我想唱，可是一張開嘴巴，歌就流走了。
她張開嘴巴。真的，什麼聲音都沒有。
~goto r_kind

== r_kind
~show river worry center
要跟河說什麼呢？
* (remember) 沒關係，我幫你一起記 -> r_kind1 | set r_soft
* (hurry) 再想一下嘛，快一點 -> r_kind2

== r_kind1
@he smile: 奶奶也常常忘記眼鏡放在哪裡。我都幫她記。
@river smile: 放在哪裡？
@he happy: 在她的頭上！
河笑了。水面上，跑出一圈一圈的小圓圈。
@river smile: 那，我的歌，會不會也在我的頭上？
她真的摸了摸頭。摸到一片葉子。
~goto r_wet

== r_kind2
@he worry: 你再想一下嘛。第一個字是什麼？
@river worry: 是……是……
@he worry: 快一點，後面還有好多信。
河的眉毛皺起來，水面也皺起來。
@river sad: 對不起。我越想，它就跑得越快。
阿咕小聲說話。
@gu calm: 我的帽子不見的時候，你越催我，我越找不到。
小禾把嘴巴閉起來，坐在河邊，等了一下。
~goto r_wet

== r_wet
~show he calm left
小禾要把信拿給河。
~sfx water
啊！信從手裡滑出去，掉進水裡了！
@gu shock: 撈起來！快撈起來！
撈起來了。可是信封濕濕的，自己打開了。
裡面的字，就在眼睛前面。
* (open) 看一下，看有沒有糊掉 -> r_peek | set peek += 1
* (shut) 閉上眼睛，把它摺好 -> r_shut

== r_peek
~card letter | 給一直往前走的你
你每天都摸摸我的頭。
我以前尖尖的，現在圓圓的。

　　　　　　　河邊的小石頭
~~
@he smile: 沒有糊掉。一個字都沒有。
@gu grumpy: 看有沒有糊掉，看一個字就夠了吧。
小禾的耳朵，紅紅的。
~goto r_again

== r_shut
小禾把眼睛閉得緊緊的，用手摸著摺。
@gu calm: 左邊一點。再左邊。那是你的膝蓋。
摺好了。摺得像一顆餃子。
@gu happy: 很好。這是我看過最漂亮的餃子。
~goto r_again

== r_again
~show river calm center
河低下頭，看著小禾，笑得好客氣。
@river smile: 你好。我認識你嗎？
@he shock: 咦？我們剛剛才說過話呀！
@river worry: 真的嗎？對不起。我又忘記了。
阿咕吸了一口氣，準備要生氣。小禾拉拉牠的翅膀。
@he smile: 你好。我是小禾，來送信的。
@river smile: 小禾。好好聽。我是河。
@he smile: 我知道。
@gu calm: 我是阿咕。我不會再說第三次喔。
@river think: 對了，小禾。你看河中間，有三顆石頭。
~goto r_find

== r_find
~show river think center
@river think: 我只記得，歌跟它們有關係。
要怎麼找回那首歌呢？
* (listen) 去聽石頭的聲音 -> r_stones
* (newsong) 我們做一首新的 -> r_new

== r_stones
~bg stones
~music wander
~hide all
河中間，坐著三顆石頭。大的，中的，小的。
小禾拍拍大石頭。
~sfx thud
咚。
拍拍中石頭。
~sfx drip
叮。
拍拍小石頭。
~sfx pop
啵！
@he happy: 它們會唱歌！
阿咕也拍拍自己的肚子。
~sfx coo
噗。
@gu calm: 我也是一顆石頭。
@gu think: 可是哪一個先呢？
小禾想起來，每次風來的時候，都是怎麼開始的？
* (n_big) 咚，叮，啵 -> r_song1 | set song = 1
* (n_mid) 叮，咚，啵 -> r_song2 | set song = 2
* (n_small) 啵，啵，咚 -> r_song3 | set song = 3

== r_song1
~sfx thud
咚，叮，啵。
咚，叮，啵。
聽起來，像一個人慢慢散步，踩到一個小水窪。
~show river shock center
@river shock: 啊！這個！我的腳記得這個！
~goto r_dance

== r_song2
~sfx drip
叮，咚，啵。
叮，咚，啵。
聽起來，像有人來按門鈴，走進來，坐在沙發上。
~show river shock center
@river shock: 有人來了！我每次唱這個，就覺得有人要來了！
~goto r_dance

== r_song3
~sfx pop
啵，啵，咚！
啵，啵，咚！
聽起來，像兩隻小青蛙，和一隻大青蛙。
~show river shock center
@river happy: 哈哈，我不記得有這麼好笑！
@river happy: 可是我喜歡！我要這個！
~goto r_dance

== r_new
~bg riverstill
~music wander
~show river worry center
~show he smile left
@river worry: 新的？可以嗎？那舊的歌會不會生氣？
@he think: 不會吧。我有新鞋子，舊鞋子也沒有生氣。
@river smile: 那第一個聲音，要用什麼呢？
* (millsound) 風車的聲音，吱呀 -> r_new1 | set song = 4
* (snore) 山的打呼，呼嚕 -> r_new2 | set song = 5
* (whistle) 風的歌，用葉子哨吹 -> r_new3 | if item.whistle | set song = 6

== r_new1
~sfx creak
@he happy: 吱呀！吱呀！
@gu happy: 咕！
@river happy: 嘩啦！
吱呀，咕，嘩啦！吱呀，咕，嘩啦！
~goto r_dance

== r_new2
@he smile: 呼嚕……呼嚕……
@gu calm: 這樣我們會睡著。
@he happy: 那你在後面，加一聲咕！
呼嚕，呼嚕，咕！呼嚕，呼嚕，咕！
@river happy: 嘩啦！我還沒睡著！
~goto r_dance

== r_new3
~sfx wind
小禾拿起葉子哨，吹了第一個音。
只有一個音。可是河的眼睛，一下子睜得好大。
@river shock: 就是這樣！風都是這樣起頭的！
@river happy: 後面的，我自己會走！
~goto r_dance

== r_dance
~bg riverstill
~show river smile center
~show gu worry right
河開始哼了，小小聲的。
水動了一點點。魚都停下來，抬起頭。
@river worry: 還少一個聲音。少一個胖胖的、暖暖的聲音。
大家都看著阿咕。
@gu shock: 看我做什麼！
@gu worry: 我不在別人面前唱歌的。我唱歌……不好聽。
* (singgu) 我想聽，我喜歡你的聲音 -> r_gusing | set brave += 1
* (hands) 那我們大家一起唱 -> r_allsing

== r_gusing
阿咕看看小禾，又看看河。
牠把帽子拉下來，蓋住眼睛，這樣就看不到大家了。
~sfx coo
@gu calm: 咕……
@gu calm: 咕……咕……咕……
好低，好圓，像一個剛出爐的麵包。
沒有人說話。連魚都忘了吐泡泡。
@river smile: 就是這個。原來，少的是你。
阿咕的帽子，慢慢的，拉上來了一點點。
~goto r_flow

== r_allsing
@he smile: 我也會走音。我們一起走音，就聽不出來了。
@gu think: 有道理。
~sfx coo
小禾大聲唱，阿咕小聲唱，魚在旁邊吐泡泡。
真的很難聽，可是真的很好玩。
@river happy: 再一次！再一次！
~goto r_flow

== r_flow
~bg riversing
~music magic
~sfx water
~show river happy center
~show he happy left
嘩啦！
河動了！往前，往前，一直往前！
轉圈圈的魚，排成一排，像放學一樣衝出去。
倒著游的那條魚，也翻過來了。
@river happy: 我在流！我在流！我想起來了，我要去海那裡！
@he happy: 你的信！我唸給你聽！
~sfx page
~card letter | 給一直往前走的你
你每天都摸摸我的頭。
我以前尖尖的，現在圓圓的。

　　　　　　　河邊的小石頭
~~
@river shock: 我摸過那麼多石頭，都沒有停下來問它們的名字。
@river smile: 原來它們都記得我。
她看著小禾，張開嘴巴，想了好久。
小禾等著。等她問，我認識你嗎？
@river happy: 你是小禾。
@river happy: 你是小禾！來送信的！
@gu shock: 她記得了！那我呢？那我呢？
@river think: 你是……麵包？
@gu grumpy: 差一點。
~if r_soft
~goto r_pal
~endif
~goto r_nopal

== r_pal
@river worry: 小禾。明天，我可能又會忘記喔。
@he smile: 沒關係。我記得呀。
@he smile: 石頭也記得。阿咕也記得。
@river smile: 那我就放心忘記了。
~set pal_river; pals += 1
她從頭髮裡，拿出一個小瓶子。瓶子裡的水，會自己唱歌。
~get bottle
@river smile: 裡面是今天的歌。你帶著，就不會不見了。
@river happy: 上來吧，我載你們一段！
~goto r_boat

== r_boat
~hide all
~show he happy left
~show gu shock right
河把一片好大的葉子，推到岸邊。
小禾坐前面，阿咕坐後面。
@gu shock: 開慢一點！慢一點！
嘩啦！轉彎。嘩啦！又一個轉彎。
阿咕的帽子裡，裝了半頂水，和一條很驚訝的魚。
~goto r_pebble

== r_nopal
@river smile: 謝謝你們。我要快一點走，不然又忘記了。
她走得好快，沒有回頭。
小禾揮揮手，手停在半空中。
@he sad: 我剛剛，是不是催她催得太快了？
@gu calm: 有一點點。
@gu calm: 可是她在唱歌。你聽。
~goto r_pebble

== r_pebble
~show he calm left
~show gu calm right
河邊有好多好多圓圓的石頭，曬著太陽。
@he think: 那封信，是哪一顆寫的呢？
@gu calm: 不是我認識的那幾顆。
小禾一顆一顆問。是你嗎？是你嗎？
問到第四十一顆，它滾了一下。
@he happy: 是你！
它小小的，圓圓的，剛好可以放進手心。
它好像在看河走掉的方向，一直看，一直看。
* (pocket) 帶它一起去看海 -> r_pocket
* (n_small) 讓它留在河邊曬太陽 -> r_leavestone

== r_pocket
~get pebble
小禾把它放進口袋裡。
走一步，它就在裡面叩一下。叩，叩，叩。
@gu grumpy: 又多了一個不付車票的。
@he smile: 你有付嗎？
@gu calm: ……今天天氣真好。
~goto r_end

== r_leavestone
小禾幫它挑了一個最好的位子。
看得到河，曬得到太陽，旁邊還有一朵小花。
@he smile: 河明天還會來摸摸你的。
它沒有說話。可是它曬得好暖，好暖。
~goto r_end

== r_end
~show he calm left
~show gu calm right
~hide river
他們沿著河走，走了一整個下午。
?{song == 1} 咚，叮，啵。河一直在旁邊，慢慢的唱。
?{song == 2} 叮，咚，啵。河一直在旁邊，好像在等誰來。
?{song == 3} 啵，啵，咚！河一直在旁邊，自己笑自己的。
?{song == 4} 吱呀，咕，嘩啦！河把阿咕也唱進去了。
?{song == 5} 呼嚕，呼嚕，咕！河一直在旁邊，唱得好想睡覺。
?{song == 6} 河一直在旁邊，唱著風的歌。
太陽下山了。
一般來說，太陽下山以後，月亮就會出來。
@he worry: 阿咕，月亮呢？
@gu worry: 也許……塞車？
天黑了。好黑，好黑，黑得看不到自己的鞋子。
~next
` };
