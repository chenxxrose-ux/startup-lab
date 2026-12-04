// AI 小本創業研究室：確定性計算引擎
// 所有金額、份量、時間都由這裡算；研究資料只提供「輸入」，不直接寫結果。
// 同一份輸入，前端與測試都跑這支程式，另有 verify() 用第二套公式驗算。

// ---------- 單位換算 ----------
const MASS = { g: 1, 公克: 1, kg: 1000, 公斤: 1000, 台斤: 600, 斤: 600, 兩: 37.5, 磅: 453.6 };
const VOL = { ml: 1, 毫升: 1, l: 1000, L: 1000, 公升: 1000 };
const COUNT = { 顆: 1, 個: 1, 張: 1, 份: 1, 條: 1, 片: 1, 粒: 1, 支: 1, 入: 1 };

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
// 給人看的份量：自動挑好讀的單位
export function prettyQty(v, dim) {
  if (dim === 'g') return v >= 1000 ? `${round(v / 1000, 1)} 公斤` : `${Math.round(v)} 公克`;
  if (dim === 'ml') return v >= 1000 ? `${round(v / 1000, 1)} 公升` : `${Math.round(v)} 毫升`;
  return `${Math.ceil(v - 1e-9)} 個`;
}
export const round = (x, d = 0) => { const m = 10 ** d; return Math.round(x * m) / m; };
// 顯示用：金額不給假精準（>=100 取到元，>=10000 取到十元）
export const money = x => {
  if (x == null || !isFinite(x)) return '—';
  const a = Math.abs(x), r = a >= 10000 ? Math.round(a / 10) * 10 : Math.round(a);
  return (x < 0 ? '−' : '') + 'NT$' + r.toLocaleString('en-US');
};

// ---------- 食材單份成本 ----------
// ing: { name, pack:{qty,unit}, packPrice, yield (可用率/生熟比，熟重÷進貨重，例：米煮成飯 2.2；修切後 0.9), use:{qty,unit}(單份用量，用「可用後」重量), loss (製作耗損率 0~1) }
export function ingredientCost(ing) {
  const pack = toBase(ing.pack.qty, ing.pack.unit);
  const use = toBase(ing.use.qty, ing.use.unit);
  const y = ing.yield ?? 1;
  if (pack.dim !== use.dim && !(ing.perPiece)) throw new Error(`${ing.name}：進貨單位和用量單位不同類，需設定 perPiece`);
  // perPiece：進貨論重、用量論個（例：一顆蛋 60g）
  const useBase = pack.dim === use.dim ? use.v : use.v * ing.perPiece;
  const usable = pack.v * y;                 // 一包可用的量（熟重/修切後）
  const raw = useBase / y;                    // 單份需要的進貨量（生重）
  const rawWithLoss = raw / (1 - (ing.loss || 0));
  const cost = rawWithLoss / pack.v * ing.packPrice;
  return { name: ing.name, dim: pack.dim, usable, raw, rawWithLoss, cost, servingsPerPack: usable * (1 - (ing.loss || 0)) / useBase };
}

// ---------- 單份成本 ----------
// p: { price, ingredients[], packaging[], energyPerUnit }
export function unitCost(p) {
  const ing = p.ingredients.map(ingredientCost);
  const pkg = (p.packaging || []).map(x => ({ name: x.name, cost: x.packPrice / x.packQty * (x.perUnit ?? 1) }));
  const food = sum(ing.map(x => x.cost));
  const pack = sum(pkg.map(x => x.cost));
  const energy = p.energyPerUnit || 0;
  return { ing, pkg, food, pack, energy, total: food + pack + energy, margin: p.price - (food + pack + energy) };
}

// ---------- 每日帳 ----------
// 備貨 prep 份，賣出 sold 份。未賣出的食材全損（保守），包材只算賣出的。
export function dayEcon(m, sold, prep) {
  const u = m._u || unitCost(m.product);
  sold = Math.min(sold, prep);
  const unsold = prep - sold;
  const revenue = sold * m.product.price;
  const foodCost = prep * (u.food + u.energy);
  const packCost = sold * u.pack;
  const fixedDay = m.fixedMonthly_total / m.daysPerMonth;
  const cashCost = foodCost + packCost + fixedDay;
  const takeHome = revenue - cashCost;                 // 自己可以帶回家的錢（還沒扣自己薪水、沒扣設備折舊）
  const depDay = m.depMonthly / m.daysPerMonth;
  const hours = m.hoursPerDay;
  const ownWage = hours * m.wagePerHour;
  const trueProfit = takeHome - depDay - ownWage;      // 扣掉自己合理薪資與折舊後的經營利潤
  return { sold, prep, unsold, revenue, foodCost, packCost, fixedDay, cashCost, wasteCost: unsold * (u.food + u.energy), takeHome, depDay, ownWage, trueProfit, hours, perHour: (takeHome - depDay) / hours };
}

// ---------- 模型整理 ----------
export function buildModel(p) {
  const m = structuredClone(p);
  m._u = unitCost(m.product);
  m.daysPerMonth = m.daysPerMonth ?? 26;
  m.fixedMonthly_total = sum((m.fixedMonthly || []).map(x => x.amount));
  const eq = (m.equipment || []).filter(x => x.tier === undefined || x.tier.includes(m.equipTier || 'std'));
  m._equip = eq;
  m.equipTotal = sum(eq.map(x => (x.owned ? 0 : x.price)));
  m.depMonthly = sum(eq.map(x => (x.owned ? 0 : x.price / (x.lifeMonths || 36))));
  m.startupOther = sum((m.startupOther || []).map(x => x.amount));
  m.sched = schedule(m.tasks || [], m.prepFor ?? m.scenarios?.base?.prep ?? 0, m.openTime, m.closeTime);
  m.hoursPerDay = m.sched.workHours;
  return m;
}

// ---------- 情境 ----------
export const SCN = [['bad', '慘淡'], ['cons', '保守'], ['base', '基準'], ['good', '樂觀']];
export function scenarios(m) {
  const out = {};
  for (const [k, name] of SCN) {
    const s = m.scenarios[k];
    const d = dayEcon(m, s.sold, s.prep);
    out[k] = { name, ...d, month: d.takeHome * m.daysPerMonth, monthTrue: d.trueProfit * m.daysPerMonth, monthHours: d.hours * m.daysPerMonth, cash: cashflow(m, s) };
  }
  return out;
}
// 累積現金流（月）。開業前投入：設備＋其他開辦；第 1~3 個月銷量爬坡。
export function cashflow(m, s, months = 12) {
  const ramp = m.ramp || [0.6, 0.8, 0.9];
  let cum = -(m.equipTotal + m.startupOther);
  const rows = [{ month: 0, net: cum, cum }];
  let minCum = cum, payback = null;
  for (let i = 1; i <= months; i++) {
    const f = ramp[i - 1] ?? 1;
    // 爬坡期：備貨跟著賣況調，保守假設備貨降幅比銷量少一半
    const sold = Math.round(s.sold * f), prep = Math.max(sold, Math.round(s.prep * (1 - (1 - f) / 2)));
    const d = dayEcon(m, sold, prep);
    const net = d.takeHome * m.daysPerMonth;          // 現金流不扣折舊（折舊非現金），不扣自己薪水
    cum += net;
    rows.push({ month: i, net, cum, sold, prep });
    if (cum < minCum) minCum = cum;
    if (payback === null && cum >= 0) {
      const prev = rows[i - 1].cum;
      payback = i - 1 + (-prev) / net;                 // 月內線性插值
    }
  }
  const steady = rows[rows.length - 1].net;
  return { rows, payback, maxGap: -minCum, steadyMonthly: steady, neverPayback: payback === null && steady <= 0 };
}
// 損益兩平：每天要賣幾份（假設備貨＝賣出＋固定報廢份數）
export function breakeven(m, wasteUnits = 0) {
  const u = m._u;
  const fixedDay = m.fixedMonthly_total / m.daysPerMonth;
  const unitMargin = m.product.price - u.total;
  if (unitMargin <= 0) return null;
  const cash = Math.ceil((fixedDay + wasteUnits * (u.food + u.energy)) / unitMargin);
  const withWage = Math.ceil((fixedDay + wasteUnits * (u.food + u.energy) + m.depMonthly / m.daysPerMonth + m.hoursPerDay * m.wagePerHour) / unitMargin);
  return { cash, withWage, unitMargin };
}

// ---------- 工作排程 ----------
// task: { id, name, mins 或 perUnitMins+fixedMins, hands:true(人要在旁邊做)/false(機器在跑，可同時做別的), after:[ids], day:'prev'|'day', cap(每批容量), batchMins }
// 一個人：hands 任務不能重疊；等待任務可以和 hands 任務重疊。
export function schedule(tasks, units, openTime, closeTime) {
  const t = tasks.map(x => {
    let mins = x.mins ?? 0;
    if (x.perUnitMins) mins += x.perUnitMins * units;
    if (x.cap) mins = Math.ceil(units / x.cap) * (x.batchMins ?? 0) + (x.fixedMins ?? 0);
    return { ...x, mins: Math.ceil(mins) };
  });
  const byId = Object.fromEntries(t.map(x => [x.id, x]));
  const run = phase => {
    const list = t.filter(x => (x.day || 'day') === phase && !x.during);
    // 拓撲排序 + 單人 hands 資源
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
    return { order, span, hands };
  };
  const prev = run('prev');
  const day = run('day');            // 開店前的準備
  const open = hm(openTime), close = hm(closeTime);
  const wake = open - day.span - 15; // 起床到開工留 15 分鐘
  const startPrep = open - day.span;
  const shift = x => ({ ...x, at: startPrep + x.start, to: startPrep + x.end });
  // 營業中與收攤後的任務
  const during = t.filter(x => x.during === 'sell');
  const after = run('after');
  const afterRows = after.order.map(x => ({ ...x, at: close + x.start, to: close + x.end }));
  const finish = close + after.span;
  const sellMins = close - open;
  // 前一天的準備：最晚 19:00 開始，而且要在睡前 30 分鐘做完
  const sleepAt = wake - 7 * 60 + 1440;
  const prevStart = Math.min(hm('19:00'), sleepAt - 30 - prev.span);
  const workHours = (day.hands + sellMins + after.hands) / 60;     // 當日實際工作（等待時間不算）
  const prevHours = prev.hands / 60;
  return {
    wake: clock(wake), startPrep: clock(startPrep), open: openTime, close: closeTime, finish: clock(finish),
    prev: prev.order.map(x => ({ ...x, at: prevStart + x.start, to: prevStart + x.end })).sort((a, b) => a.at - b.at),
    day: day.order.map(shift), during, after: afterRows,
    prepSpanMins: day.span, handsMins: day.hands, waitMins: sum(day.order.filter(x => !x.hands).map(x => x.mins)),
    workHours: workHours + prevHours, todayHours: workHours, prevHours,
    elapsedHours: (finish - wake) / 60,
    sleep: clock(wake - 7 * 60),
    tooEarly: wake < hm('03:30'),
  };
}
export const hm = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const clock = mins => { mins = ((Math.round(mins) % 1440) + 1440) % 1440; return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'); };

// ---------- 備料與採購 ----------
// 依備貨份數算每種食材要買多少，換成進貨單位，向上取整包。
export function purchase(m, units, days = 1) {
  return m.product.ingredients.map(ing => {
    const c = ingredientCost(ing);
    const need = c.rawWithLoss * units * days * (ing.perPiece && toBase(ing.use.qty, ing.use.unit).dim !== c.dim ? 1 : 1);
    const packBase = toBase(ing.pack.qty, ing.pack.unit).v;
    const packs = Math.ceil(need / packBase - 1e-9);
    return { name: ing.name, need, dim: c.dim, needText: prettyQty(need, c.dim), packs, packText: `${packs} × ${ing.pack.qty}${ing.pack.unit}`, cost: packs * ing.packPrice, exact: need / packBase * ing.packPrice, shelf: ing.shelf || '', store: ing.store || '' };
  }).concat((m.product.packaging || []).map(x => {
    const need = units * days * (x.perUnit ?? 1);
    const packs = Math.ceil(need / x.packQty - 1e-9);
    return { name: x.name, need, dim: 'pc', needText: `${Math.ceil(need)} 個`, packs, packText: `${packs} × ${x.packQty}入`, cost: packs * x.packPrice, exact: need / x.packQty * x.packPrice, shelf: x.shelf || '久放', store: '' };
  }));
}

// ---------- 食譜放大（不線性） ----------
// recipe: { base: 份數, items:[{name, qty, unit, kind:'main'|'season'|'liquid'}], cap: 設備一批最多幾份 }
// 依設備容量分批；調味料大量時用 0.92 次方縮放並標「需試作校正」。
export function scaleRecipe(r, n) {
  const batches = Math.ceil(n / r.cap);
  const per = n / batches;
  const f = per / r.base;
  return {
    n, batches, perBatch: Math.round(per),
    items: r.items.map(x => {
      const k = x.kind === 'season' && f > 1 ? Math.pow(f, 0.92) : f;
      const q = x.qty * k;
      return { ...x, perBatchQty: q, totalQty: q * batches, adjusted: x.kind === 'season' && f > 1 };
    }),
  };
}

// ---------- 驗算（第二套公式） ----------
export function verify(m, sc) {
  const errs = [];
  const u = m._u;
  for (const [k] of SCN) {
    const s = sc[k];
    // 路徑 B：每份毛利×賣出 − 未售出食材 − 固定
    const b = s.sold * (m.product.price - u.food - u.energy - u.pack) - s.unsold * (u.food + u.energy) - m.fixedMonthly_total / m.daysPerMonth;
    if (Math.abs(b - s.takeHome) > 0.01) errs.push(`${s.name}：每日淨收入兩種算法不一致 ${s.takeHome} vs ${b}`);
    if (Math.abs(s.month - s.takeHome * m.daysPerMonth) > 0.01) errs.push(`${s.name}：月＝日×天數 不一致`);
    if (Math.abs(s.revenue - (s.foodCost + s.packCost + s.fixedDay) - s.takeHome) > 0.01) errs.push(`${s.name}：營收−成本≠淨收入`);
    // 回本：累積現金流最後一列 = 期初 + 各月加總
    const rows = s.cash.rows;
    const tot = rows.slice(1).reduce((a, r) => a + r.net, rows[0].cum);
    if (Math.abs(tot - rows[rows.length - 1].cum) > 0.01) errs.push(`${s.name}：累積現金流加總不一致`);
    if (s.cash.payback !== null && rows[Math.ceil(s.cash.payback)].cum < -0.01) errs.push(`${s.name}：回本月份現金流仍為負`);
    if (s.takeHome <= 0 && s.cash.payback !== null && s.cash.steadyMonthly <= 0) errs.push(`${s.name}：虧損卻顯示回本`);
  }
  // 單份成本：食材項目加總
  const f2 = u.ing.reduce((a, x) => a + x.cost, 0);
  if (Math.abs(f2 - u.food) > 1e-9) errs.push('單份食材成本加總不一致');
  // 成本不能重複：包材不在食材清單裡
  const names = new Set(m.product.ingredients.map(x => x.name));
  for (const x of m.product.packaging || []) if (names.has(x.name)) errs.push(`「${x.name}」同時在食材和包材，重複計算`);
  return errs;
}

// ---------- 結論 ----------
export function analyze(p) {
  const m = buildModel(p);
  const sc = scenarios(m);
  const be = breakeven(m, (m.scenarios.base.prep - m.scenarios.base.sold));
  const errs = verify(m, sc);
  const base = sc.base;
  // 週轉金：兩個月固定支出＋一週食材，或撐過慘淡情境 3 個月的虧損，取大者
  const badLoss3 = Math.max(0, -sc.bad.month) * 3;
  const workingCapital = Math.ceil(Math.max(m.fixedMonthly_total * 2 + base.foodCost * 7, badLoss3) / 1000) * 1000;
  const minFund = Math.ceil((m.equipTotal + m.startupOther) / 1000) * 1000;
  const sugFund = Math.ceil((minFund + workingCapital) / 1000) * 1000;
  // 最長可承受虧損時間：週轉金 ÷ 慘淡情境每月虧損
  const badMonth = sc.bad.month;
  const survive = badMonth < 0 ? workingCapital / -badMonth : null;
  return { m, sc, be, errs, unit: m._u, minFund, sugFund, workingCapital, survive, sched: m.sched };
}

// ---------- 營運紀錄校正 ----------
// logs: [{date, sold, revenue, buy, left, hours}]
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

  const w = n / (n + 1); // 實際資料優先：1 天 50%、3 天 75%、7 天 88%
  const est = m.scenarios.base;
  return {
    n, sold, left, rev, buy, hours, net, perHour: hours ? net / hours : null, actualUnitCost, wasteRate, weight: w,
    soldEst: Math.round(w * sold + (1 - w) * est.sold),
    prepSuggest: Math.round((w * sold + (1 - w) * est.sold) * 1.08),
    gapSold: sold - est.sold, gapNet: net - dayEcon(m, est.sold, est.prep).takeHome,
  };
}

const sum = a => a.reduce((x, y) => x + y, 0);
