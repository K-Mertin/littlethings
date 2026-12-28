// 第七章　風的家
window.STORY.texts.c7 = { start: 'v_start', text: `
== v_start
~music hush
~bg quiet
~show he worry left
~show gu worry right
海的後面，有一個灰灰的山谷。
草站著不動。雲停著不動。連灰塵都停在半空中。
@he calm: 哈囉？
哈囉兩個字，從嘴巴裡掉出來，掉在地上。
~sfx thud
叩。叩。
@gu shock: 你的話掉了！
@he think: 沒有風，聲音就飄不出去了。
@gu calm: 我試試看。咕。
~sfx thud
咚。阿咕的咕，比較重，砸到牠自己的腳。
@gu grumpy: 哎喲。
小禾把那幾個字撿起來，拍一拍，放進郵包裡。
前面有一座橋。可是橋斷了，中間空空的。
橋的那一邊，有一間小房子，掛滿了風鈴。
沒有一個在響。
@gu worry: 那就是風的家。我也是第一次看到。
@he shock: 你沒有來過？
@gu calm: 風說，它家很亂。
要怎麼過去呢？
* (stairs) 走樓梯下去，再走上來 -> v_stairs
* (bridge) 叫小雲來幫忙 -> v_cloud | if pal_nube
* (flyup) 阿咕咬著繩子，飛過去 -> v_fly | if brave >= 5 | set flew | hint 阿咕看了看，把翅膀又收起來了

== v_stairs
~bg stairs
~show he tired left
~show gu calm right
三百階，走下去。
三百階，走上來。
走到一半的一半，小禾坐下來了。
@he sad: 不行了。我的腳，只剩下一半了。
阿咕低下頭，認真的看了看。
@gu calm: 兩隻都在。
~if carried
@gu calm: 沒關係。上次你抱我，這次換我抱你。
阿咕抱住小禾的一隻鞋子，用力，用力，再用力。
鞋子動了一點點。
@gu tired: 怎麼樣？有沒有到？
@he happy: 哈哈哈！有！到了好多！
~endif
~if seen.w_hop
@gu calm: 不用走，跳一步就好。我數到三。
@gu calm: 一、二、三！
小禾跳了一階。阿咕也跳了一階。
@gu happy: 你有沒有看到！你剛剛在天上！
~endif
~if seen.w_bread
阿咕從帽子裡，拿出一小塊麵包。硬硬的，有一點毛。
@gu calm: 是你給我的那一半。我留著。
@he smile: 你不是吃完了嗎？
@gu calm: 我留了一口。郵差都會留一口。
~endif
最後十階，他們是牽著手，一起數上去的。
~goto v_door

== v_cloud
@he worry: 可是，要怎麼叫它？聲音都會掉在地上。
@gu think: 它說，往上看。
小禾往上看。有一朵小小的雲，正在跳。
~sfx pop
~hide gu
~show nube happy center
@nube happy: 小禾！我自己走過來的喔！
@he shock: 你會自己走了？
@nube smile: 媽媽教我的。沒有風的時候，就要用想的。
@nube smile: 想去哪裡，就會慢慢的，靠過去一點點。
小雲躺下來，剛剛好，補在橋的中間。
軟軟的，涼涼的，像走在一大碗豆花上。
@gu worry: 我不重。我真的不重。
@nube worry: 你有一點重。
~hide nube
~goto v_door

== v_fly
~show gu worry center
阿咕站在橋的邊邊，往下看。下面好深好深。
~if seen.c_fly
@gu calm: 我飛過一次了。
@gu worry: 可是第二次，為什麼還是會怕？
@he smile: 我每天晚上都關燈，每天晚上都還是有一點怕。
@gu think: 那你怎麼辦？
@he calm: 我就一邊怕，一邊關。
~else
@gu worry: 小禾。我以前飛過，後來掉下來了。
@gu worry: 我說我喜歡走路，是騙你的。
@he smile: 我知道呀。
@gu shock: 你知道？！
@he calm: 可是你走路的時候，真的很開心。那不是騙人的。
~endif
阿咕把帽子壓緊，咬住繩子。
@gu calm: 好。一邊怕，一邊飛。
~sfx flap
啪！啪啪！啪啪啪！
到了！繩子綁好了！橋又連起來了！
@gu shock: 我到了！小禾！這邊的草也是草！
牠喊出來的字，掉了一整排。每一個都是開心的。
~goto v_door

== v_door
~bg windroom
~music hush
~hide all
~show he calm left
~show gu calm right
門沒有關。小禾還是敲了三下。
房子裡面，掛著好多好多東西。
飛走的帽子。飛走的氣球。飛走的考卷。
@he shock: 那隻襪子是我的！去年不見的！
@gu calm: 風都有留著。它說，總有一天要還。
@gu grumpy: 上面還有貼紙，寫著「對不起，我不是故意的」。
牆壁上，貼著一張舊舊的圖畫紙。
畫著一個小小的人，戴著一頂小小的帽子，帽子是藍色的。
旁邊寫著一個字，歪歪的，大大的。
@he think: 大。這個字我會！
@gu think: 跟我的帽子，好像喔。
房間最裡面，有一團灰灰的東西，縮得好小好小。
~hide gu
~show wind sad center
~set met.wind
它抱著膝蓋，肩膀一抖，一抖。
@wind sad: 對不起……今天沒有風。明天也沒有。
原來，風真的在哭。它哭得好小聲，怕別人聽見。
要怎麼辦呢？
* (handpat) 輕輕拍拍它 -> v_pat
* (sit) 坐在旁邊，先不要說話 -> v_sit
* (letter) 把郵包拿給它看 -> v_bag

== v_pat
小禾伸出手，拍了拍。
拍到的地方，涼涼的，軟軟的，手一直會穿過去。
@wind shock: 你在……拍我嗎？
@he calm: 對不起，拍不到。
@wind smile: 有。拍到了。
~goto v_hello

== v_sit
小禾坐下來。沒有問，也沒有說。
過了一下，把那隻不見的襪子拿下來，遞給風。
風用襪子擦了擦眼淚，還擤了鼻涕。
@he think: ……那個，你留著好了。
風的肩膀抖了一下。這一次，有一點像在笑。
~goto v_hello

== v_bag
小禾把藍色的郵包，輕輕放在風的腳邊。
風看了一眼，就把頭轉過去。
@wind sad: 你拿回去吧。我不當風了。
@he calm: 可是它很重。我背了好遠好遠喔。
風轉回來，看著小禾的肩膀。上面有一條紅紅的印子。
@wind worry: 痛不痛？
~goto v_hello

== v_hello
@he calm: 你好。我是小禾。我來還郵包。
風抬起頭。
@wind shock: 你就是……
~if climbed
@wind smile: 那個一步一步爬上樹，還跟螞蟻說借過的小孩。
~endif
~if shook
@wind smile: 那個把整棵樹搖得像在跳舞的小孩。
~endif
~if !climbed && !shook
@wind smile: 那個去借梯子，還帶了一個麵包的小孩。
~endif
@he shock: 你有看到？
@wind calm: 我走得太急，有一小片，還卡在那棵樹上。
~goto v_ask

== v_ask
@wind worry: 那些信……
@he smile: 都送到了。六封，都送到了。
@wind worry: 山呢？它睡得著嗎？
?{pal_mount} @he happy: 睡得好香。整座森林，都跟著它一起打呼。
?{!pal_mount} @he sad: 我們走的時候，它還張著一隻眼睛。
@wind worry: 河呢？
~if pal_river
@he happy: 你聽！瓶子裡，就是她的歌！
~sfx water
~endif
?{!pal_river} @he calm: 她在唱歌了。唱得好快，怕又忘記。
@wind worry: 那個腳很大的，晚上會不會怕？
?{seen.g_invite} @he happy: 不會！他現在是大家的路燈！
?{g_kept} @he smile: 他說，他現在敢自己去說對不起了。
?{!pal_giant} @he sad: 他把月亮還了。可是，又變成一個人了。
@wind worry: 有一朵小小的雲，手很滑……
?{pal_nube} @he smile: 牽到媽媽了。
?{!pal_nube} @he calm: 燕子帶它回去了。
@wind sad: 海呢？海還好嗎？
@he smile: 鯨魚說，你不在，海都不好玩了。
風聽著，聽著。灰灰的身體裡面，亮了一點點。
可是它又把頭低下去。
@wind calm: 小郵差，我可以問你一件事嗎？
@wind calm: 你看過別人的信嗎？
~if peek == 0
~goto v_clean
~endif
~goto v_did

== v_did
房間好安靜。小禾聽得到自己的心跳。
* (yes) 有。我看過 -> v_yes
* (nope) 沒有 -> v_nope | set lied

== v_clean
@he calm: 沒有。
@gu calm: 每次都好想看喔。我看得出來，小禾的手一直動。
@wind smile: 想看，可是沒有看。
@wind smile: 那比不想看的人，還要厲害喔。
~goto v_seven

== v_yes
?{peek == 1} @he sad: 有。看過一次。
?{peek == 2} @he sad: 有。看過兩次。
?{peek >= 3} @he sad: 有。看過好多次。每次我都說，下次不看了。
?{seen.s_open && peek >= 2} @he sad: 連你的第七封，我都打開了。對不起。
?{seen.s_open && peek == 1} @he sad: 就是你的第七封。對不起。
?{honest} @gu calm: 風車爺爺說過，說出來，比不偷看還難。
@wind calm: 你為什麼想看呢？
@he worry: 因為……我想知道，他們心裡在想什麼。
風看著小禾，看了好久。
@wind smile: 我也是。我送信的時候，每一封都好想知道。
@wind calm: 謝謝你告訴我。說出來，要很大的力氣。
~if fib || fib2
~sfx pop
咚。小禾肚子裡的那顆小石頭，不見了。
~endif
~goto v_seven

== v_nope
@he worry: 沒……沒有。
~sfx thud
沒有兩個字，掉在地上。好重，把地板敲出一個洞。
風看了看那個洞，沒有說話。
@wind calm: 這樣啊。
它說得好輕，好輕。比罵人還要難過。
阿咕把帽子拉下來，蓋住眼睛。
~goto v_seven

== v_seven
~show wind sad center
~show gu calm right
@gu calm: 風，我以前不敢問。今天我要問。
@gu calm: 第七封信，是要給誰的？
小禾把最後一封信，從郵包裡拿出來。
~if seen.s_open
裡面是空的。小禾已經知道了。
~else
~sfx page
風點點頭。小禾慢慢的，把它打開。
@he shock: 是空的？
~endif
@wind sad: 我送信，送了好久好久。
@wind sad: 每一封信上面，都有名字。爺爺，小羊，蝸牛。
@wind sad: 每天晚上，我都會把郵包翻一遍。
@wind sad: 我想，也許今天，有一封是給我的。
沒有人說話。
@wind sad: 後來，我就自己放了一個信封進去，放在最下面。
@wind sad: 這樣我就可以想，不是沒有喔。是還沒有寫好。
~sfx sad
小禾看著手裡的信封。它好輕，好輕。
@wind sad: 那天晚上，我好累。我想，要是我停下來……
@wind sad: 會不會有人發現？會不會有人問，風呢？
~goto v_heard

== v_heard
小禾想起那天早上。
安靜的床單。掉下來的風箏。
還有自己打開窗戶，說的第一句話。
~music warm
@he shock: 有！我有問！
@he shock: 我打開窗戶，我就說，風呢？
~show wind shock center
風的眼睛，亮亮的。
@wind smile: 嗯。有一個人問了。
@wind smile: 小小的，一個聲音。我在山的後面，聽見了。
@he worry: 那你怎麼沒有回來？
@wind worry: 因為……床單不動了，風車睡著了，山也睡不著。
@wind worry: 都是我害的。我越想，就越不敢回去。
@gu shock: 咕。原來風，也有一個不敢。
阿咕走過去，靠著風坐下來。
@gu calm: 坐過去一點。這裡，都是有不敢的人。
小禾也坐下來。三個人，擠成一排。
坐了好久，小禾把那個空空的信封，舉起來。
@he think: 你說，它還沒有寫好，對不對？
@wind calm: 嗯。
@he smile: 那我們今天，把它寫好。
~next
` };
