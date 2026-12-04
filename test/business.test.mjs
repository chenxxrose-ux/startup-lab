// 商業邏輯測試：不是比對目前輸出，而是檢查極端情況與規則本身是否合理
import * as E from '../engine.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { selfModel } from '../cases/dumpling.mjs';

let n = 0; const t = (name, f) => { f(); n++; console.log('✓', name); };
const base = () => ({
  product: { price: 40, ingredients: [{ name: '米', pack: { qty: 30, unit: 'kg' }, packPrice: 1500, yield: 2.2, use: { qty: 150, unit: 'g' }, tag: 'tbd' }, { name: '蛋', pack: { qty: 30, unit: '顆' }, packPrice: 180, use: { qty: 1, unit: '顆' }, tag: 'est' }], packaging: [{ name: '袋', packQty: 1000, packPrice: 300 }], energyPerUnit: 0.5 },
  fixedMonthly: [{ name: '攤位', amount: 5200, rent: true, tag: 'tbd' }], daysPerMonth: 26, startDate: '2027-01-01',
  equipment: [{ name: '鍋', price: 6000, lifeMonths: 36 }], startupOther: [{ name: '首批', amount: 3000 }, { name: '押金', amount: 5000, refund: true }],
  scenarios: { bad: { sold: 40, prep: 80 }, cons: { sold: 70, prep: 90 }, base: { sold: 100, prep: 110 }, good: { sold: 130, prep: 140 } },
  openTime: '06:00', closeTime: '10:30', limits: { perOrderMins: 1, peakShare: 0.4, marketMax: 130 },
  tasks: [{ id: 'rice', name: '煮飯', cap: 120, batchMins: 50, hands: false }, { id: 'fill', name: '配料', mins: 40, hands: true }, { id: 'wrap', name: '包', perUnitMins: 0.3, hands: true, after: ['rice', 'fill'] }, { id: 'prep', day: 'prev', name: '泡米', mins: 30, hands: true }, { id: 'clean', name: '清潔', mins: 40, hands: true, day: 'after' }],
});
const M = p => E.buildModel(p);

t('零銷量：沒有營業額，報廢與固定費照算', () => {
  const m = M(base()), d = E.dayEcon(m, 0, 50);
  assert.equal(d.revenue, 0);
  assert.ok(Math.abs(d.takeHome + (50 * (m._u.food + m._u.energy) + 5200 / 26)) < 1e-9);
});
t('售價低於成本：損益兩平達不到、結論不建議', () => {
  const p = base(); p.product.price = 5;
  const a = E.analyze(p);
  assert.equal(a.be.cash, null); assert.equal(a.verdict.code, 'no');
});
t('備貨少於銷量：賣出數被限制在備貨量', () => {
  const m = M(base()), d = E.dayEcon(m, 100, 50);
  assert.equal(d.sold, 50); assert.equal(d.unsold, 0);
});
t('進貨價缺失：直接報錯，不默默當 0', () => {
  const p = base(); delete p.product.ingredients[0].packPrice;
  assert.throws(() => E.analyze(p), /缺進貨價/);
});
t('租金為零：每日所得正好多 租金/天數', () => {
  const a1 = E.analyze(base()), p = base(); p.fixedMonthly[0].amount = 0; const a2 = E.analyze(p);
  assert.ok(Math.abs(a2.sc.base.takeHome - a1.sc.base.takeHome - 5200 / 26) < 1e-6);
});
t('已有設備：不算投入、不算折舊', () => {
  const p = base(); p.equipment[0].owned = true; const m = M(p);
  assert.equal(m.equipTotal, 0); assert.equal(m.depMonthly, 0);
});
t('押金可退：不算開業花掉的錢，回本以收回設備與開辦費為準', () => {
  const a = E.analyze(base());
  assert.equal(a.spent, 9000); assert.equal(a.deposit, 5000);
  const r = a.sc.base.cash.rows, pbk = a.sc.base.cash.payback;
  assert.ok(r[Math.ceil(pbk)].cum >= -5000 - 1e-6 && r[Math.floor(pbk)].cum < -5000);
});
t('可保存庫存：現點現做比固定多備報廢少', () => {
  const m = M(base());
  const st = E.dayEcon(m, 80, E.prepFor(m, 80, { mode: 'stock', keep: 3 })), fx = E.dayEcon(m, 80, E.prepFor(m, 80, { mode: 'fixed', n: 110 }));
  assert.ok(st.wasteCost < fx.wasteCost); assert.equal(st.prep, 83); assert.equal(fx.prep, 110);
});
t('五種備貨方式的備貨量規則', () => {
  const m = M(base());
  assert.equal(E.prepFor(m, 50, { mode: 'order' }), 50);
  assert.equal(E.prepFor(m, 90, { mode: 'ratio', r: 0.1 }), 100);
  assert.equal(E.prepFor(m, 100, { mode: 'buffer', b: 0.1 }), 110);
});
t('損益兩平是逐量搜尋：前一份還虧、這一份不虧', () => {
  const m = M(base());
  for (const k of ['buffer', 'order', 'ratio', 'stock']) {
    const be = E.breakeven(m, { mode: k }), s = be.cash.sold;
    assert.ok(be.cash.d.takeHome >= 0);
    assert.ok(E.dayEcon(m, s - 1, E.prepFor(m, s - 1, { mode: k })).takeHome < 0, k);
  }
});
t('設備產能不足：尖峰出不了餐會被標出來', () => {
  const m = M(base()), c = E.capacityCheck(m, 200);
  assert.ok(c.issues.some(x => x.includes('尖峰'))); assert.ok(c.issues.some(x => x.includes('樂觀銷量')));
});
t('工作時間衝突：前一晚準備撞到原本的工作', () => {
  const p = base(); p.existingWork = [{ name: '黃昏市場', from: '15:00', to: '20:00' }];
  const a = E.analyze(p);
  assert.ok(a.sched.conflicts.length > 0);
});
t('銷量增加：工時與起床時間跟著重算', () => {
  const m = M(base());
  const s1 = E.dayEcon(m, 100, 110).sched, s2 = E.dayEcon(m, 200, 220).sched;
  assert.ok(s2.workHours > s1.workHours); assert.ok(E.hm(s2.wake) < E.hm(s1.wake)); assert.equal(s2.rounds, 2);
});
t('等待時間：人要在場的算進占用時間', () => {
  const p = base(); p.tasks[0].attend = true; const a = E.analyze(p);
  assert.ok(a.sched.attendMins > 0); assert.ok(a.sched.occupiedHours >= a.sched.workHours);
});
t('扣個人提領後無法回本：顯示 null，不硬給月份', () => {
  const p = base(); p.livingDraw = 100000; const a = E.analyze(p);
  assert.equal(a.sc.base.pay.withLiving, null); assert.notEqual(a.sc.base.pay.noSalary, null);
});
t('不同年度人工成本：2026 年 196、2027 年起 205；可設目標時薪', () => {
  assert.equal(E.wageFor('2026-12-31'), 196); assert.equal(E.wageFor('2027-01-01'), 205);
  const p = base(); p.startDate = '2026-06-01'; assert.equal(M(p).wagePerHour, 196);
  p.targetWage = 250; assert.equal(M(p).wagePerHour, 250);
});
t('營業稅：未達 10 萬免稅，10–20 萬查定 1%，加賣要合併原本營業額', () => {
  assert.equal(E.taxMonthly(99000), 0);
  assert.equal(E.taxMonthly(150000), 1500);
  assert.equal(E.taxMonthly(60000, { existingMonthly: 50000 }), 600);
});
t('關鍵資料缺失：禁止輸出投入建議（資料不足）', () => {
  const p = base(); p.product.price = 80; const a = E.analyze(p);
  assert.ok(['data', 'no'].includes(a.verdict.code)); assert.equal(a.mat.stage, 1);
  assert.notEqual(a.verdict.code, 'go');
});
t('確認資料＋試賣 14 天：進到第三階段', () => {
  const p = base(); p.product.price = 80;
  const v = { quotes: true, stall: true, recipe: true, schedule: true, legal: true };
  const logs = Array.from({ length: 14 }, (_, i) => ({ d: '2027-01-' + (i + 1), sold: 100 }));
  const a2 = E.analyze(p, { validate: v, logs: logs.slice(0, 5) }), a3 = E.analyze(p, { validate: v, logs });
  assert.equal(a2.mat.stage, 2); assert.equal(a3.mat.stage, 3); assert.equal(a3.verdict.code, a3.verdict.profit);
});
t('目標收入反推：剛好達標的最少銷量，並檢查單人可行性', () => {
  const m = M(base()), g = E.targetPlan(m, 50000);
  assert.ok(g.takeHomeMonth >= 50000);
  assert.ok(E.dayEcon(m, g.sold - 1, E.prepFor(m, g.sold - 1)).takeHome * 26 < 50000);
  const g2 = E.targetPlan(m, 200000); assert.equal(g2.feasible, false); assert.ok(g2.priceNeeded > 40);
});
t('五層獲利一致：營業額 ≥ 現金所得 ≥ 經營所得 ≥ 經濟利潤', () => {
  const a = E.analyze(base()), b = a.sc.base;
  assert.ok(b.monthRevenue >= b.month && b.month >= b.monthOperating && b.monthOperating >= b.monthTrue);
  assert.ok(Math.abs(b.month - b.monthOperating - a.m.depMonthly) < 1e-6);
});
t('食譜放大依材料種類：鹽略減、醬汁照比例', () => {
  const s = E.scaleRecipe({ base: 10, cap: 100, items: [{ name: '鹽', qty: 10, unit: 'g', kind: 'salt' }, { name: '醬', qty: 10, unit: 'g', kind: 'sauce' }] }, 100);
  assert.ok(s.items[0].totalQty < 100 && s.items[0].adjusted); assert.equal(s.items[1].totalQty, 100);
});
t('敏感度：每份 +0.5 元的影響＝0.5 × 每天備貨顆數 × 天數', () => {
  const d = JSON.parse(fs.readFileSync('out/dumpling.json', 'utf8')), m = M(d.model);
  const b = E.perUnitBump(m, 0, 0.5);
  assert.equal(b.monthly, Math.round(0.5 * 53 * 10 * 26));
});
// 三個案例：獨立重算五層獲利
for (const [name, model] of [['飯糰', JSON.parse(fs.readFileSync('out/onigiri.json', 'utf8')).model], ['批發蒸餃', JSON.parse(fs.readFileSync('out/dumpling.json', 'utf8')).model], ['自製蒸餃', selfModel]]) {
  t(name + '：獨立重算每日現金所得與經濟利潤', () => {
    const a = E.analyze(model), b = a.sc.base, u = a.unit;
    const fixed = model.fixedMonthly.reduce((s, x) => s + x.amount, 0) / model.daysPerMonth;
    const rev = b.sold * model.product.price;
    const tax = rev * model.daysPerMonth >= 100000 ? rev * 0.01 : 0;
    const cash = rev - b.prep * (u.food + u.energy) - b.sold * u.pack - fixed - tax;
    assert.ok(Math.abs(cash - b.takeHome) < 0.01);
    assert.ok(Math.abs(cash - a.m.depMonthly / model.daysPerMonth - b.hours * 205 - b.trueProfit) < 0.01);
    assert.deepEqual(a.errs, []);
  });
}
// 前端沒有呼叫管理專用寫入
t('網站程式沒有呼叫管理專用函式（sl_publish2、sl_status、sl_lib_put）', () => {
  const app = fs.readFileSync('app.js', 'utf8');
  assert.ok(!/sl_publish|sl_status|sl_lib_put/.test(app));
});
console.log(`業務邏輯測試 ${n} 項通過`);
