/* Login único 1.2.2 – Postos Pichilau (Parciais, Comanda, Troca de Óleo, Encerrante ARLA, Recolha NF-e, Relatórios Pró-Frotas, Fechamento de Caixa)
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
  const APPS = [
    { id: 'parciais', nome: 'Parciais de Venda', ic: '📊', url: BASE + 'parciais-venda/', pode: p => true },
    { id: 'comanda', nome: 'Comanda', ic: '🧾', url: BASE + 'comanda/', pode: p => !!(p.perfis && p.perfis.comanda) },
    { id: 'troca', nome: 'Troca de Óleo', ic: '🛢️', url: BASE + 'troca-oleo/', pode: p => !!(p.perfis && p.perfis.troca) },
    { id: 'encerrante', nome: 'Encerrante ARLA', ic: '💧', url: BASE + 'encerrante-arla/', pode: p => !!(p.perfis && p.perfis.encerrante) },
    { id: 'recolha', nome: 'Recolha NF-e (portais)', ic: '📑', url: BASE + 'parciais-venda/recolha/', pode: podeRecolha },
    { id: 'relatorios', nome: 'Relatórios Pró-Frotas', ic: '📈', url: BASE + 'parciais-venda/recolha/relatorios.html', pode: podeRecolha },
    { id: 'fechamento', nome: 'Conferência de Caixas', ic: '💰', url: BASE + 'fechamento-caixa/', pode: p => !!p && (p.admin || acessosFechamento().indexOf(String(p.codigo).toLowerCase()) >= 0) },
    { id: 'pdvfechamento', nome: 'PDV Fechamento (caixas)', ic: '🧮', url: BASE + 'fechamento-caixa/pdv/', pode: p => !!p && (p.admin || /GERENTE|LIDER|CAIXA/.test((p.perfis || {}).comanda || '') || acessosFechamento().indexOf(String(p.codigo).toLowerCase()) >= 0) },   // 1.1.3 (26/12/2026)
    { id: 'chat', nome: 'Chat (todos os apps)', ic: '💬', url: BASE + 'parciais-venda/chat.html', pode: p => true },
    { id: 'banho', nome: 'Resgate Banho (login próprio)', ic: '🚿', url: BASE + 'resgate-banho/', pode: p => p.admin || /GERENTE|LIDER|CAIXA/.test((p.perfis || {}).comanda || '') }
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
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; } };
  const gravar = v => { try { if (v) localStorage.setItem(CHAVE, JSON.stringify(v)); else localStorage.removeItem(CHAVE); } catch (e) { } };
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
.lu-peq{font-size:12px;color:#777;margin-top:12px}`;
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
  function telaEntrar(msg) {
    return new Promise(resolver => {
      const ult = localStorage.getItem('pich_lu_ultimo') || '';
      const w = janela(`<h2>Entrar</h2><p class="lu-sub">${esc(CFG.nome)} · um login para todos os apps do posto</p>
        <div id="luMsg">${msg ? `<div class="lu-erro">${esc(msg)}</div>` : ''}</div>
        <label for="luC">Seu código de colaborador <button type="button" class="lu-link" id="luMail" style="margin:0 0 0 6px;font-size:12px">✉️ entrar com e-mail do escritório</button></label><input id="luC" inputmode="${/@/.test(ult) ? 'email' : 'numeric'}" autocomplete="username" autocapitalize="off" value="${esc(ult)}">
        <label for="luS">PIN ou senha</label><input id="luS" type="password" autocomplete="current-password">
        <button class="lu-btn" id="luOk">Entrar</button>
        <button class="lu-link" id="luEsq">Primeiro acesso / esqueci o PIN ou a senha</button>
        <p class="lu-peq">Frentista, caixa e trocador: PIN de 4 números. Líder, gerente e escritório (e-mail): senha de 6 ou mais. Administrador: código <b>admin</b>.</p>`);
      const erro = m => { w.q('#luMsg').innerHTML = `<div class="lu-erro">${esc(m)}</div>`; };
      w.q('#luMail').onclick = () => { const c = w.q('#luC'); c.inputMode = 'email'; c.type = 'email'; c.placeholder = 'nome@pichilau.com.br'; w.q('label[for=luC]').firstChild.textContent = 'E-mail do escritório '; w.q('#luMail').style.display = 'none'; c.focus(); };
      const ok = w.q('#luOk');
      const entrar = ocupado(ok, async () => {
        const codigo = w.q('#luC').value.trim(), senha = w.q('#luS').value;
        if (!codigo || !senha) return erro('Digite o código e o PIN/senha.');
        try {
          const j = await chamar('luLogin', { codigo, senha, aparelho: aparelho() });
          localStorage.setItem('pich_lu_ultimo', j.pessoa.codigo);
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
      w.q('#luEsq').onclick = async () => { const c = w.q('#luC').value.trim(); w.fechar(); resolver(await telaCodigo(c, '')); };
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
      ${s.pessoa.admin || s.pessoa.papel === 'gerente' ? '<button class="lu-btn lu-alt" id="luCores" disabled>🎨 Cores dos apps…</button>' : ''}
      <button class="lu-btn lu-alt" id="luSair">Sair (de todos os apps neste aparelho)</button><button class="lu-btn lu-alt" id="luX">Fechar</button>`, true);
    w.q('#luX').onclick = w.fechar;
    w.q('#luSenha').onclick = async () => { w.fechar(); if (await telaTrocar(false)) aviso('Pronto, trocado.'); };
    const bc = w.q('#luCores'); if (bc) { let on = null; const tx = () => { bc.textContent = '🎨 Cores dos apps: ' + (on ? 'ligadas (toque para desligar)' : 'desligadas (toque para ligar)'); bc.disabled = false; }; tema().then(r => { on = r.on; tx(); }).catch(() => { bc.textContent = '🎨 Cores dos apps: sem resposta agora'; });
      bc.onclick = async () => { bc.disabled = true; try { on = (await tema({ on: !on })).on; if (window.PCORES) PCORES.recarrega(); } catch (e) { bc.textContent = e.message; return; } tx(); }; }
    w.q('#luSair').onclick = () => { w.fechar(); LU.sair(); };
  }

  window.LU = {
    versao: '1.2.2',
    config(c) { CFG = Object.assign(CFG, c || {}); return LU; },
    sessao() { const s = ler(); return s && s.tok ? s : null; },
    token() { const s = ler(); return s ? s.tok : ''; },
    pessoa() { const s = ler(); return s ? s.pessoa : null; },
    /** Mostra a tela de login (se não houver sessão) e devolve a sessão. */
    async entrar(msg) { const s = ler(); if (s && s.tok && !msg) { if (s.trocar) { await telaTrocar(true); return ler() || telaEntrar(''); } return s; } return telaEntrar(msg || ''); },
    /** A sessão foi recusada pelo servidor (desativado, senha trocada em outro aparelho): limpa e pede login. */
    async expirou(msg) { gravar(null); return telaEntrar(msg || 'Sua sessão terminou. Entre de novo.'); },
    async sair(semRecarregar) {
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
  // 1.2.0: cores e crédito. A escolha fica no servidor do Parciais, por código: vale em qualquer aparelho e app do login único
  let urlTema = '';
  async function tema(dados) {
    const s = ler(); if (!s) throw new Error('Sem login.');
    if (!urlTema) { const t = await (await fetch(BASE + 'parciais-venda/config.js', { cache: 'no-store' })).text(); urlTema = (t.match(/https:\/\/script\.google\.com\/macros\/s\/[^'"\s]+/) || [])[0] || ''; }
    const j = await (await fetch(urlTema, { method: 'POST', body: JSON.stringify(Object.assign({ action: 'tema', tok: s.tok }, dados || {})) })).json();
    if (!j.ok || !j.r) throw new Error(j.msg || j.erro || 'Não consegui agora.'); return j.r;
  }
  (function () { const c = document.createElement('script'); c.src = BASE + 'parciais-venda/cores.js?d=' + new Date().toISOString().slice(0, 10); c.onload = () => { if (window.PCORES) PCORES.inicia({ quem: () => { const s = ler(); return s && s.tok && !document.querySelector('.lu-fundo') ? s.pessoa.codigo : s && s.tok ? (PCORES.estado() ? s.pessoa.codigo : '') : ''; }, carrega: () => tema(), grava: d => tema(d) }); }; document.head.appendChild(c); })();
  // outro app deste aparelho saiu ou entrou: acompanha
  window.addEventListener('storage', e => { if (e.key === CHAVE && CFG.app && typeof CFG.aoMudar === 'function') CFG.aoMudar(ler()); });
})();
