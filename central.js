/* 1.1.0 (02/01/2027): perfil Administrador por pessoa e por app. Só administrador dá ou tira; só para quem usa senha. Na Conferência de Caixas, o administrador é o nível Gerenciar. */
/* Central de usuários 1.0.0 (28/12/2026) – Parciais › Ajustes. Um lugar só para dizer quem entra em cada app do login único (o Banho é independente).
 * Padrão = função da pessoa. O gerente muda app por app: libera, troca o nível ou bloqueia. Grava na hora (servidor 1.27.0, ação acessoAppSalvar).
 * A Conferência de Caixas continua com a lista dela no servidor do Fechamento; aqui só lemos e gravamos nela. Liga/desliga: Recursos › central. */
const CEN_APPS=[
 ['parciais','📊','Parciais de Venda',[]],
 ['comanda','🧾','Comanda',[['FRENTISTA','Frentista'],['CAIXA','Caixa'],['LIDER','Líder']]],
 ['troca','🛢️','Troca de Óleo',[['TROCADOR','Trocador'],['CAIXA','Caixa'],['IMPORTACAO','Importação (líder e triagem)']]],
 ['pdv','🧮','PDV Fechamento',[['sim','Liberado']]],
 ['fechamento','💰','Conferência de Caixas',[['VER','Ver'],['EDITAR','Editar'],['GERENCIAR','Administrador (gerencia tudo)']]],
 ['encerrante','💧','Encerrante ARLA',[['lider','Liberado']]],
 ['recolha','📑','Recolha NF-e',[['sim','Liberado']]],
 ['relatorios','📈','Relatórios Pró-Frotas',[['sim','Liberado']]]];
const CEN_NIV={GERENTE:'Gerente',ADMIN:'Administrador',gerente:'Gerente',lider:'Liberado',sim:'Liberado',REL:'Só relatórios'};
/* apps em que o perfil administrador existe; quem pode dar: só quem é administrador do Parciais */
const CEN_ADM=['parciais','comanda','troca','encerrante'], souAdmin=()=>!!S.eu?.admin;
const cenNomeNiv=(app,v)=>app==='parciais'&&v==='base'?'Pela função':v?(((CEN_APPS.find(a=>a[0]===app)||[])[3]||[]).find(n=>n[0]===v)||[])[1]||CEN_NIV[v]||v:'Sem acesso';
/* a planilha às vezes devolve a data como texto em inglês (Mon Dec 28 2026) */
const cenDia=s=>{ const d=/^\d{4}-/.test(s)?null:new Date(s); return d&&!isNaN(d)?String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'):dataBR(s.slice(0,10)).slice(0,5) };
const cenAcc=()=>((S.cfgs[S.posto]||{}).acessoApps)||{};
const cenGer=x=>x.papel==='gerente'||x.perfis.comanda==='GERENTE';
/** Nível que a função dá, sem a regra da central. */
function cenPadrao(x,app){ const p=x.perfis||{}, f=x.funcao||''; if(app==='parciais') return 'base';
  if(app==='comanda'||app==='troca'||app==='encerrante') return p[app]||'';
  if(app==='pdv') return /GERENTE|LIDER|CAIXA/.test(p.comanda||'')?'sim':'';
  if(app==='fechamento') return cenGer(x)?'VER':/l[ií]der|chefe|supervisor|encarregad/i.test(f)&&/caixa/i.test(f)?'REL':'';
  return p.recolha==='sim'||/^(gerente|lider|triagem|auditoria|financeiro)$/.test(x.papel||'')||/gerente|l[ií]der|chefe|supervis|triagem|auditor|financ/i.test(f)?'sim':'' }
const cenFech=x=>(S.cenFc||[]).find(a=>String(a.codigo).toLowerCase()===x.codigo.toLowerCase());
/** {v: nível em vigor, pr: padrão da função, reg: tem regra própria} */
function cenNivel(x,app){ const pr=cenPadrao(x,app); if(app==='fechamento'){ const a=cenFech(x); return {v:a?a.nivel:pr,pr,reg:!!a} }
  const r0=(cenAcc()[x.codigo.toLowerCase()]||{})[app], r=r0==='ADMIN'?r0:cenGer(x)?undefined:r0; return {v:r===undefined?pr:r,pr,reg:r!==undefined} }
const cenSit=x=>!x.colAtivo?'<span class="pill">inativo no cadastro</span>':x.bloqueado?'<span class="pill bad">login desativado</span>':x.provisoria?'<span class="pill warn">senha inicial</span>':x.temSenha?'<span class="pill ok">ativo</span>':'<span class="pill bad">sem senha</span>';
function cardCentral(){ if(S.cenAberta) setTimeout(centralAbrir,0);
  return `<style>#cenL .cenp{display:block;width:100%;text-align:left;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:11px 12px;margin:7px 0;font:inherit;cursor:pointer}#cenL .cenp:hover,#cenL .cenp:focus-visible{border-color:var(--blue)}#cenL .cent{display:flex;gap:8px;justify-content:space-between;align-items:flex-start}#cenL .cena{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}#cenQ,.cenapp select{padding:10px 11px;border:1px solid var(--line);border-radius:9px;background:var(--card);color:var(--ink);font:inherit}#cenF{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}#cenF [aria-pressed=true]{background:var(--blue);color:#fff}.cenapp{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-top:1px solid var(--line)}.cenapp select{width:auto;max-width:56%}@media(max-width:480px){.cenapp{flex-wrap:wrap}.cenapp select{width:100%;max-width:none}}</style>
  <div class="card" id="cardCentral"><h3>👥 Central de usuários dos apps</h3><p class="small muted">Aqui você define quem entra em cada app e com qual nível. Sem mudança, vale a função da pessoa. O Resgate Banho tem login próprio e fica fora.</p><div id="senhasBox">${S.cenAberta?'<p class="small muted">Carregando…</p>':'<button class="btn" onclick="centralAbrir()">Abrir a central</button>'}</div></div>` }
async function cenFechLer(){ const r=await fetch(LU.fechamento,{method:'POST',body:JSON.stringify({action:'acessosListar',tok:SESS.tok})}), j=await r.json(); if(!j.ok||!Array.isArray(j.lista)) throw new Error(j.msg||j.erro||'Sem resposta'); return S.cenFc=j.lista }
async function centralAbrir(){ const box=$('#senhasBox'); if(!box) return; S.cenAberta=true; if(!$('#cenL')) box.innerHTML='<p class="small muted">Carregando…</p>';
  let L; try{ [L]=await Promise.all([api('logins',{posto:S.posto}),cenFechLer().then(()=>{S.cenFcErro=''}).catch(e=>{ S.cenFc=null; S.cenFcErro=e.message||'Sem resposta' })]) }catch(e){ box.innerHTML=`<p class="small muted">${esc(e.msg||e.message)}</p><button class="btn alt sm" onclick="centralAbrir()">Tentar de novo</button>`; return }
  S.cenL=L; centralLista() }
function centralLista(){ const box=$('#senhasBox'), L=S.cenL||[], at=L.filter(x=>x.colAtivo); if(!box) return;
  const f=S.cenF||'todos', q=semAc(S.cenQ||'').toLowerCase(), G=PERFIS_LOGIN.filter(([k])=>at.some(x=>perfilLogin(x)===k));
  const base=f==='inativos'?L.filter(x=>!x.colAtivo):at.filter(x=>f==='todos'||perfilLogin(x)===f), V=base.filter(x=>!q||semAc(x.codigo+' '+x.nome).toLowerCase().includes(q)).sort((a,b)=>a.nome.localeCompare(b.nome)), sem=rec('senhaIni')?base.filter(semSenha):[];
  const nomeF=f==='todos'?'todos':((G.find(g=>g[0]===f)||[])[1]||'').replace(/^\S+\s/,''), bt=(k,t,n)=>`<button class="btn alt sm" data-cf="${k}" aria-pressed="${f===k}">${esc(t)} (${n})</button>`, ina=L.length-at.length;
  box.innerHTML=`<div class="row" style="gap:6px;flex-wrap:wrap"><input id="cenQ" type="search" placeholder="Buscar código ou nome" aria-label="Buscar código ou nome" value="${esc(S.cenQ||'')}" style="flex:1;min-width:180px"><button class="btn sm" id="cenNovo">+ Cadastrar</button><button class="btn alt sm" id="cenEsc">+ Escritório (e-mail)</button></div>
   <div id="cenF">${bt('todos','Todos',at.length)}${G.map(([k,t])=>bt(k,t.replace(/ \(.*/,''),at.filter(x=>perfilLogin(x)===k).length)).join('')}${ina?bt('inativos','Inativos',ina):''}</div>
   ${sem.length?`<div class="aviso" style="margin:8px 0"><b>${sem.length} sem senha</b>${f==='todos'?'':' em '+esc(nomeF)}. Defina uma senha inicial igual; cada um cria a sua ao entrar. <button class="btn orange sm" id="cenIni">🔑 Definir senha inicial</button></div>`:''}
   ${S.cenFcErro?`<p class="small muted">💰 Conferência de Caixas: não consegui ler a lista (${esc(S.cenFcErro)}).</p>`:''}
   <div id="cenL">${V.map(x=>`<button class="cenp" data-cp="${esc(x.codigo)}"><span class="cent"><span><b>${esc(x.nome)}</b><br><span class="small muted">${esc(x.codigo)} · ${esc(x.funcao||PAPEL_N[x.papel]||'')}${x.ultimoUso?' · usou em '+esc(cenDia(x.ultimoUso)):''}</span></span>${cenSit(x)}</span>
     <span class="cena">${CEN_APPS.map(([id,ic,n])=>{ const k=cenNivel(x,id); if(id==='fechamento'&&!S.cenFc||id==='parciais'&&k.v==='base') return ''; return k.v?`<span class="pill ${k.reg&&id!=='fechamento'?'info':''}">${ic} ${esc(n.split(' ')[0])}${/^(sim|lider)$/.test(k.v)?'':': '+esc(cenNomeNiv(id,k.v).split(' (')[0])}</span>`:k.reg?`<span class="pill bad">🚫 ${esc(n.split(' ')[0])}</span>`:'' }).join('')||'<span class="small muted">Só Parciais e chat</span>'}</span></button>`).join('')||'<p class="small muted">Ninguém encontrado.</p>'}</div>
   <p class="small muted">⭐ Administrador: toque na pessoa e escolha em cada app (só um administrador vê essa opção). Azul = mudado por você. 🚫 = bloqueado por você. Todos com login ativo entram no Parciais e no chat.</p>`;
  $('#cenQ').oninput=e=>{ S.cenQ=e.target.value; clearTimeout(S._cenT); S._cenT=setTimeout(()=>{ centralLista(); const i=$('#cenQ'); i.focus(); i.setSelectionRange(i.value.length,i.value.length) },250) };
  $$('[data-cf]',box).forEach(b=>b.onclick=()=>{ S.cenF=b.dataset.cf; centralLista() });
  $$('[data-cp]',box).forEach(b=>b.onclick=()=>centralPessoa(L.find(x=>x.codigo===b.dataset.cp)));
  $('#cenNovo').onclick=()=>formLogin(cfgDe(S.posto),null,L); $('#cenEsc').onclick=()=>formLoginEsc(null,L); if($('#cenIni')) $('#cenIni').onclick=()=>senhaInicial(sem,f==='todos'?'':nomeF) }
/** Ver a venda dos colegas: sem marcar: caixa só vê a própria, os outros como antes; true/false valem no Parciais e no PDV Fechamento. */
const cenPista=x=>!cenGer(x)&&!/^(gerente|lider|triagem|auditoria|financeiro)$/.test(x.papel||'');
const cenCol=x=>((S.cfgs[S.posto]||{}).verColega||{})[x.codigo.toLowerCase()];
const cenColHtml=x=>`<div class="cenapp"><span>👀 <b>Vê a venda dos colegas?</b><br><span class="small muted">Vale no Parciais e no PDV Fechamento</span></span>${cenPista(x)?`<select id="cenCol" aria-label="Vê a venda dos colegas?"><option value="*">${/caixa/i.test(x.funcao||'')?'Padrão: só a própria':'Como está hoje'}</option><option value="1" ${cenCol(x)===true?'selected':''}>✓ Vê</option><option value="0" ${cenCol(x)===false?'selected':''}>🚫 Não vê</option></select>`:'<span class="small muted">Segue a regra do líder ou do gerente</span>'}</div>`;
function centralPessoa(x){ const L=S.cenL, g=cenGer(x), me=x.codigo.toLowerCase()===String(S.eu?.codigo||'').toLowerCase();
  const lin=([id,ic,n,nv])=>{ const k=cenNivel(x,id), tit=`<span>${ic} <b>${esc(n)}</b><br><span class="small muted">Pela função: ${esc(cenNomeNiv(id,k.pr))}</span></span>`;
    if(id==='fechamento'){ if(!S.cenFc) return `<div class="cenapp">${tit}<span class="small muted">Só quem gerencia esse app muda</span></div>`;
      return `<div class="cenapp">${tit}<select data-cen="${id}" aria-label="${esc(n)}"><option value="*">Padrão da função</option>${nv.map(([v,t])=>`<option value="${v}" ${k.reg&&k.v===v?'selected':''}>${esc(t)}</option>`).join('')}</select></div>` }
    const adm=CEN_ADM.includes(id), ehA=k.v==='ADMIN'&&k.reg, podeA=adm&&souAdmin()&&x.tipo!=='pin', opA=podeA||ehA?`<option value="ADMIN" ${ehA?'selected':''}>⭐ Administrador</option>`:'';
    if(ehA&&!souAdmin()) return `<div class="cenapp">${tit}<span class="pill info">⭐ Administrador</span></div>`;
    if(g||id==='parciais'){ if(!opA) return `<div class="cenapp">${tit}<span class="small muted">${id==='parciais'?'Pela função':'Vem do cadastro'}</span></div>`;
      return `<div class="cenapp">${tit}<select data-cen="${id}" aria-label="${esc(n)}"><option value="*">${id==='parciais'?'Pela função':'Vem do cadastro'}</option>${opA}</select></div>` }
    return `<div class="cenapp">${tit}<select data-cen="${id}" aria-label="${esc(n)}"><option value="*">Padrão da função</option>${nv.map(([v,t])=>`<option value="${v}" ${k.reg&&k.v===v?'selected':''}>${esc(t)}</option>`).join('')}${opA}<option value="" ${k.reg&&k.v===''?'selected':''}>🚫 Bloqueado</option></select></div>` };
  const d=dlgLargo(`<h3 style="margin:0">${esc(x.nome)}</h3><p class="small muted" style="margin:2px 0 8px">Código ${esc(x.codigo)} · ${esc(x.funcao||PAPEL_N[x.papel]||'')} · ${x.tipo==='pin'?'PIN de 4 números':'senha de 6 ou mais'} ${cenSit(x)}</p>
   ${x.colAtivo?cenColHtml(x)+CEN_APPS.map(lin).join(''):'<p>Esta pessoa está inativa no cadastro e não entra em nenhum app. Para voltar, toque em Cadastro.</p>'}<p class="small muted" role="status" id="cenMsg" style="min-height:20px">${x.colAtivo?'Cada mudança é salva na hora e vale nos outros apps em até 10 minutos.':''}</p>
   <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn alt sm" data-op="ed">Cadastro</button>${x.colAtivo?`<button class="btn alt sm" data-op="pv">Senha provisória</button>${me?'':`<button class="btn alt sm" data-op="${x.bloqueado?'at':'de'}">${x.bloqueado?'Ativar login':'Desativar login'}</button>`}`:''}${me?'':'<button class="btn danger sm" data-op="ex">Excluir login</button>'}</div>`);
  $$('[data-op]',d).forEach(b=>b.onclick=()=>{ d.close(); loginAcao(b.dataset.op,x,L,cfgDe(S.posto)) });
  const cc=$('#cenCol',d); if(cc){ let ant=cc.value; cc.onchange=async()=>{ const m=$('#cenMsg',d), v=cc.value; cc.disabled=true; m.style.color=''; m.textContent='Salvando…';
    try{ const M=await api('verColegaSalvar',{posto:S.posto,codigo:x.codigo,valor:v==='*'?null:v==='1'}); S.cfgs[S.posto].verColega=M; if(ED&&ED.codigo===S.posto) ED.verColega=JSON.parse(JSON.stringify(M)); ant=v; m.textContent='✓ Salvo. Vale nos dois apps na próxima vez que a pessoa abrir.' }catch(e){ cc.value=ant; m.style.color='var(--bad)'; m.textContent='Não salvou. '+(e.msg||e.message||'') } cc.disabled=false } }
  $$('[data-cen]',d).forEach(s=>{ let ant=s.value; s.onchange=async()=>{ const id=s.dataset.cen, v=s.value, m=$('#cenMsg',d), n=CEN_APPS.find(a=>a[0]===id)[2]; const S_=$$('[data-cen]',d); S_.forEach(i=>i.disabled=true); m.style.color=''; m.textContent='Salvando…';
    try{ if(id==='fechamento') await cenFechSalvar(x,v==='*'?null:v); else { const M=await api('acessoAppSalvar',{posto:S.posto,codigo:x.codigo,app:id,valor:v==='*'?null:v}); S.cfgs[S.posto].acessoApps=M; if(ED&&ED.codigo===S.posto) ED.acessoApps=JSON.parse(JSON.stringify(M)) }
      ant=v; m.textContent=`✓ ${n}: ${cenNomeNiv(id,cenNivel(x,id).v)}`; centralLista() }
    catch(e){ s.value=ant; m.style.color='var(--bad)'; m.textContent='Não salvou. '+(e.msg||e.message||'') } S_.forEach(i=>i.disabled=false) } }) }
/** Lista da Conferência de Caixas: lê de novo antes de gravar, para não apagar mudança feita lá. */
async function cenFechSalvar(x,nivel){ const c=x.codigo.toLowerCase(), l=(await cenFechLer()).filter(a=>String(a.codigo).toLowerCase()!==c).map(a=>({codigo:a.codigo,nivel:a.nivel})); if(nivel) l.push({codigo:x.codigo,nivel});
  const j=await (await fetch(LU.fechamento,{method:'POST',body:JSON.stringify({action:'acessosSalvar',tok:SESS.tok,lista:l})})).json(); if(!j.ok) throw new Error(j.msg||j.erro||'Sem resposta'); S.cenFc=j.lista;
  if(!cenGer(x)) try{ S.cfgs[S.posto].acessoApps=await api('acessoAppSalvar',{posto:S.posto,codigo:x.codigo,app:'fechamento',valor:nivel?'sim':null}) }catch(e){} }
