import * as E from '../engine.js';
import assert from 'node:assert/strict';
// 單位換算
assert.equal(E.toBase(1,'台斤').v,600); assert.equal(E.toBase(2,'公斤').v,2000);
// 米：1kg 生米→2.2kg 熟飯；單份 150g 熟飯；損耗 3%
const rice={name:'米',pack:{qty:30,unit:'kg'},packPrice:1500,yield:2.2,use:{qty:150,unit:'g'},loss:0.03};
const c=E.ingredientCost(rice);
assert.ok(Math.abs(c.raw-150/2.2)<1e-9);
assert.ok(Math.abs(c.cost-(150/2.2/0.97)/30000*1500)<1e-9);
const p={product:{price:40,ingredients:[rice,{name:'蛋',pack:{qty:30,unit:'顆'},packPrice:180,use:{qty:1,unit:'顆'}}],packaging:[{name:'袋',packQty:1000,packPrice:300}],energyPerUnit:0.5},
 fixedMonthly:[{name:'攤位',amount:3000}],daysPerMonth:26,wagePerHour:200,
 equipment:[{name:'鍋',price:6000,lifeMonths:36}],startupOther:[{name:'首批',amount:3000}],
 scenarios:{bad:{sold:40,prep:80},cons:{sold:70,prep:90},base:{sold:100,prep:110},good:{sold:130,prep:140}},
 openTime:'06:00',closeTime:'10:30',
 tasks:[{id:'rice',name:'煮飯',mins:50,hands:false},{id:'fill',name:'配料',mins:40,hands:true},{id:'wrap',name:'包',perUnitMins:0.3,hands:true,after:['rice','fill'],day:'day'},{id:'clean',name:'清潔',mins:40,hands:true,day:'after'}]};
const r=E.analyze(p);
assert.deepEqual(r.errs,[]);
console.log('unit',r.unit.total.toFixed(2),'base takeHome',r.sc.base.takeHome.toFixed(0),'month',r.sc.base.month.toFixed(0),'payback',r.sc.base.cash.payback, 'wake',r.sched.wake,'finish',r.sched.finish,'hrs',r.sched.workHours.toFixed(2));
// 排程：煮飯等待與配料重疊 → 準備時間 = max(50,40)+0.3×110 = 83
assert.equal(r.sched.prepSpanMins,83);
// 慘淡：不應有回本
console.log('bad',r.sc.bad.takeHome.toFixed(0),r.sc.bad.cash.payback);
const s=E.scaleRecipe({base:10,cap:40,items:[{name:'米',qty:1,unit:'kg',kind:'main'},{name:'鹽',qty:10,unit:'g',kind:'season'}]},100);
assert.equal(s.batches,3); console.log(s.items);
console.log(E.purchase(r.m,110).map(x=>x.name+' '+x.needText+' '+x.packText+' '+E.money(x.cost)));
console.log('OK');
