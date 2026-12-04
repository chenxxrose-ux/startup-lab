// 小本創業研究室：確定性計算引擎 v2
// 所有金額、份量、時間都由這裡算；研究資料只提供「輸入」，不直接寫結果。
// 前端與測試都跑這支程式；verify() 用第二套公式驗算。

// ---------- 單位換算 ----------
const MASS = { g: 1, 公克: 1, kg: 1000, 公斤: 1000, 台斤: 600, 斤: 600, 兩: 37.5, 磅: 453.6 };
const VOL = { ml: 1, 毫升: 1, l: 1000, L: 1000, 公升: 1000 };
const COUNT = { 顆: 1, 個: 1, 張: 1, 份: 1, 條: 1, 片: 1, 粒: 1, 支: 1, 入: 1, 籠: 1, 盒: 1 };

export function toBase(qty, unit) {
  if (unit in MASS) return { v: qty * MASS[unit], dim: 'g' };
  if (unit in VOL) return { v: qty * VOL[unit], dim: 'ml' };
  if (unit in COUNT) return { v: qty * COUNT[unit], dim: 'pc' };
  throw new Error('不認得的單位：' + unit);
}
export function fromBase(v, dim, unit) {
  const t = dim === 'g' ? MASS : dim === 'ml' ? VOL : COUNT;
  if (!(unit in t)) throw new Error(`單位 ${unit} 和 ${dim} 不相容`);
  return v / t[unit];
}
export function prettyQty(v, dim) {
  if (dim === 'g') return v >= 1000 ? `${round(v / 1000, 1)} 公斤` : `${Math.round(v)} 公克`;
  if (dim === 'ml') return v >= 1000 ? `${round(v / 1000, 1)} 公升` : `${Math.round(v)} 毫升`;
  return `${Math.ceil(v - 1e-9)} 個`;
}
export const round = (x, d = 0) => { const m = 10 ** d; return Math.round(x * m) / m; };
export const money = x => {
  if (x == null || !isFinite(x)) return '—';
  const a = Math.abs(x), r = a >= 10000 ? Math.round(a / 10) * 10 : Math.round(a);
  return (x < 0 ? '−' : '') + 'NT$' + r.toLocaleString('en-US');
};
const sum = a => a.reduce((x, y) => x + y, 0);
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- 人工與稅（依日期） ----------
// 最低工資：115 年 196 元；116-01-01 起 205 元（勞動部 2026-09-24 公告，陳報行政院核定）
export const WAGE_TABLE = [['2026-01-01', 196], ['2027-01-01', 205]];
export function wageFor(date) {
  let w = WAGE_TABLE[0][1];
  for (const [d, v] of WAGE_TABLE) if ((date || '2027-01-01') >= d) w = v;
  return w;
}
// 小規模營業人：2025-01-01 起銷售貨物（含一般飲食業）起徵點每月 10 萬；未達 20 萬查定 1%；超過 20 萬原則使用統一發票（5%）
export const TAX = { threshold: 100000, invoiceAt: 200000, small: 0.01, vat: 0.05 };
export function taxMonthly(revenueMonth, t = {}) {
  const th = t.threshold ?? TAX.threshold, inv = t.invoiceAt ?? TAX.invoiceAt;
  const base = revenueMonth + (t.existingMonthly || 0);              // 加賣：要跟原本攤位營業額合併判斷
  if (base < th) return 0;
  const rate = base > inv && !t.exemptInvoice ? (t.vatRate ?? TAX.vat) / 1.05 : TAX.small; // 含稅售價→銷項稅
  return revenueMonth * rate;
}

// ---------- 食材單份成本 ----------
// ing: { name, pack:{qty,unit}, packPrice, yield, use:{qty,unit}, loss, perPiece, storable(未製作前可保存), spoil(保存期間損耗率) }
export function ingredientCost(ing) {
  const pack = toBase(ing.pack.qty, ing.pack.unit);
  const use = toBase(ing.use.qty, ing.use.unit);
  const y = ing.yield ?? 1;
  if (pack.dim !== use.dim && !(ing.perPiece)) throw new Error(`${ing.name}：進貨單位和用量單位不同類，需設定 perPiece`);
  if (!(ing.packPrice >= 0)) throw new Error(`${ing.name}：缺進貨價`);
  const useBase = pack.dim === use.dim ? use.v : use.v * ing.perPiece;
  const usable = pack.v * y;
  const raw = useBase / y;
  const rawWithLoss = raw / (1 - (ing.loss || 0)) / (1 - (ing.spoil || 0));
  const cost = rawWithLoss / pack.v * ing.packPrice;
  return { name: ing.name, dim: pack.dim, usable, raw, rawWithLoss, cost, servingsPerPack: usable * (1 - (ing.loss || 0)) / useBase };
}

// ---------- 單份成本 ----------
export function unitCost(p) {
  const ing = p.ingredients.map(ingredientCost);
  const pkg = (p.packaging || []).map(x => ({ name: x.name, cost: x.packPrice / x.packQty * (x.perUnit ?? 1) }));
  const food = sum(ing.map(x => x.cost));
  const pack = sum(pkg.map(x => x.cost));
  const energy = p.energyPerUnit || 0;           // 每「製作」一份的水電瓦斯（批次蒸煮攤到每份）
  return { ing, pkg, food, pack, energy, total: food + pack + energy, margin: p.price - (food + pack + energy) };
}

// ---------- 備貨策略 ----------
// fixed：每天固定備 n 份；buffer：賣出 ×(1+b)；ratio：固定剩貨比例 r；order：接單後做（不剩）；stock：原料可保存、現場現做（只留少量做好的）
export const POLICIES = [['buffer', '依銷量多備'], ['fixed', '固定備貨量'], ['ratio', '固定剩貨比例'], ['order', '接單後製作'], ['stock', '原料可保存、現點現做']];
export function prepFor(m, sold, pol = m.policy || {}) {
  const k = pol.mode || 'buffer';
  if (k === 'fixed') return Math.max(pol.n ?? m.scenarios.base.prep, 0);
  if (k === 'ratio') return Math.ceil(sold / (1 - (pol.r ?? 0.1)) - 1e-9);
  if (k === 'order') return sold;
  if (k === 'stock') return sold + Math.min(sold, pol.keep ?? 3);
  const b = pol.b ?? Math.max(0, m.scenarios.base.prep / Math.max(1, m.scenarios.base.sold) - 1);
  return Math.ceil(sold * (1 + b) - 1e-9);
}

// ---------- 每日帳 ----------
// 已製作沒賣掉的：食材＋能源全損；包材只算賣出的；可保存原料的損耗已含在 spoil。
export function dayEcon(m, sold, prep) {
  const u = m._u || unitCost(m.product);
  prep = Math.max(0, prep); sold = Math.max(0, Math.min(sold, prep));
  const unsold = prep - sold;
  const revenue = sold * m.product.price;
  const foodCost = prep * (u.food + u.energy);
  const packCost = sold * u.pack;
  const fixedDay = m.fixedMonthly_total / m.daysPerMonth + (m.energyPerDay || 0);
  const taxDay = taxMonthly(revenue * m.daysPerMonth, m.tax) / m.daysPerMonth;
  const cashCost = foodCost + packCost + fixedDay + taxDay;
  const takeHome = revenue - cashCost;                 // 現金所得（未扣折舊、未扣自己薪水）
  const depDay = m.depMonthly / m.daysPerMonth;
  const s = schedFor(m, prep, sold);
  const hours = s.workHours, occ = s.occupiedHours;
  const ownWage = hours * m.wagePerHour;
  const operating = takeHome - depDay;                 // 經營所得
  const trueProfit = operating - ownWage;              // 經濟利潤（扣合理勞動報酬）
  return { sold, prep, unsold, revenue, foodCost, packCost, fixedDay, taxDay, cashCost, wasteCost: unsold * (u.food + u.energy), takeHome, depDay, operating, ownWage, trueProfit, hours, occ, perHour: operating / hours, perHourOcc: operating / occ, sched: s };
}
function schedFor(m, prep, sold) {
  m._sc = m._sc || new Map();
  const k = prep + '/' + sold;
  if (!m._sc.has(k)) m._sc.set(k, schedule(m.tasks || [], prep, m.openTime, m.closeTime, { ...m.schedOpt, sold, existing: m.existingWork, sellShared: m.sellShared, perOrderMins: m.limits?.perOrderMins }));
  return m._sc.get(k);
}

// ---------- 模型整理 ----------
export function buildModel(p) {
  const m = clone(p);
  Object.defineProperty(m, '__raw', { value: p, enumerable: false, writable: true });
  m._u = unitCost(m.product);
  m.daysPerMonth = m.daysPerMonth ?? 26;
  m.wagePerHour = m.targetWage || wageFor(m.startDate);
  m.livingDraw = m.livingDraw ?? 20000;
  m.fixedMonthly_total = sum((m.fixedMonthly || []).map(x => x.amount));
  const eq = (m.equipment || []).filter(x => x.tier === undefined || x.tier.includes(m.equipTier || 'std'));
  m._equip = eq;
  m.equipTotal = sum(eq.map(x => (x.owned ? 0 : x.price)));
  m.depMonthly = sum(eq.map(x => (x.owned ? 0 : x.price / (x.lifeMonths || 36))));
  const so = m.startupOther || [];
  m.deposit = sum(so.filter(x => x.refund).map(x => x.amount));
  m.startupOther = sum(so.filter(x => !x.refund).map(x => x.amount));
  m.sched = schedFor(m, m.prepFor ?? m.scenarios?.base?.prep ?? 0, m.scenarios?.base?.sold ?? 0);
  m.hoursPerDay = m.sched.workHours;
  return m;
}
// 研究資料裡的「方案修補」：{ set:{路徑:值}, removeFixed:[名稱], removeTasks:[id], ownEquip:[名稱], removeEquip:[名稱], removeStartup:[名稱], fixed:[{name,amount}] , mulSold }
export function applyPatch(p, patch = {}) {
  const m = clone(p);
  for (const [path, v] of Object.entries(patch.set || {})) { const ks = path.split('.'); let o = m; ks.slice(0, -1).forEach(k => { o[k] = o[k] ?? {}; o = o[k]; }); o[ks.at(-1)] = v; }
  if (patch.removeFixed) m.fixedMonthly = (m.fixedMonthly || []).filter(x => !patch.removeFixed.includes(x.name));
  if (patch.fixed) m.fixedMonthly = [...(m.fixedMonthly || []), ...patch.fixed];
  if (patch.removeTasks) m.tasks = (m.tasks || []).filter(x => !patch.removeTasks.includes(x.id)).map(x => ({ ...x, after: (x.after || []).filter(a => !patch.removeTasks.includes(a)) }));
  if (patch.tasks) m.tasks = [...(m.tasks || []), ...patch.tasks];
  if (patch.ownEquip) m.equipment = (m.equipment || []).map(x => patch.ownEquip.includes(x.name) ? { ...x, owned: true } : x);
  if (patch.removeEquip) m.equipment = (m.equipment || []).filter(x => !patch.removeEquip.includes(x.name));
  if (patch.removeStartup) m.startupOther = (m.startupOther || []).filter(x => !patch.removeStartup.includes(x.name));
  if (patch.mulSold) for (const k in m.scenarios) { const s = m.scenarios[k], d = s.prep - s.sold; s.sold = Math.round(s.sold * patch.mulSold); s.prep = s.sold + Math.round(d * patch.mulSold); }
  return m;
}

// ---------- 情境 ----------
export const SCN = [['bad', '慘淡'], ['cons', '保守'], ['base', '基準'], ['good', '樂觀']];
export function scenarios(m) {
  const out = {};
  for (const [k, name] of SCN) {
    const s = m.scenarios[k];
    const d = dayEcon(m, s.sold, s.prep);
    const D = m.daysPerMonth;
    out[k] = { name, ...d, month: d.takeHome * D, monthRevenue: d.revenue * D, monthOperating: d.operating * D, monthTrue: d.trueProfit * D, monthAfterDraw: d.takeHome * D - m.livingDraw, monthHours: d.hours * D, monthOcc: d.occ * D, cash: cashflow(m, s), pay: paybacks(m, s) };
  }
  return out;
}
// 累積現金流（月）。開業前投入：設備＋開辦費＋押金；第 1~3 個月爬坡。draw：每月從生意拿走的錢（生活費或合理薪資）。
export function cashflow(m, s, months = 36, draw = 0) {
  const ramp = m.ramp || [0.6, 0.8, 0.9];
  let cum = -(m.equipTotal + m.startupOther + (m.deposit || 0));
  const rows = [{ month: 0, net: cum, cum }];
  let minCum = cum, payback = null;
  const target = -(m.deposit || 0);                    // 押金可退，回收設備與開辦費即算回本
  for (let i = 1; i <= months; i++) {
    const f = ramp[i - 1] ?? 1;
    const sold = Math.round(s.sold * f), prep = Math.max(sold, Math.round(s.prep * (1 - (1 - f) / 2)));
    const d = dayEcon(m, sold, prep);
    const dr = typeof draw === 'function' ? draw(d) : draw;
    const net = d.takeHome * m.daysPerMonth - dr;
    cum += net;
    rows.push({ month: i, net, cum, sold, prep });
    if (cum < minCum) minCum = cum;
    if (payback === null && cum >= target && net > 0) { const prev = rows[i - 1].cum; payback = i - 1 + (target - prev) / net; }
  }
  const steady = rows[rows.length - 1].net;
  return { rows: rows.slice(0, 13), payback, maxGap: -minCum, steadyMonthly: steady, neverPayback: payback === null };
}
// 三種回收指標
export function paybacks(m, s) {
  return {
    noSalary: cashflow(m, s).payback,
    withLiving: cashflow(m, s, 36, m.livingDraw).payback,
    economic: cashflow(m, s, 36, d => d.ownWage * m.daysPerMonth).payback,
  };
}

// ---------- 損益兩平（逐量搜尋） ----------
export function breakeven(m, pol) {
  const f = (test, max = 2000) => { for (let s = 0; s <= max; s++) { const d = dayEcon(m, s, prepFor(m, s, pol)); if (test(d)) return { sold: s, prep: d.prep, d }; } return null; };
  const cash = f(d => d.takeHome >= 0 && d.sold > 0);
  const operating = f(d => d.operating >= 0 && d.sold > 0);
  const wage = f(d => d.trueProfit >= 0 && d.sold > 0);
  const living = f(d => d.takeHome * m.daysPerMonth >= m.livingDraw && d.sold > 0);
  const chk = x => x && { ...x, ...capacityCheck(m, x.sold, x.d) };
  return { cash: chk(cash), operating: chk(operating), withWage: chk(wage), living: chk(living), policy: pol?.mode || m.policy?.mode || 'buffer' };
}
// 單人與設備產能：尖峰每小時能出幾份；市場上限（研究的樂觀銷量）
export function capacityCheck(m, sold, d) {
  const L = m.limits || {};
  const peakShare = L.peakShare ?? 0.4;
  const handCap = L.perOrderMins ? 60 / L.perOrderMins : Infinity;
  const peakCap = Math.min(handCap, L.sellCapPerHour ?? Infinity);
  const peak = Math.ceil(sold * peakShare);
  const s = d?.sched || schedFor(m, prepFor(m, sold), sold);
  const issues = [];
  if (peak > peakCap) issues.push(`尖峰每小時要出 ${peak} 份，一個人最多約 ${Math.floor(peakCap)} 份`);
  if (L.marketMax && sold > L.marketMax) issues.push(`超過研究的樂觀銷量 ${L.marketMax} 份，沒有證據支持`);
  if (s.tooEarly) issues.push(`要 ${s.wake} 起床`);
  if (s.workHours > (L.maxHours ?? 12)) issues.push(`每天工作 ${round(s.workHours, 1)} 小時`);
  if (s.conflicts?.length) issues.push(...s.conflicts);
  return { peak, peakCap: isFinite(peakCap) ? Math.floor(peakCap) : null, ok: issues.length === 0, issues };
}

// ---------- 工作排程 ----------
// task: { id, name, mins | perUnitMins+fixedMins | cap+batchMins(+fixedMins), hands, attend(等待但人必須在場), after, day:'prev'|'day'|'after', during:'sell' }
// opt: { sold, existing:[{from,to,name}], sellShared, perOrderMins, slow(估計放大倍數), wakeBuffer, sleepHours }
export function schedule(tasks, units, openTime, closeTime, opt = {}) {
  const slow = opt.slow ?? 1;
  const t = tasks.map(x => {
    let mins = x.mins ?? 0;
    if (x.perUnitMins) mins += x.perUnitMins * units;
    if (x.cap) mins = Math.ceil(Math.max(units, 1) / x.cap) * (x.batchMins ?? 0) + (x.fixedMins ?? 0);
    return { ...x, mins: Math.ceil(mins * slow), rounds: x.cap ? Math.ceil(Math.max(units, 1) / x.cap) : null };
  });
  const run = phase => {
    const list = t.filter(x => (x.day || 'day') === phase && !x.during);
    const done = {}, order = [];
    let handFree = 0;
    const pending = [...list];
    let guard = 0;
    while (pending.length && guard++ < 1000) {
      const i = pending.findIndex(x => (x.after || []).every(a => done[a] !== undefined || !list.find(y => y.id === a)));
      if (i < 0) throw new Error('排程有循環相依');
      const x = pending.splice(i, 1)[0];
      const ready = Math.max(0, ...(x.after || []).map(a => done[a] ?? 0));
      const start = x.hands ? Math.max(ready, handFree) : ready;
      const end = start + x.mins;
      if (x.hands) handFree = end;
      done[x.id] = end;
      order.push({ ...x, start, end });
    }
    const span = Math.max(0, ...order.map(x => x.end));
    const hands = sum(order.filter(x => x.hands).map(x => x.mins));
    const attend = sum(order.filter(x => !x.hands && x.attend).map(x => x.mins));
    const free = sum(order.filter(x => !x.hands && !x.attend).map(x => x.mins));
    return { order, span, hands, attend, free };
  };
  const prev = run('prev');
  const day = run('day');
  const open = hm(openTime), close = hm(closeTime);
  const buf = opt.wakeBuffer ?? 15;
  const wake = open - day.span - buf;
  const startPrep = open - day.span;
  const shift = x => ({ ...x, at: startPrep + x.start, to: startPrep + x.end });
  const during = t.filter(x => x.during === 'sell');
  const after = run('after');
  const afterRows = after.order.map(x => ({ ...x, at: close + x.start, to: close + x.end }));
  const finish = close + after.span;
  const sellMins = close - open;
  // 加賣模式：本來就在攤位，營業時間只算多出來的出餐時間
  const sellWork = opt.sellShared ? Math.ceil((opt.sold || 0) * (opt.perOrderMins || 1)) : sellMins;
  const sleepH = opt.sleepHours ?? 7;
  const sleepAt = wake - sleepH * 60 + 1440;
  const prevStart = Math.min(hm(opt.prevFrom || '19:00'), sleepAt - 30 - prev.span);
  const prevEnd = prevStart + prev.span;
  const bed = Math.max(prevEnd + 30, hm(opt.bedEarliest || '20:30'));
  const sleepActual = (wake + 1440 - bed) / 60;
  const todayHands = day.hands + after.hands;
  const workHours = (todayHands + sellWork + prev.hands) / 60;           // 實際動手（含營業）
  const occupiedToday = opt.sellShared ? (day.span + buf + after.span + sellWork) / 60 : (finish - wake) / 60; // 起床到下班整段都被占用
  const occupiedHours = occupiedToday + (prev.hands + prev.attend) / 60;
  // 和現有工作衝突
  const conflicts = [];
  const prevRange = [prevStart, prevEnd], dayRange = [wake, finish];
  let sleepIfAfter = null;
  for (const e of opt.existing || []) {
    const a = hm(e.from), b = hm(e.to);
    const ov = ([x, y]) => Math.max(x, a) < Math.min(y, b);
    if (!opt.sellShared && ov(dayRange)) conflicts.push(`和「${e.name}」(${e.from}–${e.to}) 時間重疊`);
    if (prev.span && (ov(prevRange) || ov([prevRange[0] - 1440, prevRange[1] - 1440]))) {
      // 收攤回家（+20 分鐘）後才做前一晚準備，還能睡多久
      const bed2 = b + 20 + prev.span + 30;
      sleepIfAfter = (wake + 1440 - bed2) / 60;
      conflicts.push(`前一晚要準備 ${round(prev.span / 60, 1)} 小時，和「${e.name}」(${e.from}–${e.to}) 撞到；收攤後才做只能睡約 ${round(sleepIfAfter, 1)} 小時`);
    }
  }
  return {
    wake: clock(wake), startPrep: clock(startPrep), open: openTime, close: closeTime, finish: clock(finish),
    prev: prev.order.map(x => ({ ...x, at: prevStart + x.start, to: prevStart + x.end })).sort((a, b) => a.at - b.at),
    day: day.order.map(shift), during, after: afterRows,
    prepSpanMins: day.span, handsMins: day.hands, waitMins: day.attend + day.free, attendMins: day.attend + after.attend + prev.attend, freeMins: day.free + prev.free,
    sellMins, sellWorkMins: sellWork, prevHandsMins: prev.hands, prevStart: clock(prevStart), prevEnd: clock(prevEnd),
    workHours, todayHours: (todayHands + sellWork) / 60, prevHours: prev.hands / 60,
    occupiedHours, elapsedHours: (finish - wake) / 60,
    sleep: clock(bed), sleepHours: sleepActual,
    tooEarly: wake < hm('03:30'), rounds: Math.max(0, ...t.filter(x => x.rounds && (x.day || 'day') === 'day' && !x.during).map(x => x.rounds)),
    conflicts, sleepIfAfter,
  };
}
export const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const clock = mins => { mins = ((Math.round(mins) % 1440) + 1440) % 1440; return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'); };

// ---------- 備料與採購 ----------
export function purchase(m, units, days = 1) {
  return m.product.ingredients.map(ing => {
    const c = ingredientCost(ing);
    const need = c.rawWithLoss * units * days;
    const packBase = toBase(ing.pack.qty, ing.pack.unit).v;
    const packs = Math.ceil(need / packBase - 1e-9);
    return { name: ing.name, need, dim: c.dim, needText: prettyQty(need, c.dim), packs, packText: `${packs} × ${ing.pack.qty}${ing.pack.unit}`, cost: packs * ing.packPrice, exact: need / packBase * ing.packPrice, shelf: ing.shelf || '', store: ing.store || '' };
  }).concat((m.product.packaging || []).map(x => {
    const need = units * days * (x.perUnit ?? 1);
    const packs = Math.ceil(need / x.packQty - 1e-9);
    return { name: x.name, need, dim: 'pc', needText: `${Math.ceil(need)} 個`, packs, packText: `${packs} × ${x.packQty}入`, cost: packs * x.packPrice, exact: need / x.packQty * x.packPrice, shelf: x.shelf || '久放', store: '' };
  }));
}

// ---------- 食譜放大（依材料種類） ----------
// 主料、液體、醬汁照比例；鹽、糖、香辛料大批量時略減（初始試作值，需試作校正）
export const SCALE_EXP = { main: 1, liquid: 1, sauce: 1, salt: 0.9, sugar: 0.95, spice: 0.85, season: 0.92 };
export function scaleRecipe(r, n) {
  const batches = Math.ceil(n / r.cap);
  const per = n / batches;
  const f = per / r.base;
  return {
    n, batches, perBatch: Math.round(per), batchWeight: r.portionG ? Math.round(per * r.portionG) : null,
    items: r.items.map(x => {
      const e = SCALE_EXP[x.kind] ?? 1;
      const k = f > 1 ? Math.pow(f, e) : f;
      const q = x.qty * k;
      return { ...x, perBatchQty: q, totalQty: q * batches, adjusted: e !== 1 && f > 1 };
    }),
  };
}

// ---------- 驗算（第二套公式） ----------
export function verify(m, sc) {
  const errs = [];
  const u = m._u;
  for (const [k] of SCN) {
    const s = sc[k];
    const b = s.sold * (m.product.price - u.food - u.energy - u.pack) - s.unsold * (u.food + u.energy) - m.fixedMonthly_total / m.daysPerMonth - (m.energyPerDay || 0) - s.taxDay;
    if (Math.abs(b - s.takeHome) > 0.01) errs.push(`${s.name}：每日淨收入兩種算法不一致 ${s.takeHome} vs ${b}`);
    if (Math.abs(s.month - s.takeHome * m.daysPerMonth) > 0.01) errs.push(`${s.name}：月＝日×天數 不一致`);
    if (Math.abs(s.revenue - s.cashCost - s.takeHome) > 0.01) errs.push(`${s.name}：營業額−成本≠現金所得`);
    if (Math.abs(s.takeHome - s.depDay - s.ownWage - s.trueProfit) > 0.01) errs.push(`${s.name}：獲利層次不一致`);
    const rows = s.cash.rows;
    const tot = rows.slice(1).reduce((a, r) => a + r.net, rows[0].cum);
    if (Math.abs(tot - rows[rows.length - 1].cum) > 0.01) errs.push(`${s.name}：累積現金流加總不一致`);
    if (s.cash.payback !== null && s.cash.payback <= 12 && rows[Math.ceil(s.cash.payback)].cum < -(m.deposit || 0) - 0.01) errs.push(`${s.name}：回本月份現金流仍為負`);
    if (s.takeHome <= 0 && s.cash.payback !== null) errs.push(`${s.name}：虧損卻顯示回本`);
    if (s.pay.withLiving !== null && s.pay.noSalary !== null && s.pay.withLiving + 1e-9 < s.pay.noSalary) errs.push(`${s.name}：扣生活費回本反而比較快`);
  }
  const f2 = u.ing.reduce((a, x) => a + x.cost, 0);
  if (Math.abs(f2 - u.food) > 1e-9) errs.push('單份食材成本加總不一致');
  const names = new Set(m.product.ingredients.map(x => x.name));
  for (const x of m.product.packaging || []) if (names.has(x.name)) errs.push(`「${x.name}」同時在食材和包材，重複計算`);
  return errs;
}

// ---------- 敏感度 ----------
// 每個因素：照合理變動幅度改一個輸入，看基準情境「每月現金所得」變多少
export function sensitivity(m0) {
  const base = m0.scenarios.base, D = m0.daysPerMonth;
  const month = mm => { const b = mm.scenarios.base; return dayEcon(mm, b.sold, b.prep).takeHome * mm.daysPerMonth; };
  const b0 = month(m0);
  const out = [];
  const tryF = (label, mod, unitText, tag) => { const mm = clone(m0.__raw); mod(mm); const x = buildModel(mm); out.push({ label, delta: month(x) - b0, unitText, tag }); };
  m0.product.ingredients.forEach((ing, i) => {
    const c = ingredientCost(ing).cost;
    if (c < 0.3) return;
    tryF(`${ing.name}進貨價 +20%`, mm => { mm.product.ingredients[i].packPrice *= 1.2; }, `每份多 ${round(c * 0.2, 2)} 元`, ing.tag);
  });
  tryF('售價 −5 元', mm => { mm.product.price -= 5; }, '', 'est');
  tryF('每天少賣 20%（備貨不變）', mm => { mm.scenarios.base.sold = Math.round(base.sold * 0.8); }, `${base.sold} → ${Math.round(base.sold * 0.8)} 份`, 'est');
  const rent = (m0.fixedMonthly || []).find(x => x.rent);
  if (rent) tryF(`${rent.name} +NT$3,000/月`, mm => { mm.fixedMonthly.find(x => x.rent).amount += 3000; }, '', rent.tag);
  tryF('剩貨多 10% 備貨量', mm => { mm.scenarios.base.prep = Math.round(base.prep * 1.1); }, `多備 ${Math.round(base.prep * 0.1)} 份`, 'est');
  out.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return out.map(x => ({ ...x, delta: Math.round(x.delta) }));
}
// 主原料每份成本 +0.5 元的影響（例：蒸餃每顆 +0.5 元）
export function perUnitBump(m, ingIndex, bump = 0.5) {
  const ing = m.product.ingredients[ingIndex];
  const u = toBase(ing.use.qty, ing.use.unit);
  const pieces = u.dim === 'pc' ? u.v : 1;
  const b = m.scenarios.base;
  return { name: ing.name, pieces, perDay: b.prep * pieces, monthly: Math.round(bump * b.prep * pieces * m.daysPerMonth) };
}

// ---------- 壓力測試 ----------
export function stress(m0, reserve) {
  const b = m0.scenarios.base, D = m0.daysPerMonth;
  const run = (label, mod) => {
    const mm = clone(m0.__raw); mm.daysPerMonth = D; mod(mm); const x = buildModel(mm);
    const s = x.scenarios.base, d = dayEcon(x, s.sold, s.prep);
    const month = d.takeHome * x.daysPerMonth;
    return { label, month: Math.round(month), gap3: Math.round(Math.max(0, -month) * 3), withinReserve: Math.max(0, -month) * 3 <= reserve, hours: d.hours };
  };
  const rent = (m0.fixedMonthly || []).find(x => x.rent);
  const extraRent = rent && rent.amount > 0 ? Math.round(rent.amount * 0.5) : 6000;
  const all = mm => { mm.scenarios.base.sold = Math.round(b.sold * 0.7); mm.product.ingredients.forEach(i => i.packPrice *= 1.2); addRent(mm, extraRent); mm.daysPerMonth = D - 4; };
  return [
    run('銷量下降 30%（備貨不變）', mm => { mm.scenarios.base.sold = Math.round(b.sold * 0.7); }),
    run('原料全部漲 20%', mm => { mm.product.ingredients.forEach(i => i.packPrice *= 1.2); }),
    run(`多付租金 NT$${extraRent.toLocaleString('en-US')}/月`, mm => addRent(mm, extraRent)),
    run('一個月停業 4 天（固定費照付）', mm => { mm.daysPerMonth = D - 4; }),
    run('以上同時發生', all),
  ];
}
function addRent(mm, amt) { const r = (mm.fixedMonthly || []).find(x => x.rent); if (r) r.amount += amt; else mm.fixedMonthly = [...(mm.fixedMonthly || []), { name: '額外租金', amount: amt, rent: true }]; }

// ---------- 目標收入反推 ----------
// target：每月想帶回家的現金所得（扣完所有成本，還沒扣自己薪水）
export const TARGETS = [30000, 40000, 50000, 60000, 70000, 80000, 100000];
export function targetPlan(m, target, pol) {
  const D = m.daysPerMonth;
  let hit = null;
  for (let s = 1; s <= 3000; s++) { const d = dayEcon(m, s, prepFor(m, s, pol)); if (d.takeHome * D >= target) { hit = { sold: s, d }; break; } }
  const base = m.scenarios.base;
  // 替代方案：銷量維持基準，要漲到多少錢；或成本要降多少
  const priceNeeded = (() => { for (let p = m.product.price; p <= m.product.price * 3; p++) { const x = { ...m, product: { ...m.product, price: p } }; x._u = { ...m._u, margin: p - m._u.total }; if (dayEcon(x, base.sold, base.prep).takeHome * D >= target) return p; } return null; })();
  const d0 = dayEcon(m, base.sold, base.prep);
  const costCut = Math.max(0, (target - d0.takeHome * D) / D / base.prep);
  if (!hit) return { target, feasible: false, issues: ['搜尋到每天 3,000 份仍達不到'], priceNeeded, costCut };
  const d = hit.d, cap = capacityCheck(m, hit.sold, d), s = d.sched;
  const extraWC = Math.max(0, (d.foodCost - d0.foodCost) * 7);
  const extraEquip = s.rounds > (m.sched.rounds || 0) ? `設備要多跑 ${s.rounds - (m.sched.rounds || 0)} 輪（或加購同款設備）` : '';
  return {
    target, feasible: cap.ok, issues: cap.issues, sold: hit.sold, prep: d.prep, price: m.product.price,
    revenueDay: d.revenue, revenueMonth: d.revenue * D, takeHomeMonth: d.takeHome * D, operatingMonth: d.operating * D, trueMonth: d.trueProfit * D,
    hours: d.hours, occ: d.occ, wake: s.wake, finish: s.finish, peak: cap.peak, peakCap: cap.peakCap,
    extraFund: Math.round(extraWC), extraEquip, priceNeeded, costCut, perHour: d.perHour, perHourOcc: d.perHourOcc,
    vsBase: hit.sold / base.sold,
  };
}

// ---------- 研究成熟度與結論 ----------
// 關鍵資料：會讓基準月所得變動 ≥ NT$1,500（照敏感度幅度）的未查證輸入，或使用者尚未確認的營運條件
export const CHECKS = [['quotes', '關鍵原料拿到實際報價'], ['stall', '攤位能用、租金確認'], ['recipe', '試作過、成本與份量確認'], ['schedule', '實測過工時'], ['legal', '法規與稅籍問過主管機關'], ['sales', '試賣或實地數過人流']];
export function maturity(m, sens, validate = {}, logs = [], quoted = {}) {
  const pending = [];
  const crit = sens.filter(x => Math.abs(x.delta) >= 1500 && x.tag !== 'ok');
  const unquoted = m.product.ingredients.filter(i => i.tag !== 'ok' && !quoted[i.name] && sens.some(s => s.label.startsWith(i.name) && Math.abs(s.delta) >= 1500));
  if (unquoted.length && !validate.quotes) pending.push({ k: 'quotes', text: `還沒有實際報價：${unquoted.map(i => i.name).join('、')}` });
  const rent = (m.fixedMonthly || []).find(x => x.rent);
  if (!validate.stall && (!rent || rent.tag !== 'ok')) pending.push({ k: 'stall', text: '攤位能不能用、租金多少還沒確認' });
  if (!validate.recipe) pending.push({ k: 'recipe', text: '還沒試作，份量與每份成本是推估' });
  if (!validate.schedule) pending.push({ k: 'schedule', text: '工時是估計，還沒實測' });
  if (!validate.legal) pending.push({ k: 'legal', text: '攤位登記、稅籍要問過主管機關' });
  const days = logs.filter(x => x.sold > 0).length;
  if (days < 14 && !validate.sales) pending.push({ k: 'sales', text: days ? `試賣紀錄只有 ${days} 天（要 14 天）` : '銷量沒有試賣或實地調查支持' });
  const s1 = ['quotes', 'stall', 'recipe'].some(k => pending.some(p => p.k === k));
  const stage = s1 ? 1 : pending.some(p => p.k === 'sales' || p.k === 'schedule') ? 2 : 3;
  return { stage, pending, crit: crit.map(x => x.label), logDays: days };
}
export const STAGES = { 1: ['第一階段・初步研究', '只適合拿來比較，不能當投入依據'], 2: ['第二階段・詢價與試作完成', '適合小規模試賣'], 3: ['第三階段・試賣校正完成', '可以評估正式投入'] };
export function verdict(m, sc, mat) {
  const b = sc.base, w = m.wagePerHour;
  let profit;
  if (b.takeHome <= 0 || sc.good.takeHome <= 0) profit = 'no';
  else if (b.perHour >= w && sc.cons.takeHome > 0) profit = 'go';
  else profit = 'adj';
  let code = profit;
  if (profit !== 'no' && mat.stage === 1) code = 'data';
  return { code, profit };
}

// ---------- 方案比較（現有攤位加賣等） ----------
export function compareModes(p, modes = []) {
  return modes.map(md => {
    if (!md.patch) return { ...md, calc: null };
    const m = buildModel(applyPatch(p, md.patch));
    const b = m.scenarios.base, d = dayEcon(m, b.sold, b.prep);
    const s = d.sched, cap = capacityCheck(m, b.sold, d);
    return { key: md.key, name: md.name, note: md.note, tbd: md.tbd, calc: {
      invest: m.equipTotal + m.startupOther + (m.deposit || 0), month: d.takeHome * m.daysPerMonth, operating: d.operating * m.daysPerMonth, trueMonth: d.trueProfit * m.daysPerMonth,
      hours: d.hours, occ: d.occ, perHour: d.perHour, perHourOcc: d.perHourOcc, wake: s.wake, finish: s.finish, sold: b.sold, prep: b.prep, payback: cashflow(m, b).payback, ok: cap.ok, issues: cap.issues } };
  });
}

// ---------- 結論 ----------
export function analyze(p, ctx = {}) {
  const m = buildModel(p);
  const sc = scenarios(m);
  const be = breakeven(m);
  const errs = verify(m, sc);
  const base = sc.base;
  const badLoss3 = Math.max(0, -sc.bad.month) * 3;
  const workingCapital = Math.ceil(Math.max(m.fixedMonthly_total * 2 + base.foodCost * 7, badLoss3) / 1000) * 1000;
  const spent = m.equipTotal + m.startupOther;              // 開業前實際花掉（不含可退押金）
  const minFund = Math.ceil((spent + (m.deposit || 0)) / 1000) * 1000;
  const sugFund = Math.ceil((minFund + workingCapital) / 1000) * 1000;
  const peakNeed = Math.max(base.cash.maxGap, sc.cons.cash.maxGap);  // 最高資金占用（含爬坡期虧損）
  const badMonth = sc.bad.month;
  const survive = badMonth < 0 ? workingCapital / -badMonth : null;
  const sens = sensitivity(m);
  const mat = maturity(m, sens, ctx.validate, ctx.logs, ctx.quoted);
  const v = verdict(m, sc, mat);
  return { m, sc, be, errs, unit: m._u, minFund, sugFund, workingCapital, spent, deposit: m.deposit || 0, peakNeed, survive, sched: m.sched, sens, mat, verdict: v, stress: stress(m, workingCapital) };
}

// ---------- 營運紀錄校正 ----------
export function calibrate(m, logs) {
  if (!logs.length) return null;
  const n = logs.length;
  const avg = k => sum(logs.map(x => +x[k] || 0)) / n;
  const sold = avg('sold'), left = avg('left'), rev = avg('revenue'), buy = avg('buy'), hours = avg('hours');
  const prep = sold + left;
  const actualUnitCost = prep > 0 ? sum(logs.map(x => +x.buy || 0)) / sum(logs.map(x => (+x.sold || 0) + (+x.left || 0))) : null;
  const wasteRate = prep > 0 ? left / prep : 0;
  const fixedDay = m.fixedMonthly_total / m.daysPerMonth;
  const net = rev - buy - fixedDay;
  const w = n / (n + 1);
  const est = m.scenarios.base;
  return {
    n, sold, left, rev, buy, hours, net, perHour: hours ? net / hours : null, actualUnitCost, wasteRate, weight: w,
    soldEst: Math.round(w * sold + (1 - w) * est.sold),
    prepSuggest: Math.round((w * sold + (1 - w) * est.sold) * 1.08),
    gapSold: sold - est.sold, gapNet: net - dayEcon(m, est.sold, est.prep).takeHome,
  };
}
