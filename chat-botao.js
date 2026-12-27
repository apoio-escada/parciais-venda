/* Botão do chat 1.0.0 (27/12/2026) – 💬 dentro de qualquer app: falar com todos do posto ou com uma pessoa, sem sair da tela.
   Carregado pelo login-unico.js (todos os apps, inclusive novos) e pelo Banho (só no painel do caixa).
   Usa o login já feito no app: não abre tela de login nem de abertura. Sem login, o botão não aparece.
   Liga/desliga: Parciais › Ajustes › Recursos › Chat (chatApps e chatAviso). A conversa é a mesma página chat.html, dentro de um quadro. */
(function () {
  if (window.self !== window.top || window.PCHAT) return;
  const BASE = location.origin + '/parciais-venda/', p = location.pathname;
  // Quem já tem chat não ganha botão (José, 27/12): Parciais, Recolha, Comanda e a própria página do chat. App novo com chat próprio: window.APP_TEM_CHAT = true
  if (window.APP_TEM_CHAT || /\/parciais-venda\/(recolha\/)?(index\.html|chat\.html)?$|\/comanda\//.test(p)) return;
  let quem = () => '', extra = '', q = null, f = null, atual = '', aberta = false, usoEm = 0, tAv = 0;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const css = `#pcb{position:fixed;z-index:2147482000;width:50px;height:50px;border-radius:50%;border:3px solid #fff;background:#13509B;color:#fff;font-size:23px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;cursor:grab;box-shadow:0 3px 12px rgba(0,0,0,.4);touch-action:none;-webkit-user-select:none;user-select:none}
#pcb b{position:absolute;top:-7px;right:-7px;min-width:21px;height:21px;border-radius:11px;background:#E53935;color:#fff;font:700 12px/21px system-ui,Arial,sans-serif;padding:0 5px;text-align:center}#pcb b:empty{display:none}
#pcj{position:fixed;z-index:2147482001;right:12px;bottom:12px;width:min(410px,calc(100vw - 24px));height:min(660px,calc(100dvh - 24px));background:#fff;border-radius:14px;box-shadow:0 12px 44px rgba(0,0,0,.42);display:flex;flex-direction:column;overflow:hidden;transition:opacity .16s,transform .16s,visibility 0s .16s;opacity:0;visibility:hidden;transform:translateY(24px);font-family:system-ui,Arial,sans-serif}
#pcj.on{opacity:1;visibility:visible;transform:none;transition:opacity .16s,transform .16s}
#pcj .t{display:flex;align-items:center;gap:8px;background:#13509B;color:#fff;padding:9px 10px 9px 14px;font-weight:700;font-size:16px}#pcj .t span{flex:1}#pcj .t button{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.5);border-radius:8px;padding:7px 12px;font:600 14px system-ui,Arial,sans-serif;cursor:pointer}
#pcj iframe{flex:1;border:0;width:100%;min-height:0}
#pca{position:fixed;z-index:2147482000;max-width:min(300px,76vw);background:#fff;color:#1F2328;border-left:5px solid #25D366;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.35);padding:9px 12px;font:14px/1.3 system-ui,Arial,sans-serif;cursor:pointer}
@media (max-width:640px){#pcj{inset:0;width:100%;height:100%;border-radius:0}}@media print{#pcb,#pcj,#pca{display:none!important}}`;
  const envia = m => { try { f.contentWindow.postMessage(Object.assign({ pich: 'chat' }, m), location.origin); } catch (e) { } };
  function lugar(b) { let l = null; try { l = JSON.parse(get('pcb_lugar') || 'null'); } catch (e) { }
    const W = document.documentElement.clientWidth, H = window.innerHeight, x = l ? l.x * W : W - 62, y = l ? l.y * H : H - 140;
    b.style.left = Math.max(4, Math.min(W - 54, x)) + 'px'; b.style.top = Math.max(4, Math.min(H - 54, y)) + 'px'; }
  function monta(cod) {
    atual = cod; if (!document.getElementById('pcb-css')) { const s = document.createElement('style'); s.id = 'pcb-css'; s.textContent = css; document.head.appendChild(s); }
    q = document.createElement('div'); q.id = 'pcj'; q.setAttribute('role', 'dialog'); q.setAttribute('aria-label', 'Chat');
    q.innerHTML = '<div class="t"><span>💬 Chat</span><button type="button">▁ Minimizar</button></div><iframe title="Chat"></iframe>';
    q.querySelector('button').onclick = () => fecha(); f = q.querySelector('iframe'); f.src = BASE + 'chat.html?embed=1&botao=1' + extra; document.body.appendChild(q);
  }
  function botao(n) {
    let b = document.getElementById('pcb');
    if (!b) { b = document.createElement('button'); b.id = 'pcb'; b.type = 'button'; b.title = 'Chat: falar com todos ou com uma pessoa (arraste para mudar de lugar)'; b.setAttribute('aria-label', 'Abrir o chat'); b.innerHTML = '💬<b></b>'; document.body.appendChild(b); lugar(b);
      let d = null; b.onpointerdown = e => { d = { x: e.clientX, y: e.clientY, l: b.offsetLeft, t: b.offsetTop, m: false }; b.setPointerCapture(e.pointerId); };
      b.onpointermove = e => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.m && Math.hypot(dx, dy) < 7) return; d.m = true; b.style.left = Math.max(4, Math.min(document.documentElement.clientWidth - 54, d.l + dx)) + 'px'; b.style.top = Math.max(4, Math.min(innerHeight - 54, d.t + dy)) + 'px'; };
      b.onpointerup = () => { const m = d && d.m; d = null; if (m) { set('pcb_lugar', JSON.stringify({ x: b.offsetLeft / document.documentElement.clientWidth, y: b.offsetTop / innerHeight })); b.dataset.m = '1'; setTimeout(() => delete b.dataset.m, 60); } };
      b.onpointercancel = () => { d = null; }; b.onclick = () => { if (!b.dataset.m) abre(); }; }
    b.querySelector('b').textContent = n > 99 ? '99+' : n > 0 ? n : ''; b.style.display = aberta ? 'none' : '';
  }
  function abre(c) { if (!q) return; aberta = true; q.classList.add('on'); some(); const b = document.getElementById('pcb'); if (b) b.style.display = 'none'; envia({ tipo: 'vista', aberta: true, c: c || '' }); setTimeout(() => { try { f.contentWindow.focus(); } catch (e) { } }, 180); }
  function fecha() { if (!q) return; aberta = false; q.classList.remove('on'); try { document.activeElement.blur(); } catch (e) { } const b = document.getElementById('pcb'); if (b) b.style.display = ''; envia({ tipo: 'vista', aberta: false }); }
  function some() { clearTimeout(tAv); const a = document.getElementById('pca'); if (a) a.remove(); }
  // aviso de mensagem nova: só o nome e a conversa (a tela do caixa fica à vista de outras pessoas)
  function avisa(d) { some(); const b = document.getElementById('pcb'); if (!b || aberta) return; const a = document.createElement('div'); a.id = 'pca'; const n = document.createElement('b'); n.textContent = '💬 ' + d.de; a.append(n, document.createElement('br'), d.grupo ? 'escreveu em ' + d.grupo : 'mandou mensagem para você'); document.body.appendChild(a);
    const r = b.getBoundingClientRect(), esq = r.left > innerWidth / 2; a.style.left = Math.max(6, esq ? r.left - a.offsetWidth - 8 : r.right + 8) + 'px'; a.style.top = Math.max(6, Math.min(innerHeight - a.offsetHeight - 6, r.top + 25 - a.offsetHeight / 2)) + 'px'; a.onclick = () => abre(d.c); tAv = setTimeout(some, 7000); }
  function tira() { some(); aberta = false; atual = ''; if (q) q.remove(); q = f = null; const b = document.getElementById('pcb'); if (b) b.remove(); }
  addEventListener('message', e => { const d = e.data || {}; if (e.origin !== location.origin || !f || e.source !== f.contentWindow || d.pich !== 'chat') return;
    if (d.tipo === 'estado') { if (d.on) botao(d.n); else { const b = document.getElementById('pcb'); if (b) b.remove(); some(); if (aberta) fecha(); } }
    if (d.tipo === 'nova') avisa(d); if (d.tipo === 'fechar') fecha(); });
  addEventListener('resize', () => { const b = document.getElementById('pcb'); if (b) lugar(b); });
  ['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, () => { if (f && Date.now() - usoEm > 20000) { usoEm = Date.now(); envia({ tipo: 'uso' }); } }, { passive: true, capture: true }));
  function confere() { let c = ''; try { c = quem() || ''; } catch (e) { } if (c !== atual) { if (atual) tira(); if (c && document.body && !document.getElementById('abertura')) monta(c); } }
  /** o = { quem: () => código de quem está no app ('' = sem login), extra: '&de=banho' } */
  window.PCHAT = { inicia(o) { quem = o.quem; extra = o.extra || ''; setTimeout(confere, 2500); setInterval(confere, 3000); }, abre, fecha };
})();
