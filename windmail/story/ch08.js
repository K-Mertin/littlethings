// 第八章　最後一封信
window.STORY.texts.c8 = { start: 'z_start', text: `
== z_start
~music warm
~bg writing
~show he smile left
~show gu calm right
風的家外面，有一張矮矮的木桌。
小禾把信紙鋪好，拿起一枝短短的筆。
@he worry: 可是，我只會寫兩種字。
@gu calm: 哪兩種？
@he calm: 我的名字，還有「大」。
阿咕想了一想。
@gu calm: 我會寫一個。我會寫「咕」。
風在旁邊偷看，又假裝沒有在看。
@wind worry: 沒關係的。真的。沒有寫也沒關係的。
@he smile: 你去那邊等。收信的人，不可以先看。
要怎麼把信寫出來呢？
* (draw) 用畫的 -> z_draw | set how = 1
* (saygu) 小禾說，阿咕寫 -> z_say | set how = 2
* (print) 蓋手印和腳印 -> z_print | set how = 3

== z_draw
小禾畫了一條彎彎的線，再畫一條，再畫一條。
@gu think: 這是麵條？
@he grumpy: 是風。
@gu calm: 我知道。我是說，很好吃的那種風。
小禾在旁邊畫一個小小的人，和一顆圓圓的球。
@gu grumpy: 那顆球為什麼有帽子？
~goto z_first

== z_say
@he smile: 你寫，親愛的風。
阿咕用腳夾著筆，寫得好認真。
@he think: 上面寫什麼？
@gu calm: 咕咕咕，咕咕。
@he shock: 全部都是咕！
@gu calm: 可是我唸給你聽，每一個咕都不一樣。
真的，都不一樣。有的咕，是笑著的。
~goto z_first

== z_print
小禾把手沾上藍莓汁。啪！一個小手印。
阿咕把腳沾上藍莓汁。啪！啪！兩朵小花。
@gu shock: 我的腳印是花！我走了那麼久，都沒有回頭看！
@he smile: 你後面，一定開了好長好長的一排。
~goto z_first

== z_first
屋子後面，有一個頭偷偷伸出來。
@wind worry: 寫好了嗎？
@gu grumpy: 還沒有！不可以看！
頭縮回去了。過了三秒，又伸出來。
@wind worry: 現在呢？
@he happy: 還沒有！
~hide wind
~show he think left
第一句，要說什麼呢？
第一句最難了。小禾咬著筆，想了好久。
* (thanks) 謝謝你 -> z_f1 | set first = 1
* (howru) 你好嗎 -> z_f2 | set first = 2
* (sorry) 對不起 -> z_f3 | if peek >= 3 || lied | set first = 3

== z_f1
@he smile: 謝謝你。謝謝你吹我的風箏，還吹乾我的褲子。
@gu calm: 要寫哪一條褲子嗎？
@he worry: ……不用。
小禾想呀想，越想越多。原來每一天，都有風。
~goto z_who

== z_f2
@he smile: 你好嗎？你累不累？你有沒有吃飯？
@gu think: 風要吃飯嗎？
@he think: 不知道。沒有人問過它。
阿咕停下來。
@gu calm: 真的呢。我跟它一起工作，也沒有問過。
~goto z_who

== z_who
小禾把筆放下來，聽了一下外面的聲音。
~if pals >= 3
~goto z_come
~endif
~goto z_alone

== z_f3
~show he sad left
小禾把筆握得好緊。
@he sad: 對不起。我看了別人的信。
?{lied} @he sad: 剛剛你問我，我還說沒有。那個洞，是我敲的。
?{fib || fib2} @he sad: 還有路上，我也騙過別人。
每寫一個字，肚子就輕了一點點。
@he worry: 阿咕，這封信裡面，都是對不起。它會喜歡嗎？
@gu calm: 我不知道。
@gu calm: 可是要是我，我會留著。
小禾把信摺好，用兩隻手，拿給風。
~goto z_sorry2

== z_sorry2
~hide gu
~show wind calm center
~music hush
風讀得好慢。讀完了，又從頭讀一遍。
@wind calm: 常常有人叫我幫忙說謝謝。
@wind calm: 說對不起的信，很少很少。大家都寫好了，又收起來。
@wind smile: 因為這種信，最重。你這麼小，就拿得動呀。
小禾的眼淚，滴滴答答的掉下來。
@wind worry: 那……我也可以說一件嗎？
風看看左邊，看看右邊，靠過來，好小聲。
@wind worry: 我也偷看過。一次。
@he shock: 真的？！
@wind worry: 是一隻毛毛蟲寫的。上面只有一句，明天見。
@wind sad: 我好想知道，牠們後來有沒有見到面。
小禾笑出來了。鼻子還紅紅的。
@he smile: 那我們一起去問牠。順便說對不起。
~sfx wind
~music magic
呼。屋簷下的風鈴，輕輕的，響了一聲。
~goto z_sorryend

== z_sorryend
~bg valley
~show wind smile center
~show he smile left
~show gu calm right
他們把寫著對不起的信，一家一家送過去。
?{seen.w_peek} 蒲公英說，沒關係，謝謝本來就會飛來飛去。
?{seen.m_peek} 小羊說，沒關係，你可不可以帶我回家？
?{seen.r_peek} 小石頭說，沒關係，我本來就想講給大家聽。
?{seen.c_peek} 蝸牛還沒有打開信。牠說，等我一下，明天就看完了。
?{seen.s_open && peek == 1} 燈塔爺爺說，沒關係，我也有藏起來的信。
最後，他們去找毛毛蟲。
毛毛蟲不見了。只有一隻蝴蝶，飛過來說，我們見到了。
風聽了，轉了三個圈，把大家的帽子都吹掉了。
@wind happy: 對不起！對不起！
這一次，它說得好大聲，好開心。
~end sorry

== z_alone
小禾寫完那一句，抬起頭。
山谷裡靜靜的。沒有別人來。
@he sad: 我本來想，請大家一起寫。
@he sad: 可是我走得太快了。好多人，我都沒有陪他們到最後。
@gu calm: 我也有催你。我說我好冷。
阿咕擠過來，坐得好近好近。
@gu calm: 那就我們兩個寫。短短的也可以。
~sfx page
~card letter | 給風
{first == 1|謝謝你。|你好嗎？}
我只會寫一個字，所以我把它寫得很大。
大。
你就是這麼大。
{how == 1|（旁邊畫著一個人，和一顆戴帽子的球）|}
{how == 2|（後面全部都是咕）|}
{how == 3|（下面有一個手印，和兩朵小花）|}

　　　　　　　小禾和阿咕
~~
~hide gu
~show wind shock center
風看著信，看了好久好久。比信還要久。
@he worry: 是不是太短了？
@wind smile: 不短。我已經讀了七遍，還沒有讀完。
它把信摺得小小的，放進最裡面的口袋。
@wind smile: 上面有名字。是我的。
~sfx wind
呼。好輕好輕的，一點點風。
~goto z_slow

== z_slow
~bg valley
~music wander
~show wind smile center
~show he calm left
~show gu calm right
@wind calm: 我現在只有一點點力氣。只能慢慢走。
@he smile: 沒關係。我們這次，也想走慢一點。
回家的路上，他們一家一家，停下來敲門。
?{!pal_mount} 他們坐在山的旁邊，一直等到它兩隻眼睛都閉上。
?{!pal_river} 他們聽河唱完整首歌，還請她再唱一次。
?{!pal_giant} 他們在巨人的山洞口，點了一盞燈，陪他聊到天亮。
?{!pal_nube} 他們找到小雲，跟它說，上次對不起，走得太快了。
?{!pal_whale} 他們去敲燈塔的門，說，爺爺，那封信是你寫的對不對？
@gu tired: 這樣走，要走到星期三。
@he happy: 那剛好，可以幫螞蟻搬家！
~end slow

== z_come
~music wander
~sfx knock
叩，叩，叩。有人敲了敲桌子。
~hide gu
~show he shock left
@he shock: 是誰？
一朵白白的蒲公英，飄了過來。它抱著一張小紙條。
?{pal_mill} 是風車爺爺寄來的。他用自己那一點點的風，吹了三天三夜。
@he smile: 他說，要是找到風，也幫他說一句話！
~if pal_mount
~sfx thud
~fx shake
咚！桌子跳了一下。一排螞蟻走過來，扛著一顆石頭。
石頭裡面，傳來低低的聲音。
@mount happy: 我不能走路。可是我很會等。
@mount smile: 跟風說，換我唱歌給它聽了。
~hide mount
~endif
~if pal_river
小禾打開小瓶子。
~sfx water
@river happy: 我記得！我有記得！我是來……我是來做什麼的？
@he happy: 來寫信的！
@river happy: 對！寫信！
~hide river
~endif
~if pal_giant
~sfx thud
~fx shake
咚！咚！咚！有人走得好大聲，好大聲。
@giant happy: 我來了！我一路都沒有用腳尖喔！
~hide giant
~endif
~if pal_nube
@nube happy: 我也要寫！我會寫一點，還有一點點點！
它在信紙上，下了六滴雨。
~hide nube
~endif
~if pal_whale
嗚——遠遠的海上，傳來長長的聲音。
那是鯨魚。她後面，還有一個走音的聲音，是燈塔爺爺。
~endif
@gu happy: 不要擠！排隊！郵差在這裡！
每一個人，都說一句。小禾把每一句，都放進信裡。
~goto z_letter

== z_letter
~bg writing
~hide all
~show he smile left
~show gu calm right
信寫好了。小禾從頭看一遍，又從頭看一遍。
@he worry: 會不會太亂了？字歪歪的，還有螞蟻走過去。
@gu calm: 這樣才看得出來，大家都來過。
最後，要寫信封了。
第一封信，畫著風車。第二封，畫著山。
第七封，一直都是空的。
小禾拿起筆，在上面畫了三條彎彎的線。
@gu calm: 跟郵包上面的，一模一樣。
@he calm: 嗯。這樣大家都知道，是給誰的。
~hide gu
~show wind worry center
@he smile: 風。有你的信。
風伸出手，又縮回去。再伸出來。
@wind worry: 真的……是我的？
~sfx page
~card letter | 給風
{first == 1|謝謝你。每一天，都謝謝你。|你好嗎？你累不累？有沒有吃飯？}
你教大家唱的歌，我還在哼。（風車）
{pal_mount|以前你哄我睡。今天換你睡，我看著。（山）|}
{pal_river|我什麼都會忘，可是第一個音，我記得是你。（河）|}
{pal_giant|你走過洞口的時候，我就不是一個人。（巨人）|}
{pal_nube|下次牽手，我會牽緊一點。（小雲）|}
{pal_whale|你推我的那一把，我一直都知道。（鯨魚）|}
咕。咕咕。（阿咕）
{how == 1|（旁邊畫著一個人，和一顆戴帽子的球）|}
{how == 2|（後面還有一整排的咕，每一個都不一樣）|}
{how == 3|（下面有一個手印，和兩朵小花）|}

風呢？　風在這裡。

　　　　　　　小禾
~~
~goto z_read

== z_read
~music hush
風沒有說話。
它把信貼在胸口。信紙輕輕的，動了一下。
@he worry: 你還好嗎？
@wind sad: 我送了那麼多信……
@wind sad: 我都不知道，原來打開的時候，是這種感覺。
它哭了。可是這一次，它沒有躲起來。
~sfx ding
叮。
屋簷下的第一個風鈴，響了。
~sfx ding
叮。叮叮。
~bg valley
~music magic
~sfx wind
~show wind happy center
~show he happy left
呼——！
一百個風鈴，一起響了起來！
@gu shock: 是風！這是真的風！
草彎下腰，又站起來。雲開始走路。
郵包裡面的字，全部飛出來了。哈囉！哈囉！咕！
風跑過海，跑過河，跑過山，一直跑到小坡鎮。
床單鼓得像一艘船。掉下來的風箏，自己站起來了。
圓圓阿姨的麵包香，飄過三條街，又多飄了一條。
風車轉了。一座，兩座，全部都轉了！
有人打開窗戶說，啊，風回來了。
又一個人說。又一個人說。
這一次，風全部都聽見了。
~goto z_gift

== z_gift
風鈴一直響，一直響，停不下來。
~if pals == 6 && peek == 0
~goto z_named
~endif
~goto z_cliff

== z_named
~hide all
~show wind smile center
~show he calm left
大家都在笑的時候，風輕輕拉了拉小禾的袖子。
它的手裡，有一個新的信封。
上面畫著一個小小的人，背著一個藍藍的郵包。
@he shock: 這個，畫的是……
@wind smile: 六封信，你都沒有先看。你都等他們自己打開。
@wind smile: 這一封，你可以打開。這一封是你的。
小禾的心，跳得好大聲。
* (named) 打開我的信 -> z_secret
* (later) 先收在口袋裡，等一下再看 -> z_cliff | set kept7

== z_secret
~music hush
~sfx page
小禾從來沒有收過信。
手抖抖的，打開得好慢，好慢。
~card letter | 給小禾
我送過很多信，自己寫，這是第一次。
寫得不好，不要笑我。

那天早上，全世界都安靜了。
有一扇窗戶打開，有一個人問：「風呢？」
我就決定，要再當一天的風。

以後你打開窗戶，要是頭髮動了一下，
那是我在問：「小禾呢？」

　　　　　　　風
~~
小禾看完了，又從第一個字，再看一遍。
@gu calm: 上面寫什麼？
小禾把信抱在胸口，搖搖頭，笑了。
@he smile: 這是我的信。
@gu happy: 咕！你很有當郵差的樣子。
~bg town
~music dawn
~sfx wind
第二天早上，小禾打開窗戶。
~show he smile left
沒有人說話。
只有頭髮，輕輕的，動了一下。
@he smile: 我在這裡。
~end secret

== z_cliff
~if brave >= 5
~goto z_edge
~endif
~goto z_last

== z_edge
~hide all
~show gu calm right
~show he calm left
阿咕不見了。小禾找了好久。
牠一個人，站在山谷最高的那塊石頭上。
@he worry: 阿咕？
@gu calm: 小禾。風回來了。
@gu calm: 我以前就是在這種風裡面，掉下來的。
牠看著天空，看了好久好久。
@gu worry: 我想……試試看。不是為了送信。
@gu calm: 就只是，想試試看。
* (fly) 去吧，我在下面看著你 -> z_fly
* (later) 不急，我們下次再試 -> z_notyet

== z_notyet
@he smile: 不急。天空每天都在。
@gu calm: 真的？明天也在？
@he happy: 明天也在。後天也在。
阿咕走下來，每一步都踩得好穩。
@gu happy: 那我先跟它約星期三。
~goto z_last

== z_fly
~hide all
~show gu worry center
~show he calm left
阿咕把帽子摘下來，放在小禾的手裡。
@gu calm: 你數。
@he calm: 一。
@he calm: 二。
~goto z_fly2

== z_fly2
@he happy: 三！
~sfx flap
阿咕跳了下去。
一秒。
兩秒。
小禾忘記了呼吸。
~sfx wind
~music magic
~show gu happy center
然後，有一個圓圓的影子，從山谷裡，升了起來！
@gu shock: 咕！咕！咕——！
比樹還要高！比橋還要高！比小雲還要高！
@he happy: 你在飛！阿咕！你在飛！
@gu shock: 我知道！我在這裡呀！
牠繞著山谷，飛了三大圈。第一圈歪歪的，第三圈好圓。
牠降落的時候，一屁股坐在小禾的頭上。
@gu happy: 風！你剛剛，有沒有偷偷幫我？
@wind smile: 沒有喔。
@wind smile: 我在後面，忙著拍手。
阿咕不說話了。牠把臉，埋進小禾的頭髮裡。
過了一下，牠把帽子戴好。
@gu calm: 好了。我們走路回家吧。
@he shock: 你會飛了，還要走路？
@gu happy: 我是真的喜歡走路。
@gu happy: 可以看到螞蟻呀。
~end fly

== z_last
~hide all
~show wind smile center
~show he smile left
~show gu calm right
太陽變成橘子的顏色。跟第一天的傍晚，一模一樣。
?{kept7} 口袋裡的那封信，暖暖的。小禾想，睡覺以前再打開。
風把藍色的郵包，拿在手裡，看了看小禾。
@wind calm: 我明天要開始工作了。信堆得好高呢。
@wind smile: 你呢？你想去哪裡？
* (goflywind) 我想跟你一起去送信 -> z_postman
* (home) 我想回家，奶奶在等我 -> z_supper
* (choir) 先別走！大家來唱歌 -> z_choir | if pals == 6 | hint 要是所有的朋友都在，就可以大合唱了

== z_postman
@wind shock: 真的嗎？很累喔。
@wind worry: 會下雨，會迷路，還會有狗。
@he happy: 我知道呀！我都遇過了！
@gu grumpy: 沒有狗。
@he smile: 那狗還沒有遇過。
風把郵包，輕輕掛在小禾的肩膀上。帶子已經改短了。
~goto z_postman2

== z_postman2
~bg millhill
~music dawn
~show he smile left
~show gu happy right
每天放學以後，小坡鎮的人，都會看到一個小小的影子。
前面有風，後面有鴿子。
天黑以前，一定回家。這是奶奶規定的。
第一天的第一封信，畫著一條曬衣服的繩子。
~bg town
~show he shock left
~show gu calm right
@he shock: 這是我家！是給奶奶的！
~sfx page
~card letter | 給每天把我抱進來的人
太陽的味道，我都有幫你留著。
晚上蓋被子的時候，請聞一聞。

　　　　　　　床單
~~
@gu calm: 我就說，那條床單不是普通的床單。
奶奶看完信，把臉埋在床單裡面，好久好久。
小禾站在門口，沒有吵她。
郵差都知道，這個時候，要等一下。
~end postman

== z_supper
@he calm: 我想回家了。奶奶說，要記得吃飯。
@wind smile: 那，我送你們回去。
~bg town
~music warm
風吹了一下，他們就飛過了海，飛過了河，飛過了山。
~sfx door
~bg home
~show he smile left
~show gu smile right
@ma: 回來啦？洗手，吃飯。
桌上有三個碗。一個大的，一個小的，一個給鴿子的。
@he shock: 奶奶，你怎麼知道阿咕會來？
奶奶沒有回答。她看著阿咕頭上，那頂小小的帽子。
她看了好久好久。
~goto z_supper2

== z_supper2
@ma: 這裡面，是不是縫了一個「大」字？
阿咕把帽子翻過來。
真的有。歪歪的，一個大字。
@he shock: 奶奶！是你寫的！風的牆上，也有這個字！
@ma: 我小時候，也只會寫這個字。
?{pal_mount} @he shock: 山說的那個小郵差，就是你！
@ma: 那一年，我也送完了信。可是有一封，我一直沒有寫。
奶奶看著窗戶外面。
@ma: 我想跟風說謝謝。想說等我長大，字多一點再寫。
@ma: 後來長大了，就忘記了。
小禾放下筷子，去牽奶奶的手。
@he calm: 沒關係。我幫你寫了。
~goto z_supper3

== z_supper3
~sfx knock
叩，叩。有人在敲窗戶。
窗戶外面，沒有人。只有床單，輕輕的揮手。
奶奶站起來，把窗戶打開。
@ma: 你來啦。
~sfx wind
~sfx win
啦啦啦，吹呀吹，吹過山坡和屋頂。
奶奶唱第一句。風唱第二句。
阿咕偷吃了一塊魚，假裝沒有。
小禾想，明天早上，還要打開窗戶。
~end supper

== z_choir
~sfx win
@he happy: 全部的人，都還在！我們來唱歌！
@gu shock: 現在？在大家面前？
阿咕看看小禾，把帽子戴正，走到最前面。
@gu calm: 咳。跟著我。
~goto z_choir2

== z_choir2
~hide all
~show gu happy center
~show he happy left
~sfx coo
咕！
?{song <= 1} 咚，叮，啵！河唱得好像在散步！
?{song == 2} 叮，咚，啵！河唱得好像有客人來了！
?{song == 3} 啵，啵，咚！河唱得自己一直笑！
?{song == 4} 吱呀，咕，嘩啦！河唱的歌裡，有風車，也有阿咕！
?{song == 5} 呼嚕，呼嚕，咕！河的歌裡面，有山在打呼！
?{song == 6} 河唱第一個音，風唱第二個音。每個人都學會起頭了！
~show mount happy right
山唱最低的。它一唱，大家的肚子都癢癢的。
~show giant happy right
巨人用腳打拍子。這一次，沒有用腳尖。
~show nube happy right
小雲負責下雨，滴滴答答。鯨魚負責很長很長的那一聲。
~show keeper happy right
燈塔爺爺唱錯了。可是有人陪他一起錯。
~goto z_choir3

== z_choir3
~show baker happy right
圓圓阿姨聞著歌聲，不對，是聽著歌聲，推了一車麵包來。
~hide baker
螞蟻也來了。今天不是星期三，可是牠們說，今天例外。
@gu happy: 再一次！從我那個咕開始！
唱到第七遍，月亮出來了。
~show wind smile right
風坐在大家的中間。它一直看，一直看。
@he calm: 你怎麼不唱？
@wind smile: 我在聽呀。
@wind smile: 以前，我都是帶著大家的聲音，走過去。
@wind happy: 今天第一次，坐下來聽。
它靠著小禾，靠著阿咕，靠著好多好多的人。
然後它深深的，吸了一口氣。
呼——
這一聲，是唱得最好聽的。
~end choir
` };
