// Pilot +60 QC — copy/preview only, live catalogue untouched.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('docs/app.js','utf8');
const cat=app.slice(app.indexOf('var Cd=')+7,app.indexOf(';var Rb='));
const {recipes,ingredients}=vm.runInNewContext('('+cat+')');
const pilot=JSON.parse(fs.readFileSync('docs/pilot-plus60/dishes.json','utf8'));
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
assert.equal(recipes.filter(r=>r.category!=='Tipid Hack').length,300,'main still 300'); assert.equal(recipes.filter(r=>r.category==='Tipid Hack').length,60);
assert.equal(pilot.count,60); assert.equal(pilot.dishes.length,60);
const existing=new Set(recipes.filter(r=>r.category!=='Tipid Hack').map(r=>norm(r.name)));
const seen=new Set(),ids=new Set(),buckets={};
for(const d of pilot.dishes){
  assert(!existing.has(norm(d.name)),'duplicate vs live: '+d.name);
  assert(!seen.has(norm(d.name)),'duplicate in pilot: '+d.name); seen.add(norm(d.name));
  assert(d.id>300&&!ids.has(d.id)); ids.add(d.id);
  assert(d.minutes>0&&d.description&&d.steps.length>=3,d.name);
  assert(d.ingredients.length>=4,d.name);
  for(const i of d.ingredients) assert(ingredients[i.key]&&i.qty>0&&i.label&&i.sourceAmount,'incomplete ingredient '+i.key+' in '+d.name); assert(d.category==='Tipid Hack'&&d.tipidHack&&!d.steps.join(' ').includes('traditional method'),d.name);
  buckets[d.bucket]=(buckets[d.bucket]||0)+1;
}
assert.deepEqual(buckets,{'Budget / tipid':12,'Regional':12,'Dietary':10,'Occasion':10,'Breakfast / merienda':8,'Kids / quick':8});
console.log('PILOT QC PASS: live 300 untouched + pilot 60 = 360 total, 0 duplicates, all ingredient keys resolve');
console.log(buckets);
