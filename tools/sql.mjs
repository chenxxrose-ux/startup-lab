// 產生「寫入資料庫」的 SQL：研究資料直接寫進資料庫，不用重新部署網站。
// 用法：node tools/sql.mjs out/onigiri.json [專案id|-] [done|researching] [備註] > x.sql
// sl_publish2 只接受資料庫管理連線；網站 API（匿名金鑰）呼叫一律拒絕。
import fs from 'node:fs';
import * as E from '../engine.js';
const [file, id, status = 'done', note = ''] = process.argv.slice(2);
const d = JSON.parse(fs.readFileSync(file, 'utf8'));
// 寫入前先用引擎驗算，有錯就不產生 SQL
const a = E.analyze(d.model);
if (a.errs.length) { console.error('驗算失敗：' + a.errs.join('；')); process.exit(1); }
const json = JSON.stringify(d);
if (json.includes('$J$')) throw new Error('資料含有分隔字串');
const q = s => s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`;
const pid = id && id !== '-' ? q(id) + '::uuid' : 'null';
console.log(`select sl_publish2(${pid}, ${q(d.request || d.title)}, $J$${json}$J$::jsonb, ${q(note)}, ${q(status)}, ${q(d.depth || 'deep')});`);
