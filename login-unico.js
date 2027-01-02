/* Login único 1.10.0 – Postos Pichilau (Parciais, Comanda, Troca de Óleo, Encerrante ARLA, Recolha NF-e, Relatórios Pró-Frotas, Fechamento de Caixa)
 * 1.10.0 (02/01/2027): botão Sair (desligar) no alto, à direita, em todos os apps; perfil administrador por pessoa; nome do desenvolvedor fora da tela.
 * 1.8.0 (01/01/2027): dentro do painel do Banho entra sozinho (banhoPonte do painel); na tela de login, digitar o código ou o nome e escolher na lista; anota a última vez que o aparelho foi usado (pich_uso).
 * 1.7.0 (29/12/2026): dentro do painel do Banho o app só entra com a pessoa do caixa que está no painel (LU.painel). Nunca usa o login guardado de outra pessoa.
 * 1.6.1 (28/12/2026): atualizar os dados da pessoa em outra aba ou no chat não recarrega mais o app.
 * 1.6.0 (28/12/2026): central de usuários (Parciais › Ajustes): o menu Apps segue o acesso de cada pessoa e se atualiza sem sair e entrar.
 * 1.5.0 (28/12/2026): atualização automática de todos os apps (atualiza.js): versão nova e horário fixo, com liga/desliga no Parciais.
 * 1.4.0 (27/12/2026): botão 💬 do chat dentro de todos os apps (chat-botao.js), com o login já feito; o chat não tem mais abertura.
 * 1.3.0 (27/12/2026): abertura dos apps (ícone e nome do app, Mais Pichilau e J.Magno) no fim deste arquivo; cópia em abertura.js para o Banho.
 * 1.2.2 (26/12/2026): senha provisória: fechar a página sem trocar não deixa mais entrar; pede a troca de novo.
 * 1.2.1 (26/12/2026): relogar (pede a senha de novo depois de um tempo sem uso), aviso de senha fácil e troca obrigatória.
 * 1.2.0 (26/12/2026): cada pessoa escolhe a cor do app (cores.js) e a linha "Desenvolvido por J.Magno · versão · atualização" abaixo do nome (no lugar do rodapé).
 * 1.1.2 (13/12/2026): rodapé "Desenvolvido por José Magno" no fim de todos os apps que usam este arquivo (some dentro de iframe).
 * 1.1.1 (12/12/2026): app Fechamento de Caixa no menu (admin, gerente e líderes).
 * 1.1.0 (11/12/2026): apps Recolha NF-e e Relatórios Pró-Frotas no menu; login do escritório pelo e-mail (auditoria, financeiro).
 * Uso: <script src="https://apoio-escada.github.io/parciais-venda/login-unico.js"></script>
 *   LU.config({ app:'comanda', nome:'Comanda', servidor:URL_DO_SERVIDOR_DO_APP });
 *   const s = LU.sessao() || await LU.entrar();   // s = { tok, pessoa }
 *   LU.sair(); LU.trocarSenha(); LU.menuApps();
 * A sessão fica no aparelho (localStorage 'pich_lu') e vale para todos os apps do site apoio-escada.github.io.
 * Só termina em "Sair" (vale para todos os apps deste aparelho), ao trocar a senha ou se o colaborador for desativado.
 */
(function () {
  const CHAVE = 'pich_lu', BASE = 'https://apoio-escada.github.io/';
  // Recolha NF-e e Relatórios Pró-Frotas: administrador, gerente, líder (pista ou caixa), triagem, auditoria e financeiro
  function podeRecolha(p) { return !!p && (p.admin || /^(gerente|lider|triagem|auditoria|financeiro)$/.test(String(p.papel || '')) || /gerente|l[ií]der|chefe|supervis|triagem|auditor|financ/i.test(String(p.funcao || ''))); }
  // 1.6.0: o que o gerente marcou na central vale antes da regra da função ('' = bloqueado)
  const daCentral = (p, k, padrao) => p && !p.admin && p.apps && typeof p.apps[k] === 'string' ? !!p.apps[k] : padrao, base = p => p.base || (p.perfis || {}).comanda || '';
  const APPS = [
    { id: 'parciais', nome: 'Parciais de Venda', ic: '📊', url: BASE + 'parciais-venda/', pode: p => true },
    { id: 'comanda', nome: 'Comanda', ic: '🧾', url: BASE + 'comanda/', pode: p => !!(p.perfis && p.perfis.comanda) },
    { id: 'troca', nome: 'Troca de Óleo', ic: '🛢️', url: BASE + 'troca-oleo/', pode: p => !!(p.perfis && p.perfis.troca) },
    { id: 'encerrante', nome: 'Encerrante ARLA', ic: '💧', url: BASE + 'encerrante-arla/', pode: p => !!(p.perfis && p.perfis.encerrante) },
    { id: 'recolha', nome: 'Recolha NF-e (portais)', ic: '📑', url: BASE + 'parciais-venda/recolha/', pode: p => daCentral(p, 'recolha', podeRecolha(p)) },
    { id: 'relatorios', nome: 'Relatórios Pró-Frotas', ic: '📈', url: BASE + 'parciais-venda/recolha/relatorios.html', pode: p => daCentral(p, 'relatorios', podeRecolha(p)) },
    { id: 'fechamento', nome: 'Conferência de Caixas', ic: '💰', url: BASE + 'fechamento-caixa/', pode: p => !!p && (p.admin || acessosFechamento().indexOf(String(p.codigo).toLowerCase()) >= 0) },
    { id: 'pdvfechamento', nome: 'PDV Fechamento (caixas)', ic: '🧮', url: BASE + 'fechamento-caixa/pdv/', pode: p => !!p && daCentral(p, 'pdv', p.admin || /GERENTE|LIDER|CAIXA/.test(base(p)) || acessosFechamento().indexOf(String(p.codigo).toLowerCase()) >= 0) },   // 1.1.3 (26/12/2026)
    { id: 'chat', nome: 'Chat (todos os apps)', ic: '💬', url: BASE + 'parciais-venda/chat.html', pode: p => true },
    { id: 'banho', nome: 'Resgate Banho (login próprio)', ic: '🚿', url: BASE + 'resgate-banho/', pode: p => p.admin || /GERENTE|LIDER|CAIXA/.test(base(p)) }
  ];
  let CFG = { app: '', nome: 'App', servidor: '' };
  // Fechamento de Caixa: só aparece para quem o gerente liberou no app (lista de códigos do servidor do Fechamento, guardada no aparelho)
  const FECHAMENTO_URL = 'https://script.google.com/macros/s/AKfycbwdRhDMK1BdhaPsrtic1cRYdW8ZOuyFq18cB3-pQAFkrci-4L1AW5RGISHKyWhFABSIuA/exec';
  function acessosFechamento() { try { return JSON.parse(localStorage.getItem('pich_fc_acessos') || '["3106"]'); } catch (e) { return ['3106']; } }
  function atualizarAcessosFechamento() {
    if (!/^https:/.test(FECHAMENTO_URL)) return;
    fetch(FECHAMENTO_URL + '?acao=acessos').then(r => r.json()).then(j => { if (j && j.ok && Array.isArray(j.codigos)) localStorage.setItem('pich_fc_acessos', JSON.stringify(j.codigos.map(c => String(c).toLowerCase()))); }).catch(() => { });
  }
  try { atualizarAcessosFechamento(); } catch (e) { }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* 1.7.0: painel do Banho. O painel guarda na aba (sessionStorage) quem está no caixa ('banho_id' = {u, nome, cod, admin}) e o login dessa pessoa ('banho_lu' = {u, tok, pessoa}).
     Cada aba do navegador tem o seu; o login comum do aparelho ('pich_lu') não é lido nem mexido aqui. */
  const PAINEL = /[?&]de=banho(&|$)/.test(location.search) || (() => { try { return window.parent !== window && /^\/resgate-banho\//.test(window.parent.location.pathname); } catch (e) { return false; } })();
  const ss = k => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }, quemPainel = () => { const i = ss('banho_id'); return i && i.u ? i : null; };
  const nomes = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z0-9]+/).filter(x => x.length > 2);
  /** O login é da pessoa do painel? Pelo código do funcionário; sem ele no cadastro do Banho, pelo nome. */
  function ehDoPainel(p, i) {
    if (!p || !i) return false; if (i.cod && String(p.codigo).toLowerCase() === String(i.cod).toLowerCase()) return true;
    const a = nomes(i.nome), b = nomes(p.nome); if (a.length && b.length && a[0] === b[0] && (a.length <= b.length ? a.every(x => b.includes(x)) : b.every(x => a.includes(x)))) return true;
    return !!i.admin && !i.cod;
  }
  const lerPainel = () => { const i = quemPainel(), l = ss('banho_lu'); return i && l && l.u === i.u && l.tok ? Object.assign({}, l, { pessoa: l.pessoa || { codigo: i.cod || '', nome: i.nome || '', perfis: {} } }) : null; };
  const ler = () => { if (PAINEL) return lerPainel(); try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; } };
  const gravar = v => { if (PAINEL) { try { const i = quemPainel(); if (v && i) sessionStorage.setItem('banho_lu', JSON.stringify(Object.assign({}, v, { u: i.u }))); else sessionStorage.removeItem('banho_lu'); } catch (e) { } return; } try { if (v) localStorage.setItem(CHAVE, JSON.stringify(v)); else localStorage.removeItem(CHAVE); } catch (e) { } };
  const aparelho = () => ((navigator.userAgent.match(/\(([^)]+)\)/) || [])[1] || '').slice(0, 100);

  async function chamar(acao, dados) {
    if (!CFG.servidor) throw new Error('Servidor não configurado.');
    let r;
    try { r = await fetch(CFG.servidor, { method: 'POST', body: JSON.stringify(Object.assign({ action: acao, acao: acao }, dados || {})) }); }
    catch (e) { throw new Error('Sem conexão. Confira a internet e tente de novo.'); }
    let j; try { j = await r.json(); } catch (e) { throw new Error('O servidor respondeu de um jeito inesperado. Tente de novo.'); }
    if (j && j.r && typeof j.r === 'object' && !('erro' in j)) j = j.r;   // formato do Parciais
    if (j && j.erro) { const e = new Error(j.msg || j.erro); e.codigo = j.erro; e.dados = j; throw e; }
    return j;
  }

  /* ---------- estilo e janela ---------- */
  function css() {
    if (document.getElementById('lu-css')) return;
    const s = document.createElement('style'); s.id = 'lu-css';
    s.textContent = `.lu-fundo{position:fixed;inset:0;background:rgba(20,20,30,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif}
.lu-caixa{background:#fff;color:#222;border-radius:14px;max-width:380px;width:100%;padding:22px 20px;box-shadow:0 10px 40px rgba(0,0,0,.3);max-height:92vh;overflow:auto}
.lu-caixa h2{margin:0 0 4px;font-size:20px}.lu-caixa .lu-sub{margin:0 0 14px;color:#666;font-size:13px}
.lu-caixa label{display:block;font-size:13px;color:#444;margin:10px 0 4px}.lu-caixa input{width:100%;box-sizing:border-box;font-size:18px;padding:11px 12px;border:1px solid #bbb;border-radius:9px}
.lu-caixa input:focus{outline:2px solid #e8590c;border-color:#e8590c}.lu-btn{display:block;width:100%;margin-top:14px;padding:12px;font-size:16px;font-weight:600;border:0;border-radius:9px;background:#e8590c;color:#fff;cursor:pointer}
.lu-btn[disabled]{opacity:.6}.lu-btn.lu-alt{background:#eee;color:#333;font-weight:500}.lu-link{background:none;border:0;color:#1c64c8;font-size:14px;margin-top:12px;cursor:pointer;padding:4px 0;text-decoration:underline}
.lu-erro{background:#fdecea;color:#a51d1d;border-radius:8px;padding:9px 11px;font-size:14px;margin:8px 0}.lu-ok{background:#e8f6ec;color:#1d6b35;border-radius:8px;padding:9px 11px;font-size:14px;margin:8px 0}
.lu-apps a{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid #e3e3e3;border-radius:10px;margin:8px 0;color:#222;text-decoration:none;font-size:16px}.lu-apps a.lu-atual{border-color:#e8590c;background:#fff4ec}.lu-apps .lu-ic{font-size:24px}
#luOff{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;min-height:0;min-width:0;margin:0 0 0 6px;padding:0;border:1px solid rgba(255,255,255,.55);border-radius:50%;background:#b3261e;color:#fff;cursor:pointer;order:99}#luOff:hover,#luOff:focus-visible{background:#8c1d17;outline:2px solid #fff}@media print{#luOff{display:none!important}}
.lu-peq{font-size:12px;color:#777;margin-top:12px}.lu-lst{display:flex;flex-direction:column;gap:4px;margin-top:4px}.lu-lst button{display:block;width:100%;text-align:left;padding:10px 12px;border:1px solid #ccd5e3;border-radius:8px;background:#f4f7fc;color:#14284f;font:inherit;font-size:15px;cursor:pointer;min-height:44px}.lu-lst button:focus,.lu-lst button:hover{background:#e3ecfa}`;
    document.head.appendChild(s);
  }
  function janela(html, fechavel) {
    css();
    const f = document.createElement('div'); f.className = 'lu-fundo';
    f.innerHTML = `<div class="lu-caixa" role="dialog">${html}</div>`;
    document.body.appendChild(f);
    if (fechavel) f.addEventListener('click', e => { if (e.target === f) f.remove(); });
    return { el: f, q: s => f.querySelector(s), fechar: () => f.remove() };
  }
  function ocupado(btn, f) { return async () => { if (btn.disabled) return; btn.disabled = true; const t = btn.textContent; btn.textContent = 'Aguarde…'; try { await f(); } finally { btn.disabled = false; btn.textContent = t; } }; }

  /* 1.2.1: senha fácil = sequência, repetida, nome da empresa ou o próprio código. Só a resposta sim/não fica na sessão; a senha não é guardada. */
  function fraca(codigo, senha) {
    const s = String(senha || '').toLowerCase().replace(/\s/g, ''), c = String(codigo || '').toLowerCase();
    if (!s) return false;
    if (/^(.)\1+$/.test(s) || '01234567890123456789'.indexOf(s) >= 0 || '98765432109876543210'.indexOf(s) >= 0) return true;
    if (c && (s === c || s === c + c || (s.length > 4 && s.replace(/\D/g, '') === c && s.length - c.length <= 2))) return true;
    return /^(senha|mudar|trocar|pichilau|escada|escadabr|posto|abc|abcdef|qwerty|teste|admin|brasil)[@#_.\-!]?\d{0,4}[@#!]?$/.test(s);
  }
  /* ---------- telas ---------- */
  /** 1.7.0: dentro do painel do Banho: espera o login que o painel está fazendo; se não vier, pede só o PIN ou a senha da pessoa do caixa. */
  async function telaPainel(msg) {
    const i = quemPainel();
    if (!i) return new Promise(() => { const w = janela('<h2>Atualize o painel</h2><p class="lu-sub">O painel do Banho está em uma versão antiga ou sem caixa logado.</p><button class="lu-btn" id="luOk">Atualizar o painel</button>'); w.q('#luOk').onclick = () => { try { window.top.location.reload(); } catch (e) { location.reload(); } }; });
    if (!msg) { const ate = Date.now() + 12000; let w = null; while (sessionStorage.getItem('banho_lu_indo') && Date.now() < ate && !ler()) { if (!w) w = janela(`<h2>Entrando…</h2><p class="lu-sub" style="margin:0">Caixa: ${esc(i.nome || i.u)}</p>`); await new Promise(r => setTimeout(r, 250)); } if (w) w.fechar(); if (ler()) return ler(); }
    /* 1.8.0: pede ao painel para abrir a sessão pela sessão do Banho (sem PIN); no máximo uma vez por minuto */
    try { const pai = [window.parent !== window ? window.parent : null, window.opener].find(w => { try { return w && typeof w.banhoPonte === 'function'; } catch (e) { return false; } }), ult = +sessionStorage.getItem('banho_ponte_em') || 0;
      if (pai && Date.now() - ult > 60000) { sessionStorage.setItem('banho_ponte_em', Date.now()); const w = janela(`<h2>Entrando…</h2><p class="lu-sub" style="margin:0">Caixa: ${esc(i.nome || i.u)}</p>`); let l = null; try { l = await Promise.race([pai.banhoPonte(), new Promise(r => setTimeout(() => r(null), 20000))]); } finally { w.fechar(); } if (l && l.tok && l.u === i.u) { if (!ler() || ler().tok !== l.tok) sessionStorage.setItem('banho_lu', JSON.stringify(l)); return ler(); } } } catch (e) { }
    return new Promise(resolver => {
      const w = janela(`<h2>Confirme que é você</h2><p class="lu-sub">Este painel está com o caixa de <b>${esc(i.nome || i.u)}</b>. O ${esc(CFG.nome)} só abre com o login dessa pessoa.</p><div id="luMsg">${msg ? `<div class="lu-erro">${esc(msg)}</div>` : ''}</div>
        <label for="luC">Código de colaborador</label><input id="luC" inputmode="numeric" autocomplete="off" value="${esc(i.cod || '')}" ${i.cod ? 'readonly style="background:#eee"' : ''}>
        <label for="luS">PIN ou senha dos apps</label><input id="luS" type="password" autocomplete="off"><button class="lu-btn" id="luOk">Entrar</button>
        <p class="lu-peq">É o mesmo PIN do Parciais e da Comanda. Não é ${esc(i.nome || i.u)}? Saia do painel do Banho e entre com o seu usuário.</p>`);
      const erro = m => { w.q('#luMsg').innerHTML = `<div class="lu-erro">${esc(m)}</div>`; }, ok = w.q('#luOk'); let fim = false; const pronto = () => { if (fim) return; fim = true; clearInterval(t); w.fechar(); resolver(ler()); };
      const t = setInterval(() => { if (ler()) pronto(); }, 800);   // confirmou em outro app do painel: vale para todos
      const vai = ocupado(ok, async () => {
        const codigo = w.q('#luC').value.trim(), senha = w.q('#luS').value; if (!codigo || !senha) return erro('Digite o código e o PIN ou a senha.');
        try {
          const j = await chamar('luLogin', { codigo, senha, aparelho: aparelho() });
          if (!ehDoPainel(j.pessoa, i)) { chamar('luSair', { tok: j.tok }).catch(() => { }); w.q('#luS').value = ''; return erro(`Este código não é de ${i.nome || i.u}. Aqui só entra a pessoa do caixa aberto no painel.`); }
          gravar({ tok: j.tok, pessoa: j.pessoa, em: Date.now(), fraca: fraca(j.pessoa.codigo, senha), trocar: !!j.trocar }); if (j.trocar) { fim = true; clearInterval(t); w.fechar(); await telaTrocar(true); return resolver(ler()); } pronto();
        } catch (e) { erro(e.codigo === 'PRIMEIRO_ACESSO' ? 'Você ainda não criou o seu PIN. Entre uma vez pelo celular, em qualquer app do posto, e crie.' : e.message); }
      });
      ok.onclick = vai; w.q('#luS').onkeydown = e => { if (e.key === 'Enter') vai(); };
    });
  }
  /* 1.8.0: lista de código e nome na tela de login. Mostra quem já entrou neste aparelho e busca no cadastro do Parciais */
  const soCodigo = v => { v = String(v || '').trim(); const m = /^(\d{2,6})\s*[·–-]/.exec(v); return m ? m[1] : v; };
  const recentes = () => { try { return JSON.parse(localStorage.getItem('pich_rec') || '[]'); } catch (e) { return []; } };
  function recente(p) { try { if (!p || p.admin || /@/.test(p.codigo)) return; const n = String(p.nome || '').split(/\s+/).filter(x => x.length > 2).slice(0, 2).join(' '); localStorage.setItem('pich_rec', JSON.stringify([{ c: String(p.codigo), n }, ...recentes().filter(x => x.c !== String(p.codigo))].slice(0, 8))); } catch (e) { } }
  let urlParc = '';
  async function buscaNomes(q) { if (!urlParc) { const t = await (await fetch(BASE + 'parciais-venda/config.js', { cache: 'no-store' })).text(); urlParc = (t.match(/https:\/\/script\.google\.com\/macros\/s\/[^'"\s]+/) || [])[0] || ''; } const j = await (await fetch(urlParc, { method: 'POST', body: JSON.stringify({ action: 'luNomes', q }) })).json(); return (j && j.lista) || []; }
  function listaNomes(inp, box, depois) {
    const SA = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); let t = 0, n = 0;
    const pinta = L => { box.innerHTML = L.slice(0, 6).map(x => `<button type="button" data-c="${esc(x.c)}"><b>${esc(x.c)}</b> ${esc(x.n)}</button>`).join(''); box.querySelectorAll('button').forEach((b, i) => b.onclick = () => { inp.value = L[i].c + ' · ' + L[i].n; box.innerHTML = ''; depois(); }); };
    const vai = () => { const q = SA(inp.value).trim(), eu = ++n; clearTimeout(t); if (/[·@]/.test(inp.value)) return pinta([]); const loc = recentes().filter(x => !q || x.c.startsWith(q) || SA(x.n).split(' ').some(y => y.startsWith(q))); pinta(loc); if (q.length < (/^\d+$/.test(q) ? 2 : 3)) return;
      t = setTimeout(async () => { try { const L = await buscaNomes(q); if (eu !== n || !inp.isConnected) return; pinta([...loc, ...L.filter(x => !loc.some(y => y.c === x.c))]); } catch (e) { } }, 300); };
    inp.addEventListener('input', vai); inp.addEventListener('focus', () => { if (!inp.value) vai(); }); const r = recentes().find(x => x.c === inp.value.trim()); if (r) inp.value = r.c + ' · ' + r.n;
  }
  function telaEntrar(msg) {
    if (PAINEL) return telaPainel(msg);
    return new Promise(resolver => {
      const ult = localStorage.getItem('pich_lu_ultimo') || '';
      const w = janela(`<h2>Entrar</h2><p class="lu-sub">${esc(CFG.nome)} · um login para todos os apps do posto</p>
        <div id="luMsg">${msg ? `<div class="lu-erro">${esc(msg)}</div>` : ''}</div>
        <label for="luC">Seu código de colaborador <button type="button" class="lu-link" id="luMail" style="margin:0 0 0 6px;font-size:12px">✉️ entrar com e-mail do escritório</button></label><input id="luC" inputmode="${/@/.test(ult) ? 'email' : 'text'}" placeholder="Digite o código ou o nome" autocomplete="off" autocapitalize="off" value="${esc(ult)}"><div id="luLst" class="lu-lst"></div>
        <label for="luS">PIN ou senha</label><input id="luS" type="password" autocomplete="current-password">
        <button class="lu-btn" id="luOk">Entrar</button>
        <button class="lu-link" id="luEsq">Primeiro acesso / esqueci o PIN ou a senha</button>
        <p class="lu-peq">Frentista, caixa e trocador: PIN de 4 números. Líder, gerente e escritório (e-mail): senha de 6 ou mais. Administrador: código <b>admin</b>.</p>`);
      const erro = m => { w.q('#luMsg').innerHTML = `<div class="lu-erro">${esc(m)}</div>`; };
      w.q('#luMail').onclick = () => { const c = w.q('#luC'); c.inputMode = 'email'; c.type = 'email'; c.placeholder = 'nome@pichilau.com.br'; w.q('label[for=luC]').firstChild.textContent = 'E-mail do escritório '; w.q('#luMail').style.display = 'none'; c.focus(); };
      const ok = w.q('#luOk'); listaNomes(w.q('#luC'), w.q('#luLst'), () => w.q('#luS').focus());
      const entrar = ocupado(ok, async () => {
        const codigo = soCodigo(w.q('#luC').value), senha = w.q('#luS').value;
        if (!codigo || !senha) return erro('Digite o código e o PIN/senha.');
        try {
          const j = await chamar('luLogin', { codigo, senha, aparelho: aparelho() });
          localStorage.setItem('pich_lu_ultimo', j.pessoa.codigo); recente(j.pessoa);
          const s = { tok: j.tok, pessoa: j.pessoa, em: Date.now(), fraca: fraca(j.pessoa.codigo, senha), trocar: !!j.trocar }; gravar(s);
          w.fechar();
          if (j.apelido) await aviso(`A partir de agora entre com o seu código <b>${esc(j.apelido)}</b>. O login antigo vai parar de funcionar.`);
          if (j.trocar) await telaTrocar(true);
          resolver(ler());
        } catch (e) {
          if (e.codigo === 'PRIMEIRO_ACESSO') { w.fechar(); resolver(await telaCodigo(codigo, e.message)); }
          else erro(e.message);
        }
      });
      ok.onclick = entrar;
      w.q('#luS').onkeydown = e => { if (e.key === 'Enter') entrar(); };
      w.q('#luEsq').onclick = async () => { const c = soCodigo(w.q('#luC').value); w.fechar(); resolver(await telaCodigo(c, '')); };
      setTimeout(() => (ult ? w.q('#luS') : w.q('#luC')).focus(), 60);
    });
  }
  /** Primeiro acesso / esqueci: código de 6 números por e-mail → novo PIN/senha → já entra. */
  function telaCodigo(codigo0, msg) {
    return new Promise(resolver => {
      const w = janela(`<h2>Primeiro acesso / esqueci</h2>${msg ? `<div class="lu-ok">${esc(msg)}</div>` : ''}<div id="luMsg"></div>
        <div id="lu1"><label for="luC">Seu código de colaborador (ou e-mail do escritório)</label><input id="luC" inputmode="${/@/.test(codigo0 || '') ? 'email' : 'text'}" autocapitalize="off" value="${esc(codigo0 || '')}">
        <button class="lu-btn" id="luPed">Enviar código por e-mail</button></div>
        <div id="lu2" style="display:none"><p id="luInfo" class="lu-sub"></p>
        <label for="luK">Código recebido (6 números)</label><input id="luK" inputmode="numeric" maxlength="6" autocomplete="one-time-code">
        <label for="luN" id="luNl">Novo PIN ou senha</label><input id="luN" type="password" autocomplete="new-password">
        <label for="luN2">Repita</label><input id="luN2" type="password" autocomplete="new-password">
        <button class="lu-btn" id="luSalvar">Salvar e entrar</button></div>
        <button class="lu-btn lu-alt" id="luVoltar">Voltar</button>`);
      const erro = m => { w.q('#luMsg').innerHTML = `<div class="lu-erro">${esc(m)}</div>`; };
      let cod = '';
      w.q('#luPed').onclick = ocupado(w.q('#luPed'), async () => {
        cod = w.q('#luC').value.trim(); if (!cod) return erro('Digite o seu código.');
        try {
          const j = await chamar('luPedirCodigo', { codigo: cod }); cod = j.codigo || cod;
          w.q('#luMsg').innerHTML = ''; w.q('#luInfo').textContent = j.msg; w.q('#lu1').style.display = 'none'; w.q('#lu2').style.display = '';
          const pin = j.tipo === 'pin'; w.q('#luNl').textContent = pin ? 'Novo PIN (4 números)' : 'Nova senha (6 ou mais)';
          ['#luN', '#luN2'].forEach(s => { const x = w.q(s); if (pin) { x.inputMode = 'numeric'; x.maxLength = 4; } });
          w.q('#luK').focus();
        } catch (e) { erro(e.message); }
      });
      w.q('#luSalvar').onclick = ocupado(w.q('#luSalvar'), async () => {
        const a = w.q('#luN').value, b = w.q('#luN2').value;
        if (a !== b) return erro('Os dois campos não são iguais.');
        if (fraca(cod, a)) return erro('Fácil demais de adivinhar. Escolha outra combinação.');
        try {
          const j = await chamar('luRedefinir', { codigo: cod, cod: w.q('#luK').value.trim(), nova: a, aparelho: aparelho() });
          localStorage.setItem('pich_lu_ultimo', j.pessoa.codigo); gravar({ tok: j.tok, pessoa: j.pessoa, em: Date.now() });
          w.fechar(); resolver(ler());
        } catch (e) { erro(e.message); }
      });
      w.q('#luVoltar').onclick = async () => { w.fechar(); resolver(await telaEntrar('')); };
      setTimeout(() => w.q('#luC').focus(), 60);
    });
  }
  function telaTrocar(obrig, facil) {   // facil: '' | 'sim' (não fecha) | 'depois' (pode deixar para depois)
    const s = ler(); if (!s) return Promise.resolve(false);
    const pin = s.pessoa.tipo === 'pin';
    return new Promise(resolver => {
      const w = janela(`<h2>${pin ? 'Trocar o PIN' : 'Trocar a senha'}</h2>${obrig ? `<p class="lu-sub">Senha provisória: defina ${pin ? 'o seu PIN' : 'a sua senha'} para continuar.</p>` : facil ? `<p class="lu-sub">${pin ? 'O seu PIN' : 'A sua senha'} é fácil de adivinhar. Crie ${pin ? 'outro' : 'outra'} para proteger o seu login.</p>` : ''}<div id="luMsg"></div>
        ${obrig ? '' : `<label for="luA">${pin ? 'PIN atual' : 'Senha atual'}</label><input id="luA" type="password" ${pin ? 'inputmode="numeric" maxlength="4"' : ''}>`}
        <label for="luN">${pin ? 'Novo PIN (4 números)' : 'Nova senha (6 ou mais)'}</label><input id="luN" type="password" ${pin ? 'inputmode="numeric" maxlength="4"' : ''}>
        <label for="luN2">Repita</label><input id="luN2" type="password" ${pin ? 'inputmode="numeric" maxlength="4"' : ''}>
        <button class="lu-btn" id="luOk">Salvar</button>${obrig || facil === 'sim' ? '' : `<button class="lu-btn lu-alt" id="luX">${facil ? 'Deixar para depois' : 'Cancelar'}</button>`}`);
      const erro = m => { w.q('#luMsg').innerHTML = `<div class="lu-erro">${esc(m)}</div>`; };
      w.q('#luOk').onclick = ocupado(w.q('#luOk'), async () => {
        const a = w.q('#luN').value; if (a !== w.q('#luN2').value) return erro('Os dois campos não são iguais.');
        if (fraca(s.pessoa.codigo, a)) return erro('Fácil demais de adivinhar. Escolha outra combinação.');
        try { await chamar('luTrocar', { tok: s.tok, atual: obrig ? '' : w.q('#luA').value, nova: a }); const n = ler(); if (n) { n.fraca = false; n.trocar = false; gravar(n); } w.fechar(); resolver(true); }
        catch (e) { if (e.codigo === 'SESSAO') { gravar(null); w.fechar(); resolver(false); location.reload(); } else erro(e.message); }
      });
      if (w.q('#luX')) w.q('#luX').onclick = () => { w.fechar(); resolver(false); };
      setTimeout(() => w.q(obrig ? '#luN' : '#luA').focus(), 60);
    });
  }
  function aviso(html) { return new Promise(r => { const w = janela(`<p style="font-size:15px">${html}</p><button class="lu-btn" id="luOk">Entendi</button>`); w.q('#luOk').onclick = () => { w.fechar(); r(); }; }); }

  function appsOcultos(s) { try { const c = JSON.parse(sessionStorage.getItem('lu_appsOc') || 'null'); if (c && c.tok === s.tok) return c.l || []; } catch (e) {} return []; }
  async function carregarAppsOcultos() { const s = ler(); if (!s) return; try { if (appsOcultos(s).length || sessionStorage.getItem('lu_appsOcT') === s.tok) return;
      const t = await (await fetch(BASE + 'parciais-venda/config.js', { cache: 'no-store' })).text(); const u = (t.match(/https:\/\/script\.google\.com\/macros\/s\/[^'"\s]+/) || [])[0]; if (!u) return;
      const j = await (await fetch(u, { method: 'POST', body: JSON.stringify({ action: 'appsVis', tok: s.tok }) })).json();
      if (j.ok) { sessionStorage.setItem('lu_appsOc', JSON.stringify({ tok: s.tok, l: j.r || [] })); sessionStorage.setItem('lu_appsOcT', s.tok); } } catch (e) {} }
  setTimeout(carregarAppsOcultos, 1500);
  function menuApps() {
    if (PAINEL) return aviso('Aqui dentro do painel do Banho, use os botões e as abas do próprio painel. Para trocar de pessoa, saia do painel.');
    const s = ler();
    if (!s) {   // 1.0.1: sem login também abre (antes não fazia nada)
      const w = janela(`<h2>Apps</h2><p class="lu-sub">Você ainda não entrou. Entre com o seu código para usar todos os apps sem novo login.</p><div class="lu-apps">
        ${APPS.map(a => `<a href="${a.url}" class="${a.id === CFG.app ? 'lu-atual' : ''}"><span class="lu-ic">${a.ic}</span><span>${esc(a.nome)}${a.id === CFG.app ? ' <small>(aberto)</small>' : ''}</span></a>`).join('')}</div>
        <button class="lu-btn" id="luEntrar">Entrar com meu código</button><button class="lu-btn lu-alt" id="luX">Fechar</button>`, true);
      w.q('#luX').onclick = w.fechar;
      w.q('#luEntrar').onclick = async () => { w.fechar(); await LU.entrar(); location.reload(); };
      return;
    }
    const oc = appsOcultos(s);   // 1.0.3: o gerente escolhe os apps de cada perfil (Parciais › Ajustes)
    const l = APPS.filter(a => a.pode(s.pessoa) && (a.id === CFG.app || oc.indexOf(a.id) < 0));
    const w = janela(`<h2>Apps</h2><p class="lu-sub">${esc(s.pessoa.nome)} · código ${esc(s.pessoa.codigo)}</p><div class="lu-apps">
      ${l.map(a => `<a href="${a.url}" class="${a.id === CFG.app ? 'lu-atual' : ''}"><span class="lu-ic">${a.ic}</span><span>${esc(a.nome)}${a.id === CFG.app ? ' <small>(aberto)</small>' : ''}</span></a>`).join('')}</div>
      <button class="lu-btn lu-alt" id="luSenha">${s.pessoa.tipo === 'pin' ? 'Trocar meu PIN' : 'Trocar minha senha'}</button>
      ${window.PCORES && PCORES.pode && PCORES.pode() ? '<button class="lu-btn lu-alt" id="luCor">🎨 Minha cor</button>' : ''}
      ${s.pessoa.admin || s.pessoa.papel === 'gerente' ? '<button class="lu-btn lu-alt" id="luCores" disabled>Cores por pessoa…</button>' : ''}
      <button class="lu-btn lu-alt" id="luSair">Sair (de todos os apps neste aparelho)</button><button class="lu-btn lu-alt" id="luX">Fechar</button>`, true);
    w.q('#luX').onclick = w.fechar; if (w.q('#luCor')) w.q('#luCor').onclick = () => { w.fechar(); PCORES.abre(); };
    w.q('#luSenha').onclick = async () => { w.fechar(); if (await telaTrocar(false)) aviso('Pronto, trocado.'); };
    const bc = w.q('#luCores'); if (bc) { let on = null; const tx = () => { bc.textContent = 'Cores por pessoa (posto): ' + (on ? 'ligadas (toque para desligar)' : 'desligadas (toque para ligar)'); bc.disabled = false; }; tema().then(r => { on = r.on; tx(); }).catch(() => { bc.textContent = 'Cores por pessoa: sem resposta agora'; });
      bc.onclick = async () => { bc.disabled = true; try { on = (await tema({ on: !on })).on; if (window.PCORES) PCORES.recarrega(); } catch (e) { bc.textContent = e.message; return; } tx(); }; }
    w.q('#luSair').onclick = () => { w.fechar(); LU.sair(); };
  }

  /* 1.8.0: última vez que alguém mexeu em qualquer app deste aparelho (o PDV usa para sair sozinho) */
  if (!PAINEL) { let u = 0; const usa = () => { const n = Date.now(); if (n - u < 15000) return; u = n; try { localStorage.setItem('pich_uso', String(n)); } catch (e) { } }; ['pointerdown', 'keydown', 'scroll'].forEach(k => window.addEventListener(k, usa, { passive: true, capture: true })); }
  window.LU = {
    listaNomes, soCodigo, recente,
    versao: '1.10.0', painel: !!PAINEL, fechamento: FECHAMENTO_URL,
    config(c) { CFG = Object.assign(CFG, c || {}); return LU; },
    sessao() { const s = ler(); return s && s.tok ? s : null; },
    token() { const s = ler(); return s ? s.tok : ''; },
    pessoa() { const s = ler(); return s ? s.pessoa : null; },
    /** Mostra a tela de login (se não houver sessão) e devolve a sessão. */
    async entrar(msg) { const s = ler(); if (s && s.tok && !msg) { if (s.trocar) { await telaTrocar(true); return ler() || telaEntrar(''); } return s; } return telaEntrar(msg || ''); },
    /** A sessão foi recusada pelo servidor (desativado, senha trocada em outro aparelho): limpa e pede login. */
    async expirou(msg) { gravar(null); return telaEntrar(msg || 'Sua sessão terminou. Entre de novo.'); },
    async sair(semRecarregar) {
      if (PAINEL) { await aviso('Para sair, use o botão de sair do painel do Banho. Ele encerra todos os apps juntos.'); if (!semRecarregar) location.reload(); return; }
      const s = ler(); gravar(null);
      if (s && s.tok) { try { await chamar('luSair', { tok: s.tok }); } catch (e) { } }
      if (typeof CFG.aoSair === 'function') { try { CFG.aoSair(); } catch (e) { } }
      if (!semRecarregar) location.reload();
    },
    trocarSenha: () => telaTrocar(false),
    trocarObrigatorio: () => telaTrocar(true),
    /** 1.2.1: senha fácil: pede uma nova (obriga = não dá para fechar). */
    trocarFraca: obriga => telaTrocar(false, obriga ? 'sim' : 'depois'),
    /** 1.2.1: confere a senha da mesma pessoa e troca a sessão do aparelho (tela parada muito tempo). */
    async relogar(senha) {
      const s = ler(); if (!s) throw new Error('Sua sessão terminou. Entre de novo.');
      const j = await chamar('luLogin', { codigo: s.pessoa.codigo, senha: senha, aparelho: aparelho() });
      gravar({ tok: j.tok, pessoa: j.pessoa, em: Date.now(), fraca: fraca(j.pessoa.codigo, senha) });
      setTimeout(() => { chamar('luSair', { tok: s.tok }).catch(() => { }); }, 4000);
      return j;
    },
    menuApps,
    /** Atualiza os dados da pessoa (função, perfil) sem pedir login de novo. */
    async atualizar() { const s = ler(); if (!s) return null; try { const j = await chamar('luSessao', { tok: s.tok }); s.pessoa = j.pessoa; gravar(s); return s; } catch (e) { if (e.codigo === 'SESSAO') gravar(null); return null; } },
    chamar
  };
  /* 1.10.0: botão Sair no alto, à direita. Some dentro do painel do Banho, em janelas e sem login. Liga/desliga: Parciais › Ajustes › Recursos › sairTopo (chega por pich_atu).
     App com saída própria (guardar rascunho, avisar da fila): window.APP_SAIR = async () => {...} e window.APP_SAIR_AVISO = () => 'texto' */
  const LIGA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3v9"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/></svg>';
  function perguntaSair() {
    const s = ler(); if (!s) return; let av = ''; try { av = typeof window.APP_SAIR_AVISO === 'function' ? window.APP_SAIR_AVISO() || '' : ''; } catch (e) { }
    const w = janela(`<h2>Sair?</h2><p class="lu-sub" style="font-size:15px">${esc(s.pessoa.nome)}, você vai sair de todos os apps deste aparelho.</p>${av ? `<div class="lu-erro">${esc(av)}</div>` : ''}<button class="lu-btn" id="luOk">Sair</button><button class="lu-btn lu-alt" id="luX">Continuar no app</button>`, true);
    w.q('#luX').onclick = w.fechar; w.q('#luOk').onclick = ocupado(w.q('#luOk'), async () => { if (typeof window.APP_SAIR === 'function') await window.APP_SAIR(); else await LU.sair(); }); w.q('#luOk').focus();
  }
  function botaoSair() {
    const s = ler(); let on = true; try { on = (JSON.parse(localStorage.getItem('pich_atu') || '{}')).sair !== false; } catch (e) { }
    const b = document.getElementById('luOff'), h = on && s && s.tok && !s.trocar && ['header.top .dnav', 'header.top .l1', 'header.top', '#topo .topnav', 'header.topo', 'header'].reduce((a, q) => a || [...document.querySelectorAll(q)].find(x => x.offsetParent !== null && !x.closest('dialog,.lu-fundo')), null);
    if (!h) { if (b) b.remove(); return; } if (b && b.parentElement === h && !b.nextElementSibling) return;
    css(); const n = b || document.createElement('button'); n.id = 'luOff'; n.type = 'button'; n.title = 'Sair'; n.setAttribute('aria-label', 'Sair de todos os apps'); n.innerHTML = LIGA; n.onclick = e => { e.stopPropagation(); perguntaSair(); }; h.appendChild(n);
  }
  if (!PAINEL && window.self === window.top) { const vai = () => { botaoSair(); setInterval(botaoSair, 1200); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vai); else vai(); }
  // 1.2.0: cores e crédito. A escolha fica no servidor do Parciais, por código: vale em qualquer aparelho e app do login único
  let urlTema = '';
  async function tema(dados) {
    const s = ler(); if (!s) throw new Error('Sem login.');
    if (!urlTema) { const t = await (await fetch(BASE + 'parciais-venda/config.js', { cache: 'no-store' })).text(); urlTema = (t.match(/https:\/\/script\.google\.com\/macros\/s\/[^'"\s]+/) || [])[0] || ''; }
    const j = await (await fetch(urlTema, { method: 'POST', body: JSON.stringify(Object.assign({ action: 'tema', tok: s.tok }, dados || {})) })).json();
    if (!j.ok || !j.r) throw new Error(j.msg || j.erro || 'Não consegui agora.'); if (j.r.atu) { try { localStorage.setItem('pich_atu', JSON.stringify(j.r.atu)); } catch (e) { } } return j.r;
  }
  (function () { const c = document.createElement('script'); c.src = BASE + 'parciais-venda/cores.js?d=' + new Date().toISOString().slice(0, 10); c.onload = () => { if (window.PCORES) PCORES.inicia({ quem: () => { const s = ler(); return s && s.tok && !document.querySelector('.lu-fundo') ? s.pessoa.codigo : s && s.tok ? (PCORES.estado() ? s.pessoa.codigo : '') : ''; }, carrega: () => tema(), grava: d => tema(d) }); }; document.head.appendChild(c); })();
  // 1.5.0: o app se atualiza sozinho (inclusive dentro das janelas do Banho)
  (function () { const c = document.createElement('script'); c.src = BASE + 'parciais-venda/atualiza.js?d=' + new Date().toISOString().slice(0, 10); document.head.appendChild(c); })();
  // 1.4.0: chat dentro de qualquer app (some para os perfis em que o gerente escondeu o Chat)
  if (window.self === window.top) (function () { const c = document.createElement('script'); c.src = BASE + 'parciais-venda/chat-botao.js?d=' + new Date().toISOString().slice(0, 10); c.onload = () => { if (window.PCHAT) PCHAT.inicia({ quem: () => { const s = ler(); return s && s.tok && !s.trocar && !document.querySelector('.lu-fundo') && appsOcultos(s).indexOf('chat') < 0 ? s.pessoa.codigo + '|' + s.tok : document.querySelector('.lu-fundo') && s && s.tok && document.getElementById('pcj') ? s.pessoa.codigo + '|' + s.tok : ''; } }); }; document.head.appendChild(c); })();
  // 1.6.0: acesso mudou na central: busca os dados da pessoa ao abrir (no máximo a cada 10 min), sem encerrar a sessão se falhar
  setTimeout(async () => { try { const s = ler(); if (!s || !s.tok || !CFG.servidor || Date.now() - (s.vistoEm || 0) < 600000) return; const j = await chamar('luSessao', { tok: s.tok }), n = ler(); if (PAINEL && n && n.tok === s.tok && j && j.pessoa && !ehDoPainel(j.pessoa, quemPainel())) { gravar(null); location.reload(); return; } if (n && n.tok === s.tok && j && j.pessoa) { n.pessoa = j.pessoa; n.vistoEm = Date.now(); gravar(n); } } catch (e) { } }, 3500);
  // 1.7.0: trocou a pessoa do painel com o app aberto: recomeça com a pessoa certa
  if (PAINEL) { const u0 = (quemPainel() || {}).u || ''; setInterval(() => { if (((quemPainel() || {}).u || '') !== u0) location.reload(); }, 1500); }
  // outro app deste aparelho saiu ou entrou: acompanha
  const tokDe = v => { try { return (JSON.parse(v || 'null') || {}).tok || ''; } catch (e) { return ''; } };   // 1.6.1: só quando muda o login; atualizar os dados da pessoa não recarrega o app
  window.addEventListener('storage', e => { if (!PAINEL && e.key === CHAVE && tokDe(e.oldValue) !== tokDe(e.newValue) && CFG.app && typeof CFG.aoMudar === 'function') CFG.aoMudar(ler()); });
})();

/* Abertura 1.1.1 (27/12/2026) – ao entrar em um app: ícone e nome do app, "Mais Pichilau" embaixo, com a versão.
   O app carrega por trás; toque pula. Uma vez por abertura (não repete ao trocar de tela nem dentro das janelas do Banho e do Parciais).
   No Parciais ela espera os dados (ABERTURA.segura / ABERTURA.solta). No Banho só no painel do caixa (#caixa), nunca no totem.
   Tempo: o mesmo ajuste do Parciais (Ajustes > Duração da abertura; 0 = desligado), no máximo 2,4 s aqui. */
(function () {
  if (window.self !== window.top || window.ABERTURA) return;
  const A = [['parciais-venda/recolha/relatorios', '📈', 'Relatórios Pró-Frotas', ''], ['parciais-venda/recolha', '📑', 'Recolha NF-e', ''], ['parciais-venda', '📊', 'Parciais de Venda', ''], ['comanda', '🧾', 'Comanda', 'Eletrônica'], ['troca-oleo', '🛢️', 'Troca de Óleo', ''], ['encerrante-arla', '💧', 'Encerrante ARLA', ''], ['fechamento-caixa/pdv', '🧮', 'PDV Fechamento', ''], ['fechamento-caixa', '💰', 'Conferência de Caixas', ''], ['resgate-banho', '🚿', 'Resgate Banho', '']];
  const p = location.pathname; if (/\/parciais-venda\/chat/.test(p)) return;   // o chat abre direto (José, 27/12)
  let a = A.find(x => p.indexOf('/' + x[0]) >= 0);
  // app novo: entra sozinho, com o título da página e o ícone do próprio app (ou window.APP_NOME e window.APP_ICONE, um emoji)
  if (!a) {
    const pasta = p.split('/').filter(Boolean)[0], limpa = t => String(t || '').replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
    const nome = limpa(window.APP_NOME || document.title.split(/\s+[–—|·-]\s+/)[0].trim()), li = document.querySelector('link[rel~="icon"]');
    if (pasta && nome) a = [pasta, window.APP_ICONE ? limpa(window.APP_ICONE) : li ? `<img src="${limpa(li.href)}" alt="" style="height:1em;width:1em;object-fit:contain">` : '⛽', nome, ''];
  }
  if (!a || (a[0] === 'resgate-banho' && location.hash.indexOf('#caixa') !== 0)) return;
  const tempo = () => { let s = 5; try { const v = localStorage.getItem('parc-introSeg'); if (v !== null && v !== '') s = parseFloat(String(v).replace(/"/g, '')); } catch (e) { } return isFinite(s) ? s : 5; };
  let d = null, t0 = 0, T = 0, preso = false, iv = 0, tm = 0, teto = 0;
  function mostra(seg, segurar) {
    if (d) { if (segurar) preso = true; return; }
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, TT = calmo ? 900 : Math.min(2400, Math.max(1200, seg * 800));
  T = TT; t0 = performance.now(); preso = !!segurar; d = document.createElement('div'); d.id = 'abertura'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = `<style>
#abertura{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;background:radial-gradient(ellipse at 0 0,rgba(19,80,155,.22),transparent 55%),radial-gradient(ellipse at 100% 100%,rgba(233,131,0,.26),transparent 55%),#fff;overflow:hidden;cursor:pointer;transition:opacity .35s ease,visibility 0s .35s;font-family:Arial,sans-serif;-webkit-user-select:none;user-select:none}
#abertura.sai{opacity:0;visibility:hidden;pointer-events:none}
#abertura::before,#abertura::after{content:'';position:absolute;width:140vmax;height:9vmax;left:-20vmax;transform:rotate(-14deg);opacity:.12}#abertura::before{top:10%;background:#13509B}#abertura::after{bottom:10%;background:#E98300}
#abertura .ab-ic{font-size:clamp(84px,19vmin,170px);line-height:1.05;filter:drop-shadow(0 8px 14px rgba(0,0,0,.22));animation:abIc .7s cubic-bezier(.2,1.4,.4,1) both}
#abertura .ab-nome{font:900 clamp(34px,8.4vmin,84px)/1.05 Arial,sans-serif;color:#13294b;letter-spacing:-.02em;text-align:center;padding:0 5vw;margin-top:.12em;animation:abSobe .55s .18s cubic-bezier(.2,.75,.25,1) both}
#abertura .ab-mp{display:flex;align-items:flex-end;justify-content:center;transform:skewX(-8deg);margin-top:clamp(26px,6vmin,56px);animation:abMp .6s .5s cubic-bezier(.2,.75,.25,1) both}
#abertura .ab-mais{width:clamp(62px,12.5vmin,118px);height:auto;margin-right:-.1em;filter:drop-shadow(0 3px 5px rgba(0,0,0,.2))}
#abertura .ab-mp b{font:italic 900 clamp(38px,8vmin,76px)/.95 Arial,sans-serif;color:#13509B;letter-spacing:-.02em}
#abertura .ab-dev{font:italic 400 clamp(13px,2.5vmin,19px)/1.4 Arial,sans-serif;color:#44546a;margin-top:clamp(14px,3vmin,26px);text-align:center;animation:abSobe .5s .85s ease both}
#abertura .ab-l{width:min(230px,46vw);height:4px;border-radius:9px;background:rgba(19,80,155,.16);margin-top:16px;overflow:hidden}#abertura .ab-l i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#13509B,#E98300);border-radius:9px;transform-origin:0 50%;animation:abL ${TT}ms linear both${segurar ? ',abP 1s ease-in-out ' + TT + 'ms infinite alternate' : ''}}
@keyframes abIc{0%{opacity:0;transform:scale(.3) rotate(-14deg)}100%{opacity:1;transform:none}}@keyframes abSobe{0%{opacity:0;transform:translateY(22px)}100%{opacity:1;transform:none}}@keyframes abMp{0%{opacity:0;transform:translateX(-46vw) skewX(-24deg)}100%{opacity:1;transform:skewX(-8deg)}}@keyframes abP{from{opacity:1}to{opacity:.35}}@keyframes abL{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){#abertura *{animation:none!important}}@media print{#abertura{display:none}}
</style><div class="ab-ic">${a[1]}</div><div class="ab-nome">${a[2]}${a[3] ? ' ' + a[3] : ''}</div><div class="ab-mp"><svg class="ab-mais" aria-label="Mais" viewBox="0 0 130 100"><defs><linearGradient id="abG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC04D"/><stop offset=".55" stop-color="#F08A00"/><stop offset="1" stop-color="#D45F00"/></linearGradient><mask id="abM" maskUnits="userSpaceOnUse" x="-20" y="0" width="200" height="100"><rect x="-20" y="6.0" width="200" height="8" rx="4" fill="#fff"/><rect x="-20" y="17.0" width="200" height="8" rx="4" fill="#fff"/><rect x="-20" y="28.0" width="200" height="8" rx="4" fill="#fff"/><rect x="-20" y="39.0" width="200" height="8" rx="4" fill="#fff"/><rect x="-20" y="50.0" width="200" height="8" rx="4" fill="#fff"/><rect x="-20" y="61.0" width="200" height="8" rx="4" fill="#fff"/><rect x="-20" y="72.0" width="200" height="8" rx="4" fill="#fff"/><rect x="-20" y="83.0" width="200" height="8" rx="4" fill="#fff"/></mask></defs><g transform="skewX(-14) translate(14,0)"><path d="M6 33h18M0 50h24M10 67h14" stroke="#13509B" stroke-width="6" stroke-linecap="round"/><path mask="url(#abM)" d="M66 15A9 9 0 0 1 75 6H82L88 12V39H113A9 9 0 0 1 122 48V55L116 61H88V85A9 9 0 0 1 79 94H72L66 88V61H41A9 9 0 0 1 32 52V45L38 39H66Z" fill="url(#abG)"/></g></svg><b>Pichilau</b></div><div class="ab-dev"><span></span></div><div class="ab-l"><i></i></div>`;
  (document.body || document.documentElement).appendChild(d);
  // versão e data, quando o app já tiver carregado
  const ver = () => { let v = window.APP_VERSAO || ''; for (const n of ['VERSAO_APP', 'VERSAO_RECOLHA_APP', 'VERSAO_CHAT', 'VERSAO']) { if (v) break; try { v = (0, eval)(`typeof ${n}==='undefined'?'':${n}`); } catch (e) { } } if (!v) { const t = /Vers[ãa]o ([\d.]+)/.exec((document.getElementById('sobre') || {}).textContent || ''); if (t) v = t[1]; } return String(v || '').replace(/^v/i, ''); };
  iv = setInterval(() => { const v = ver(); if (v) { clearInterval(iv); d.querySelector('.ab-dev span').textContent = 'v' + v + (window.APP_DATA ? ' · ' + window.APP_DATA : ''); } }, 80);
  d.onclick = fim; tm = setTimeout(() => { if (!preso) fim(); }, T); teto = setTimeout(fim, 30000);
  }
  function fim() { if (!d) return; const x = d; d = null; clearInterval(iv); clearTimeout(tm); clearTimeout(teto); x.classList.add('sai'); setTimeout(() => x.remove(), 450); }
  window.ABERTURA = {
    segura() { if (tempo() > 0) mostra(tempo(), true); },
    /** Dados prontos: sai, respeitando o tempo mínimo da animação. */
    solta() { return new Promise(ok => { if (!d) return ok(); preso = false; setTimeout(() => { fim(); setTimeout(ok, 200); }, Math.max(0, T - (performance.now() - t0))); }); },
    ver(seg) { fim(); setTimeout(() => mostra(seg || 5), 500); }
  };
  try { if (sessionStorage.getItem('abertura_' + a[0])) return; sessionStorage.setItem('abertura_' + a[0], '1'); } catch (e) { }
  if (tempo() > 0) mostra(tempo());
})();
