import { D, SRC } from './common.mjs';

const src = {
  ...SRC,
  shengyuan: { title: '生源小籠包（鳳山光復路）', url: 'https://rabbitfunaround.com/blog/post/sheng-yuan-xiaolongbao', date: D, region: '鳳山', value: '韭黃蒸餃 60 元/10 顆、鮮蝦湯包 100 元/8 顆；11:00–14:00、16:00–20:00', conf: '中（2025-06 更新）', tag: 'ok' },
  laozhou: { title: '老周小籠包早點（鳳山鳳松路）', url: 'https://shin.tw/kaohsiung-old-zhou/', date: D, region: '鳳山', value: '小籠包 60 元/10 顆、豆漿 12、油條 15；06:00–12:00', conf: '低（2018 文章）', tag: 'est' },
  baoji: { title: '宝記小籠包（苓雅，參考）', url: 'https://hoolee.tw/baoji/', date: D, region: '高雄苓雅', value: '小籠包／蒸餃／燒賣 各 70 元/10 顆；06:30–13:00，限量售完為止', conf: '中（2024）', tag: 'ok' },
  footinder: { title: 'FooTinder 鳳山小籠包、蒸餃店家', url: 'https://footinder.app/discover/%E9%AB%98%E9%9B%84%E5%B8%82%E9%B3%B3%E5%B1%B1%E5%8D%80/type/%E9%A4%90%E5%BB%B3/keyword/%E5%B0%8F%E7%B1%A0%E5%8C%85', date: D, region: '鳳山', value: '洪記蒸餃五甲店（自強二路67號，1,941 則評論）、王姐蒸餃（網友：80 元/10 顆）等 14 家', conf: '中', tag: 'ok' },
  chimei: { title: '好市多 奇美冷凍高麗菜豬肉水餃 23g×150 顆', url: 'https://www.costco.com.tw/p/131705', date: D, region: '全國（工廠在高雄湖內）', value: '399 元／150 顆（2.66 元/顆，零售含運）', conf: '高（零售價，水餃非蒸餃）', tag: 'ok' },
  jinding: { title: '今鼎手工水餃（鳳山五甲二路512號）', url: 'https://supertaste.tvbs.com.tw/food/359073', date: D, region: '鳳山五甲', value: '冷凍水餃 20 顆 130–200 元（2026-04 團購價）', conf: '中', tag: 'ok' },
  liangxiang: { title: '良香食品（高雄仁武，冷凍點心批發）', url: 'https://www.food-lx.com/', date: D, region: '高雄仁武', value: '冷凍包子饅頭、點心、批發配送；價格需詢價', conf: '中', tag: 'tbd' },
  steamer: { title: 'momo 常隆 316 不鏽鋼 30cm 三層蒸鍋', url: 'https://www.momoshop.com.tw/product/11426615', date: D, region: '線上', value: '1,488 元（2026-12）', conf: '高', tag: 'ok' },
};

const pkg = [
  { name: '外帶紙盒', packQty: 100, packPrice: 250, perUnit: 1, tag: 'tbd' },
  { name: '醬料杯＋竹筷＋小袋', packQty: 100, packPrice: 90, perUnit: 1, tag: 'est' },
];
const sauce = { name: '沾醬（醬油、醋、辣油、薑絲）', pack: { qty: 1, unit: 'kg' }, packPrice: 110, use: { qty: 15, unit: 'g' }, tag: 'est', shelf: '調好冷藏 3 天' };
const common = {
  fixedMonthly: [
    { name: '攤位租金', amount: 6000, tag: 'tbd', rent: true },
    { name: '機車油資', amount: 600, tag: 'est' },
    { name: '手機網路、雜支', amount: 600, tag: 'est' },
    { name: '清潔用品、手套', amount: 400, tag: 'est' },
    { name: '意外責任險（攤）', amount: 300, tag: 'tbd' },
  ],
  daysPerMonth: 26, startDate: '2027-01-01', tax: { existingMonthly: 0 }, ramp: [0.6, 0.8, 0.9],
  limits: { perOrderMins: 0.75, sellCapPerHour: 24, peakShare: 0.4, marketMax: 75, maxHours: 12 },
  openTime: '06:30', closeTime: '11:00',
  energyTag: 'est',
};
const equipBase = [
  { name: '30cm 三層不鏽鋼蒸鍋 ×2', price: 2976, lifeMonths: 36, must: 'must', spec: '常隆 316 1,488 元/組', capacity: '每組一次 3 籠，冷凍蒸 12–15 分鐘', tag: 'ok', src: 'steamer' },
  { name: '第 3 組蒸鍋', price: 1488, lifeMonths: 36, must: 'later', tier: ['pro'], capacity: '尖峰每小時多 12 籠', tag: 'ok', src: 'steamer' },
  { name: '雙口快速爐＋20kg 瓦斯桶（含押桶）', price: 4500, lifeMonths: 60, must: 'must', spec: '滷味攤現有設備可能可共用', tag: 'est' },
  { name: '二手攤車', price: 12000, lifeMonths: 60, must: 'used', tier: ['min', 'std'], tag: 'tbd' },
  { name: '新製不鏽鋼攤車', price: 35000, lifeMonths: 84, must: 'skip', tier: ['pro'], tag: 'tbd' },
  { name: '冷凍保冷箱＋冰寶（攤位存貨）', price: 1500, lifeMonths: 36, must: 'must', spec: '當天要蒸的量帶去，維持冷凍', tag: 'est' },
  { name: '臥式冷凍櫃 200L', price: 8000, lifeMonths: 72, must: 'later', tier: ['std', 'pro'], spec: '一次叫一週的貨才需要；最低方案每 2 天進貨、用家裡冷凍庫', tag: 'tbd' },
  { name: '夾子、醬料罐、蒸籠布', price: 800, lifeMonths: 24, must: 'must', tag: 'est' },
  { name: '探針溫度計', price: 300, lifeMonths: 36, must: 'must', tag: 'est' },
  { name: '折疊桌、遮陽傘', price: 2000, lifeMonths: 36, must: 'later', tier: ['min', 'std'], tag: 'est' },
];
const startup = [
  { name: '首批冷凍蒸餃、醬料、包材', amount: 5000, tag: 'est' },
  { name: '健康檢查（公立醫院）', amount: 600, tag: 'tbd' },
  { name: '價目表、招牌', amount: 800, tag: 'est' },
  { name: '攤位押金（可退）', amount: 6000, tag: 'tbd', refund: true },
];

// 方案 A：批發冷凍蒸餃（一籠 10 顆）
export const wholesaleModel = {
  ...common,
  product: {
    name: '蒸餃一籠 10 顆（批發冷凍）', price: 60,
    ingredients: [
      { name: '冷凍蒸餃（批發）', pack: { qty: 50, unit: '顆' }, packPrice: 140, use: { qty: 10, unit: '顆' }, loss: 0.02, storable: true, spoil: 0.01, tag: 'tbd', note: '一包 50 顆；沒蒸的可冷凍保存，只有蒸好沒賣掉的才報廢。', shelf: '−18°C 冷凍 6 個月內', basis: '批發價未公開；好市多零售水餃 2.66 元/顆，業務用蒸餃推估 2.5–3.5 元/顆' },
      sauce,
    ],
    packaging: pkg, energyPerUnit: 1.4,
  },
  equipment: equipBase, startupOther: startup,
  scenarios: { bad: { sold: 20, prep: 24 }, cons: { sold: 35, prep: 38 }, base: { sold: 50, prep: 53 }, good: { sold: 75, prep: 78 } },
  policy: { mode: 'stock', keep: 3 },
  tasks: [
    { id: 'p1', day: 'prev', name: '盤點冷凍存貨、確認進貨', mins: 15, hands: true },
    { id: 'p2', day: 'prev', name: '調沾醬（3 天一次，平均每天）', mins: 5, hands: true },
    { id: 'd1', name: '冷凍蒸餃裝保冷箱、裝車', mins: 15, hands: true },
    { id: 'd2', name: '出門、騎到攤位', mins: 15, hands: true, after: ['d1'] },
    { id: 'd3', name: '擺攤、點火煮水', mins: 15, hands: true, after: ['d2'] },
    { id: 'd4', name: '先蒸第一輪 6 籠', mins: 15, hands: false, attend: true, after: ['d3'], note: '人要在攤位顧火' },
    { id: 's1', during: 'sell', name: '邊賣邊蒸', note: '兩組蒸鍋輪流，每 15 分鐘最多 6 籠' },
    { id: 's2', during: 'sell', name: '10:30 後只蒸現點的', note: '減少蒸好沒賣掉的報廢' },
    { id: 'a1', day: 'after', name: '收攤、裝車回家', mins: 20, hands: true },
    { id: 'a2', day: 'after', name: '洗蒸鍋、攤車', mins: 35, hands: true, after: ['a1'] },
    { id: 'a3', day: 'after', name: '記帳、叫貨（平均每天）', mins: 20, hands: true, after: ['a2'] },
  ],
};

// 方案 B：自己包（買現成餃子皮）
export const selfModel = {
  ...common,
  product: {
    name: '手工蒸餃一籠 10 顆（自己包）', price: 70,
    ingredients: [
      { name: '豬絞肉（前腿，肥瘦 3:7）', pack: { qty: 1, unit: '台斤' }, packPrice: 110, use: { qty: 100, unit: 'g' }, loss: 0.03, tag: 'tbd', note: '每顆 10g 肉。', shelf: '冷藏 1 天、內餡當天包完', basis: '毛豬拍賣 96–106 元/kg（2025-11），市場絞肉推估 1 台斤 100–120 元' },
      { name: '高麗菜', pack: { qty: 1, unit: '台斤' }, packPrice: 30, yield: 0.8, use: { qty: 60, unit: 'g' }, loss: 0.15, tag: 'tbd', note: '去芯、擠水後約剩八成；擠水再損一成五。', shelf: '冷藏 5 天', basis: '菜價波動大，以批發市場常見價推估' },
      { name: '餃子皮（現成）', pack: { qty: 1, unit: '台斤' }, packPrice: 50, use: { qty: 10, unit: '片' }, perPiece: 9, loss: 0.03, tag: 'tbd', note: '一片約 9g，一台斤約 66 片。', shelf: '冷藏 2 天', basis: '市場製麵行價格待詢' },
      { name: '蔥薑、醬油、香油、胡椒', pack: { qty: 1, unit: 'kg' }, packPrice: 150, use: { qty: 12, unit: 'g' }, tag: 'est', shelf: '久放' },
      sauce,
    ],
    packaging: pkg, energyPerUnit: 1.4,
  },
  equipment: [...equipBase, { name: '絞肉攪拌盆、大砧板、餃子盤', price: 1500, lifeMonths: 24, must: 'must', tag: 'est' }], startupOther: startup,
  scenarios: { bad: { sold: 20, prep: 30 }, cons: { sold: 35, prep: 42 }, base: { sold: 50, prep: 56 }, good: { sold: 75, prep: 80 } },
  tasks: [
    { id: 'p1', day: 'prev', name: '買肉、菜、餃子皮（平均每天）', mins: 30, hands: true },
    { id: 'p2', day: 'prev', name: '高麗菜切碎、抓鹽、擠水', mins: 30, hands: true, after: ['p1'] },
    { id: 'p3', day: 'prev', name: '拌內餡', mins: 15, hands: true, after: ['p2'] },
    { id: 'p4', day: 'prev', name: '包餃子（每顆約 15 秒）', perUnitMins: 2.5, hands: true, after: ['p3'], note: '一籠 10 顆約 2.5 分鐘' },
    { id: 'p5', day: 'prev', name: '排盤冷凍、洗工具', mins: 20, hands: true, after: ['p4'] },
    ...wholesaleModel.tasks.filter(t => t.day !== 'prev'),
  ],
};

export const dumpling = {
  title: '鳳山單人經營蒸餃攤', short: '蒸餃', subtitle: '蒸餃・一個人・早上 06:30–11:00・高雄鳳山', region: '高雄鳳山',
  difficulty: '低（批發）／高（自己包）', riskLevel: '中高',
  traits: { stamina: '中（批發）／重（自己包，晚上要包 2 小時以上）', difficulty: '低（批發）', stockRisk: '中（冷凍品要冷凍空間）', wasteRisk: '低（沒蒸的可以留）', solo: '可以，尖峰要兩組蒸鍋' },
  sources: src,
  assumptions: [
    { text: '主方案：批發冷凍蒸餃，一籠 10 顆賣 60 元（鳳山同類 60–80 元，批發品不如手工，取低價）', tag: 'est' },
    { text: '冷凍蒸餃批發價 2.8 元/顆（未查到公開批發價）', tag: 'tbd' },
    { text: '一個人做；一個月做 26 天', tag: 'est' },
    { text: '攤位租金每月 6,000 元', tag: 'tbd' },
    { text: '自己的時間成本用最低工資時薪計（預定 2027 年開業：205 元）；這是機會成本比較基準，不是法定要付給自己的薪水', tag: 'ok' },
    { text: '沒蒸的冷凍蒸餃可以留到隔天，只有蒸好沒賣掉的算報廢', tag: 'est' },
    { text: '五甲自強二路已有洪記蒸餃（評論近 2,000 則），擺攤位置要避開', tag: 'ok' },
  ],
  tax: '依每個情境的每月營業額自動計算：未達 10 萬免稅，10–20 萬查定 1%。在現有攤位加賣時要和原本營業額合併【待確認】。',
  scenarioNote: '單位是「籠」（10 顆）。慘淡：位置不好、跟老店正面競爭；保守：開業前幾個月；基準：有固定位置；樂觀：搭配豆漿、學校或市場口。',
  weekRest: '每週休一天。',
  model: wholesaleModel,
  capacity: { ok: true, text: '冷凍蒸餃蒸 12–15 分鐘；兩組 30cm 三層蒸鍋每 15 分鐘最多 6 籠，一小時約 24 籠。基準一天 50 籠、尖峰一小時約 20 籠，剛好夠；樂觀情境尖峰約 30 籠會排隊 10 分鐘以上，要加第 3 組蒸鍋。' },
  stock: ['冷凍蒸餃：最低方案每 2 天叫一次貨放家裡冷凍庫；有臥式冷凍櫃後一週叫一次。安全庫存 1 天量。', '冷凍品帶到攤位要放保冷箱＋冰寶，只帶當天的量。', '沾醬：一次調 3 天份冷藏。', '紙盒、醬料杯：一次買 1–2 週。', '蒸好沒賣掉的：不能再冷凍回去賣，當天處理掉。'],
  recipe: {
    name: '蒸餃（自己包的版本，初始試作配方）', base: 10, cap: 30, portionG: 250,
    spec: { portion: '一籠 10 顆，每顆生重約 25g（皮 9g＋餡 16g）', batch: '30cm 三層蒸鍋一次 3 籠（30 顆）', containers: '30cm 蒸籠 ×3 層、餡料盆 5 公升、餃子盤', trialCost: 30 },
    items: [
      { name: '豬絞肉', qty: 1000, unit: 'g', kind: 'main' }, { name: '高麗菜（擠水後）', qty: 600, unit: 'g', kind: 'main' }, { name: '餃子皮', qty: 100, unit: '片', kind: 'main' },
      { name: '醬油', qty: 40, unit: 'g', kind: 'sauce' }, { name: '鹽', qty: 8, unit: 'g', kind: 'salt' }, { name: '白胡椒、香油', qty: 20, unit: 'g', kind: 'spice' }, { name: '蔥薑水', qty: 150, unit: 'ml', kind: 'liquid' },
    ],
    steps: ['高麗菜切碎，加少許鹽抓勻 10 分鐘，擠乾水分。', '絞肉加鹽、醬油往同方向攪拌到有黏性，分次打入蔥薑水。', '拌入高麗菜、胡椒、香油，冷藏 30 分鐘。', '每片皮放約 16g 內餡（10g 肉＋6g 菜），捏摺成蒸餃。', '排盤冷凍，或冷藏當天蒸。', '水滾後上籠：冷凍 12–15 分鐘、冷藏 8–10 分鐘，蒸到內餡中心溫度 75°C 以上。'],
    safety: ['生肉與熟食用不同砧板、夾子。', '內餡當天包完；包好的冷藏 1 天內蒸完，或直接冷凍。', '冷凍品維持 −18°C；運送用保冷箱。', '蒸好放攤上，室溫超過 2 小時不賣。', '戴不透水手套；手不同時碰錢和食物。'],
    fail: ['皮破：內餡太濕，菜要擠乾。', '內餡沒熟：冷凍直接蒸時間不夠，用溫度計量中心。', '底部黏：蒸籠布要濕、餃子間留空隙。'],
    qc: ['每顆生重約 25g（皮 9g＋餡 16g）。', '中心溫度 75°C 以上。', '一籠 10 顆、外觀完整。'],
    small: '第一次做 30 顆（約 300g 肉），用家裡蒸鍋；同時買 2 種批發冷凍蒸餃各一包，家人盲測比較。',
  },
  makeBuy: [{
    item: '蒸餃自己包，還是買批發冷凍',
    options: [
      { way: '批發冷凍蒸餃', model: 'main', note: '一籠賣 60 元，晚上不用包' },
      { way: '自己包（買現成皮）', model: selfModel, note: '一籠賣 70 元，晚上要包 2 小時以上' },
      { way: '完全自製（自己擀皮）', cost: '再省約 5 元/籠', hours: '再多約 1.5 小時', note: '一個人不建議' },
      { way: 'OEM 代工自家口味', cost: '待詢價', hours: '0', note: '最低訂購量通常很大，驗證成功後再談' },
    ],
    pick: '先用批發冷凍蒸餃試賣：每小時收入比自己包高，晚上不用加班，報廢也低。等確定位置賣得動、想做出差異時，再考慮自己包一種招牌口味。',
  }],
  suppliers: [
    { name: '奇美食品（工廠在高雄湖內）', kind: '冷凍水餃／點心製造商', addr: '高雄市湖內區中山路2段51號', phone: '0800-783-703', items: '問有沒有業務用蒸餃、批發價、最低訂購量、配送到鳳山', url: 'https://www.costco.com.tw/p/131705', tag: 'ok' },
    { name: '良香食品', kind: '冷凍點心批發（配送）', addr: '高雄市仁武區大春街86巷28號', phone: '07-3735790', items: '冷凍包子饅頭、點心；問蒸餃品項與價格', url: 'https://www.food-lx.com/', tag: 'ok' },
    { name: '今鼎手工水餃', kind: '鳳山在地手工水餃（有賣冷凍）', addr: '高雄市鳳山區五甲二路512號', phone: '07-8215899', items: '問能不能批發蒸餃或水餃給攤位', url: 'https://supertaste.tvbs.com.tw/food/359073', tag: 'ok' },
    { name: '市場製麵行', kind: '餃子皮', items: '自己包時才需要：餃子皮一台斤價格', tag: 'tbd' },
    { name: '高雄包材行', kind: '包材', items: '外帶紙盒、醬料杯', tag: 'tbd' },
  ],
  inquiry: {
    list: ['冷凍蒸餃：每顆多少？一箱幾顆？最少叫幾箱？多久送一次？送到鳳山要不要運費？', '有沒有高麗菜、韭菜兩種口味？可以先拿樣品嗎？', '紙盒：100 個多少？', '市場管委會：早上能不能加賣蒸餃？要用瓦斯可以嗎？'],
    script: '老闆你好，我在鳳山五福市場擺攤，想在早上加賣蒸餃，一天大概用 500 顆。想問你們的冷凍蒸餃批發一顆多少？一箱幾顆？最少要叫多少？可以送到鳳山嗎？能不能先給一包樣品試蒸？',
  },
  market: {
    summary: '鳳山蒸餃、小籠包行情 60–80 元／10 顆。手工老店多（生源、洪記蒸餃五甲店、李記、王姐等），而且五甲自強二路的洪記評論近 2,000 則，是很強的對手。批發冷凍蒸餃很難比口味，要靠位置方便與價格；建議先在自己的五福市場攤位早市加賣測試。',
    competitors: [
      { name: '洪記蒸餃 五甲店', addr: '鳳山自強二路67號', hours: '—', price: 'Google 4.3（1,941 則）' },
      { name: '生源小籠包', addr: '鳳山光復路一段94號', hours: '11:00–14:00、16:00–20:00', price: '韭黃蒸餃 60/10 顆' },
      { name: '老周小籠包早點', addr: '鳳山鳳松路66號', hours: '06:00–12:00', price: '小籠包 60/10 顆（2018）' },
      { name: '王姐蒸餃', addr: '鳳山大明路53號', hours: '—', price: '網友：蒸餃 80/10 顆' },
      { name: '李記小籠包', addr: '鳳山鳳崗路48-3號', hours: '—', price: 'Google 4.4（328 則）' },
    ],
    modes: [
      { mode: '自己的五福市場攤位早市加賣', fit: '最推薦先試', note: '不用新租金；要確認市場可不可以用瓦斯爐。' },
      { mode: '傳統市場另租攤位', fit: '可以', note: '避開洪記、生源附近。' },
      { mode: '早餐外帶攤（騎樓）', fit: '可以', note: '搭配豆漿提高客單價。' },
      { mode: '冷凍生蒸餃販售', fit: '可搭配', note: '自己包才有意義；要冷凍設備與包裝標示。' },
      { mode: '團購（LINE 群）', fit: '可搭配', note: '自己包的手工口味較適合。' },
      { mode: '小型店面', fit: '暫不建議', note: '手工老店太多，新店差異化不足。' },
    ],
    observe: ['平日、假日各一次，06:30–09:30 在想擺的地點數人流。', '去洪記、生源、老周各買一籠，記價格、等多久、一籠幾克。', '拿兩種批發蒸餃請 10 位熟客盲測，問願意付多少錢。', '不要用 Google 評論數推算銷量。'],
  },
  trial: {
    minCost: 5600, minCostNote: '兩包樣品與試作約 600 元＋7 天試賣每天 20 籠最差全部沒賣掉的食材約 4,000 元＋紙盒醬料約 1,000 元。先用家裡的鍋子和現有瓦斯爐，在自己攤位賣；沒蒸的冷凍品還能留著，實際損失通常更低。',
    steps: [
      { title: '找貨與盲測', when: '第 1 週', items: ['向 2–3 家批發商拿樣品。', '家人＋熟客盲測，選一款。', '記錄：蒸幾分鐘、一顆幾克、每顆成本。'] },
      { title: '7 天試賣', when: '第 2 週', items: ['在自己攤位早市加賣，每天帶 20 籠（200 顆）。', '每天記：賣幾籠、幾點賣完、蒸好剩幾籠、工作多久。', '看尖峰一小時最多賣幾籠，確認蒸鍋夠不夠。'] },
      { title: '14 天改善', when: '第 3–4 週', items: ['試 60 vs 65 元。', '試加賣豆漿（提高客單價）。', '依資料決定要不要買第二組蒸鍋、冷凍櫃。'] },
      { title: '30 天評估', when: '第 5–6 週', items: ['看每小時收入有沒有超過最低工資時薪（2027 年 205 元）。', '決定正式擺攤、繼續兼賣、或停止。'] },
    ],
    up: ['連續 5 天 10:00 前賣完。', '每天穩定 30 籠以上。', '熟客回購（同一個人一週來 2 次以上）。'],
    down: ['蒸好沒賣掉超過 3 籠。', '連續 3 天賣不到 15 籠。'],
    stop: ['30 天平均每天賣不到 20 籠。', '每小時收入低於 120 元，換位置、加豆漿都試過。'],
  },
  risks: [
    { name: '對手太強', level: '高', text: '鳳山手工蒸餃老店多，五甲就有評論近 2,000 則的洪記；批發品口味很難贏。' },
    { name: '批發價未知', level: '高', text: '最大成本是冷凍蒸餃，還沒拿到實際報價；每顆差 0.5 元，每月差約 6,500 元。' },
    { name: '自己的時薪偏低', level: '中', text: '一籠只賺二十多元，要賣很多籠才付得起自己的薪水。' },
    { name: '冷凍空間', level: '中', text: '叫貨量大時要冷凍櫃；家裡冷凍庫不夠就要常叫貨。' },
    { name: '攤位用火', level: '中', text: '市場能不能用瓦斯爐要先確認。' },
  ],
};


const addOn = {
  removeFixed: ['攤位租金', '機車油資', '意外責任險（攤）'],
  ownEquip: ['二手攤車', '雙口快速爐＋20kg 瓦斯桶（含押桶）', '折疊桌、遮陽傘'],
  removeStartup: ['攤位押金（可退）', '價目表、招牌'],
  removeTasks: ['d2'],
  set: { sellShared: true, 'tax.existingMonthly': 100000, existingWork: [{ name: '原本滷味攤黃昏市場（時間待確認）', from: '15:00', to: '19:30' }], 'schedOpt.prevFrom': '20:00' },
};
export const dumplingModes = [
  { key: 'A', name: '現有滷味攤早市加賣', patch: addOn, note: '瓦斯爐、攤車用現有的；營業時間本來就在攤位，只多算出餐時間。銷量沿用獨立擺攤的估計，沒有加高。', tbd: ['市場管委會是否允許加賣蒸餃、能否多開一個爐', '早市人手是否夠（蒸餃要顧火）', '原本攤位營業額是否已超過起徵點（已保守假設超過）', '黃昏市場收攤時間（以 19:30 估）'] },
  { key: 'B', name: '借用既有設備與廚房', patch: null, note: '批發蒸餃不需要廚房；只要家裡冷凍庫放得下 2 天的量。', tbd: ['家裡冷凍庫空間'] },
  { key: 'C', name: '預訂自取（LINE 熟客群）', patch: { ...addOn, set: { ...addOn.set, policy: { mode: 'order' } }, mulSold: 0.5 }, note: '接單才蒸，不報廢；只有熟客預訂，銷量先抓一半。', tbd: ['熟客群人數與預訂率'] },
  { key: 'D', name: '短期試賣（2–4 週）', patch: null, note: '見「試賣停損」：自家攤位每天 20 籠，最多約 NT$5,600。', tbd: [] },
  { key: 'E', name: '獨立租攤（目前研究的主方案）', patch: {}, note: '租攤位、買二手攤車與瓦斯爐。', tbd: ['攤位地點、租金、押金'] },
  { key: 'F', name: '小型店面', patch: null, note: '鳳山手工老店多，店面租金沒有資料，不計算。', tbd: ['店面租金'] },
];
export const dumplingPlans = [
  { key: 'addon', name: '現有攤位加賣', patch: addOn, why: '最低資金、最少新增工時' },
  { key: 'min', name: '最低資金（不買冷凍櫃、每 2 天叫貨）', patch: { set: { equipTier: 'min' } }, why: '省冷凍櫃與第 3 組蒸鍋' },
  { key: 'price', name: '加價到 65 元（銷量少 10%）', patch: { set: { 'product.price': 65 }, mulSold: 0.9 }, why: '同業 60–80 元；銷量下降 10% 是保守假設' },
];

export function dumplingChecks(a, aSelf, M) {
  const b = a.sc.base;
  return [
    { q: '食材價格合不合理', ok: false, result: `冷凍蒸餃批發價查不到公開資料，用 2.8 元/顆推估（零售水餃 2.66 元/顆），每籠食材 ${a.unit.food.toFixed(1)} 元，是最需要先詢價的數字。` },
    { q: '售價符不符合市場', ok: true, result: '鳳山 60–80 元/10 顆，批發品取 60 元。' },
    { q: '銷量有沒有高估', ok: b.sold <= 60, result: `基準每天 ${b.sold} 籠；對手強，前 3 個月已打折計算。` },
    { q: '成本有沒有漏算', ok: true, result: '含醬料、包材、瓦斯、租金、油資、雜支、保險、設備折舊；營業稅依每月營業額自動算（未達 10 萬免稅，待確認）。' },
    { q: '自己的人工有沒有算', ok: b.trueProfit >= 0, result: `批發方案每天工作 ${a.sched.workHours.toFixed(1)} 小時；自己包要 ${aSelf.sched.workHours.toFixed(1)} 小時，每小時收入 ${M(aSelf.sc.base.perHour)}，低於批發方案 ${M(b.perHour)}。` },
    { q: '備料時間合不合理', ok: !a.sched.tooEarly, result: `批發方案 ${a.sched.wake} 起床；自己包前一晚要包約 ${Math.round(aSelf.sc.base.prep * 2.5 / 60 * 10) / 10} 小時。` },
    { q: '設備容量夠不夠', ok: true, result: '兩組蒸鍋一小時約 24 籠，基準尖峰約 20 籠夠用；樂觀情境要第 3 組。' },
    { q: '現金流安不安全', ok: a.sc.bad.month >= 0, result: `慘淡情境每月 ${M(a.sc.bad.month)}；週轉金建議留 ${M(a.workingCapital)}。` },
    { q: '法規與食安', ok: false, result: '要有合法攤位、健康檢查、食品業者登錄；市場能否用瓦斯要問管委會。' },
  ];
}
