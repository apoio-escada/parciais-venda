/** Parciais de Venda – Estoque único do posto (servidor 1.4.0)
 *  Saldo = último relatório de estoque do B2Click (enviado pelo Parciais ou importado no Troca de Óleo; vale o mais recente)
 *          − baixas lançadas DEPOIS dele (aba EstoqueMov: COMANDA, TROCA, PARCIAL; estorno = quantidade negativa).
 *  Comanda e Troca de Óleo gravam as baixas direto na aba EstoqueMov desta planilha (Id = origem:ref|código|n).
 *  Ligação no Code.gs, logo após `const a=auth_(b);`:  if(String(A).indexOf('estoque')===0) return estoque_(A,b,a);
 *  E no parcialSave (depois do upsert_): try{ estoqueAutoParcial_(b); }catch(e){ log_('estoqueAuto',b.posto,e.message); }
 */
const ESTOQUE_VERSAO = '1.4.0';
const ABAS_EST = {
  EstoqueRel: ['Id', 'Posto', 'Codigo', 'Nome', 'Barras', 'Grupo', 'Setor', 'Qtd', 'Preco', 'RelEm'],
  EstoqueLotes: ['Id', 'Posto', 'RelEm', 'Origem', 'Arquivo', 'Por', 'Em', 'N', 'JSON'],
  EstoqueMov: ['Id', 'Posto', 'Em', 'Dia', 'Origem', 'Ref', 'Codigo', 'Nome', 'Qtd', 'Por']
};
function abaE_(n) {
  const ss = ss_(); let sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); sh.getRange('A:Z').setNumberFormat('@'); sh.getRange(1, 1, 1, ABAS_EST[n].length).setValues([ABAS_EST[n]]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function lerE_(n, posto) {
  const sh = abaE_(n), last = sh.getLastRow(), H = ABAS_EST[n]; if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, H.length).getValues().filter(function (r) { return !posto || String(r[1]) === String(posto); })
    .map(function (r) { const o = {}; H.forEach(function (c, j) { o[c] = r[j] === null || r[j] === undefined ? '' : String(r[j]); }); return o; });
}
function nE_(s) { s = String(s == null ? '' : s).trim(); if (!s) return 0; return Number(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : s) || 0; }
function emE_(s) { return String(s || '').replace('T', ' ').slice(0, 19); }
function arred_(x) { return Math.round(x * 1000) / 1000; }
function loteAtual_(posto) { const L = lerE_('EstoqueLotes', posto); L.sort(function (a, b) { return a.RelEm < b.RelEm ? -1 : 1; }); return L[L.length - 1] || null; }

/** Grava um relatório novo (substitui o do posto) se for mais recente que o atual. itens: [{c,n,b,g,s,q,p}] */
function estoqueImportar_(posto, itens, relEm, origem, arquivo, por) {
  relEm = emE_(relEm); if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(relEm)) throw erro_('Data/hora do relatório inválida.');
  const at = loteAtual_(posto);
  if (at && at.RelEm >= relEm) return { ignorado: true, atual: at.RelEm, origem: at.Origem, msg: 'Já existe relatório mais recente (' + at.RelEm + ', ' + at.Origem + ').' };
  const vistos = {}, linhas = [];
  (itens || []).forEach(function (x) { const c = String(x.c || '').trim(); if (!c || vistos[c]) return; vistos[c] = 1;
    linhas.push([posto + '|' + c, posto, c, String(x.n || '').slice(0, 120), String(x.b || '').slice(0, 60), String(x.g || '').slice(0, 60), String(x.s || '').slice(0, 60), String(arred_(nE_(x.q))), x.p === '' || x.p == null ? '' : String(nE_(x.p)), relEm]); });
  if (!linhas.length) throw erro_('O relatório não tem produtos.');
  // ponto de partida para a baixa pela parcial no dia do relatório: o que já estava vendido/baixado até ele
  const dia = relEm.slice(0, 10), base = {};
  lerE_('EstoqueMov', posto).forEach(function (m) { if (m.Dia === dia && emE_(m.Em) <= relEm) base[m.Codigo] = (base[m.Codigo] || 0) + nE_(m.Qtd); });
  const ult = parcialAte_(posto, dia, relEm.slice(11, 16));
  if (ult) Object.keys(ult).forEach(function (c) { if (ult[c] > (base[c] || 0)) base[c] = ult[c]; });
  const sh = abaE_('EstoqueRel'), outros = lerE_('EstoqueRel').filter(function (o) { return o.Posto !== String(posto); }).map(function (o) { return ABAS_EST.EstoqueRel.map(function (h) { return o[h]; }); });
  const tudo = outros.concat(linhas);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, ABAS_EST.EstoqueRel.length).clearContent();
  sh.getRange(2, 1, tudo.length, ABAS_EST.EstoqueRel.length).setNumberFormat('@').setValues(tudo);
  abaE_('EstoqueLotes').appendRow([Utilities.getUuid().slice(0, 8), posto, relEm, origem, String(arquivo || '').slice(0, 120), String(por || ''), agora_(), String(linhas.length), JSON.stringify({ base: base })]);
  log_('estoqueImportar', posto, origem + ' ' + relEm + ' ' + linhas.length + ' produtos');
  return { ok: true, relEm: relEm, n: linhas.length };
}
/** Venda acumulada do dia por produto na última parcial enviada até a hora hm (só produtos, sem combustível). */
function parcialAte_(posto, dia, hm) {
  let melhor = null;
  linhas_('Parciais').forEach(function (r) { if (String(r[1]) !== String(posto) || String(r[2]) !== dia || String(r[3]) > hm) return; if (!melhor || String(r[3]) > String(melhor[3])) melhor = r; });
  if (!melhor) return null; try { return qtdParcial_(posto, JSON.parse(melhor[6]).p); } catch (e) { return null; }
}
function qtdParcial_(posto, p) {
  const c = (cfgs_()[String(posto)] || {}).cfg || {}, comb = {};
  (c.categorias || []).forEach(function (k) { if (k.grupo === 'comb') (k.produtos || []).forEach(function (x) { comb[String(x)] = 1; }); });
  const o = {}; ((p && p.itens) || []).forEach(function (it) { const cod = String(it.c || ''); if (!cod || comb[cod]) return; o[cod] = (o[cod] || 0) + (Number(it.q) || 0); });
  return o;
}
/** Se o Troca de Óleo importou relatório mais novo que o nosso, ele vira o ponto de partida. */
function estoqueSincTroca_(posto) {
  const id = PR().getProperty('TROCA_PLANILHA_ID'); if (!id) return null;
  try {
    const ss = SpreadsheetApp.openById(id), tp = PR().getProperty('TROCA_POSTO_' + posto) || postoTroca_(ss, posto), sh = ss.getSheetByName('Produtos');
    if (!sh || sh.getLastRow() < 2) return null;
    const v = sh.getDataRange().getValues(), H = v[0].map(String), ix = function (n) { return H.indexOf(n); };
    const iP = ix('Posto'), iC = ix('Codigo'), iA = ix('AtualizadoEm'); if (iC < 0 || iA < 0) return null;
    let max = '', itens = [];
    v.slice(1).forEach(function (r) { if (iP >= 0 && String(r[iP]) !== tp) return; if (ix('Status') >= 0 && r[ix('Status')] && String(r[ix('Status')]) !== 'ATIVO') return;
      const em = emE_(r[iA] instanceof Date ? Utilities.formatDate(r[iA], 'America/Recife', 'yyyy-MM-dd HH:mm:ss') : r[iA]); if (em > max) max = em;
      const g = function (n) { const i = ix(n); return i >= 0 ? String(r[i] == null ? '' : r[i]) : ''; };
      itens.push({ c: g('Codigo'), n: g('Nome'), b: g('Barras'), g: g('Grupo'), s: g('Categoria'), q: g('Estoque'), p: g('PrecoVenda') }); });
    const at = loteAtual_(posto); if (!max || (at && at.RelEm >= max)) return null;
    return estoqueImportar_(posto, itens, max, 'TROCA', 'Troca de Óleo – ' + ss.getName(), 'Troca de Óleo');
  } catch (e) { log_('estoqueSincTroca', posto, e.message); return { erro: String(e.message || e) }; }
}
function saldos_(posto) {
  const lote = loteAtual_(posto); if (!lote) return { lote: null, itens: [] };
  const bx = {}; lerE_('EstoqueMov', posto).forEach(function (m) { if (emE_(m.Em) > lote.RelEm) bx[m.Codigo] = (bx[m.Codigo] || 0) + nE_(m.Qtd); });
  const itens = lerE_('EstoqueRel', posto).map(function (r) { const q = nE_(r.Qtd), b = arred_(bx[r.Codigo] || 0); return { c: r.Codigo, n: r.Nome, b: r.Barras, g: r.Grupo, s: r.Setor, q: q, bx: b, sd: arred_(q - b), p: r.Preco }; });
  return { lote: { relEm: lote.RelEm, origem: lote.Origem, arquivo: lote.Arquivo, por: lote.Por, em: lote.Em, n: Number(lote.N) || 0 }, itens: itens };
}
/** Baixa pela parcial: para cada produto, só a diferença entre o vendido no dia (parcial) e o que já foi baixado (comanda, O.S., parciais anteriores). */
function estoqueParcial_(posto, dia, h, por) {
  const id = posto + '_' + dia + '_' + String(h).replace(':', ''), row = achar_('Parciais', id);
  if (!row) throw erro_('Parcial não encontrada.');
  const p = JSON.parse(aba_('Parciais').getRange(row, 7).getValue()).p, Q = qtdParcial_(posto, p);
  const lote = loteAtual_(posto); if (!lote) return { ok: false, msg: 'Ainda não há relatório de estoque.' };
  if (lote.RelEm.slice(0, 10) > dia) return { ok: false, msg: 'O relatório de estoque (' + lote.RelEm + ') é mais novo que esta parcial: nada a baixar.' };
  if (lote.RelEm.slice(0, 10) === dia && lote.RelEm.slice(11, 16) >= String(p.h)) return { ok: false, msg: 'O relatório de estoque é das ' + lote.RelEm.slice(11, 16) + ', depois desta parcial: nada a baixar.' };
  let base = {}; if (lote.RelEm.slice(0, 10) === dia) { try { base = JSON.parse(lote.JSON || '{}').base || {}; } catch (e) { } }
  const rel = {}; lerE_('EstoqueRel', posto).forEach(function (r) { rel[r.Codigo] = r.Nome; });
  const ja = {}; lerE_('EstoqueMov', posto).forEach(function (m) { if (m.Dia === dia && emE_(m.Em) > lote.RelEm) ja[m.Codigo] = (ja[m.Codigo] || 0) + nE_(m.Qtd); });
  const ag = agora_(), novas = []; let fora = 0;
  Object.keys(Q).forEach(function (c) { if (!(c in rel)) { fora++; return; } const f = arred_(Q[c] - (base[c] || 0) - (ja[c] || 0)); if (f > 0.0005) novas.push([['PARCIAL:' + id, c, ag].join('|'), posto, ag, dia, 'PARCIAL', 'PARCIAL:' + id, c, rel[c], String(f), String(por || '')]); });
  if (novas.length) { const sh = abaE_('EstoqueMov'); sh.getRange(sh.getLastRow() + 1, 1, novas.length, novas[0].length).setNumberFormat('@').setValues(novas); }
  log_('estoqueParcial', posto, dia + ' ' + p.h + ': ' + novas.length + ' produtos');
  return { ok: true, n: novas.length, fora: fora, msg: novas.length ? novas.length + ' produto(s) baixado(s) pela parcial das ' + p.h + '.' : 'Nada novo a baixar: comandas, O.S. e parciais anteriores já cobrem esta parcial.' };
}
/** Chamado no parcialSave: baixa sozinho se o posto ligou "Baixar estoque pela parcial" e o tipo da parcial está marcado. */
function estoqueAutoParcial_(b) {
  const c = (cfgs_()[String(b.posto)] || {}).cfg || {}, e = c.estoque || {}, p = b.p || {};
  estoqueSincTroca_(String(b.posto));
  if (!e.baixaParcial) return;
  const ultimo = p.tipo === 'fech' && Number(p.turno) === (c.fechamentos || []).length - 1;
  const ok = e.quais === 'todas' || (e.quais === 'fech' && p.tipo === 'fech') || (e.quais === 'ultima' && ultimo);
  if (ok) estoqueParcial_(String(b.posto), String(b.data), String(p.h), 'automático');
}
function estoque_(A, b, a) {
  const posto = String(b.posto || ''); pode_(a, posto);
  const edita = a.admin || ['gerente', 'triagem', 'lider'].indexOf(a.papel) >= 0;
  if (A === 'estoqueMovs') { const lote = loteAtual_(posto), de = lote ? lote.RelEm : ''; return lerE_('EstoqueMov', posto).filter(function (m) { return emE_(m.Em) > de; }).slice(-500).reverse(); }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    if (A === 'estoqueLer') { const s = estoqueSincTroca_(posto); const r = saldos_(posto); r.sinc = s; r.podeEditar = edita; r.versao = ESTOQUE_VERSAO; return r; }
    if (!edita) throw erro_('Só gerente, triagem, líder ou administrador mexem no estoque.', 'perm');
    if (A === 'estoqueImportar') return estoqueImportar_(posto, b.itens, b.relEm, 'PARCIAIS', b.arquivo, quemNome_(a));
    if (A === 'estoqueParcial') return estoqueParcial_(posto, String(b.data), String(b.h), quemNome_(a));
  } finally { lock.releaseLock(); }
  throw erro_('Ação desconhecida: ' + A);
}
