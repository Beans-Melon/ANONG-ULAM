const origin = "https://beans-melon.github.io";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Cache-Control": "no-store",
  "Vary": "Origin"
};
const respond = (status,data={})=>Response.json(data,{status,headers});
const email=/^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
const escape=value=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

function pdf(text) {
  const lines = text.normalize("NFKD").replace(/\p{M}/gu,"").replaceAll("₱","PHP ").replaceAll("£","GBP ")
    .replace(/[—–•·]/g,"-").replace(/[^\x20-\x7e\n]/g,"?")
    .split("\n").flatMap(line=>line.match(/.{1,84}(?:\s+|$)|.{1,84}/g)||[""]);
  const count=Math.ceil(lines.length/45);
  const objects=["<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${count} /Kids [${Array.from({length:count},(_,i)=>(4+2*i)+" 0 R").join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  for(let i=0;i<count;i++){
    const body=lines.slice(i*45,i*45+45).map(line=>"("+line.replace(/[()\\]/g,"\\$&")+") Tj T*").join("\n");
    const stream=`0.09 0.28 0.19 rg 0 775 595 67 re f BT /F 20 Tf 1 1 1 rg 36 802 Td (Anong Ulam   /   Grocery list) Tj ET
BT /F 10 Tf 0.09 0.2 0.14 rg 36 748 Td 15 TL
${body}
ET
BT /F 9 Tf 36 36 Td (Anong Ulam    |    ${i+1} / ${count}) Tj ET\n`;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F 3 0 R >> >> /Contents ${5+2*i} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  }
  let out="%PDF-1.4\n",table="0000000000 65535 f \n";
  objects.forEach((obj,i)=>{
    table+=String(out.length).padStart(10,"0")+" 00000 n \n";
    out+=`${i+1} 0 obj\n${obj}\nendobj\n`;
  });
  const size=objects.length+1;
  return btoa(out+`xref\n0 ${size}\n${table}trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${out.length}\n%%EOF\n`);
}

export default {
  async fetch(request,env) {
    if(request.headers.get("Origin")!==origin)return respond(403);
    if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
    const path=new URL(request.url).pathname;
    const ready=Boolean(env.RESEND_API_KEY && email.test(env.MAIL_FROM||"") &&
      env.TURNSTILE_SECRET && env.SITEKEY && env.MAIL_LIMIT);
    if(path==="/config" && request.method==="GET")return respond(200,{sitekey:ready?env.SITEKEY:null});
    if(path!=="/send"||request.method!=="POST")return respond(404);
    if(!ready)return respond(503);
    if(request.headers.get("Content-Type")!=="application/json")return respond(415);
    const length=Number(request.headers.get("Content-Length"));
    if(!length||length>100000)return respond(413);
    let data;
    try { data=await request.json(); } catch {return respond(400);}
    const {to,text,token,id}=data||{};
    if(typeof to!=="string"||to.length>254||!email.test(to)||typeof text!=="string"||text.length>30000||
      !text.startsWith("ANONG-ULAM • Grocery list\n")||!text.includes("\nRemaining known-price subtotal: ")||
      !/\n\[(?: |have)\] /.test(text)||typeof token!=="string"||!token||token.length>2048||
      typeof id!=="string"||!/^[-a-f0-9]{36}$/.test(id))return respond(400);
    // Remove product links. Only send the fixed grocery template.
    const list=text.replace(/https?:\/\/[^\s]+/gi,"").replace(/[ \t]+$/gm,"");
    if(/[@<>\x00-\x09\x0b-\x1f]|\b[a-z0-9-]+\.[a-z]{2,}\b/i.test(list))return respond(400);
    try {
      const ip=request.headers.get("CF-Connecting-IP")||"unknown";
      if(!(await env.MAIL_LIMIT.limit({key:ip})).success)return respond(429);
      const verify=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{
        method:"POST",body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token,remoteip:ip}),
        signal:AbortSignal.timeout(4500)});
      const check=await verify.json();
      if(!check.success||check.hostname!=="beans-melon.github.io"||check.action!=="grocery")return respond(403);
      const html='<div style="max-width:600px;margin:auto;background:#fffaf2;color:#173f2a;font:16px/1.6 Arial;padding:24px"><h1 style="font-family:Georgia">Anong Ulam</h1><h2>Your grocery list</h2><div style="white-space:pre-wrap;overflow-wrap:anywhere">'+escape(list.split("\n").slice(1).join("\n"))+'</div></div>';
      const response=await fetch("https://api.resend.com/emails",{method:"POST",
        headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"grocery/"+id},
        body:JSON.stringify({from:"Anong Ulam <"+env.MAIL_FROM+">",to:[to],subject:"Anong Ulam — Your grocery list",html,text:list,
          attachments:[{filename:"Anong-Ulam-groceries.pdf",content:pdf(list)}]}),signal:AbortSignal.timeout(8500)});
      if(response.ok && (await response.json()).id)return respond(202,{accepted:true});
      return respond(502);
    } catch {return respond(502);}
  }
};
