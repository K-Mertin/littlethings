// 風的小郵差：角色、東西、會記住的事、章節、結局。大綱在 tools/OUTLINE.md（有雷）
window.STORY = { texts: {}, art: null, meta: {
  slug: 'windmail', title: '風的小郵差', tagline: '風停了。七封信，等一個小郵差。', cover: 'cover',
  ui: { flow: 'line', pics: true, twoTap: true, voice: true, auto: false, size: 1, recorded: false, bookName: '郵包', itemWord: '郵包裡的東西', chapterSfx: 'magic', askGo: '拿這個', askPass: '都不要', askKind: 'item.' },
  tobe: '下一章還在寫。你做過的事，山上的朋友都會知道。',
  cast: {
    he: { name: '小禾', color: '#d98a12', voice: { pitch: 1.35, rate: 1 } },
    gu: { name: '阿咕', color: '#54708a', voice: { pitch: .82, rate: 1.08 }, about: '一隻鴿子。會說話，也會生氣。不敢飛，但是不承認。' },
    mill: { name: '風車爺爺', color: '#b0523d', voice: { pitch: .6, rate: .88 }, about: '小坡鎮最老的風車。葉片一轉，全鎮就有麵粉。' },
    baker: { name: '圓圓阿姨', color: '#b8643f', voice: { pitch: 1.12, rate: 1.05 }, about: '麵包店的老闆。她的麵包，香味本來可以飄過三條街。' },
    ma: { name: '奶奶', color: '#7a5aa0', voice: { pitch: .95, rate: .9 } },
  },
  items: {
    bag: { name: '藍色郵包', icon: 'bag', text: '風掉下來的。裡面有七封信。' },
    bread: { name: '圓麵包', icon: 'bread', text: '圓圓阿姨給的，還熱熱的。' },
    oil: { name: '小油壺', icon: 'oil', text: '風車爺爺送的。生鏽的東西，滴一滴就會動。' },
    whistle: { name: '葉子哨', icon: 'whistle', text: '一吹，就是風車爺爺教的那首歌。' },
    vane: { name: '小帆布', icon: 'vane', text: '風車葉片上掉下來的。風最喜歡推它。' },
  },
  clues: {},
  vars: {
    brave: { min: 0, max: 6, label: '阿咕的勇氣', icon: 'brave' },
    peek: { min: 0, max: 6 }, way: { min: 0, max: 2 }, honest: { min: 0, max: 1 },
    pal_mill: { min: 0, max: 1, toast: '風車爺爺變成你的朋友了', icon: 'friend' },
    climbed: { min: 0, max: 1 }, shook: { min: 0, max: 1 }, carried: { min: 0, max: 1, toast: '阿咕會記得你抱過牠', icon: 'pat' }, fib: { min: 0, max: 1 },
    'met.gu': { min: 0, max: 1 }, 'met.mill': { min: 0, max: 1 }, 'met.baker': { min: 0, max: 1 },
  },
  chapters: [
    { id: 'c1', title: '風停了', cover: 'town' }, { id: 'c2', title: '睡不著的山' }, { id: 'c3', title: '忘了歌的河' }, { id: 'c4', title: '怕黑的巨人' },
    { id: 'c5', title: '迷路的雲' }, { id: 'c6', title: '燈塔和鯨魚' }, { id: 'c7', title: '風的家' }, { id: 'c8', title: '最後一封信' },
  ],
  endings: {
    postman: { name: '風的新郵差', art: 'cover', text: '從那天起，風出門送信的時候，後面都跟著一個小小的影子。', hint: '跟風一起去工作。' },
    supper: { name: '回家吃晚餐', art: 'cover', text: '每天傍晚，風都會來敲小禾的窗。', hint: '奶奶在等你。' },
    fly: { name: '會飛的阿咕', art: 'cover', text: '牠沒有掉下來。牠一直沒有掉下來。', hint: '一直一直鼓勵阿咕。' },
    choir: { name: '山谷大合唱', art: 'cover', text: '所有的朋友都來了，山谷好久沒有這麼吵。', hint: '每一個朋友都幫到忙。' },
    sorry: { name: '一封道歉的信', art: 'cover', text: '對不起三個字，風讀了很多遍。', hint: '看了別人的信，要怎麼辦？' },
    slow: { name: '慢慢走的信', art: 'cover', text: '信很短，可是是自己寫的。', hint: '一個人也可以把信寫完。' },
    secret: { name: '寫給小禾的信', art: 'cover', text: '信封上，第一次寫著你的名字。', hint: '從來沒有偷看，也沒有漏掉任何人。' },
  },
} };
