// 第二章　睡不著的山
window.STORY.texts.c2 = { start: 'm_start', text: `
== m_start
~set pals = 1
~music hush
~if way == 1
~goto m_forest
~endif
~goto m_ferry

== m_forest
~bg forest
~show he calm left
森林裡，每一棵樹都站得直直的。
沒有風，樹葉就不能聊天。
~sfx thud
~fx shake
咚！地上跳了一下。
~show gu shock right
@gu shock: 咕！不是我！我沒有很重！
草叢裡，走出來一隻好累好累的刺蝟。
~hide gu
~set met.hedge
~show hedge tired right
@hedge tired: 又搖了。我今天已經搬家四次了。
@hedge worry: 山睡不著，一直翻身。它一翻身，我家就垮掉。
~sfx thud
~fx shake
咚！刺蝟的蘑菇傘，飛到樹枝上去了。
@hedge sad: 那是我最後一把傘……
樹枝高高的，可是沒有很高。
* (jump) 請阿咕跳上去拿 -> m_umbrella | set brave += 1
* (climb) 小禾爬上去拿 -> m_climb
* (bread) 先請牠吃麵包 -> m_hedgebread | if item.bread

== m_umbrella
~show gu worry center
@gu worry: 我？跳那麼高？
@he smile: 你昨天才說，你是郵差呀。
@gu grumpy: 是今天早上說的。
~sfx flap
啪啪啪！阿咕閉著眼睛，跳了起來。
牠咬到了傘柄，然後坐在樹枝上，不敢下來。
@gu worry: 小禾。這裡沒有梯子。
小禾張開手，牠才噗通一聲掉進懷裡。
@hedge happy: 你好勇敢喔！
@gu happy: 還好，還好。普通勇敢。
~goto m_forest2

== m_climb
~show he smile left
?{climbed} 小禾今天已經爬過一棵大樹了。這棵比較矮，很簡單。
?{!climbed} 小禾抱住樹幹，滑下來兩次，第三次就上去了。
@he happy: 拿到了！
@hedge happy: 你好像松鼠喔！
阿咕在樹下，把腳上的泥土擦得好乾淨。
~goto m_forest2

== m_hedgebread
~lose bread
小禾把圓麵包拿出來。刺蝟咬了一口，眼睛亮起來。
@hedge happy: 是圓圓阿姨的麵包！
@hedge smile: 以前風一來，整座森林都聞得到。
牠吃飽了，自己爬上樹，把傘拿下來。
原來牠不是不會爬，是肚子太餓了。
~goto m_forest2

== m_forest2
@hedge smile: 往前走就是山。拜託你們，讓它睡著吧。
@hedge worry: 我不想搬第五次了。
~goto m_ants

== m_ferry
~bg ferry
~show he calm left
~show frog calm right
~set met.frog
河水停住了，像一面大鏡子。
一隻戴草帽的青蛙，坐在葉子船上。
@frog sad: 要過河嗎？以前風會推船，現在要靠自己。
@frog tired: 我划了一整天，手都變成麵條了。
真的，牠的手軟軟的，一直掉下去。
@he think: 那我們怎麼過去呢？
河面上有好多大葉子，一片，又一片。
* (jump) 跟阿咕一起跳葉子 -> m_leaf | set brave += 1
* (frog) 幫青蛙划船 -> m_row
* (bread) 先請牠吃麵包 -> m_frogbread | if item.bread

== m_leaf
~show gu worry center
@gu worry: 葉子會沉下去嗎？
@he smile: 跳快一點就不會。
~sfx flap
啪！第一片。啪！第二片。
第三片上，坐著一隻正在睡覺的烏龜。
@gu shock: 對不起！借過！對不起！
阿咕張開翅膀，從烏龜上面跳過去了！
@he happy: 阿咕！你剛剛沒有碰到葉子！
@gu shock: 真的嗎？我嚇到忘記了！
青蛙拍手拍得好用力，手都不像麵條了。
~goto m_ferry2

== m_row
小禾拿起槳，划一下。船轉了一圈。
又划一下。船又轉了一圈。
@gu worry: 這是船，還是陀螺？
@frog happy: 一邊一下，一邊一下。像走路！
小禾學會了。左邊，右邊，左邊，右邊。
船走得歪歪的，可是一直在往前。
~goto m_ferry2

== m_frogbread
~lose bread
小禾把圓麵包撕開，給青蛙一大塊。
@frog shock: 這個不是蚊子。
@frog happy: 可是比蚊子好吃！
牠吃完，手就有力氣了，划得好快好快。
阿咕的帽子差一點飛走，牠用兩隻翅膀壓住。
~goto m_ferry2

== m_ferry2
@frog smile: 那邊就是山。它最近都不睡覺。
@frog worry: 它一翻身，我的河就會打嗝。
~sfx water
咕嚕！河真的打了一個嗝。
~goto m_ants

== m_ants
~bg antpath
~music wander
~show gu calm right
~show he calm left
走到山腳下，天黑了。
有一排好小好小的影子，扛著東西往山上走。
@gu shock: 是螞蟻！牠們在搬家！
@he think: 今天星期幾？
@gu happy: 星期三！我就說吧！星期三！
一隻螞蟻扛著屋頂。一隻螞蟻扛著門。
最後一隻最小，扛著一塊牌子，寫著「小心，搬家」。
@he smile: 牠們要搬到哪裡去呢？
@gu calm: 山的鼻子下面。那裡最溫暖。
這時候，郵包裡面傳來小小的聲音。
呼嚕……呼嚕……
@he shock: 第二封信，在打呼！
小禾好想知道，信裡面到底是誰在睡覺。
* (open) 打開一點點，看一下 -> m_peek | set peek += 1
* (listen) 不打開，聽一聽就好 -> m_listen

== m_peek
~sfx page
信封打開一條縫。呼嚕聲變得好大聲！
~card letter | 給大大的山
我每次迷路，一抬頭看到你，
就知道家在哪一邊。

　　　　　　　常常迷路的小羊
~~
@he smile: 是小羊。寫一寫就睡著了。
信紙的角落，有一點點口水。
@gu grumpy: 看完了？
@gu grumpy: 那，口水是什麼味道的？
~goto m_road

== m_listen
小禾把信貼在耳朵上。
呼嚕，呼嚕，咩。
@he happy: 牠說咩！
@gu happy: 會說咩的信，我也是第一次送。
他們笑得好小聲，怕把信吵醒。
~goto m_road

== m_road
~bg antpath
~show he calm left
~show gu tired right
他們沿著山路，一直走，一直走。
左邊有一棵歪歪的樹。
走了好久，左邊又有一棵歪歪的樹。
@he think: 阿咕，這棵樹，我們是不是看過了？
@gu calm: 世界上歪歪的樹很多。
又走了好久。左邊，還是那一棵。
樹上掛著阿咕剛剛掉的羽毛。
@gu shock: 我們沒有走路！是路在走路！
原來山一翻身，路就跟著換位子了。
@he worry: 那要怎麼走，才走得到呢？
* (ants) 跟著螞蟻走 -> m_road1
* (listen) 趴下來，聽山在哪裡 -> m_road2

== m_road1
螞蟻排得好直好直，路怎麼動，牠們都不歪。
@he calm: 牠們怎麼知道要往哪裡走？
@gu calm: 前面那一隻知道。
@he think: 那前面那一隻，怎麼知道？
阿咕走到最前面，問了一下，又走回來。
@gu shock: 牠說，牠是跟著後面走的。
大家都不知道路。可是大家都走在一起。
走呀走，就到了。
~goto m_mount

== m_road2
小禾趴在地上，把耳朵貼著泥土。
~sfx thud
咚……咚……咚……
@he shock: 是心跳！好大，好慢的心跳！
@gu worry: 山也有心臟？
小禾和阿咕，慢慢往大聲的地方走。
小聲了，就走回來一點。大聲了，就再走過去一點。
最後，咚咚咚，大得連阿咕的肚子都在跳。
~goto m_mount

== m_mount
~bg dusk
~music hush
~show mount tired center
~set met.mount
~sfx thud
~fx shake
山就在前面。好大，好大，大得看不完。
它有兩個好黑好黑的黑眼圈。
@mount tired: 是誰……在我的腳趾頭上……
@he calm: 山先生，你好。有你的信。
@mount sad: 對不起，我太累了，眼睛花花的，看不到字。
@mount sad: 每天晚上，風都會唱歌給我聽。沒有歌，我睡不著。
@mount worry: 我一直翻身，把大家都吵醒了。我好難過喔。
山一難過，就有幾顆小石頭掉下來，叩囉叩囉。
@gu worry: 小禾，要先讓它睡著。不然我們會變扁。
要怎麼讓一座山睡著呢？
* (story) 講一個故事給它聽 -> m_story
* (ants) 陪它數螞蟻 -> m_count
* (whistle) 吹葉子哨，那是風的歌 -> m_whistle | if item.whistle
* (fan) 用小帆布，搧一點風 -> m_fan | if item.vane
* (handpat) 像奶奶那樣，輕輕拍拍 -> m_pat | if item.oil

== m_story
@he smile: 從前從前，有一座山。
@mount shock: 是我嗎？
@he smile: 它的肚子裡，有一條龍！
@mount shock: 我的肚子裡有龍？！
~sfx thud
~fx shake
山嚇得完全醒過來了。
@gu grumpy: 換一個。換一個不好聽的。
小禾想了想。
@he calm: 從前從前，有一顆石頭。它坐在那裡。
@he calm: 第二天，它也坐在那裡。
@he calm: 第三天……它還是坐在那裡。
@mount smile: 這個故事……好好聽……像我的日記……
山的眼睛，慢慢變小了。
~goto m_sleepy

== m_count
@he calm: 你看，你的鼻子下面，有一排螞蟻。
@mount shock: 喔！原來是牠們！我還以為我鼻子癢！
@he smile: 我們一起數。一隻。
@mount calm: 兩隻……
@gu calm: 三隻，扛著椅子。
@mount smile: 四隻……扛著枕頭……
@mount smile: 牠們也要睡覺了呀……
數到二十七的時候，山的聲音變得好慢好慢。
數到二十八，阿咕自己先睡著了。
~goto m_sleepy

== m_whistle
小禾拿出葉子哨，輕輕一吹。
~sfx wind
啦啦啦，吹呀吹，吹過山坡和屋頂……
@mount shock: 這是……風的歌……
山不動了。樹不動了。連螞蟻都停下來聽。
@mount smile: 有一點走音。
@mount smile: 可是風也常常走音。
山笑了，笑得石頭一顆一顆，慢慢滾回原來的地方。
~goto m_sleepy

== m_fan
小禾拿出小帆布，兩隻手抓緊。
呼，呼。一點點風，吹在山的臉上。
@mount shock: 啊……涼涼的……
@gu calm: 我來唱歌，你來搧風。
阿咕只會唱一句。咕，咕，咕。
咕，咕，咕。唱到第一百次的時候，山打了一個呵欠。
呵欠好大，把月亮都吹歪了一點點。
~goto m_sleepy

== m_pat
小禾睡不著的時候，奶奶都會拍拍背。
可是山的背好大，要拍多久呢？
@he calm: 一下。兩下。三下。
小小的手，拍在大大的石頭上。
@mount calm: 我從來沒有被拍過。
@mount smile: 大家都坐在我身上，靠在我身上，可是沒有人拍拍我。
阿咕也用翅膀一起拍。噗，噗，噗。
山的呼吸，變得好慢好慢。
~goto m_sleepy

== m_sleepy
~show mount smile center
@mount calm: 小朋友……你們的信……可以唸給我聽嗎？
~sfx page
?{!seen.m_peek} 小禾打開信，輕輕的唸。
?{seen.m_peek} 小禾把信拿出來。這次，是山請小禾唸的。
~card letter | 給大大的山
我每次迷路，一抬頭看到你，
就知道家在哪一邊。

　　　　　　　常常迷路的小羊
~~
@mount smile: 啊……是那隻小羊……
@mount sad: 我一直以為，我什麼忙都沒有幫。我只是站在這裡。
@he smile: 站在這裡，就很厲害了呀。
~goto m_afraid

== m_afraid
山的眼睛快要閉起來了，又張開一點點。
@mount worry: 我也有一件不敢的事。
@mount worry: 我不敢先睡著。我怕一張開眼睛，大家都走了。
好晚了。遠遠的路上，還有五封信要送。
* (stay) 陪著它，等它睡著 -> m_stay | set pal_mount; pals += 1
* (go) 跟它說晚安，先走了 -> m_leave

== m_stay
@he calm: 我們不走。你睡，我們看著你。
@gu calm: 我也看著。我是夜班的。
~bg mountsleep
~music magic
~show mount sleep center
山閉上眼睛。一分鐘，兩分鐘。
呼……呼……
第一個呼，吹走了三片葉子。第二個呼，吹走了阿咕的帽子。
@gu shock: 我的帽子！
@he smile: 噓。
阿咕用腳尖去追帽子，再用腳尖走回來。
整座森林，跟著它一起，慢慢的呼吸。
刺蝟睡著了。青蛙睡著了。螞蟻的新家，燈也關了。
小禾靠著山，山暖暖的，像奶奶的棉被。
?{seen.w_gu_laugh} 小禾忘記了，自己是不敢自己睡覺的人。
第二天早上，小禾的手心裡，有一顆溫溫的小石頭。
~get stonew
@mount smile: 送給你。晚上握著，它會亮一點點。
@mount calm: 上一個來這裡的小郵差，也陪我睡過一次。
@he shock: 上一個？
@mount calm: 也戴著那頂帽子。好久好久以前了。對我來說，是昨天。
阿咕把帽子拿下來，看了看，又戴回去。
@gu think: 這是我撿到的。風給我撿到的。
~goto m_end

== m_leave
@he calm: 晚安，山先生。我們要去送信了。
@mount smile: 晚安……路上小心……
~bg mountsleep
~show gu calm right
~show he calm left
走了好遠，小禾回頭看。
山沒有翻身。可是它的一隻眼睛，還亮亮的，看著他們。
@gu worry: 它還沒睡著。
@he sad: 嗯。
那天晚上，小禾和阿咕睡在一棵大樹下。
小禾想了很久，才睡著。
~goto m_end

== m_end
~bg cloudhill
~music dawn
~show he smile left
~show gu calm right
天亮了。
@gu calm: 第三封信，畫著一條河。
@he think: 你聽。
@gu calm: 我什麼都沒有聽到。
@he worry: 對呀。那裡明明有一條河。
~next
` };
