"use strict";
const UlamDelivery = (() => {
  const subject = "Anong Ulam — Your grocery list";
  const api = "https://anong-ulam-mail.vlmilan24.workers.dev";
  const addressPattern = /^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
  async function share(text, button) {
    if (navigator.share) {
      try {
        await navigator.share({ title: subject, text });
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }
    showGroceryText(text);
  }
  function email(text) {
    const modal = document.createElement("dialog");
    modal.className = "ulam-mail";
    modal.setAttribute("aria-label","Email grocery list");
    modal.innerHTML = `
      <style>
        dialog.ulam-mail{width:min(460px,94vw);max-height:90dvh;overflow:auto;padding:24px;border:0;border-radius:22px;background:#fffaf2;color:#163e2a;box-sizing:border-box}
        .ulam-mail h2{font:700 27px/1.18 Georgia,serif;margin:6px 0 12px}
        .ulam-mail p,.ulam-mail summary,.ulam-mail label{font:500 14px/1.55 system-ui;color:#375544}
        .ulam-mail input,.ulam-mail textarea{display:block;box-sizing:border-box;min-width:0;width:100%;border:1px solid #b7cbbb;border-radius:10px;background:white;color:#152c21;padding:12px;font:16px/1.4 system-ui;margin:6px 0 12px}
        .ulam-mail summary{cursor:pointer;margin:10px 0}
        .ulam-mail button{border:0;border-radius:12px;font:600 14px system-ui;cursor:pointer;background:#e4eee4;color:#163e2a;min-height:44px;padding:10px}
        .ulam-mail button[type=submit],.ulam-mail .send{background:#205638;color:white;width:100%;margin:5px 0}
        .ulam-mail button:disabled{opacity:.55}
        .ulam-mail [hidden]{display:none!important}
        .ulam-mail .pair{display:flex;gap:8px;margin-top:8px}
        .ulam-mail .pair button{flex:1}
      </style>
      <form>
        <strong>ANONG ULAM</strong>
        <h2>Email grocery list</h2>
        <label>Recipient email<input type="email" maxlength="254" placeholder="name@example.com" required autocomplete="email"></label>
        <details><summary>Preview grocery list</summary><textarea aria-label="Grocery list preview" readonly rows="7"></textarea></details>
        <div class="check"></div>
        <p role="status" aria-live="polite"></p>
        <button type="submit" hidden>Send email</button>
        <button type="button" class="send">Open email app</button>
        <div class="pair"><button type="button" class="copy">Copy list</button><button type="button" class="done">Close</button></div>
      </form>`;
    const el = sel => modal.querySelector(sel);
    const input=el("input"), status=el('[role="status"]'), send=el('[type="submit"]');
    const draft=el(".send"), preview=el("textarea"), form=el("form");
    const encoded=encodeURIComponent(text.replace(/\r?\n/g,"\r\n"));
    const long=encoded.length>1600;
    const hint=long ? "This list is long. Copy it first, then paste it into the email draft and tap Send." :
      "Your email app will open a draft. Review it and tap Send. If it doesn’t open, copy the list.";
    preview.value=text;
    status.textContent=hint;
    draft.textContent=long?"Open blank email draft":"Open email app";
    let token="",pending=false,widget,completed=false;
    const id=crypto.randomUUID?.();
    const valid=()=>{
      input.setCustomValidity(addressPattern.test(input.value)?"":"Enter one valid email address.");
      return input.reportValidity();
    };
    input.oninput=()=>input.setCustomValidity("");
    draft.onclick=()=>{
      if(!valid())return;
      const address=encodeURIComponent(input.value).replace("%40","@");
      location.href="mailto:"+address+"?subject="+encodeURIComponent(subject)+(long?"":"&body="+encoded);
    };
    el(".copy").onclick=async()=>{
      try {
        await navigator.clipboard.writeText(text);
        status.textContent="List copied. Paste it into your message.";
      } catch {
        el("details").open=true;
        preview.focus();
        preview.select();
        status.textContent="Choose Copy on the selected text.";
      }
    };
    el(".done").onclick=()=>modal.close();
    modal.onclose=()=>{
      if(widget!==undefined)window.turnstile?.remove(widget);
      input.value="";modal.remove();
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      if(pending||completed||!valid())return;
      if(send.hidden){draft.click();return;}
      if(!token){status.textContent="Complete the verification first.";return;}
      pending=true;
      send.disabled=input.disabled=draft.disabled=true;
      status.textContent="Sending your list…";
      try {
        const response=await fetch(api+"/send",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({to:input.value,text,token,id}),signal:AbortSignal.timeout(15000),credentials:"omit",referrerPolicy:"no-referrer"});
        if(response.status!==202 || !(await response.json()).accepted)throw Error();
        completed=true;
        status.textContent="Email accepted for delivery. Check the inbox and spam folder.";
        send.hidden=draft.hidden=true;
      } catch {
        status.textContent="Delivery couldn’t be confirmed. Check your inbox before retrying. "+hint;
        input.disabled=draft.disabled=false;
        token="";
        if(widget!==undefined && modal.isConnected)window.turnstile.reset(widget);
      } finally { pending=false; }
    };
    document.body.append(modal);
    modal.showModal();
    if(!navigator.onLine || !id || !AbortSignal.timeout || text.length>30000)return;
    async function enable() {
      const r=await fetch(api+"/config",{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(4500)});
      if(!r.ok)return;
      const {sitekey}=await r.json();
      if(!sitekey||!modal.isConnected)return;
      if(!window.turnstile)await new Promise((resolve,reject)=>{
        const script=document.createElement("script");
        script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.onload=resolve;script.onerror=reject;document.head.append(script);
      });
      if(!modal.isConnected)return;
      widget=window.turnstile.render(el(".check"),{sitekey,action:"grocery",size:"flexible",
        callback:value=>{
          token=value;
          if(!pending && !completed){
            send.hidden=send.disabled=false;
            status.textContent="Send email delivers the list through Resend. Anong Ulam doesn’t save the recipient address.";
          }
        },
        "expired-callback":()=>{token="";send.disabled=true;},
        "error-callback":()=>{token="";send.hidden=true;status.textContent=hint;return true;}
      });
    }
    enable().catch(()=>{});
  }
  return {email,share};
})();
