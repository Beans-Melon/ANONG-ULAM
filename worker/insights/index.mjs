import html from './dashboard.html';
const origin='https://beans-melon.github.io';
const issuer='https://cold-paper-b770.cloudflareaccess.com';
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const parse=s=>JSON.parse(new TextDecoder().decode(decode(s)));
let keys,expires=0;
async function authorized(req,env){
  try{
    const parts=req.headers.get('Cf-Access-Jwt-Assertion').split('.');
    if(parts.length!==3||!env.AUD)return false;
    const [h,p,s]=parts, header=parse(h),claims=parse(p), now=Date.now()/1000;
    if(header.alg!=='RS256'||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(env.AUD)||!(claims.exp>now)||claims.nbf>now)return false;
    if(now>expires){
      keys=(await (await fetch(issuer+'/cdn-cgi/access/certs')).json()).keys;
      expires=now+300;
    }
    const key=await crypto.subtle.importKey('jwk',keys.find(k=>k.kid===header.kid),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(h+'.'+p));
  }catch{return false}
}
const fields=['views','recipes','adds','basket','pdf','youtube','active'];
const validId=v=>typeof v==='string'&&/^[a-f0-9]{32}$/.test(v);
export async function collect(req,env){
  const reply=status=>new Response(null,{status,headers:{'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store'}});
  if(req.method!=='POST'||req.headers.get('Origin')!==origin||!req.headers.get('Content-Type')?.startsWith('text/plain')||Number(req.headers.get('content-length')??999)>400)return reply(403);
  const body=await req.json().catch(()=>null);
  if(!validId(body?.b)||!validId(body?.s)||!fields.includes(body?.e))return reply(400);
  if(env.LIMIT&&!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success)return reply(429);
  const country=/^[A-Z]{2}$/.test(req.cf?.country)?req.cf.country:'XX';
  const source=['Messenger','Facebook','Instagram','Search','Other'].includes(body.r)?body.r:'Direct / unknown';
  const col=body.e==='active'?'views':body.e;
  const now=Math.floor(Date.now()/1000);
  await env.DB.prepare(`INSERT INTO visits(sid,browser,started,last,country,source,${col}) VALUES(?,?,?,?,?,?,?)
  ON CONFLICT(sid) DO UPDATE SET last=excluded.last,${col}=visits.${col}+excluded.${col} WHERE visits.browser=excluded.browser`).bind(body.s,body.b,now,now,country,source,Number(body.e!=='active')).run();
  return reply(204);
}
export async function report(db,days){
  const now=Math.floor(Date.now()/1000),start=Math.floor((now+10800)/86400)*86400-10800-(days-1)*86400;
  const stats='count(*) visits,count(distinct browser) people,sum(views) views,sum(recipes) recipes,sum(adds) adds,sum(basket) basket,sum(pdf) pdf,sum(youtube) youtube';
  const query=(fields,tail='')=>db.prepare('SELECT '+fields+' FROM visits WHERE started>=? '+tail).bind(start);
  const [totals,series,countries,sources,live]=await db.batch([
    query(stats),query("strftime('"+(days===1?'%H':'%Y-%m-%d')+"',started+10800,'unixepoch') slot,"+stats,'GROUP BY slot ORDER BY slot'),
    query('country label,count(*) visits,count(distinct browser) people','GROUP BY country ORDER BY visits DESC'),
    query('source label,count(*) visits','GROUP BY source ORDER BY visits DESC'),
    db.prepare('SELECT count(distinct browser) n FROM visits WHERE last>=?').bind(now-300)
  ]);
  return {now,start,days,totals:totals.results[0],series:series.results,countries:countries.results,sources:sources.results,live:live.results[0].n};
}
export default {
 async scheduled(event,env){await env.DB.prepare("DELETE FROM visits WHERE started < unixepoch()-31*86400").run()},
 async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname==='/collect')return collect(req,env);
  const headers={'Cache-Control':'private, no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"};
  if(url.pathname!=='/dashboard'||!await authorized(req,env))return new Response('Access required',{status:403,headers});
  const days=Number(url.searchParams.get('days'));
  if([1,7,30].includes(days))return Response.json(await report(env.DB,days),{headers});
  return new Response(html,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}});
 }
};
