/* Atualização automática 1.0.0 (28/12/2026) – todos os apps do login único pegam a versão nova sozinhos, sem fechar e abrir.
   Carregado pelo login-unico.js (vale também para app novo). O Banho tem a dele; robôs e agente impressor também.
   1) A cada 10 min, e ao voltar para o app, compara o que está publicado com o que está aberto. Mudou: recarrega quando a pessoa fica sem usar.
   2) Todo dia, no horário definido (padrão 04:00), recarrega mesmo sem versão nova. Celular bloqueado na hora: faz ao voltar.
   Não recarrega com texto digitado na tela (a não ser parado há mais de 4 horas), envio em andamento, câmera ou áudio ligado. O login continua.
   Liga/desliga, horário e minutos: Parciais › Ajustes › Recursos › Atualização dos apps. App pode segurar com window.APP_OCUPADO = () => true. */
(function () {
  if (window.PATU || !/^https?:$/.test(location.protocol)) return;
  const T0 = Date.now(), MIN = 60000, CH = 'pich_atu', CJ = 'atu_feito_' + location.pathname;
  const get = (g, k) => { try { return JSON.parse(g.getItem(k) || 'null'); } catch (e) { return null; } }, set = (g, k, v) => { try { g.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const cfg = () => { const c = get(localStorage, CH) || {}; return { on: c.on !== false, hora: /^\d\d$/.test(c.hora) ? +c.hora : 4, min: Math.max(1, Math.min(60, +c.min || 3)) }; };
  let uso = Date.now(), digitou = 0, base = '', nova = '', suspeita = '', conferido = 0, conferindo = false, enviando = 0, adiado = 0, barra = null;
  const tocados = new Set();
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => document.addEventListener(t, () => { uso = Date.now(); }, { capture: true, passive: true }));
  ['input', 'change'].forEach(t => document.addEventListener(t, e => { const x = e.target; if (!x || !x.matches || !x.matches('input,textarea,select,[contenteditable]')) return;
    if (x.type === 'search' || /busc|pesquis|filtr|procur/i.test((x.placeholder || '') + ' ' + (x.id || ''))) return; uso = digitou = Date.now(); tocados.add(x); }, true));
  // envios grandes em andamento (foto, XML, fechamento…); consultas pequenas não contam
  const grande = c => !!c && (typeof c === 'string' ? c.length > 20000 : typeof c === 'object');
  const f0 = window.fetch; if (f0) window.fetch = function (u, o) { const p = f0.apply(this, arguments); if (!o || !grande(o.body)) return p; enviando++; const fim = () => { enviando--; }; p.then(fim, fim); return p; };
  const x0 = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (c) { if (grande(c)) { enviando++; this.addEventListener('loadend', () => { enviando--; }, { once: true }); } return x0.apply(this, arguments); };
  const ve = x => x.isConnected && x.getClientRects().length > 0;
  function preenchido() { for (const x of tocados) { if (!x.isConnected) { tocados.delete(x); continue; } if (ve(x) && (x.type === 'file' ? x.files.length : x.type === 'checkbox' || x.type === 'radio' ? x.checked !== x.defaultChecked : x.tagName === 'SELECT' ? false : String(x.value === undefined ? x.textContent : x.value).trim())) return true; } return false; }
  const olha = c => { try { return !!(0, eval)(c); } catch (e) { return false; } };
  function ocupado(semTexto) {
    if (enviando > 0 || window.onbeforeunload || (!semTexto && preenchido())) return true;
    if (typeof window.APP_OCUPADO === 'function') { try { if (window.APP_OCUPADO()) return true; } catch (e) { } }
    if (olha('S.osSujo') || olha('adm&&admSujo') || olha('UP.ativo')) return true;   // O.S. sem salvar (Troca), painel sem salvar (Encerrante), XML subindo (Recolha)
    if ([...document.querySelectorAll('video,audio')].some(m => !m.paused && !m.ended && (m.srcObject || !m.muted))) return true;
    return [...document.querySelectorAll('iframe')].some(i => { try { return ve(i) && i.contentWindow.PATU && i.contentWindow.PATU.ocupado(semTexto); } catch (e) { return false; } });
  }
  function ultimoUso() { let u = uso; document.querySelectorAll('iframe').forEach(i => { try { if (i.contentWindow.PATU) u = Math.max(u, i.contentWindow.PATU.uso()); } catch (e) { } }); return u; }
  // retrato do que está publicado: a página e os arquivos .js e .css dela
  async function retrato() {
    const ler = async u => { const r = await f0.call(window, u, { cache: 'no-cache' }); if (!r.ok) throw new Error('http'); return r.text(); };
    const h = await ler(location.pathname), d = new DOMParser().parseFromString(h, 'text/html');
    const L = [...d.querySelectorAll('script[src],link[rel~="stylesheet"][href]')].map(x => new URL(x.getAttribute('src') || x.getAttribute('href'), location.href)).filter(u => u.origin === location.origin).map(u => u.href);
    const T = [h].concat(await Promise.all(L.map(ler))); let a = 5381, n = 0; for (const t of T) { n += t.length; for (let i = 0; i < t.length; i++) a = (a * 33 ^ t.charCodeAt(i)) >>> 0; }
    // arquivo com outra versão (?v=) já carregado nesta tela: a página aberta é a antiga
    const aqui = [...document.querySelectorAll('script[src]')].map(x => x.src), velho = L.some(u => { const p = u.split('?')[0]; return u !== p && aqui.some(z => z.split('?')[0] === p) && !aqui.includes(u); });
    return { s: a + '.' + n, velho };
  }
  async function conferir() {
    if (conferindo || !cfg().on || navigator.onLine === false) return; conferindo = true; conferido = Date.now();
    try { const r = await retrato();
      if (!base) { base = r.s; if (r.velho) suspeita = r.s + '!'; }
      if (r.s !== base || r.velho) { const k = r.s + (r.velho ? '!' : ''); if (suspeita === k) { const j = get(sessionStorage, CJ); if (!(j && j.s === r.s && Date.now() - j.em < 120 * MIN)) nova = r.s; } else { suspeita = k; setTimeout(conferir, 25000); } }   // só vale vendo duas vezes: evita pegar a publicação pela metade
      else suspeita = '';
    } catch (e) { } finally { conferindo = false; }
    decidir();
  }
  const horario = () => { const d = new Date(); d.setHours(cfg().hora, 0, 0, 0); if (d > new Date()) d.setDate(d.getDate() - 1); return d.getTime(); };
  function recarregar() { set(sessionStorage, CJ, { s: nova || base, em: Date.now() }); location.reload(); }
  function decidir() {
    const c = cfg(); if (!c.on) { if (barra) { barra.remove(); barra = null; } return; }
    const diario = T0 < horario(), parado = Date.now() - ultimoUso();
    if (!nova && !diario) return;
    const espera = digitou && Date.now() - digitou < 20 * MIN ? 20 : c.min;   // quem estava digitando ganha mais tempo
    if (navigator.onLine !== false && parado >= espera * MIN && !ocupado(parado > 240 * MIN)) { if (nova || window.self === window.top || parado > 15 * MIN) return recarregar(); }
    if (nova && !barra && window.self === window.top && !document.hidden && Date.now() > adiado && Date.now() - T0 > 5000) avisar();
  }
  function avisar() {
    barra = document.createElement('div'); barra.id = 'patu'; barra.setAttribute('role', 'status');
    barra.innerHTML = '<style>#patu{position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:2147481000;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 16px);background:#fff;color:#13294b;border:2px solid #E98300;border-radius:12px;box-shadow:0 4px 18px rgba(0,0,0,.3);padding:7px 8px 7px 12px;font:600 14px/1.25 system-ui,Arial,sans-serif}#patu button{font:700 14px system-ui,Arial,sans-serif;border:0;border-radius:8px;min-height:40px;padding:0 12px;cursor:pointer;background:#13509B;color:#fff}#patu button+button{background:#eef1f5;color:#13294b}@media print{#patu{display:none}}</style><span>Versão nova do app</span><button type="button">Atualizar</button><button type="button" aria-label="Depois">Depois</button>';
    const [a, b] = barra.querySelectorAll('button');
    let forca = 0; a.onclick = () => { const t = x => { if (barra) barra.querySelector('span').textContent = x; };
      if (Date.now() > forca && ocupado()) { t(ocupado(true) ? 'Termine de salvar ou enviar' : 'Tem texto digitado. Toque de novo para atualizar assim mesmo'); if (!ocupado(true)) forca = Date.now() + 8000; setTimeout(() => t('Versão nova do app'), 8000); return; } recarregar(); };
    b.onclick = () => { barra.remove(); barra = null; adiado = Date.now() + 30 * MIN; };
    (document.body || document.documentElement).appendChild(barra);
  }
  window.PATU = { ocupado, uso: () => uso, conferir, definir(c) { if (c && typeof c === 'object') set(localStorage, CH, { on: c.on !== false, hora: String(c.hora || '04'), min: +c.min || 3 }); }, estado: () => ({ base, nova, ocupado: ocupado(), cfg: cfg() }) };
  setTimeout(conferir, 8000);
  setInterval(() => { if (document.hidden && Date.now() - conferido < 30 * MIN) return decidir(); if (Date.now() - conferido > 10 * MIN) conferir(); else decidir(); }, 30000);
  // voltou para o app: se ficou parado, atualiza antes de começar a usar
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; decidir(); if (Date.now() - conferido > 5 * MIN) conferir(); });
})();
