/* Écran verrouillé : le programme est chiffré (AES-256, code dérivé par PBKDF2).
   Le code n'est demandé qu'une fois ; la clé reste ensuite sur ce téléphone. */
(() => {
  const KEY = "california2026.cle", app = document.getElementById("app"), un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), b64 = u => btoa(String.fromCharCode(...u));
  const fab = document.getElementById("fab"), nav = document.getElementById("nav");
  async function open(bits, d){
    const mk = await crypto.subtle.importKey("raw", bits.slice(32), {name:"HMAC", hash:"SHA-256"}, false, ["verify"]), iv = un(d.iv), ct = un(d.ct), all = new Uint8Array(iv.length + ct.length); all.set(iv); all.set(ct, iv.length);
    if(!await crypto.subtle.verify("HMAC", mk, un(d.mac), all)) return false;
    const k = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-CBC", false, ["decrypt"]);
    const js = new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-CBC", iv}, k, ct));
    fab.hidden = nav.hidden = false; app.innerHTML = ""; const s = document.createElement("script"); s.textContent = js; document.body.append(s); return true;
  }
  async function derive(code, d){
    const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(code.toLowerCase().replace(/[^a-z0-9]/g, "")), "PBKDF2", false, ["deriveBits"]);
    return new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2", hash:"SHA-256", salt:un(d.salt), iterations:d.iter}, raw, 512));
  }
  function ask(d){
    app.innerHTML = `<div class="lock"><form class="lockcard"><h1>California</h1><p>Entre ton code. Il ne sera demandé qu'une fois sur ce téléphone.</p><label class="f"><span>Code</span><input id="code" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" required></label><p class="warn" id="lockerr" role="alert" hidden></p><button class="btn main full">Ouvrir</button></form></div>`;
    const f = app.querySelector("form"), er = document.getElementById("lockerr"), bt = f.querySelector("button");
    f.addEventListener("submit", async e => { e.preventDefault(); er.hidden = true; bt.disabled = true; bt.textContent = "Ouverture…";
      try{ const bits = await derive(document.getElementById("code").value, d); if(await open(bits, d)){ localStorage.setItem(KEY, b64(bits)); return; } er.textContent = "Ce n'est pas le bon code. Vérifie chaque lettre."; }
      catch(x){ er.textContent = "Impossible d'ouvrir l'app. Recharge la page et réessaie."; }
      er.hidden = false; bt.disabled = false; bt.textContent = "Ouvrir"; });
  }
  (async () => {
    fab.hidden = nav.hidden = true;
    if("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js").then(r => r.update()).catch(() => {});
    let d; try{ const r = await fetch("app.enc"); if(!r.ok) throw 0; d = await r.json(); }catch(e){ app.innerHTML = `<div class="lock"><div class="lockcard"><h1>California</h1><p>Pas de connexion. Ouvre l'app une première fois avec du réseau.</p></div></div>`; return; }
    const saved = localStorage.getItem(KEY); try{ if(saved && await open(un(saved), d)) return; }catch(e){}
    ask(d);
  })();
})();
