/** Parciais de Venda – Compras (servidor 1.3.0) · Postos Pichilau
 *  Ciclos de compra: sugestão do app, do B2Click e do trocador (app Troca de Óleo) + decisão + anexos
 *  (pedido gerado no B2Click, pedido aprovado pelo setor de compras, NF-e/pedido do fornecedor).
 *  Ligação no Código.gs › acao_: logo depois de "const a=auth_(b);" →
 *    if(String(A).indexOf('compras')===0) return compras_(A,b,a);
 *  Arquivos ficam no Drive da conta, pasta "Parciais de Venda - Compras/<posto>" (privada); o app baixa pelo servidor.
 *  1ª vez: rodar autorizarCompras() no editor para liberar o Drive.
 */
const COMPRAS_VERSAO = '1.3.0';
const ABAS_COMPRAS = {
  ComprasCiclos: ['Id', 'Posto', 'Criado', 'Titulo', 'Status', 'JSON', 'CriadoPor', 'AtualizadoEm', 'AtualizadoPor'],
  ComprasAnexos: ['Id', 'Posto', 'CicloId', 'Tipo', 'Nome', 'Mime', 'FileId', 'Fornecedor', 'Numero', 'Valor', 'JSON', 'Em', 'Por', 'Tamanho']
};
const STATUS_COMPRA = ['ANALISE', 'PEDIDO', 'APROVADO', 'RECEBIDO', 'FECHADO'];
const TIPOS_ANEXO = ['PEDIDO_GERADO', 'PEDIDO_APROVADO', 'NFE_FORNECEDOR', 'NOTA_IMPRESSA', 'OUTRO'];

function abaC_(n) {
  const ss = ss_(); let sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); sh.getRange('A:Z').setNumberFormat('@'); sh.getRange(1, 1, 1, ABAS_COMPRAS[n].length).setValues([ABAS_COMPRAS[n]]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function lerC_(n) {
  const sh = abaC_(n), last = sh.getLastRow(), H = ABAS_COMPRAS[n]; if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, H.length).getValues().map(function (r, i) { const o = { _linha: i + 2 }; H.forEach(function (c, j) { o[c] = r[j] === null || r[j] === undefined ? '' : String(r[j]); }); return o; });
}
function gravarC_(n, o) {
  const sh = abaC_(n), H = ABAS_COMPRAS[n], row = H.map(function (c) { const v = o[c] === undefined || o[c] === null ? '' : String(o[c]); return v.charAt(0) === '=' ? "'" + v : v; });
  const lin = o._linha || sh.getLastRow() + 1; sh.getRange(lin, 1, 1, H.length).setNumberFormat('@').setValues([row]); o._linha = lin; return o;
}
function idC_() { return Utilities.getUuid().slice(0, 8) + Date.now().toString(36); }
function quemNome_(a) { return a.admin ? 'Administrador' : (a.nome || a.usuario || ('pista ' + a.posto)); }
function comprasVe_(a, posto) { pode_(a, posto); if (a.admin || ['gerente', 'triagem', 'lider'].indexOf(a.papel) >= 0) return; throw erro_('Seu login não vê as compras.', 'perm'); }
function comprasPodeEditar_(a, posto) { return a.admin || (a.posto === String(posto) && ['gerente', 'triagem'].indexOf(a.papel) >= 0); }
function comprasEdita_(a, posto) { if (!comprasPodeEditar_(a, posto)) throw erro_('Só o gerente, a triagem ou o administrador mudam as compras.', 'perm'); }

function compras_(A, b, a) {
  const posto = String(b.posto || '');
  if (A === 'comprasLer') {
    comprasVe_(a, posto);
    const ciclos = lerC_('ComprasCiclos').filter(function (x) { return x.Posto === posto; }).map(function (x) {
      let j = {}; try { j = JSON.parse(x.JSON || '{}'); } catch (e) {}
      return { id: x.Id, criado: x.Criado, titulo: x.Titulo, status: x.Status, por: x.CriadoPor, em: x.AtualizadoEm, emPor: x.AtualizadoPor, nItens: (j.itens || []).length, nDec: (j.itens || []).filter(function (i) { return Number(i.dec) > 0; }).length };
    }).sort(function (x, y) { return x.criado < y.criado ? 1 : -1; });
    const nAnx = {}; lerC_('ComprasAnexos').forEach(function (x) { if (x.Posto === posto) nAnx[x.CicloId] = (nAnx[x.CicloId] || 0) + 1; });
    ciclos.forEach(function (c) { c.nAnexos = nAnx[c.id] || 0; });
    return { versao: COMPRAS_VERSAO, ciclos: ciclos, troca: trocaDados_(posto), trocaLigada: !!PR().getProperty('TROCA_PLANILHA_ID'), podeEditar: comprasPodeEditar_(a, posto) };
  }
  if (A === 'comprasCiclo') {
    comprasVe_(a, posto);
    const x = lerC_('ComprasCiclos').filter(function (r) { return r.Posto === posto && r.Id === String(b.id); })[0];
    if (!x) throw erro_('Compra não encontrada.');
    let j = {}; try { j = JSON.parse(x.JSON || '{}'); } catch (e) {}
    const anexos = lerC_('ComprasAnexos').filter(function (r) { return r.Posto === posto && r.CicloId === x.Id; }).map(pubAnexo_);
    return { ciclo: { id: x.Id, criado: x.Criado, titulo: x.Titulo, status: x.Status, por: x.CriadoPor, em: x.AtualizadoEm, emPor: x.AtualizadoPor, dados: j }, anexos: anexos, podeEditar: comprasPodeEditar_(a, posto) };
  }
  if (A === 'comprasSalvar') {
    comprasEdita_(a, posto);
    const c = b.ciclo || {}, dados = c.dados || {}, js = JSON.stringify(dados);
    if (js.length > 45000) throw erro_('Compra grande demais para salvar (' + (dados.itens || []).length + ' itens). Salve só os produtos com sugestão ou decisão.');
    const st = STATUS_COMPRA.indexOf(String(c.status)) >= 0 ? String(c.status) : 'ANALISE';
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      const ag = agora_(); let x = c.id ? lerC_('ComprasCiclos').filter(function (r) { return r.Posto === posto && r.Id === String(c.id); })[0] : null;
      if (!x) x = { Id: idC_(), Posto: posto, Criado: ag, CriadoPor: quemNome_(a) };
      x.Titulo = String(c.titulo || x.Titulo || ('Compra ' + ag.slice(0, 10))).slice(0, 120); x.Status = st; x.JSON = js; x.AtualizadoEm = ag; x.AtualizadoPor = quemNome_(a);
      gravarC_('ComprasCiclos', x); log_('compras_salvar', posto, x.Id + ' ' + st + ' ' + (dados.itens || []).length + ' itens');
      return { id: x.Id, em: ag };
    } finally { lock.releaseLock(); }
  }
  if (A === 'comprasExcluir') {
    comprasEdita_(a, posto);
    const x = lerC_('ComprasCiclos').filter(function (r) { return r.Posto === posto && r.Id === String(b.id); })[0]; if (!x) return true;
    if (lerC_('ComprasAnexos').some(function (r) { return r.CicloId === x.Id; })) throw erro_('Exclua os anexos desta compra antes.');
    abaC_('ComprasCiclos').deleteRow(x._linha); log_('compras_excluir', posto, x.Id); return true;
  }
  if (A === 'comprasAnexar') {
    comprasEdita_(a, posto);
    const ciclo = lerC_('ComprasCiclos').filter(function (r) { return r.Posto === posto && r.Id === String(b.cicloId); })[0];
    if (!ciclo) throw erro_('Salve a compra antes de anexar.');
    const arq = b.arquivo || {}; if (!arq.base64) throw erro_('Arquivo vazio.');
    const bytes = Utilities.base64Decode(arq.base64); if (bytes.length > 15 * 1024 * 1024) throw erro_('Arquivo maior que 15 MB.');
    const tipo = TIPOS_ANEXO.indexOf(String(b.tipo)) >= 0 ? String(b.tipo) : 'OUTRO';
    const nome = String(arq.nome || 'arquivo').replace(/[\\\/:*?"<>|]/g, '_').slice(0, 120);
    const f = pastaCompras_(posto).createFile(Utilities.newBlob(bytes, String(arq.mime || 'application/octet-stream'), tipo + ' - ' + nome));
    let meta = b.meta ? JSON.stringify(b.meta) : ''; if (meta.length > 45000) meta = meta.slice(0, 0);
    const o = { Id: idC_(), Posto: posto, CicloId: ciclo.Id, Tipo: tipo, Nome: nome, Mime: String(arq.mime || ''), FileId: f.getId(), Fornecedor: String(b.fornecedor || '').slice(0, 120), Numero: String(b.numero || '').slice(0, 60), Valor: String(b.valor || ''), JSON: meta, Em: agora_(), Por: quemNome_(a), Tamanho: String(bytes.length) };
    gravarC_('ComprasAnexos', o); log_('compras_anexo', posto, ciclo.Id + ' ' + tipo + ' ' + nome);
    return pubAnexo_(o);
  }
  if (A === 'comprasBaixar') {
    comprasVe_(a, posto);
    const x = lerC_('ComprasAnexos').filter(function (r) { return r.Posto === posto && r.Id === String(b.id); })[0]; if (!x) throw erro_('Anexo não encontrado.');
    const blob = DriveApp.getFileById(x.FileId).getBlob();
    return { nome: x.Nome, mime: x.Mime || blob.getContentType(), base64: Utilities.base64Encode(blob.getBytes()) };
  }
  if (A === 'comprasAnexoExcluir') {
    comprasEdita_(a, posto);
    const x = lerC_('ComprasAnexos').filter(function (r) { return r.Posto === posto && r.Id === String(b.id); })[0]; if (!x) return true;
    try { DriveApp.getFileById(x.FileId).setTrashed(true); } catch (e) {}
    abaC_('ComprasAnexos').deleteRow(x._linha); log_('compras_anexo_excluir', posto, x.Id + ' ' + x.Nome); return true;
  }
  if (A === 'comprasTroca') {
    gerente_(a, posto);
    const m = String(b.url || '').match(/[-\w]{25,}/); if (!m) throw erro_('Cole o link da planilha "Troca de Óleo – Controle".');
    const ss = SpreadsheetApp.openById(m[0]); if (!ss.getSheetByName('Produtos')) throw erro_('Essa planilha não parece ser a do Troca de Óleo (falta a aba Produtos).');
    PR().setProperty('TROCA_PLANILHA_ID', m[0]); if (b.postoTroca) PR().setProperty('TROCA_POSTO_' + posto, String(b.postoTroca).trim());
    log_('compras_troca', posto, ss.getName()); return trocaDados_(posto);
  }
  throw erro_('Ação desconhecida: ' + A);
}
function pubAnexo_(x) {
  let meta = null; try { meta = x.JSON ? JSON.parse(x.JSON) : null; } catch (e) {}
  return { id: x.Id, cicloId: x.CicloId, tipo: x.Tipo, nome: x.Nome, mime: x.Mime, fornecedor: x.Fornecedor, numero: x.Numero, valor: x.Valor, em: x.Em, por: x.Por, tamanho: x.Tamanho, meta: meta };
}
function pastaCompras_(posto) {
  const pr = PR(); let raiz = null; const id = pr.getProperty('COMPRAS_PASTA_ID');
  if (id) { try { raiz = DriveApp.getFolderById(id); } catch (e) {} }
  if (!raiz) { const it = DriveApp.getFoldersByName('Parciais de Venda - Compras'); raiz = it.hasNext() ? it.next() : DriveApp.createFolder('Parciais de Venda - Compras'); pr.setProperty('COMPRAS_PASTA_ID', raiz.getId()); }
  const sub = raiz.getFoldersByName(String(posto)); return sub.hasNext() ? sub.next() : raiz.createFolder(String(posto));
}
/** Lê a planilha do Troca de Óleo: sugestão do trocador e estoque do posto. */
function trocaDados_(posto) {
  const id = PR().getProperty('TROCA_PLANILHA_ID'); if (!id) return null;
  try {
    const ss = SpreadsheetApp.openById(id), tp = PR().getProperty('TROCA_POSTO_' + posto) || postoTroca_(ss, posto);
    const tab = function (n) { const sh = ss.getSheetByName(n); if (!sh || sh.getLastRow() < 2) return []; const v = sh.getDataRange().getValues(), H = v[0].map(String); return v.slice(1).map(function (r) { const o = {}; H.forEach(function (h, i) { o[h] = r[i] === null || r[i] === undefined ? '' : String(r[i]); }); return o; }); };
    const nb = function (s) { s = String(s || '').trim(); if (!s) return 0; return Number(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : s) || 0; };
    const sug = {}, est = {};
    tab('SugestaoCompra').forEach(function (x) { if (x.Posto === tp && nb(x.Qtd) > 0) sug[x.Codigo] = { q: nb(x.Qtd), obs: x.Obs, por: x.PorNome || x.Por, em: x.Em, n: x.Nome }; });
    tab('Produtos').forEach(function (x) { if (x.Posto === tp && x.Codigo) est[x.Codigo] = nb(x.Estoque); });
    return { posto: tp, sug: sug, est: est, planilha: ss.getName() };
  } catch (e) { return { erro: String(e.message || e) }; }
}
function postoTroca_(ss, posto) {
  const sh = ss.getSheetByName('Postos'); if (!sh || sh.getLastRow() < 2) return posto;
  const v = sh.getDataRange().getValues(), H = v[0].map(String), iC = H.indexOf('Codigo'), iP = H.indexOf('CodigoPosto'), iA = H.indexOf('Ativo');
  const rows = v.slice(1); const r = rows.filter(function (x) { return iP >= 0 && String(x[iP]).trim() === String(posto); })[0]; if (r) return String(r[iC]);
  const at = rows.filter(function (x) { return iA < 0 || String(x[iA]) === 'SIM'; }); return at.length === 1 ? String(at[0][iC]) : String(posto);
}
/** Rodar 1x no editor: pede a autorização do Drive e cria a pasta. */
function autorizarCompras() { const f = pastaCompras_('teste'); Logger.log('Pasta de compras: ' + f.getParents().next().getUrl()); f.setTrashed(true); }
