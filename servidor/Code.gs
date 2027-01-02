/** Parciais de Venda – Servidor (Apps Script) · Postos Pichilau
 *  Conta apoio.escadabr · App: https://apoio-escada.github.io/parciais-venda/
 *  1ª vez: rodar configurar() no editor e autorizar. Depois Implantar › App da Web (Executar como: Eu · Acesso: Qualquer pessoa).
 */
const VERSAO='1.31.0'; // 02/01/2027: 1.31.0 perfil administrador por pessoa e por app, na Central de usuários; liga/desliga do botão Sair no topo. Antes: 01/01/2027: 1.29.0 login automático vindo do painel do Banho (luBanho), lista de nomes na tela de login (luNomes), cópia diária das planilhas (copiaDiaria_, pelo gatilho de 10 min) e sessão que vence sem uso (sesOn, sesDias). Antes: 29/12/2026: 1.28.0 leitura do Banho para o substituto da Conferência (sessão só de leitura). Antes: 29/12/2026: 1.27.1 ver ou não a venda dos colegas, por pessoa (verColegaSalvar; vale também no PDV Fechamento). Antes: 28/12/2026: 1.27.0 central de usuários: acesso de cada pessoa a cada app (acessoAppSalvar), vale na hora nas sessões abertas. Antes: 28/12/2026: 1.26.0 registros estSetor (saldo por setor) e transf (transferências); atualização automática dos apps (liga/desliga, horário e minutos vão junto com a cor). Antes: 26/12/2026: 1.25.0 senha inicial para quem ainda não tem (luInicial, troca obrigatória, vence em 7 dias). Antes: 1.24.0 chat com todas as pessoas (gerentes e outros postos), status online, leitura mais rápida; regra de acesso por pessoa (acessoPessoa); anexos dos relatórios (relAnexo). Antes: 1.23.0 tema (cor do app por pessoa; gerente liga ou desliga).  21/12/2026: 1.22.0 banhoOpnf (OPNF por caixa e abertura no horário, lido do Banho com a chave).  (1.21.1 parcial perto do horário conta)  aviso por e-mail de parcial de fechamento não enviada (alertaParciais, gatilho a cada 10 min; instalarAlertaParciais) e plano do líder de plantão (parcPlano). Antes: 1.20.1 20/12/2026: líder/gerente cola a chave do Banho enquanto não está ligado. 1.20.0: 19/12/2026: economia do app do Banho em Relatórios (banhoEconomia, banhoCfg; líder, gerente, auditoria e admin). Antes: 1.19.0 14/12/2026: registro chamado (ocorrências com foto, vídeo, áudio; qualquer login do posto atualiza). Antes: 1.18.0 14/12/2026: registros precoSug, presenca e msgLider (líder pode salvar). Antes: 13/12/2026: anotação só para uma pessoa (para) e anotação do app com situação (aberto, em análise, ajustado, concluído) e tempo. Antes: 12/12/2026: 12/12/2026: resposta em anotação compartilhada (regNotaResponder) e envio de processos para e-mails escolhidos (enviar com para). Antes: 11/12/2026: perfis auditoria e financeiro (login do escritório pelo e-mail), Recolha NF-e e Relatórios Pró-Frotas no login único
const ABAS={Chat:['Id','Posto','Conversa','De','DeNome','Texto','Img','Em'],Anexos:['Em','Posto','Quem','Papel','Tipo','Arquivo','Resumo'],Config:['Posto','JSON','PinHash','AtualizadoEm'],Parciais:['Id','Posto','Data','Hora','Tipo','Lider','JSON','Em'],Vendedores:['Id','Posto','Data','Hora','Tipo','Lider','JSON','Em'],Marcas:['Id','Posto','Data','JSON','Em'],Fotos:['Id','Img','Em'],Log:['Quando','Acao','Posto','Detalhe'],Usuarios:['Usuario','Posto','Nome','LiderId','Papel','SenhaHash','Ativo','Em','Codigo'],Mensagens:['Id','Posto','Quando','De','Para','Tipo','JSON','LidoPor'],Acessos:['Quando','Posto','Quem','Tipo','Alvo','Detalhe'],Contatos:['Id','Posto','JSON','Em']};
const PAPEIS=['lider','gerente','triagem','pista','auditoria','financeiro'];
const PR=()=>PropertiesService.getScriptProperties();
function ss_(){ const id=PR().getProperty('PLANILHA_ID'); if(id) return SpreadsheetApp.openById(id);
  const ss=SpreadsheetApp.create('Parciais de Venda – Controle'); PR().setProperty('PLANILHA_ID',ss.getId());
  Object.keys(ABAS).forEach((n,i)=>{ const sh=i===0?ss.getSheets()[0].setName(n):ss.insertSheet(n); sh.getRange('A:Z').setNumberFormat('@'); sh.getRange(1,1,1,ABAS[n].length).setValues([ABAS[n]]).setFontWeight('bold'); sh.setFrozenRows(1); });
  return ss; }
function aba_(n){ const ss=ss_(); let sh=ss.getSheetByName(n); if(!sh&&ABAS[n]){ sh=ss.insertSheet(n); sh.getRange('A:Z').setNumberFormat('@'); sh.getRange(1,1,1,ABAS[n].length).setValues([ABAS[n]]).setFontWeight('bold'); sh.setFrozenRows(1); } return sh; }
function agora_(){ return Utilities.formatDate(new Date(),'America/Recife','yyyy-MM-dd HH:mm:ss'); }
/** A planilha às vezes converte texto em Data (ex.: 2026-11-01, 23:59): volta para o texto que o app gravou. */
let TZ_=null; function tzP_(){ return TZ_||(TZ_=ss_().getSpreadsheetTimeZone()||'America/Recife'); }
function cel_(x){ if(!(x instanceof Date)) return x; if(isNaN(x.getTime())) return ''; if(x.getFullYear()<1901) return Utilities.formatDate(x,tzP_(),'HH:mm');
  const t=Utilities.formatDate(x,tzP_(),'yyyy-MM-dd HH:mm:ss'); return t.slice(11)==='00:00:00'?t.slice(0,10):t; }
function linhas_(n){ const v=aba_(n).getDataRange().getValues(); return v.slice(1).map(r=>r.map(cel_)); }
function achar_(n,id){ const sh=aba_(n), last=sh.getLastRow(); if(last<2) return 0; const ids=sh.getRange(2,1,last-1,1).getValues(); for(let i=0;i<ids.length;i++) if(String(ids[i][0])===id) return i+2; return 0; }
function upsert_(n,id,vals){ const sh=aba_(n), row=achar_(n,id); if(row) sh.getRange(row,1,1,vals.length).setValues([vals]); else sh.appendRow(vals); }
function apagar_(n,id){ const row=achar_(n,id); if(row) aba_(n).deleteRow(row); }
function hash_(s){ return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,'parciais|'+s,Utilities.Charset.UTF_8)); }
function erro_(m,code){ const e=new Error(m); e.code=code||''; return e; }
function log_(a,p,d){ try{ aba_('Log').appendRow([agora_(),a,String(p||''),String(d||'').slice(0,500)]); }catch(e){} }
function cfgs_(){ const o={}; linhas_('Config').forEach(r=>{ try{ o[String(r[0])]={cfg:JSON.parse(r[1]),pin:String(r[2]||'')}; }catch(e){} }); return o; }
function auth_(b){
  // 1.8.0: login único (código + senha) – ver LoginUnico. Sem PIN do posto e sem usuário/senha antigos.
  const p=luSessao_(b.tok); if(!p) throw erro_(b.tok?'Sua sessão terminou. Entre de novo.':'Faça o login.','auth');
  if(p.admin) return {admin:true,codigo:'admin',nome:'Administrador'};
  if(p.leitura==='banho'){ if(['banhoOpnf','banhoEconomia'].indexOf(b.action)<0) throw erro_('Sessão só para ler o Banho.','perm'); return {posto:String(p.posto),papel:'auditoria',nome:p.nome,codigo:p.codigo,funcao:''}; } // 1.28.0: a Conferência lê as fichas para o substituto
  const u=usuariosC_().filter(x=>x.ativo&&x.codigo&&x.codigo.toLowerCase()===String(p.codigo).toLowerCase())[0];
  if(luAdm_(p,'parciais')) return {admin:true,pessoal:true,posto:String(u?u.posto:p.posto),usuario:u?u.usuario:'',nome:u?u.nome:p.nome,lider:u?u.lider:'',papel:u?u.papel:'pista',codigo:p.codigo,funcao:p.funcao||''}; // 1.31.0: perfil administrador com o nome da própria pessoa
  if(u) return {posto:u.posto,usuario:u.usuario,nome:u.nome,lider:u.lider,papel:u.papel,codigo:p.codigo,funcao:p.funcao||''};
  return {posto:String(p.posto),papel:'pista',nome:p.nome,codigo:p.codigo,colLider:p.lider||'',funcao:p.funcao||''}; }
function pode_(a,posto){ if(!a.admin&&a.posto!==String(posto)) throw erro_('Sem acesso a este posto.','perm'); }
function admin_(a){ if(!a.admin) throw erro_('Só o administrador pode fazer isso.','perm'); }
function gerente_(a,posto){ if(a.admin) return; if(a.papel==='gerente'&&a.posto===String(posto)) return; throw erro_('Só o gerente ou o administrador pode fazer isso.','perm'); }
function quem_(a){ return a.admin&&!a.pessoal?'admin':a.usuario?a.usuario:a.codigo?('col:'+a.codigo):('pista '+a.posto); }
function usuarios_(posto){ return linhas_('Usuarios').filter(r=>!posto||String(r[1])===String(posto)).map(r=>({usuario:String(r[0]),posto:String(r[1]),nome:String(r[2]),lider:String(r[3]||''),papel:String(r[4]||'lider'),ativo:String(r[6])!=='NAO',codigo:String(r[8]||'')})); }
/** 1.24.0: lista de usuários guardada por 5 min (cada chamada do app lia a planilha); limpa ao salvar ou excluir usuário. */
function usuariosC_(){ const c=CacheService.getScriptCache(); try{ const t=c.get('usu_lista'); if(t) return JSON.parse(t); }catch(e){} const l=usuarios_(); try{ c.put('usu_lista',JSON.stringify(l),300); }catch(e){} return l; }
function usuariosLimpa_(){ try{ CacheService.getScriptCache().removeAll(['usu_lista','chat_pes']); }catch(e){} }
/** 1.24.0: regra própria da pessoa (Ajustes › APP em uso): "ver" não grava dados; anotações, pedidos e chat continuam. */
const ESCRITA_=['cfgSave','parcialSave','parcialDel','vendSave','marcar','usuarioSave','usuarioDel','loginExcluir','acessoAppSalvar','verColegaSalvar','contatoSave','contatoDel','fotoSave','tarefaStatus','comprasAnexar','comprasAnexoExcluir','comprasExcluir','comprasSalvar','estoqueImportar','estoqueResolver'];
function soVer_(a,b){ if(a.admin) return; const A=String(b.action||''), t=String(b.tipo||''); if(ESCRITA_.indexOf(A)<0&&!((A==='regSalvar'||A==='regApagar')&&['nota','pedidoApp'].indexOf(t)<0)) return;
  const r=(cfgPosto_(a.posto).acessoPessoa||{})[String(a.codigo||'').toLowerCase()]; if(!r||r.modo!=='ver') return;
  if(A==='regApagar'){ const row=achar_('Registros',String(b.id||'')); if(row&&['nota','pedidoApp'].indexOf(String(aba_('Registros').getRange(row,3).getValue()))>=0) return; }
  throw erro_('Seu acesso é só para visualizar. Fale com o gerente.','perm'); }
function paraMim_(a,para){ if(a.admin||a.papel==='gerente') return true; const p=String(para||'').split(','); if(p.indexOf('todos')>=0) return true;
  if(a.papel==='lider') return p.indexOf('lideres')>=0||p.indexOf('lider:'+a.lider)>=0; return p.indexOf(a.papel)>=0; }
function montar_(aba,postos,de,ate){ const o={};
  linhas_(aba).forEach(r=>{ const p=String(r[1]), d=String(r[2]); if(postos.indexOf(p)<0||d<de||d>ate) return; let j; try{ j=JSON.parse(r[6]); }catch(e){ return; }
    const k=p+'_'+d, doc=o[k]=o[k]||{posto:p,data:d,parciais:{},nomes:{},setores:{}}; doc.parciais[String(r[3]).replace(':','')]=j.p; Object.assign(doc.nomes,j.nomes||{}); Object.assign(doc.setores,j.setores||{}); });
  return Object.keys(o).map(k=>o[k]); }
function doGet(){ return out_({ok:true,app:'Parciais de Venda – Servidor',versao:VERSAO}); }
function doPost(e){ try{ const b=JSON.parse(e.postData.contents); if(b.action==='luBanho') return out_(luBanho_(b)); if(b.action==='luNomes') return out_(luNomes_(b)); const lu=luAcao_(b,'parciais'); if(lu) return out_(lu); const r=acao_(b); try{ anexoReg_(b); }catch(x){} return out_({ok:true,r:r}); }catch(err){ return out_({ok:false,erro:String(err.message||err),code:err.code||''}); } }
/* 1.11.0: histórico simples do Anexar (data/hora, quem, tipo, arquivo). Grava depois que a ação deu certo. */
const ANX_NOMES_={parcialSave:'Parcial',vendSave:'Relatório de vendedores',estoqueImportar:'Relatório de estoque',comprasAnexar:'Anexo de compra',regSalvar:'Registro'};
const REG_NOMES_={encerrante:'Encerrante 00h',recComb:'Recebimento de combustível',recProd:'Recebimento de produtos (NF-e)',contagem:'Contagem de estoque',tanques:'Tanques e bicos'};
function anexoReg_(b){ const A=b.action, a=b.__a; if(!a||!ANX_NOMES_[A]) return;
  let tipo=ANX_NOMES_[A], res='';
  if(A==='parcialSave'||A==='vendSave'){ const p=b.p||{}; tipo=A==='vendSave'?'Relatório de vendedores':(p.tipo==='fech'?'Parcial de fechamento':'Parcial de acompanhamento'); res=String(b.data||'')+' '+String(p.h||'')+((p.lider||{}).nome?' · '+p.lider.nome:''); }
  else if(A==='regSalvar'){ const t=String(b.tipo||''); if(!REG_NOMES_[t]) return; tipo=REG_NOMES_[t]; res=String((b.reg||{}).data||''); }
  else if(A==='estoqueImportar'){ res=String(b.origem||b.fonte||''); }
  const posto=String(b.posto||a.posto||'');
  aba_('Anexos').appendRow([agora_(),posto,String(a.nome||quem_(a)),String(a.admin?'admin':a.papel||''),tipo,String(b.arquivo||'').slice(0,120),res.slice(0,200)]); }
/* ===== 1.12.0: mural (feed) e chat único de todos os apps ===== */
function semAc_(t){ return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().trim(); }
function cfgPosto_(posto){ const c=cfgs_()[String(posto)]; return c?c.cfg:{}; }
/** Mural: admin, gerente, funções Promotor e RH, ou códigos que o gerente marcar (cfg.feedQuem). */
function podeFeed_(a,posto){ if(a.admin||a.papel==='gerente') return true; const f=semAc_(a.funcao); if(/PROMOTOR|^RH|RECURSOS HUMANOS/.test(f)) return true;
  return (cfgPosto_(posto).feedQuem||[]).map(String).indexOf(String(a.codigo||''))>=0; }
/** Conversas: g:geral, g:comanda, g:troca, g:frentistas (todos do posto) · g:lideres (gerente, líderes, triagem) · g:rh (gerente, RH e quem o gerente marcar) · d:<cod1>|<cod2> (conversa entre duas pessoas). */
function chatPode_(a,cfg,conv){ if(a.admin) return true; const eu=String(a.codigo||'').toLowerCase(), f=semAc_(a.funcao);
  if(conv.indexOf('d:')===0) return conv.slice(2).split('|').indexOf(eu)>=0;
  if(conv==='g:lideres') return a.papel==='gerente'||a.papel==='lider'||a.papel==='triagem'||/LIDER|GERENTE/.test(f);
  if(conv==='g:rh') return a.papel==='gerente'||/^RH|RECURSOS HUMANOS/.test(f)||(cfg.chatRH||[]).map(function(x){return String(x).toLowerCase();}).indexOf(eu)>=0;
  return ['g:geral','g:comanda','g:troca','g:frentistas'].indexOf(conv)>=0; }
/** 1.24.0: pessoas do chat = colaboradores ativos de todos os postos + usuários (gerentes não estão na escala). Só código, nome, função, posto e se já tem senha. */
function chatPessoasLista_(){ const c=CacheService.getScriptCache(); try{ const t=c.get('chat_pes'); if(t) return JSON.parse(t); }catch(e){}
  luInicialVence_(); const cf=luCfgs_(), sen={}, P=[], ps=[], v={}; luLer_('LoginSenhas').forEach(function(r){ sen[r.Codigo.toLowerCase()]=!!(r.Hash||r.Extra)&&r.Ativo!=='NAO'; });
  const pn={gerente:'Gerente',lider:'Líder',triagem:'Triagem',auditoria:'Auditoria',financeiro:'Financeiro',pista:'Pista'}, us=luUsuariosParciais_().filter(function(u){ return u.ativo&&u.codigo; }), pap={}; us.forEach(function(u){ pap[u.codigo.toLowerCase()]=u.papel; });
  const add=function(cod,nome,f,posto){ const k=String(cod||'').toLowerCase(); if(!/^[a-z0-9-]+$/.test(k)||v[k]) return; v[k]=1; P.push({c:String(cod),n:String(nome||''),f:f||'',p:String(posto),r:pap[k]||'',a:!!sen[k]}); };
  Object.keys(cf).forEach(function(p){ ps.push({posto:p,nome:cf[p].nome||p}); cf[p].colaboradores.forEach(function(k){ if(k.ativo) add(k.cod,k.nome,pap[String(k.cod).toLowerCase()]==='gerente'?(k.funcao||'Gerente'):k.funcao,p); }); });
  us.forEach(function(u){ add(u.codigo,u.nome,pn[u.papel]||'',u.posto); });
  const o={postos:ps,pessoas:P}; try{ const s=JSON.stringify(o); if(s.length<90000) c.put('chat_pes',s,300); }catch(e){} return o; }
/** Status: {código: [segundos desde a última chamada do app, segundos desde o último toque]}. Fica só no cache (1 h), não vai para a planilha. */
function chatOnline_(){ const L=chatPessoasLista_().pessoas.map(function(x){ return 'on_'+x.c.toLowerCase(); }).concat(['on_admin']), o={}, ag=Date.now(), c=CacheService.getScriptCache();
  for(let i=0;i<L.length;i+=500){ const m=c.getAll(L.slice(i,i+500)); Object.keys(m).forEach(function(k){ const x=String(m[k]).split('|'); o[k.slice(3)]=[Math.round((ag-Number(x[0]))/1000),Math.round((ag-Number(x[1]))/1000)]; }); } return o; }
function chatPessoas_(){ const l=chatPessoasLista_(); return {postos:l.postos,pessoas:l.pessoas,on:chatOnline_()}; }
function chatLer_(a,b){ if(b.at!==undefined&&isFinite(Number(b.at))){ const ag=Date.now(); try{ CacheService.getScriptCache().put('on_'+String(a.codigo||'admin').toLowerCase(),ag+'|'+(ag-Math.max(0,Number(b.at))*1000),3600); }catch(e){} }
  const r=chatLerMsgs_(a,b); if(b.on) r.on=chatOnline_(); return r; }
/** Conversa particular vale entre postos: a mensagem fica no posto de quem enviou e aparece para as duas pessoas. */
function chatMinha_(a,conv){ return conv.indexOf('d:')===0&&conv.slice(2).split('|').indexOf(String(a.codigo||'admin').toLowerCase())>=0; }
function chatLerMsgs_(a,b){ const posto=String(a.admin?(b.posto||''):a.posto); pode_(a,posto);
  const desde=String(b.desde||''), ck='chat_'+posto, ult=CacheService.getScriptCache().get(ck);
  if(desde&&ult&&ult<=desde) return {msgs:[],ult:ult};
  const sh=aba_('Chat'), n=sh.getLastRow(); if(n<2) return {msgs:[],ult:desde};
  const ini=Math.max(2,n-2999), cfg=cfgPosto_(posto), lim=desde||Utilities.formatDate(new Date(Date.now()-15*864e5),'America/Recife',"yyyy-MM-dd'T'HH:mm:ss.SSS");
  let ini2=ini; if(desde){ const h=sh.getRange(ini,8,n-ini+1,1).getValues(); let i=h.length; while(i>0&&String(h[i-1][0])>lim) i--; if(i>=h.length) return {msgs:[],ult:desde}; ini2=ini+i; } // 1.24.0: só lê as linhas novas (as fotos ficam na planilha e pesam)
  const v=sh.getRange(ini2,1,n-ini2+1,8).getValues(), ok={}, msgs=[]; let maior=desde;
  v.forEach(function(r){ const em=String(r[7]), c=String(r[2]); if((String(r[1])!==posto&&!chatMinha_(a,c))||em<=lim) return; if(em>maior) maior=em; if(!(c in ok)) ok[c]=chatPode_(a,cfg,c); if(!ok[c]) return;
    msgs.push({id:String(r[0]),c:c,de:String(r[3]),nome:String(r[4]),t:String(r[5]),img:String(r[6]||''),em:em}); });
  if(maior) CacheService.getScriptCache().put(ck,ult&&ult>maior?ult:maior,21600);
  return {msgs:msgs.slice(-1500),ult:maior,podeRH:chatPode_(a,cfg,'g:rh'),podeLid:chatPode_(a,cfg,'g:lideres')}; }
function chatEnviar_(a,b){ const posto=String(a.admin?(b.posto||''):a.posto); pode_(a,posto); const conv=String(b.c||''), cfg=cfgPosto_(posto);
  if(!/^(g:[a-z]+|d:[a-z0-9-]+\|[a-z0-9-]+)$/.test(conv)) throw erro_('Conversa inválida.');
  if(!chatPode_(a,cfg,conv)) throw erro_(conv==='g:rh'?'No grupo RH só falam o gerente, o RH e quem o gerente liberar.':'Sem acesso a esta conversa.','perm');
  const t=String(b.t||'').slice(0,2000), img=String(b.img||''); if(!t&&!img) throw erro_('Mensagem vazia.');
  if(img&&(img.length>48000||img.indexOf('data:image/')!==0)) throw erro_('Foto grande demais.');
  const em=Utilities.formatDate(new Date(),'America/Recife',"yyyy-MM-dd'T'HH:mm:ss.SSS"), id=Utilities.getUuid().slice(0,12);
  aba_('Chat').appendRow([id,posto,conv,String(a.codigo||'admin').toLowerCase(),String(a.nome||quem_(a)),t,img,em]);
  CacheService.getScriptCache().put('chat_'+posto,em,21600);
  if(conv.indexOf('d:')===0){ const ids=conv.slice(2).split('|'); chatPessoasLista_().pessoas.forEach(function(x){ if(x.p!==posto&&ids.indexOf(x.c.toLowerCase())>=0) CacheService.getScriptCache().put('chat_'+x.p,em,21600); }); }
  return {id:id,em:em}; }
/* ===== 1.13.0: tarefas/lembretes do gerente e apps visíveis por perfil ===== */
function perfilDe_(a){ if(a.admin||a.papel==='gerente') return ''; if(a.papel==='lider') return 'lider'; if(a.papel==='triagem') return 'triagem'; const f=semAc_(a.funcao); return f?'f:'+f:'pista'; }
function tarefaStatus_(a,b){ const posto=String(b.posto||a.posto||''); pode_(a,posto); const row=achar_('Registros',String(b.id||'')); if(!row) throw erro_('Tarefa não encontrada.');
  const sh=aba_('Registros'), r=sh.getRange(row,1,1,9).getValues()[0].map(cel_); if(String(r[1])!==posto||String(r[2])!=='tarefa') throw erro_('Sem acesso.','perm');
  let d={}; try{ d=JSON.parse(r[7]||'{}'); }catch(e){} const para=d.para||{}, eu=String(a.codigo||'').toLowerCase(), pf=perfilDe_(a);
  const ok=!pf||(para.cods||[]).map(function(x){return String(x).toLowerCase();}).indexOf(eu)>=0||(para.perfis||[]).indexOf(pf)>=0||(para.perfis||[]).indexOf('todos')>=0;
  if(!ok) throw erro_('Esta tarefa não é sua.','perm');
  if(b.status!=null) d.status=String(b.status).slice(0,40);
  d.hist=(d.hist||[]).concat([{em:agora_(),por:String(a.nome||quem_(a)),status:d.status||'',obs:String(b.obs||'').slice(0,500)}]).slice(-60);
  r[7]=JSON.stringify(d); sh.getRange(row,8).setValue(r[7]); return regPub_(r); }
/* 1.23.0: cor do app escolhida por cada pessoa (vale em todos os apps do login único). TEMA_ON='NAO' desliga para todos. */
function tema_(a,b){ const k='TEMA_'+String(a.codigo||(a.admin?'admin':'')).toLowerCase().replace(/[^a-z0-9._@-]/g,'').slice(0,60), P=PR(); if(k==='TEMA_') throw erro_('Sem código.','perm');
  if(typeof b.on==='boolean'){ if(!(a.admin||a.papel==='gerente')) throw erro_('Só o gerente ou o administrador.','perm'); P.setProperty('TEMA_ON',b.on?'SIM':'NAO'); log_('tema_'+(b.on?'ligado':'desligado'),'',quem_(a)); }
  let t={}; try{ t=JSON.parse(P.getProperty(k)||'{}'); }catch(e){}
  if(b.cor!==undefined||b.visto){ if(b.cor!==undefined){ const c=b.cor, h=c&&Number(c.h), s=c&&Number(c.s); t.cor=c&&isFinite(h)&&isFinite(s)?{h:Math.max(0,Math.min(360,Math.round(h))),s:Math.max(0,Math.min(1,s))}:null; } if(b.visto) t.visto=true; P.setProperty(k,JSON.stringify(t)); }
  const R=cfgPosto_(a.posto).rec||{};
  return {on:P.getProperty('TEMA_ON')!=='NAO',cor:t.cor||null,visto:!!t.visto,atu:{on:R.atuOn!==false,hora:String(R.atuHora||'04'),min:Number(R.atuMin)||3,sair:R.sairTopo!==false}}; }
function appsVis_(a){ const cf=a.admin?{}:cfgPosto_(a.posto), cod=String(a.codigo||'').toLowerCase(), ap=(cf.acessoPessoa||{})[cod], pf=perfilDe_(a); let l; if(ap&&Array.isArray(ap.apps)) l=ap.apps; else if(!pf) return []; else { const O=cf.appsOcultos||{}; l=O[pf]||O.pista||[]; }
  const lib=(cf.rec&&cf.rec.central===false)?{}:((cf.acessoApps||{})[cod]||{}); return l.map(String).filter(function(id){ return !lib[id==='pdvfechamento'?'pdv':id]; }); } // 1.27.0: app liberado na central aparece no menu
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function acao_(b){ const A=b.action;
  const a=auth_(b); b.__a=a; soVer_(a,b);
  if(String(A).indexOf('compras')===0) return compras_(A,b,a);
  if(String(A).indexOf('reg')===0) return reg_(A,b,a);
  if(String(A).indexOf('estoque')===0) return estoque_(A,b,a);
  if(A==='adminEmail'){ admin_(a); if(b.email) PR().setProperty('ADMIN_EMAIL',String(b.email).trim()); return PR().getProperty('ADMIN_EMAIL')||'apoio.escada@pichilau.com.br'; }
  if(A==='trocarSenha'){ admin_(a); if(String(b.nova||'').length<6) throw erro_('A senha precisa ter 6 caracteres ou mais.'); PR().setProperty('ADMIN_HASH',hash_(b.nova)); log_('senha_trocada','',''); return true; }
  if(A==='login') return a;
  if(A==='chatLer') return chatLer_(a,b);
  if(A==='chatPessoas') return chatPessoas_();
  if(A==='tarefaStatus') return tarefaStatus_(a,b);
  if(A==='appsVis') return appsVis_(a);
  if(A==='tema') return tema_(a,b);
  if(A==='copiaSit'){ gerente_(a,b.posto); return copiaSit_(b); } // 1.29.0
  if(A==='banhoEconomia') return banhoEconomia_(a,b);
  if(A==='banhoOpnf'){ if(!(a.admin||a.papel==='gerente'||a.papel==='auditoria'||a.papel==='financeiro')) throw erro_('Só gerente, auditoria ou administrador.','perm'); return banhoExt_('opnf_externa',b); } // 1.22.0
  if(A==='banhoCfg') return banhoCfg_(a,b);
  if(A==='parcPlano'){ pode_(a,b.posto); const L=(b.plano||[]).filter(function(x){ return x&&/^\d{4}-\d{2}-\d{2}$/.test(String(x.d)); }).slice(0,30).map(function(x){ return {d:String(x.d),t:+x.t,h:String(x.h||''),lider:String(x.lider||'').slice(0,60)}; });
    const k='PLANO_PARC_'+String(b.posto); let ant=[]; try{ ant=JSON.parse(PR().getProperty(k)||'[]'); }catch(e){} const hoje=Utilities.formatDate(new Date(),'America/Recife','yyyy-MM-dd'), lim=Utilities.formatDate(new Date(Date.now()-3*864e5),'America/Recife','yyyy-MM-dd');
    const novo=ant.filter(function(x){ return x.d>=lim&&!L.some(function(y){ return y.d===x.d&&y.t===x.t; }); }).concat(L); PR().setProperty(k,JSON.stringify(novo)); return {ok:true,n:L.length,hoje:hoje}; }
  if(A==='chatEnviar') return chatEnviar_(a,b);
  if(A==='anexos'){ pode_(a,b.posto); const L=linhas_('Anexos').filter(function(r){ return String(r[1])===String(b.posto); }).slice(-(Math.min(Number(b.max)||20,100))).reverse();
    return L.map(function(r){ return {em:String(r[0]),quem:String(r[2]),papel:String(r[3]),tipo:String(r[4]),arquivo:String(r[5]),resumo:String(r[6])}; }); }
  if(A==='cfgs'){ const all=cfgs_(), o={}; Object.keys(all).forEach(k=>{ if(a.admin||k===a.posto){ const c=all[k].cfg; c.temPin=!!all[k].pin; c.temTeams=!!PR().getProperty('TEAMS_'+k); o[k]=c; } }); return o; }
  if(A==='planilhaBaixar'){ gerente_(a,b.posto); return planilhaBaixar_(String(b.url||'')); }
  const lock=LockService.getScriptLock(); lock.waitLock(20000);
  try{
    if(A==='cfgSave'){ const c=b.cfg, k=String(c.codigo); gerente_(a,k); if(!a.admin&&(b.pin||!cfgs_()[k])) throw erro_('Só o administrador cria posto ou troca o PIN.','perm'); delete c.temPin; delete c.temTeams; const old=cfgs_()[k]; if(old&&old.cfg.acessoApps) c.acessoApps=old.cfg.acessoApps; else delete c.acessoApps; if(old&&old.cfg.verColega) c.verColega=old.cfg.verColega; else delete c.verColega; const cenMudou=!!old&&((old.cfg.rec||{}).central===false)!==((c.rec||{}).central===false);
      const pin=b.pin?hash_(String(b.pin)):(old?old.pin:''); if(b.teams) PR().setProperty('TEAMS_'+k,String(b.teams));
      upsert_('Config',k,[k,JSON.stringify(c),pin,agora_()]); log_('cfgSave',k,b.pin?'PIN alterado':''); try{ luLimparInativos_(); usuariosLimpa_(); if(cenMudou) luAtualizaSessoes_(Object.keys(c.acessoApps||{})); }catch(e){} return true; }
    if(A==='dias'||A==='vends'){ const ps=(b.postos||[]).map(String).filter(p=>a.admin||p===a.posto); const L=montar_(A==='dias'?'Parciais':'Vendedores',ps,String(b.de),String(b.ate)); return A==='vends'&&semColega_(a)?soMinhas_(L,a.codigo):L; }
    if(A==='parcialSave'||A==='vendSave'){ pode_(a,b.posto); const aba=A==='parcialSave'?'Parciais':'Vendedores', p=b.p, id=b.posto+'_'+b.data+'_'+String(p.h).replace(':','');
      upsert_(aba,id,[id,String(b.posto),String(b.data),String(p.h),String(p.tipo),(p.lider||{}).nome||'',JSON.stringify({p:p,nomes:b.nomes||{},setores:b.setores||{}}),agora_()]);
      if(A==='parcialSave'){ try{ estoqueAutoParcial_(b); }catch(e){ log_('estoqueAuto',b.posto,e.message); } }
      if(A==='vendSave'){ try{ estoqueAutoVend_(b); }catch(e){ log_('estoqueAutoVend',b.posto,e.message); } }
      return montar_(aba,[String(b.posto)],String(b.data),String(b.data))[0]; }
    if(A==='parcialDel'){ admin_(a); apagar_('Parciais',b.posto+'_'+b.data+'_'+b.key); log_('parcialDel',b.posto,b.data+' '+b.key); return montar_('Parciais',[String(b.posto)],String(b.data),String(b.data))[0]||null; }
    if(A==='marcas'){ pode_(a,b.posto); const row=achar_('Marcas',b.posto+'_'+b.data); if(!row) return {}; try{ return JSON.parse(aba_('Marcas').getRange(row,4).getValue()); }catch(e){ return {}; } }
    if(A==='marcar'){ pode_(a,b.posto); const id=b.posto+'_'+b.data, row=achar_('Marcas',id); let m={}; if(row){ try{ m=JSON.parse(aba_('Marcas').getRange(row,4).getValue()); }catch(e){} }
      if(b.v) m[b.k]=b.v; else delete m[b.k]; upsert_('Marcas',id,[id,String(b.posto),String(b.data),JSON.stringify(m),agora_()]); return true; }
    if(A==='foto'){ pode_(a,b.posto); const row=achar_('Fotos',b.id); return row?String(aba_('Fotos').getRange(row,2).getValue()):null; }
    if(A==='fotoSave'){ admin_(a); if(b.img) upsert_('Fotos',b.id,[b.id,b.img,agora_()]); else apagar_('Fotos',b.id); return true; }
    if(A==='enviar'){ pode_(a,b.posto); return enviar_(b); }
    if(A==='usuarios'){ gerente_(a,b.posto); return usuarios_(b.posto); }
    if(A==='logins'){ gerente_(a,b.posto); return loginsPosto_(String(b.posto)); }
    if(A==='verColegaSalvar'){ gerente_(a,b.posto); return verColegaSalvar_(a,b); } // 1.27.1
    if(A==='acessoAppSalvar'){ gerente_(a,b.posto); return acessoAppSalvar_(a,b); } // 1.27.0
    if(A==='loginExcluir'){ gerente_(a,b.posto); return loginExcluir_(String(b.posto),String(b.codigo||'')); }
    if(A==='usuarioSave'){ gerente_(a,b.posto); const u=String(b.usuario||'').trim().toLowerCase(); if(!/^[a-z0-9._@-]{3,80}$/.test(u)) throw erro_('Usuário: 3 a 80 letras ou números, sem espaço (pode ser o e-mail).');
      if(PAPEIS.indexOf(b.papel)<0) throw erro_('Papel inválido.'); const row=achar_('Usuarios',u); let old=row?aba_('Usuarios').getRange(row,1,1,9).getValues()[0]:null;
      if(old&&String(old[1])!==String(b.posto)&&!a.admin) throw erro_('Este usuário já existe em outro posto.');  if(b.senhaNova&&String(b.senhaNova).length<6) throw erro_('A senha precisa ter 6 caracteres ou mais.');
      const h=b.senhaNova?hash_('u|'+u+'|'+b.senhaNova):String(old?old[5]:''); upsert_('Usuarios',u,[u,String(b.posto),String(b.nome||''),String(b.lider||''),b.papel,h,b.ativo===false?'NAO':'SIM',agora_(),String(b.codigo!==undefined?b.codigo:(old&&old[8])||'').trim()]); usuariosLimpa_(); log_('usuarioSave',b.posto,u+(b.senhaNova?' (senha definida)':'')); return usuarios_(b.posto); }
    if(A==='usuarioDel'){ gerente_(a,b.posto); const row=achar_('Usuarios',String(b.usuario)); if(row&&String(aba_('Usuarios').getRange(row,2).getValue())===String(b.posto)) aba_('Usuarios').deleteRow(row); usuariosLimpa_(); log_('usuarioDel',b.posto,b.usuario); return usuarios_(b.posto); }
    if(A==='minhaSenha'){ if(!a.usuario) throw erro_('Entre com seu usuário para trocar a senha.'); if(String(b.nova||'').length<6) throw erro_('A senha precisa ter 6 caracteres ou mais.');
      const row=achar_('Usuarios',a.usuario); aba_('Usuarios').getRange(row,6).setValue(hash_('u|'+a.usuario+'|'+b.nova)); log_('minhaSenha',a.posto,a.usuario); return true; }
    if(A==='acesso'){ pode_(a,b.posto); aba_('Acessos').appendRow([agora_(),String(b.posto),quem_(a),String(b.tipo||'link').slice(0,20),String(b.alvo||'').slice(0,120),String(b.detalhe||'').slice(0,200)]); return true; }
    if(A==='acessos'){ gerente_(a,b.posto); const de=String(b.de||'')+' 00:00:00', ate=String(b.ate||'9999')+' 23:59:59'; return linhas_('Acessos').filter(r=>String(r[1])===String(b.posto)&&String(r[0])>=de&&String(r[0])<=ate).map(r=>({q:String(r[0]),quem:String(r[2]),tipo:String(r[3]),alvo:String(r[4]),det:String(r[5])})); }
    if(A==='contatos'){ pode_(a,b.posto); return linhas_('Contatos').filter(r=>String(r[1])===String(b.posto)).map(r=>{ try{ const j=JSON.parse(r[2]); j.id=String(r[0]); return j; }catch(e){ return null; } }).filter(Boolean); }
    if(A==='contatoSave'){ gerente_(a,b.posto); const c=b.c||{}, id=c.id||Utilities.getUuid().slice(0,8); delete c.id; upsert_('Contatos',id,[id,String(b.posto),JSON.stringify(c),agora_()]); log_('contatoSave',b.posto,id); return id; }
    if(A==='contatoDel'){ gerente_(a,b.posto); apagar_('Contatos',String(b.id)); log_('contatoDel',b.posto,b.id); return true; }
    if(A==='msgEnviar'){ pode_(a,b.posto); const m=b.m||{}, id=Utilities.getUuid().slice(0,10), para=(m.para||[]).map(String).join(','); if(!para) throw erro_('Escolha para quem enviar.');
      const de=a.nome||quem_(a), reg={assunto:String(m.assunto||'').slice(0,150),texto:String(m.texto||'').slice(0,4000),campos:m.campos||{},fotos:(m.fotos||[]).length};
      aba_('Mensagens').appendRow([id,String(b.posto),agora_(),de,para,String(m.tipo||'livre'),JSON.stringify(reg),quem_(a)]); const env=encaminhar_(b.posto,m,de); log_('msgEnviar',b.posto,id+' '+JSON.stringify(env)); return {id:id,env:env}; }
    if(A==='msgs'){ pode_(a,b.posto); const desde=String(b.desde||'0'), eu=quem_(a); return linhas_('Mensagens').filter(r=>String(r[1])===String(b.posto)&&String(r[2])>=desde&&paraMim_(a,r[4])).slice(-200).map(r=>{ let j={}; try{ j=JSON.parse(r[6]); }catch(e){}
      return {id:String(r[0]),q:String(r[2]),de:String(r[3]),para:String(r[4]),tipo:String(r[5]),assunto:j.assunto,texto:j.texto,campos:j.campos,fotos:j.fotos,lido:String(r[7]||'').split(',').indexOf(eu)>=0}; }); }
    if(A==='msgLer'){ pode_(a,b.posto); const sh=aba_('Mensagens'), eu=quem_(a); (b.ids||[]).forEach(id=>{ const row=achar_('Mensagens',String(id)); if(!row) return; const l=String(sh.getRange(row,8).getValue()||'').split(',').filter(String); if(l.indexOf(eu)<0){ l.push(eu); sh.getRange(row,8).setValue(l.join(',')); } }); return true; }
  } finally { lock.releaseLock(); }
  throw erro_('Ação desconhecida: '+A); }
function enviar_(b){ const c=cfgs_()[String(b.posto)], res={email:false,teams:false}; const lista=String(b.para||'').split(/[;,\s]+/).filter(function(x){ return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x); }).slice(0,10); const para=lista.length?lista.join(','):(c&&c.cfg.emailPista);
  if(para){ const blob=Utilities.newBlob(Utilities.base64Decode(b.png),'image/png',b.nome||'parcial.png');
    MailApp.sendEmail({to:para,subject:b.assunto||'Parcial de venda',body:(b.texto||'')+'\n\nEnviado pelo app Parciais de Venda.',attachments:[blob]}); res.email=true; }
  const wh=lista.length&&!b.teams?'':PR().getProperty('TEAMS_'+b.posto);
  if(wh){ const card={type:'message',attachments:[{contentType:'application/vnd.microsoft.card.adaptive',content:{type:'AdaptiveCard',version:'1.4',$schema:'http://adaptivecards.io/schemas/adaptive-card.json',body:String(b.texto||'').split('\n').filter(String).map((t,i)=>({type:'TextBlock',text:t.replace(/\*/g,''),wrap:true,weight:i===0?'Bolder':'Default',spacing:'None'}))}}]};
    const r=UrlFetchApp.fetch(wh,{method:'post',contentType:'application/json',payload:JSON.stringify(card),muteHttpExceptions:true}); res.teams=r.getResponseCode()<300; }
  log_('enviar',b.posto,JSON.stringify(res)); return res; }
function encaminhar_(posto,m,de){ const c=cfgs_()[String(posto)], cfg=c?c.cfg:{}, D=cfg.destinos||{}, res={email:[],teams:false}; const para=(m.para||[]).map(String);
  const nomes={gerente:'Gerente',pista:'Pista',triagem:'Triagem',lideres:'Líderes',todos:'Todos'}; const rot=para.map(p=>nomes[p]||p).join(', ');
  const linhas=[(m.assunto||'Mensagem')+' – '+(cfg.nome||posto),'De: '+de+' · Para: '+rot]; Object.keys(m.campos||{}).forEach(k=>{ if(m.campos[k]) linhas.push(k+': '+m.campos[k]); }); if(m.texto) linhas.push('',String(m.texto));
  const corpo=linhas.join('\n'); const fotos=(m.fotos||[]).slice(0,5).map((f,i)=>Utilities.newBlob(Utilities.base64Decode(String(f).replace(/^data:image\/\w+;base64,/,'')),'image/jpeg','foto'+(i+1)+'.jpg'));
  const emails=[]; para.forEach(p=>{ const e=p==='todos'?Object.keys(D).map(k=>D[k]&&D[k].email):[D[p]&&D[p].email]; e.forEach(x=>{ String(x||'').split(/[;,\s]+/).filter(y=>/@/.test(y)).forEach(y=>{ if(emails.indexOf(y)<0) emails.push(y); }); }); });
  if(para.indexOf('pista')>=0&&cfg.emailPista&&emails.indexOf(cfg.emailPista)<0&&!(D.pista&&D.pista.email)) emails.push(cfg.emailPista);
  if(emails.length){ try{ MailApp.sendEmail({to:emails.join(','),subject:(m.assunto||'Mensagem')+' – '+(cfg.nome||posto),body:corpo+'\n\nEnviado pelo app Parciais de Venda.',attachments:fotos}); res.email=emails.map(x=>x.replace(/^(.{2}).*(@.*)$/,'$1***$2')); }catch(e){ res.erroEmail=String(e.message||e); } }
  const wh=PR().getProperty('TEAMS_'+posto); if(wh&&m.teams){ const card={type:'message',attachments:[{contentType:'application/vnd.microsoft.card.adaptive',content:{type:'AdaptiveCard',version:'1.4',$schema:'http://adaptivecards.io/schemas/adaptive-card.json',body:corpo.split('\n').filter(String).map((t,i)=>({type:'TextBlock',text:t,wrap:true,weight:i===0?'Bolder':'Default',spacing:'None'})).concat(fotos.length?[{type:'TextBlock',text:fotos.length+' foto(s) enviada(s) por e-mail.',isSubtle:true,wrap:true}]:[])}}]};
    const r=UrlFetchApp.fetch(wh,{method:'post',contentType:'application/json',payload:JSON.stringify(card),muteHttpExceptions:true}); res.teams=r.getResponseCode()<300; }
  return res; }
/** Rodar 1x no editor: cria a planilha e pede as autorizações (planilha, e-mail, internet). */
/** Rodar UMA vez pelo editor (dez/2026, posto 16): corrige as escalas do mês e liga a venda do líder pelo horário.
 *  Equipe Tiago e Maurício = dias ímpares; equipe Jackson e Antônio = dias pares. Triagem 07:00–19:00 (12x36).
 *  Só mexe nos códigos abaixo; o resto fica como está. Grava a mudança no Log. */
function ajustarEscalasDez2026(){
  const POSTO='16', DESDE='2026-12-01', IMPAR={desde:DESDE,tipo:'12x36',base:'2026-12-01',par:'impar'}, PAR={desde:DESDE,tipo:'12x36',base:'2026-12-02',par:'par'};
  const IMP=['10489','3089','3096','3119','3121','3139','23900','27135','3114','3108','13288'];
  const MUD={'9189':{esc:PAR,ini:'06:00',fim:'18:00'},'30208':{esc:IMPAR,ini:'07:00',fim:'19:00',funcao:'Triagem'},'24388':{esc:PAR,ini:'07:00',fim:'19:00',funcao:'Triagem'}};
  IMP.forEach(c=>MUD[c]=MUD[c]||{esc:IMPAR});
  const HOR={jgqkpgn:['06:00','18:00'],wsle6rd:['06:00','18:00'],nrudw8u:['18:00','06:00'],'5chrtvl':['18:00','06:00']};
  const c=cfgs_()[POSTO]; if(!c) throw new Error('Posto não encontrado');
  const cfg=c.cfg, feito=[];
  (cfg.colaboradores||[]).forEach(k=>{ const m=MUD[String(k.cod)]; if(!m) return;
    k.escalas=(k.escalas||[]).filter(e=>(e.desde||'')<DESDE).concat([m.esc]); k.escala='';
    if(m.ini){ k.ini=m.ini; k.fim=m.fim; } if(m.funcao) k.funcao=m.funcao; feito.push(k.cod+':'+m.esc.par); });
  (cfg.lideres||[]).forEach(l=>{ const h=HOR[l.id]; if(h){ l.ini=h[0]; l.fim=h[1]; feito.push('lider '+l.id+' '+h.join('-')); } });
  cfg.vendaPorHorario=true;
  upsert_('Config',POSTO,[POSTO,JSON.stringify(cfg),c.pin,agora_()]);
  log_('ajustarEscalasDez2026',POSTO,feito.join(', '));
  Logger.log('Feito: '+feito.length+' ajustes. '+feito.join(', '));
}
/* 1.21.0: aviso por e-mail – parcial de FECHAMENTO não enviada até N min (Ajustes › alertaParcial) depois do horário.
   Rode instalarAlertaParciais() uma vez no editor (pede autorização para o gatilho). Confere a cada 10 min; cada horário avisa uma vez só. */
function instalarAlertaParciais(){ ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction()==='alertaParciais') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('alertaParciais').timeBased().everyMinutes(10).create(); return 'Gatilho criado: alertaParciais a cada 10 min'; }
function alertaParciais(){ try{ copiaDiaria_(); }catch(e){ log_('copia_erro','',e.message); } const TZ='America/Recife', agora=new Date(), C=cfgs_(), pr=PR(); let rows=null;
  Object.keys(C).forEach(function(posto){ const cfg=C[posto].cfg||{}, al=cfg.alertaParcial||{}; if(!al.on) return; const para=String(al.para||cfg.emailPista||'').trim(); if(!para) return; const tol=Math.max(5,+al.min||10), F=cfg.fechamentos||[]; if(!F.length) return;
    let plano=[]; try{ plano=JSON.parse(pr.getProperty('PLANO_PARC_'+posto)||'[]'); }catch(e){}
    [-1,0].forEach(function(dd){ const d=Utilities.formatDate(new Date(agora.getTime()+dd*864e5),TZ,'yyyy-MM-dd');
      F.forEach(function(h,t){ const hh=t===F.length-1?'23:59':String(h); const lim=Utilities.parseDate(d+' '+hh+':00',TZ,'yyyy-MM-dd HH:mm:ss'); const ate=new Date(lim.getTime()+tol*60000);
        if(agora<ate||agora-ate>6*3600000) return; const kk='ALP_'+posto+'_'+d+'_'+t; if(pr.getProperty(kk)) return;
        rows=rows||linhas_('Parciais'); const hm=t===F.length-1?1439:(+hh.slice(0,2))*60+(+hh.slice(3,5)); const feita=rows.some(function(r){ if(String(r[1])!==posto||String(r[2])!==d) return false; const hr=String(r[3]||''), x=(+hr.slice(0,2))*60+(+hr.slice(3,5)); if(isNaN(x)) return false; return t===F.length-1?x>=1395:Math.abs(x-hm)<=45; }); /* 1.21.1: vale parcial com hora perto do horário (±45 min), qualquer tipo/turno */
        pr.setProperty(kk,'1'); if(feita) return; const pl=plano.filter(function(x){ return x.d===d&&+x.t===t; })[0], lid=pl&&pl.lider?pl.lider:'líder de plantão';
        const hv=hh==='23:59'?'00:00 (fim do dia '+d.slice(8,10)+'/'+d.slice(5,7)+')':hh;
        try{ MailApp.sendEmail({to:para,subject:'⚠ Parcial das '+hv.slice(0,5)+' não enviada – '+lid+' – '+(cfg.nome||posto),body:'A parcial de fechamento das '+hv+' do dia '+d.slice(8,10)+'/'+d.slice(5,7)+' ainda não foi enviada no app Parciais de Venda ('+tol+' min depois do horário).\n\nLíder de plantão: '+lid+'\nPosto: '+posto+' - '+(cfg.nome||'')+'\n\nEnvie em: https://apoio-escada.github.io/parciais-venda/#enviar\n\nAviso automático do app Parciais de Venda.'}); log_('alerta_parcial',posto,d+' '+hh+' '+lid+' -> '+para); }catch(e){ log_('alerta_parcial_erro',posto,String(e)); } }); }); });
  /* limpa marcas antigas */ const lim=Utilities.formatDate(new Date(agora.getTime()-5*864e5),TZ,'yyyy-MM-dd'); Object.keys(pr.getProperties()).forEach(function(k){ const m=k.match(/^ALP_[^_]+_(\d{4}-\d{2}-\d{2})_/); if(m&&m[1]<lim) pr.deleteProperty(k); }); }
/* ===== 1.29.0: entrar nos apps pelo painel do Banho, sem digitar a senha de novo =====
   O navegador manda só a sessão do Banho. Este servidor pergunta ao servidor do Banho (com a chave que só os dois têm) de quem ela é e abre a sessão dessa pessoa.
   Só vale para quem usa PIN (caixa, frentista, trocador). Líder, gerente e administrador continuam digitando a senha. */
function recPosto16_(k){ const C=cfgs_(), c=C['16']||C[Object.keys(C)[0]]; return !(c&&c.cfg.rec&&c.cfg.rec[k]===false); }
function nomesLU_(s){ return semAc_(s).split(/[^A-Z0-9]+/).filter(function(x){ return x.length>2; }); }
function mesmaPessoa_(a,b){ const x=nomesLU_(a), y=nomesLU_(b); return x.length>1&&y.length>1&&x[0]===y[0]&&x.slice(1).some(function(z){ return y.slice(1).indexOf(z)>=0; }); }
function luBanho_(b){ try{
  if(!recPosto16_('banhoLogin')) return {erro:'DESLIGADO',msg:'O login automático pelo Banho está desligado em Parciais › Ajustes › Recursos.'};
  const ses=String(b.sessao||''); if(!/^[0-9a-f]{30,60}$/i.test(ses)) return {erro:'Sessão do Banho inválida.'};
  const k=PR().getProperty('BANHO_CHAVE'), u=banhoUrl_(); if(!k||!u) return {erro:'CHAVE',msg:'O Parciais ainda não está ligado ao Banho.'};
  let j=null; try{ j=JSON.parse(UrlFetchApp.fetch(u,{method:'post',contentType:'text/plain',payload:JSON.stringify({acao:'quem_externa',chave:k,sessao:ses}),muteHttpExceptions:true,followRedirects:true}).getContentText()); }catch(e){ return {erro:'O servidor do Banho não respondeu.'}; }
  if(!j||!j.ok) return {erro:(j&&j.erro)||'O Banho não reconheceu a sessão.'};
  let cod=String(j.cod||'').trim(); if(!cod){ const C=luCfgs_(), L=[]; Object.keys(C).forEach(function(p){ C[p].colaboradores.forEach(function(x){ if(x.ativo&&x.cod&&/CAIXA/.test(semAc_(x.funcao))&&mesmaPessoa_(x.nome,j.nome)) L.push(x.cod); }); }); if(L.length===1) cod=L[0]; }
  if(!cod) return {erro:'SEM_CODIGO',msg:'Falta o código do funcionário no cadastro do Banho.'};
  const p=luPessoa_(cod); if(!p) return {erro:'Código '+cod+' não encontrado ou inativo no Parciais.'}; if(p.admin||p.tipo!=='pin') return {erro:'SENHA',msg:'Este acesso precisa da senha.'};
  const r=luLinhaSenha_(p.codigo,false); if(r&&r.Ativo==='NAO') return {erro:'Acesso bloqueado. Fale com o gerente.'};
  const tok=luTrava_(function(){ return luCriarSessao_(p,'banho','Painel do Banho'); }); log_('luBanho',p.posto,p.codigo); return {ok:true,tok:tok,pessoa:p};
 }catch(e){ return {erro:'Erro no login pelo Banho: '+String(e&&e.message||e).slice(0,120)}; } }
/** Tela de login: acha a pessoa pelo começo do código (2 números) ou do nome (3 letras). Devolve no máximo 6, só código e dois nomes; limite de buscas por minuto. */
function luNomes_(b){ if(!recPosto16_('logNomes')) return {ok:true,lista:[]}; const q=semAc_(b.q).slice(0,30), num=/^\d+$/.test(q); if(q.length<(num?2:3)) return {ok:true,lista:[]};
  const c=CacheService.getScriptCache(), k='lunomes_'+Math.floor(Date.now()/60000), n=Number(c.get(k)||0); if(n>150) return {ok:true,lista:[]}; c.put(k,String(n+1),120);
  const C=luCfgs_(), V={}, L=[], add=function(cod,nome){ cod=String(cod||''); if(!cod||/@/.test(cod)||V[cod.toLowerCase()]) return; const s=semAc_(nome); if(num?cod.indexOf(q)!==0:!s.split(/\s+/).some(function(x){ return x.indexOf(q)===0; })&&s.indexOf(q)!==0) return; V[cod.toLowerCase()]=1; L.push({c:cod,n:s.split(/\s+/).filter(function(x){ return x.length>2; }).slice(0,2).join(' ')}); };
  Object.keys(C).forEach(function(p){ C[p].colaboradores.forEach(function(x){ if(x.ativo) add(x.cod,x.nome); }); }); luUsuariosParciais_().forEach(function(u){ if(u.ativo) add(u.codigo,u.nome); });
  return {ok:true,lista:L.sort(function(a,z){ return a.n<z.n?-1:1; }).slice(0,6)}; }
/* ===== 1.29.0: cópia diária das planilhas dos apps =====
   Roda dentro do gatilho de 10 min (alertaParciais), da hora marcada (cfg.rec.copHora) até 4 h depois, uma planilha por vez. Guarda as últimas 14 de cada uma na pasta
   privada "Mais Pichilau – Cópias de segurança". Só apaga o que a própria rotina criou (lista em COPIAS, com conferência da pasta). Se falhar, avisa por e-mail uma vez por dia. */
const COPIA_PASTA_='Mais Pichilau – Cópias de segurança', COPIA_N_=14;
function copiaCfg_(){ const C=cfgs_(), k=C['16']?'16':Object.keys(C)[0], c=k?C[k].cfg:{}, R=c.rec||{}, D=c.destinos||{}; return {on:R.copOn!==false,hora:Math.min(19,Math.max(0,parseInt(R.copHora===undefined?'02':R.copHora,10)||0)),para:String(R.copPara||'').trim()||String((c.emailCodigos||{}).senha||'').trim()||'apoio.escada@pichilau.com.br'}; }
function copiaPasta_(){ const id=PR().getProperty('COPIA_PASTA_ID'); if(id){ try{ const f=DriveApp.getFolderById(id); if(!f.isTrashed()) return f; }catch(e){} } const f=DriveApp.createFolder(COPIA_PASTA_); PR().setProperty('COPIA_PASTA_ID',f.getId()); return f; }
function copiaLista_(){ try{ return JSON.parse(PR().getProperty('COPIA_IDS')||'[]'); }catch(e){ return []; } }   // [{id,nome}] das planilhas a copiar
function copiaFeitas_(){ try{ return JSON.parse(PR().getProperty('COPIA_FEITAS')||'{}'); }catch(e){ return {}; } }   // {idPlanilha:[{d:dia,c:idCopia}]}
function copiaDiaria_(agora){ const ag=agora||new Date(), dia=Utilities.formatDate(ag,'America/Recife','yyyy-MM-dd'), h=+Utilities.formatDate(ag,'America/Recife','HH'), c=copiaCfg_(), pr=PR(); if(!c.on||h<c.hora||h>=c.hora+5) return 'fora';
  if(pr.getProperty('COPIA_OK')===dia||pr.getProperty('COPIA_FALHOU')===dia) return 'pronto';
  const lock=LockService.getScriptLock(); if(!lock.tryLock(1000)) return 'ocupado'; lock.releaseLock();   // não segura o servidor enquanto copia
  const L=copiaLista_(), F=copiaFeitas_(), falta=L.filter(function(x){ return !(F[x.id]||[]).some(function(y){ return y.d===dia; }); });
  if(!L.length){ return 'sem lista'; }
  if(falta.length&&h<c.hora+4){ const x=falta[copiaVez_(dia,falta.length)]; try{ const a=DriveApp.getFileById(x.id), livre=DriveApp.getStorageLimit()-DriveApp.getStorageUsed(); if(livre<500*1048576) throw new Error('Drive quase cheio: restam '+Math.round(livre/1048576)+' MB');
      const n=a.makeCopy(a.getName()+' · cópia '+dia,copiaPasta_()); F[x.id]=(F[x.id]||[]).concat([{d:dia,c:n.getId()}]); pr.setProperty('COPIA_FEITAS',JSON.stringify(F)); copiaLimpa_(F,x.id); log_('copia','',x.nome+' '+dia); return 'copiou'; }
    catch(e){ pr.setProperty('COPIA_ERRO',String(x.nome+': '+e.message).slice(0,300)); log_('copia_erro','',x.nome+': '+e.message); return 'erro'; } }
  if(!falta.length){ pr.setProperty('COPIA_OK',dia); pr.deleteProperty('COPIA_ERRO'); return 'tudo'; }
  pr.setProperty('COPIA_FALHOU',dia); MailApp.sendEmail({to:c.para,subject:'⚠ Cópia de segurança das planilhas falhou – '+dia.slice(8,10)+'/'+dia.slice(5,7),body:'Não consegui copiar hoje: '+falta.map(function(x){ return x.nome; }).join(', ')+'.\n\nMotivo: '+(pr.getProperty('COPIA_ERRO')||'não identificado')+'\n\nAs cópias dos dias anteriores continuam guardadas. Amanhã a rotina tenta de novo.\n\nAviso automático do Mais Pichilau.'}); return 'avisou'; }
/** se uma planilha falha, a próxima rodada tenta outra, para uma só não travar as demais */
function copiaVez_(dia,n){ const p=String(PR().getProperty('COPIA_VEZ')||'').split('|'), i=p[0]===dia?(+p[1]||0)+1:0; PR().setProperty('COPIA_VEZ',dia+'|'+i); return i%n; }
function copiaLimpa_(F,id){ const L=(F[id]||[]).slice().sort(function(a,b){ return a.d<b.d?1:-1; }), past=PR().getProperty('COPIA_PASTA_ID'); L.slice(COPIA_N_).forEach(function(x){ if(x.c===id) return;
    try{ const f=DriveApp.getFileById(x.c), ps=f.getParents(); let dentro=false; while(ps.hasNext()) if(ps.next().getId()===past) dentro=true; if(dentro&&/ · cópia \d{4}-\d{2}-\d{2}$/.test(f.getName())) f.setTrashed(true); }catch(e){} });
  F[id]=L.slice(0,COPIA_N_); PR().setProperty('COPIA_FEITAS',JSON.stringify(F)); }
/** Situação para a tela (gerente e administrador) e, só o administrador, a lista das planilhas: {ids:[...]} */
function copiaSit_(b){ const F=copiaFeitas_(), L=copiaLista_(), d=L.map(function(x){ const v=(F[x.id]||[]); return {nome:x.nome,n:v.length,ult:v.reduce(function(s,y){ return y.d>s?y.d:s; },'')}; }); let g={}; try{ g={usado:DriveApp.getStorageUsed(),limite:DriveApp.getStorageLimit()}; }catch(e){} return {lista:d,erro:PR().getProperty('COPIA_ERRO')||'',gatilho:ScriptApp.getProjectTriggers().some(function(t){ return t.getHandlerFunction()==='alertaParciais'; }),drive:g}; }
/** Rodar no editor: monta a lista com as planilhas dos apps desta conta (nome com "Controle" ou a lista em COPIA_NOMES) e mostra. Não copia nada. */
function copiaMontarLista(){ const out=[], past=PR().getProperty('COPIA_PASTA_ID')||''; const it=DriveApp.searchFiles('mimeType = "application/vnd.google-apps.spreadsheet" and trashed = false and "me" in owners'); while(it.hasNext()){ const f=it.next(), n=f.getName(); if(/ · cópia \d{4}-/.test(n)) continue; out.push({id:f.getId(),nome:n}); }
  const L=out.filter(function(x){ return / [–-] (Controle|Auditoria)( [–-] .+)?$/.test(x.nome); }); PR().setProperty('COPIA_IDS',JSON.stringify(L)); Logger.log('Vão ser copiadas ('+L.length+'): '+L.map(function(x){ return x.nome; }).join(' | ')); Logger.log('Ficam de fora: '+out.filter(function(x){ return L.indexOf(x)<0; }).map(function(x){ return x.nome; }).join(' | ')); return L.length; }
function configurar(){ const ss=ss_(); MailApp.getRemainingDailyQuota(); try{ UrlFetchApp.fetch('https://www.google.com',{muteHttpExceptions:true}); }catch(e){} Logger.log('Planilha: '+ss.getUrl()); }
/** Emergência: apaga a senha do administrador; o próximo login de administrador cria a nova. */
function redefinirSenhaAdmin(){ const r=luLinhaSenha_('admin',false); if(r){ r.Alg='';r.Sal='';r.Hash='';r.Extra='';r.Erros='0';r.BloqueadoAte=''; luGravar_('LoginSenhas',r); } Logger.log('Senha do admin apagada: entre com o código admin › Primeiro acesso (código vai para apoio.escada@pichilau.com.br).'); }

/** Metas: baixa a planilha do gerente pelo link (Google Planilhas da conta, ou OneDrive/SharePoint compartilhado como "qualquer pessoa com o link"). */
function planilhaBaixar_(u){ if(!/^https:\/\//i.test(u)) throw erro_('Link inválido.');
  const ok=r=>{ if(r.getResponseCode()!==200) return null; const by=r.getBlob().getBytes(); return by.length>4&&by[0]===0x50&&by[1]===0x4B?by:null; };
  const g=u.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/);
  const tent=g?['https://docs.google.com/spreadsheets/d/'+g[1]+'/export?format=xlsx']:[u+(u.indexOf('?')>=0?'&':'?')+'download=1',u];
  for(let i=0;i<tent.length;i++){ try{ const r=UrlFetchApp.fetch(tent[i],{muteHttpExceptions:true,followRedirects:true,headers:g?{Authorization:'Bearer '+ScriptApp.getOAuthToken()}:{}}); const by=ok(r); if(by) return {base64:Utilities.base64Encode(by),tam:by.length}; }catch(e){} }
  throw erro_('Não consegui baixar a planilha pelo link. No OneDrive/SharePoint, compartilhe como "Qualquer pessoa com o link" (só leitura) ou baixe uma cópia e anexe aqui.'); }

/* ===== Registros (1.7.0): contatos, anotações compartilhadas, encerrantes, recebimentos, contagens, "como você faz", tanques ===== */
ABAS.Registros=['Id','Posto','Tipo','Data','Em','Por','Usuario','JSON','Arquivos'];
const REG_TIPOS=['contato','nota','encerrante','recComb','recProd','contagem','comoFaz','tanques','feed','pedidoApp','tarefa','equipeMes','precoSug','presenca','msgLider','chamado','relAnexo','estSetor','transf']; // 1.24.0: relAnexo (anexos dos relatórios). 1.19.0: chamado (ocorrências). 1.18.0: sugestão de preço, chamada de presença, mensagem do líder
function regPub_(r){ let d={}, f=[]; try{ d=JSON.parse(r[7]||'{}'); }catch(e){} try{ f=JSON.parse(r[8]||'[]'); }catch(e){}
  return Object.assign(d,{id:String(r[0]),tipo:String(r[2]),data:String(r[3]),em:String(r[4]),por:String(r[5]),usuario:String(r[6]),arquivos:f}); }
/** 1.17.0: anotação com "para" (uma pessoa) só aparece para quem escreveu e quem recebe; anotação do app também para gerente e administrador. */
function notaVe_(a,r){ let d={}; try{ d=JSON.parse(r[7]||'{}'); }catch(e){} if(!d.para) return true; if(String(r[6])===quem_(a)) return true;
  if(String(d.para).toLowerCase()===String(a.codigo||'').toLowerCase()||(a.admin&&String(d.para)==='admin')) return true;
  return d.kind==='app'&&(a.admin||a.papel==='gerente'); }
function regEdita_(a,r){ return a.admin||a.papel==='gerente'||String(r[6])===quem_(a)||String(r[2])==='chamado'; } // 1.19.0: chamado – qualquer login do posto assume, comenta e conclui
function pastaReg_(posto,tipo){ const pr=PR(); let raiz=null; const id=pr.getProperty('REG_PASTA_ID');
  if(id){ try{ raiz=DriveApp.getFolderById(id); }catch(e){} }
  if(!raiz){ const it=DriveApp.getFoldersByName('Parciais de Venda - Registros'); raiz=it.hasNext()?it.next():DriveApp.createFolder('Parciais de Venda - Registros'); pr.setProperty('REG_PASTA_ID',raiz.getId()); }
  const sp=raiz.getFoldersByName(String(posto)), p=sp.hasNext()?sp.next():raiz.createFolder(String(posto));
  const st=p.getFoldersByName(tipo); return st.hasNext()?st.next():p.createFolder(tipo); }
function reg_(A,b,a){ const posto=String(b.posto||a.posto||''); pode_(a,posto);
  if(a.papel==='lider'&&A==='regSalvar'&&['nota','comoFaz','pedidoApp','equipeMes','precoSug','presenca','msgLider','chamado','relAnexo'].indexOf(String(b.tipo||''))<0) throw erro_('Líder só anexa e faz anotações. Para corrigir um dado, escreva em Anotações para o gerente.','perm');
  if(A==='regLer'){ const tipo=String(b.tipo||''), de=String(b.de||''), ate=String(b.ate||'9999-99-99');
    const L=linhas_('Registros').filter(function(r){ return String(r[1])===posto&&(!tipo||String(r[2])===tipo)&&String(r[3])>=de&&String(r[3])<=ate; });
    return L.filter(function(r){ return String(r[2])!=='nota'||notaVe_(a,r); }).slice(-(Number(b.max)||800)).map(function(r){ const x=regPub_(r); if(x.tipo==='nota') x.meu=String(r[6])===quem_(a); return x; }); }
  if(A==='regSalvar'){ const tipo=String(b.tipo||''); if(REG_TIPOS.indexOf(tipo)<0) throw erro_('Tipo de registro inválido.');
    if(tipo==='tanques'||tipo==='tarefa') gerente_(a,posto);
    if(tipo==='feed'&&!podeFeed_(a,posto)) throw erro_('Só gerente, promotor, RH ou administrador publicam no mural.','perm');
    const r=b.reg||{}; let id=String(r.id||''), antes=null;
    if(id){ const row=achar_('Registros',id); if(row){ antes=aba_('Registros').getRange(row,1,1,9).getValues()[0].map(cel_); if(String(antes[1])!==posto) throw erro_('Sem acesso.','perm'); if(!regEdita_(a,antes)) throw erro_('Só quem registrou ou o gerente pode alterar.','perm'); } }
    if(!id) id=tipo.slice(0,3)+'-'+Utilities.getUuid().slice(0,8);
    let arqs=[]; if(antes){ try{ arqs=JSON.parse(antes[8]||'[]'); }catch(e){} }
    (b.arquivos||[]).slice(0,10).forEach(function(f){ if(!f||!f.base64) return; const bytes=Utilities.base64Decode(f.base64); if(bytes.length>25*1024*1024) throw erro_('Arquivo maior que 25 MB.');
      const nome=String(f.nome||'arquivo').replace(/[\\\/:*?"<>|]/g,'_').slice(0,120); const fi=pastaReg_(posto,tipo).createFile(Utilities.newBlob(bytes,String(f.mime||'application/octet-stream'),nome));
      arqs.push({id:fi.getId(),nome:nome,mime:String(f.mime||''),tam:bytes.length}); });
    const d={}; Object.keys(r).forEach(function(k){ if(['id','tipo','data','em','por','usuario','arquivos'].indexOf(k)<0) d[k]=r[k]; });
    if(antes){ d.altEm=agora_(); d.altPor=a.nome||quem_(a); }
    const js=JSON.stringify(d); if(js.length>45000) throw erro_('Registro grande demais (reduza o texto ou a lista).');
    const vals=[id,posto,tipo,String(r.data||agora_().slice(0,10)),antes?String(antes[4]):agora_(),antes?String(antes[5]):(a.nome||quem_(a)),antes?String(antes[6]):quem_(a),js,JSON.stringify(arqs)];
    upsert_('Registros',id,vals); log_('reg_'+tipo,posto,id); return regPub_(vals); }
  if(A==='regNotaResponder'){ const row=achar_('Registros',String(b.id||'')); if(!row) throw erro_('Anotação não encontrada.'); const sh=aba_('Registros'), r=sh.getRange(row,1,1,9).getValues()[0].map(cel_);
    if(String(r[1])!==posto||String(r[2])!=='nota'||!notaVe_(a,r)) throw erro_('Sem acesso.','perm'); const t=String(b.t||'').trim().slice(0,2000), st=String(b.st||'');
    if(!t&&!st) throw erro_('Escreva a resposta.');
    let d={}; try{ d=JSON.parse(r[7]||'{}'); }catch(e){} const ger=a.admin||a.papel==='gerente', autor=String(r[6])===quem_(a);
    if(st){ if(['aberto','analise','ajustado','concluido'].indexOf(st)<0) throw erro_('Situação inválida.');
      if((st==='analise'||st==='ajustado')&&!ger) throw erro_('Só o gerente ou o administrador muda para essa situação.','perm');
      if((st==='concluido'||st==='aberto')&&!ger&&!autor) throw erro_('Só quem anotou finaliza ou reabre.','perm');
      d.st=st; d.stHist=(d.stHist||[]).concat([{st:st,em:agora_(),por:a.nome||quem_(a)}]).slice(-60); if(st==='concluido'){ d.conclEm=agora_(); d.feita=true; } else { d.conclEm=''; d.feita=false; } }
    if(t) d.resp=(d.resp||[]).concat([{q:a.nome||quem_(a),em:agora_(),t:t,st:st||''}]).slice(-100); const js=JSON.stringify(d); if(js.length>45000) throw erro_('Conversa grande demais: comece uma anotação nova.');
    sh.getRange(row,8).setValue(js); log_('reg_nota_resp',posto,String(b.id)); r[7]=js; return regPub_(r); }
  if(A==='regApagar'){ const row=achar_('Registros',String(b.id||'')); if(!row) return true; const r=aba_('Registros').getRange(row,1,1,9).getValues()[0].map(cel_);
    if(String(r[1])!==posto) throw erro_('Sem acesso.','perm'); if(!regEdita_(a,r)) throw erro_('Só quem registrou ou o gerente pode apagar.','perm');
    try{ JSON.parse(r[8]||'[]').forEach(function(f){ try{ DriveApp.getFileById(f.id).setTrashed(true); }catch(e){} }); }catch(e){}
    aba_('Registros').deleteRow(row); log_('reg_apagar',posto,String(r[0])); return true; }
  if(A==='regArquivo'){ const row=achar_('Registros',String(b.id||'')); if(!row) throw erro_('Registro não encontrado.'); const r=aba_('Registros').getRange(row,1,1,9).getValues()[0].map(cel_);
    if(String(r[1])!==posto) throw erro_('Sem acesso.','perm'); const f=JSON.parse(r[8]||'[]').filter(function(x){ return x.id===String(b.arq); })[0]; if(!f) throw erro_('Arquivo não encontrado.');
    const blob=DriveApp.getFileById(f.id).getBlob(); return {nome:f.nome,mime:f.mime||blob.getContentType(),base64:Utilities.base64Encode(blob.getBytes())}; }
  throw erro_('Ação desconhecida: '+A); }

/* ===== 1.8.0 – login único: a planilha das senhas é esta ===== */
function luPlanilha_(){ return ss_(); }

/** 1.8.0 – Rode UMA vez no editor (06/12/2026): monta a aba LoginSenhas com as senhas que já existem no Parciais, no Comanda e no
 *  Troca de Óleo (ninguém perde a senha que já tem), liga os logins antigos ao código e desativa os duplicados/coletivos/de teste.
 *  Pode rodar de novo sem estragar nada (só acrescenta o que falta). Relatório no Registro de execução. */
function luMigrar(){
  const COMANDA='1kEsWnsvRqvGSk8E3NH-dBTzlNJo8As4b_6O8je27uVE', TROCA='1vIMis585vLkVg25UO_VqexyHwNsSNlveJvxxaxxZsMo', POSTO='16';
  const DE_PARA={jackson:'9189',mauricio:'3108',antonio:'5257',tiago:'3116',diego:'40086',magno:'3106',alison:'24388','diego.barbosa':'40086','luciano.pereira':'3111','samuel.costa':'3114',admin:'admin'};
  const OFF_COMANDA=['jackson','mauricio','antonio','tiago','diego','magno','triagem','0001','lider'], SEM_SENHA=['triagem','0001','lider','caixa.escadabr','chefe.triagem'];
  const OFF_TROCA=['luciano.pereira','samuel.costa','diego.barbosa','caixa.escadabr','chefe.triagem'];
  const rel=[], cand={}, apel={};
  const add=(cod,h,ap)=>{ cod=String(cod).toLowerCase(); if(!cod||!h.hash) return; (cand[cod]=cand[cod]||[]).push(h); if(ap&&ap!==cod) (apel[cod]=apel[cod]||[]).indexOf(ap)<0&&apel[cod].push(ap); };
  const codDe=l=>{ l=String(l).toLowerCase(); return DE_PARA[l]||(/^\d+$/.test(l)?l:''); };
  // 1) Parciais: coluna Codigo nos usuários, Alison como líder, triagem desligada
  const su=aba_('Usuarios'); if(String(su.getRange(1,9).getValue())!=='Codigo') su.getRange(1,9).setValue('Codigo').setFontWeight('bold');
  const vu=su.getDataRange().getValues(); let temAlison=false;
  for(let i=1;i<vu.length;i++){ const u=String(vu[i][0]).toLowerCase(), c=codDe(u); if(u==='alison') temAlison=true;
    if(c&&String(vu[i][8]||'')!==c){ su.getRange(i+1,9).setValue(c); rel.push('Parciais: '+u+' → código '+c); }
    if(u==='triagem'&&String(vu[i][6])!=='NAO'){ su.getRange(i+1,7).setValue('NAO'); rel.push('Parciais: triagem desativado'); }
    if(c&&vu[i][5]&&SEM_SENHA.indexOf(u)<0) add(c,{alg:'P',sal:u,hash:String(vu[i][5])},u); }
  if(!temAlison){ su.appendRow(['alison',POSTO,'Alison Medeiros','akk0qds','lider','','SIM',agora_(),'24388']); rel.push('Parciais: criado usuário alison (líder, código 24388)'); }
  const ah=PR().getProperty('ADMIN_HASH'); if(ah) add('admin',{alg:'PA',hash:ah});
  // 2) Comanda
  const sc=SpreadsheetApp.openById(COMANDA).getSheetByName('Usuarios'), vc=sc.getDataRange().getValues(), hc=vc[0].map(String), ic=n=>hc.indexOf(n);
  let emailsCod={};
  for(let i=1;i<vc.length;i++){ const r=vc[i], l=String(r[ic('Login')]).toLowerCase(), c=codDe(l), muda={};
    if(c&&r[ic('Hash')]&&SEM_SENHA.indexOf(l)<0) add(c,{alg:'C',sal:String(r[ic('Sal')]),hash:String(r[ic('Hash')])},l);
    if(OFF_COMANDA.indexOf(l)>=0&&String(r[ic('Ativo')])!=='NAO') muda.Ativo='NAO';
    if(l==='3106'){ muda.Nome='JOSE MAGNO'; muda.Perfil='GERENTE'; muda.Origem='PARCIAIS'; }
    if(l==='40086') muda.Origem='PARCIAIS';
    if(['5257','3116','13288','24388'].indexOf(l)>=0&&String(r[ic('Perfil')])!=='LIDER') muda.Perfil='LIDER';
    Object.keys(muda).forEach(k=>{ if(String(r[ic(k)])!==muda[k]){ sc.getRange(i+1,ic(k)+1).setValue(muda[k]); rel.push('Comanda: '+l+' '+k+' → '+muda[k]); } }); }
  try{ const sp=SpreadsheetApp.openById(COMANDA).getSheetByName('Postos'), vp=sp.getDataRange().getValues(), hp=vp[0].map(String), ip=n=>hp.indexOf(n);
    vp.slice(1).forEach(r=>{ const pin=String(r[ip('EmailCodFrentista')]||r[ip('EmailCodCaixa')]||''), sen=String(r[ip('EmailCodLider')]||r[ip('EmailCodGerente')]||''); if(pin||sen) emailsCod={pin:pin||sen,senha:sen||pin}; }); }catch(e){ rel.push('Comanda Postos: '+e.message); }
  // 3) Troca de Óleo
  const st=SpreadsheetApp.openById(TROCA).getSheetByName('Usuarios'), vt=st.getDataRange().getValues(), ht=vt[0].map(String), it=n=>ht.indexOf(n);
  for(let i=1;i<vt.length;i++){ const r=vt[i], l=String(r[it('Login')]).toLowerCase(), c=codDe(l);
    if(c&&r[it('SenhaHash')]&&SEM_SENHA.indexOf(l)<0) add(c,{alg:'T',sal:String(r[it('Salt')]),hash:String(r[it('SenhaHash')])},l);
    if(OFF_TROCA.indexOf(l)>=0&&String(r[it('Ativo')])!=='NAO'){ st.getRange(i+1,it('Ativo')+1).setValue('NAO'); rel.push('Troca: '+l+' desativado'); } }
  // 4) LoginSenhas
  const ex={}; luLer_('LoginSenhas').forEach(r=>{ ex[r.Codigo.toLowerCase()]=r; });
  Object.keys(Object.assign({},cand,apel)).forEach(c=>{ const r=ex[c]||{Codigo:c,Ativo:'SIM',Erros:'0',TrocarSenha:'NAO'}, p=luPessoa_(c);
    if(p){ r.Nome=p.nome; r.Posto=p.posto; }
    r.Apelidos=[...new Set(String(r.Apelidos||'').split(',').filter(String).concat(apel[c]||[]))].join(',');
    if(!r.Hash){ let extra=[]; try{ extra=JSON.parse(r.Extra||'[]'); }catch(e){} (cand[c]||[]).forEach(h=>{ if(!extra.some(x=>x.hash===h.hash)) extra.push(h); }); r.Extra=extra.length?JSON.stringify(extra):''; }
    r.AlteradoEm=agora_(); luGravar_('LoginSenhas',r); rel.push('Senha de '+c+(p?' ('+p.nome+')':' (SEM CADASTRO NO PARCIAIS)')+': '+(r.Hash?'já unificada':(cand[c]||[]).length+' senha(s) antiga(s) aceita(s)')+(r.Apelidos?' · apelidos: '+r.Apelidos:'')); });
  // 5) e-mails que recebem os códigos de primeiro acesso (copiados do Comanda)
  const rowC=achar_('Config',POSTO); if(rowC&&(emailsCod.pin||emailsCod.senha)){ const sh=aba_('Config'), j=JSON.parse(sh.getRange(rowC,2).getValue()); if(!j.emailCodigos){ j.emailCodigos=emailsCod; sh.getRange(rowC,2).setValue(JSON.stringify(j)); rel.push('Parciais: e-mails dos códigos copiados do Comanda'); } }
  CacheService.getScriptCache().remove('lu_cfgs2');
  log_('luMigrar','',rel.length+' itens'); Logger.log(rel.join('\n')); return rel;
}
/* ===================== LOGIN ÚNICO 1.0.0 (Postos Pichilau) =====================
 * Mesmo arquivo nos servidores do Parciais, Comanda, Troca de Óleo e Encerrante ARLA.
 * Senhas e sessões ficam na planilha "Parciais de Venda – Controle" (abas LoginSenhas e LoginSessoes).
 * Cada servidor define luPlanilha_() (a planilha do Parciais) e chama luAcao_(pedido, 'app') no doPost.
 * Login = código do colaborador (cadastro do Parciais) ou "admin". Sessão sem prazo: só termina em Sair,
 * ao trocar a senha ou quando o colaborador é desativado.
 * Frentista, caixa e trocador: PIN de 4 números. Líder, gerente, triagem e admin: senha de 6 ou mais.
 */
const LU_VERSAO = '1.3.0';
const LU_ABAS = {
  LoginSenhas: ['Codigo', 'Nome', 'Posto', 'Alg', 'Sal', 'Hash', 'Extra', 'TrocarSenha', 'Erros', 'BloqueadoAte', 'Apelidos', 'AlteradoEm', 'Ativo'],
  LoginSessoes: ['Token', 'Codigo', 'Pessoa', 'Criada', 'UltimoUso', 'App', 'Aparelho']
};
const LU_APELIDO_ATE = '2027-01-10';   // logins antigos (ex.: mauricio) aceitos até esta data
const LU_MAX_ERROS = 5, LU_BLOQUEIO_MIN = 15;

function luAgora_() { return Utilities.formatDate(new Date(), 'America/Recife', 'yyyy-MM-dd HH:mm:ss'); }
function luNorm_(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function luSha_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8); }
function luB64_(s) { return Utilities.base64Encode(luSha_(s)); }
function luHex_(s) { return luSha_(s).map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
/** Confere a senha contra um hash. Algoritmos: C (novo/Comanda), T (Troca), P (usuário do Parciais), PA (admin do Parciais). */
function luConfere_(h, senha) {
  if (!h || !h.hash) return false;
  senha = String(senha);
  if (h.alg === 'C') return luB64_(h.sal + '|' + senha) === h.hash;
  if (h.alg === 'T') return luHex_(h.sal + '|' + senha) === h.hash;
  if (h.alg === 'P') return luB64_('parciais|u|' + h.sal + '|' + senha) === h.hash;
  if (h.alg === 'PA') return luB64_('parciais|' + senha) === h.hash;
  return false;
}
function luNovoHash_(senha) { const sal = Utilities.getUuid().replace(/-/g, '').slice(0, 16); return { alg: 'C', sal: sal, hash: luB64_(sal + '|' + senha) }; }

/* ---------- planilha ---------- */
let LU_SS_ = null;
function luSS_() { return LU_SS_ || (LU_SS_ = luPlanilha_()); }
function luAba_(n) {
  const ss = luSS_(); let sh = ss.getSheetByName(n);
  if (!sh) { sh = ss.insertSheet(n); sh.getRange('A:Z').setNumberFormat('@'); sh.getRange(1, 1, 1, LU_ABAS[n].length).setValues([LU_ABAS[n]]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function luLer_(n) {
  const sh = luAba_(n), last = sh.getLastRow(); if (last < 2) return [];
  const cab = LU_ABAS[n], v = sh.getRange(2, 1, last - 1, cab.length).getValues();
  return v.map(function (r, i) { const o = { _l: i + 2 }; cab.forEach(function (c, k) { o[c] = r[k] === null || r[k] === undefined ? '' : String(r[k]); }); return o; });
}
function luGravar_(n, o) {
  const sh = luAba_(n), cab = LU_ABAS[n], row = cab.map(function (c) { return o[c] === undefined || o[c] === null ? '' : String(o[c]); });
  if (o._l) sh.getRange(o._l, 1, 1, cab.length).setValues([row]); else { sh.appendRow(row); o._l = sh.getLastRow(); }
  return o;
}
function luTrava_(f) { const l = LockService.getScriptLock(); l.waitLock(20000); try { return f(); } finally { l.releaseLock(); } }

/* ---------- quem é a pessoa (cadastro do Parciais) ---------- */
function luLinhasParciais_(nome) {
  const sh = luSS_().getSheetByName(nome); if (!sh || sh.getLastRow() < 2) return { cab: [], rows: [] };
  const v = sh.getDataRange().getValues(); return { cab: v[0].map(function (c) { return String(c).trim(); }), rows: v.slice(1) };
}
function luCfgs_() {
  const c = CacheService.getScriptCache(), em = c.get('lu_cfgs2');
  if (em) { try { return JSON.parse(em); } catch (e) { } }
  const t = luLinhasParciais_('Config'), o = {};
  t.rows.forEach(function (r) { try { const j = JSON.parse(r[1]); o[String(r[0])] = { nome: j.nome || '', colaboradores: (j.colaboradores || []).map(function (k) { return { cod: String(k.cod || '').trim(), nome: k.nome || '', funcao: k.funcao || '', lider: k.lider || '', ativo: k.ativo !== false }; }), emailCodigos: j.emailCodigos || {}, central: !(j.rec && j.rec.central === false), vence: j.rec && j.rec.sesOn === false ? 0 : Math.min(365, Math.max(1, Number(j.rec && j.rec.sesDias) || 30)), acesso: j.acessoApps || {}, gerenteEmail: (j.destinos && j.destinos.gerente && j.destinos.gerente.email) || '' }; } catch (e) { } });
  try { const s = JSON.stringify(o); if (s.length < 90000) c.put('lu_cfgs2', s, 300); } catch (e) { }
  return o;
}
function luUsuariosParciais_() {
  const t = luLinhasParciais_('Usuarios'), i = function (n) { return t.cab.indexOf(n); };
  return t.rows.map(function (r) { return { usuario: String(r[i('Usuario')] || '').trim(), posto: String(r[i('Posto')] || ''), nome: String(r[i('Nome')] || ''), lider: String(r[i('LiderId')] || ''), papel: String(r[i('Papel')] || 'lider'), ativo: String(r[i('Ativo')]) !== 'NAO', codigo: i('Codigo') >= 0 ? String(r[i('Codigo')] || '').trim() : '' }; });
}
/** Perfil de cada app a partir do papel (Usuarios do Parciais) e da função (colaboradores). */
function luPerfis_(papel, funcao) {
  const f = luNorm_(funcao);
  if (papel === 'admin') return { parciais: 'admin', comanda: 'ADMIN', troca: 'ADMIN', encerrante: 'admin', recolha: 'sim' };
  if (papel === 'auditoria' || papel === 'financeiro') return { parciais: papel, comanda: '', troca: '', encerrante: '', recolha: 'sim' };   // 1.15.0: escritório (login pelo e-mail)
  if (papel === 'gerente' || /gerente/.test(f)) return { parciais: papel === 'gerente' ? 'gerente' : 'pista', comanda: 'GERENTE', troca: 'GERENTE', encerrante: 'gerente', recolha: 'sim' };
  if (papel === 'lider' || /lider|chefe|supervisor|encarregad/.test(f)) return { parciais: papel === 'lider' ? 'lider' : 'pista', comanda: 'LIDER', troca: 'IMPORTACAO', encerrante: 'lider', recolha: 'sim' };
  if (papel === 'triagem' || /triagem/.test(f)) return { parciais: papel === 'triagem' ? 'triagem' : 'pista', comanda: 'CAIXA', troca: 'IMPORTACAO', encerrante: '', recolha: 'sim' };
  if (/caixa/.test(f)) return { parciais: 'pista', comanda: 'CAIXA', troca: 'CAIXA', encerrante: '' };
  if (/troca|lubrific/.test(f)) return { parciais: 'pista', comanda: 'FRENTISTA', troca: 'TROCADOR', encerrante: '' };
  return { parciais: 'pista', comanda: 'FRENTISTA', troca: '', encerrante: '' };
}
/* Login único 1.1.0 (28/12/2026) – CENTRAL DE USUÁRIOS (Parciais › Ajustes). Cada pessoa segue a função dela; o gerente pode liberar, mudar o nível ou bloquear app por app.
 * Fica no cadastro do posto: cfg.acessoApps = { codigo: { comanda:'CAIXA', troca:'' (bloqueado) … } }. Sem a chave = padrão da função. cfg.rec.central = false desliga.
 * Gerente e administrador não entram na regra. GERENTE e ADMIN nunca são dados por aqui (vêm do cadastro). p.base = perfil da função, antes da regra. */
const LU_ADM = ['parciais', 'comanda', 'troca', 'encerrante'];   // na Conferência de Caixas (e no PDV) o administrador é o nível GERENCIAR, na lista de lá
function luAdm_(p, app) { return !!p && (!!p.admin || (p.adm || []).indexOf(app) >= 0); }
const LU_NIVEIS = { comanda: ['FRENTISTA', 'CAIXA', 'LIDER'], troca: ['TROCADOR', 'CAIXA', 'IMPORTACAO'], encerrante: ['lider'], recolha: ['sim'], relatorios: ['sim'], pdv: ['sim'] };
function luAcesso_(p, cfg) {
  p.base = p.perfis.comanda; p.baseT = p.perfis.troca;
  /* 1.3.0 (02/01/2027): perfil administrador por pessoa e por app (Parciais, Central de usuários). p.adm = lista de apps. Só para quem usa senha (PIN de 4 números não) e só um administrador dá ou tira. */
  if (cfg && cfg.central && !p.admin && p.tipo === 'senha') { const q = (cfg.acesso || {})[String(p.codigo).toLowerCase()] || {}, l = LU_ADM.filter(function (k) { return q[k] === 'ADMIN'; }); if (l.length) { p.adm = l; p.apps = {}; l.forEach(function (k) { p.perfis[k] = k === 'encerrante' || k === 'parciais' ? 'admin' : 'ADMIN'; p.apps[k] = 'ADMIN'; }); } }
  if (!cfg || !cfg.central || p.admin || p.papel === 'gerente' || p.base === 'GERENTE') return p;
  const a = (cfg.acesso || {})[String(p.codigo).toLowerCase()]; if (!a) return p;
  const n = {}; Object.keys(LU_NIVEIS).forEach(function (k) { if (typeof a[k] === 'string' && (a[k] === '' || LU_NIVEIS[k].indexOf(a[k]) >= 0)) { p.perfis[k] = a[k]; n[k] = a[k]; } });
  if (Object.keys(n).length) p.apps = Object.assign(p.apps || {}, n);
  return p;
}
/** Devolve a pessoa do código, ou null se não existe/inativa. */
function luPessoa_(codigo) {
  codigo = String(codigo || '').trim().toLowerCase();
  if (!codigo) return null;
  if (codigo === 'admin') return { codigo: 'admin', nome: 'Administrador', posto: '*', funcao: 'Administrador', papel: 'admin', usuario: 'admin', lider: '', admin: true, tipo: 'senha', perfis: luPerfis_('admin', '') };
  const cfgs = luCfgs_(); let col = null, posto = '';
  Object.keys(cfgs).forEach(function (p) { cfgs[p].colaboradores.forEach(function (k) { if (!col && k.cod.toLowerCase() === codigo) { col = k; posto = p; } }); });
  const us = luUsuariosParciais_().filter(function (u) { return u.codigo.toLowerCase() === codigo; })[0] || null;
  if (col && !col.ativo && !(us && us.ativo)) return null;
  if (!col && !(us && us.ativo)) return null;
  const papel = us && us.ativo ? us.papel : '';
  const funcao = col ? col.funcao : (papel === 'gerente' ? 'Gerente' : papel === 'triagem' ? 'Triagem' : papel === 'auditoria' ? 'Auditoria' : papel === 'financeiro' ? 'Financeiro' : 'Líder');
  const p = {
    codigo: col ? col.cod : us.codigo, nome: (col && col.nome) || (us && us.nome) || codigo, posto: posto || (us && us.posto) || '',
    funcao: funcao, papel: papel, usuario: papel ? us.usuario : '', lider: (us && papel ? us.lider : '') || (col ? col.lider : ''), admin: false
  };
  p.perfis = luPerfis_(papel, funcao);
  p.tipo = /^(gerente|lider|triagem|auditoria|financeiro)$/.test(papel) || /^(GERENTE|LIDER)$/.test(p.perfis.comanda) || /@/.test(p.codigo) ? 'senha' : 'pin';
  return luAcesso_(p, cfgs[p.posto]);
}
function luRegraSenha_(tipo, nova) {
  nova = String(nova || '');
  if (tipo === 'pin') { if (!/^\d{4}$/.test(nova)) return 'O PIN tem 4 números.'; if (/^(\d)\1{3}$|^1234$|^4321$|^0123$/.test(nova)) return 'PIN fácil demais. Escolha outro.'; return ''; }
  return nova.length < 6 ? 'A senha precisa ter 6 caracteres ou mais.' : '';
}

/* ---------- senhas ---------- */
function luLinhaSenha_(codigo, comApelido) {
  codigo = String(codigo || '').trim().toLowerCase();
  const l = luLer_('LoginSenhas');
  let r = l.filter(function (x) { return x.Codigo.toLowerCase() === codigo; })[0];
  if (!r && comApelido && luAgora_().slice(0, 10) <= LU_APELIDO_ATE) r = l.filter(function (x) { return x.Apelidos && x.Apelidos.toLowerCase().split(',').map(function (s) { return s.trim(); }).indexOf(codigo) >= 0; })[0];
  return r || null;
}
function luCandidatos_(r) {
  const c = []; if (r.Hash) c.push({ alg: r.Alg || 'C', sal: r.Sal, hash: r.Hash });
  try { (JSON.parse(r.Extra || '[]') || []).forEach(function (h) { c.push(h); }); } catch (e) { }
  return c;
}
function luDefinirHash_(r, senha, trocar) {
  const h = luNovoHash_(senha); r.Alg = h.alg; r.Sal = h.sal; r.Hash = h.hash; r.Extra = ''; r.TrocarSenha = trocar ? 'SIM' : 'NAO'; r.Erros = '0'; r.BloqueadoAte = ''; r.AlteradoEm = luAgora_();
}
function luMascara_(e) { const m = String(e || '').match(/^(.{2})(.*)(@.*)$/); return m ? m[1] + '***' + m[3] : ''; }

/* ---------- sessões ---------- */
function luCriarSessao_(p, app, aparelho) {
  const tok = 'U' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  const ag = luAgora_();
  luGravar_('LoginSessoes', { Token: tok, Codigo: p.codigo, Pessoa: JSON.stringify(p), Criada: ag, UltimoUso: ag, App: app || '', Aparelho: String(aparelho || '').slice(0, 120) });
  return tok;
}
/** 01/01/2027: a sessão vence sem uso (Parciais › Ajustes › Recursos: sesOn e sesDias, padrão 30 dias). Renova a cada dia de uso.
 *  Sessões antigas contam a partir de LU_VENCE_INI. Se não der para ler a configuração, não derruba ninguém. */
const LU_VENCE_INI = '2027-01-01';
function luVenceu_(uso, p, hoje) {
  try {
    const C = luCfgs_(), c = C[String(p.posto || '')] || C[Object.keys(C)[0]] || {}, v = c.vence === undefined ? 30 : Number(c.vence); if (!v) return false;
    let u = uso && uso.getTime ? Utilities.formatDate(uso, 'America/Recife', 'yyyy-MM-dd') : String(uso || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(u) || u < LU_VENCE_INI) u = LU_VENCE_INI;
    return (Date.parse(hoje + 'T00:00:00Z') - Date.parse(u + 'T00:00:00Z')) / 864e5 > v;
  } catch (e) { return false; }
}
/** Pessoa da sessão (ou null). Guarda 5 min no cache deste servidor. */
function luSessao_(tok) {
  tok = String(tok || '');
  if (!/^U[0-9a-f]{40}$/.test(tok)) return null;
  const c = CacheService.getScriptCache(), k = 'lus_' + tok, em = c.get(k);
  if (em) { try { return JSON.parse(em); } catch (e) { } }
  const sh = luAba_('LoginSessoes'), f = sh.getRange('A:A').createTextFinder(tok).matchEntireCell(true).findNext();
  if (!f) return null;
  const row = sh.getRange(f.getRow(), 1, 1, LU_ABAS.LoginSessoes.length).getValues()[0];
  let p = null; try { p = JSON.parse(String(row[2])); } catch (e) { return null; }
  const ag = luAgora_();
  if (luVenceu_(row[4], p, ag.slice(0, 10))) return null;
  if (String(row[4]).slice(0, 10) !== ag.slice(0, 10)) { try { sh.getRange(f.getRow(), 5).setValue(ag); } catch (e) { } }
  try { c.put(k, JSON.stringify(p), 300); } catch (e) { }
  return p;
}
function luApagarSessoes_(filtro) {
  const sh = luAba_('LoginSessoes'), l = luLer_('LoginSessoes').filter(filtro).map(function (x) { return x._l; }).sort(function (a, b) { return b - a; });
  l.forEach(function (n) { sh.deleteRow(n); });
  return l.length;
}
/** Encerra as sessões de quem foi desativado no Parciais (o Parciais chama ao salvar o cadastro). */
function luLimparInativos_() {
  CacheService.getScriptCache().remove('lu_cfgs2');
  const vistos = {};
  return luApagarSessoes_(function (s) { if (s.Codigo === 'admin') return false; if (!(s.Codigo in vistos)) vistos[s.Codigo] = !!luPessoa_(s.Codigo); return !vistos[s.Codigo]; });
}

/* ---------- ações (sem login, exceto as marcadas) ---------- */
function luAcao_(b, app) {
  const A = String(b.action || b.acao || '');
  if (A.indexOf('lu') !== 0) return null;
  try {
    if (A === 'luLogin') return luLogin_(b, app);
    if (A === 'luPedirCodigo') return luPedirCodigo_(b);
    if (A === 'luRedefinir') return luRedefinir_(b, app);
    const p = luSessao_(b.tok);
    if (!p) return { erro: 'SESSAO', msg: 'Sua sessão terminou. Entre de novo.' };
    if (A === 'luSessao') return { ok: true, pessoa: p };
    if (A === 'luSair') { luTrava_(function () { luApagarSessoes_(function (s) { return s.Token === b.tok; }); }); CacheService.getScriptCache().remove('lus_' + b.tok); return { ok: true }; }
    if (A === 'luTrocar') return luTrocar_(p, b);
    if (A === 'luInicial') return luInicial_(p, b);
    if (A === 'luDefinir') return luDefinir_(p, b);
    if (A === 'luSituacao') return luSituacao_(p, b);
    return { erro: 'Ação desconhecida: ' + A };
  } catch (e) { return { erro: 'Erro no login: ' + String(e && e.message || e).slice(0, 150) }; }
}
function luLogin_(b, app) {
  const cod0 = String(b.codigo || '').trim().toLowerCase(), senha = String(b.senha || '');
  if (!cod0 || !senha) return { erro: 'Digite o código e a senha.' };
  return luTrava_(function () {
    let r = luLinhaSenha_(cod0, true);
    const codigo = r ? r.Codigo.toLowerCase() : cod0, apelido = r && codigo !== cod0;
    const p = luPessoa_(codigo);
    if (!p) return { erro: 'Código não encontrado ou inativo no cadastro do Parciais. Fale com o gerente.' };
    if (r && r.Ativo === 'NAO') return { erro: 'Acesso bloqueado. Fale com o gerente.' };
    const cands = r ? luCandidatos_(r) : [];
    if (!cands.length) return { erro: 'PRIMEIRO_ACESSO', msg: 'Primeiro acesso: toque em "Primeiro acesso / esqueci" para criar ' + (p.tipo === 'pin' ? 'seu PIN.' : 'sua senha.'), tipo: p.tipo, codigo: p.codigo };
    const ag = luAgora_();
    if (r.BloqueadoAte && r.BloqueadoAte > ag) return { erro: 'Muitas tentativas erradas. Tente de novo às ' + r.BloqueadoAte.slice(11, 16) + ' ou peça ao gerente uma senha nova.' };
    const ok = cands.filter(function (h) { return luConfere_(h, senha); })[0];
    if (!ok) {
      r.Erros = String((+r.Erros || 0) + 1);
      if (+r.Erros >= LU_MAX_ERROS) { r.BloqueadoAte = Utilities.formatDate(new Date(Date.now() + LU_BLOQUEIO_MIN * 60000), 'America/Recife', 'yyyy-MM-dd HH:mm:ss'); r.Erros = '0'; }
      luGravar_('LoginSenhas', r);
      return { erro: r.BloqueadoAte > ag ? 'Muitas tentativas erradas. Bloqueado por ' + LU_BLOQUEIO_MIN + ' minutos.' : 'Código ou senha incorretos.' };
    }
    if (ok.alg !== 'C' || r.Extra) { r.Alg = 'C'; r.Sal = Utilities.getUuid().replace(/-/g, '').slice(0, 16); r.Hash = luB64_(r.Sal + '|' + senha); r.Extra = ''; }
    r.Erros = '0'; r.BloqueadoAte = ''; r.Nome = p.nome; r.Posto = p.posto;
    luGravar_('LoginSenhas', r);
    const tok = luCriarSessao_(p, app, b.aparelho);
    return { ok: true, tok: tok, pessoa: p, trocar: r.TrocarSenha === 'SIM', apelido: apelido ? p.codigo : '' };
  });
}
function luDestinoCodigo_(p) {
  if (p.admin || (p.adm || []).length) return 'apoio.escada@pichilau.com.br';   // administrador: o código vai para o TI
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(p.codigo))) return String(p.codigo);   // 1.15.0: login do escritório = o próprio e-mail recebe o código
  const c = luCfgs_()[p.posto] || {}, e = c.emailCodigos || {};
  return String(e[p.tipo] || e.senha || c.gerenteEmail || 'apoio.escada@pichilau.com.br').split(/[;,\s]+/).filter(function (x) { return /@/.test(x); })[0] || 'apoio.escada@pichilau.com.br';
}
function luPedirCodigo_(b) {
  const r0 = luLinhaSenha_(b.codigo, true), codigo = r0 ? r0.Codigo : String(b.codigo || '').trim().toLowerCase();
  const p = luPessoa_(codigo);
  if (!p) return { erro: 'Código não encontrado ou inativo no cadastro do Parciais. Fale com o gerente.' };
  const c = CacheService.getScriptCache();
  if (c.get('lucw_' + p.codigo)) return { erro: 'Já enviei um código há pouco. Espere 1 minuto.' };
  const cod = String(Math.floor(100000 + Math.random() * 900000)), para = luDestinoCodigo_(p);
  c.put('luc_' + p.codigo, JSON.stringify({ h: luB64_('cod|' + cod), t: 0 }), 15 * 60); c.put('lucw_' + p.codigo, '1', 60);
  MailApp.sendEmail({ to: para, subject: 'Código de acesso de ' + p.nome + ' (' + p.codigo + '): ' + cod,
    htmlBody: '<p>Código para criar ou trocar ' + (p.tipo === 'pin' ? 'o PIN' : 'a senha') + ' de <b>' + p.nome + '</b> (código ' + p.codigo + ') nos apps do posto:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">' + cod + '</p><p>Vale 15 minutos. Entregue só para a própria pessoa. Se ninguém pediu, ignore.</p>' });
  return { ok: true, msg: 'Código enviado para ' + luMascara_(para) + ' (vale 15 minutos). Peça o código a quem recebe esse e-mail.', tipo: p.tipo, codigo: p.codigo };
}
function luRedefinir_(b, app) {
  const r0 = luLinhaSenha_(b.codigo, true), codigo = r0 ? r0.Codigo : String(b.codigo || '').trim().toLowerCase();
  const p = luPessoa_(codigo); if (!p) return { erro: 'Código não encontrado.' };
  const c = CacheService.getScriptCache(), k = 'luc_' + p.codigo; let j = null; try { j = JSON.parse(c.get(k) || 'null'); } catch (e) { }
  if (!j) return { erro: 'Código vencido ou não pedido. Peça outro.' };
  if (luB64_('cod|' + String(b.cod || '').replace(/\D/g, '')) !== j.h) { j.t++; if (j.t >= 5) c.remove(k); else c.put(k, JSON.stringify(j), 15 * 60); return { erro: j.t >= 5 ? 'Muitas tentativas. Peça outro código.' : 'Código incorreto.' }; }
  const regra = luRegraSenha_(p.tipo, b.nova); if (regra) return { erro: regra };
  c.remove(k);
  return luTrava_(function () {
    const r = luLinhaSenha_(p.codigo, false) || { Codigo: p.codigo, Ativo: 'SIM', Apelidos: '' };
    r.Nome = p.nome; r.Posto = p.posto; luDefinirHash_(r, b.nova, false); luGravar_('LoginSenhas', r);
    luApagarSessoes_(function (s) { return s.Codigo.toLowerCase() === p.codigo.toLowerCase(); });
    return { ok: true, tok: luCriarSessao_(p, app, b.aparelho), pessoa: p, trocar: false };
  });
}
function luTrocar_(p, b) {
  const regra = luRegraSenha_(p.tipo, b.nova); if (regra) return { erro: regra };
  return luTrava_(function () {
    const r = luLinhaSenha_(p.codigo, false);
    if (!r) return { erro: 'Cadastro de senha não encontrado.' };
    if (r.TrocarSenha !== 'SIM' && !luCandidatos_(r).some(function (h) { return luConfere_(h, b.atual); })) return { erro: 'Senha atual incorreta.' };
    luDefinirHash_(r, b.nova, false); luGravar_('LoginSenhas', r);
    luApagarSessoes_(function (s) { return s.Codigo.toLowerCase() === p.codigo.toLowerCase() && s.Token !== b.tok; });
    return { ok: true };
  });
}
/** 1.25.0: senha inicial igual para várias pessoas que AINDA NÃO TÊM senha. Pode ser simples porque a troca é obrigatória no 1º acesso e ela vence (propriedade LU_INICIAL = {código: data}). */
function luInicial_(eu, b) {
  if (!(eu.admin || eu.papel === 'gerente')) return { erro: 'Só o gerente ou o administrador pode fazer isso.' };
  const s = String(b.nova || ''); if (!/^\S{4,30}$/.test(s)) return { erro: 'A senha inicial precisa de 4 caracteres ou mais, sem espaço.' };
  const pr = PropertiesService.getScriptProperties(), dias = Math.max(1, Math.min(30, Number(b.dias) || 7)), ate = Utilities.formatDate(new Date(Date.now() + dias * 864e5), 'America/Recife', 'yyyy-MM-dd');
  return luTrava_(function () {
    let m = {}; try { m = JSON.parse(pr.getProperty('LU_INICIAL') || '{}'); } catch (e) { } const feitos = [], fora = [];
    (b.codigos || []).slice(0, 200).forEach(function (c) {
      const p = luPessoa_(c), r = p ? luLinhaSenha_(p.codigo, false) : null;
      if (!p || p.admin || (p.adm || []).length || p.papel === 'gerente' || (!eu.admin && p.posto !== eu.posto) || (r && (r.Hash || r.Extra || r.Ativo === 'NAO'))) { fora.push(String(c)); return; }
      const n = r || { Codigo: p.codigo, Ativo: 'SIM', Apelidos: '' }; n.Nome = p.nome; n.Posto = p.posto; luDefinirHash_(n, s, true); luGravar_('LoginSenhas', n); m[p.codigo.toLowerCase()] = ate; feitos.push(p.codigo);
    });
    pr.setProperty('LU_INICIAL', JSON.stringify(m)); try { CacheService.getScriptCache().remove('chat_pes'); } catch (e) { }
    return { ok: true, feitos: feitos, fora: fora, ate: ate };
  });
}
/** Apaga a senha inicial de quem não entrou no prazo (a pessoa volta para "falta 1º acesso"). */
function luInicialVence_() {
  try { const pr = PropertiesService.getScriptProperties(), m = JSON.parse(pr.getProperty('LU_INICIAL') || '{}'), hoje = luAgora_().slice(0, 10), v = Object.keys(m).filter(function (c) { return m[c] < hoje; }); if (!v.length) return;
    luTrava_(function () { v.forEach(function (c) { const r = luLinhaSenha_(c, false); if (r && r.TrocarSenha === 'SIM' && r.Hash) { r.Hash = ''; r.Sal = ''; r.Extra = ''; r.TrocarSenha = 'NAO'; luGravar_('LoginSenhas', r); luApagarSessoes_(function (s) { return s.Codigo.toLowerCase() === c; }); } delete m[c]; }); pr.setProperty('LU_INICIAL', JSON.stringify(m)); });
  } catch (e) { }
}
/** Gerente (do posto) ou admin define uma senha/PIN provisório; a pessoa troca no próximo acesso. */
function luDefinir_(eu, b) {
  if (!(eu.admin || eu.papel === 'gerente' || (eu.base || eu.perfis.comanda) === 'GERENTE')) return { erro: 'Só o gerente ou o administrador pode fazer isso.' };
  const p = luPessoa_(b.codigo); if (!p) return { erro: 'Código não encontrado ou inativo.' };
  if (!luAdm_(eu, 'parciais') && p.codigo !== eu.codigo && (p.adm || []).length) return { erro: 'Essa pessoa é administradora. Só outro administrador muda a senha dela.' };
  if (!luAdm_(eu, 'parciais') && (p.admin || p.posto !== eu.posto)) return { erro: 'Esse colaborador é de outro posto.' };
  if (b.bloquear !== undefined) return luTrava_(function () { const r = luLinhaSenha_(p.codigo, false) || { Codigo: p.codigo, Nome: p.nome, Posto: p.posto }; r.Ativo = b.bloquear ? 'NAO' : 'SIM'; luGravar_('LoginSenhas', r); if (b.bloquear) luApagarSessoes_(function (s) { return s.Codigo === p.codigo; }); return { ok: true }; });
  const regra = luRegraSenha_(p.tipo, b.nova); if (regra) return { erro: regra };
  return luTrava_(function () {
    const r = luLinhaSenha_(p.codigo, false) || { Codigo: p.codigo, Ativo: 'SIM', Apelidos: '' };
    r.Nome = p.nome; r.Posto = p.posto; luDefinirHash_(r, b.nova, true); luGravar_('LoginSenhas', r);
    luApagarSessoes_(function (s) { return s.Codigo === p.codigo; });
    return { ok: true, msg: (p.tipo === 'pin' ? 'PIN' : 'Senha') + ' provisório definido para ' + p.nome + '. Ele troca no próximo acesso.' };
  });
}
/** Lista de quem tem senha, quem falta fazer o primeiro acesso e quem está bloqueado (gerente/admin). */
function luSituacao_(eu, b) {
  if (!(eu.admin || eu.papel === 'gerente' || (eu.base || eu.perfis.comanda) === 'GERENTE')) return { erro: 'Só o gerente ou o administrador.' };
  const posto = luAdm_(eu, 'parciais') ? String(b.posto || '') || eu.posto : eu.posto, senhas = {};
  luLer_('LoginSenhas').forEach(function (r) { senhas[r.Codigo.toLowerCase()] = r; });
  const cfg = luCfgs_()[posto] || { colaboradores: [] }, l = [];
  const add = function (cod, nome) { const p = luPessoa_(cod); if (!p) return; const r = senhas[String(cod).toLowerCase()]; l.push({ codigo: p.codigo, nome: nome || p.nome, funcao: p.funcao, tipo: p.tipo, temSenha: !!(r && (r.Hash || r.Extra)), provisoria: !!(r && r.TrocarSenha === 'SIM'), bloqueado: !!(r && r.Ativo === 'NAO') }); };
  cfg.colaboradores.filter(function (k) { return k.ativo && k.cod; }).forEach(function (k) { add(k.cod, k.nome); });
  luUsuariosParciais_().filter(function (u) { return u.ativo && u.codigo && u.posto === posto && !l.some(function (x) { return x.codigo === u.codigo; }); }).forEach(function (u) { add(u.codigo, u.nome); });
  return { ok: true, lista: l };
}

/* ===== 1.9.0 – logins por perfil (Ajustes do Parciais) ===== */
/** Todos os logins do posto: colaboradores do cadastro + usuários com código, com perfil, senha e situação. */
function loginsPosto_(posto){
  const senhas={}; luLer_('LoginSenhas').forEach(r=>{ senhas[r.Codigo.toLowerCase()]=r; });
  const uso={}; luLer_('LoginSessoes').forEach(x=>{ const c=x.Codigo.toLowerCase(); if(!uso[c]||x.UltimoUso>uso[c]) uso[c]=x.UltimoUso; });
  const cfg=luCfgs_()[posto]||{colaboradores:[]}, us=luUsuariosParciais_(), out=[], vistos={};
  const add=(cod,nome,funcao,colAtivo,u)=>{ const c=String(cod).toLowerCase(); if(!c||vistos[c]) return; vistos[c]=1;
    const papel=u&&u.ativo?u.papel:'', pf=luPerfis_(papel,funcao||(papel==='gerente'?'Gerente':papel==='triagem'?'Triagem':papel==='lider'?'Líder':papel==='auditoria'?'Auditoria':papel==='financeiro'?'Financeiro':'')), r=senhas[c];
    const tipo=/^(gerente|lider|triagem|auditoria|financeiro)$/.test(papel)||/^(GERENTE|LIDER)$/.test(pf.comanda)||/@/.test(String(cod))?'senha':'pin';
    out.push({codigo:String(cod),nome,funcao:funcao||'',papel,usuario:u?u.usuario:'',lider:u?u.lider:'',perfis:pf,tipo,temSenha:!!(r&&(r.Hash||r.Extra)),provisoria:!!(r&&r.TrocarSenha==='SIM'),bloqueado:!!(r&&r.Ativo==='NAO'),colAtivo:colAtivo!==false,ultimoUso:uso[c]||''}); };
  cfg.colaboradores.forEach(k=>{ if(!k.cod) return; const u=us.find(x=>x.codigo&&x.codigo.toLowerCase()===String(k.cod).toLowerCase()); add(k.cod,k.nome,k.funcao,k.ativo,u); });
  us.filter(u=>u.codigo&&u.posto===posto).forEach(u=>add(u.codigo,u.nome,'',u.ativo,u));
  return out;
}
/** 1.27.0 – central de usuários: grava o acesso de uma pessoa a um app. valor: null = padrão da função, '' = bloqueado, ou o nível. Vale na hora nas sessões abertas (os outros servidores guardam até 10 min). */
function acessoAppSalvar_(a,b){ const posto=String(b.posto), cod=String(b.codigo||'').trim().toLowerCase(), app=String(b.app||''), v=b.valor===null||b.valor===undefined?null:String(b.valor);
  const nv=app==='fechamento'?['sim']:app==='parciais'?[]:LU_NIVEIS[app]; if(!nv) throw erro_('App desconhecido.'); if(v!==null&&!(v===''&&app!=='parciais')&&!(v==='ADMIN'&&LU_ADM.indexOf(app)>=0)&&nv.indexOf(v)<0) throw erro_('Nível inválido.');
  const era=((cfgPosto_(posto).acessoApps||{})[cod]||{})[app]==='ADMIN', sobeAdm=v==='ADMIN'||era; if(sobeAdm) admin_(a); // 1.31.0: só administrador dá ou tira o perfil administrador
  const p=luPessoa_(cod); if(!p) throw erro_('Código não encontrado ou inativo no cadastro.'); if(p.posto!==posto) throw erro_('Essa pessoa é de outro posto.','perm');
  if(v==='ADMIN'&&p.tipo!=='senha') throw erro_('Administrador precisa usar senha de 6 ou mais. Esta pessoa usa PIN.');
  if(p.admin||((p.papel==='gerente'||p.base==='GERENTE')&&!(v==='ADMIN'||(era&&v===null)))) throw erro_('Gerente e administrador têm acesso pelo cadastro.');
  return luTrava_(()=>{ const row=achar_('Config',posto); if(!row) throw erro_('Posto não encontrado.'); const cel=aba_('Config').getRange(row,2), c=JSON.parse(String(cel.getValue()));
    const M=c.acessoApps=c.acessoApps||{}, x=Object.assign({},M[cod]||{}); if(v===null) delete x[app]; else x[app]=v; if(Object.keys(x).length) M[cod]=x; else delete M[cod];
    const j=JSON.stringify(c); if(j.length>49500) throw erro_('O cadastro do posto está cheio. Avise o administrador.'); cel.setValue(j);
    CacheService.getScriptCache().remove('lu_cfgs2'); luAtualizaSessoes_([cod]); log_('acessoApp',posto,quem_(a)+': '+cod+' '+app+'='+(v===null?'padrão':v||'bloqueado')); return M; }); }
/** 1.27.1 – a pessoa vê a venda dos colegas? cfg.verColega = {codigo: true | false}. Sem a chave: caixa não vê (José, 29/12); os outros, como era antes. Um lugar só: o PDV Fechamento lê daqui. Líder, gerente e escritório seguem a regra deles. */
function semColega_(a){ if(a.admin||a.papel!=='pista') return false; const v=(cfgPosto_(a.posto).verColega||{})[String(a.codigo||'').toLowerCase()]; return v===undefined?/caixa/i.test(a.funcao||''):v===false; }
function soMinhas_(L,cod){ const eu=String(cod).toLowerCase(), meu=x=>String(x).toLowerCase()===eu; return L.map(d=>{ const o={posto:d.posto,data:d.data,parciais:{},nomes:{},setores:d.setores}; Object.keys(d.nomes||{}).forEach(k=>{ if(meu(k)) o.nomes[k]=d.nomes[k]; });
  Object.keys(d.parciais||{}).forEach(h=>{ const p=Object.assign({},d.parciais[h]); p.itens=(p.itens||[]).filter(i=>meu(i.vd)); o.parciais[h]=p; }); return o; }); }
function verColegaSalvar_(a,b){ const posto=String(b.posto), cod=String(b.codigo||'').trim().toLowerCase(), v=b.valor===null||b.valor===undefined?null:b.valor===true; const p=luPessoa_(cod); if(!p) throw erro_('Código não encontrado ou inativo no cadastro.'); if(String(p.posto)!==posto) throw erro_('Essa pessoa é de outro posto.','perm');
  return luTrava_(()=>{ const row=achar_('Config',posto); if(!row) throw erro_('Posto não encontrado.'); const cel=aba_('Config').getRange(row,2), c=JSON.parse(String(cel.getValue())), M=c.verColega=c.verColega||{}; if(v===null) delete M[cod]; else M[cod]=v;
    const j=JSON.stringify(c); if(j.length>49500) throw erro_('O cadastro do posto está cheio. Avise o administrador.'); cel.setValue(j); log_('verColega',posto,quem_(a)+': '+cod+'='+(v===null?'padrão':v?'vê':'não vê')); return M; }); }
/** Reescreve a pessoa nas sessões abertas desses códigos, para o acesso novo valer sem sair e entrar. */
function luAtualizaSessoes_(cods){ const q={}; cods.forEach(c=>{ const p=luPessoa_(c); if(p) q[String(p.codigo).toLowerCase()]=JSON.stringify(p); }); const sh=luAba_('LoginSessoes'), cc=CacheService.getScriptCache(); let n=0;
  luLer_('LoginSessoes').forEach(s=>{ const j=q[String(s.Codigo).toLowerCase()]; if(!j||s.Pessoa===j) return; const f=sh.getRange('A:A').createTextFinder(s.Token).matchEntireCell(true).findNext(); if(f){ sh.getRange(f.getRow(),3).setValue(j); cc.remove('lus_'+s.Token); n++; } }); return n; }
/** Exclui o login: apaga a senha e as sessões (o colaborador continua no cadastro; para voltar, o gerente define uma senha provisória). */
function loginExcluir_(posto,codigo){
  if(!codigo||codigo.toLowerCase()==='admin') throw erro_('Esse login não pode ser excluído aqui.');
  { const pa=luPessoa_(codigo); if(pa&&(pa.adm||[]).length) throw erro_('Essa pessoa é administradora. Tire o perfil administrador antes.'); }
  return luTrava_(()=>{ const r=luLinhaSenha_(codigo,false); if(r) luAba_('LoginSenhas').deleteRow(r._l);
    luApagarSessoes_(x=>x.Codigo.toLowerCase()===codigo.toLowerCase()); log_('loginExcluir',posto,codigo); return true; });
}

/* ===== 1.20.0: economia do app Resgate Banho (só leitura, com a chave gerada no Banho) ===== */
function banhoPode_(a){ if(a.admin||a.papel==='gerente'||a.papel==='lider'||a.papel==='auditoria'||/LIDER|GERENTE/.test(semAc_(a.funcao))) return;
  throw erro_('Só líder, gerente, auditoria ou administrador vê a economia do banho.','perm'); }
function banhoUrl_(){ const u=PR().getProperty('BANHO_URL'); if(u) return u;
  try{ const js=UrlFetchApp.fetch('https://apoio-escada.github.io/resgate-banho/config.js',{muteHttpExceptions:true}).getContentText(); const m=/API_URL\s*:\s*'([^']+)'/.exec(js); if(m) return m[1]; }catch(e){} return ''; }
function banhoEconomia_(a,b){ banhoPode_(a); const k=PR().getProperty('BANHO_CHAVE');
  if(!k) throw erro_('O Parciais ainda não está ligado ao Banho. O administrador cola aqui a chave do Banho (Banho › Economia › Chave do Parciais).','cfg');
  const u=banhoUrl_(); if(!u) throw erro_('Não achei o endereço do servidor do Banho.');
  const r=UrlFetchApp.fetch(u,{method:'post',contentType:'text/plain',payload:JSON.stringify({acao:'economia_externa',chave:k,de:String(b.de||''),ate:String(b.ate||'')}),muteHttpExceptions:true,followRedirects:true});
  let j=null; try{ j=JSON.parse(r.getContentText()); }catch(e){ throw erro_('O servidor do Banho não respondeu. Tente de novo.'); }
  if(!j.ok) throw erro_(j.erro||'O Banho recusou a consulta.', /chave/i.test(j.erro||'')?'cfg':''); return j; }
function banhoExt_(acao,b){ const k=PR().getProperty('BANHO_CHAVE'); if(!k) throw erro_('O Parciais ainda não está ligado ao Banho (Relatórios › Economia do banho › chave).','cfg'); const u=banhoUrl_(); if(!u) throw erro_('Não achei o endereço do servidor do Banho.');
  const r=UrlFetchApp.fetch(u,{method:'post',contentType:'text/plain',payload:JSON.stringify({acao:acao,chave:k,de:String(b.de||''),ate:String(b.ate||'')}),muteHttpExceptions:true,followRedirects:true});
  let j=null; try{ j=JSON.parse(r.getContentText()); }catch(e){ throw erro_('O servidor do Banho não respondeu. Tente de novo.'); } if(!j.ok) throw erro_(j.erro||'O Banho recusou a consulta.'); return j; }
function banhoCfg_(a,b){ /* 1.20.1: enquanto não está ligado, quem vê a economia (líder, gerente, auditoria, admin) cola a chave; depois só gerente/admin trocam */
  const ligado=!!PR().getProperty('BANHO_CHAVE'); if(ligado){ if(!(a.admin||a.papel==='gerente')) throw erro_('O Parciais já está ligado ao Banho. Só o gerente ou o administrador troca a chave.','perm'); } else banhoPode_(a);
  if(b.url!==undefined&&!a.admin) throw erro_('Só o administrador muda o endereço do Banho.','perm');
  if(b.chave!==undefined){ const c=String(b.chave||'').trim(); if(c) PR().setProperty('BANHO_CHAVE',c); else PR().deleteProperty('BANHO_CHAVE'); }
  if(b.url!==undefined){ const u=String(b.url||'').trim(); if(u&&!/^https:\/\/script\.google\.com\//.test(u)) throw erro_('Endereço inválido.'); if(u) PR().setProperty('BANHO_URL',u); else PR().deleteProperty('BANHO_URL'); }
  return {ligado:!!PR().getProperty('BANHO_CHAVE')}; }

/* 1.31.0: rodar UMA vez no editor: dá o perfil administrador de todos os apps ao TI (código abaixo). Depois, tudo pela Central de usuários. */
function adminDoTI(){ const cod='3106', posto='16'; const r=luTrava_(()=>{ const row=achar_('Config',posto), cel=aba_('Config').getRange(row,2), c=JSON.parse(String(cel.getValue())), M=c.acessoApps=c.acessoApps||{}; const x=Object.assign({},M[cod]||{}); LU_ADM.forEach(k=>{ x[k]='ADMIN'; }); M[cod]=x; const j=JSON.stringify(c); if(j.length>49500) throw new Error('Cadastro do posto cheio'); cel.setValue(j);
  CacheService.getScriptCache().remove('lu_cfgs2'); const n=luAtualizaSessoes_([cod]); log_('acessoApp',posto,'editor: '+cod+' administrador em todos'); return n; }); const p=luPessoa_(cod); Logger.log('Administrador: '+(p.adm||[]).join(', ')+' | sessões atualizadas: '+r); }
