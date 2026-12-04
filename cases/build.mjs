// 產生研究資料（輸入＋文字），數字由引擎計算後寫進結論文字。
// 用法：node cases/build.mjs → out/onigiri.json、out/dumpling.json
import * as E from '../engine.js';
import { onigiri, onigiriChecks, setMoney } from './onigiri.mjs';
import { dumpling, dumplingChecks, selfModel } from './dumpling.mjs';
import { LEGAL_COMMON } from './common.mjs';
import fs from 'node:fs';
setMoney(E.money);
const M = E.money, r1 = x => E.round(x, 1);

function verdictOf(a, extra) {
  const b = a.sc.base, w = a.m.wagePerHour;
  let code;
  if (b.takeHome <= 0) code = 'no';
  else if (b.perHour >= w && a.sc.cons.takeHome > 0) code = 'go';
  else code = 'adj';
  const parts = [
    `基準情境每天帶回家 ${M(b.takeHome)}、每月 ${M(b.month)}，每天工作 ${r1(b.hours)} 小時，平均每小時 ${M(b.perHour)}${b.perHour < w ? `，低於基本工資時薪 ${M(w)}` : ''}。`,
    `扣掉自己合理薪資後，每月經營利潤 ${M(b.monthTrue)}。`,
    `每天至少賣 ${a.be.cash} 份才不虧現金；要付得起自己基本工資要賣 ${a.be.withWage} 份。`,
    `慘淡情境每月 ${M(a.sc.bad.month)}。`,
    extra,
  ];
  return { code, text: parts.join('') };
}
function resolve(d) {
  const S = d.sources;
  d.sources = Object.entries(S).map(([id, s]) => ({ id, ...s }));
  d.legal = LEGAL_COMMON.map(x => ({ ...x, url: S[x.url]?.url || '' }));
  for (const i of d.model.product.ingredients) if (i.basis && !i.note?.includes(i.basis)) i.note = (i.note ? i.note + ' ' : '') + i.basis;
  return d;
}
function summary(a) { const b = a.sc.base; return { month: Math.round(b.month), perHour: Math.round(b.perHour), wake: a.sched.wake, fund: a.sugFund }; }

// 飯糰
{
  const d = resolve(structuredClone(onigiri));
  const a = E.analyze(d.model);
  if (a.errs.length) throw new Error(a.errs.join());
  d.checks = onigiriChecks(a);
  const needed = Math.ceil(a.be.withWage);
  d.verdict = verdictOf(a, `結論：生意本身有賺，但一個人做、40 元一顆，要每天賣到約 ${needed} 顆才算付得起自己的時間。建議先在自己五福市場攤位的早市加賣 2–4 週（最少約 ${M(d.trial.minCost)}），同時試 45 元加蛋版、把滷蛋菜脯改成一次做 2–3 天份來縮短工時，確認真實銷量後再決定要不要買設備、租攤位。`);
  d.summary = summary(a); d.researchedAt = '2026-12-04';
  fs.mkdirSync('out', { recursive: true }); fs.writeFileSync('out/onigiri.json', JSON.stringify(d));
  console.log('飯糰', d.verdict.code, d.summary, 'unit', r1(a.unit.total), 'sched', a.sched.wake, a.sched.finish, r1(a.sched.workHours), 'be', a.be);
}
// 蒸餃
{
  const d = resolve(structuredClone(dumpling));
  // makeBuy 裡的 model 會原樣存進資料庫，前端用引擎重算
  const a = E.analyze(d.model), aS = E.analyze(selfModel);
  if (a.errs.length || aS.errs.length) throw new Error(a.errs.concat(aS.errs).join());
  d.checks = dumplingChecks(a, aS, M);
  d.verdict = verdictOf(a, `自己包的方案每小時只有 ${M(aS.sc.base.perHour)}（每天 ${r1(aS.sched.workHours)} 小時），比批發更差。最大的不確定是冷凍蒸餃批發價（還沒拿到報價）和鳳山手工老店的競爭。結論：先拿到 2–3 家批發報價與樣品，在自己的攤位早市小量試賣（最少約 ${M(d.trial.minCost)}），不要先買冷凍櫃或租攤位。`);
  if (d.verdict.code === 'go') d.verdict.code = 'adj';
  d.summary = summary(a); d.researchedAt = '2026-12-04';
  fs.writeFileSync('out/dumpling.json', JSON.stringify(d));
  console.log('蒸餃', d.verdict.code, d.summary, 'unit', r1(a.unit.total), 'sched', a.sched.wake, a.sched.finish, r1(a.sched.workHours), 'be', a.be);
  console.log('自己包', summary(aS), r1(aS.unit.total), r1(aS.sched.workHours), aS.sched.wake);
}
