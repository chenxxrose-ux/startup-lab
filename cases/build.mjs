// 產生研究資料（只有輸入與文字，數字全部由引擎在網站上即時計算）。
// 用法：node cases/build.mjs → out/onigiri.json、out/dumpling.json；再用 tools/sql.mjs 產生寫入資料庫的 SQL（不需要重新部署網站）
import * as E from '../engine.js';
import { onigiri, onigiriChecks, onigiriModes, onigiriPlans, setMoney } from './onigiri.mjs';
import { dumpling, dumplingChecks, dumplingModes, dumplingPlans, selfModel } from './dumpling.mjs';
import { LEGAL_COMMON } from './common.mjs';
import fs from 'node:fs';
setMoney(E.money);
const M = E.money;

function resolve(d) {
  const S = d.sources;
  d.sources = Object.entries(S).map(([id, s]) => ({ id, ...s }));
  d.legal = LEGAL_COMMON.map(x => ({ ...x, url: S[x.url]?.url || '' }));
  for (const i of d.model.product.ingredients) if (i.basis && !i.note?.includes(i.basis)) i.note = (i.note ? i.note + ' ' : '') + i.basis;
  d.schema = 2; d.depth = 'deep';
  return d;
}
function summary(a) { const b = a.sc.base; return { month: Math.round(b.month), perHour: Math.round(b.perHour), wake: a.sched.wake, fund: a.sugFund, stage: a.mat.stage, code: a.verdict.code }; }
fs.mkdirSync('out', { recursive: true });

{
  const d = resolve(structuredClone(onigiri));
  const a = E.analyze(d.model);
  if (a.errs.length) throw new Error(a.errs.join());
  d.checks = onigiriChecks(a);
  d.modes = onigiriModes; d.plans = onigiriPlans;
  d.advice = '先在自己五福市場攤位的早市加賣 2–4 週，同時試 45 元版本、把滷蛋菜脯改成一次做 2–3 天份來縮短工時；確認真實銷量後再決定要不要買設備、租攤位。';
  d.verdict = { code: a.verdict.code };
  d.summary = summary(a); d.researchedAt = '2026-12-04';
  fs.writeFileSync('out/onigiri.json', JSON.stringify(d));
  console.log('飯糰', d.summary);
}
{
  const d = resolve(structuredClone(dumpling));
  const a = E.analyze(d.model), aS = E.analyze(selfModel);
  if (a.errs.length || aS.errs.length) throw new Error(a.errs.concat(aS.errs).join());
  d.checks = dumplingChecks(a, aS, M);
  d.modes = dumplingModes; d.plans = dumplingPlans;
  d.advice = '先拿到 2–3 家批發報價與樣品，在自己的攤位早市小量試賣，不要先買冷凍櫃或租攤位。自己包的版本每小時更低，先不考慮。';
  d.verdict = { code: a.verdict.code };
  d.summary = summary(a); d.researchedAt = '2026-12-04';
  fs.writeFileSync('out/dumpling.json', JSON.stringify(d));
  console.log('蒸餃', d.summary, '自己包', summary(aS));
}
