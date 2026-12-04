import * as E from './engine.js';

const SB = 'https://bhaxitqzdrcndshxgvtx.supabase.co/rest/v1/rpc/';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYXhpdHF6ZHJjbmRzaHhndnR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3MjQzNTYsImV4cCI6MjEwNzMwMDM1Nn0.IsCAAhW3qXim5Hp8aCSlyMq5MJoyHVKLD8h0Wq7lZKI';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = E.money, R1 = x => E.round(x, 1);
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };

// 讀取公開；寫入需要這支手機的授權碼（第一次寫入時輸入一次密碼換取，之後記住）
let TOK = ls.get('sl_tok') || '', DB = null, LIB = null;

async function rpc(fn, args) {
  const r = await fetch(SB + fn, { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'content-type': 'application/json' }, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) { let m = t; try { m = JSON.parse(t).message || t; } catch {} throw new Error(m.slice(0, 160)); }
  return t ? JSON.parse(t) : null;
}
// 寫入：沒授權就先配對
async function w(fn, args) {
  try { return await rpc(fn, { p_pin: TOK, ...args }); }
  catch (e) { if (e.message.includes('need pair')) { await pair(); return rpc(fn, { p_pin: TOK, ...args }); } throw e; }
}
function pair() {
  return new Promise((ok, no) => {
    const d = document.createElement('div'); d.className = 'sheet';
    d.innerHTML = `<div class="card"><b>這支手機第一次修改資料</b><p class="sm mute">輸入一次密碼，之後這支手機就不用再輸入。看資料不需要密碼。</p><input id="pp" inputmode="numeric" type="password" autocomplete="current-password" style="margin-top:10px"><div id="pe"></div><div style="display:flex;gap:8px;margin-top:12px"><button class="btn" id="pgo">確認</button><button class="btn ghost" id="px">取消</button></div></div>`;
    document.body.append(d); $('#pp').focus();
    $('#px').onclick = () => { d.remove(); no(new Error('已取消')); };
    $('#pgo').onclick = async () => {
      try { TOK = await rpc('sl_pair', { p_pin: $('#pp').value.trim(), p_label: navigator.userAgent.slice(0, 60) }); ls.set('sl_tok', TOK); DB && (DB.canWrite = true); d.remove(); ok(); }
      catch (e) { $('#pe').innerHTML = `<div class="err">${e.message.includes('locked') ? '錯太多次，一小時後再試' : '密碼不對'}</div>`; }
    };
  });
}
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 2600); }
async function load() { DB = await rpc('sl_read', { p_pin: TOK }); cache.clear(); }

const TAG = { ok: ['已查證', 't-ok'], est: ['合理推估', 't-est'], tbd: ['待確認', 't-tbd'] };
const tag = t => t && TAG[t] ? `<span class="tag ${TAG[t][1]}">${TAG[t][0]}</span>` : '';
const VERD = { go: ['建議進行小規模試賣', 'go', '可以小規模試賣'], adj: ['調整經營模式後再試賣', 'adj', '調整後再試賣'], data: ['資料不足，暫不建議投入資金', 'data', '資料不足'], no: ['不建議創業', 'no', '不建議'] };
const DEPTH = { quick: '快速評估', deep: '深度研究', live: '實戰創業' };
const hrs = x => R1(x) + ' 小時';
const pb = x => x == null ? '無法回本' : R1(x) + ' 個月';

// ---------- 模型（套用使用者調整） ----------
function modelOf(p) {
  const d = p.data; if (!d || !d.model) return null;
  const m = structuredClone(d.model), o = p.overrides || {};
  if (o.price) m.product.price = +o.price;
  if (o.open) m.openTime = o.open; if (o.close) m.closeTime = o.close;
  if (o.days) m.daysPerMonth = +o.days;
  if (o.sold) for (const k in o.sold) if (m.scenarios[k] && o.sold[k]) { const s = m.scenarios[k], diff = s.prep - s.sold; s.sold = +o.sold[k]; s.prep = s.sold + diff; }
  if (o.ing) for (const x of m.product.ingredients) if (o.ing[x.name] != null && o.ing[x.name] !== '' && +o.ing[x.name] !== x.packPrice) { x.packPrice = +o.ing[x.name]; x.tag = 'ok'; x.note = '使用者輸入的報價'; }
  if (o.rent != null && o.rent !== '') { const r = m.fixedMonthly.find(x => x.rent); if (r) { r.amount = +o.rent; r.tag = 'ok'; } }
  if (o.startDate) m.startDate = o.startDate;
  if (o.targetWage) m.targetWage = +o.targetWage;
  if (o.livingDraw != null && o.livingDraw !== '') m.livingDraw = +o.livingDraw;
  if (o.policy) m.policy = { ...(m.policy || {}), mode: o.policy };
  if (o.existingMonthly != null && o.existingMonthly !== '') m.tax = { ...(m.tax || {}), existingMonthly: +o.existingMonthly };
  return m;
}
const quotedOf = p => { const o = p.overrides?.ing || {}, q = {}; for (const x of p.data.model.product.ingredients) if (o[x.name] != null && o[x.name] !== '' && +o[x.name] !== x.packPrice) q[x.name] = true; return q; };
const cache = new Map();
function A(p) {
  const key = p.id + JSON.stringify(p.overrides) + p.version + (p.logs || []).length;
  if (!cache.has(key)) {
    const m = modelOf(p);
    let a = null;
    try { a = m ? E.analyze(m, { validate: p.overrides?.validate || {}, logs: p.logs || [], quoted: quotedOf(p) }) : null; } catch (e) { a = { error: e.message }; }
    cache.set(key, a);
  }
  return cache.get(key);
}
const ok = a => a && !a.error;
// 方案修補套在「已含使用者調整」的模型上
const modesOf = (p, list) => list?.length ? E.compareModes(modelOf(p), list) : [];

// 下一步：先做最影響結果、最便宜的確認
function nextStep(a, d) {
  const p = a.mat.pending;
  const first = p.find(x => x.k === 'quotes') || p.find(x => x.k === 'stall') || p.find(x => x.k === 'recipe') || p[0];
  const map = { quotes: '先打電話問報價（研究裡有詢價清單和話術）', stall: '先問市場管委會：能不能加賣、租金多少', recipe: '先在家試做一次，記下份量、時間、成本', schedule: '試做時計時，每個步驟幾分鐘', legal: '打國稅局 0800-000-321、問衛生局登錄', sales: '在自己攤位小量試賣，每天記 5 個數字' };
  return first ? map[first.k] : (a.verdict.code === 'no' ? '換一個商品研究' : '照試賣計畫開始');
}
function verdictText(a, d) {
  const b = a.sc.base, w = a.m.wagePerHour, v = a.verdict;
  const pt = { go: '以目前數字看值得小規模試賣', adj: '有賺，但一個人做時薪偏低，要調整經營方式', no: '目前條件下會虧錢', data: '' }[v.profit];
  const s = [`獲利評估：${pt}。基準情境每月現金所得 ${M(b.month)}，平均每小時 ${M(b.perHour)}（以被占用時間算 ${M(b.perHourOcc)}）${b.perHour < w ? `，低於最低工資 ${M(w)}` : ''}。`];
  if (a.mat.stage === 1) s.push(`研究可信度：第一階段，${a.mat.pending.filter(x => ['quotes', 'stall', 'recipe'].includes(x.k)).map(x => x.text).join('；')}，所以還不能當投入資金的依據。`);
  if (d.advice) s.push(d.advice);
  return s.join('');
}

// ---------- 首頁 ----------
const EX = ['我想在鳳山賣飯糰。', '飯糰、蛋餅、蘿蔔糕、肉包（一次比較）', '我有五萬元，想做早上賣到中午的小生意。', '有沒有每天能淨賺兩千元的小吃？'];
function home() {
  const ps = DB.projects;
  const busy = ps.filter(p => (p.status === 'queued' || p.status === 'researching') && !(p.data && p.data.model));
  const shown = ps.filter(p => p.data && p.data.model);
  const depth = ls.get('sl_depth') || 'quick';
  return `<h1>小本創業研究室</h1>
  <div class="card"><b>想做什麼生意？</b><p class="sm mute">說想法和希望的生活、收入條件就好。一行一個，可以一次送很多個。</p>
  <textarea id="ask" placeholder="例：我想在鳳山賣飯糰，一個人做，不想 4 點前起床" style="margin-top:10px"></textarea>
  <div class="chips">${EX.map(x => `<button class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  <div class="seg seg3" id="dseg">${['quick', 'deep'].map(k => `<button data-d="${k}" class="${k === depth ? 'on' : ''}">${DEPTH[k]}</button>`).join('')}</div>
  <p class="xs mute" id="dnote">${depth === 'quick' ? '先算值不值得做：資金、成本、售價、銷量、所得、時薪、起床下班、最大風險。' : '完整研究：供應商、配方、設備、產能、排程、法規、試賣計畫。'}</p>
  <button class="btn full" id="send" style="margin-top:10px">開始研究</button>
  <p class="xs mute">送出後在討論串跟 Claude 說一聲。研究結果直接寫進資料庫，不用等網站更新，完成的部分會先出現。</p></div>
  ${busy.length ? `<h2>排隊中</h2>${busy.map(p => `<div class="card"><div class="row"><b>${esc(p.title)}</b><span class="tag t-est">${DEPTH[p.depth] || ''}・${p.status === 'queued' ? '排隊中' : '研究中'}</span></div>${(p.progress || []).slice(-1).map(x => `<p class="xs mute">${esc(x.msg)}</p>`).join('')}</div>`).join('')}` : ''}
  <h2>我的研究專案</h2>
  ${shown.length ? shown.map(card).join('') : '<p class="mute">還沒有完成的研究。</p>'}
  ${ps.filter(p => p.status === 'failed').map(p => `<div class="card"><div class="row"><b>${esc(p.title)}</b><span class="tag t-tbd">研究失敗</span></div>${(p.progress || []).slice(-1).map(x => `<p class="sm">${esc(x.msg)}</p>`).join('')}</div>`).join('')}
  <a class="btn ghost full" href="#lib" style="margin-top:16px">共用研究資料庫</a>`;
}
function card(p) {
  const a = A(p); if (!ok(a)) return `<div class="card"><b>${esc(p.title)}</b><p class="err">計算失敗：${esc(a?.error || '')}</p></div>`;
  const b = a.sc.base, v = VERD[a.verdict.code], st = E.STAGES[a.mat.stage], s = b.sched;
  return `<a class="card pj" href="#p/${p.id}"><div class="row"><b>${esc(p.data.title)}</b><span class="tag ${v[1] === 'go' ? 't-ok' : v[1] === 'no' ? 't-tbd' : 't-est'}">${v[2]}</span></div>
  <p class="xs mute">${DEPTH[p.depth] || ''}・${st[0]}${p.status === 'researching' ? '・<b>還在補資料</b>' : ''}</p>
  <div class="row" style="margin-top:6px;align-items:flex-end"><span class="sm mute">每月現金所得（基準）</span><span class="v" style="font-size:24px">${M(b.month)}</span></div>
  <div class="grid3" style="margin-top:8px"><div class="kpi"><span>每天賣</span><b>${b.sold} 份</b></div><div class="kpi"><span>每天賺</span><b>${M(b.takeHome)}</b></div><div class="kpi"><span>每小時實得</span><b>${M(b.perHourOcc)}</b></div>
  <div class="kpi"><span>起床</span><b>${s.wake}</b></div><div class="kpi"><span>下班</span><b>${s.finish}</b></div><div class="kpi"><span>每天占用</span><b>${hrs(b.occ)}</b></div></div>
  <p class="sm" style="margin-top:8px">準備資金 <b>${M(a.sugFund)}</b>・最壞情況每月 <b>${M(a.sc.bad.month)}</b>・未確認 ${a.mat.pending.length} 項</p>
  <p class="sm"><b>下一步：</b>${esc(nextStep(a, p.data))}</p></a>`;
}

// ---------- 專案 ----------
const SECS = [['sum', '結論'], ['goal', '想賺多少'], ['mode', '經營方式'], ['plan', '改善方案'], ['scn', '獲利回本'], ['risk', '風險敏感'], ['day', '每日排程'], ['cost', '成本'], ['buy', '備料採購'], ['recipe', '食譜試作'], ['make', '自製或批發'], ['sup', '供應商'], ['eq', '設備預算'], ['mkt', '市場競爭'], ['law', '法規食安'], ['trial', '試賣停損'], ['log', '營運紀錄'], ['src', '資料來源']];
function project(p, cur = 'sum') {
  const a = A(p), d = p.data, m = a.m, b = a.sc.base, u = a.unit, v = VERD[a.verdict.code];
  const S = {}, todo = n => `<div class="note">「${n}」在${DEPTH[p.depth] || '這份研究'}還沒做。覺得值得的話，按結論頁的「深入研究」。</div>`;
  const quick = p.depth === 'quick';

  // 結論
  const st = E.STAGES[a.mat.stage], val = p.overrides?.validate || {};
  S.sum = `${p.status === 'researching' ? '<div class="note">這份研究還在補資料，下面是已經完成、有依據的部分。</div>' : ''}
  <div class="card verdict ${v[1]}"><span class="xs mute">最終建議</span><div class="vt">${v[0]}</div><p class="sm">${esc(verdictText(a, d))}</p></div>
  <div class="card"><div class="row"><b>研究可信度</b><span class="tag ${a.mat.stage === 3 ? 't-ok' : a.mat.stage === 2 ? 't-est' : 't-tbd'}">${st[0]}</span></div><p class="sm mute">${st[1]}</p>
  ${a.mat.pending.length ? `<p class="sm" style="margin-top:8px"><b>還不可靠的數字</b></p><ul class="li">${a.mat.pending.map(x => `<li class="sm">${esc(x.text)}</li>`).join('')}</ul>` : ''}
  <div class="okbox" style="background:var(--brand-soft);color:var(--ink)"><b>下一步：</b>${esc(nextStep(a, d))}</div>
  <details style="margin-top:10px"><summary>我已經確認的事（勾了會重新判斷階段）<span class="s">${E.CHECKS.filter(([k]) => val[k]).length}/${E.CHECKS.length}</span></summary><div class="in">${E.CHECKS.map(([k, n]) => `<label class="ck"><input type="checkbox" data-val="${k}" ${val[k] ? 'checked' : ''}> ${n}</label>`).join('')}<p class="xs mute">在「調整」頁輸入實際報價，那項原料就算已確認。營運紀錄滿 14 天，銷量就算有依據。</p></div></details></div>
  <div class="card"><span class="sm mute">每月現金所得（基準情境，扣完所有支出，還沒扣自己的時間成本）</span><div class="big">${M(b.month)}</div>
  <div class="grid2">
   <div class="kpi"><span>要準備多少錢</span><b>${M(a.sugFund)}</b><small>開業花掉 ${M(a.spent)}＋押金 ${M(a.deposit)}＋保留週轉金 ${M(a.workingCapital)}</small></div>
   <div class="kpi"><span>每天要賣（基準）</span><b>${b.sold} 份</b><small>備 ${b.prep} 份・不虧錢至少 ${a.be.cash ? a.be.cash.sold : '—'} 份</small></div>
   <div class="kpi"><span>每天賺</span><b>${M(b.takeHome)}</b><small>營業額 ${M(b.revenue)}</small></div>
   <div class="kpi"><span>每小時實得</span><b>${M(b.perHourOcc)}</b><small>只算動手時間 ${M(b.perHour)}</small></div>
   <div class="kpi"><span>起床 → 下班</span><b>${b.sched.wake} → ${b.sched.finish}</b><small>${b.sched.sleep} 前要睡</small></div>
   <div class="kpi"><span>每天被工作占用</span><b>${hrs(b.occ)}</b><small>實際動手 ${hrs(b.hours)}</small></div>
   <div class="kpi"><span>最壞情況（慘淡）</span><b>${M(a.sc.bad.month)}/月</b><small>${a.sc.bad.month < 0 ? `週轉金撐 ${R1(a.survive)} 個月` : '不虧現金，但收入很低'}</small></div>
   <div class="kpi"><span>設備與開辦費回收</span><b>${pb(b.pay.noSalary)}</b><small>每月留 ${M(m.livingDraw)} 生活費：${pb(b.pay.withLiving)}</small></div>
  </div>
  ${a.errs.length ? `<div class="err">驗算發現問題：${a.errs.map(esc).join('；')}</div>` : `<p class="xs mute" style="margin-top:10px">所有金額由程式計算，並用第二套公式驗算通過。銷量是推估，不是已知事實。</p>`}
  <button class="btn ghost full noprint" id="adj" style="margin-top:12px">調整售價、銷量、報價、開業日期</button></div>
  <div class="noprint" style="margin-top:10px">${quick ? `<button class="btn full" id="deep">值得，深入研究</button>` : p.depth === 'deep' ? `<button class="btn ghost full" id="live">要投入：做實戰計畫（詢價、試作、採購、開業）</button>` : ''}</div>
  ${(d.assumptions || []).length ? `<details><summary>這份研究用了哪些假設<span class="s">${d.assumptions.length} 項</span></summary><div class="in"><ul class="li">${d.assumptions.map(x => `<li>${esc(x.text)} ${tag(x.tag)}</li>`).join('')}</ul></div></details>` : ''}`;

  // 想賺多少
  const tg = +(ls.get('sl_target_' + p.id) || 50000);
  S.goal = `<div class="card"><b>我想每月帶回家</b><div class="chips" id="tgs">${E.TARGETS.map(t => `<button class="chip ${t === tg ? 'on' : ''}" data-t="${t}">${t / 10000} 萬</button>`).join('')}</div><div id="tgo">${goalHtml(a, tg)}</div></div>
  <p class="xs mute">「帶回家」是扣完食材、包材、租金、稅、水電後的現金，還沒扣自己的時間成本。備貨照「${E.POLICIES.find(x => x[0] === (m.policy?.mode || 'buffer'))[1]}」。</p>`;

  // 經營方式
  const modes = modesOf(p, d.modes);
  S.mode = modes.length ? `<p class="sm mute">比較的是「新增」的投入、所得與工時；銷量都沿用同一份估計，沒有為了好看加高。</p>${modes.map(x => modeCard(x)).join('')}` : todo('經營方式比較');

  // 改善方案
  const plans = modesOf(p, d.plans);
  const bestOcc = Math.max(b.perHourOcc, ...plans.filter(x => x.calc).map(x => x.calc.perHourOcc));
  S.plan = plans.length ? `<div class="card"><table><tr><th>方案</th><th>每月</th><th>每小時</th><th>資金</th></tr><tr><td>目前方案</td><td>${M(b.month)}</td><td>${M(b.perHourOcc)}</td><td>${M(a.spent + a.deposit)}</td></tr>
  ${plans.map(x => x.calc ? `<tr><td>${esc(x.name)}<div class="xs mute">${esc(x.why || '')}${x.calc.issues.length ? '・' + esc(x.calc.issues.join('；')) : ''}</div></td><td>${M(x.calc.month)}</td><td>${M(x.calc.perHourOcc)}</td><td>${M(x.calc.invest)}</td></tr>` : '').join('')}</table>
  <p class="xs mute">每小時以「被占用時間」計。起床時間：${plans.filter(x => x.calc).map(x => `${esc(x.name)} ${x.calc.wake}`).join('、')}。</p></div>
  ${bestOcc < m.wagePerHour * 0.75 ? `<div class="err">所有方案每小時都低於 ${M(m.wagePerHour * 0.75)}（最低工資的 75%），建議淘汰這個項目，研究其他商品。</div>` : ''}` : todo('改善方案');

  // 獲利與回本
  const rowsScn = (lbl, f) => `<tr><td>${lbl}</td>${E.SCN.map(([k]) => `<td>${f(a.sc[k])}</td>`).join('')}</tr>`;
  S.scn = `<div class="card"><b>每月獲利，分五層看</b><div class="scroll"><table style="margin-top:8px"><tr><th></th>${E.SCN.map(([, n]) => `<th>${n}</th>`).join('')}</tr>
  ${rowsScn('每天賣／備', s => `${s.sold}/${s.prep}`)}
  ${rowsScn('① 營業額', s => M(s.monthRevenue))}${rowsScn('② 現金所得', s => `<b>${M(s.month)}</b>`)}${rowsScn('③ 扣折舊', s => M(s.monthOperating))}
  ${rowsScn('④ 扣時間成本', s => M(s.monthTrue))}${rowsScn('⑤ 留生活費後', s => M(s.monthAfterDraw))}
  ${rowsScn('每天占用', s => hrs(s.occ))}${rowsScn('每小時實得', s => M(s.perHourOcc))}</table></div>
  <p class="xs mute">② 扣掉食材、包材、租金、水電、稅；④ 時間成本以最低工資 ${M(m.wagePerHour)}/小時 × 動手時數計，這是機會成本比較基準，不是法定要付給自己的薪水。</p></div>
  <div class="card"><b>三種回收時間</b><div class="scroll"><table style="margin-top:8px"><tr><th></th>${E.SCN.map(([, n]) => `<th>${n}</th>`).join('')}</tr>
  ${rowsScn('不領薪水', s => pb(s.pay.noSalary))}${rowsScn('先留生活費', s => pb(s.pay.withLiving))}${rowsScn('扣勞動報酬', s => pb(s.pay.economic))}</table></div>
  <p class="xs mute">「不領薪水」＝賺的錢全部拿來收回設備與開辦費；「先留生活費」＝每月先拿 ${M(m.livingDraw)} 生活費，剩下的才回收；「扣勞動報酬」＝每月先扣時間成本（經濟回本）。⑤ 也是先留 ${M(m.livingDraw)}。以 36 個月累積現金流計，前 3 個月銷量 60%、80%、90%；押金可退，不算在回收金額。「無法回本」＝目前經營條件下 36 個月內收不回來。</p></div>
  <div class="card"><b>資金怎麼用</b><table style="margin-top:8px"><tr><td>開業前實際花掉（設備＋開辦費）</td><td>${M(a.spent)}</td></tr><tr><td>押金（可退）</td><td>${M(a.deposit)}</td></tr>
  <tr><td>保留週轉金（不是花掉的錢）</td><td>${M(a.workingCapital)}</td></tr><tr><td>最高資金占用（含爬坡期）</td><td>${M(a.peakNeed)}</td></tr><tr><td><b>建議準備</b></td><td><b>${M(a.sugFund)}</b></td></tr></table></div>
  <details><summary>累積現金流（基準）<span class="s">第 0–12 月</span></summary><div class="in"><table><tr><th>月</th><th>日銷量</th><th>當月</th><th>累積</th></tr>
  ${b.cash.rows.filter(r => [0, 1, 2, 3, 6, 9, 12].includes(r.month)).map(r => `<tr><td>${r.month === 0 ? '開業前' : '第 ' + r.month + ' 月'}</td><td>${r.sold ?? '—'}</td><td>${M(r.net)}</td><td>${M(r.cum)}</td></tr>`).join('')}</table></div></details>
  <div class="card"><b>損益兩平（逐量計算）</b><p class="sm mute">每天至少要賣幾份</p>
  ${E.POLICIES.map(([k, n]) => { const be = E.breakeven(m, { ...(m.policy || {}), mode: k }); const c = x => x ? `<b>${x.sold}</b> 份${x.ok ? '' : `<span class="xs" style="color:var(--bad)">（${esc(x.issues[0])}）</span>`}` : '達不到'; return `<div style="padding:10px 0;border-top:1px solid var(--line)"><b class="sm">${n}${k === (m.policy?.mode || 'buffer') ? '（本研究）' : ''}</b><p class="sm">不虧現金 ${c(be.cash)}・留生活費 ${c(be.living)}</p><p class="sm">付得起時間成本 ${c(be.withWage)}</p></div>`; }).join('')}
  <p class="xs mute">每天賣出份數；會一併檢查一個人尖峰能不能出餐、要幾點起床、有沒有超過研究的樂觀銷量。</p></div>`;

  // 風險與敏感度
  const main = m.product.ingredients.map((x, i) => ({ i, c: E.ingredientCost(x).cost })).sort((x, y) => y.c - x.c)[0];
  const bump = main ? E.perUnitBump(m, main.i, 0.5) : null;
  S.risk = `<div class="card"><b>最影響獲利的因素</b><table style="margin-top:8px">${a.sens.slice(0, 5).map(x => `<tr><td>${esc(x.label)} ${tag(x.tag)}<div class="xs mute">${esc(x.unitText || '')}</div></td><td style="color:${x.delta < 0 ? 'var(--bad)' : 'var(--good)'}">${M(x.delta)}/月</td></tr>`).join('')}</table>
  ${bump && bump.pieces > 1 ? `<p class="sm" style="margin-top:8px">${esc(bump.name)}每顆貴 0.5 元：每天備 ${Math.round(bump.perDay)} 顆 × ${m.daysPerMonth} 天，每月多 <b>${M(bump.monthly)}</b>（未計額外耗損）。</p>` : ''}</div>
  <div class="card"><b>壓力測試</b><table style="margin-top:8px"><tr><th>情況</th><th>每月</th><th>3 個月缺口</th></tr>${a.stress.map(x => `<tr><td>${esc(x.label)}</td><td>${M(x.month)}</td><td>${x.gap3 ? M(x.gap3) + (x.withinReserve ? '' : '<div class="xs" style="color:var(--bad)">超過週轉金</div>') : '—'}</td></tr>`).join('')}</table>
  <p class="xs mute">週轉金 ${M(a.workingCapital)}。停損條件見「試賣停損」。</p></div>
  ${(d.checks || []).length ? `<details><summary>假設重新檢查<span class="s">${d.checks.length} 項</span></summary><div class="in"><table>${d.checks.map(c => `<tr><td>${esc(c.q)}<div class="xs mute">${esc(c.result)}</div></td><td>${c.ok ? '<span class="tag t-ok">通過</span>' : '<span class="tag t-tbd">注意</span>'}</td></tr>`).join('')}</table></div></details>` : ''}
  ${(d.risks || []).map(x => `<div class="card"><div class="row"><b>${esc(x.name)}</b><span class="tag ${x.level === '高' ? 't-tbd' : 't-est'}">${esc(x.level)}</span></div><p class="sm">${esc(x.text)}</p></div>`).join('')}`;

  // 排程
  const sch = b.sched, slow = E.schedule(m.tasks || [], b.prep, m.openTime, m.closeTime, { ...m.schedOpt, sold: b.sold, existing: m.existingWork, sellShared: m.sellShared, perOrderMins: m.limits?.perOrderMins, slow: 1.3 });
  const li = (x, wait) => `<li class="${wait ? 'w' : ''}"><span class="t">${E.clock(x.at)}–${E.clock(x.to)}</span><span class="d">${esc(x.name)}${x.hands ? '' : x.attend ? '<small>等待，但人要在旁邊</small>' : '<small>機器在跑，可同時做別的</small>'}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span></li>`;
  const perWeek = m.daysPerMonth / 4.33;
  S.day = `<div class="card"><div class="grid3" style="margin-top:0"><div class="kpi"><span>起床</span><b>${sch.wake}</b></div><div class="kpi"><span>開賣</span><b>${sch.open}</b></div><div class="kpi"><span>下班</span><b>${sch.finish}</b></div></div>
  <table style="margin-top:10px"><tr><td>實際動手（含營業）</td><td>${hrs(sch.workHours)}</td></tr><tr><td>等待但人要在場</td><td>${sch.attendMins} 分</td></tr><tr><td>可自由運用的等待</td><td>${sch.freeMins} 分</td></tr>
  <tr><td>營業占用</td><td>${R1(sch.sellWorkMins / 60)} 小時</td></tr><tr><td>前一晚工作</td><td>${R1(sch.prevHandsMins / 60)} 小時（${sch.prevStart}–${sch.prevEnd}）</td></tr>
  <tr><td><b>每天總占用</b></td><td><b>${hrs(sch.occupiedHours)}</b></td></tr><tr><td>每週工作（約 ${R1(perWeek)} 天）</td><td>${hrs(sch.occupiedHours * perWeek)}</td></tr><tr><td>睡眠</td><td>${sch.sleep}–${sch.wake}，約 ${hrs(sch.sleepHours)}</td></tr></table>
  <p class="xs mute">工時是估計，還沒實測。若每個步驟都慢 30%：${slow.wake} 起床、${slow.finish} 下班。銷量一改，整份時間表會重算。${esc(d.weekRest || '')}</p>
  ${sch.tooEarly ? `<div class="note">起床時間早於 03:30，建議減量、前一天先備料，或加一台設備。</div>` : ''}${sch.conflicts.map(x => `<div class="err">${esc(x)}</div>`).join('')}
  ${(m.tasks || []).length ? `<h3>前一天晚上</h3><ul class="tl">${sch.prev.map(x => li(x)).join('') || '<li><span class="d mute">不用準備</span></li>'}</ul>
  <h3>營業當天</h3><ul class="tl"><li><span class="t">${sch.wake}</span><span class="d">起床、盥洗、交通緩衝</span></li>${sch.day.map(x => li(x, !x.hands)).join('')}
  <li><span class="t">${sch.open}–${sch.close}</span><span class="d"><b>營業</b>${(sch.during || []).map(x => `<small>${esc(x.name)}${x.note ? '：' + esc(x.note) : ''}</small>`).join('')}</span></li>
  ${sch.after.map(x => li(x)).join('')}<li><span class="t">${sch.finish}</span><span class="d"><b>下班</b></span></li></ul>` : ''}</div>
  ${(() => { const c = E.capacityCheck(m, b.sold, b); return `<details open><summary>產能檢查<span class="s">${c.ok ? '夠用' : '有問題'}</span></summary><div class="in"><p class="sm">尖峰一小時約 ${c.peak} 份${c.peakCap ? `，一個人加設備最多約 ${c.peakCap} 份` : ''}。${sch.rounds > 1 ? `主要設備要跑 ${sch.rounds} 輪。` : ''}</p>${c.issues.map(x => `<p class="sm" style="color:var(--bad)">${esc(x)}</p>`).join('')}${d.capacity ? `<p class="sm mute">${esc(d.capacity.text)}</p>` : ''}</div></details>`; })()}`;

  // 成本
  S.cost = `<div class="card"><div class="row"><b>每份成本</b><span class="v">${M(u.total)}</span></div>
  <table style="margin-top:8px"><tr><th>項目</th><th>進貨</th><th>單份用量</th><th>單份成本</th></tr>
  ${u.ing.map((x, i) => { const ing = m.product.ingredients[i]; return `<tr><td>${esc(ing.name)} ${tag(ing.tag)}<div class="xs mute">${esc(ing.note || '')}${ing.yield && ing.yield !== 1 ? ` 可用率 ${ing.yield}` : ''}${ing.loss ? ` 耗損 ${Math.round(ing.loss * 100)}%` : ''}${ing.storable ? ' 未製作可保存' : ''}</div></td><td>${ing.pack.qty}${ing.pack.unit}<br>${M(ing.packPrice)}</td><td>${ing.use.qty}${ing.use.unit}</td><td>${R1(x.cost)} 元</td></tr>`; }).join('')}
  <tr><td><b>食材小計</b></td><td></td><td></td><td><b>${R1(u.food)} 元</b></td></tr>
  ${u.pkg.map((x, i) => `<tr><td>${esc(x.name)} ${tag(m.product.packaging[i].tag)}<div class="xs mute">賣出才用</div></td><td>${m.product.packaging[i].packQty}入<br>${M(m.product.packaging[i].packPrice)}</td><td>${m.product.packaging[i].perUnit ?? 1}</td><td>${R1(x.cost)} 元</td></tr>`).join('')}
  <tr><td>水電瓦斯 ${tag(m.energyTag || 'est')}<div class="xs mute">每「製作」一份</div></td><td></td><td></td><td>${R1(u.energy)} 元</td></tr></table></div>
  <details><summary>每日、每月成本<span class="s">基準情境</span></summary><div class="in"><table>
  <tr><td>製作 ${b.prep} 份的食材與能源</td><td>${M(b.foodCost)}</td></tr><tr><td>包材（賣 ${b.sold} 份）</td><td>${M(b.packCost)}</td></tr>
  <tr><td>做好沒賣掉（${b.unsold} 份）</td><td>${M(b.wasteCost)}</td></tr>
  ${m.fixedMonthly.map(x => `<tr><td>${esc(x.name)} ${tag(x.tag)}</td><td>${M(x.amount)}/月</td></tr>`).join('')}
  <tr><td>營業稅（依營業額自動算）</td><td>${M(b.taxDay * m.daysPerMonth)}/月</td></tr>
  <tr><td>設備折舊</td><td>${M(m.depMonthly)}/月</td></tr><tr><td>時間成本（${hrs(b.hours)} × ${M(m.wagePerHour)}）</td><td>${M(b.ownWage)}/天</td></tr></table>
  <p class="xs mute">${esc(d.tax || '')}</p></div></details>`;

  // 備料
  const buy = E.purchase(m, b.prep), wk = E.purchase(m, b.prep, 6);
  S.buy = `<div class="card"><b>每天要準備（備 ${b.prep} 份）</b><table style="margin-top:8px"><tr><th>品項</th><th>需要</th><th>約</th></tr>${buy.map(x => `<tr><td>${esc(x.name)}</td><td>${x.needText}</td><td>${M(x.exact)}</td></tr>`).join('')}
  <tr><td><b>每天食材包材</b></td><td></td><td><b>${M(buy.reduce((s, x) => s + x.exact, 0))}</b></td></tr></table></div>
  <details><summary>每週採購清單（6 天）<span class="s">${M(wk.reduce((s, x) => s + x.cost, 0))}</span></summary><div class="in"><table><tr><th>品項</th><th>買幾包</th><th>金額</th></tr>${wk.map(x => `<tr><td>${esc(x.name)}<div class="xs mute">${esc(x.shelf)}</div></td><td>${x.packText}</td><td>${M(x.cost)}</td></tr>`).join('')}</table></div></details>
  ${(d.stock || []).length ? `<details><summary>進貨頻率、安全庫存、剩料處理</summary><div class="in"><ul class="li">${d.stock.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>` : ''}`;

  // 食譜
  const r = d.recipe, trials = p.overrides?.trials || [];
  S.recipe = r ? `<div class="card"><div class="row"><b>${esc(r.name)}</b>${tag('tbd')}</div><p class="xs mute">初始試作配方：鹽、糖、香辛料大批量時略減，醬汁與主料照比例，都要試作校正。</p>
  ${r.spec ? `<table style="margin-top:8px"><tr><td>每份標準</td><td class="tx">${esc(r.spec.portion)}</td></tr><tr><td>每批</td><td class="tx">${esc(r.spec.batch)}</td></tr><tr><td>容器設備</td><td class="tx">${esc(r.spec.containers)}</td></tr><tr><td>試作 ${r.spec.trialCost} 份成本</td><td class="tx">約 ${M(u.total * r.spec.trialCost)}</td></tr></table>` : ''}
  <div class="seg" id="rseg">${[10, 30, 50, 100, 200].map(n => `<button data-n="${n}" class="${n === 30 ? 'on' : ''}">${n} 份</button>`).join('')}</div><div id="rtab"></div>
  <h3>步驟</h3><ol class="li" style="padding-left:20px">${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
  <h3>保存與食安</h3><ul class="li">${r.safety.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>失敗原因與補救</h3><ul class="li">${r.fail.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>品質標準</h3><ul class="li">${r.qc.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  ${r.small ? `<div class="note"><b>小批量試作</b><br>${esc(r.small)}</div>` : ''}</div>
  <div class="card noprint"><b>試作紀錄</b><div class="form"><label>日期<input id="td" type="date" value="${today()}"></label><label>做了幾份<input id="tn" inputmode="numeric"></label><label>花多少錢<input id="tc" inputmode="numeric"></label><label>每份幾分鐘<input id="tm" inputmode="decimal"></label><label>每份重量（克）<input id="tw" inputmode="numeric"></label><label>口味 1–5 分<input id="tq" inputmode="numeric"></label></div><input id="tnote" placeholder="備註：太鹹、飯太濕…" style="margin-top:8px"><button class="btn full" id="tsave" style="margin-top:10px">儲存試作</button>
  ${trials.length ? `<table style="margin-top:10px"><tr><th>日期</th><th>份</th><th>每份成本</th><th>分/份</th><th>口味</th></tr>${trials.map(t => `<tr><td>${esc(t.d.slice(5))}</td><td>${t.n}</td><td>${t.n ? R1(t.c / t.n) + ' 元' : '—'}</td><td>${t.m || '—'}</td><td>${t.q || '—'}</td></tr>`).join('')}</table>` : ''}</div>` : todo('食譜');

  // 自製或批發
  S.make = (d.makeBuy || []).length ? d.makeBuy.map(x => `<div class="card"><b>${esc(x.item)}</b>
  ${x.options.map(o => { const ra = o.model === 'main' ? a : o.model ? E.analyze(o.model) : null; return `<div style="padding:12px 0 2px;border-top:1px solid var(--line);margin-top:12px"><div class="row"><b class="sm">${esc(o.way)}</b>${o.tag ? tag(o.tag) : ''}</div><p class="xs mute">${esc(o.note || '')}</p>
  ${ra ? `<div class="grid2"><div class="kpi"><span>每份成本</span><b>${M(ra.unit.total)}</b></div><div class="kpi"><span>每天占用</span><b>${hrs(ra.sc.base.occ)}</b></div><div class="kpi"><span>每小時實得</span><b>${M(ra.sc.base.perHourOcc)}</b></div><div class="kpi"><span>每月現金所得</span><b>${M(ra.sc.base.month)}</b></div></div>` : `<p class="sm">成本：${esc(o.cost || '—')}・工時：${esc(o.hours || '—')}</p>`}</div>`; }).join('')}
  <div class="note"><b>建議：</b>${esc(x.pick)}</div></div>`).join('') : quick ? todo('自製或批發') : '<p class="mute">這個項目沒有自製／批發的選擇。</p>';

  // 供應商
  S.sup = (d.suppliers || []).length ? `${d.suppliers.map(s => `<div class="card"><div class="row"><b>${esc(s.name)}</b>${tag(s.tag)}</div><p class="sm">${esc(s.kind)}</p>${s.addr ? `<p class="sm mute">${esc(s.addr)}</p>` : ''}${s.phone ? `<p class="sm"><a href="tel:${esc(s.phone.replace(/[^0-9+]/g, ''))}">${esc(s.phone)}</a></p>` : ''}<p class="sm">${esc(s.items)}</p>${s.url ? `<p class="src"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></p>` : ''}</div>`).join('')}
  <div class="card"><b>優先詢價（照對獲利的影響排序）</b><ol class="li" style="padding-left:20px">${a.sens.filter(x => x.tag !== 'ok' && /進貨價|租金/.test(x.label)).map(x => `<li class="sm">${esc(x.label.replace(/進貨價 \+20%| \+NT\$3,000\/月/, ''))}：差 20% 每月影響 ${M(Math.abs(x.delta))}</li>`).join('')}</ol></div>
  ${d.inquiry ? `<details><summary>電話詢價清單與話術</summary><div class="in"><ul class="li">${d.inquiry.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="note" style="white-space:pre-wrap">${esc(d.inquiry.script)}</div></div></details>` : ''}` : todo('供應商');

  // 設備
  const eqAll = m.equipment || [];
  const tierSum = t => eqAll.filter(x => !x.tier || x.tier.includes(t)).reduce((s, x) => s + (x.owned ? 0 : x.price), 0);
  const MUST = { must: '必須買', later: '可以延後', used: '可買二手', skip: '初期不建議', owned: '已有可沿用' };
  S.eq = eqAll.length ? `<div class="card"><div class="row"><span>最低成本方案</span><span class="v">${M(tierSum('min'))}</span></div><div class="row" style="margin-top:6px"><span><b>標準配置</b>（本研究採用）</span><span class="v">${M(tierSum('std'))}</span></div><div class="row" style="margin-top:6px"><span>效率提升方案</span><span class="v">${M(tierSum('pro'))}</span></div></div>
  <div class="card"><table><tr><th>設備</th><th>價格</th><th>分類</th></tr>${eqAll.map(x => `<tr><td>${esc(x.name)} ${tag(x.tag)}<div class="xs mute">${esc(x.spec || '')}${x.capacity ? '・' + esc(x.capacity) : ''}</div></td><td>${x.owned ? '已有' : M(x.price)}</td><td class="sm">${MUST[x.must] || ''}</td></tr>`).join('')}</table>
  <h3>開辦費</h3><table>${(d.model.startupOther || []).map(x => `<tr><td>${esc(x.name)} ${tag(x.tag)}${x.refund ? '<div class="xs mute">可退</div>' : ''}</td><td>${M(x.amount)}</td></tr>`).join('')}</table></div>` : todo('設備');

  // 市場
  const mk = d.market;
  S.mkt = mk ? `<div class="card"><p class="sm">${esc(mk.summary || '')}</p></div>
  ${(mk.competitors || []).length ? `<div class="card"><b>附近同類店家</b><table style="margin-top:8px"><tr><th>店家</th><th>價格</th></tr>${mk.competitors.map(c => `<tr><td>${esc(c.name)}<div class="xs mute">${esc(c.addr || '')}・${esc(c.hours || '')}</div></td><td class="tx">${esc(c.price)}</td></tr>`).join('')}</table></div>` : ''}
  ${(mk.observe || []).length ? `<details><summary>實地觀察怎麼做</summary><div class="in"><ul class="li">${mk.observe.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>` : ''}` : todo('市場競爭');

  S.law = (d.legal || []).length ? `${d.legal.map(x => `<div class="card"><div class="row"><b>${esc(x.item)}</b>${tag(x.tag)}</div><p class="sm">${esc(x.rule)}</p><p class="sm"><b>你要做：</b>${esc(x.action)}</p>${x.url ? `<p class="src"><a href="${esc(x.url)}" target="_blank" rel="noopener">官方來源</a></p>` : ''}</div>`).join('')}` : todo('法規食安');

  const t = d.trial;
  S.trial = t ? `<div class="card"><span class="sm mute">驗證這門生意最少要花</span><div class="big">${M(t.minCost)}</div><p class="sm">${esc(t.minCostNote)}</p></div>
  ${t.steps.map(s => `<details><summary>${esc(s.title)}<span class="s">${esc(s.when || '')}</span></summary><div class="in"><ul class="li">${s.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>`).join('')}
  <div class="card"><b>加量／減量／停止</b><h3 style="color:var(--good)">加量條件</h3><ul class="li">${t.up.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3 style="color:var(--warn)">減量條件</h3><ul class="li">${t.down.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3 style="color:var(--bad)">暫停或停止</h3><ul class="li">${t.stop.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : todo('試賣停損');

  S.log = logSection(p, a);
  S.src = `<div class="card"><p class="sm mute">共 ${(d.sources || []).length} 筆。研究日期 ${esc(d.researchedAt || '')}。</p>${(d.sources || []).map(s => `<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="row"><b class="sm">${esc(s.title)}</b>${tag(s.tag)}</div><p class="sm">${esc(s.value)}</p><p class="xs mute">${esc(s.region || '')}・查詢 ${esc(s.date)}・可信度 ${esc(s.conf)}${s.basis ? '・' + esc(s.basis) : ''}</p>${s.url ? `<p class="src"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></p>` : ''}</div>`).join('')}</div>
  <details><summary>研究版本紀錄<span class="s">目前 v${p.version}</span></summary><div class="in"><ul class="li">${(p.versions || []).map(x => `<li>v${x.version}・${new Date(x.at).toLocaleString('zh-TW', { hour12: false })}・${esc(x.note || '')}</li>`).join('')}</ul></div></details>
  <div class="noprint" style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn ghost" id="exp">匯出 JSON</button><button class="btn ghost" onclick="print()">列印／存 PDF</button><button class="btn ghost" id="rerun">重新研究</button></div>`;

  return `<button class="back noprint" onclick="location.hash=''">‹ 研究</button><h1>${esc(d.title)}</h1><p class="sm mute" style="margin-top:-6px">${esc(d.subtitle || '')}・${DEPTH[p.depth] || ''}</p>
  <div class="sec noprint">${SECS.map(([k, n]) => `<a href="#p/${p.id}/${k}" class="${k === cur ? 'on' : ''}">${n}</a>`).join('')}</div>
  ${SECS.map(([k, n]) => S[k] ? `<section id="s-${k}" class="${k === cur ? '' : 'hide'}"><h2>${n}</h2>${S[k]}</section>` : '').join('')}
  ${nextSec(p, cur)}`;
}
function modeCard(x) {
  if (!x.calc) return `<div class="card"><div class="row"><b>${esc(x.key)}・${esc(x.name)}</b><span class="tag t-n">未計算</span></div><p class="sm">${esc(x.note || '')}</p></div>`;
  const c = x.calc;
  return `<div class="card"><div class="row"><b>${esc(x.key)}・${esc(x.name)}</b>${c.ok ? '<span class="tag t-ok">做得到</span>' : '<span class="tag t-tbd">有衝突</span>'}</div><p class="xs mute">${esc(x.note || '')}</p>
  <div class="grid2"><div class="kpi"><span>新增投入</span><b>${M(c.invest)}</b></div><div class="kpi"><span>每月現金所得</span><b>${M(c.month)}</b></div><div class="kpi"><span>新增占用時間</span><b>${hrs(c.occ)}/天</b></div><div class="kpi"><span>每小時實得</span><b>${M(c.perHourOcc)}</b></div></div>
  <p class="sm" style="margin-top:6px">起床 ${c.wake}・收回投入 ${pb(c.payback)}</p>${c.issues.map(i => `<p class="sm" style="color:var(--bad)">${esc(i)}</p>`).join('')}
  ${(x.tbd || []).length ? `<p class="xs mute" style="margin-top:6px">待確認：${x.tbd.map(esc).join('、')}</p>` : ''}</div>`;
}
function goalHtml(a, t) {
  const g = E.targetPlan(a.m, t);
  if (g.sold == null) return `<div class="err">達不到：${esc(g.issues.join('；'))}</div>`;
  const alt = [];
  if (g.priceNeeded) alt.push(`維持每天 ${a.m.scenarios.base.sold} 份，售價要調到 ${g.priceNeeded} 元`);
  if (g.costCut > 0) alt.push(`或每份成本降 ${R1(g.costCut)} 元（目前 ${R1(a.unit.total)} 元）`);
  alt.push('或改成現有攤位加賣、預訂制，看「經營方式」');
  return `${g.feasible ? '<div class="okbox">一個人做得到</div>' : `<div class="err"><b>照現在的做法達不到：</b>${esc(g.issues.join('；'))}</div>`}
  <table style="margin-top:8px"><tr><td>每天要賣／備</td><td>${g.sold} / ${g.prep} 份</td></tr><tr><td>售價</td><td>${M(g.price)}</td></tr><tr><td>每天營業額</td><td>${M(g.revenueDay)}</td></tr><tr><td>每月營業額</td><td>${M(g.revenueMonth)}</td></tr>
  <tr><td>每月帶回家</td><td><b>${M(g.takeHomeMonth)}</b></td></tr><tr><td>扣時間成本後</td><td>${M(g.trueMonth)}</td></tr><tr><td>起床 → 下班</td><td>${g.wake} → ${g.finish}</td></tr><tr><td>每天占用／動手</td><td>${hrs(g.occ)}／${hrs(g.hours)}</td></tr>
  <tr><td>尖峰每小時</td><td>${g.peak} 份${g.peakCap ? `（上限約 ${g.peakCap}）` : ''}</td></tr><tr><td>額外週轉金</td><td>${M(g.extraFund)}</td></tr>${g.extraEquip ? `<tr><td>設備</td><td class="tx">${esc(g.extraEquip)}</td></tr>` : '<tr><td>設備</td><td>目前配置夠用</td></tr>'}</table>
  <p class="sm" style="margin-top:8px">是基準銷量的 ${R1(g.vsBase)} 倍。</p>${!g.feasible ? `<div class="note"><b>其他做法：</b>${alt.map(esc).join('；')}。</div>` : ''}`;
}
function nextSec(p, cur) {
  const i = SECS.findIndex(x => x[0] === cur), n = SECS[i + 1];
  return n ? `<a class="btn ghost full noprint" style="margin-top:16px" href="#p/${p.id}/${n[0]}">下一頁：${n[1]} ›</a>` : '';
}
const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

// ---------- 營運紀錄 ----------
function logSection(p, a) {
  const logs = p.logs || [], c = E.calibrate(a.m, logs.map(x => ({ ...x, left: x.leftover })));
  return `<div class="card noprint"><b>今天記一筆</b><div class="form">
  <label>日期<input id="ld" type="date" value="${today()}"></label><label>賣了幾份<input id="ls" inputmode="numeric"></label>
  <label>收入（元）<input id="lr" inputmode="numeric"></label><label>進貨花多少（元）<input id="lb" inputmode="numeric"></label>
  <label>剩幾份<input id="ll" inputmode="numeric"></label><label>工作幾小時<input id="lh" inputmode="decimal"></label></div>
  <button class="btn full" id="lsave" style="margin-top:12px">儲存</button></div>
  ${c ? `<div class="card"><b>實際 vs 原本預估（${c.n} 天平均）</b><table style="margin-top:8px"><tr><th></th><th>預估</th><th>實際</th></tr>
  <tr><td>每天賣出</td><td>${a.sc.base.sold} 份</td><td>${R1(c.sold)} 份</td></tr>
  <tr><td>每天帶回家</td><td>${M(a.sc.base.takeHome)}</td><td>${M(c.net)}</td></tr>
  <tr><td>每小時</td><td>${M(a.sc.base.perHour)}</td><td>${c.perHour != null ? M(c.perHour) : '—'}</td></tr>
  <tr><td>每份實際進貨成本</td><td>${M(a.unit.food + a.unit.pack)}</td><td>${c.actualUnitCost != null ? R1(c.actualUnitCost) + ' 元' : '—'}</td></tr>
  <tr><td>剩貨率</td><td>${Math.round(a.sc.base.unsold / a.sc.base.prep * 100)}%</td><td>${Math.round(c.wasteRate * 100)}%</td></tr></table>
  <div class="note">校正後：明天建議備 <b>${c.prepSuggest} 份</b>（實際資料權重 ${Math.round(c.weight * 100)}%）。滿 14 天後研究會進到第三階段。</div></div>
  <details><summary>歷史紀錄<span class="s">${logs.length} 天</span></summary><div class="in"><table><tr><th>日期</th><th>賣</th><th>收入</th><th>進貨</th><th>剩</th><th>時</th></tr>${logs.slice().reverse().map(x => `<tr><td>${x.d.slice(5)}</td><td>${x.sold}</td><td>${x.revenue}</td><td>${x.buy}</td><td>${x.leftover}</td><td>${x.hours}</td></tr>`).join('')}</table></div></details>` : '<p class="sm mute">開始試賣後每天記 5 個數字，系統會自動校正銷量、成本和回本時間。</p>'}`;
}

// ---------- 比較 ----------
function compare() {
  const ps = DB.projects.filter(p => p.data?.model && ok(A(p)));
  if (!ps.length) return '<h1>創業項目比較</h1><p class="mute">至少要有一個完成的研究。</p>';
  const rank = ps.map(p => ({ p, a: A(p) })).sort((x, y) => (x.a.verdict.profit === 'no') - (y.a.verdict.profit === 'no') || y.a.sc.base.perHourOcc - x.a.sc.base.perHourOcc);
  const rows = [
    ['研究深度', (a, p) => DEPTH[p.depth] || ''], ['研究階段', a => '第 ' + a.mat.stage + ' 階段'], ['獲利評估', a => ({ go: '值得試賣', adj: '要調整', no: '會虧' }[a.verdict.profit])],
    ['準備資金', a => M(a.sugFund)], ['每天賣', a => a.sc.base.sold + ' 份'], ['每天賺', a => M(a.sc.base.takeHome)], ['每月現金所得', a => M(a.sc.base.month)],
    ['每小時實得', a => M(a.sc.base.perHourOcc)], ['起床', a => a.sc.base.sched.wake], ['下班', a => a.sc.base.sched.finish], ['每天占用', a => hrs(a.sc.base.occ)],
    ['收回投入', a => pb(a.sc.base.pay.noSalary)], ['最壞情況/月', a => M(a.sc.bad.month)], ['未確認', a => a.mat.pending.length + ' 項'],
  ];
  return `<h1>創業項目比較</h1><p class="sm mute">基準情境，依「每小時實得」排優先順序；會虧的排最後。</p><div class="card"><div class="scroll"><table><tr><th></th>${rank.map((x, i) => `<th>${i + 1}. ${esc(x.p.data.short || x.p.data.title)}</th>`).join('')}</tr>
  ${rows.map(([n, f]) => `<tr><td>${n}</td>${rank.map(x => `<td>${f(x.a, x.p)}</td>`).join('')}</tr>`).join('')}</table></div></div>
  <p class="sm">建議先深入研究：<b>${esc(rank[0].p.data.short || rank[0].p.data.title)}</b>。</p>`;
}

// ---------- 反向搜尋 ----------
function find() {
  let f = {}; try { f = JSON.parse(ls.get('sl_find') || '{}'); } catch {}
  return `<h1>用條件找生意</h1><div class="card"><div class="form">
  <label>預算上限（元）<input id="fb" inputmode="numeric" value="${esc(f.b || '')}" placeholder="50000"></label>
  <label>每天最多被占用（小時）<input id="fh" inputmode="decimal" value="${esc(f.h || '')}" placeholder="6"></label>
  <label>希望每月帶回家（元）<input id="fd" inputmode="numeric" value="${esc(f.d || '')}" placeholder="50000"></label>
  <label>最早幾點起床<input id="fw" type="time" value="${esc(f.w || '')}"></label></div>
  <button class="btn full" id="fgo" style="margin-top:12px">比對已研究的項目</button></div><div id="fres"></div>`;
}
function findRun() {
  const f = { b: $('#fb').value, h: $('#fh').value, d: $('#fd').value, w: $('#fw').value }; ls.set('sl_find', JSON.stringify(f));
  const ps = DB.projects.filter(p => p.data?.model && ok(A(p)));
  const out = ps.map(p => {
    const a = A(p), b = a.sc.base, gaps = [];
    if (f.b && a.sugFund > +f.b) gaps.push(`資金差 ${M(a.sugFund - f.b)}`);
    if (f.h && b.occ > +f.h) gaps.push(`多占用 ${R1(b.occ - f.h)} 小時`);
    if (f.d) { const g = E.targetPlan(a.m, +f.d); if (!g.feasible) gaps.push(`每月 ${M(+f.d)} 要每天賣 ${g.sold ?? '—'} 份：${g.issues[0] || ''}`); }
    if (f.w && E.hm(b.sched.wake) < E.hm(f.w)) gaps.push(`要早 ${E.hm(f.w) - E.hm(b.sched.wake)} 分鐘起床`);
    return { p, gaps };
  }).sort((x, y) => x.gaps.length - y.gaps.length);
  $('#fres').innerHTML = out.map(x => `<a class="card pj" href="#p/${x.p.id}"><div class="row"><b>${esc(x.p.data.title)}</b>${x.gaps.length ? '<span class="tag t-tbd">不符合</span>' : '<span class="tag t-ok">符合</span>'}</div><p class="sm">${x.gaps.length ? x.gaps.map(esc).join('・') : '全部條件都符合（基準情境）'}</p></a>`).join('') || '<p class="mute">沒有已研究的項目。</p>';
  $('#fres').insertAdjacentHTML('beforeend', `<div class="card"><p class="sm">要照這些條件找新項目嗎？會先做快速評估。</p><button class="btn ghost full" id="fask" style="margin-top:8px">送出：用這些條件找新項目</button></div>`);
  $('#fask').onclick = () => ask(`請依條件找適合的小吃項目：預算 ${f.b || '不限'} 元、每天最多占用 ${f.h || '不限'} 小時、希望每月帶回家 ${f.d || '不限'} 元、最早 ${f.w || '不限'} 起床。`, 'quick');
}

// ---------- 共用研究資料 ----------
async function libPage() {
  if (!LIB) LIB = await rpc('sl_lib_read', {});
  const CAT = { ingredient: '食材行情', packaging: '包材行情', equipment: '餐飲設備', supplier: '供應商', energy: '水電瓦斯', wage: '人工成本', rent: '攤位租金與雜支', legal: '法規與稅', process: '常見製程', capacity: '設備產能' };
  const t = today();
  const by = {}; LIB.forEach(x => (by[x.cat] = by[x.cat] || []).push(x));
  return `<button class="back" onclick="location.hash=''">‹ 研究</button><h1>共用研究資料庫</h1><p class="sm mute">${LIB.length} 筆。沒過期的資料新研究直接沿用，不重查；過期的會重新查證。</p>
  ${Object.entries(CAT).filter(([k]) => by[k]).map(([k, n]) => `<details><summary>${n}<span class="s">${by[k].length} 筆</span></summary><div class="in"><table>${by[k].map(x => `<tr><td>${esc(x.data.name)} ${tag(x.data.tag)}<div class="xs mute">${esc(libVal(x))}${x.src?.url ? `・<a href="${esc(x.src.url)}" target="_blank" rel="noopener">來源</a>` : ''}</div></td><td class="sm">${x.until < t ? '<span class="tag t-tbd">過期</span>' : '有效至<br>' + esc(x.until)}</td></tr>`).join('')}</table></div></details>`).join('')}`;
}
const libVal = x => { const d = x.data; if (d.packPrice != null) return d.pack ? `${d.pack.qty}${d.pack.unit} ${M(d.packPrice)}` : `${d.packQty} 入 ${M(d.packPrice)}`; if (d.price != null) return M(d.price) + (d.capacity ? '・' + d.capacity : ''); if (d.table) return d.table.map(r => `${r[0]} 起 ${r[1]} 元`).join('；'); if (d.amount != null) return `${M(d.amount)}/月`; if (d.phone) return `${d.addr}・${d.phone}`; if (d.rule) return d.rule; if (d.threshold) return `起徵點 ${M(d.threshold)}/月`; if (d.perUnit) return `${d.perUnit} 元/份`; if (d.steps) return d.steps.join('→'); if (d.items) return d.items.map(i => i[0] + ' ' + i[1]).join('、'); return d.note || ''; };

// ---------- 營運紀錄頁 ----------
function logPage() {
  const ps = DB.projects.filter(p => p.data?.model);
  return `<h1>實際營運紀錄</h1><p class="sm mute">選一個正在試賣的項目記帳。</p>${ps.map(p => `<a class="card pj" href="#p/${p.id}/log"><div class="row"><b>${esc(p.data.title)}</b><span class="sm mute">${(p.logs || []).length} 天</span></div></a>`).join('') || '<p class="mute">還沒有研究完成的項目。</p>'}`;
}

// ---------- 調整 ----------
function adjust(p) {
  const m = modelOf(p), o = p.overrides || {};
  const rent = m.fixedMonthly.find(x => x.rent);
  $('#app').innerHTML = `<button class="back" id="bk">‹ 回結論</button><h1>調整</h1><p class="sm mute">改完所有數字自動重算，原始研究保留。輸入實際報價後，那項原料就算已確認。</p>
  <div class="card"><div class="form"><label>售價（元）<input id="o_price" inputmode="decimal" value="${m.product.price}"></label>
  <label>每月營業天數<input id="o_days" inputmode="numeric" value="${m.daysPerMonth ?? 26}"></label>
  <label>開賣時間<input id="o_open" type="time" value="${m.openTime}"></label><label>收攤時間<input id="o_close" type="time" value="${m.closeTime}"></label>
  ${rent ? `<label>${esc(rent.name)}（元/月）<input id="o_rent" inputmode="numeric" value="${rent.amount}"></label>` : ''}
  <label>預定開業日期<input id="o_start" type="date" value="${esc(o.startDate || m.startDate || '2027-01-01')}"></label>
  <label>我的目標時薪（留空＝最低工資）<input id="o_wage" inputmode="numeric" value="${esc(o.targetWage || '')}"></label>
  <label>每月要留的生活費<input id="o_draw" inputmode="numeric" value="${m.livingDraw ?? 20000}"></label>
  <label>備貨方式<select id="o_pol">${E.POLICIES.map(([k, n]) => `<option value="${k}" ${k === (m.policy?.mode || 'buffer') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  <label>原本攤位每月營業額（算稅用）<input id="o_exist" inputmode="numeric" value="${esc(o.existingMonthly ?? '')}" placeholder="不知道就留空"></label></div>
  <h3>每天賣出份數</h3><div class="form">${E.SCN.map(([k, n]) => `<label>${n}<input data-sold="${k}" inputmode="numeric" value="${m.scenarios[k].sold}"></label>`).join('')}</div>
  <h3>實際報價（進貨價）</h3><div class="form">${p.data.model.product.ingredients.map(x => `<label>${esc(x.name)}（${x.pack.qty}${x.pack.unit}）<input data-ing="${esc(x.name)}" inputmode="decimal" value="${esc(o.ing?.[x.name] ?? x.packPrice)}"></label>`).join('')}</div>
  <div style="display:flex;gap:8px;margin-top:14px"><button class="btn" id="osave">儲存並重算</button><button class="btn ghost" id="oreset">還原研究值</button></div></div>`;
  $('#bk').onclick = () => render();
  $('#oreset').onclick = async () => { try { await w('sl_override', { p_id: p.id, p_over: { validate: o.validate, trials: o.trials } }); await load(); toast('已還原'); render(); } catch (e) { toast(e.message); } };
  $('#osave').onclick = async () => {
    const ov = { ...o, price: $('#o_price').value, days: $('#o_days').value, open: $('#o_open').value, close: $('#o_close').value, startDate: $('#o_start').value, targetWage: $('#o_wage').value, livingDraw: $('#o_draw').value, policy: $('#o_pol').value, existingMonthly: $('#o_exist').value, sold: {}, ing: {} };
    if ($('#o_rent')) ov.rent = $('#o_rent').value;
    document.querySelectorAll('[data-sold]').forEach(i => ov.sold[i.dataset.sold] = i.value);
    document.querySelectorAll('[data-ing]').forEach(i => ov.ing[i.dataset.ing] = i.value);
    try { await w('sl_override', { p_id: p.id, p_over: ov }); await load(); toast('已重算'); render(); } catch (e) { toast('儲存失敗：' + e.message); }
  };
}
async function saveOver(p, patch) { const ov = { ...(p.overrides || {}), ...patch }; await w('sl_override', { p_id: p.id, p_over: ov }); await load(); }

async function ask(text, depth) {
  const ideas = (text || '').split(/\n+/).map(x => x.trim()).filter(x => x.length >= 2);
  if (!ideas.length) return toast('先寫下想法');
  try { for (const t of ideas) await w('sl_request2', { p_text: t, p_depth: depth || ls.get('sl_depth') || 'quick' }); await load(); location.hash = ''; render(); toast(`已送出 ${ideas.length} 個，跟 Claude 說一聲就會開始`); }
  catch (e) { toast(e.message.includes('queue full') ? '排隊的研究太多，等前面完成再送' : '送出失敗：' + e.message); }
}

// ---------- 路由 ----------
async function render() {
  if (!DB) return;
  $('#tabs').classList.remove('hide');
  const h = location.hash.slice(1).split('/');
  const tabFor = { '': 'home', compare: 'compare', find: 'find', log: 'log', p: 'home', lib: 'home' };
  document.querySelectorAll('nav.tab button').forEach(b => b.classList.toggle('on', b.dataset.t === (tabFor[h[0]] || 'home')));
  const app = $('#app');
  if (h[0] === 'p') {
    const p = DB.projects.find(x => x.id === h[1]);
    if (!p || !ok(A(p))) { app.innerHTML = '<p class="mute">找不到這份研究。</p>'; return; }
    const cur = SECS.some(x => x[0] === h[2]) ? h[2] : 'sum';
    app.innerHTML = project(p, cur);
    bindProject(p);
    window.scrollTo(0, 0);
    const on = document.querySelector('.sec a.on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest' });
    return;
  }
  if (h[0] === 'lib') { app.innerHTML = '<p class="mute">載入中…</p>'; try { app.innerHTML = await libPage(); } catch (e) { app.innerHTML = `<div class="err">${esc(e.message)}</div>`; } return; }
  app.innerHTML = h[0] === 'compare' ? compare() : h[0] === 'find' ? find() : h[0] === 'log' ? logPage() : home();
  window.scrollTo(0, 0);
  document.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { $('#ask').value = b.dataset.ex.includes('（一次比較）') ? b.dataset.ex.replace('（一次比較）', '').split('、').join('\n') : b.dataset.ex; });
  document.querySelectorAll('#dseg button').forEach(b => b.onclick = () => { ls.set('sl_depth', b.dataset.d); document.querySelectorAll('#dseg button').forEach(x => x.classList.toggle('on', x === b)); $('#dnote').textContent = b.dataset.d === 'quick' ? '先算值不值得做：資金、成本、售價、銷量、所得、時薪、起床下班、最大風險。' : '完整研究：供應商、配方、設備、產能、排程、法規、試賣計畫。'; });
  $('#send') && ($('#send').onclick = () => ask($('#ask').value));
  $('#fgo') && ($('#fgo').onclick = findRun);
}
function bindProject(p) {
  const a = A(p);
  $('#adj') && ($('#adj').onclick = () => adjust(p));
  $('#deep') && ($('#deep').onclick = async () => { try { await w('sl_deepen', { p_id: p.id, p_depth: 'deep' }); await load(); toast('已排入深度研究，跟 Claude 說一聲'); render(); } catch (e) { toast(e.message); } });
  $('#live') && ($('#live').onclick = async () => { try { await w('sl_deepen', { p_id: p.id, p_depth: 'live' }); await load(); toast('已排入實戰計畫，跟 Claude 說一聲'); render(); } catch (e) { toast(e.message); } });
  document.querySelectorAll('[data-val]').forEach(i => i.onchange = async () => { const v = { ...(p.overrides?.validate || {}), [i.dataset.val]: i.checked }; try { await saveOver(p, { validate: v }); render(); } catch (e) { i.checked = !i.checked; toast(e.message); } });
  document.querySelectorAll('#tgs [data-t]').forEach(b => b.onclick = () => { ls.set('sl_target_' + p.id, b.dataset.t); document.querySelectorAll('#tgs .chip').forEach(x => x.classList.toggle('on', x === b)); $('#tgo').innerHTML = goalHtml(a, +b.dataset.t); });
  $('#exp') && ($('#exp').onclick = () => { const blob = new Blob([JSON.stringify({ research: p.data, overrides: p.overrides, logs: p.logs, computed: { scenarios: a.sc, fund: { spent: a.spent, deposit: a.deposit, working: a.workingCapital, suggest: a.sugFund, peak: a.peakNeed }, stage: a.mat, verdict: a.verdict } }, null, 1)], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = (p.data.short || 'research') + '.json'; l.click(); });
  $('#rerun') && ($('#rerun').onclick = async () => { const note = prompt('想要重新研究什麼？（可留空）'); if (note === null) return; try { await w('sl_rerun', { p_id: p.id, p_note: note }); await load(); toast('已排入重新研究'); location.hash = ''; } catch (e) { toast(e.message); } });
  $('#lsave') && ($('#lsave').onclick = async () => {
    const v = id => $(id).value.trim();
    if (!v('#ls') || !v('#lr')) return toast('至少填賣了幾份和收入');
    try { await w('sl_log_save', { p_id: p.id, p: { d: v('#ld'), sold: +v('#ls') || 0, revenue: +v('#lr') || 0, buy: +v('#lb') || 0, leftover: +v('#ll') || 0, hours: +v('#lh') || 0 } }); await load(); toast('已記錄'); render(); } catch (e) { toast('儲存失敗：' + e.message); }
  });
  $('#tsave') && ($('#tsave').onclick = async () => {
    const v = id => $(id).value.trim();
    if (!v('#tn')) return toast('至少填做了幾份');
    const t = { d: v('#td'), n: +v('#tn') || 0, c: +v('#tc') || 0, m: +v('#tm') || null, wt: +v('#tw') || null, q: +v('#tq') || null, note: v('#tnote') };
    try { await saveOver(p, { trials: [...(p.overrides?.trials || []), t] }); toast('已記錄試作'); render(); } catch (e) { toast(e.message); }
  });
  const r = p.data.recipe;
  if (r && $('#rtab')) {
    const draw = n => { const s = E.scaleRecipe(r, n); $('#rtab').innerHTML = `<p class="sm" style="margin-top:10px">${n} 份：分 ${s.batches} 批，每批約 ${s.perBatch} 份${s.batchWeight ? `、成品約 ${E.prettyQty(s.batchWeight, 'g')}` : ''}（設備一批最多 ${r.cap} 份）</p><table><tr><th>材料</th><th>每批</th><th>總共</th></tr>${s.items.map(x => `<tr><td>${esc(x.name)}${x.adjusted ? '<div class="xs mute">大批量略減，需試作校正</div>' : ''}</td><td>${fmtQ(x.perBatchQty, x.unit)}</td><td>${fmtQ(x.totalQty, x.unit)}</td></tr>`).join('')}</table>`; };
    draw(30);
    document.querySelectorAll('#rseg button').forEach(b => b.onclick = () => { document.querySelectorAll('#rseg button').forEach(x => x.classList.toggle('on', x === b)); draw(+b.dataset.n); });
  }
}
const fmtQ = (q, u) => { try { const b = E.toBase(q, u); return b.dim === 'pc' ? `${Math.ceil(q)} ${u}` : E.prettyQty(b.v, b.dim); } catch { return `${R1(q)} ${u}`; } };

document.querySelectorAll('nav.tab button').forEach(b => b.onclick = () => { location.hash = b.dataset.t === 'home' ? '' : b.dataset.t; });
addEventListener('hashchange', render);
ls.del('sl_pin');
(async () => { try { await load(); render(); } catch (e) { $('#app').innerHTML = `<h1>小本創業研究室</h1><div class="err">連線失敗：${esc(e.message)}</div><button class="btn full" onclick="location.reload()" style="margin-top:12px">重新載入</button>`; } })();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
