// 那個案子：角色、會記住的事、章節、結局。大綱在 tools/OUTLINE.md（有雷）
window.STORY = { texts: {}, art: null, meta: {
  slug: 'thatcase', title: '那個案子', tagline: '全公司都在問進度。沒有人知道那是什麼。', cover: 'cover',
  ui: { flow: 'page', size: 1, voice: false, bookName: '工作日誌', clueWord: '記下', clueHead: '公司的真相', itemWord: '桌上的東西', chapterSfx: 'ding', askGo: '拿出來', askPass: '保持微笑' },
  tobe: '第二章還在寫。你今天說那個案子是什麼，它以後就是什麼。',
  cast: {
    hao: { name: '郝經理', color: '#2f5aa0', voice: { pitch: .85, rate: 1.08 }, about: '郝有為。你的直屬主管。說「不急」的意思是今天。' },
    mei: { name: '美惠姐', color: '#c23f58', voice: { pitch: 1.15, rate: 1.1 }, about: '總務，十七年。知道每一張椅子坐過誰。' },
    zhe: { name: '阿哲', color: '#4f636d', voice: { pitch: .9, rate: 1 }, about: '工程師。只用便利貼說話，沒有人聽過他的聲音。' },
    kai: { name: '凱文', color: '#c95f1f', voice: { pitch: 1, rate: 1.25 }, about: '業務。先答應，再問答應了什麼。' },
    joy: { name: '喬伊', color: '#a97800', voice: { pitch: 1.35, rate: 1.12 }, about: '幸福推進專員。負責讓大家幸福，每季要交報告。' },
    quan: { name: '全叔', color: '#3f7a50', voice: { pitch: .65, rate: .9 }, about: '警衛。登記簿從來沒有漏過一個人。' },
    tree: { name: '陳協理', color: '#4d8a3f', about: '行政中心協理。考績連續五年優等。是一棵發財樹。' },
  },
  items: {
    badge: { name: '識別證', icon: 'badge', text: '上面印著「測試帳號 02」。補發要用本人帳號申請，你的本人帳號是測試帳號 02。' },
    form: { name: '用印申請單', icon: 'form', text: '第八版。第七版還沒有核准，所以第八版是參考用。' },
    sticky: { name: '抽屜底下的便利貼', icon: 'note', text: '「那個案子，不要說你知道。　測試帳號 01」' },
  },
  clues: {
    nobody: { name: '沒有人知道', icon: 'note', text: '郝經理說問美惠姐，美惠姐說問阿哲，阿哲寫：問郝經理。' },
    boss1: { name: '總經理的畫面', icon: 'boss', text: '視訊會議裡的總經理，四十分鐘沒有眨眼。' },
    zero1: { name: '測試帳號 01', icon: 'badge', text: '在你之前，有人坐過這個位子。登記簿上，他還沒有下班。' },
  },
  vars: {
    boss: { min: 0, max: 10, init: 3, label: '長官緣', icon: 'boss' }, team: { min: 0, max: 10, init: 3, label: '同事緣', icon: 'team' },
    soul: { min: 0, max: 10, init: 7, label: '良心', icon: 'soul' }, liver: { min: 0, max: 10, init: 8, label: '肝', icon: 'liver' },
    what: { min: 0, max: 3 }, tree: { min: 0, max: 5, icon: 'tree' }, watered: { min: 0, max: 1, toast: '陳協理會記得這杯水', icon: 'tree' }, late: { min: 0, max: 1 }, asked: { min: 0, max: 1 }, left: { min: 0, max: 1 },
    'met.hao': { min: 0, max: 1 }, 'met.mei': { min: 0, max: 1 }, 'met.zhe': { min: 0, max: 1 }, 'met.kai': { min: 0, max: 1 }, 'met.joy': { min: 0, max: 1 }, 'met.quan': { min: 0, max: 1 }, 'met.tree': { min: 0, max: 1 },
  },
  chapters: [
    { id: 'c1', title: '報到', cover: 'lobby' }, { id: 'c2', title: '誰是窗口' }, { id: 'c3', title: '需求訪談' }, { id: 'c4', title: '會前會' }, { id: 'c5', title: '預算' },
    { id: 'c6', title: '廠商' }, { id: 'c7', title: '凝聚力' }, { id: 'c8', title: '績效面談' }, { id: 'c9', title: '客戶來了' }, { id: 'c10', title: '上線' },
  ],
  endings: {
    boss: { name: '那個案子呢？', art: 'meeting', text: '新人報到那天，你走到他旁邊，聽見自己說了那句話。', hint: '長官很喜歡你，你也越來越像他。' },
    ontime: { name: '六點整', art: 'exit', text: '你六點下班。公司沒有倒。', hint: '每天準時離開，看看會怎樣。' },
    liver: { name: '幸福休息室', art: 'pantry', text: '天花板是淺藍色的，有人畫了雲。床頭有一張問卷。', hint: '肝是有限的。' },
    real: { name: '真的做出來了', art: 'office', text: '沒有人知道該怎麼辦。它居然可以用。', hint: '同事都站在你這邊。' },
    lunch: { name: '便當', art: 'pantry', text: '「喔，那個案子啊。我要排骨的。」', hint: '去問第一個說出這句話的人。' },
    tree: { name: '陳協理的時代', art: 'tree', text: '新任總經理就職第一季，公司開始賺錢。', hint: '對那棵樹好一點。' },
    mail: { name: '寄給全公司', art: 'night', text: '收件人：全部。你沒有發現，直到有人按了讚。', hint: '離職信寄出去以前，看一下收件人。' },
    zero: { name: '測試帳號 03', art: 'lobby', text: '系統裡沒有你們。從頭到尾都沒有。', hint: '測試帳號 01 還沒有下班。' },
  },
} };
