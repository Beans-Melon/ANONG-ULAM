import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const source=file('index.mjs').replace("import html from './dashboard.html';","const html='';");
const {collect,report,default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const db=new DatabaseSync(':memory:');
db.exec(file('schema.sql'));
const DB={prepare(sql){const stmt=db.prepare(sql);return {bind(...args){return {run:()=>stmt.run(...args),all:()=>stmt.all(...args)}}}},batch:q=>q.map(s=>({results:s.all()}))};
const hit=(e,s)=>collect({method:'POST',cf:{country:'PH'},headers:new Headers({'Origin':'https://beans-melon.github.io','Content-Type':'text/plain','Content-Length':'100'}),json:async()=>({e,s:s.repeat(32),b:'f'.repeat(32),r:'Messenger'})},{DB});
assert.equal((await worker.fetch(new Request('https://example.org/dashboard?days=7'),{DB})).status,403);
assert.equal((await hit('invalid','a')).status,400);
for(const slot of ['a','b'])for(const e of ['views','recipes','basket','pdf','active'])assert.equal((await hit(e,slot)).status,204);
for(const days of [1,7,30]){
 const r=await report(DB,days);
 assert.equal(r.totals.visits,2);assert.equal(r.totals.people,1);assert.equal(r.live,1);
 assert.equal(r.totals.views,2);assert.equal(r.totals.pdf,2);assert.equal(r.series[0].recipes,2);
 assert.equal(r.countries[0].label,'PH');assert.equal(r.sources[0].label,'Messenger');
}
