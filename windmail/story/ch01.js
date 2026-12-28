// 第一章　風停了
window.STORY.texts.c1 = { start: 'w_start', text: `
== w_start
~music dawn
~bg town
早上，小禾打開窗戶。
~show he calm
咦？外面好安靜。
曬在繩子上的床單，一動也不動。
~sfx pop
啪！隔壁的風箏掉在地上，像一片睡著的葉子。
@he worry: 風呢？
小禾伸出手指頭。沒有風。
小禾吹了一口氣。呼——只有自己的風。
@he think: 風到哪裡去了？
~sfx coo
「咕！」遠遠的，大樹那邊有人叫了一聲。
~goto w_tree

== w_tree
~bg tree
~show he calm left
小坡鎮最大的一棵樹上，掛著一個藍藍的東西。
@he shock: 是一個郵包！
郵包上畫著彎彎的線，像風。
它掛得好高好高，小禾拿不到。
怎麼辦呢？
* (climb) 自己爬上去 -> w_climb | set climbed; brave += 1
* (shake) 用力搖一搖 -> w_shake | set shook
* (ladder) 去借梯子 -> w_bakery

== w_climb
~show he smile
小禾抱住樹幹，一步，一步，往上爬。
樹皮粗粗的，有螞蟻在排隊。
@he calm: 對不起，借過一下。
螞蟻真的讓開了。
爬到一半，小禾往下看。
@he shock: 哇，房子變得好小！
每一座風車都停著，好像時鐘忘了走。
小禾伸長手，抓到了郵包的帶子！
~sfx flap
這時候，葉子裡面跑出一張圓圓的臉。
@gu shock: 咕！不要抓！那是我先發現的！
@he happy: 你會說話！
@gu grumpy: 你也會呀。我有大驚小怪嗎？
~goto w_gu

== w_shake
~show he angry
小禾抱住樹，用力搖。
~fx shake
沙沙沙！沙沙沙！
掉下來一片葉子。
掉下來一根樹枝。
~sfx thud
~fx shake
咚！掉下來一個郵包。
~sfx coo
~show gu angry right
咚！又掉下來一隻鴿子。
@gu angry: 咕！是誰！是誰在搖我的床！
@he worry: 對不起，我不知道你在睡覺。
@gu grumpy: 哼。我的帽子都歪了。
牠的帽子本來就是歪的，可是小禾沒有說。
~goto w_gu

== w_bakery
~bg bakery
~music warm
~show he calm left
~show baker sad right
~set met.baker
麵包店裡有好多麵包，可是一個客人都沒有。
@baker sad: 小禾，你來得正好。今天怎麼都沒有人來？
@he think: 我在外面，沒有聞到香味。
@baker shock: 啊！是風！沒有風，香味就飄不出去了！
原來風每天都在幫忙送香味，只是沒有人發現。
@he calm: 阿姨，可以借我梯子嗎？樹上有一個郵包。
@baker smile: 拿去吧。這個也帶著，餓了吃。
~get bread
~bg tree
~music dawn
~show he calm left
小禾架好梯子，爬上去，拿到了郵包。
~sfx coo
~show gu shock right
郵包後面，躲著一隻圓圓的鴿子。
@gu shock: 咕！那個……梯子借我一下。
@he think: 你不是有翅膀嗎？
@gu grumpy: 有翅膀的人，就不可以用梯子嗎？
~goto w_gu

== w_gu
~get bag
~bg tree2
~set met.gu
~show he calm left
~show gu calm right
@gu calm: 我叫阿咕。我是郵差。
牠把小小的帽子拉一拉。
@gu calm: 是風的郵差。風很忙，信太多，我負責幫忙拿郵包。
@he smile: 你跟風一起飛嗎？
阿咕看看左邊，又看看右邊。
@gu grumpy: 我用走的。
@gu grumpy: 我不是不敢飛喔！我是喜歡走路。
要跟阿咕說什麼呢？
* (pat) 走路也很好呀 -> w_gu_kind | set brave += 1
* (laugh) 鴿子不敢飛？好好笑 -> w_gu_laugh

== w_gu_kind
@he smile: 走路很好呀，可以看到螞蟻。
@gu shock: 你也看螞蟻？
@gu happy: 咕咕！我跟你說，螞蟻星期三都會搬家！
阿咕的胸口鼓起來，變得更圓了。
~goto w_seven

== w_gu_laugh
@he happy: 哈哈哈，鴿子不敢飛！
阿咕沒有笑。
牠把帽子拉得低低的，蓋住眼睛。
@he worry: ……對不起。我也有不敢的事。我不敢自己睡覺。
@gu calm: 真的？
@gu calm: 好吧。那我們一人有一個不敢。
~goto w_seven

== w_seven
~sfx magic
小禾打開郵包。裡面的信亮亮的，暖暖的。
一、二、三、四、五、六、七。
有七封信。
@gu sad: 昨天晚上，風突然停下來。郵包掉了，我也掉了。
@gu sad: 我等了一個晚上，風都沒有回來。
@he think: 是不是信沒有送完，風不好意思回來？
@gu shock: 咕！有可能！
第一封信，畫著一座風車。
第二封，畫著一座山。
第三封是河，第四封是一個很大的腳印。
第五封是雲，第六封是一條魚的尾巴。
第七封……
@he shock: 第七封，什麼都沒有畫。
@gu calm: 那一封，風每次都放在最下面。它不讓我問。
小禾拿起第一封信。信封只黏了一點點，一拉就會打開。
要先看看裡面寫什麼嗎？
* (open) 偷偷看一下 -> w_peek | set peek += 1
* (keep) 不看，那是別人的信 -> w_nopeek

== w_peek
~sfx page
小禾把信打開一條縫。
~card letter | 給轉呀轉的爺爺
謝謝你每天轉呀轉，
把我的孩子送到好遠好遠的地方。

　　　　　　　山坡上的蒲公英
~~
@he smile: 是蒲公英寫的謝謝！
@gu grumpy: 咳。郵差是不看信的。
@gu calm: ……上面寫什麼？
小禾小聲告訴牠，然後把信黏回去。
黏得有一點點歪。
~goto w_grandma

== w_nopeek
@he calm: 這是給風車的，不是給我的。
@gu happy: 咕！你很有當郵差的樣子！
小禾把信放在耳朵旁邊聽一聽。
信裡面，好像有人在輕輕說謝謝。
~goto w_grandma

== w_grandma
~bg town
~show he calm left
~show gu calm right
小禾先跑回家，跟奶奶說一聲。
@ma: 要幫風送信呀？
奶奶看看停在半空中的床單，想了一下。
@ma: 去吧。走慢一點，記得吃飯，天黑就找地方休息。
@he happy: 好！
@gu calm: 風車在山坡上。很遠。非常遠。
其實走十分鐘就到了，只是阿咕的腳很短。
~goto w_walk

== w_walk
~bg millhill
~music wander
~show he smile left
~show gu tired right
走到一半，阿咕坐下來了。
@gu sad: 不行了。我的腳，只剩下一半了。
小禾看了看。兩隻腳都在。
@he think: 那怎麼辦呢？
* (pat) 抱著阿咕走 -> w_carry | set carried
* (brave) 拍拍翅膀，跳一步看看 -> w_hop | set brave += 1
* (share) 坐下來，一起吃麵包 -> w_bread | if item.bread

== w_carry
小禾把阿咕抱起來。
好重喔，像抱一顆熱熱的大饅頭。
@gu happy: 這裡的風景不錯。
@gu calm: 我是說，如果你很累，我也可以自己走。
可是牠把頭靠在小禾的肩膀上，沒有下來。
~goto w_mill

== w_hop
@he smile: 不用飛，跳一步就好。我數到三。
@he smile: 一、二、三！
~sfx flap
啪啪！阿咕跳起來了，跟一塊餅乾一樣高！
@gu shock: 你有沒有看到！我剛剛在天上！
@he happy: 有！我看到了！
阿咕一路跳著走。啪啪，啪啪，一下子就到了。
~goto w_mill

== w_bread
~lose bread
小禾把圓麵包分成兩半。
大的那一半，給阿咕。
@gu shock: 你給我大的？
@he smile: 你的腳比較累呀。
阿咕吃得很慢。吃完了，還把掉在地上的屑屑排成一排。
@gu happy: 這些留給螞蟻。
@he happy: 牠們星期三要搬家嘛！
~set brave += 1
~goto w_mill

== w_mill
~show he calm left
~hide gu
~show mill sleep center
~set met.mill
山坡上，站著小坡鎮最老的風車。
它閉著眼睛。大大的葉片，一動也不動。
@he calm: 風車爺爺，有你的信！
沒有回答。
~sfx creak
吱——呀——
一隻眼睛，慢慢、慢慢打開了。
@mill sad: 是誰呀……
@mill sad: 沒有風，我的手轉不動。手不動，人就想睡了……
眼睛又要閉起來了！
@gu worry: 不行！睡著了就不能收信了！
快想想辦法！
* (oil) 幫他滴一點油 -> w_oil
* (song) 唱歌給他聽 -> w_song
* (push) 用力推葉片 -> w_push

== w_oil
~show mill sad center
門邊有一個紅紅的小油壺。小禾踮起腳，滴了一滴。
~sfx drip
咚。又滴了一滴。
~sfx creak
吱……呀……咕嚕。
@mill shock: 喔？喔喔？我的肩膀不痛了！
葉片輕輕動了一下，掉下來一個舊鳥窩。
@gu shock: 有人住過這裡！
@mill smile: 謝謝你，小朋友。這個油壺你帶著吧，路上生鏽的東西很多呢。
~get oil
~goto w_give

== w_song
~show he happy left
小禾想起奶奶曬衣服的時候，都會唱的歌。
~sfx win
啦啦啦，吹呀吹，吹過山坡和屋頂……
風車爺爺的眼睛，慢慢睜大了。
@mill shock: 這首歌……是風教大家唱的呀。
@mill smile: 風每次來，都先唱歌，再敲門。
他跟著哼。哼得好低好低，連地板都在抖。
@mill smile: 你拿一片葉子，像這樣捲起來。以後一吹，就是這首歌。
~get whistle
~goto w_give

== w_push
~show he angry left
小禾抓住最低的那片葉片。
@he angry: 一、二、三，推！
動了！葉片慢慢往上走，往上走……
@he shock: 啊，我忘記放手了！
~fx shake
小禾跟著葉片，升到好高好高的地方！
@gu shock: 小禾！你在飛！你怎麼可以比我先飛！
~sfx flap
葉片轉了一圈，又把小禾輕輕放回草地上。
@mill happy: 呵呵呵！五十年沒有載過客人了！
一小塊帆布掉下來，落在小禾的手心。
@mill smile: 送給你。風最喜歡推這種布。
~get vane
~goto w_give

== w_give
~show mill calm center
~show he smile left
@he smile: 爺爺，這是你的信。
~if peek > 0
風車爺爺拿起信，看了看。
@mill calm: 咦？這封信，好像打開過呢。
~goto w_caught
~endif
~goto w_read

== w_caught
~sfx drip
小禾的臉，一下子變得好熱。
要怎麼說呢？
* (keep) 對不起，是我看的 -> w_honest | set honest
* (letter) 可能是路上撞到的 -> w_fib | set fib

== w_honest
@he worry: 對不起。是我。我很想知道裡面寫什麼。
風車爺爺沒有生氣。
@mill smile: 謝謝你告訴我。說出來，比不偷看還難呢。
@mill smile: 那我們一起再看一遍，好不好？
~goto w_read

== w_fib
@he worry: 可能……可能是路上撞到的。
風車爺爺看著小禾，看了好一會兒。
@mill calm: 這樣啊。那條路，真的很會撞人呢。
阿咕沒有說話，只是一直整理牠的帽子。
小禾的肚子裡，好像有一顆小石頭。
~goto w_read

== w_read
~sfx page
?{!seen.w_peek} 風車爺爺打開信，慢慢的唸。
?{seen.w_peek} 風車爺爺又唸了一遍。這一次，唸得好大聲。
~if !seen.w_peek
~card letter | 給轉呀轉的爺爺
謝謝你每天轉呀轉，
把我的孩子送到好遠好遠的地方。

　　　　　　　山坡上的蒲公英
~~
~endif
唸完了，他沒有說話。
一滴亮亮的東西，從他的鬍子上滑下來。
@mill sad: 我以為……我只是在磨麵粉。
@mill smile: 原來有人在看我轉呀。
~goto w_spin

== w_spin
~bg millwind
~music magic
~sfx wind
~show mill happy center
~show he happy left
呼——
葉片自己動了！一圈，兩圈，三圈！
~sfx magic
~set pal_mill
蒲公英全部飛起來，白白的，像會往上掉的雪。
@he happy: 有風了！有風了！
@gu calm: 這不是真的風。這是爺爺的風。
真的呢。只有一點點，像打呵欠那麼大。
@he think: 爺爺，真的風在哪裡？
@mill calm: 它回家了。風的家，在山的後面，河的後面，海的後面。
@mill sad: 昨天晚上它從我旁邊走過去，走得好輕，像一個不想讓人看見它在哭的人。
@he sad: 風……在哭嗎？
@mill smile: 把信一封一封送完吧。也許送到最後，你就知道為什麼了。
~goto w_fork

== w_fork
~bg fork
~music hush
~show he calm left
~show gu calm right
太陽變成橘子的顏色。
小禾和阿咕走到一塊大木牌前面。
@gu calm: 第二封信，是給山的。去山那裡，有兩條路。
左邊是森林。暗暗的，有松樹的味道。
右邊是河。亮亮的，有青蛙在唱歌。
@gu worry: 我先說喔，我哪一條都不怕。
要走哪一條呢？
* (forest) 走森林的路 -> w_end1 | set way = 1
* (river) 走河邊的路 -> w_end1 | set way = 2

== w_end1
~show he smile left
?{way == 1} 小禾牽起阿咕的翅膀，走進松樹的影子裡。
?{way == 2} 小禾牽起阿咕的翅膀，走向亮亮的河邊。
郵包裡還有六封信。
有一封，在黑黑的包包裡，自己亮了一下。
是第七封。
可是，沒有人看見。
~next
` };
