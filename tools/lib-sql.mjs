// 把共用研究資料庫同步到 sl_lib（只接受資料庫管理連線）
import { LIB } from '../lib/library.mjs';
const q = s => s == null ? 'null' : `'${String(s).replace(/'/g, "''")}'`;
for (const e of LIB) {
  const data = JSON.stringify({ name: e.name, ...e.data, conf: e.conf, tag: e.tag, note: e.note || '' });
  console.log(`select sl_lib_put(${q(e.k)}, ${q(e.cat)}, $J$${data}$J$::jsonb, ${e.src ? `$J$${JSON.stringify({ title: e.src.title, url: e.src.url })}$J$::jsonb` : 'null'}, ${q(e.checked)}::date, ${q(e.until)}::date);`);
}
