/** Parciais de Venda – Estoque único do posto (servidor 1.4.0)
 *  Saldo = último relatório de estoque do B2Click (enviado pelo Parciais ou importado no Troca de Óleo; vale o mais recente)
 *          − baixas lançadas DEPOIS dele (aba EstoqueMov: COMANDA, TROCA, PARCIAL; estorno = quantidade negativa).
 *  Comanda e Troca de Óleo gravam as baixas direto na aba EstoqueMov desta planilha (Id = origem:ref|código|n).
 *  Ligação no Code.gs, logo após `const a=auth_(b);`:  if(String(A).indexOf('estoque')===0) return estoque_(A,b,a);
 *  E no parcialSave (depois do upsert_): try{ estoqueAutoParcial_(b); }catch(e){ log_('estoqueAuto',b.posto,e.message); }
 */
const ESTOQUE_VERSAO = '1.5.3';
const ABAS_EST = {
  EstoqueRel: ['Id', 'Posto', 'Codigo', 'Nome', 'Barras', 'Grupo', 'Setor', 'Qtd', 'Preco', 'RelEm'],
  EstoqueLotes: ['Id', 'Posto', 'RelEm', 'Origem', 'Arquivo', 'Por', 'Em', 'N', 'JSON'],
  EstoqueMov: ['Id', 'Posto', 'Em', 'Dia', 'Origem', 'Ref', 'Codigo', 'Nome', 'Qtd', 'Por', 'Vendedor', 'Doc'],
  EstoqueVerif: ['Id', 'Posto', 'Status', 'Obs', 'Por', 'Em']
};
const ORIGENS_APP = { COMANDA: 1, TROCA: 1 };
const MARGEM_VERIF_MIN = 10; // baixa do app feita até 10 min antes do relatório de vendedores ainda pode não ter entrado no B2Click
function abaE_(n) {
  const ss = ss_(); let sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); sh.getRange('A:Z').setNumberFormat('@'); sh.getRange(1, 1, 1, ABAS_EST[n].length).setValues([ABAS_EST[n]]).setFontWeight('bold'); sh.setFrozenRows(1); }
  else if (sh.getLastColumn() < ABAS_EST[n].length) sh.getRange(1, 1, 1, ABAS_EST[n].length).setValues([ABAS_EST[n]]).setFontWeight('bold');
  return sh;
}
function lerE_(n, posto) {
  const sh = abaE_(n), last = sh.getLastRow(), H = ABAS_EST[n]; if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, H.length).getValues().filter(function (r) { return !posto || String(r[1]) === String(posto); })
    .map(function (r) { const o = {}; H.forEach(function (c, j) { o[c] = celE_(r[j]); }); return o; });
}
/** Célula como texto; data que a planilha converteu sozinha volta para aaaa-mm-dd [hh:mm:ss]. */
function celE_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return cel_(v);
  return String(v);
}
function nE_(s) { s = String(s == null ? '' : s).trim(); if (!s) return 0; return Number(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : s) || 0; }
function emE_(s) {
  if (s instanceof Date) return isNaN(s.getTime()) ? '' : Utilities.formatDate(s, 'America/Recife', 'yyyy-MM-dd HH:mm:ss');
  s = String(s || '').trim(); if (!s) return ''; if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.replace('T', ' ').slice(0, 19);
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/); if (m) return m[3] + '-' + m[2] + '-' + m[1] + ' ' + (m[4] || '00') + ':' + (m[5] || '00') + ':' + (m[6] || '00');
  const d = new Date(s); return isNaN(d.getTime()) ? '' : Utilities.formatDate(d, 'America/Recife', 'yyyy-MM-dd HH:mm:ss');
}
function linhaTexto_(n, row) { const sh = abaE_(n); sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setNumberFormat('@').setValues([row.map(String)]); }
function arred_(x) { return Math.round(x * 1000) / 1000; }
function loteAtual_(posto) { const L = lerE_('EstoqueLotes', posto).filter(function (l) { return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(l.RelEm); }); L.sort(function (a, b) { return a.RelEm < b.RelEm ? -1 : 1; }); return L[L.length - 1] || null; }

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
  // divergência: saldo calculado pelo app × o que o relatório novo traz (só sinaliza, não bloqueia nada)
  const ant = saldos_(posto), div = [], novoQ = {}; linhas.forEach(function (l) { novoQ[l[2]] = nE_(l[7]); });
  if (ant.lote) ant.itens.forEach(function (i) { if (!(i.c in novoQ)) return; const d = arred_(novoQ[i.c] - i.sd); if (Math.abs(d) >= 0.0005) div.push({ c: i.c, n: i.n, esp: i.sd, rel: novoQ[i.c], d: d }); });
  div.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); });
  const sh = abaE_('EstoqueRel'), outros = lerE_('EstoqueRel').filter(function (o) { return o.Posto !== String(posto); }).map(function (o) { return ABAS_EST.EstoqueRel.map(function (h) { return o[h]; }); });
  const tudo = outros.concat(linhas);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, ABAS_EST.EstoqueRel.length).clearContent();
  sh.getRange(2, 1, tudo.length, ABAS_EST.EstoqueRel.length).setNumberFormat('@').setValues(tudo);
  linhaTexto_('EstoqueLotes', [Utilities.getUuid().slice(0, 8), posto, relEm, origem, String(arquivo || '').slice(0, 120), String(por || ''), agora_(), String(linhas.length), JSON.stringify({ base: base, div: div.slice(0, 300), nDiv: div.length, ant: ant.lote ? ant.lote.relEm : '' })]);
  log_('estoqueImportar', posto, origem + ' ' + relEm + ' ' + linhas.length + ' produtos');
  return { ok: true, relEm: relEm, n: linhas.length, nDiv: div.length };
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
      const em = emE_(r[iA]); if (em > max) max = em;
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
  let j = {}; try { j = JSON.parse(lote.JSON || '{}'); } catch (e) { }
  return { lote: { relEm: lote.RelEm, origem: lote.Origem, arquivo: lote.Arquivo, por: lote.Por, em: lote.Em, n: Number(lote.N) || 0, ant: j.ant || '', nDiv: j.nDiv || 0, div: j.div || [] }, itens: itens };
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
function estoqueAutoVend_(b) {
  const c = (cfgs_()[String(b.posto)] || {}).cfg || {}, e = c.estoque || {};
  if (e.verificar === false) return; if (!loteAtual_(String(b.posto))) return;
  estoqueVerificar_(String(b.posto), String(b.data), 'automático');
}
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
    if (A === 'estoqueLer') { const s = estoqueSincTroca_(posto); const r = saldos_(posto); r.sinc = s; r.alertas = estoqueAlertas_(posto); r.podeEditar = edita; r.versao = ESTOQUE_VERSAO; return r; }
    if (!edita) throw erro_('Só gerente, triagem, líder ou administrador mexem no estoque.', 'perm');
    if (a.papel === 'lider' && A === 'estoqueResolver') throw erro_('Líder não altera o estoque. Escreva em Anotações para o gerente ou a triagem.', 'perm');
    if (A === 'estoqueImportar') return estoqueImportar_(posto, b.itens, b.relEm, 'PARCIAIS', b.arquivo, quemNome_(a));
    if (A === 'estoqueParcial') return estoqueParcial_(posto, String(b.data), String(b.h), quemNome_(a));
    if (A === 'estoqueVerificar') return estoqueVerificar_(posto, String(b.data), quemNome_(a));
    if (A === 'estoqueResolver') { const st = String(b.status || ''); if (['COBRADO', 'DESISTIDO', 'PENDENTE', 'CANCELADO', ''].indexOf(st) < 0) throw erro_('Situação inválida.');
      const sh = abaE_('EstoqueVerif'), id = String(b.id), L = lerE_('EstoqueVerif'), i = L.findIndex(function (r) { return r.Id === id; }), row = [id, posto, st, String(b.obs || '').slice(0, 200), quemNome_(a), agora_()];
      if (i >= 0) sh.getRange(i + 2, 1, 1, row.length).setNumberFormat('@').setValues([row]); else linhaTexto_('EstoqueVerif', row);
      const dia = String(b.dia || ''); const r = dia ? estoqueVerificar_(posto, dia, quemNome_(a)) : null; log_('estoqueResolver', posto, id + ' ' + st); return { ok: true, verif: r }; }
  } finally { lock.releaseLock(); }
  throw erro_('Ação desconhecida: ' + A);
}

/* ---------- Verificação pelo relatório de vendas por vendedor (servidor 1.5.0) ----------
 * Baixa da Comanda/Troca (Origem COMANDA/TROCA) só fica valendo se o relatório de vendas por vendedor do dia trouxer a venda
 * daquele produto por aquele vendedor. O que não consta é devolvido ao estoque (Origem VERIF, mesma Ref, qtd negativa) e vira
 * alerta "verificar: cobrado, desistido, pendente ou cancelado". Se um relatório depois trouxer a venda, a baixa volta sozinha.
 * Resolução COBRADO = a baixa vale mesmo sem constar; DESISTIDO/CANCELADO = fica devolvido e o alerta some; PENDENTE = continua alerta.
 */
function chaveV_(m) { return [m.Ref, m.Codigo, m.Vendedor || ''].join('|'); }
function resolucoes_(posto) { const o = {}; lerE_('EstoqueVerif', posto).forEach(function (r) { o[r.Id] = r; }); return o; }
/** Estado de cada baixa de app depois do relatório de estoque: qtd do app, quanto foi devolvido na verificação e a resolução. */
function verifEstado_(posto, lote) {
  const ks = {};
  lerE_('EstoqueMov', posto).forEach(function (m) { if (!lote || emE_(m.Em) <= lote.RelEm) return;
    if (!ORIGENS_APP[m.Origem] && m.Origem !== 'VERIF') return; const k = chaveV_(m), x = ks[k] = ks[k] || { k: k, ref: m.Ref, c: m.Codigo, n: m.Nome, vd: m.Vendedor || '', doc: m.Doc || '', dia: m.Dia, em: '', app: 0, ver: 0 };
    if (m.Origem === 'VERIF') x.ver += nE_(m.Qtd); else { x.app += nE_(m.Qtd); if (emE_(m.Em) > x.em) x.em = emE_(m.Em); x.dia = m.Dia; if (m.Doc) x.doc = m.Doc; if (m.Nome) x.n = m.Nome; } });
  return ks;
}
function estoqueVerificar_(posto, dia, por) {
  const lote = loteAtual_(posto); if (!lote) return { ok: false, msg: 'Sem relatório de estoque.' };
  let rep = null; linhas_('Vendedores').forEach(function (r) { if (String(r[1]) === String(posto) && String(r[2]) === dia && (!rep || String(r[3]) > String(rep[3]))) rep = r; });
  if (!rep) return { ok: false, msg: 'Sem relatório de vendas por vendedor neste dia.' };
  let p = {}; try { p = JSON.parse(rep[6]).p || {}; } catch (e) { }
  const corte = Utilities.formatDate(new Date(new Date(dia + 'T' + String(rep[3]) + ':00-03:00').getTime() - MARGEM_VERIF_MIN * 60000), 'America/Recife', 'yyyy-MM-dd HH:mm:ss');
  const S = {}, T = {}; (p.itens || []).forEach(function (it) { const vd = String(it.vd || ''), c = String(it.c || ''); const q = Number(it.q) || 0; S[vd + '|' + c] = (S[vd + '|' + c] || 0) + q; T[c] = (T[c] || 0) + q; });
  const res = resolucoes_(posto), est = verifEstado_(posto, lote), L = Object.keys(est).map(function (k) { return est[k]; })
    .filter(function (x) { return x.dia === dia && x.em && x.em <= corte; }).sort(function (a, b) { return a.em < b.em ? -1 : 1; });
  const ag = agora_(), novas = []; let nao = 0;
  L.forEach(function (x) { const kk = x.vd ? x.vd + '|' + x.c : null, disp = kk ? (S[kk] || 0) : (T[x.c] || 0), cob = Math.max(0, Math.min(x.app, disp));
    if (kk) S[kk] = disp - cob; else T[x.c] = disp - cob;
    const st = (res[x.k] || {}).Status || '', falta = arred_(x.app - cob), quer = st === 'COBRADO' ? 0 : -falta, d = arred_(quer - x.ver);
    if (falta > 0.0005 && st !== 'COBRADO') nao++;
    if (Math.abs(d) >= 0.0005) novas.push(['VERIF:' + x.k + '|' + ag, posto, ag, x.dia, 'VERIF', x.ref, x.c, x.n, String(d), String(por || 'verificação'), x.vd, x.doc]); });
  if (novas.length) { const sh = abaE_('EstoqueMov'); sh.getRange(sh.getLastRow() + 1, 1, novas.length, novas[0].length).setNumberFormat('@').setValues(novas); }
  log_('estoqueVerificar', posto, dia + ' ' + rep[3] + ': ' + L.length + ' baixas, ' + nao + ' sem venda no relatório');
  return { ok: true, n: L.length, nao: nao, msg: L.length + ' baixa(s) de app conferida(s) com o relatório de vendedores das ' + rep[3] + (nao ? '; ' + nao + ' sem venda no relatório (voltaram ao estoque e ficam para verificar).' : '; todas constam.') };
}
function estoqueAlertas_(posto) {
  const lote = loteAtual_(posto), res = resolucoes_(posto), est = verifEstado_(posto, lote), o = [];
  Object.keys(est).forEach(function (k) { const x = est[k], fora = arred_(-x.ver), r = res[k] || {}; if (!x.em) return;
    if (fora > 0.0005 || r.Status) o.push({ id: k, ref: x.ref, doc: x.doc, c: x.c, n: x.n, vd: x.vd, dia: x.dia, em: x.em, app: x.app, fora: fora, status: r.Status || '', obs: r.Obs || '', por: r.Por || '', resEm: r.Em || '' }); });
  return o.filter(function (a) { return a.fora > 0.0005 && ['DESISTIDO', 'CANCELADO', 'COBRADO'].indexOf(a.status) < 0; }).sort(function (a, b) { return a.em < b.em ? 1 : -1; });
}
