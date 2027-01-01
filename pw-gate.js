/* v166: Klein blue background. v165: password screen. Client-side only: it keeps casual visitors out, it is not real security. */
(function(){
  var H='5313e5bf17148de844ff74be3663d47c6e361ca469b30a36337701233c89a15e', K='honiora-pw-2027', d=document.documentElement;
  try{ if(localStorage.getItem(K)===H) return; }catch(e){}
  d.classList.add('pw-lock');
  var css='html.pw-lock body>*:not(#pwGate){visibility:hidden!important}html.pw-lock,html.pw-lock body{overflow:hidden!important}'+
   '#pwGate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:#002FA7;font-family:Jost,Futura,"Century Gothic",Arial,sans-serif;color:#fff}'+
   '#pwGate form{display:flex;flex-direction:column;align-items:center;gap:18px;padding:24px;text-align:center}'+
   '#pwGate .pw-logo{font-size:clamp(34px,7vw,54px);letter-spacing:.02em;font-weight:400}#pwGate .pw-logo i{color:#E8C266}'+
   '#pwGate .pw-sub{font-size:13px;letter-spacing:.22em;text-transform:uppercase;color:rgba(255,255,255,.78)}'+
   '#pwGate input{width:220px;padding:12px 16px;font:400 18px/1 Jost,Arial,sans-serif;text-align:center;letter-spacing:.3em;border:1px solid rgba(255,255,255,.55);border-radius:999px;background:#fff;color:#1A1408;outline:none}'+
   '#pwGate input:focus{border-color:#E8C266;box-shadow:0 0 0 3px rgba(232,194,102,.35)}'+
   '#pwGate button{padding:11px 30px;font:600 13px/1 Jost,Arial,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#fff;background:#B0821F;border:0;border-radius:999px;cursor:pointer}'+
   '#pwGate button:hover{background:#C99A3A}#pwGate .pw-err{min-height:16px;font-size:13px;color:#FFD3C4}'+
   '#pwGate.shake form{animation:pwShake .35s}@keyframes pwShake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}';
  var st=document.createElement('style'); st.id='pwGateCss'; st.textContent=css; (document.head||d).appendChild(st);
  function hex(buf){return Array.prototype.map.call(new Uint8Array(buf),function(b){return('0'+b.toString(16)).slice(-2)}).join('')}
  function build(){
    var g=document.createElement('div'); g.id='pwGate'; g.setAttribute('role','dialog'); g.setAttribute('aria-modal','true'); g.setAttribute('aria-label','Password required');
    g.innerHTML='<form autocomplete="off"><div class="pw-logo">HONI<i>ORA</i></div><div class="pw-sub">Private preview</div>'+
      '<input type="password" inputmode="numeric" aria-label="Password" placeholder="Password" autofocus><button type="submit">Enter</button><div class="pw-err" aria-live="polite"></div></form>';
    document.body.appendChild(g);
    var f=g.querySelector('form'), inp=g.querySelector('input'), err=g.querySelector('.pw-err');
    inp.focus();
    f.addEventListener('submit',function(ev){ev.preventDefault();
      var v=inp.value.trim();
      var ok=function(h){ if(h===H){ try{localStorage.setItem(K,H);}catch(e){} location.reload(); } else { err.textContent='Incorrect password'; g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); inp.select(); } };
      if(window.crypto&&crypto.subtle&&window.TextEncoder){ crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)).then(function(b){ok(hex(b))}); }
      else ok(v==='2027'?H:'');
    });
  }
  if(document.body) build(); else document.addEventListener('DOMContentLoaded',build);
})();
