import * as E from './engine.js';

const SB = 'https://bhaxitqzdrcndshxgvtx.supabase.co/rest/v1/rpc/';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYXhpdHF6ZHJjbmRzaHhndnR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3MjQzNTYsImV4cCI6MjEwNzMwMDM1Nn0.IsCAAhW3qXim5Hp8aCSlyMq5MJoyHVKLD8h0Wq7lZKI';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = E.money;
const ls = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };

let PIN = ls.get('sl_pin'), DB = null, VIEW = { t: 'home' };

async function rpc(fn, args) {
  const r = await fetch(SB + fn, { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'content-type': 'application/json' }, body: JSON.stringify(args) });
  const t = await r.text();
  if (!r.ok) throw new Error(t.includes('bad pin') ? 'bad pin' : t.slice(0, 160));
  return t ? JSON.parse(t) : null;
}
function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.append(d); setTimeout(() => d.remove(), 2600); }

const TAG = { ok: ['已查證', 't-ok'], est: ['合理推估', 't-est'], tbd: ['待確認', 't-tbd'] };
const tag = t => t && TAG[t] ? `<span class="tag ${TAG[t][1]}">${TAG[t][0]}</span>` : '';
const VERD = { go: ['建議進行小規模試賣', 'go', '可以小規模試賣'], adj: ['調整經營模式後再試賣', 'adj', '調整後再試賣'], data: ['資料不足，暫不建議投入資金', 'data', '資料不足'], no: ['不建議創業', 'no', '不建議'] };

// ---------- 登入 ----------
function login(err) {
  $('#tabs').classList.add('hide');
  $('#app').innerHTML = `<h1>小本創業研究室</h1><div class="card"><p>輸入密碼</p><input id="pin" inputmode="numeric" autocomplete="current-password" type="password" style="margin-top:8px">${err ? `<div class="err">${esc(err)}</div>` : ''}<button class="btn full" id="go" style="margin-top:12px">進入</button></div>`;
  $('#go').onclick = async () => { PIN = $('#pin').value.trim(); try { await load(); ls.set('sl_pin', PIN); render(); } catch (e) { login(e.message === 'bad pin' ? '密碼不對' : '連線失敗：' + e.message); } };
}
async function load() { DB = await rpc('sl_read', { p_pin: PIN }); }

// ---------- 模型（套用使用者調整） ----------
function modelOf(p) {
  const d = p.data; if (!d || !d.model) return null;
  const m = structuredClone(d.model), o = p.overrides || {};
  if (o.price) m.product.price = +o.price;
  if (o.open) m.openTime = o.open; if (o.close) m.closeTime = o.close;
  if (o.days) m.daysPerMonth = +o.days;
  if (o.sold) for (const k in o.sold) if (m.scenarios[k] && o.sold[k]) { const s = m.scenarios[k], diff = s.prep - s.sold; s.sold = +o.sold[k]; s.prep = s.sold + diff; }
  if (o.ing) for (const x of m.product.ingredients) if (o.ing[x.name]) x.packPrice = +o.ing[x.name];
  if (o.rent != null && o.rent !== '') { const r = m.fixedMonthly.find(x => x.rent); if (r) r.amount = +o.rent; }
  return m;
}
const cache = new Map();
function A(p) {
  const key = p.id + JSON.stringify(p.overrides) + p.version;
  if (!cache.has(key)) { const m = modelOf(p); cache.set(key, m ? E.analyze(m) : null); }
  return cache.get(key);
}

// ---------- 首頁 ----------
const EX = ['我想在鳳山賣飯糰。', '我想做蒸餃生意，自己一個人經營。', '我有五萬元，想做早上賣到中午的小生意。', '有沒有每天能淨賺兩千元的小吃？'];
function home() {
  const ps = DB.projects;
  const q = ps.filter(p => p.status === 'queued' || p.status === 'researching');
  const done = ps.filter(p => p.status === 'done');
  return `<h1>小本創業研究室</h1>
  <div class="card"><b>想做什麼生意？</b><p class="sm mute">直接說想法就好，研究、查證、計算我來做。</p>
  <textarea id="ask" placeholder="例：我想在鳳山賣飯糰，一個人做" style="margin-top:10px"></textarea>
  <div class="chips">${EX.map(x => `<button class="chip" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>
  <button class="btn full" id="send" style="margin-top:12px">開始研究</button>
  <p class="xs mute">送出後由 Claude 實際上網查證、計算，完成後出現在下方，通常幾十分鐘到幾小時。</p></div>
  ${q.length ? `<h2>研究中</h2>${q.map(p => `<div class="card"><div class="row"><b>${esc(p.title)}</b><span class="tag t-est">${p.status === 'queued' ? '排隊中' : '研究中'}</span></div><p class="sm mute">${esc(p.request)}</p>${(p.progress || []).slice(-2).map(x => `<p class="xs mute">${esc(x.msg)}</p>`).join('')}</div>`).join('')}` : ''}
  <h2>我的研究專案</h2>
  ${done.length ? done.map(card).join('') : '<p class="mute">還沒有完成的研究。</p>'}
  ${ps.filter(p => p.status === 'failed').map(p => `<div class="card"><div class="row"><b>${esc(p.title)}</b><span class="tag t-tbd">研究失敗</span></div>${(p.progress || []).slice(-1).map(x => `<p class="sm">${esc(x.msg)}</p>`).join('')}</div>`).join('')}`;
}
function card(p) {
  const a = A(p); if (!a) return '';
  const b = a.sc.base, v = VERD[p.data.verdict?.code] || VERD.data;
  return `<a class="card pj" href="#p/${p.id}"><div class="row"><b>${esc(p.data.title)}</b><span class="tag ${v[1] === 'go' ? 't-ok' : v[1] === 'no' ? 't-tbd' : 't-est'}">${v[2]}</span></div>
  <div class="row" style="margin-top:8px;align-items:flex-end"><span class="sm mute">每月可帶回家</span><span class="v" style="font-size:24px">${M(b.month)}</span></div>
  <div class="grid3" style="margin-top:8px"><div class="kpi"><span>每小時</span><b>${M(b.perHour)}</b></div><div class="kpi"><span>起床</span><b>${a.sched.wake}</b></div><div class="kpi"><span>準備資金</span><b>${M(a.sugFund)}</b></div></div>
  <p class="xs mute">基準情境・研究版本 v${p.version}・${new Date(p.updated_at).toLocaleDateString('zh-TW')}</p></a>`;
}

// ---------- 專案 ----------
const SECS = [['sum', '結論'], ['cost', '成本'], ['scn', '獲利情境'], ['day', '每日排程'], ['buy', '備料採購'], ['recipe', '食譜流程'], ['make', '自製或批發'], ['sup', '供應商'], ['eq', '設備預算'], ['mkt', '市場競爭'], ['law', '法規食安'], ['trial', '試賣停損'], ['risk', '風險檢查'], ['log', '營運紀錄'], ['src', '資料來源']];
function project(p, cur = 'sum') {
  const a = A(p), d = p.data, m = a.m, b = a.sc.base, u = a.unit, v = VERD[d.verdict?.code] || VERD.data;
  const S = {};
  S.sum = `<div class="card verdict ${v[1]}"><span class="xs mute">AI 最終建議</span><div class="vt">${v[0]}</div><p class="sm">${esc(d.verdict?.text || '')}</p></div>
  <div class="card"><span class="sm mute">預估每月可帶回家（基準情境）</span><div class="big">${M(b.month)}</div>
  <p class="sm mute">每天 ${M(b.takeHome)}・一個月做 ${m.daysPerMonth} 天・還沒扣自己的薪水</p>
  <div class="grid2">
   <div class="kpi"><span>扣掉自己合理薪資後的真正利潤／月</span><b>${M(b.monthTrue)}</b><small>薪資以時薪 ${M(m.wagePerHour)} 計</small></div>
   <div class="kpi"><span>平均每小時實際收入</span><b>${M(b.perHour)}</b><small>每天工作 ${E.round(b.hours, 1)} 小時</small></div>
   <div class="kpi"><span>建議準備資金</span><b>${M(a.sugFund)}</b><small>最低 ${M(a.minFund)}</small></div>
   <div class="kpi"><span>建議保留週轉金</span><b>${M(a.workingCapital)}</b><small>含慘淡情境的資金缺口</small></div>
   <div class="kpi"><span>每份成本 → 售價</span><b>${M(u.total)} → ${M(m.product.price)}</b><small>每份賺 ${M(u.margin)}</small></div>
   <div class="kpi"><span>每日銷量（預估）</span><b>${b.sold} 份</b><small>營業額 ${M(b.revenue)}</small></div>
   <div class="kpi"><span>每天至少要賣</span><b>${a.be ? a.be.cash + ' 份' : '永遠虧'}</b><small>含自己薪水要 ${a.be ? a.be.withWage + ' 份' : '—'}</small></div>
   <div class="kpi"><span>預估回本時間</span><b>${b.cash.payback != null ? E.round(b.cash.payback, 1) + ' 個月' : '一年內無法回本'}</b><small>以累積現金流計算</small></div>
   <div class="kpi"><span>起床 → 下班</span><b>${a.sched.wake} → ${a.sched.finish}</b><small>建議 ${a.sched.sleep} 前睡</small></div>
   <div class="kpi"><span>創業難度・風險</span><b>${esc(d.difficulty || '—')}・${esc(d.riskLevel || '—')}</b><small>&nbsp;</small></div>
  </div>
  <p class="xs mute" style="margin-top:10px">銷量是市場預測，不是已知事實；所有金額由程式計算，並用第二套公式驗算。</p>
  ${a.errs.length ? `<div class="err">驗算發現問題：${a.errs.map(esc).join('；')}</div>` : `<div class="okbox">驗算通過：每日 × 天數、成本加總、現金流與回本月份一致。</div>`}
  <button class="btn ghost full noprint" id="adj" style="margin-top:12px">調整售價、銷量、進貨價</button></div>
  ${(d.assumptions || []).length ? `<details><summary>這份研究用了哪些假設<span class="s">${d.assumptions.length} 項</span></summary><div class="in"><ul class="li">${d.assumptions.map(x => `<li>${esc(x.text)} ${tag(x.tag)}</li>`).join('')}</ul></div></details>` : ''}`;

  // 成本
  S.cost = `<div class="card"><div class="row"><b>每份成本</b><span class="v">${M(u.total)}</span></div>
  <table style="margin-top:8px"><tr><th>項目</th><th>進貨</th><th>單份用量</th><th>單份成本</th></tr>
  ${u.ing.map((x, i) => { const ing = m.product.ingredients[i]; return `<tr><td>${esc(ing.name)} ${tag(ing.tag)}<div class="xs mute">${esc(ing.note || '')}${ing.yield && ing.yield !== 1 ? `生熟比/可用率 ${ing.yield}・` : ''}${ing.loss ? `耗損 ${Math.round(ing.loss * 100)}%` : ''}</div></td><td>${ing.pack.qty}${ing.pack.unit}<br>${M(ing.packPrice)}</td><td>${ing.use.qty}${ing.use.unit}</td><td>${E.round(x.cost, 1)} 元</td></tr>`; }).join('')}
  <tr><td><b>食材小計</b></td><td></td><td></td><td><b>${E.round(u.food, 1)} 元</b></td></tr>
  ${u.pkg.map((x, i) => `<tr><td>${esc(x.name)} ${tag(m.product.packaging[i].tag)}</td><td>${m.product.packaging[i].packQty}入<br>${M(m.product.packaging[i].packPrice)}</td><td>${m.product.packaging[i].perUnit ?? 1}</td><td>${E.round(x.cost, 1)} 元</td></tr>`).join('')}
  <tr><td>水電瓦斯（每份）${tag(m.energyTag)}</td><td></td><td></td><td>${E.round(u.energy, 1)} 元</td></tr>
  </table></div>
  <details><summary>每日、每月成本<span class="s">基準情境</span></summary><div class="in"><table>
  <tr><td>每日批次食材（備 ${b.prep} 份）</td><td>${M(b.foodCost)}</td></tr><tr><td>每日包材（賣 ${b.sold} 份）</td><td>${M(b.packCost)}</td></tr>
  <tr><td>沒賣完報廢（${b.unsold} 份）</td><td>${M(b.wasteCost)}</td></tr>
  ${m.fixedMonthly.map(x => `<tr><td>${esc(x.name)} ${tag(x.tag)}</td><td>${M(x.amount)}/月</td></tr>`).join('')}
  <tr><td>設備折舊</td><td>${M(m.depMonthly)}/月</td></tr><tr><td>自己的人工（${E.round(b.hours, 1)} 小時 × ${M(m.wagePerHour)}）</td><td>${M(b.ownWage)}/天</td></tr>
  <tr><td>稅務</td><td class="sm">${esc(d.tax || '')}</td></tr></table></div></details>`;

  // 情境
  const rowsScn = (lbl, f) => `<tr><td>${lbl}</td>${E.SCN.map(([k]) => `<td>${f(a.sc[k])}</td>`).join('')}</tr>`;
  S.scn = `<div class="card"><div class="scroll"><table><tr><th></th>${E.SCN.map(([, n]) => `<th>${n}</th>`).join('')}</tr>
  ${rowsScn('每日備貨', s => s.prep + ' 份')}${rowsScn('實際賣出', s => s.sold + ' 份')}${rowsScn('沒賣完', s => s.unsold + ' 份')}
  ${rowsScn('營業額/天', s => M(s.revenue))}${rowsScn('成本/天', s => M(s.cashCost))}${rowsScn('<b>帶回家/天</b>', s => `<b>${M(s.takeHome)}</b>`)}
  ${rowsScn('<b>帶回家/月</b>', s => `<b>${M(s.month)}</b>`)}${rowsScn('扣薪資後利潤/月', s => M(s.monthTrue))}${rowsScn('每小時', s => M(s.perHour))}
  ${rowsScn('每月工時', s => Math.round(s.monthHours) + ' 時')}${rowsScn('回本', s => s.cash.payback != null ? E.round(s.cash.payback, 1) + ' 月' : '不會回本')}
  ${rowsScn('最大資金缺口', s => M(s.cash.maxGap))}</table></div>
  <p class="xs mute">${esc(d.scenarioNote || '')}</p></div>
  <details><summary>第 1、3、6、12 個月（基準）<span class="s">累積現金流</span></summary><div class="in"><table><tr><th>月</th><th>日銷量</th><th>當月帶回家</th><th>累積</th></tr>
  ${b.cash.rows.filter(r => [0, 1, 3, 6, 12].includes(r.month)).map(r => `<tr><td>${r.month === 0 ? '開業前' : '第 ' + r.month + ' 月'}</td><td>${r.sold ?? '—'}</td><td>${M(r.net)}</td><td>${M(r.cum)}</td></tr>`).join('')}</table>
  <p class="xs mute">前 3 個月銷量以 ${(m.ramp || [0.6, 0.8, 0.9]).map(x => Math.round(x * 100) + '%').join('、')} 爬坡【合理推估】。${a.survive ? `慘淡情境每月虧 ${M(-a.sc.bad.month)}，週轉金可撐約 ${E.round(a.survive, 1)} 個月。` : '慘淡情境不虧現金，但收入很低。'}</p></div></details>`;

  // 排程
  const sch = a.sched, li = (x, wait) => `<li class="${wait ? 'w' : ''}"><span class="t">${E.clock(x.at)}–${E.clock(x.to)}</span><span class="d">${esc(x.name)}${x.hands ? '' : '<small>機器在跑，可同時做別的</small>'}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span></li>`;
  S.day = `<div class="card"><div class="grid3" style="margin-top:0"><div class="kpi"><span>起床</span><b>${sch.wake}</b></div><div class="kpi"><span>開賣</span><b>${sch.open}</b></div><div class="kpi"><span>下班</span><b>${sch.finish}</b></div></div>
  <p class="sm">每天實際工作 <b>${E.round(sch.workHours, 1)} 小時</b>（前一天 ${E.round(sch.prevHours, 1)}＋當天 ${E.round(sch.todayHours, 1)}）。等待時間 ${sch.waitMins} 分鐘不算工時。建議 ${sch.sleep} 前睡。${esc(d.weekRest || '')}</p>
  ${sch.tooEarly ? `<div class="note">起床時間早於 03:30，建議減量、前一天先備料，或加一台設備。</div>` : ''}
  <h3>前一天晚上</h3><ul class="tl">${sch.prev.map(x => li(x)).join('')}</ul>
  <h3>營業當天</h3><ul class="tl"><li><span class="t">${sch.wake}</span><span class="d">起床、盥洗</span></li>${sch.day.map(x => li(x, !x.hands)).join('')}
  <li><span class="t">${sch.open}–${sch.close}</span><span class="d"><b>營業</b>${(sch.during || []).map(x => `<small>${esc(x.name)}${x.note ? '：' + esc(x.note) : ''}</small>`).join('')}</span></li>
  ${sch.after.map(x => li(x)).join('')}<li><span class="t">${sch.finish}</span><span class="d"><b>下班</b></span></li></ul></div>
  ${d.capacity ? `<details><summary>設備產能檢查<span class="s">${d.capacity.ok ? '夠用' : '不夠'}</span></summary><div class="in"><p class="sm">${esc(d.capacity.text)}</p></div></details>` : ''}`;

  // 備料
  const buy = E.purchase(m, b.prep), wk = E.purchase(m, b.prep, 6);
  S.buy = `<div class="card"><b>每天要準備（備 ${b.prep} 份）</b><table style="margin-top:8px"><tr><th>品項</th><th>需要</th><th>約</th></tr>${buy.map(x => `<tr><td>${esc(x.name)}</td><td>${x.needText}</td><td>${M(x.exact)}</td></tr>`).join('')}
  <tr><td><b>每天食材包材</b></td><td></td><td><b>${M(buy.reduce((s, x) => s + x.exact, 0))}</b></td></tr></table></div>
  <details><summary>每週採購清單（6 天）<span class="s">${M(wk.reduce((s, x) => s + x.cost, 0))}</span></summary><div class="in"><table><tr><th>品項</th><th>買幾包</th><th>金額</th></tr>${wk.map(x => `<tr><td>${esc(x.name)}<div class="xs mute">${esc(x.shelf)}</div></td><td>${x.packText}</td><td>${M(x.cost)}</td></tr>`).join('')}</table>
  <p class="xs mute">每月約 ${M(wk.reduce((s, x) => s + x.exact, 0) * m.daysPerMonth / 6)}（照實際用量）。</p></div></details>
  ${(d.stock || []).length ? `<details><summary>進貨頻率、安全庫存、剩料處理</summary><div class="in"><ul class="li">${d.stock.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>` : ''}`;

  // 食譜
  const r = d.recipe;
  S.recipe = r ? `<div class="card"><div class="row"><b>${esc(r.name)}</b>${tag('tbd')}</div><p class="xs mute">待試作驗證：配方來自公開食譜與業界常見比例，還沒實際試做。</p>
  <div class="seg" id="rseg">${[10, 30, 50, 100, 200].map(n => `<button data-n="${n}" class="${n === 30 ? 'on' : ''}">${n} 份</button>`).join('')}</div><div id="rtab"></div>
  <h3>步驟</h3><ol class="li" style="padding-left:20px">${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
  <h3>保存與食安</h3><ul class="li">${r.safety.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>容易失敗的原因</h3><ul class="li">${r.fail.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <h3>品質標準</h3><ul class="li">${r.qc.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  ${r.small ? `<div class="note"><b>小批量試作</b><br>${esc(r.small)}</div>` : ''}</div>` : '';

  // 自製或批發
  S.make = (d.makeBuy || []).length ? d.makeBuy.map(x => `<div class="card"><b>${esc(x.item)}</b>
  ${x.options.map(o => { const ra = o.model === 'main' ? a : o.model ? E.analyze(o.model) : null; return `<div style="padding:12px 0 2px;border-top:1px solid var(--line);margin-top:12px"><div class="row"><b class="sm">${esc(o.way)}</b>${o.tag ? tag(o.tag) : ''}</div><p class="xs mute">${esc(o.note || '')}</p>
  ${ra ? `<div class="grid2"><div class="kpi"><span>每份成本</span><b>${M(ra.unit.total)}</b></div><div class="kpi"><span>每天工時</span><b>${E.round(ra.sc.base.hours, 1)} 小時</b></div><div class="kpi"><span>每小時收入</span><b>${M(ra.sc.base.perHour)}</b></div><div class="kpi"><span>每月帶回家</span><b>${M(ra.sc.base.month)}</b></div></div>` : `<p class="sm">成本：${esc(o.cost || '—')}・工時：${esc(o.hours || '—')}</p>`}</div>`; }).join('')}
  <div class="note"><b>建議：</b>${esc(x.pick)}</div></div>`).join('') : '<p class="mute">這個項目沒有自製／批發的選擇。</p>';

  // 供應商
  S.sup = `${(d.suppliers || []).map(s => `<div class="card"><div class="row"><b>${esc(s.name)}</b>${tag(s.tag)}</div><p class="sm">${esc(s.kind)}</p>${s.addr ? `<p class="sm mute">${esc(s.addr)}</p>` : ''}${s.phone ? `<p class="sm"><a href="tel:${esc(s.phone.replace(/[^0-9+]/g, ''))}">${esc(s.phone)}</a></p>` : ''}<p class="sm">${esc(s.items)}</p>${s.url ? `<p class="src"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></p>` : ''}</div>`).join('')}
  ${d.inquiry ? `<details><summary>電話詢價清單與話術</summary><div class="in"><ul class="li">${d.inquiry.list.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="note" style="white-space:pre-wrap">${esc(d.inquiry.script)}</div></div></details>` : ''}`;

  // 設備
  const eqAll = m.equipment;
  const tierSum = t => eqAll.filter(x => !x.tier || x.tier.includes(t)).reduce((s, x) => s + (x.owned ? 0 : x.price), 0);
  const MUST = { must: '必須買', later: '可以延後', used: '可買二手', skip: '初期不建議', owned: '已有可沿用' };
  S.eq = `<div class="card"><div class="row"><span>最低成本方案</span><span class="v">${M(tierSum('min'))}</span></div><div class="row" style="margin-top:6px"><span><b>標準配置</b>（本研究採用）</span><span class="v">${M(tierSum('std'))}</span></div><div class="row" style="margin-top:6px"><span>效率提升方案</span><span class="v">${M(tierSum('pro'))}</span></div>
  <p class="sm">本研究用「標準配置」。另加開辦費 ${M(m.startupOther)}、週轉金 ${M(a.workingCapital)}，合計建議準備 <b>${M(a.sugFund)}</b>。</p></div>
  <div class="card"><table><tr><th>設備</th><th>價格</th><th>分類</th></tr>${eqAll.map(x => `<tr><td>${esc(x.name)} ${tag(x.tag)}<div class="xs mute">${esc(x.spec || '')}${x.capacity ? '・' + esc(x.capacity) : ''}</div></td><td>${x.owned ? '已有' : M(x.price)}</td><td class="sm">${MUST[x.must] || ''}<div class="xs mute">${(x.tier || ['min', 'std', 'pro']).map(t => ({ min: '最低', std: '標準', pro: '效率' }[t])).join('/')}</div></td></tr>`).join('')}
  ${(m.startupOther || []).length ? '' : ''}</table>
  <h3>開辦費</h3><table>${(d.model.startupOther || []).map(x => `<tr><td>${esc(x.name)} ${tag(x.tag)}</td><td>${M(x.amount)}</td></tr>`).join('')}</table></div>`;

  // 市場
  const mk = d.market || {};
  S.mkt = `<div class="card"><p class="sm">${esc(mk.summary || '')}</p></div>
  <div class="card"><b>附近同類店家</b><table style="margin-top:8px"><tr><th>店家</th><th>價格</th></tr>${(mk.competitors || []).map(c => `<tr><td>${esc(c.name)}<div class="xs mute">${esc(c.addr || '')}・${esc(c.hours || '')}</div></td><td class="sm" style="white-space:normal">${esc(c.price)}</td></tr>`).join('')}</table></div>
  ${(mk.modes || []).length ? `<details open><summary>銷售方式比較</summary><div class="in"><table>${mk.modes.map(x => `<tr><td><b>${esc(x.mode)}</b><div class="xs mute">${esc(x.note)}</div></td><td class="sm">${esc(x.fit)}</td></tr>`).join('')}</table></div></details>` : ''}
  ${(mk.observe || []).length ? `<details><summary>實地觀察怎麼做</summary><div class="in"><ul class="li">${mk.observe.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>` : ''}`;

  // 法規
  S.law = `${(d.legal || []).map(x => `<div class="card"><div class="row"><b>${esc(x.item)}</b>${tag(x.tag)}</div><p class="sm">${esc(x.rule)}</p><p class="sm"><b>你要做：</b>${esc(x.action)}</p>${x.url ? `<p class="src"><a href="${esc(x.url)}" target="_blank" rel="noopener">官方來源</a></p>` : ''}</div>`).join('')}
  <p class="xs mute">不一概認定小攤販免除所有義務；不確定的項目以主管機關回覆為準。</p>`;

  // 試賣
  const t = d.trial;
  S.trial = t ? `<div class="card"><span class="sm mute">驗證這門生意最少要花</span><div class="big">${M(t.minCost)}</div><p class="sm">${esc(t.minCostNote)}</p></div>
  ${t.steps.map(s => `<details><summary>${esc(s.title)}<span class="s">${esc(s.when || '')}</span></summary><div class="in"><ul class="li">${s.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>`).join('')}
  <div class="card"><b>加量／減量／停止</b><h3 style="color:var(--good)">加量條件</h3><ul class="li">${t.up.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3 style="color:var(--warn)">減量條件</h3><ul class="li">${t.down.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3 style="color:var(--bad)">暫停或停止</h3><ul class="li">${t.stop.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';

  // 風險
  S.risk = `<div class="card"><b>假設重新檢查</b><table style="margin-top:8px">${(d.checks || []).map(c => `<tr><td>${esc(c.q)}<div class="xs mute">${esc(c.result)}</div></td><td>${c.ok ? '<span class="tag t-ok">通過</span>' : '<span class="tag t-tbd">注意</span>'}</td></tr>`).join('')}</table></div>
  ${(d.risks || []).map(x => `<div class="card"><div class="row"><b>${esc(x.name)}</b><span class="tag ${x.level === '高' ? 't-tbd' : 't-est'}">${esc(x.level)}</span></div><p class="sm">${esc(x.text)}</p></div>`).join('')}`;

  // 紀錄
  S.log = logSection(p, a);

  // 來源
  S.src = `<div class="card"><p class="sm mute">共 ${(d.sources || []).length} 筆。研究日期 ${esc(d.researchedAt || '')}。</p>${(d.sources || []).map(s => `<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="row"><b class="sm">${esc(s.title)}</b>${tag(s.tag)}</div><p class="sm">${esc(s.value)}</p><p class="xs mute">${esc(s.region || '')}・查詢 ${esc(s.date)}・可信度 ${esc(s.conf)}${s.basis ? '・' + esc(s.basis) : ''}</p><p class="src"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></p></div>`).join('')}</div>
  <details><summary>研究版本紀錄<span class="s">目前 v${p.version}</span></summary><div class="in"><ul class="li">${(p.versions || []).map(x => `<li>v${x.version}・${new Date(x.at).toLocaleString('zh-TW', { hour12: false })}・${esc(x.note || '')}</li>`).join('')}</ul></div></details>
  <div class="noprint" style="display:flex;gap:8px;margin-top:12px"><button class="btn ghost" id="exp">匯出 JSON</button><button class="btn ghost" onclick="print()">列印／存 PDF</button><button class="btn ghost" id="rerun">重新研究</button></div>`;

  return `<button class="back noprint" onclick="location.hash=''">‹ 研究</button><h1>${esc(d.title)}</h1><p class="sm mute" style="margin-top:-6px">${esc(d.subtitle || '')}</p>
  <div class="sec noprint">${SECS.map(([k, n]) => `<a href="#p/${p.id}/${k}" class="${k === cur ? 'on' : ''}" data-k="${k}">${n}</a>`).join('')}</div>
  ${SECS.map(([k, n]) => S[k] ? `<section id="s-${k}" class="${k === cur ? '' : 'hide'}"><h2>${n}</h2>${S[k]}</section>` : '').join('')}
  ${nextSec(p, cur)}`;
}

function nextSec(p, cur) {
  const i = SECS.findIndex(x => x[0] === cur), n = SECS[i + 1];
  return n ? `<a class="btn ghost full noprint" style="margin-top:16px" href="#p/${p.id}/${n[0]}">下一頁：${n[1]} ›</a>` : '';
}
// ---------- 營運紀錄 ----------
function logSection(p, a) {
  const logs = p.logs || [], c = E.calibrate(a.m, logs.map(x => ({ ...x, left: x.leftover })));
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  return `<div class="card noprint"><b>今天記一筆</b><div class="form">
  <label>日期<input id="ld" type="date" value="${today}"></label><label>賣了幾份<input id="ls" inputmode="numeric"></label>
  <label>收入（元）<input id="lr" inputmode="numeric"></label><label>進貨花多少（元）<input id="lb" inputmode="numeric"></label>
  <label>剩幾份<input id="ll" inputmode="numeric"></label><label>工作幾小時<input id="lh" inputmode="decimal"></label></div>
  <button class="btn full" id="lsave" data-id="${p.id}" style="margin-top:12px">儲存</button></div>
  ${c ? `<div class="card"><b>實際 vs 原本預估（${c.n} 天平均）</b><table style="margin-top:8px"><tr><th></th><th>預估</th><th>實際</th></tr>
  <tr><td>每天賣出</td><td>${a.sc.base.sold} 份</td><td>${E.round(c.sold, 1)} 份</td></tr>
  <tr><td>每天帶回家</td><td>${M(a.sc.base.takeHome)}</td><td>${M(c.net)}</td></tr>
  <tr><td>每小時</td><td>${M(a.sc.base.perHour)}</td><td>${c.perHour != null ? M(c.perHour) : '—'}</td></tr>
  <tr><td>每份實際食材成本</td><td>${M(a.unit.food + a.unit.pack)}</td><td>${c.actualUnitCost != null ? E.round(c.actualUnitCost, 1) + ' 元' : '—'}</td></tr>
  <tr><td>報廢率</td><td>${Math.round(a.sc.base.unsold / a.sc.base.prep * 100)}%</td><td>${Math.round(c.wasteRate * 100)}%</td></tr></table>
  <div class="note">校正後：明天建議備 <b>${c.prepSuggest} 份</b>（實際資料權重 ${Math.round(c.weight * 100)}%，記越多天越準）。</div></div>
  <details><summary>歷史紀錄<span class="s">${logs.length} 天</span></summary><div class="in"><table><tr><th>日期</th><th>賣</th><th>收入</th><th>進貨</th><th>剩</th><th>時</th></tr>${logs.slice().reverse().map(x => `<tr><td>${x.d.slice(5)}</td><td>${x.sold}</td><td>${x.revenue}</td><td>${x.buy}</td><td>${x.leftover}</td><td>${x.hours}</td></tr>`).join('')}</table></div></details>` : '<p class="sm mute">開始試賣後每天記 5 個數字，系統會自動校正銷量、成本和回本時間。</p>'}`;
}

// ---------- 比較 ----------
function compare() {
  const ps = DB.projects.filter(p => p.status === 'done' && A(p));
  if (ps.length < 1) return '<h1>創業項目比較</h1><p class="mute">至少要有一個完成的研究。</p>';
  const rows = [
    ['初期投資', a => M(a.sugFund)], ['每天帶回家', a => M(a.sc.base.takeHome)], ['每月帶回家', a => M(a.sc.base.month)], ['每小時', a => M(a.sc.base.perHour)],
    ['起床', a => a.sched.wake], ['下班', a => a.sched.finish], ['每日工時', a => E.round(a.sched.workHours, 1) + ' 時'], ['回本', a => a.sc.base.cash.payback != null ? E.round(a.sc.base.cash.payback, 1) + ' 月' : '不會'],
    ['慘淡情境/月', a => M(a.sc.bad.month)], ['每天至少賣', a => a.be ? a.be.cash + ' 份' : '—'],
  ];
  const txt = [['體力負擔', 'stamina'], ['製作難度', 'difficulty'], ['庫存風險', 'stockRisk'], ['報廢風險', 'wasteRisk'], ['單人可行', 'solo']];
  return `<h1>創業項目比較</h1><p class="sm mute">都用基準情境。</p><div class="card"><div class="scroll"><table><tr><th></th>${ps.map(p => `<th>${esc(p.data.short || p.data.title)}</th>`).join('')}</tr>
  ${rows.map(([n, f]) => `<tr><td>${n}</td>${ps.map(p => `<td>${f(A(p))}</td>`).join('')}</tr>`).join('')}
  ${txt.map(([n, k]) => `<tr><td>${n}</td>${ps.map(p => `<td class="tx">${esc(p.data.traits?.[k] || '—')}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
}

// ---------- 反向搜尋 ----------
function find() {
  const f = JSON.parse(ls.get('sl_find') || '{}');
  return `<h1>用條件找生意</h1><div class="card"><div class="form">
  <label>預算上限（元）<input id="fb" inputmode="numeric" value="${esc(f.b || '')}" placeholder="50000"></label>
  <label>每天最多工作（小時）<input id="fh" inputmode="decimal" value="${esc(f.h || '')}" placeholder="6"></label>
  <label>希望每天賺（元）<input id="fd" inputmode="numeric" value="${esc(f.d || '')}" placeholder="2000"></label>
  <label>最早幾點起床<input id="fw" type="time" value="${esc(f.w || '')}"></label></div>
  <button class="btn full" id="fgo" style="margin-top:12px">比對已研究的項目</button>
  <p class="xs mute">只比對已完成研究的項目；想找新項目，把條件寫在研究頁的輸入框送出。</p></div><div id="fres"></div>`;
}
function findRun() {
  const f = { b: $('#fb').value, h: $('#fh').value, d: $('#fd').value, w: $('#fw').value }; ls.set('sl_find', JSON.stringify(f));
  const ps = DB.projects.filter(p => p.status === 'done' && A(p));
  const out = ps.map(p => {
    const a = A(p), gaps = [];
    if (f.b && a.sugFund > +f.b) gaps.push(`資金差 ${M(a.sugFund - f.b)}`);
    if (f.h && a.sched.workHours > +f.h) gaps.push(`多做 ${E.round(a.sched.workHours - f.h, 1)} 小時`);
    if (f.d && a.sc.base.takeHome < +f.d) gaps.push(`每天少賺 ${M(f.d - a.sc.base.takeHome)}`);
    if (f.w && E.hm(a.sched.wake) < E.hm(f.w)) gaps.push(`要早 ${E.hm(f.w) - E.hm(a.sched.wake)} 分鐘起床`);
    return { p, a, gaps };
  }).sort((x, y) => x.gaps.length - y.gaps.length);
  $('#fres').innerHTML = out.map(x => `<a class="card pj" href="#p/${x.p.id}"><div class="row"><b>${esc(x.p.data.title)}</b>${x.gaps.length ? '<span class="tag t-tbd">不符合</span>' : '<span class="tag t-ok">符合</span>'}</div><p class="sm">${x.gaps.length ? x.gaps.join('・') : '全部條件都符合（基準情境）'}</p></a>`).join('') || '<p class="mute">沒有已研究的項目。</p>';
  $('#fres').insertAdjacentHTML('beforeend', `<div class="card"><p class="sm">要我照這個條件找新的項目嗎？</p><button class="btn ghost full" id="fask" style="margin-top:8px">送出：用這些條件研究新項目</button></div>`);
  $('#fask').onclick = () => ask(`請依條件找適合的小吃項目：預算 ${f.b || '不限'} 元、每天最多工作 ${f.h || '不限'} 小時、希望每天賺 ${f.d || '不限'} 元、最早 ${f.w || '不限'} 起床。`);
}

// ---------- 營運紀錄頁 ----------
function logPage() {
  const ps = DB.projects.filter(p => p.status === 'done');
  return `<h1>實際營運紀錄</h1><p class="sm mute">選一個正在試賣的項目記帳。</p>${ps.map(p => `<a class="card pj" href="#p/${p.id}/log"><div class="row"><b>${esc(p.data.title)}</b><span class="sm mute">${(p.logs || []).length} 天</span></div></a>`).join('') || '<p class="mute">還沒有研究完成的項目。</p>'}`;
}

// ---------- 調整 ----------
function adjust(p) {
  const m = modelOf(p), o = p.overrides || {};
  const rent = m.fixedMonthly.find(x => x.rent);
  $('#app').innerHTML = `<button class="back" id="bk">‹ 回結論</button><h1>調整參數</h1><p class="sm mute">改完全部數字會自動重算，原始研究保留不動。</p>
  <div class="card"><div class="form"><label>售價（元）<input id="o_price" inputmode="numeric" value="${m.product.price}"></label>
  <label>每月營業天數<input id="o_days" inputmode="numeric" value="${m.daysPerMonth ?? 26}"></label>
  <label>開賣時間<input id="o_open" type="time" value="${m.openTime}"></label><label>收攤時間<input id="o_close" type="time" value="${m.closeTime}"></label>
  ${rent ? `<label>${esc(rent.name)}（元/月）<input id="o_rent" inputmode="numeric" value="${rent.amount}"></label>` : ''}</div>
  <h3>每天賣出份數</h3><div class="form">${E.SCN.map(([k, n]) => `<label>${n}<input data-sold="${k}" inputmode="numeric" value="${m.scenarios[k].sold}"></label>`).join('')}</div>
  <h3>進貨價格</h3><div class="form">${m.product.ingredients.map(x => `<label>${esc(x.name)}（${x.pack.qty}${x.pack.unit}）<input data-ing="${esc(x.name)}" inputmode="numeric" value="${x.packPrice}"></label>`).join('')}</div>
  <div style="display:flex;gap:8px;margin-top:14px"><button class="btn" id="osave">儲存並重算</button><button class="btn ghost" id="oreset">還原研究值</button></div></div>`;
  $('#bk').onclick = () => render();
  $('#oreset').onclick = async () => { await rpc('sl_override', { p_pin: PIN, p_id: p.id, p_over: {} }); await load(); toast('已還原'); render(); };
  $('#osave').onclick = async () => {
    const ov = { price: $('#o_price').value, days: $('#o_days').value, open: $('#o_open').value, close: $('#o_close').value, sold: {}, ing: {} };
    if ($('#o_rent')) ov.rent = $('#o_rent').value;
    document.querySelectorAll('[data-sold]').forEach(i => ov.sold[i.dataset.sold] = i.value);
    document.querySelectorAll('[data-ing]').forEach(i => ov.ing[i.dataset.ing] = i.value);
    try { await rpc('sl_override', { p_pin: PIN, p_id: p.id, p_over: ov }); await load(); toast('已重算'); render(); } catch (e) { toast('儲存失敗：' + e.message); }
  };
}

async function ask(text) {
  if (!text || text.trim().length < 2) return toast('先寫下想法');
  try { await rpc('sl_request', { p_pin: PIN, p_text: text }); await load(); location.hash = ''; render(); toast('已送出，研究完成後會出現在「我的研究專案」'); }
  catch (e) { toast(e.message.includes('queue full') ? '排隊中的研究太多，等前面完成再送' : '送出失敗：' + e.message); }
}

// ---------- 路由 ----------
function render() {
  if (!DB) return login();
  $('#tabs').classList.remove('hide');
  const h = location.hash.slice(1).split('/');
  const tabFor = { '': 'home', compare: 'compare', find: 'find', log: 'log', p: 'home' };
  document.querySelectorAll('nav.tab button').forEach(b => b.classList.toggle('on', b.dataset.t === (tabFor[h[0]] || 'home')));
  const app = $('#app');
  if (h[0] === 'p') {
    const p = DB.projects.find(x => x.id === h[1]);
    if (!p || !A(p)) { app.innerHTML = '<p class="mute">找不到這份研究。</p>'; return; }
    const cur = SECS.some(x => x[0] === h[2]) ? h[2] : 'sum';
    app.innerHTML = project(p, cur);
    bindProject(p);
    window.scrollTo(0, 0);
    const on = document.querySelector('.sec a.on'); on && on.scrollIntoView({ inline: 'center', block: 'nearest' });
    return;
  }
  app.innerHTML = h[0] === 'compare' ? compare() : h[0] === 'find' ? find() : h[0] === 'log' ? logPage() : home();
  window.scrollTo(0, 0);
  document.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { $('#ask').value = b.dataset.ex; });
  $('#send') && ($('#send').onclick = () => ask($('#ask').value));
  $('#fgo') && ($('#fgo').onclick = findRun);
}
function bindProject(p) {
  $('#adj') && ($('#adj').onclick = () => adjust(p));
  $('#exp') && ($('#exp').onclick = () => { const a = A(p); const blob = new Blob([JSON.stringify({ research: p.data, overrides: p.overrides, logs: p.logs, computed: { base: a.sc.base, scenarios: a.sc, sched: a.sched, fund: { min: a.minFund, suggest: a.sugFund, working: a.workingCapital } } }, null, 1)], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = (p.data.short || 'research') + '.json'; l.click(); });
  $('#rerun') && ($('#rerun').onclick = async () => { const note = prompt('想要重新研究什麼？（可留空）') ?? null; if (note === null) return; await rpc('sl_rerun', { p_pin: PIN, p_id: p.id, p_note: note }); await load(); toast('已排入重新研究'); location.hash = ''; });
  $('#lsave') && ($('#lsave').onclick = async () => {
    const v = id => $(id).value.trim();
    if (!v('#ls') || !v('#lr')) return toast('至少填賣了幾份和收入');
    try { await rpc('sl_log_save', { p_pin: PIN, p_id: p.id, p: { d: v('#ld'), sold: +v('#ls') || 0, revenue: +v('#lr') || 0, buy: +v('#lb') || 0, leftover: +v('#ll') || 0, hours: +v('#lh') || 0 } }); await load(); toast('已記錄'); location.hash = `p/${p.id}/log`; render(); } catch (e) { toast('儲存失敗：' + e.message); }
  });
  const r = p.data.recipe;
  if (r) {
    const draw = n => { const s = E.scaleRecipe(r, n); $('#rtab').innerHTML = `<p class="sm" style="margin-top:10px">${n} 份：分 ${s.batches} 批，每批約 ${s.perBatch} 份（設備一批最多 ${r.cap} 份）</p><table><tr><th>材料</th><th>每批</th><th>總共</th></tr>${s.items.map(x => `<tr><td>${esc(x.name)}${x.adjusted ? '<div class="xs mute">大批量調味已縮減，需試作校正</div>' : ''}</td><td>${fmtQ(x.perBatchQty, x.unit)}</td><td>${fmtQ(x.totalQty, x.unit)}</td></tr>`).join('')}</table>`; };
    draw(30);
    document.querySelectorAll('#rseg button').forEach(b => b.onclick = () => { document.querySelectorAll('#rseg button').forEach(x => x.classList.toggle('on', x === b)); draw(+b.dataset.n); });
  }
}
const fmtQ = (q, u) => { try { const b = E.toBase(q, u); return b.dim === 'pc' ? `${Math.ceil(q)} ${u}` : E.prettyQty(b.v, b.dim); } catch { return `${E.round(q, 1)} ${u}`; } };

document.querySelectorAll('nav.tab button').forEach(b => b.onclick = () => { location.hash = b.dataset.t === 'home' ? '' : b.dataset.t; });
addEventListener('hashchange', render);
(async () => { if (!PIN) return login(); try { await load(); render(); } catch (e) { if (e.message === 'bad pin') { ls.del('sl_pin'); login(); } else login('連線失敗：' + e.message); } })();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
