// 把 out/<名稱>.json 寫進資料庫（自動留版本）。
// 用法：SL_PIN=xxxxxx node tools/publish.mjs onigiri "我想在鳳山賣飯糰" "備註" [專案id]
import fs from 'node:fs';
const SB = 'https://bhaxitqzdrcndshxgvtx.supabase.co/rest/v1/rpc/';
const ANON = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8').match(/const ANON = '([^']+)'/)[1];
const [name, request, note, id] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(`out/${name}.json`, 'utf8'));
const r = await fetch(SB + 'sl_publish', { method: 'POST', headers: { apikey: ANON, Authorization: 'Bearer ' + ANON, 'content-type': 'application/json' }, body: JSON.stringify({ p_pin: process.env.SL_PIN, p_id: id || null, p_request: request, p_data: data, p_note: note }) });
console.log(r.status, await r.text());
