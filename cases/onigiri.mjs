import { D, SRC, LEGAL_COMMON } from './common.mjs';

const src = {
  ...SRC,
  fengxi: { title: '鳳西飯糰（鳳山光華東路，鳳西國小旁）', url: 'https://nellydyu.tw/blog/post/fengxirice', date: D, region: '鳳山', value: '正常 35 元、大顆 50 元；06:40–10:00；人潮不斷', conf: '中（2026-07 部落格）', tag: 'ok' },
  a3: { title: '啊3飯糰 五權二店', url: 'https://blog.toko9463.net/%E9%AB%98%E9%9B%84%E9%B3%B3%E5%B1%B1%E3%80%82%E5%95%8A3%E9%A3%AF%E7%B3%B0%E4%BA%94%E6%AC%8A%E4%BA%8C%E5%BA%97', date: D, region: '鳳山', value: '葷飯糰 35 元、小枕頭（約 600g）60 元；06:00–11:00', conf: '中（2026-02 部落格）', tag: 'ok' },
  chishan: { title: '赤山飯丸（鳳山文衡路）', url: 'https://ifoodie.tw/post/5eae7e558c906d6005b4356a', date: D, region: '鳳山', value: '小 30、大 40 元；05:30–10:30', conf: '低（2020 文章，價格可能已漲）', tag: 'est' },
  guojia: { title: '郭家飯糰（三民，參考）', url: 'https://guliufish.com/blog/post/guojia-rice-balls', date: D, region: '高雄三民', value: '小 35、大 45 元；常排隊', conf: '中（2025-11）', tag: 'ok' },
  ifoodie: { title: '愛食記 鳳山飯糰名單', url: 'https://ifoodie.tw/explore/%E9%AB%98%E9%9B%84%E5%B8%82/list/%E9%B3%B3%E5%B1%B1%E9%A3%AF%E7%B3%B0', date: D, region: '鳳山', value: '9 家飯糰店，均消 48–100 元，開店時間 05:30–06:40', conf: '中', tag: 'ok' },
  costcoFloss: { title: '好市多 台畜肉鬆 1kg', url: 'https://www.costco.com.tw/p/1834', date: D, region: '全國', value: '1kg 399 元（零售含運）', conf: '高（零售價）', tag: 'ok' },
  youtiao: { title: '桃園新珉油條（批發老店）', url: 'https://supertaste.tvbs.com.tw/food/344699', date: D, region: '桃園', value: '一般 15、老油條 20 元/條（零售報導價）；批發價未公開', conf: '低（外縣市零售）', tag: 'est' },
  cooker: { title: 'Yahoo 購物 20人份營業用電子鍋', url: 'https://tw.buy.yahoo.com/category/40028818?sort=-price', date: D, region: '線上', value: '尚朋堂 SC-3600 3,860 元；大同 TRC-20CMA 4,807–5,110 元', conf: '高', tag: 'ok' },
  film: { title: 'PE 透明包裝膜 9 吋', url: 'https://tw.bid.yahoo.com/item/100378357513/index.md', date: D, region: '線上', value: '約 235 張 78 元（2026-10 頁面，當時缺貨）', conf: '中', tag: 'ok' },
  taichung: { title: '台中向上市場無名飯糰（營運參考）', url: 'https://orange-dog.com/nonamerice/', date: D, region: '台中', value: '單一品項 40 元，06:10–11:30，週一休', conf: '中', tag: 'est' },
};

const ingredients = [
  { name: '白米（蓬萊）', pack: { qty: 30, unit: 'kg' }, packPrice: 1400, use: { qty: 45, unit: 'g' }, loss: 0.03, tag: 'est', note: '生米重；與糯米混煮。', shelf: '陰涼乾燥 1–2 個月', src: 'moa', basis: '零售 89 元/kg；稻穀產地 25.9 元/kg，碾成白米加通路推估 30kg 約 1,200–1,600 元' },
  { name: '圓糯米', pack: { qty: 30, unit: 'kg' }, packPrice: 1800, use: { qty: 45, unit: 'g' }, loss: 0.03, tag: 'tbd', note: '生米重；前一晚泡水。', shelf: '陰涼乾燥 1 個月', basis: '批發價未查到，以 60 元/kg 估，待米行報價' },
  { name: '油條', pack: { qty: 1, unit: '條' }, packPrice: 10, use: { qty: 0.4, unit: '條' }, tag: 'est', note: '一條剪成約 2.5 份。', shelf: '當天用完', src: 'youtiao', basis: '零售 15 元，向油條店整批訂約 8–12 元，待詢價' },
  { name: '肉鬆', pack: { qty: 1, unit: 'kg' }, packPrice: 399, use: { qty: 15, unit: 'g' }, tag: 'ok', note: '', shelf: '開封後密封 2–4 週', src: 'costcoFloss' },
  { name: '菜脯（碎）', pack: { qty: 1, unit: '台斤' }, packPrice: 60, use: { qty: 10, unit: 'g' }, loss: 0.05, tag: 'tbd', note: '自己炒香。', shelf: '炒好冷藏 3 天', basis: '市場南北貨行價格待詢' },
  { name: '酸菜', pack: { qty: 1, unit: '台斤' }, packPrice: 45, use: { qty: 10, unit: 'g' }, loss: 0.1, tag: 'tbd', note: '洗過擠乾再炒。', shelf: '炒好冷藏 3 天', basis: '市場醃漬攤價格待詢' },
  { name: '雞蛋（做滷蛋）', pack: { qty: 30, unit: '顆' }, packPrice: 165, use: { qty: 0.5, unit: '顆' }, loss: 0.03, tag: 'est', note: '半顆滷蛋。', shelf: '滷好冷藏，2 天內用完', src: 'moa', basis: '產地 48.4 元/kg（約 2.9 元/顆），蛋行批發推估 5–6 元/顆' },
  { name: '醬油膏、滷汁、油等調味', pack: { qty: 1, unit: 'kg' }, packPrice: 120, use: { qty: 5, unit: 'g' }, tag: 'est', note: '', shelf: '久放', basis: '大包裝醬油膏、醬油、糖、油平均' },
];
const packaging = [
  { name: 'PE 包裝膜', packQty: 235, packPrice: 78, perUnit: 1, tag: 'ok', src: 'film' },
  { name: '小提袋', packQty: 1000, packPrice: 300, perUnit: 1, tag: 'est' },
];

export const onigiri = {
  title: '鳳山單人經營飯糰攤', short: '飯糰', subtitle: '傳統飯糰・一個人・早上 06:00–10:30・高雄鳳山', region: '高雄鳳山',
  difficulty: '中', riskLevel: '中',
  traits: { stamina: '重（凌晨起床、站 4.5 小時）', difficulty: '中（捏飯糰要練速度）', stockRisk: '低（米可久放）', wasteRisk: '中（當天飯賣不完要丟）', solo: '可以，但尖峰會排隊' },
  sources: src,
  assumptions: [
    { text: '賣一種招牌傳統飯糰 40 元（油條、肉鬆、菜脯、酸菜、半顆滷蛋），每顆約 180g 熟飯', tag: 'est' },
    { text: '鳳山同類 35–50 元，取中間 40 元', tag: 'ok' },
    { text: '一個人做；一個月做 26 天（每週休一天）', tag: 'est' },
    { text: '攤位租金每月 6,000 元（市場或騎樓，實際要看地點）', tag: 'tbd' },
    { text: '自己的時間成本用最低工資時薪計（預定 2027 年開業：205 元）；這是機會成本比較基準，不是法定要付給自己的薪水', tag: 'ok' },
    { text: '銷量沒有實際人流資料，四種情境是推估，試賣後用實際紀錄校正', tag: 'est' },
    { text: '用 3 台 20 人份營業用電子鍋一次煮好（標準配置）', tag: 'est' },
  ],
  tax: '依每個情境的每月營業額自動計算：未達 10 萬免稅，10–20 萬查定 1%。獨立擺攤以本攤營業額判斷；在現有攤位加賣時要和原本營業額合併【待確認】。',
  scenarioNote: '慘淡：位置不好、沒有熟客；保守：開業前幾個月；基準：有固定位置與部分熟客；樂觀：學校或市場口、口碑出來。剩貨份數依「多備一點避免斷貨」推估。',
  weekRest: '每週休一天（建議配合市場公休）。',
  model: {
    product: { name: '傳統飯糰', price: 40, ingredients, packaging, energyPerUnit: 0.4 },
    energyTag: 'est',
    fixedMonthly: [
      { name: '攤位租金', amount: 6000, tag: 'tbd', rent: true },
      { name: '機車油資', amount: 600, tag: 'est' },
      { name: '手機網路、雜支', amount: 600, tag: 'est' },
      { name: '清潔用品、手套', amount: 400, tag: 'est' },
      { name: '意外責任險（攤）', amount: 300, tag: 'tbd' },
    ],
    daysPerMonth: 26, startDate: '2027-01-01', tax: { existingMonthly: 0 },
    policy: { mode: 'buffer' },
    limits: { perOrderMins: 1, peakShare: 0.4, marketMax: 130, maxHours: 12 },
    equipment: [
      { name: '營業用電子鍋 20 人份 ×2', price: 7720, lifeMonths: 36, must: 'must', spec: '尚朋堂 SC-3600 3,860 元/台', capacity: '每台一次約 35 顆份', tag: 'ok', src: 'cooker' },
      { name: '第 3 台營業用電子鍋', price: 3860, lifeMonths: 36, must: 'must', tier: ['std', 'pro'], spec: '少這台要多煮一輪，起床提早約 55 分鐘', capacity: '35 顆份', tag: 'ok', src: 'cooker' },
      { name: '保溫飯桶（不鏽鋼雙層）', price: 2500, lifeMonths: 48, must: 'must', spec: '維持 60°C 以上', tag: 'tbd' },
      { name: '二手攤車（含玻璃罩）', price: 12000, lifeMonths: 60, must: 'used', tier: ['min', 'std'], tag: 'tbd' },
      { name: '新製不鏽鋼攤車', price: 35000, lifeMonths: 84, must: 'skip', tier: ['pro'], tag: 'tbd' },
      { name: '瓦斯爐＋鍋（滷蛋、炒配料）', price: 2500, lifeMonths: 60, must: 'must', spec: '滷味攤現有設備可能可共用', tag: 'est' },
      { name: '配料盒、夾子、飯匙、砧板', price: 2000, lifeMonths: 24, must: 'must', tag: 'est' },
      { name: '保冷箱＋冰寶（放配料）', price: 800, lifeMonths: 24, must: 'must', spec: '配料維持 7°C 以下', tag: 'est' },
      { name: '探針溫度計', price: 300, lifeMonths: 36, must: 'must', tag: 'est' },
      { name: '折疊桌、遮陽傘', price: 2000, lifeMonths: 36, must: 'later', tier: ['min', 'std'], tag: 'est' },
      { name: '家用冰箱（冷藏配料）', price: 0, owned: true, must: 'owned', tag: 'est' },
    ],
    startupOther: [
      { name: '首批食材、包材', amount: 3000, tag: 'est' },
      { name: '健康檢查（公立醫院）', amount: 600, tag: 'tbd' },
      { name: '價目表、招牌', amount: 800, tag: 'est' },
      { name: '攤位押金（可退）', amount: 6000, tag: 'tbd', refund: true },
    ],
    scenarios: { bad: { sold: 35, prep: 70 }, cons: { sold: 60, prep: 80 }, base: { sold: 90, prep: 100 }, good: { sold: 130, prep: 140 } },
    ramp: [0.6, 0.8, 0.9],
    openTime: '06:00', closeTime: '10:30',
    tasks: [
      { id: 'p1', day: 'prev', name: '盤點、決定明天備幾顆', mins: 15, hands: true },
      { id: 'p2', day: 'prev', name: '洗米、糯米泡水冷藏', mins: 15, hands: true },
      { id: 'p3', day: 'prev', name: '水煮蛋、剝殼', cap: 60, batchMins: 25, hands: true },
      { id: 'p4', day: 'prev', name: '滷蛋（小火滷、關火浸泡）', mins: 60, hands: false, after: ['p3'] },
      { id: 'p5', day: 'prev', name: '炒菜脯、炒酸菜（一次炒 3 天份，平均每天）', mins: 10, hands: true },
      { id: 'p6', day: 'prev', name: '滷蛋冰起來、洗鍋', mins: 15, hands: true, after: ['p4'] },
      { id: 'd1', name: '3 台電子鍋一起煮飯（煮＋燜）', cap: 105, batchMins: 55, hands: false, note: '米前一晚泡好，起床直接按下去' },
      { id: 'd2', name: '油條剪段、配料裝盒', mins: 20, hands: true },
      { id: 'd3', name: '拌飯、裝保溫桶、量溫度', mins: 10, hands: true, after: ['d1', 'd2'] },
      { id: 'd4', name: '裝車', mins: 10, hands: true, after: ['d3'] },
      { id: 'd5', name: '出門、騎到攤位', mins: 15, hands: true, after: ['d4'] },
      { id: 'd6', name: '擺攤、試包第一顆', mins: 15, hands: true, after: ['d5'] },
      { id: 's1', during: 'sell', name: '現點現包', note: '每顆約 1 分鐘；尖峰 07:00–08:00 約占全天四成' },
      { id: 's2', during: 'sell', name: '10:00 停止接單', note: '剩下的飯不留到隔天' },
      { id: 'a1', day: 'after', name: '收攤、裝車回家', mins: 20, hands: true },
      { id: 'a2', day: 'after', name: '洗電子鍋內鍋、保溫桶、攤車', mins: 40, hands: true, after: ['a1'] },
      { id: 'a3', day: 'after', name: '記帳、採購（平均每天）', mins: 30, hands: true, after: ['a2'] },
    ],
  },
  capacity: { ok: true, text: '一顆約 1 分鐘，一小時最多約 60 顆。基準情境一天 90 顆、尖峰一小時約 36 顆，一個人來得及，但會排隊 3–5 分鐘。3 台 20 人份電子鍋一輪約 105 顆份的飯，基準備 100 顆夠用；樂觀情境 140 顆要煮第二輪（要多一台保溫桶，或請人支援）。' },
  stock: ['米：30kg 一包，基準用量約一週半用完，一次買一包，保留 3 天安全量。', '肉鬆、調味料：久放，兩週買一次。', '油條：每天早上取貨或前一天傍晚訂，不囤。', '蛋：每 2–3 天買一盤，冷藏。', '菜脯、酸菜：一次炒 2–3 天份，冷藏，不要超過 3 天。', '剩下的飯：低於 60°C 超過 2 小時就丟，不要隔天再賣。', '剩的滷蛋：冷藏，隔天優先用；第三天丟。'],
  recipe: {
    name: '傳統飯糰（商用，初始試作配方）', base: 10, cap: 35, portionG: 180,
    spec: { portion: '每顆熟飯 170–190g＋配料約 45g', batch: '一台 20 人份電子鍋一次約 35 顆份（約 1.6kg 生米）', containers: '不鏽鋼雙層保溫飯桶 1 個（約 12 公升）、配料盒 6 格', trialCost: 10 },
    items: [
      { name: '白米', qty: 450, unit: 'g', kind: 'main' }, { name: '圓糯米（泡水 8 小時）', qty: 450, unit: 'g', kind: 'main' }, { name: '水（混煮）', qty: 900, unit: 'ml', kind: 'liquid' },
      { name: '油條', qty: 4, unit: '條', kind: 'main' }, { name: '肉鬆', qty: 150, unit: 'g', kind: 'main' }, { name: '菜脯（炒好）', qty: 100, unit: 'g', kind: 'main' },
      { name: '酸菜（炒好）', qty: 100, unit: 'g', kind: 'main' }, { name: '滷蛋', qty: 5, unit: '顆', kind: 'main' }, { name: '醬油膏', qty: 30, unit: 'g', kind: 'sauce' }, { name: '白胡椒、糖（炒配料用）', qty: 10, unit: 'g', kind: 'spice' },
    ],
    steps: ['前一晚：糯米洗淨泡水冷藏 8 小時；白米洗好瀝乾冷藏。', '菜脯泡水 10 分鐘去鹹、擠乾，乾鍋炒香再加少許油、糖、白胡椒；酸菜同樣洗過擠乾再炒。', '蛋冷水下鍋煮 9 分鐘，泡冷水剝殼，滷 30 分鐘後關火浸泡 30 分鐘。', '當天：糯米與白米混合，水量約米重 1 倍，電子鍋正常煮，跳起後燜 10 分鐘。', '飯翻鬆、倒入保溫桶，蓋濕布，溫度保持 60°C 以上。', '包法：保鮮膜上鋪布巾，放 180g 熱飯壓平 → 油條 → 菜脯 → 酸菜 → 肉鬆 → 半顆滷蛋，捲起捏緊成橢圓。'],
    safety: ['飯在保溫桶要 60°C 以上；開賣前與之後每小時量一次。', '配料放保冷箱，建議 7°C 以下。', '戴不透水手套、口罩；手不能同時碰錢和食物，收錢用行動支付或零錢盒自取。', '保溫桶低於 60°C 就算室溫：2 小時內賣完，剩的丟掉。', '滷蛋冷藏，2 天內用完。'],
    fail: ['飯太濕：糯米泡水後水量要減，先用 1:1 試。', '飯太乾捏不緊：飯太冷或燜不夠。', '油條軟掉：油條要當天的，最後才放到飯上。', '包得慢：先練到一顆 1 分鐘再開賣。'],
    qc: ['每顆熟飯 170–190g（用電子秤抽查）。', '切開看：配料居中，不漏餡。', '出餐時飯還溫熱。'],
    small: '第一次只做 10 顆（約 900g 生米），用家裡電子鍋就好，請家人試吃、記錄每顆捏多久、成本多少。第二次做 30 顆。',
  },
  makeBuy: [{
    item: '配料要自己做還是買現成',
    options: [
      { way: '滷蛋自己滷', cost: '約 2.9 元/半顆', hours: '前一晚約 40 分鐘', note: '便宜、味道可以做出特色', tag: 'est' },
      { way: '買現成滷蛋', cost: '約 4–5 元/半顆', hours: '0', note: '每顆多 1–2 元；一天 50 顆多花 50–100 元，省 40 分鐘', tag: 'tbd' },
      { way: '油條自己炸', cost: '較低', hours: '每天 1 小時以上', note: '要炸鍋、油煙處理，不建議', tag: 'est' },
      { way: '油條向油條店訂', cost: '約 4 元/顆', hours: '取貨 10 分鐘', note: '建議', tag: 'est' },
      { way: '菜脯、酸菜自己炒', cost: '約 1.8 元/顆', hours: '前一晚約 25 分鐘', note: '一次炒 2–3 天份，攤到每天約 10 分鐘', tag: 'tbd' },
    ],
    pick: '油條一定買現成；滷蛋與菜脯、酸菜先自己做（每天省約 100 元），等每天賣到 100 顆以上、時間不夠時，再改買現成滷蛋。',
  }],
  suppliers: [
    { name: '好市多 高雄店（肉鬆、調味料）', kind: '量販（零售價，已查到肉鬆 1kg 399 元）', items: '肉鬆、醬油膏、手套、保鮮膜', url: 'https://www.costco.com.tw/p/1834', tag: 'ok' },
    { name: '鳳山在地米行', kind: '米行（30kg 營業用米、圓糯米）', items: '請米行報 30kg 白米、圓糯米價格與是否送貨', tag: 'tbd' },
    { name: '五福市場／鳳山第一市場 蛋行', kind: '蛋行', items: '雞蛋整盤價、是否可每 2–3 天送', tag: 'tbd' },
    { name: '鳳山早餐油條店', kind: '油條批發', items: '每天固定 40 條的批發價、幾點可取', tag: 'tbd' },
    { name: '市場南北貨行', kind: '南北貨', items: '菜脯碎、酸菜、白胡椒', tag: 'tbd' },
    { name: '高雄包材行', kind: '包材', items: 'PE 包裝膜（9 吋）、小提袋', url: 'https://tw.bid.yahoo.com/item/100378357513/index.md', tag: 'ok' },
  ],
  inquiry: {
    list: ['米行：30kg 白米、圓糯米多少？送不送到鳳山？', '油條店：每天 40 條，批發價多少？幾點可以拿？', '蛋行：一盤 30 顆多少？每週 3 盤可以送嗎？', '南北貨：菜脯碎、酸菜一台斤多少？', '市場管委會：早上能不能加賣飯糰？租金和押金？'],
    script: '老闆你好，我在五福市場有擺滷味攤，想在早上加賣飯糰，一天大約要 ○○。想問 ○○ 的批發價是多少？最少要叫多少？可以送到攤位嗎？如果固定叫，價格能不能再算好一點？',
  },
  market: {
    summary: '鳳山傳統飯糰行情 35–50 元，熱門店集中在學校、市場周邊，開店時間 05:30–06:40、10:00–11:00 收。既有老店份量大、有排隊，新攤要靠位置和熟客；建議先在自己的五福市場攤位早市加賣測試。',
    competitors: [
      { name: '鳳西飯糰', addr: '鳳山光華東路（鳳西國小旁）', hours: '06:40–10:00', price: '正常 35／大顆 50' },
      { name: '啊3飯糰 五權二店', addr: '鳳山五權路80號', hours: '06:00–11:00', price: '葷 35／小枕頭 60' },
      { name: '赤山飯丸', addr: '鳳山文衡路218號', hours: '05:30–10:30', price: '小 30／大 40（2020 資料）' },
      { name: '鄭太太飯糰', addr: '鳳山文衡路114號', hours: '05:30–10:30', price: '均消約 70' },
      { name: '食尚飯糰 青年店', addr: '鳳山青年路二段211號', hours: '05:30–12:30', price: '均消約 100' },
    ],
    modes: [
      { mode: '自己的五福市場攤位早市加賣', fit: '最推薦先試', note: '不用新租金，有現成客人；要先問管委會能否加品項。' },
      { mode: '傳統市場另租攤位', fit: '可以', note: '人流穩定，租金與押金要問。' },
      { mode: '學校旁騎樓', fit: '可以，但要找屋主', note: '學生多、尖峰集中；不能占用道路。' },
      { mode: '預訂自取（LINE 群）', fit: '搭配用', note: '前一天接單，報廢最低；適合熟客。' },
      { mode: '小型店面', fit: '暫不建議', note: '租金與裝潢太重，等驗證後再說。' },
      { mode: '冷凍飯糰', fit: '不建議', note: '口感落差大、需包裝標示與冷凍設備。' },
    ],
    observe: ['挑兩個平日、一個假日，06:00–09:00 在想擺的位置數人流：每 15 分鐘數一次經過的人和停下來買早餐的人。', '去鳳西、啊3 買一顆，秤重量、看排隊人數、計時一顆包多久。', '記錄附近 200 公尺內有幾家早餐店、賣不賣飯糰。', '不要用 Google 評論數推算銷量。'],
  },
  trial: {
    minCost: 7800, minCostNote: '兩次試作約 900 元＋7 天試賣最差全部賣不掉的食材約 5,900 元＋包材與保溫袋約 1,000 元。先用家裡電子鍋、在自己的攤位賣，不買攤車、不租攤位。',
    steps: [
      { title: '第一次試作', when: '第 1 週', items: ['做 10 顆，家人試吃。', '記錄：每顆熟飯幾克、一顆捏幾分鐘、實際花多少錢。', '確認飯的軟硬、配料比例。'] },
      { title: '試吃與定價', when: '第 1 週', items: ['做 30 顆，送給市場熟客試吃，問「這樣一顆你願意付 35、40 還是 45？」', '記錄回答，至少 20 人。'] },
      { title: '7 天試賣', when: '第 2 週', items: ['在自己攤位早市時段加賣，每天備 40 顆。', '每天記：賣幾顆、幾點賣完、剩幾顆、花多少錢、做了多久。', '賣完的時間比數量更重要：09:00 前賣完就加量。'] },
      { title: '14 天改善', when: '第 3–4 週', items: ['依 7 天資料調整備貨量（系統會自動建議）。', '試加價 5 元或加蛋版，看銷量變化。', '決定要不要買營業用電子鍋。'] },
      { title: '30 天評估', when: '第 5–6 週', items: ['看「實際 vs 預估」：每小時收入有沒有超過最低工資時薪（2027 年 205 元）。', '決定正式擺攤、繼續兼賣、或停止。'] },
    ],
    up: ['連續 5 天在 09:00 前賣完。', '剩貨率低於 10%。', '每小時收入超過最低工資時薪（2027 年 205 元）。'],
    down: ['連續 3 天剩超過 30%。', '10:00 才賣一半。'],
    stop: ['30 天平均每天賣不到 30 顆。', '扣掉食材後每小時收入低於 120 元，且加價、換位置都試過。', '身體撐不住凌晨起床。'],
  },
  risks: [
    { name: '起床太早', level: '高', text: '標準配置要約 04:00 起床，只有 2 台電子鍋要再早將近一小時；長期睡眠不足是最大風險。' },
    { name: '銷量不確定', level: '高', text: '沒有實際人流資料；新攤前幾個月通常只有預估的六到九成。' },
    { name: '自己的時薪偏低', level: '中', text: '一個人做，一天工作超過 8 小時；賣不到每天約 120 顆，等於時薪低於基本工資。' },
    { name: '熟飯報廢', level: '中', text: '飯當天要丟，多備的份數直接是損失。' },
    { name: '攤位合法性', level: '中', text: '不能在路邊自己擺；要有合法攤位。' },
  ],
};


// 經營模式比較（P1-07）與自動改善方案（P2-12）：用 patch 改模型，由引擎重算
const addOn = {
  removeFixed: ['攤位租金', '機車油資', '意外責任險（攤）'],
  ownEquip: ['二手攤車（含玻璃罩）', '瓦斯爐＋鍋（滷蛋、炒配料）', '折疊桌、遮陽傘'],
  removeStartup: ['攤位押金（可退）', '價目表、招牌'],
  removeTasks: ['d5'],
  set: { sellShared: true, 'tax.existingMonthly': 100000, existingWork: [{ name: '原本滷味攤黃昏市場（時間待確認）', from: '15:00', to: '19:30' }], 'schedOpt.prevFrom': '20:00' },
};
export const onigiriModes = [
  { key: 'A', name: '現有滷味攤早市加賣', patch: addOn, note: '不用新租金、攤車；營業時間本來就在攤位，只多算出餐時間。銷量沿用獨立擺攤的估計，沒有加高。', tbd: ['市場管委會是否允許加賣飯糰', '早市時段能不能多一個人手／是否影響滷味出餐', '原本攤位營業額是否已超過起徵點（已保守假設超過，加賣部分課 1%）', '黃昏市場收攤時間（以 19:30 估）'] },
  { key: 'B', name: '借用既有設備與廚房', patch: null, note: '和 A 共用：電子鍋、瓦斯爐、冰箱用家裡現有的；若要借別人的營業廚房，租金與時段沒有資料，未計算。', tbd: ['可借用的廚房與費用'] },
  { key: 'C', name: '預訂自取（LINE 熟客群）', patch: { ...addOn, set: { ...addOn.set, policy: { mode: 'order' } }, mulSold: 0.5 }, note: '前一天接單，做多少賣多少，不報廢；但只有熟客會預訂，銷量先抓獨立擺攤的一半。', tbd: ['熟客群人數與預訂率'] },
  { key: 'D', name: '短期試賣（2–4 週）', patch: null, note: '見「試賣停損」：在自家攤位每天 40 顆、不買設備，最多約 NT$7,800。', tbd: [] },
  { key: 'E', name: '獨立租攤（目前研究的主方案）', patch: {}, note: '租攤位、買二手攤車、全部自己來。', tbd: ['攤位地點、租金、押金'] },
  { key: 'F', name: '小型店面', patch: null, note: '租金與裝潢太重，沒有鳳山店面租金資料，不計算；等加賣或擺攤驗證後再研究。', tbd: ['店面租金'] },
];
export const onigiriPlans = [
  { key: 'addon', name: '現有攤位加賣', patch: addOn, why: '最低資金、最少新增工時' },
  { key: 'min', name: '最低資金（2 台電子鍋）', patch: { set: { equipTier: 'min', 'tasks.6.cap': 70, 'tasks.6.name': '2 台電子鍋煮飯（煮＋燜，分兩輪）' } }, why: '少買一台電子鍋與保溫設備，但要多煮一輪' },
  { key: 'lazy', name: '最省工（滷蛋買現成）', patch: { removeTasks: ['p3', 'p4', 'p6'], set: { 'product.ingredients.6.packPrice': 270, 'product.ingredients.6.name': '現成滷蛋（向滷味批發買）' } }, why: '前一晚少 1 小時；每半顆約多 1.8 元【待確認】' },
  { key: 'price', name: '加價到 45 元（銷量少 10%）', patch: { set: { 'product.price': 45 }, mulSold: 0.9 }, why: '同業 35–50 元；銷量下降 10% 是保守假設，要試賣驗證' },
];

// 研究後重新檢查（建置時由引擎結果填入數字）
export function onigiriChecks(a) {
  const b = a.sc.base;
  return [
    { q: '食材價格合不合理', ok: true, result: `肉鬆用好市多零售價（偏高、保守）；白米、糯米、菜脯、酸菜批發價未查到，用推估並標【待確認】。每顆食材 ${a.unit.food.toFixed(1)} 元，低於零售試算的 38 元（那份用 150g 生米、20g 肉鬆，份量大很多）。` },
    { q: '售價符不符合市場', ok: true, result: '鳳山同類 35–50 元，40 元在中間。' },
    { q: '銷量有沒有高估', ok: b.sold <= 100, result: `基準每天 ${b.sold} 顆，一小時尖峰約 ${Math.round(b.sold * 0.4)} 顆；老店有排隊，但新攤要時間累積熟客，前 3 個月已打折計算。` },
    { q: '成本有沒有漏算', ok: true, result: '已含食材耗損、未售出報廢、包材、水電瓦斯、租金、油資、雜支、保險、設備折舊；營業稅依每月營業額自動算（未達 10 萬免稅，待國稅局確認）。' },
    { q: '自己的人工有沒有算', ok: b.trueProfit >= 0, result: `每天動手 ${a.sched.workHours.toFixed(1)} 小時、總占用 ${a.sched.occupiedHours.toFixed(1)} 小時；以 205 元時薪計，基準情境扣完自己薪水每月 ${E_money(b.monthTrue)}。` },
    { q: '備料時間合不合理', ok: !a.sched.tooEarly, result: `${a.sched.wake} 起床、${a.sched.finish} 下班；煮飯等待分開列：要在場的算占用時間，可離開的不算。` },
    { q: '設備容量夠不夠', ok: true, result: '3 台 20 人份電子鍋一輪約 105 顆份，基準 100 顆夠；樂觀情境要煮第二輪。' },
    { q: '現金流安不安全', ok: a.sc.bad.month >= 0, result: `慘淡情境每月 ${E_money(a.sc.bad.month)}；週轉金建議留 ${E_money(a.workingCapital)}。` },
    { q: '法規與食安', ok: false, result: '要有合法攤位、健康檢查、食品業者登錄；稅籍與起徵點要打國稅局確認。' },
  ];
}
let E_money = x => x;
export const setMoney = f => { E_money = f; };
