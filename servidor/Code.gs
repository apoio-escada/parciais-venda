/** Parciais de Venda – Servidor (Apps Script) · Postos Pichilau
 *  Conta apoio.escadabr · App: https://apoio-escada.github.io/parciais-venda/
 *  1ª vez: rodar configurar() no editor e autorizar. Depois Implantar › App da Web (Executar como: Eu · Acesso: Qualquer pessoa).
 */
const VERSAO='1.7.0';
const ABAS={Config:['Posto','JSON','PinHash','AtualizadoEm'],Parciais:['Id','Posto','Data','Hora','Tipo','Lider','JSON','Em'],Vendedores:['Id','Posto','Data','Hora','Tipo','Lider','JSON','Em'],Marcas:['Id','Posto','Data','JSON','Em'],Fotos:['Id','Img','Em'],Log:['Quando','Acao','Posto','Detalhe'],Usuarios:['Usuario','Posto','Nome','LiderId','Papel','SenhaHash','Ativo','Em'],Mensagens:['Id','Posto','Quando','De','Para','Tipo','JSON','LidoPor'],Acessos:['Quando','Posto','Quem','Tipo','Alvo','Detalhe'],Contatos:['Id','Posto','JSON','Em']};
const PAPEIS=['lider','gerente','triagem','pista'];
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
  if(b.senha){ const h=PR().getProperty('ADMIN_HASH');
    if(!h){ if(String(b.senha).length<6) throw erro_('A senha precisa ter 6 caracteres ou mais.','auth'); PR().setProperty('ADMIN_HASH',hash_(b.senha)); log_('senha_admin_criada','',''); return {admin:true}; }
    if(hash_(b.senha)!==h) throw erro_('Senha do administrador errada.','auth'); return {admin:true}; }
  if(b.usuario&&b.senhaU){ const u=String(b.usuario).trim().toLowerCase(), row=achar_('Usuarios',u); if(!row) throw erro_('Usuário ou senha errados.','auth');
    const r=aba_('Usuarios').getRange(row,1,1,8).getValues()[0]; if(String(r[6])==='NAO'||hash_('u|'+u+'|'+b.senhaU)!==String(r[5])) throw erro_('Usuário ou senha errados.','auth');
    return {posto:String(r[1]),usuario:u,nome:String(r[2]),lider:String(r[3]||''),papel:String(r[4]||'lider')}; }
  if(b.authPosto&&b.pin){ const c=cfgs_()[String(b.authPosto)]; if(!c||!c.pin||hash_(String(b.pin))!==c.pin) throw erro_('Posto ou PIN errado.','auth'); return {posto:String(b.authPosto),papel:'pista'}; }
  throw erro_('Faça o login.','auth'); }
function pode_(a,posto){ if(!a.admin&&a.posto!==String(posto)) throw erro_('Sem acesso a este posto.','perm'); }
function admin_(a){ if(!a.admin) throw erro_('Só o administrador pode fazer isso.','perm'); }
function gerente_(a,posto){ if(a.admin) return; if(a.papel==='gerente'&&a.posto===String(posto)) return; throw erro_('Só o gerente ou o administrador pode fazer isso.','perm'); }
function quem_(a){ return a.admin?'admin':a.usuario?a.usuario:('pista '+a.posto); }
function usuarios_(posto){ return linhas_('Usuarios').filter(r=>!posto||String(r[1])===String(posto)).map(r=>({usuario:String(r[0]),posto:String(r[1]),nome:String(r[2]),lider:String(r[3]||''),papel:String(r[4]||'lider'),ativo:String(r[6])!=='NAO'})); }
function paraMim_(a,para){ if(a.admin||a.papel==='gerente') return true; const p=String(para||'').split(','); if(p.indexOf('todos')>=0) return true;
  if(a.papel==='lider') return p.indexOf('lideres')>=0||p.indexOf('lider:'+a.lider)>=0; return p.indexOf(a.papel)>=0; }
function montar_(aba,postos,de,ate){ const o={};
  linhas_(aba).forEach(r=>{ const p=String(r[1]), d=String(r[2]); if(postos.indexOf(p)<0||d<de||d>ate) return; let j; try{ j=JSON.parse(r[6]); }catch(e){ return; }
    const k=p+'_'+d, doc=o[k]=o[k]||{posto:p,data:d,parciais:{},nomes:{},setores:{}}; doc.parciais[String(r[3]).replace(':','')]=j.p; Object.assign(doc.nomes,j.nomes||{}); Object.assign(doc.setores,j.setores||{}); });
  return Object.keys(o).map(k=>o[k]); }
function doGet(){ return out_({ok:true,app:'Parciais de Venda – Servidor',versao:VERSAO}); }
function doPost(e){ try{ const b=JSON.parse(e.postData.contents); return out_({ok:true,r:acao_(b)}); }catch(err){ return out_({ok:false,erro:String(err.message||err),code:err.code||''}); } }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function acao_(b){ const A=b.action;
  if(A==='postos'){ const all=cfgs_(); return Object.keys(all).filter(k=>all[k].pin).map(k=>({codigo:k,nome:all[k].cfg.nome||''})); }
  if(A==='primeiroAcesso') return !PR().getProperty('ADMIN_HASH');
  if(A==='esqueciSenha'){ const c=CacheService.getScriptCache(); if(c.get('COD_ESPERA')) throw erro_('Aguarde 2 minutos para pedir outro código.'); const cod=String(Math.floor(100000+Math.random()*900000));
    c.put('COD_ADMIN',JSON.stringify({h:hash_(cod),n:0}),1800); c.put('COD_ESPERA','1',120); const para=PR().getProperty('ADMIN_EMAIL')||'apoio.escada@pichilau.com.br';
    MailApp.sendEmail({to:para,subject:'Parciais de Venda – código para redefinir a senha',body:'Seu código: '+cod+'\n\nVale por 30 minutos e só pode ser usado uma vez. Se você não pediu, ignore este e-mail.'}); log_('codigo_enviado','',''); return para.replace(/^(.{2}).*(@.*)$/,'$1***$2'); }
  if(A==='redefinirSenha'){ const c=CacheService.getScriptCache(), j=JSON.parse(c.get('COD_ADMIN')||'null'); if(!j) throw erro_('Código vencido ou não pedido. Peça outro.');
    if(j.n>=5){ c.remove('COD_ADMIN'); throw erro_('Muitas tentativas. Peça outro código.'); } if(hash_(String(b.codigo||'').trim())!==j.h){ j.n++; c.put('COD_ADMIN',JSON.stringify(j),1800); throw erro_('Código errado.'); }
    if(String(b.nova||'').length<6) throw erro_('A senha precisa ter 6 caracteres ou mais.'); PR().setProperty('ADMIN_HASH',hash_(b.nova)); c.remove('COD_ADMIN'); log_('senha_redefinida','',''); return true; }
  const a=auth_(b);
  if(String(A).indexOf('compras')===0) return compras_(A,b,a);
  if(String(A).indexOf('reg')===0) return reg_(A,b,a);
  if(String(A).indexOf('estoque')===0) return estoque_(A,b,a);
  if(A==='adminEmail'){ admin_(a); if(b.email) PR().setProperty('ADMIN_EMAIL',String(b.email).trim()); return PR().getProperty('ADMIN_EMAIL')||'apoio.escada@pichilau.com.br'; }
  if(A==='trocarSenha'){ admin_(a); if(String(b.nova||'').length<6) throw erro_('A senha precisa ter 6 caracteres ou mais.'); PR().setProperty('ADMIN_HASH',hash_(b.nova)); log_('senha_trocada','',''); return true; }
  if(A==='login') return a;
  if(A==='cfgs'){ const all=cfgs_(), o={}; Object.keys(all).forEach(k=>{ if(a.admin||k===a.posto){ const c=all[k].cfg; c.temPin=!!all[k].pin; c.temTeams=!!PR().getProperty('TEAMS_'+k); o[k]=c; } }); return o; }
  if(A==='planilhaBaixar'){ gerente_(a,b.posto); return planilhaBaixar_(String(b.url||'')); }
  const lock=LockService.getScriptLock(); lock.waitLock(20000);
  try{
    if(A==='cfgSave'){ const c=b.cfg, k=String(c.codigo); gerente_(a,k); if(!a.admin&&(b.pin||!cfgs_()[k])) throw erro_('Só o administrador cria posto ou troca o PIN.','perm'); delete c.temPin; delete c.temTeams; const old=cfgs_()[k];
      const pin=b.pin?hash_(String(b.pin)):(old?old.pin:''); if(b.teams) PR().setProperty('TEAMS_'+k,String(b.teams));
      upsert_('Config',k,[k,JSON.stringify(c),pin,agora_()]); log_('cfgSave',k,b.pin?'PIN alterado':''); return true; }
    if(A==='dias'||A==='vends'){ const ps=(b.postos||[]).map(String).filter(p=>a.admin||p===a.posto); return montar_(A==='dias'?'Parciais':'Vendedores',ps,String(b.de),String(b.ate)); }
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
    if(A==='usuarioSave'){ gerente_(a,b.posto); const u=String(b.usuario||'').trim().toLowerCase(); if(!/^[a-z0-9._-]{3,30}$/.test(u)) throw erro_('Usuário: 3 a 30 letras ou números, sem espaço.');
      if(PAPEIS.indexOf(b.papel)<0) throw erro_('Papel inválido.'); const row=achar_('Usuarios',u); let old=row?aba_('Usuarios').getRange(row,1,1,8).getValues()[0]:null;
      if(old&&String(old[1])!==String(b.posto)&&!a.admin) throw erro_('Este usuário já existe em outro posto.'); if(!old&&String(b.senhaNova||'').length<6) throw erro_('A senha inicial precisa ter 6 caracteres ou mais.'); if(b.senhaNova&&String(b.senhaNova).length<6) throw erro_('A senha precisa ter 6 caracteres ou mais.');
      const h=b.senhaNova?hash_('u|'+u+'|'+b.senhaNova):String(old[5]); upsert_('Usuarios',u,[u,String(b.posto),String(b.nome||''),String(b.lider||''),b.papel,h,b.ativo===false?'NAO':'SIM',agora_()]); log_('usuarioSave',b.posto,u+(b.senhaNova?' (senha definida)':'')); return usuarios_(b.posto); }
    if(A==='usuarioDel'){ gerente_(a,b.posto); const row=achar_('Usuarios',String(b.usuario)); if(row&&String(aba_('Usuarios').getRange(row,2).getValue())===String(b.posto)) aba_('Usuarios').deleteRow(row); log_('usuarioDel',b.posto,b.usuario); return usuarios_(b.posto); }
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
function enviar_(b){ const c=cfgs_()[String(b.posto)], res={email:false,teams:false}; const para=c&&c.cfg.emailPista;
  if(para){ const blob=Utilities.newBlob(Utilities.base64Decode(b.png),'image/png',b.nome||'parcial.png');
    MailApp.sendEmail({to:para,subject:b.assunto||'Parcial de venda',body:(b.texto||'')+'\n\nEnviado pelo app Parciais de Venda.',attachments:[blob]}); res.email=true; }
  const wh=PR().getProperty('TEAMS_'+b.posto);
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
function configurar(){ const ss=ss_(); MailApp.getRemainingDailyQuota(); try{ UrlFetchApp.fetch('https://www.google.com',{muteHttpExceptions:true}); }catch(e){} Logger.log('Planilha: '+ss.getUrl()); }
/** Emergência: apaga a senha do administrador; o próximo login de administrador cria a nova. */
function redefinirSenhaAdmin(){ PR().deleteProperty('ADMIN_HASH'); Logger.log('Senha do administrador apagada.'); }

/** Metas: baixa a planilha do gerente pelo link (Google Planilhas da conta, ou OneDrive/SharePoint compartilhado como "qualquer pessoa com o link"). */
function planilhaBaixar_(u){ if(!/^https:\/\//i.test(u)) throw erro_('Link inválido.');
  const ok=r=>{ if(r.getResponseCode()!==200) return null; const by=r.getBlob().getBytes(); return by.length>4&&by[0]===0x50&&by[1]===0x4B?by:null; };
  const g=u.match(/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/);
  const tent=g?['https://docs.google.com/spreadsheets/d/'+g[1]+'/export?format=xlsx']:[u+(u.indexOf('?')>=0?'&':'?')+'download=1',u];
  for(let i=0;i<tent.length;i++){ try{ const r=UrlFetchApp.fetch(tent[i],{muteHttpExceptions:true,followRedirects:true,headers:g?{Authorization:'Bearer '+ScriptApp.getOAuthToken()}:{}}); const by=ok(r); if(by) return {base64:Utilities.base64Encode(by),tam:by.length}; }catch(e){} }
  throw erro_('Não consegui baixar a planilha pelo link. No OneDrive/SharePoint, compartilhe como "Qualquer pessoa com o link" (só leitura) ou baixe uma cópia e anexe aqui.'); }

/* ===== Registros (1.7.0): contatos, anotações compartilhadas, encerrantes, recebimentos, contagens, "como você faz", tanques ===== */
ABAS.Registros=['Id','Posto','Tipo','Data','Em','Por','Usuario','JSON','Arquivos'];
const REG_TIPOS=['contato','nota','encerrante','recComb','recProd','contagem','comoFaz','tanques'];
function regPub_(r){ let d={}, f=[]; try{ d=JSON.parse(r[7]||'{}'); }catch(e){} try{ f=JSON.parse(r[8]||'[]'); }catch(e){}
  return Object.assign(d,{id:String(r[0]),tipo:String(r[2]),data:String(r[3]),em:String(r[4]),por:String(r[5]),usuario:String(r[6]),arquivos:f}); }
function regEdita_(a,r){ return a.admin||a.papel==='gerente'||String(r[6])===quem_(a); }
function pastaReg_(posto,tipo){ const pr=PR(); let raiz=null; const id=pr.getProperty('REG_PASTA_ID');
  if(id){ try{ raiz=DriveApp.getFolderById(id); }catch(e){} }
  if(!raiz){ const it=DriveApp.getFoldersByName('Parciais de Venda - Registros'); raiz=it.hasNext()?it.next():DriveApp.createFolder('Parciais de Venda - Registros'); pr.setProperty('REG_PASTA_ID',raiz.getId()); }
  const sp=raiz.getFoldersByName(String(posto)), p=sp.hasNext()?sp.next():raiz.createFolder(String(posto));
  const st=p.getFoldersByName(tipo); return st.hasNext()?st.next():p.createFolder(tipo); }
function reg_(A,b,a){ const posto=String(b.posto||a.posto||''); pode_(a,posto);
  if(A==='regLer'){ const tipo=String(b.tipo||''), de=String(b.de||''), ate=String(b.ate||'9999-99-99');
    const L=linhas_('Registros').filter(function(r){ return String(r[1])===posto&&(!tipo||String(r[2])===tipo)&&String(r[3])>=de&&String(r[3])<=ate; });
    return L.slice(-(Number(b.max)||800)).map(regPub_); }
  if(A==='regSalvar'){ const tipo=String(b.tipo||''); if(REG_TIPOS.indexOf(tipo)<0) throw erro_('Tipo de registro inválido.');
    if(tipo==='tanques') gerente_(a,posto);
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
  if(A==='regApagar'){ const row=achar_('Registros',String(b.id||'')); if(!row) return true; const r=aba_('Registros').getRange(row,1,1,9).getValues()[0].map(cel_);
    if(String(r[1])!==posto) throw erro_('Sem acesso.','perm'); if(!regEdita_(a,r)) throw erro_('Só quem registrou ou o gerente pode apagar.','perm');
    try{ JSON.parse(r[8]||'[]').forEach(function(f){ try{ DriveApp.getFileById(f.id).setTrashed(true); }catch(e){} }); }catch(e){}
    aba_('Registros').deleteRow(row); log_('reg_apagar',posto,String(r[0])); return true; }
  if(A==='regArquivo'){ const row=achar_('Registros',String(b.id||'')); if(!row) throw erro_('Registro não encontrado.'); const r=aba_('Registros').getRange(row,1,1,9).getValues()[0].map(cel_);
    if(String(r[1])!==posto) throw erro_('Sem acesso.','perm'); const f=JSON.parse(r[8]||'[]').filter(function(x){ return x.id===String(b.arq); })[0]; if(!f) throw erro_('Arquivo não encontrado.');
    const blob=DriveApp.getFileById(f.id).getBlob(); return {nome:f.nome,mime:f.mime||blob.getContentType(),base64:Utilities.base64Encode(blob.getBytes())}; }
  throw erro_('Ação desconhecida: '+A); }
