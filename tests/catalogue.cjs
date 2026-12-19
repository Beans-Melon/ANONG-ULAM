const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {createHash} = require('node:crypto');
const markets = require('../docs/markets.js');
const app = fs.readFileSync('docs/app.js','utf8');
const catalogue = app.slice(app.indexOf('var Cd=')+7,app.indexOf(';var Rb='));
const {recipes,ingredients}=vm.runInNewContext('('+catalogue+')',{}, {timeout:3000});
const ids=new Set(), hashes=new Set(), keys=new Set();
const main=recipes.filter(d=>d.category!=='Tipid Hack'), tipid=recipes.filter(d=>d.category==='Tipid Hack');
assert.equal(main.length,300,'main catalogue stays 300');
assert.equal(tipid.length,60,'Tipid Hack separate category');
assert(app.includes('p==="All dishes"&&d.category!=="Tipid Hack"'),'All dishes excludes Tipid Hack');
for(const dish of tipid){ assert(dish.steps.length>=3&&!dish.steps.join(' ').includes('traditional method'),dish.name);
  for(const i of dish.ingredients) assert(i.qty>0&&i.label&&i.sourceAmount&&ingredients[i.key],dish.name); }
for(const dish of main){
  assert(!ids.has(dish.id)); ids.add(dish.id);
  assert(/^\.\/food\/[\w-]+\.(jpg|webp)$/.test(dish.image));
  const file=fs.readFileSync('docs/'+dish.image);
  hashes.add(createHash('sha256').update(file).digest('hex'));
  assert(dish.ingredients.length);
  for(const {key,qty} of dish.ingredients){
    assert(ingredients[key] && Number.isFinite(qty) && qty>=0,key);
    keys.add(key);
  }
}
assert.equal(hashes.size,300);
for (const [country,factor] of Object.entries({PH:1,QA:.105,AE:.11,SA:.1,GB:.03,CA:.05,AU:.055,US:.038})){
  let missing=0;
  for(const key of keys){
    const q=markets.quote(ingredients[key],country,factor,{});
    if(q===null) missing++;
    else assert(Number.isFinite(q.price) && q.price>=0,key);
  }
  console.log(country,keys.size,'units checked,',missing,'missing before restrictions and store overrides');
}
assert.equal(markets.region('Asia/Manila'),'PH');
assert.equal(markets.region('Asia/Qatar'),'QA');
assert.equal(markets.quote(ingredients.chicken,'PH',1,{}).price,.19961);
assert.equal(markets.quote({name:'Egg',unit:'pc'},'PH',1,{}).price,8.16);
assert.equal(markets.quote({name:'Unknown',unit:'as needed'},'PH',1,{}),null);
assert.equal(require('../docs/version.json').version,'v'+require('../package.json').version);
for(const name of ['Pork belly','Pig ears','Cooking rice wine','Ham']){
  assert(markets.qdc('QA',name));
  assert(!markets.qdc('PH',name));
}
assert(!markets.qdc('QA','Pigeon peas'));
