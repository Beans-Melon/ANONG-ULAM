"use strict";
(()=>{
  if(location.hostname!=="beans-melon.github.io"||!location.pathname.startsWith("/ANONG-ULAM/"))return;
  const key="au.insights.v1",day=86400000;
  const id=()=>crypto.randomUUID().replaceAll("-","");
  const read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
  const save=value=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
  const source=()=>{
    const ua=navigator.userAgent;
    if(/Messenger|FBAN\/Messenger|FBAN\/Orca|FB_IAB\/MESSENGER/i.test(ua))return "Messenger";
    if(/Instagram/i.test(ua))return "Instagram";
    if(/FBAN|FBAV|FB_IAB/.test(ua))return "Facebook";
    let host;
    try{host=new URL(document.referrer).hostname}catch{return ""}
    if(host===location.hostname)return "";
    if(/(^|\.)messenger\.com$/.test(host))return "Messenger";
    if(/(^|\.)facebook\.com$/.test(host))return "Facebook";
    if(/(^|\.)instagram\.com$/.test(host))return "Instagram";
    return /(^|\.)(google|bing|duckduckgo|yahoo)\./.test(host)?"Search":"Other";
  };
  const privacy=document.createElement('details');
  privacy.style.cssText='max-width:720px;margin:16px auto;padding:14px 20px;font:14px/1.5 system-ui;background:#eff4eb;color:#173c32;border-radius:14px';
  privacy.innerHTML='<summary style="cursor:pointer;font-weight:600">Privacy · Optional usage analytics</summary><p>Help improve Anong Ulam? We count visits and button taps using a random browser ID, traffic source and approximate country from your network. No GPS, recipes or shopping lists are sent. Analytics records expire after 31 days plus daily cleanup. Change your choice here anytime.</p><button>Allow analytics</button> <button>No thanks</button> <span role="status"></span>';
  const [yes,no]=privacy.querySelectorAll('button');
  for(const b of [yes,no])b.style.cssText='padding:10px;border:1px solid #537259;border-radius:10px;background:white;color:#173c32;cursor:pointer';
  const status=privacy.querySelector('span');
  function place(){
    const choice=read();
    status.textContent=choice?.allow?'Enabled':'Off';
    if(!choice&&document.querySelector('main .hero')){
      privacy.open=true;
      document.querySelector('main .hero').after(privacy);
    }else document.body.append(privacy);
  }
  const entry=source();
  function send(e){
    const v=read(),now=Date.now();
    if(!v?.allow||document.hidden||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return;
    if(!v.b||now-v.created>=30*day){v.created=now;v.b=id();v.s=null}
    if(!v.s||now-v.last>=1800000){v.s=id();v.r=entry}
    if(e==='active'&&now-v.last<120000)return;
    v.last=now;
    if(!save(v))return;
    fetch('https://anong-ulam-insights.vlmilan24.workers.dev/collect',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body:JSON.stringify({s:v.s,b:v.b,e,r:v.r})}).catch(()=>{});
  }
  function choose(allow){
    if(!save(allow&&read()?.allow?read():{allow})){status.textContent='Storage unavailable. Analytics off.';return}
    privacy.open=false;place();if(allow)send('views');
  }
  yes.onclick=()=>choose(true);no.onclick=()=>choose(false);
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||!crypto.randomUUID)return;
  if(document.querySelector('main .hero')||read())place();
  else {
    const observer=new MutationObserver(()=>{if(document.querySelector('main .hero')){observer.disconnect();place()}});
    observer.observe(document.getElementById('root'),{childList:true,subtree:true});
  }
  document.addEventListener('click',ev=>{
    if(!ev.isTrusted)return;
    const b=ev.target.closest?.('button,a');
    if(!b)return;
    const label=b.textContent.trim();
    if(b.matches('.featured,.image-open,.card-title,.item-top button:first-child'))send('recipes');
    else if(b.matches('.basket')||label==='View grocery list')send('basket');
    else if(label==='Add to meal plan'||label.startsWith('Add dish to'))send('adds');
    else if(label==='Download PDF')send('pdf');
    else if(b.matches('a[href^="https://www.youtube.com/results?"]'))send('youtube');
  },true);
  if(document.hidden){
    const visible=()=>{if(!document.hidden){send('views');document.removeEventListener('visibilitychange',visible)}};
    document.addEventListener('visibilitychange',visible);
  }else send('views');
  let lastAction=Date.now();
  for(const event of ['pointerdown','scroll','keydown'])document.addEventListener(event,()=>{lastAction=Date.now()},{passive:true,capture:true});
  setInterval(()=>{if(Date.now()-lastAction<120000)send('active')},60000);
})();
