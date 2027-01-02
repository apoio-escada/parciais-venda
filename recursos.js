/* Parciais de Venda 2.66.0 (28/12/2026) – recursos com liga/desliga (Ajustes › 🔌 Recursos: ligar e desligar).
   Carregado antes do script principal do index.html: aqui só ficam funções, usadas depois que o app abre. Guardado em cfg.rec. */
const REC_GRUPOS=[
 ['🔐 Acesso e senha',[
  ['senhaInat','Pedir a senha de novo quando ficar sem uso',true],
  ['senhaInatMin','Minutos sem uso até pedir a senha',60,'num',5,720],
  ['senhaIni','Botão "Senha inicial para quem não tem" em Logins por perfil',true],
  ['senhaFraca','Quem usa senha fácil (123456, o próprio código…) precisa trocar',true],
  ['senhaFracaGer','Gerente pode deixar essa troca para depois',true],
  ['banhoLogin','Caixa logado no painel do Banho entra nos outros apps sem digitar o PIN de novo',true],
  ['logNomes','Tela de login: digitar o código ou o nome e escolher na lista (mostra só o código e dois nomes)',true],
  ['sesOn','O login vence quando a pessoa passa muitos dias sem usar nenhum app (pede o código e a senha de novo; o Banho fica fora)',true],
  ['sesDias','Dias sem uso até o login vencer',30,'num',1,365]]],
 ['💾 Cópia das planilhas',[
  ['copOn','Copiar todo dia, de madrugada, as planilhas dos apps para uma pasta privada do Drive (guarda as últimas 14; avisa por e-mail se falhar)',true],
  ['copHora','Hora da cópia','02','sel',Array.from({length:6},(_,i)=>[String(i).padStart(2,'0'),String(i).padStart(2,'0')+':00'])]]],
 ['💬 Chat e anotações',[
  ['gerListas','Gerentes aparecem nas listas de pessoas (chat, anotações, tarefas, chamados)',true],
  ['chatTodos','Chat mostra todos os colaboradores do posto e dos outros postos; sem acesso fica apagado',true],
  ['chatStatus','Bolinha de status no chat (🟢 usando · 🟡 3 min parado · 🔴 10 min · sem cor = offline)',true],
  ['chatRapido','Mensagens quase na hora enquanto a conversa está aberta',true],
  ['chatApps','Botão 💬 do chat nos apps que não têm chat próprio (Troca, Encerrante, Caixas, Relatórios, Banho e os novos)',true],
  ['notaFiltros','Anotações com filtros no topo (para conferir, com resposta, abertas…) e busca; o formulário abre no botão ➕',true],
  ['notaDepois','Aviso das anotações só aparece depois dos foguetes e do resumo das vendas',true],
  ['chatAviso','Avisar na tela quando chegar mensagem (mostra só quem mandou)',true]]],
 ['🎯 Metas e entrada',[
  ['entradaOrdem','Ordem ao entrar no app','seq','sel',[['seq','Foguetes, depois as vendas'],['junto','Foguetes por cima das vendas, como era antes']]],
  ['fogLeve','Foguetes leves e rápidos (não travam no celular)',true],
  ['cartLider','Resumo ao entrar mostra também: ontem até 23:59, plantão do líder de agora e o mês do líder (positivo ou negativo)',true],
  ['plmReal','Planilha de metas da equipe: preencher sozinha o realizado, a diferença e a % do dia',true],
  ['metaSup','Quem já bateu a meta do mês ganha meta do dia nova: a do líder ou a dos melhores dias dele',true],
  ['metaSupModo','Meta do dia automática de quem já bateu o mês','tres','sel',[['tres','Média dos 3 melhores dias de venda do mês'],['semana','Média do melhor dia da semana dele'],['melhor','Igual ao melhor dia de venda do mês']]],
  ['lidRegra','Venda e meta de quem passa por dois líderes no turno (ex.: 10h às 22h)','atual','sel',[['atual','Como está hoje: venda pelo início, meta pelas horas'],['inicio','Tudo com o líder do início do turno'],['horas','Tudo dividido pelas horas com cada líder']]],
  ['eqCaixa','Metas mostra a equipe do líder de caixa (todos os caixas)',true]]],
 ['📋 Relatórios',[
  ['relMenu','Como escolher o relatório','lado','sel',[['lado','Menu ao lado (no celular vira lista)'],['lista','Lista para escolher'],['botoes','Botões, como era antes']]],
  ['tipoAuto','Parcial: o horário do relatório define sozinho se é fechamento ou acompanhamento (líder não troca)',true],
  ['pfOn','Lembrete no Início quando faltar parcial ou relatório por vendedor (comissão), ou quando a venda dos colaboradores não bater com a do posto',true],
  ['pfJanela','Abrir esse lembrete na frente da tela na hora marcada, uma vez por dia',true],
  ['pfHora','Hora do lembrete','10:23','hora'],
  ['pfTol','Avisar quando a diferença passar de (litros ou R$)',20,'num',1,1000],
  ['pfJust','Gerente e líder de caixa podem justificar a diferença entre colaboradores e posto (o lembrete some)',true],
  ['pfLancou','No aviso da parcial que o líder não enviou, mostrar quem lançou depois e a que horas',true],
  ['parcRk','Ranking de parciais anexadas e não anexadas no Início, abaixo dos preços (líderes, triagem, líder de caixa e gerente)',true],
  ['envOutros','Gerente, triagem e líder de caixa aparecem em "Quem está enviando" (a venda continua do líder de plantão)',true],
  ['envMenor','Avisar antes de salvar um relatório com menos venda que o anterior do mesmo dia',true],
  ['distribui','Anexar aceita relatórios de todos os apps e manda para o app certo (menos o Banho)',true],
  ['emoMeta','Imagem da parcial: dois emojis só quando bater a meta do dia (desligado: volta à projeção)',true],
  ['relAnexos','Cada relatório aceita anexos próprios',true]]],
 ['📦 Estoque',[
  ['setores','Setor 1 e pista: saldo separado, transferências com quem fez, o que levar e melhor horário',true],
  ['setDias','Dias de venda que a pista deve aguentar (para a lista do que levar)',2,'num',1,15]]],
 ['👥 Usuários dos apps',[
  ['central','Central de usuários: o acesso de cada pessoa a cada app é definido aqui, no Parciais (desligado: volta a valer só a função)',true]]],
 ['🧭 Menus e avisos',[
  ['sairTopo','Botão Sair (desligar) no alto, à direita, em todos os apps do login único',true],
  ['gestao','Menu "Escala e metas" embaixo (gerente, administrador e líder de caixa)',true],
  ['trocaMenu','Menu "Troca de Óleo" embaixo: O.S. feitas e excluídas, ranking dos trocadores, clientes, pós-venda e mais usados (líder, triagem, gerente e administrador)',true],
  ['precoBt','Botão de preço no Início (gerente edita, os outros sugerem)',true],
  ['obrigTxt','Obrigações do líder explicadas (quais faltam)',true]]],
 ['🔄 Atualização dos apps',[
  ['atuOn','Todos os apps se atualizam sozinhos, sem fechar e abrir (só quando ninguém está usando a tela)',true],
  ['atuHora','Horário fixo de atualização, todo dia','04','sel',Array.from({length:24},(_,i)=>{ const h=String(i).padStart(2,'0'); return [h,h+':00'] })],
  ['atuMin','Minutos sem uso para entrar a versão nova',3,'num',1,60]]],
 ['✨ Visual',[
  ['numSobe','Números sobem até o valor ao abrir a tela',true],
  ['numSeg','Duração do efeito (segundos)',1.2,'num',0.3,5]]]];
const REC_DEF=Object.fromEntries(REC_GRUPOS.flatMap(g=>g[1]).map(x=>[x[0],x[2]]));
/* 2.61.0: o menu Troca de Óleo vem ligado só no posto que já usa o app (Escada, 16); nos outros é opcional */
const recPadrao=(k,cfg)=>k==='trocaMenu'||k==='setores'?String((cfg&&cfg.codigo)||'')==='16':REC_DEF[k];
function rec(k,cfg){ cfg=cfg||cfgDe(S.posto)||Object.values(S.cfgs||{})[0]; const v=cfg&&cfg.rec?cfg.rec[k]:undefined; return v===undefined||v===null||v===''?recPadrao(k,cfg):v }

/* ---------- Ajustes: liga/desliga e APP em uso ---------- */
function cardRecursos(dis){ const R=ED.rec||{};
  return `<div class="card" id="cardRec"><h3>🔌 Recursos: ligar e desligar</h3><p class="small muted">Vale para todos os logins deste posto. Marque ou desmarque e toque em "Salvar alterações".</p>${REC_GRUPOS.map(([g,L])=>`<div class="cat"><b>${g}</b>${L.map(([k,n,d,t,a,b])=>{ const v=R[k]===undefined?recPadrao(k,ED):R[k];
    return t==='num'?`<label class="f" style="max-width:320px;margin-top:6px">${esc(n)}<input type="number" data-rec="${k}" min="${a}" max="${b}" step="${d%1?0.1:1}" value="${esc(v)}" ${dis}></label>`
     :t==='hora'?`<label class="f" style="max-width:320px;margin-top:6px">${esc(n)}<input type="time" data-rec="${k}" value="${esc(v)}" ${dis}></label>`
     :t==='sel'?`<label class="f" style="max-width:320px;margin-top:6px">${esc(n)}<select data-rec="${k}" ${dis}>${a.map(([x,y])=>`<option value="${x}" ${v===x?'selected':''}>${esc(y)}</option>`).join('')}</select></label>`
     :`<label class="ck" style="display:block;padding:4px 0"><input type="checkbox" data-rec="${k}" ${v?'checked':''} ${dis}> ${esc(n)}</label>` }).join('')}</div>`).join('')}</div>` }
const MENUS_PESSOA=()=>[['chamados','🛠 Chamados'],['chat','💬 Chat'],['enviar','📎 Anexar/Parciais'],['gestao','🗓 Escala e metas'],['troca','🛢️ Troca de Óleo'],...MENUS_FIXOS.filter(m=>m[0]!=='inicio'&&m[0]!=='parciais')];
function cardAppUso(dis){ const P=pessoasPosto(ED).filter(k=>String(k.cod).toLowerCase()!==String(S.eu?.codigo||'').toLowerCase()), A=ED.acessoPessoa||{}, c=S.auP&&P.some(k=>String(k.cod)===S.auP)?S.auP:'', a=A[c.toLowerCase()]||null;
  const base=c?((ED.appsOcultos||{})[perfilOcultos(P.find(k=>String(k.cod)===c))]||[]):[], oc=a&&a.apps?a.apps:base, mn=(a&&a.menus)||[];
  const quem=Object.keys(A).map(x=>P.find(k=>String(k.cod).toLowerCase()===x)).filter(Boolean);
  return `<div class="card" id="cardAppUso"><h3>🧑‍💻 APP em uso: acesso de cada pessoa</h3><p class="small muted">Escolha a pessoa e defina se ela pode editar ou só ver, quais menus do Parciais e quais apps aparecem para ela. Sem regra própria, vale a regra do perfil dela.</p>
   <label class="f" style="max-width:380px">Pessoa<select id="auP"><option value="">Escolha…</option>${P.map(k=>`<option value="${esc(k.cod)}" ${String(k.cod)===c?'selected':''}>${esc(nomeKc(k))}${k.funcao?' – '+esc(k.funcao):''}${A[String(k.cod).toLowerCase()]?' ✎':''}</option>`).join('')}</select></label>
   ${c?`<div data-auform="${esc(c)}"><label class="ck" style="display:block;margin:6px 0"><input type="checkbox" id="auOn" ${a?'checked':''} ${dis}> <b>Usar regra própria para esta pessoa</b></label>
    <label class="f" style="max-width:380px">No Parciais ela pode<select id="auM" ${dis}><option value="editar" ${!a||a.modo!=='ver'?'selected':''}>Editar (conforme o perfil dela)</option><option value="ver" ${a&&a.modo==='ver'?'selected':''}>Só visualizar (anotações e chat continuam)</option></select></label>
    <div class="grid2"><div><b class="small">Menus do Parciais</b>${MENUS_PESSOA().map(([id,n])=>`<label class="ck" style="display:block;padding:2px 0"><input type="checkbox" data-aum="${id}" ${mn.includes(id)?'':'checked'} ${dis}> ${esc(n)}</label>`).join('')}</div>
    <div><b class="small">Apps no menu ▦ Apps</b>${APPS_LU.filter(x=>x[0]!=='parciais').concat([['fechamento','💰 Conferência de Caixas'],['pdvfechamento','🧮 PDV Fechamento'],['banho','🚿 Resgate Banho']]).map(([id,n])=>`<label class="ck" style="display:block;padding:2px 0"><input type="checkbox" data-aua="${id}" ${oc.includes(id)?'':'checked'} ${dis}> ${esc(n)}</label>`).join('')}<p class="small muted">Isto mostra ou esconde o app no menu. Para liberar ou bloquear o app de verdade, use a Central de usuários, no começo dos Ajustes.</p></div></div></div>`:''}
   <p class="small">${quem.length?'Com regra própria: '+quem.map(k=>esc(nomeKc(k))).join(', '):'Ninguém com regra própria ainda.'}</p></div>` }
function perfilOcultos(k){ if(!k) return ''; const f=semAc(k.funcao||''); return k.papel==='gerente'?'':/TRIAGEM/.test(f)?'triagem':/^LIDER$/.test(f)?'lider':'f:'+f }
function lerRecursos(el){ if(el.querySelector('[data-rec]')){ const R={...(ED.rec||{})}; $$('[data-rec]',el).forEach(i=>{ const k=i.dataset.rec; R[k]=i.type==='checkbox'?i.checked:i.type==='number'?Math.max(+i.min,Math.min(+i.max,parseFloat(i.value)||REC_DEF[k])):i.value }); ED.rec=R }
  const f=el.querySelector('[data-auform]'); if(f){ const A={...(ED.acessoPessoa||{})}, c=f.dataset.auform.toLowerCase(); if($('#auOn',f).checked) A[c]={modo:$('#auM',f).value,menus:$$('[data-aum]',f).filter(i=>!i.checked).map(i=>i.dataset.aum),apps:$$('[data-aua]',f).filter(i=>!i.checked).map(i=>i.dataset.aua)}; else delete A[c]; ED.acessoPessoa=A } }
function ligarRecursos(el){ const s=$('#auP',el); if(s) s.onchange=()=>{ lerCampos(el); S.auP=s.value; vAjustes().then(()=>$('#cardAppUso')?.scrollIntoView({block:'start'})) };
  const f=el.querySelector('[data-auform]'); if(f) f.addEventListener('change',e=>{ if(e.target.id!=='auOn') $('#auOn',f).checked=true }) }
const meuAcesso=cfg=>((cfg&&cfg.acessoPessoa)||{})[String(S.eu?.codigo||'').toLowerCase()]||null;
const podeTroca=cfg=>!!S.eu&&S.mode==='api'&&S.posto!=='REDE'&&(S.eu.admin||['gerente','lider','triagem'].includes(S.eu.papel))&&!!rec('trocaMenu',cfg);
const menuVedado=(cfg,v)=>{ if(v==='troca') return !podeTroca(cfg)||!!meuAcesso(cfg)?.menus?.includes('troca'); if(v==='gestao') return !podeGestao(cfg)||!!meuAcesso(cfg)?.menus?.includes('gestao'); return !S.eu?.admin&&!!meuAcesso(cfg)?.menus?.includes(v==='parciais'?'enviar':v) };

/* ---------- pessoas do posto: escala + gerentes e outros logins (o Diego não está na escala) ---------- */
function pessoasPosto(cfg){ const L=(cfg?.colaboradores||[]).filter(k=>k.ativo!==false&&k.cod); if(!rec('gerListas',cfg)) return L; const tem=new Set((cfg?.colaboradores||[]).map(k=>String(k.cod).toLowerCase()));
  return L.concat((S.pessoas?.pessoas||[]).filter(p=>p.p===String(cfg?.codigo)&&!tem.has(String(p.c).toLowerCase())).map(p=>({cod:p.c,nome:String(p.n||'').toUpperCase(),funcao:p.f||'',papel:p.r||'',extra:true}))) }
async function carregarPessoas(){ if(S.mode!=='api') return; const ch='pessoas_'+(S.eu?.posto||''); try{ S.pessoas=S.pessoas||JSON.parse(lsGet(ch)||'null') }catch{} try{ S.pessoas=await api('chatPessoas'); lsSet(ch,JSON.stringify({pessoas:S.pessoas.pessoas,postos:S.pessoas.postos})) }catch(e){} }

/* ---------- senha de novo depois de X min sem uso ---------- */
let _ativU=0; function ativMarca(){ if(S._trava) return; const n=Date.now(); if(n-_ativU>8000){ _ativU=n; lsSet('ativ',String(n)) } }
const ativUltima=()=>Math.max(+(lsGet('ativ')||0),+((window.LU&&LU.sessao()||{}).em||0),_ativU);
function ativLigar(doc){ if(!doc||doc._ativ) return; doc._ativ=1; ['pointerdown','keydown','touchstart','wheel'].forEach(t=>doc.addEventListener(t,ativMarca,{passive:true,capture:true})) }
function ativVigia(){ ativLigar(document); clearInterval(S._ativT); S._ativT=setInterval(()=>{ $$('iframe').forEach(f=>{ try{ ativLigar(f.contentDocument) }catch(e){} }); travaChecar() },15000);
  if(!S._ativV){ S._ativV=1; document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') travaChecar() }) } }
function travaChecar(){ if(S.mode!=='api'||!S.eu||S._trava||!rec('senhaInat')) return false; const min=+rec('senhaInatMin')||60, u=ativUltima(); if(u&&Date.now()-u<min*60000) return false; travar(min); return true }
const travaLivre=()=>S._trava?S._trava.pr:Promise.resolve();
function travar(min){ let ok; const pr=new Promise(r=>ok=r); S._trava={pr}; try{ pararFoguetes() }catch(e){} document.body.classList.add('travado');
  const d=document.createElement('dialog'); d.id='travaTela'; const p=LU.pessoa()||{}, pin=p.tipo==='pin';
  d.innerHTML=`<form class="card" style="max-width:360px;margin:auto"><h3 style="margin:0 0 4px">🔒 ${esc(String(p.nome||S.eu?.nome||'').split(' ').slice(0,2).join(' '))}</h3><p class="small muted" style="margin:0 0 8px">O app ficou mais de ${min} min sem uso. Digite ${pin?'o seu PIN':'a sua senha'} para continuar de onde parou.</p>
    <label class="f">${pin?'PIN':'Senha'} do código ${esc(p.codigo||'')}<input id="tvS" type="password" autocomplete="current-password" ${pin?'inputmode="numeric" maxlength="4"':''}></label><p id="tvE" class="small" role="alert" style="color:var(--bad);min-height:18px;margin:4px 0"></p>
    <button class="btn orange" style="width:100%">Continuar</button><button type="button" class="btn alt" id="tvO" style="width:100%;margin-top:8px">Não sou eu: entrar com outro código</button></form>`;
  document.body.appendChild(d); d.oncancel=e=>e.preventDefault(); d.onclose=()=>{ if(S._trava) d.showModal() }; d.showModal(); setTimeout(()=>$('#tvS',d)?.focus(),80);
  $('#tvO',d).onclick=()=>sair();
  $('form',d).onsubmit=async e=>{ e.preventDefault(); const b=$('.btn.orange',d), s=$('#tvS',d).value; if(!s) return; b.disabled=true; b.textContent='Conferindo…'; $('#tvE',d).textContent='';
    try{ const j=await LU.relogar(s); SESS={tok:j.tok}; S._trava=null; _ativU=0; ativMarca(); document.body.classList.remove('travado'); d.close(); d.remove(); ok(); if(j.trocar) await LU.trocarObrigatorio(); else senhaFacil(); if($('.v.on')) contarNumeros($('.v.on')) }
    catch(er){ $('#tvE',d).textContent=er.message||'Senha incorreta.'; b.disabled=false; b.textContent='Continuar'; $('#tvS',d).select() } } }
/** Senha fácil: a pessoa troca agora (o gerente pode deixar para depois, se estiver ligado). */
async function senhaFacil(){ if(LU.sessao()?.trocar) return LU.trocarObrigatorio(); if(S._sfOk||S.eu?.admin||!rec('senhaFraca')||!LU.sessao()?.fraca) return; S._sfOk=1; const g=S.eu?.papel==='gerente'&&rec('senhaFracaGer'); await LU.trocarFraca(!g) }

/* ---------- 2.60.0: senha inicial para quem ainda não tem ---------- */
const semSenha=x=>!x.temSenha&&!x.bloqueado&&x.colAtivo&&x.papel!=='gerente'&&!/@/.test(x.codigo);
async function senhaInicial(L,tit){ const P=L.filter(semSenha).sort((a,b)=>a.nome.localeCompare(b.nome));
  const r=await dialogo(`<h3>🔑 Senha inicial${tit?': '+esc(tit):' para quem não tem'}</h3><p class="small">A mesma senha vale para as pessoas marcadas. No 1º acesso cada uma é obrigada a criar a sua. Quem não entrar no prazo perde a senha inicial.</p><p class="small" style="color:var(--bad)">Até a pessoa trocar, quem souber a senha inicial entra no lugar dela. Peça para todos entrarem logo.</p>
    <div class="grid2"><label class="f">Senha inicial (4 ou mais)<input id="siS" autocomplete="off"></label><label class="f">Vale por quantos dias<input id="siD" type="number" min="1" max="30" value="7"></label></div>
    <label class="ck"><input type="checkbox" id="siT" checked> <b>Todos (${P.length})</b></label><div style="max-height:38vh;overflow:auto">${P.map(x=>`<label class="ck" style="display:block"><input type="checkbox" data-si="${esc(x.codigo)}" checked> ${esc(x.codigo)} · ${esc(x.nome)} <span class="small muted">${esc(x.funcao||'')}</span></label>`).join('')}</div>`,
    [{t:'Cancelar',cls:'alt',v:null},{t:'Definir senha inicial',cls:'orange',ler:d=>({s:$('#siS',d).value.trim(),d:+$('#siD',d).value||7,c:$$('[data-si]',d).filter(i=>i.checked).map(i=>i.dataset.si)})}],d=>{ $('#siT',d).onchange=e=>$$('[data-si]',d).forEach(i=>i.checked=e.target.checked) });
  if(!r) return; if(r.s.length<4) return toast('Digite 4 caracteres ou mais.'); if(!r.c.length) return toast('Marque pelo menos uma pessoa.');
  try{ const j=await LU.chamar('luInicial',{tok:SESS.tok,codigos:r.c,nova:r.s,dias:r.d}); toast(`${j.feitos.length} pessoa(s) com senha inicial até ${dataBR(j.ate)}`+(j.fora.length?` · ${j.fora.length} ficaram de fora`:'')); cardSenhas() }catch(e){ toast(e.message||'Não salvou') } }

/* ---------- resumo ao entrar: ontem, plantão do líder e mês do líder ---------- */
function saldoTxt(sd,un){ return `<b style="color:${sd>=0?'var(--ok)':'var(--bad)'}">${sd>=0?'▲ positivo +':'▼ negativo −'}${fmtUc(Math.abs(sd),un)}</b>` }
function lidMes(cfg,id){ const t=hojeReal(), de=t.slice(0,8)+'01', fim=fimMes(de), a=agregarLideres(cfg.codigo,de,t)[id], aM=agregarLideres(cfg.codigo,de,fim)[id], nT=nDias(de,fim), fr=Math.max(.02,(nDias(de,t)-1+fracHoje(cfg,'comb'))/nT), mm=cfg.metasMes?.[t.slice(0,7)]?.lid?.[id]||{};
  const f=(g,q)=>{ const v=a?somaG(cfg,a.v,g):0, m=mm[q]?+mm[q]:(aM?somaG(cfg,aM.m,g):0); return {v,m,sd:v-m*fr} }; return {comb:f('comb','c'),mix:f('mix','m')} }
function cartLiderHtml(cfg,mostrouHoje){ if(!rec('cartLider',cfg)) return ''; const t=hojeReal(), on=addDias(t,-1);
  const bx=(tit,v,m,un,ex)=>`<div style="flex:1;min-width:150px;text-align:center;padding:8px;border-radius:12px;background:var(--bg2,#F4F7FB);color:var(--ink)"><div class="small muted">${tit}</div><div style="font:700 20px var(--fd)">${fmtUc(v,un)}</div><div class="small">${m?`<span style="color:${corP(v/m)}">${fmtP(v/m)}</span> da meta de ${fmtUc(m,un)}`:'sem meta'}</div>${ex?`<div class="small">${ex}</div>`:''}</div>`;
  const row=(tit,a,b)=>`<h4 style="margin:12px 0 0">${tit}</h4><div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">${a}${b}</div>`; let h='';
  const pO=ultimo(S.dias[cfg.codigo+'_'+on]); if(mostrouHoje&&pO){ const c=cfgMes(cfg,on), v=calc(c,pO.itens).v; h+=row(`🌙 Ontem (${dataBR(on).slice(0,5)}) até ${esc(pO.h)} <span class="small muted">(posto)</span>`,bx('⛽ Combustíveis',somaG(cfg,v,'comb'),metaG(c,'comb'),'L'),bx('🛒 Mix de produtos',somaG(cfg,v,'mix'),metaG(c,'mix'),'R$')) }
  const ag=lideresNoHorario(cfg,t,hmin(agoraHM()))[0], l=ag&&(cfg.lideres||[]).find(x=>x.id===ag.id);
  if(l){ const a=porHorario(cfg)?agregarLideresHorario(cfg.codigo,ag.dia,ag.dia,cfg)[l.id]:agregarLideres(cfg.codigo,ag.dia,ag.dia)[l.id]; const tP=`👤 Plantão de agora: ${esc(l.nome)} <span class="small muted">(${dataBR(ag.dia).slice(0,5)}, ${esc(l.ini)}–${esc(l.fim)})</span>`; if(a&&somaG(cfg,a.v,'comb')+somaG(cfg,a.v,'mix')<=0) h+=`<h4 style="margin:12px 0 0">${tP}</h4><p class="small" style="margin:4px 0 0">Ainda sem parcial deste plantão. Meta: <b>${fmtUc(somaG(cfg,a.m,'comb'),'L')}</b> e <b>${fmtUc(somaG(cfg,a.m,'mix'),'R$')}</b>.</p>`; else if(a) h+=row(tP,bx('⛽ Combustíveis',somaG(cfg,a.v,'comb'),somaG(cfg,a.m,'comb'),'L'),bx('🛒 Mix de produtos',somaG(cfg,a.v,'mix'),somaG(cfg,a.m,'mix'),'R$')) }
  const meu=souLider()&&S.eu?.lider?(cfg.lideres||[]).find(x=>x.id===S.eu.lider&&x.ativo!==false):null, lm=meu||l;
  if(lm){ const R=lidMes(cfg,lm.id); if(R.comb.m||R.mix.m) h+=row(`🎯 ${meu?'Seu mês':'Mês de '+esc(lm.nome)} <span class="small muted">(onde deveria estar hoje)</span>`,bx('⛽ Combustíveis',R.comb.v,R.comb.m,'L',R.comb.m?saldoTxt(R.comb.sd,'L'):''),bx('🛒 Mix de produtos',R.mix.v,R.mix.m,'R$',R.mix.m?saldoTxt(R.mix.sd,'R$'):'')) }
  return h }

/* ---------- obrigações explicadas ---------- */
function obrigPill(obs,mk,lid){ const F=obs.filter(o=>!mk[o.id+'_'+lid]), f=obs.length-F.length; if(!rec('obrigTxt')) return `<span class="pill ${F.length?'bad':'ok'}">${f}/${obs.length} obrigações</span>`;
  return `<span class="pill ${F.length?'bad':'ok'}">${F.length?`${f} de ${obs.length} obrigações feitas hoje`:'✓ obrigações de hoje feitas'}</span>${F.length?`<span class="small muted" style="display:block;margin-top:2px">Falta: ${F.map(o=>esc(o.nome)+(o.hora?' (até '+esc(o.hora)+')':'')).join(' · ')}</span>`:''}` }

/* ---------- botão de preço no Início ---------- */
function precoBotoes(b,cfg){ if(!rec('precoBt',cfg)||S.mode!=='api') return; const P=cfg.precos||PRECO_PADRAO, d=document.createElement('div'); d.className='row noprint'; d.style.cssText='gap:6px;margin:6px 0;align-items:center;flex-wrap:wrap'; $$('a[href="#estoque"]',b).forEach(a=>a.closest('p')?.remove());
  d.innerHTML=S.canEdit?'<button class="btn sm" data-pe>✏ Editar preços</button><span class="small" data-ps></span>':'<button class="btn alt sm" data-pg>💡 Sugerir mudança de preço</button><span class="small muted">O gerente recebe e confirma.</span>'; b.appendChild(d);
  const ir=()=>{ S.estAba='precos'; location.hash='#estoque' }; if($('[data-pe]',d)) $('[data-pe]',d).onclick=ir; if($('[data-pg]',d)) $('[data-pg]',d).onclick=()=>sugerirPreco(cfg,P);
  if(S.canEdit) regLer('precoSug',{de:addDias(hojeReal(),-15)}).then(L=>{ const n=L.filter(x=>x.st!=='aplicada'&&x.st!=='recusada').length, s=$('[data-ps]',d); if(n&&s){ s.innerHTML=`<a href="#estoque">${n} sugestão(ões) de preço para conferir</a>`; s.firstChild.onclick=()=>{ S.estAba='precos' } } }).catch(()=>{}) }

/* ---------- equipe do líder de caixa ---------- */
function blocoEqCaixa(cfg){ if(!rec('eqCaixa',cfg)||!(souGer()||souLidCx())) return ''; const t=hojeReal(), m0=t.slice(0,8)+'01', fm=fimMes(m0), K=(cfg.colaboradores||[]).filter(k=>k.ativo!==false&&/^CAIXA/.test(semAc(k.funcao||''))).sort((a,b)=>String(a.ini||'99').localeCompare(String(b.ini||'99'))||semAc(a.nome).localeCompare(semAc(b.nome))); if(!K.length) return '';
  const aD=colabAgg(cfg,t,t), aM=colabAgg(cfg,m0,t), T={dc:0,dm:0,c:0,m:0,mc:0,mm:0};
  const c=(v,m,un)=>`<td><b>${fmtUc(v,un)}</b>${m?`<span class="p" style="color:${corP(v/m)}">${fmtP(v/m)} de ${fmtUc(m,un)}</span>`:''}</td>`;
  const L=K.map(k=>{ const vd=String(k.cod), d=aD[vd]?.v||zeros(cfg), m=aM[vd]?.v||zeros(cfg), mt=metaColPer(cfg,k,m0,fm), x={dc:somaG(cfg,d,'comb'),dm:somaG(cfg,d,'mix'),c:somaG(cfg,m,'comb'),m:somaG(cfg,m,'mix'),mc:somaG(cfg,mt,'comb'),mm:somaG(cfg,mt,'mix')}; for(const q in T) T[q]+=x[q];
    return `<tr data-hcol="${esc(vd)}" style="cursor:pointer"><td>${esc(nomeKc(k))}<span class="p muted">${esc(k.ini?k.ini+'–'+k.fim:'')} · ${trabalha(k,t)?'trabalha hoje':'folga hoje'}</span></td>${c(x.dc,0,'L')}${c(x.dm,0,'R$')}${c(x.c,x.mc,'L')}${c(x.m,x.mm,'R$')}</tr>` }).join('');
  return `<div class="card" style="padding:10px"><h3 style="margin:0 0 4px">💰 Equipe do líder de caixa <span class="small muted">(${K.length} caixas)</span></h3><p class="small muted" style="margin:0 2px 6px">Só para acompanhar: as vendas dos caixas continuam contando para o líder do horário.</p><div class="scroll"><table class="t small"><thead><tr><th>Caixa</th><th>Hoje comb.</th><th>Hoje mix</th><th>Mês comb.</th><th>Mês mix</th></tr></thead><tbody>${L}<tr class="sub"><td>Total</td>${c(T.dc,0,'L')}${c(T.dm,0,'R$')}${c(T.c,T.mc,'L')}${c(T.m,T.mm,'R$')}</tr></tbody></table></div></div>` }

/* ---------- Relatórios: menu ao lado ou lista, e anexos de cada relatório ---------- */
function relMenuHtml(tipos){ const m=rec('relMenu'); if(m==='botoes') return `<div class="chips" role="group" aria-label="Tipo">${tipos.map(([k,t])=>`<button class="chip" data-r="${k}" aria-pressed="${S.rel===k}">${t}</button>`).join('')}</div>`;
  const s=`<label class="f relSel"${m==='lista'?' style="display:block"':''}>Relatório<select id="relEsc" data-bus="1">${tipos.map(([k,t])=>`<option value="${k}" ${S.rel===k?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  return s+(m==='lado'?`<nav class="relLado" aria-label="Relatórios">${tipos.map(([k,t])=>`<button type="button" data-r="${k}" aria-pressed="${S.rel===k}">${t}</button>`).join('')}</nav>`:'') }
async function relAnexos(box,cfg,rl,nome){ if(!box) return; box.innerHTML=''; if(!cfg||S.mode!=='api'||S.posto==='REDE'||!rec('relAnexos',cfg)) return; let L=[]; try{ L=(await regLer('relAnexo',{forcar:true})).filter(x=>x.rel===rl).reverse() }catch{} if(S.rel!==rl||!box.isConnected) return;
  const ver=meuAcesso(cfg)?.modo==='ver';
  box.innerHTML=`<details class="card" ${L.length?'open':''}><summary><b>📎 Anexos deste relatório</b> <span class="small muted">(${L.length})</span></summary>
   ${ver?'':`<div class="row" style="gap:6px;margin:8px 0;align-items:flex-end;flex-wrap:wrap"><label class="f" style="margin:0;flex:1;min-width:180px">O que é (opcional)<input id="raO" maxlength="200"></label><label class="btn alt sm" style="cursor:pointer">📎 Escolher arquivos<input type="file" id="raF" multiple hidden></label><button class="btn sm" id="raOk" disabled>Anexar</button></div><p class="small muted" id="raN" style="margin:0 0 6px">Foto, PDF, planilha… até 10 arquivos de 25 MB. Fica guardado aqui, não muda os números.</p>`}
   ${L.map(x=>`<div style="border-top:1px solid var(--line);padding:6px 0">${x.obs?`<div>${esc(x.obs)}</div>`:''}${arqsHtml(x)}<div>${porEm(x)} ${S.canEdit||x.por===S.eu?.nome?`<button class="btn alt sm" data-rax="${esc(x.id)}" aria-label="Apagar anexo">🗑</button>`:''}</div></div>`).join('')||'<p class="small muted">Nenhum anexo ainda.</p>'}</details>`;
  ligarArqs(box); const f=$('#raF',box); if(f){ f.onchange=()=>{ $('#raN',box).textContent=f.files.length?[...f.files].map(x=>x.name).join(', '):'Nenhum arquivo escolhido.'; $('#raOk',box).disabled=!f.files.length };
    $('#raOk',box).onclick=async e=>{ const b=e.currentTarget; b.disabled=true; b.textContent='Anexando…'; try{ await regSalvar('relAnexo',{rel:rl,relNome:nome,obs:$('#raO',box).value.trim()},await arqsParaEnviar([...f.files].slice(0,10))); toast('Anexado'); relAnexos(box,cfg,rl,nome) }catch(er){ b.disabled=false; b.textContent='Anexar'; toast(er.msg||'Não anexou') } } }
  $$('[data-rax]',box).forEach(b=>b.onclick=async()=>{ if(!(await confirmar('Apagar este anexo?','Apagar'))) return; try{ await regApagar('relAnexo',b.dataset.rax); relAnexos(box,cfg,rl,nome) }catch(er){ toast(er.msg||'Não apagou') } }) }

/* ---------- menu Escala e metas (gerente, administrador, líder de caixa) ---------- */
const podeGestao=cfg=>!!cfg&&S.posto!=='REDE'&&!!rec('gestao',cfg)&&(souGer()||souLidCx());
const RH_CARDS=/^(líderes|funções|colaboradores e escala|👥 equipes do mês)/i;
function gestaoLimpa(){ $('#v-ajustes')?.classList.remove('soRH'); $('#v-metas')?.classList.remove('soDef'); document.body.classList.toggle('comGestao',podeGestao(cfgDe(S.posto))&&S.canEdit) }
function gestaoMarcar(el){ $$(':scope > .card',el).forEach(c=>{ const h=c.querySelector('h3'); if(h&&RH_CARDS.test(h.textContent.trim())) c.classList.add('rhCard') }) }
async function vGestao(){ const el=$('#v-gestao'), cfg=cfgDe(S.posto); if(!podeGestao(cfg)){ el.innerHTML='<div class="card vazio">Este menu é do gerente e do líder de caixa.</div>'; return }
  const T=[['resumo','Resumo'],['posto','Meta do posto'],['equipes','Líderes e equipes'],['escala','Escala do mês'],...(S.canEdit?[['cad','Cadastro e escala'],['def','Lançar metas']]:[]),['horas','Folgas e horas extras']]; const ab=T.some(x=>x[0]===S.gsAba)?S.gsAba:'resumo'; S.gsAba=ab;
  gestaoLimpa(); ['ajustes','metas'].forEach(x=>$('#v-'+x).classList.remove('on'));
  el.innerHTML=`<h2>Escala e metas</h2><div class="chips" role="group" aria-label="Escala e metas">${T.map(([k,n])=>`<button class="chip" data-gs="${k}" aria-pressed="${ab===k}">${n}</button>`).join('')}</div><div id="gsOut"><p class="muted">Carregando…</p></div>`;
  $$('[data-gs]',el).forEach(b=>b.onclick=()=>{ S.gsAba=b.dataset.gs; vGestao() }); const out=$('#gsOut',el), vivo=()=>out.isConnected&&S.gsAba===ab&&location.hash==='#gestao';
  if(ab==='cad'){ out.innerHTML='<p class="small muted">Suba a planilha do gerente ou abra cada colaborador. No fim, toque em "Salvar alterações".</p>'; const a=$('#v-ajustes'); a.classList.add('soRH','on'); return vAjustes() }
  if(ab==='def'){ const m=$('#v-metas'); m.classList.add('soDef','on'); await vMetas(); if(vivo()) out.innerHTML=''; return }
  const t=hojeReal(), m0=t.slice(0,8)+'01'; try{ await carregarDias([cfg.codigo],ab==='horas'?t.slice(0,5)+'01-01':m0,t); await carregarEquipesMes(cfg,t.slice(0,7)) }catch{} if(!vivo()) return;
  if(ab==='escala') return blocoEscala(Object.assign(out,{innerHTML:''}),cfg);
  if(ab==='horas') return relBanco(out,cfg,t.slice(0,5)+'01-01',t);
  if(ab==='posto') return gsPosto(out,cfg); if(ab==='equipes') return gsEquipes(out,cfg); gsResumo(out,cfg) }
const gsBotoes=()=>`<div class="row noprint" style="gap:6px;flex-wrap:wrap;margin:8px 0"><button class="btn sm" data-gb="esc">🖨 Imprimir escala</button><button class="btn sm" data-gb="tir">🖨 Metas individuais (imprimir)</button>${S.canEdit?'<button class="btn alt sm" data-gb="plan">⬇ Baixar escala e metas (planilha)</button>':''}</div>`;
function gsLigar(out,cfg){ const mes=hojeReal().slice(0,7), F={esc:()=>pedirImpressaoEscala(cfg,mes),tir:()=>pedirMetasEquipe(cfg),plan:()=>{ const m=cfg.metasMes?.[mes]||{}; baixarAbaMetas(cfg,mes,m.cat||{},m.col||{}) }}; $$('[data-gb]',out).forEach(b=>b.onclick=()=>F[b.dataset.gb]()) }
function gsResumo(out,cfg){ const t=hojeReal(), c=cfgMes(cfg,t), n=+fimMes(t.slice(0,8)+'01').slice(8), K=(cfg.colaboradores||[]).filter(k=>k.ativo!==false), hj=K.filter(k=>trabalha(k,t)), fn={}; K.forEach(k=>{ const f=k.funcao||'Sem função'; fn[f]=fn[f]||[0,0]; fn[f][0]++; if(trabalha(k,t)) fn[f][1]++ });
  const semM=K.filter(k=>vendeK(cfg,k)&&!ehLiderK(cfg,k)&&!cfg.metasMes?.[t.slice(0,7)]?.col?.[k.cod]), semH=K.filter(k=>!k.ini), semE=K.filter(k=>!(k.escalas||[]).length&&!k.escala);
  const bx=(a,b,d)=>`<div class="card" style="margin:0"><div class="small muted">${a}</div><div style="font:700 22px var(--fd)">${b}</div><div class="small">${d}</div></div>`;
  out.innerHTML=`${gsBotoes()}<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">${bx('⛽ Meta de combustíveis no mês',fmtUc(metaG(c,'comb')*n,'L'),fmtUc(metaG(c,'comb'),'L')+' por dia')}${bx('🛒 Meta do mix no mês',fmtUc(metaG(c,'mix')*n,'R$'),fmtUc(metaG(c,'mix'),'R$')+' por dia')}${bx('👥 Colaboradores ativos',K.length,hj.length+' trabalham hoje')}${bx('⭐ Líderes com plantão',(cfg.lideres||[]).filter(l=>l.ativo!==false).length,(lideresNoHorario(cfg,t,hmin(agoraHM())).map(x=>'Agora: '+esc(cfg.lideres.find(l=>l.id===x.id)?.nome||''))[0]||''))}</div>
   ${semM.length||semH.length||semE.length?`<div class="aviso" style="margin:10px 0"><b>Para conferir</b>${semM.length?`<div class="small">Sem meta individual neste mês (${semM.length}): ${semM.slice(0,12).map(k=>esc(nomeKc(k))).join(', ')}${semM.length>12?'…':''}</div>`:''}${semH.length?`<div class="small">Sem horário (${semH.length}): ${semH.map(k=>esc(nomeKc(k))).join(', ')}</div>`:''}${semE.length?`<div class="small">Sem escala definida (${semE.length}): ${semE.map(k=>esc(nomeKc(k))).join(', ')}</div>`:''}</div>`:''}
   <div class="card"><h3>Por função</h3><div class="scroll"><table class="t small"><thead><tr><th>Função</th><th>Ativos</th><th>Hoje</th></tr></thead><tbody>${Object.entries(fn).sort((a,b)=>b[1][0]-a[1][0]).map(([f,x])=>`<tr><td>${esc(f)}</td><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</tbody></table></div></div>`; gsLigar(out,cfg) }
function gsPosto(out,cfg){ const t=hojeReal(), ano=+(S.gsAno||t.slice(0,4)), cats=cfg.categorias, T={c:0,m:0}, tc={};
  const L=[...Array(12)].map((_,i)=>{ const m0=`${ano}-${pad(i+1)}-01`, n=+fimMes(m0).slice(8), c=cfgMes(cfg,m0), a=metaG(c,'comb'), b=metaG(c,'mix'); T.c+=a*n; T.m+=b*n; const tem=!!cfg.metasMes?.[m0.slice(0,7)]; return `<tr class="${m0.slice(0,7)===t.slice(0,7)?'sub':''}"><td>${pad(i+1)}/${ano}<span class="p ${tem?'muted':''}">${tem?'lançada':'usa a meta padrão'}</span></td><td>${fmtUc(a,'L')}</td><td><b>${fmtUc(a*n,'L')}</b></td><td>${fmtUc(b,'R$')}</td><td><b>${fmtUc(b*n,'R$')}</b></td>${cats.map(k=>{ const v=(c.categorias.find(x=>x.id===k.id)?.meta||0)*n; tc[k.id]=(tc[k.id]||0)+v; return `<td>${fmtUc(v,k.un)}</td>` }).join('')}</tr>` }).join('');
  out.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Meta do posto em ${ano}</h3><div class="row" style="gap:6px"><button class="btn alt sm" data-ga="-1">‹ ${ano-1}</button><button class="btn alt sm" data-ga="1">${ano+1} ›</button></div></div><p class="small muted">Meta do dia e do mês de cada mês do ano. Para mudar: aba Lançar metas.</p><div class="scroll"><table class="t small"><thead><tr><th>Mês</th><th>Comb. por dia</th><th>Comb. no mês</th><th>Mix por dia</th><th>Mix no mês</th>${cats.map(k=>`<th>${esc(k.nome)} (mês)</th>`).join('')}</tr></thead><tbody>${L}<tr class="sub"><td>Ano</td><td></td><td>${fmtUc(T.c,'L')}</td><td></td><td>${fmtUc(T.m,'R$')}</td>${cats.map(k=>`<td>${fmtUc(tc[k.id],k.un)}</td>`).join('')}</tr></tbody></table></div></div>`;
  $$('[data-ga]',out).forEach(b=>b.onclick=()=>{ S.gsAno=ano+ +b.dataset.ga; gsPosto(out,cfg) }) }
function gsEquipes(out,cfg){ const t=hojeReal(), mes=t.slice(0,7), m0=mes+'-01', fm=fimMes(m0), ord=(a,b)=>String(a.ini||'99').localeCompare(String(b.ini||'99'))||String(a.funcao||'').localeCompare(String(b.funcao||''))||semAc(a.nome).localeCompare(semAc(b.nome));
  const G=(cfg.lideres||[]).filter(l=>l.ativo!==false).map(l=>({l,K:plmEquipe(cfg,l.id,mes).slice().sort(ord),mt:cfg.metasMes?.[mes]?.lid?.[l.id]||{}})); const cx=(cfg.colaboradores||[]).filter(k=>k.ativo!==false&&/^CAIXA/.test(semAc(k.funcao||''))).sort(ord); if(cx.length&&rec('eqCaixa',cfg)) G.push({l:{nome:'Líder de caixa (todos os caixas)'},K:cx,mt:{},cx:true});
  out.innerHTML=gsBotoes()+G.map(g=>{ const T={c:0,m:0}; const rows=g.K.map(k=>{ const mm=metaColPer(cfg,k,m0,fm), md=metaDiaColab(cfg,k,t)||zeros(cfg), a=somaG(cfg,mm,'comb'), b=somaG(cfg,mm,'mix'); T.c+=a; T.m+=b; let n=0; for(let d=m0;d<=fm;d=addDias(d,1)) if(trabalha(k,d)) n++; return `<tr><td>${esc(k.ini?k.ini+'–'+k.fim:'—')}</td><td>${esc(nomeKc(k))}</td><td>${esc(k.funcao||'sem função')}</td><td>${n}</td><td>${fmtUc(somaG(cfg,md,'comb'),'L')}</td><td><b>${fmtUc(a,'L')}</b></td><td>${fmtUc(somaG(cfg,md,'mix'),'R$')}</td><td><b>${fmtUc(b,'R$')}</b></td></tr>` }).join('');
    return `<div class="card"><h3 style="margin:0">${g.cx?'💰':'⭐'} ${esc(g.l.nome)}</h3><p class="small" style="margin:4px 0">${g.l.ini?esc(g.l.ini+'–'+g.l.fim)+' · ':''}equipe de <b>${g.K.length}</b>${g.cx?'':` · meta do líder no mês: <b>${fmtUc(g.mt.c?+g.mt.c:T.c,'L')}</b> e <b>${fmtUc(g.mt.m?+g.mt.m:T.m,'R$')}</b>${g.mt.c||g.mt.m?'':' <span class="muted">(soma da equipe)</span>'}`}</p><div class="scroll"><table class="t small"><thead><tr><th>Chegada</th><th>Colaborador</th><th>Função</th><th>Dias</th><th>Comb. por dia</th><th>Comb. no mês</th><th>Mix por dia</th><th>Mix no mês</th></tr></thead><tbody>${rows||'<tr><td colspan="8" class="muted">Ninguém ligado a este líder.</td></tr>'}</tbody></table></div></div>` }).join(''); gsLigar(out,cfg) }

/* ---------- números subindo até o valor ---------- */
const NUM_RE=/^((?:proj\. ?)?[+\-−]?\s*(?:R\$\s*)?[+\-−]?)(\d{1,3}(?:\.\d{3})+|\d+)(,\d{1,3})?(\s*(?:%|L|mil))?$/;
let _numL=[], _numRaf=0; function numFim(){ cancelAnimationFrame(_numRaf); _numL.forEach(o=>{ if(o.n.nodeValue===o.at) o.n.nodeValue=o.t }); _numL=[] }
function contarNumeros(raiz){ if(!raiz||S._trava||!rec('numSobe')||matchMedia('(prefers-reduced-motion: reduce)').matches||document.visibilityState!=='visible') return; const ja=new Set(_numL.map(o=>o.n)), novos=[];
  const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT,{acceptNode:n=>{ const e=n.parentElement; return !e||e.closest('script,style,input,textarea,select,option,button,#precosIni,[contenteditable]')?NodeFilter.FILTER_REJECT:NUM_RE.test(n.nodeValue.trim())?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP }}); let n;
  while((n=w.nextNode())&&novos.length<500){ if(ja.has(n)||n._numOk) continue; const t=n.nodeValue, x=t.trim(), m=NUM_RE.exec(x), v=+(m[2].replace(/\./g,'')+(m[3]?'.'+m[3].slice(1):'')); n._numOk=1; if(!v||(!m[3]&&!m[4]&&!/R\$/.test(m[1])&&!m[2].includes('.'))) continue; const r=n.parentElement.getBoundingClientRect(); if(!r.width||r.bottom<0||r.top>innerHeight*1.5) continue;
    const i=t.indexOf(x); novos.push({n,t,at:t,a:t.slice(0,i)+m[1],z:(m[4]||'')+t.slice(i+x.length),v,d:m[3]?m[3].length-1:0,mil:m[2].includes('.')}) }
  if(!novos.length) return; const T=(+rec('numSeg')||1.2)*1000, t0=performance.now(); novos.forEach(o=>{ o.t0=t0; o.T=T }); _numL.push(...novos); cancelAnimationFrame(_numRaf);
  const passo=ag=>{ _numL=_numL.filter(o=>{ if(!o.n.isConnected||o.n.nodeValue!==o.at) return false; const k=Math.min(1,Math.max(0,(ag-o.t0)/o.T)); if(k>=1){ o.n.nodeValue=o.t; return false } const q=o.v*(1-Math.pow(1-k,3)); o.at=o.a+q.toLocaleString('pt-BR',{minimumFractionDigits:o.d,maximumFractionDigits:o.d,useGrouping:o.mil})+o.z; o.n.nodeValue=o.at; return true }); if(_numL.length) _numRaf=requestAnimationFrame(passo) }; passo(t0) }
function numVigia(){ if(S._numV) return; S._numV=1; let t=null, ate=Date.now()+8000; window.addEventListener('hashchange',()=>{ ate=Date.now()+5000 }); ['pointerdown','keydown','beforeprint'].forEach(e=>window.addEventListener(e,numFim,true));
  new MutationObserver(()=>{ if(Date.now()>ate) return; clearTimeout(t); t=setTimeout(()=>$$('section.v.on').forEach(contarNumeros),60) }).observe($('main'),{childList:true,subtree:true}) }

/* ---------- partida ---------- */
function recIniciar(){ if(S.mode!=='api') return; ativVigia(); numVigia(); const p=travaChecar(); if(!p){ ativMarca(); travaLivre().then(()=>setTimeout(senhaFacil,1500)) } setTimeout(carregarPessoas,1500) }
