// 兩個驗收案例：用引擎跑完整分析，檢查 16 項都有、數字一致、沒有 NaN
import * as E from '../engine.js';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
execSync('node cases/build.mjs', { stdio: 'ignore' });
for (const f of ['onigiri', 'dumpling']) {
  const d = JSON.parse(fs.readFileSync(`out/${f}.json`, 'utf8'));
  const a = E.analyze(d.model);
  assert.deepEqual(a.errs, [], f + ' 驗算');
  const nums = [a.sugFund, a.minFund, a.workingCapital, a.unit.total, ...E.SCN.flatMap(([k]) => [a.sc[k].takeHome, a.sc[k].month, a.sc[k].perHour, a.sc[k].monthTrue])];
  nums.forEach(n => assert.ok(Number.isFinite(n), f + ' 數字有效'));
  // 獨立再算一次基準每日淨收入
  const u = a.unit, b = d.model.scenarios.base, fixed = d.model.fixedMonthly.reduce((s, x) => s + x.amount, 0) / d.model.daysPerMonth;
  const indep = b.sold * d.model.product.price - b.prep * (u.food + u.energy) - b.sold * u.pack - fixed;
  assert.ok(Math.abs(indep - a.sc.base.takeHome) < 0.01, f + ' 獨立驗算');
  // 慘淡情境若虧損不能有回本日期
  if (a.sc.bad.cash.steadyMonthly <= 0) assert.equal(a.sc.bad.cash.payback, null);
  // 16 項驗收內容
  const need = { 市場價格: d.market.competitors.length >= 3, 食材成本: d.model.product.ingredients.length >= 2, 供應商: d.suppliers.length >= 3, 設備清單: d.model.equipment.length >= 5, 初期投資: a.sugFund > 0, 定價: d.model.product.price > 0, 食譜: d.recipe.steps.length >= 4, 備料清單: E.purchase(a.m, b.prep).length > 0, 時間表: !!a.sched.wake && !!a.sched.finish, 淨收入: true, 每小時: true, 四情境: E.SCN.every(([k]) => d.model.scenarios[k]), 回本: true, 法規: d.legal.length >= 5 && d.legal.every(x => x.tag), 試賣停損: d.trial.stop.length > 0 && d.trial.minCost > 0, 最終建議: ['go', 'adj', 'data', 'no'].includes(d.verdict.code) };
  for (const [k, v] of Object.entries(need)) assert.ok(v, `${f} 缺 ${k}`);
  // 每個來源要有網址與日期
  d.sources.forEach(s => assert.ok(s.url.startsWith('http') && s.date, f + ' 來源 ' + s.id));
  // 食譜 5 種份量都能算
  [10, 30, 50, 100, 200].forEach(n => assert.ok(E.scaleRecipe(d.recipe, n).batches >= 1));
  console.log(f, 'OK', a.sched.wake, '→', a.sched.finish, E.money(a.sc.base.month));
}
