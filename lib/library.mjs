// 共用研究資料庫（每筆：來源、查詢日、可信度、有效期限）。
// 快速評估直接沿用沒過期的資料；過期或地區/規格不符才重新查。
// 同步到資料庫：node tools/lib-sql.mjs > x.sql（寫進 sl_lib，網站「共用資料」頁可看）
import { SRC } from '../cases/common.mjs';
const D = '2026-12-04';
const add = (d, days) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + days); return t.toISOString().slice(0, 10); };
const P = 90, Y = 365; // 食材價格 90 天、設備 180 天、法規與工資一年

export const LIB = [
  // 人工、稅、能源、租金
  { k: 'wage.min', cat: 'wage', name: '最低工資時薪', data: { table: [['2026-01-01', 196], ['2027-01-01', 205]] }, src: SRC.wage, conf: '高', tag: 'ok', checked: D, until: '2027-12-31' },
  { k: 'tax.small', cat: 'legal', name: '小規模營業人營業稅', data: { threshold: 100000, invoiceAt: 200000, rate: 0.01 }, src: SRC.tax, conf: '中', tag: 'ok', checked: D, until: add(D, Y) },
  { k: 'rent.stall.fengshan', cat: 'rent', name: '鳳山市場攤位租金', data: { amount: 6000, deposit: 6000 }, src: null, conf: '低', tag: 'tbd', note: '沒有公開資料，待管委會報價', checked: D, until: add(D, P) },
  { k: 'energy.steam', cat: 'energy', name: '瓦斯蒸煮能源（每籠）', data: { perUnit: 1.4 }, src: null, conf: '低', tag: 'est', checked: D, until: add(D, P) },
  { k: 'energy.rice', cat: 'energy', name: '電子鍋煮飯電費（每顆飯糰）', data: { perUnit: 0.4 }, src: null, conf: '低', tag: 'est', checked: D, until: add(D, P) },
  { k: 'fixed.misc', cat: 'rent', name: '攤販雜支（油資、網路、清潔、保險）', data: { items: [['機車油資', 600, 'est'], ['手機網路、雜支', 600, 'est'], ['清潔用品、手套', 400, 'est'], ['意外責任險（攤）', 300, 'tbd']] }, conf: '低', tag: 'est', checked: D, until: add(D, P) },
  // 食材
  { k: 'ing.rice', cat: 'ingredient', name: '白米（蓬萊）30kg', data: { pack: { qty: 30, unit: 'kg' }, packPrice: 1400 }, src: SRC.moa, conf: '中', tag: 'est', checked: D, until: add(D, P) },
  { k: 'ing.glutinous', cat: 'ingredient', name: '圓糯米 30kg', data: { pack: { qty: 30, unit: 'kg' }, packPrice: 1800 }, src: null, conf: '低', tag: 'tbd', checked: D, until: add(D, P) },
  { k: 'ing.egg', cat: 'ingredient', name: '雞蛋 30 顆', data: { pack: { qty: 30, unit: '顆' }, packPrice: 165 }, src: SRC.moa, conf: '中', tag: 'est', checked: D, until: add(D, 30) },
  { k: 'ing.floss', cat: 'ingredient', name: '肉鬆 1kg（好市多）', data: { pack: { qty: 1, unit: 'kg' }, packPrice: 399 }, src: { title: '好市多 台畜肉鬆 1kg', url: 'https://www.costco.com.tw/p/1834' }, conf: '高（零售）', tag: 'ok', checked: D, until: add(D, P) },
  { k: 'ing.youtiao', cat: 'ingredient', name: '油條（批發）', data: { pack: { qty: 1, unit: '條' }, packPrice: 10 }, src: null, conf: '低', tag: 'est', checked: D, until: add(D, P) },
  { k: 'ing.pork.mince', cat: 'ingredient', name: '豬絞肉 1 台斤', data: { pack: { qty: 1, unit: '台斤' }, packPrice: 110 }, src: SRC.pork, conf: '低', tag: 'tbd', checked: D, until: add(D, 30) },
  { k: 'ing.cabbage', cat: 'ingredient', name: '高麗菜 1 台斤', data: { pack: { qty: 1, unit: '台斤' }, packPrice: 30 }, src: null, conf: '低', tag: 'tbd', note: '菜價波動大', checked: D, until: add(D, 14) },
  { k: 'ing.dumpling.frozen', cat: 'ingredient', name: '冷凍蒸餃（批發）50 顆', data: { pack: { qty: 50, unit: '顆' }, packPrice: 140 }, src: { title: '好市多 奇美冷凍水餃（零售參考）', url: 'https://www.costco.com.tw/p/131705' }, conf: '低', tag: 'tbd', checked: D, until: add(D, P) },
  { k: 'ing.wrapper', cat: 'ingredient', name: '餃子皮 1 台斤（約 66 片）', data: { pack: { qty: 1, unit: '台斤' }, packPrice: 50 }, src: null, conf: '低', tag: 'tbd', checked: D, until: add(D, P) },
  { k: 'ing.soysauce.paste', cat: 'ingredient', name: '醬油膏、滷汁、油等調味 1kg', data: { pack: { qty: 1, unit: 'kg' }, packPrice: 120 }, src: null, conf: '低', tag: 'est', checked: D, until: add(D, P) },
  // 包材
  { k: 'pkg.pe.film', cat: 'packaging', name: 'PE 包裝膜 9 吋 235 張', data: { packQty: 235, packPrice: 78 }, src: { title: 'Yahoo 拍賣 PE 膜', url: 'https://tw.bid.yahoo.com/item/100378357513/index.md' }, conf: '中', tag: 'ok', checked: D, until: add(D, 180) },
  { k: 'pkg.bag.small', cat: 'packaging', name: '小提袋 1000 入', data: { packQty: 1000, packPrice: 300 }, src: null, conf: '低', tag: 'est', checked: D, until: add(D, 180) },
  { k: 'pkg.box.paper', cat: 'packaging', name: '外帶紙盒 100 入', data: { packQty: 100, packPrice: 250 }, src: null, conf: '低', tag: 'tbd', checked: D, until: add(D, 180) },
  // 設備與產能
  { k: 'eq.ricecooker.20', cat: 'equipment', name: '營業用電子鍋 20 人份', data: { price: 3860, lifeMonths: 36, capacity: '一次約 35 顆飯糰份', batchMins: 55 }, src: { title: 'Yahoo 購物 尚朋堂 SC-3600', url: 'https://tw.buy.yahoo.com/category/40028818?sort=-price' }, conf: '高', tag: 'ok', checked: D, until: add(D, 180) },
  { k: 'eq.steamer.30', cat: 'equipment', name: '30cm 三層不鏽鋼蒸鍋', data: { price: 1488, lifeMonths: 36, capacity: '一次 3 籠，冷凍蒸 12–15 分鐘' }, src: { title: 'momo 常隆 316 三層蒸鍋', url: 'https://www.momoshop.com.tw/product/11426615' }, conf: '高', tag: 'ok', checked: D, until: add(D, 180) },
  { k: 'eq.cart.used', cat: 'equipment', name: '二手攤車', data: { price: 12000, lifeMonths: 60 }, src: null, conf: '低', tag: 'tbd', checked: D, until: add(D, 180) },
  { k: 'eq.burner', cat: 'equipment', name: '雙口快速爐＋20kg 瓦斯桶', data: { price: 4500, lifeMonths: 60 }, src: null, conf: '低', tag: 'est', checked: D, until: add(D, 180) },
  { k: 'eq.thermo', cat: 'equipment', name: '探針溫度計', data: { price: 300, lifeMonths: 36 }, src: null, conf: '中', tag: 'est', checked: D, until: add(D, 180) },
  { k: 'cap.wrap.onigiri', cat: 'capacity', name: '手捏飯糰速度', data: { perOrderMins: 1 }, src: null, conf: '低', tag: 'est', note: '熟手約 1 分鐘一顆，需試作實測', checked: D, until: add(D, Y) },
  { k: 'cap.steam.dumpling', cat: 'capacity', name: '兩組三層蒸鍋出餐量', data: { sellCapPerHour: 24 }, src: null, conf: '中', tag: 'est', checked: D, until: add(D, Y) },
  // 供應商
  { k: 'sup.chimei', cat: 'supplier', name: '奇美食品', data: { addr: '高雄市湖內區中山路2段51號', phone: '0800-783-703', items: '冷凍水餃、點心（業務用待詢）' }, src: { title: '好市多奇美水餃頁', url: 'https://www.costco.com.tw/p/131705' }, conf: '中', tag: 'ok', checked: D, until: add(D, Y) },
  { k: 'sup.liangxiang', cat: 'supplier', name: '良香食品（冷凍點心批發）', data: { addr: '高雄市仁武區大春街86巷28號', phone: '07-3735790', items: '冷凍包子饅頭、點心，可配送' }, src: { title: '良香食品官網', url: 'https://www.food-lx.com/' }, conf: '中', tag: 'ok', checked: D, until: add(D, Y) },
  { k: 'sup.jinding', cat: 'supplier', name: '今鼎手工水餃', data: { addr: '高雄市鳳山區五甲二路512號', phone: '07-8215899', items: '手工冷凍水餃' }, src: { title: '食尚玩家 今鼎', url: 'https://supertaste.tvbs.com.tw/food/359073' }, conf: '中', tag: 'ok', checked: D, until: add(D, Y) },
  // 法規
  { k: 'legal.vendor.kcg', cat: 'legal', name: '高雄市攤販集中場管理', data: { rule: '攤販須登記並加入管委會；路邊擺攤會被罰' }, src: SRC.kcgVendor, conf: '高', tag: 'ok', checked: D, until: add(D, Y) },
  { k: 'legal.fda.register', cat: 'legal', name: '食品業者登錄', data: { rule: '有稅籍或攤位許可的攤販應登錄' }, src: SRC.fda, conf: '高', tag: 'ok', checked: D, until: add(D, Y) },
  { k: 'legal.ghp', cat: 'legal', name: '食品良好衛生規範（熱藏 60°C、室溫 2 小時）', data: { hot: 60, roomHours: 2 }, src: SRC.ghp, conf: '高', tag: 'ok', checked: D, until: add(D, Y) },
  // 常見製程
  { k: 'proc.onigiri', cat: 'process', name: '傳統飯糰製程', data: { steps: ['前一晚泡糯米、滷蛋、炒配料', '凌晨煮飯 55 分鐘', '保溫桶 60°C 以上', '現點現包'] }, conf: '中', tag: 'est', checked: D, until: add(D, Y) },
  { k: 'proc.steam.frozen', cat: 'process', name: '冷凍點心蒸製', data: { steps: ['冷凍直接蒸 12–15 分鐘', '中心溫度 75°C', '蒸好室溫 2 小時內賣完'] }, conf: '中', tag: 'est', checked: D, until: add(D, Y) },
];
export const lib = k => { const x = LIB.find(e => e.k === k); if (!x) throw new Error('共用資料庫沒有 ' + k); return x; };
export const fresh = (k, today = D) => lib(k).until >= today;
