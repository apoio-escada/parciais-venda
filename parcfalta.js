/* Parciais de Venda 2.68.0 (28/12/2026) – lembrete no Início: dias sem o relatório por vendedor (comissão), relatório que parou no meio do dia,
   venda dos colaboradores que não bate com a do posto e parcial de fechamento de hoje que não subiu. Liga/desliga: Ajustes › Recursos › Relatórios (pfOn). */
const pfVe=()=>S.mode==='api'&&(souGer()||souLider()||S.eu?.papel==='triagem'||souLidCx());
/** Pendências do mês (no começo do mês, também os últimos 7 dias). null = ainda não dá para saber (vendas não carregaram). */
function pfLista(cfg){ const t=hojeReal(), ate=addDias(t,-1), m0=t.slice(0,8)+'01', s7=addDias(t,-7); const de=m0<s7?m0:s7, out=[];
  if(S._vendErro||!Object.keys(S.vend).some(k=>k.startsWith(cfg.codigo+'_'))) return null;
  const tol=+rec('pfTol',cfg)||20;
  for(let d=de;d<=ate;d=addDias(d,1)){ const u=ultimo(S.vend[cfg.codigo+'_'+d]);
    if(!u){ out.push({d,t:'sem',txt:'falta o relatório por vendedor (comissão)'}); continue }
    if(hmin(u.h)<1395){ out.push({d,t:'meio',txt:`o relatório por vendedor parou às ${u.h}; falta o do dia inteiro`}); continue }
    const c=conferenciaVend(cfg,d); if(c&&!c.sem&&(Math.abs(c.dc)>=tol||Math.abs(c.dx)>=tol)&&!pfJust(cfg,d,c)) out.push({d,t:'dif',dc:c.dc,dx:c.dx,txt:`colaboradores não batem com o posto: ${[Math.abs(c.dc)>=tol?(c.dc<0?'faltam ':'sobram ')+fmtN(Math.abs(c.dc),0)+' L em combustível':'',Math.abs(c.dx)>=tol?(c.dx<0?'faltam ':'sobram ')+fmtR(Math.abs(c.dx))+' no mix':''].filter(Boolean).join(' e ')}. Suba os dois relatórios do dia inteiro de novo${pfPodeJust(cfg)?' ou justifique':rec('pfJust',cfg)?' ou peça ao gerente para justificar':''}`}) }
  const ag=new Date(); parcEsperadas(cfg,t).forEach(x=>{ if(x.t==='vend'||x.feita) return; const lim=new Date(t+'T'+x.h+':00'); lim.setMinutes(lim.getMinutes()+(+((cfg.alertaParcial||{}).min)||10)); if(ag>lim) out.push(x.cob&&rec('pfLancou',cfg)?{d:t,t:'cob',txt:`${x.lider?.id?x.lider.nome:'o líder'} não enviou a parcial das ${x.h}`,lanc:parcLancou(x)}:{d:t,t:'fech',txt:`falta a parcial das ${x.h}${x.lider?.id?' ('+x.lider.nome+')':''}`}) });
  return out.sort((a,b)=>a.d<b.d?1:-1) }
const pfPodeJust=cfg=>!!rec('pfJust',cfg)&&(souGer()||souLidCx());
const pfLin=x=>`<div style="margin:3px 0"><b>${x.d===hojeReal()?'Hoje':dataBR(x.d).slice(0,5)}</b>: ${esc(x.txt)}${x.lanc?` · <b style="color:#0B8A3A">✓ ${esc(x.lanc)}</b>`:''}${x.t==='dif'&&pfPodeJust(cfgDe(S.posto))?` <button class="btn alt sm" data-pfj="${x.d}">✍ Justificar</button>`:''}</div>`;
const pfLinhas=(L,n)=>L.slice(0,n).map(pfLin).join('')+(L.length>n?`<details><summary class="small">ver mais ${L.length-n}</summary>${L.slice(n).map(pfLin).join('')}</details>`:'');
async function pfInicio(box,cfg){ if(!box) return; box.innerHTML=''; if(!cfg||!pfVe()||!rec('pfOn',cfg)) return; await pfPrep(cfg); if(!document.body.contains(box)) return; const L=pfLista(cfg), J=pfJustificados(cfg);
  const jh=J.length?`<details class="small muted" style="margin:0 2px 8px"><summary>✓ Diferenças justificadas (${J.length})</summary>${J.map(x=>`<div style="margin:3px 0"><b>${dataBR(x.d).slice(0,5)}</b>: ${esc(x.j.txt)} · ${esc(x.j.por||'')}${pfPodeJust(cfg)?` <button class="btn alt sm" data-pfd="${x.d}">Desfazer</button>`:''}</div>`).join('')}</details>`:'';
  const liga=()=>{ $$('[data-pfj]',box).forEach(b=>b.onclick=()=>pfJustificar(box,cfg,b.dataset.pfj)); $$('[data-pfd]',box).forEach(b=>b.onclick=async()=>{ b.disabled=true; try{ await pfGravar(cfg,b.dataset.pfd,null); pfInicio(box,cfg) }catch(e){ b.disabled=false; toast(e.msg||'Não salvou. Confira a internet.') } }) };
  if(!L||!L.length){ box.innerHTML=jh; liga(); return }
  const nF=L.filter(x=>x.t!=='cob').length; if(!nF){ box.innerHTML=`<div class="aviso" id="pfCard" style="margin:0 0 10px"><b>📎 Parciais de hoje</b>${pfLinhas(L,4)}</div>`+jh; liga(); return }
  box.innerHTML=`<div class="aviso bad" id="pfCard" style="margin:0 0 10px"><b>📎 Falta anexar no Parciais (${nF})</b>${pfLinhas(L,4)}${L.some(x=>x.t!=='fech'&&x.t!=='cob')?'<p class="small" style="margin:6px 0">Enquanto faltar, a venda do colaborador não bate com a do posto.</p>':'<p style="margin:4px"></p>'}<a class="btn orange sm" href="#enviar">Anexar agora</a></div>`+jh; liga() }
/** Na hora marcada (e na primeira abertura depois dela) o lembrete abre na frente, uma vez por dia em cada aparelho e login. */
async function pfHora(){ if(S._pfRoda) return; const cfg=cfgDe(S.posto); if(!cfg||S.posto==='REDE'||!pfVe()||!rec('pfOn',cfg)||!rec('pfJanela',cfg)) return;
  const h=String(rec('pfHora',cfg)), t=hojeReal(), k='pfVisto_'+meuQuem(); if(agoraHM()<h||lsGet(k)===t||document.hidden) return;
  S._pfRoda=1; try{ await entradaLivre(); if(!pfVe()) return; await carregarDias([cfg.codigo],addDias(t,-40),t); await pfPrep(cfg); const L=pfLista(cfg); if(!L) return; lsSet(k,t); if(!L.some(x=>x.t!=='cob')) return;
    if(S.organizar) S.organizar=false; if((location.hash||'#inicio')==='#inicio') pfInicio($('#pfIni'),cfg);
    const r=await dialogo(`<h3>📎 Falta anexar no Parciais</h3>${pfLinhas(L,6).replace(/ <button.*?<\/button>/g,'')}<p class="small muted">Anexe o quanto antes.${L.some(x=>x.t!=='fech'&&x.t!=='cob')?' No B2Click: relatório de comissão sobre vendas por vendedor, do dia inteiro.':''}</p>`,[{t:'Depois',cls:'alt',v:null},{t:'Anexar agora',cls:'orange',v:'ir'}]);
    if(r==='ir') location.hash='#enviar' }catch(e){ console.warn('lembrete',e) }finally{ S._pfRoda=0 } }
function pfIniciar(){ clearInterval(S._pfT); S._pfT=setInterval(pfHora,20000); setTimeout(pfHora,4000) }

/* ---------- 2.68.1: quem envia – além dos líderes: gerente, triagem e líder de caixa (envOutros). A venda continua do líder de plantão pela escala. ---------- */
function envPessoas(cfg){ if(!rec('envOutros',cfg)) return []; const ok=k=>/gerente|triagem/.test(k.papel||'')||/GERENTE|TRIAGEM/.test(semAc(k.funcao||''))||(/LIDER|CHEFE|SUPERVISOR|ENCARREGAD/.test(semAc(k.funcao||''))&&/CAIXA/.test(semAc(k.funcao||'')));
  const L=pessoasPosto(cfg).filter(ok).map(k=>({cod:String(k.cod),nome:nomeK(k),fn:k.funcao||''})), e=S.eu, c=String(e?.codigo||'');
  if(c&&!e.lider&&(souGer()||souLidCx()||e.papel==='triagem')&&!L.some(x=>x.cod.toLowerCase()===c.toLowerCase())) L.push({cod:c,nome:e.nome||c,fn:e.funcao||''});
  return L.sort((a,b)=>a.nome.localeCompare(b.nome)) }
function envOpts(cfg){ const L=envPessoas(cfg), li=(cfg.lideres||[]).filter(l=>l.ativo!==false).map(l=>`<option value="${esc(l.id)}">${esc(l.nome)}</option>`).join('');
  return L.length?`<optgroup label="Líderes de pista">${li}</optgroup><optgroup label="Gerente, triagem e líder de caixa">${L.map(x=>`<option value="env:${esc(x.cod)}">${esc(x.nome)}${x.fn?' – '+esc(x.fn):''}</option>`).join('')}</optgroup>`:li }
/** Quem está logado e não é líder de pista já vem escolhido. */
function envPadrao(cfg,tipo,h){ const c=String(S.eu?.codigo||'').toLowerCase(), x=c&&!S.eu?.lider&&envPessoas(cfg).find(k=>k.cod.toLowerCase()===c); return x?'env:'+x.cod:liderPadrao(cfg,tipo,h) }
/** Valor escolhido → {lider, env}. Quem não é líder fica em env; o líder da parcial é o de plantão. null = não escolheu. */
function envLer(cfg,v,d,h,t){ if(!String(v).startsWith('env:')){ const l=(cfg.lideres||[]).find(x=>x.id===v); return l?{lider:{id:l.id,nome:l.nome}}:null }
  const x=envPessoas(cfg).find(k=>'env:'+k.cod===v); if(!x) return null; const cm=cfgMes(cfg,d)||cfg, n=t==='a'?turnoDaHora(cm,h):+t; return {lider:liderDaJanela(cm,d,n,n?fimFech(cm,n-1):0,fimFech(cm,n),null),env:{cod:x.cod,nome:x.nome}} }
/** O relatório é o acumulado do dia: um mais novo não pode ter menos venda que o anterior. true = pode salvar. */
async function envMenor(cfg,atual,h,itens){ if(!rec('envMenor',cfg)) return true; const s=L=>(L||[]).reduce((a,i)=>a+(+i.v||0),0), novo=s(itens), ant=parciaisOrd(atual).filter(p=>p.h<=h&&s(p.itens)>novo+1).sort((a,b)=>s(b.itens)-s(a.itens))[0]; if(!ant) return true;
  return !!(await dialogo(`<h3>⚠ Este relatório tem menos venda</h3><p>O das <b>${esc(ant.h)}</b> já tem <b>${fmtR(s(ant.itens))}</b>. Este, das <b>${esc(h)}</b>, tem só <b>${fmtR(novo)}</b>.</p><p>O app usa o último relatório do dia. Se salvar este, a venda dos colaboradores vai diminuir. Confira no B2Click se saiu com todos os vendedores e todos os grupos.</p>`,[{t:'Não salvar',cls:'orange',v:null},{t:'Salvar assim mesmo',cls:'alt',v:1}])) }

/* ---------- 2.68.2: quem passa por dois líderes (ex.: 10h–22h) – regra única para venda e meta (Ajustes › Recursos › lidRegra) ----------
   atual = como era; inicio = tudo para o líder do começo do turno; horas = dividido pelas horas que a pessoa trabalha com cada líder. */
const lidRegra=cfg=>{ const v=rec('lidRegra',cfg); return v==='inicio'||v==='horas'?v:'atual' };
/** Líder do começo do turno: quem está de serviço 1 h depois da chegada (quem entra às 05:00 é da equipe do líder das 06:00). */
function lidDoInicio(cfg,k,d){ let m=hmin(k.ini)+60, dd=d; if(m>=1440){ m-=1440; dd=addDias(d,1) } return lideresNoHorario(cfg,dd,m)[0]||null }
function vendaRegra(rg,cfg,posto,d,a,b,v,k,cb){ if(rg==='inicio'){ const L=lidDoInicio(cfg,k,d); if(!L) return false; cb(L.id,L.dia,v); return true }
  const x=Math.max(a,hmin(k.ini)), y=Math.min(b,hmin(k.fim)); if(y<=x) return false; repartirHorario(cfg,posto,d,x,y,v,cb); return true }

/* ---------- 2.68.3: justificar diferença entre colaboradores e posto (ex.: venda duplicada cancelada pelo suporte). Guardado nas marcas do dia (pf_just).
   Vale só para aquela diferença: se ela mudar, o lembrete volta. Não mexe em nenhuma venda. ---------- */
const pfMarca=(cfg,d)=>((S.marcas||{})[cfg.codigo+'_'+d]||{}).pf_just;
function pfJust(cfg,d,c){ if(!rec('pfJust',cfg)) return false; const j=pfMarca(cfg,d); return !!(j&&Math.abs((+j.dc||0)-c.dc)<1&&Math.abs((+j.dx||0)-c.dx)<1) }
function pfJustificados(cfg){ if(!rec('pfJust',cfg)) return []; const t=hojeReal(), out=[]; for(let i=1;i<=40;i++){ const d=addDias(t,-i), j=pfMarca(cfg,d); if(!j) continue; const c=conferenciaVend(cfg,d); if(c&&!c.sem&&pfJust(cfg,d,c)) out.push({d,j}) } return out }
async function pfPrep(cfg){ if(!rec('pfJust',cfg)) return; const D=(pfLista(cfg)||[]).filter(x=>x.t==='dif'&&!(S.marcas||{})[cfg.codigo+'_'+x.d]); await Promise.all(D.map(x=>marcasDe(cfg.codigo,x.d).catch(()=>{}))) }
async function pfGravar(cfg,d,v){ await Store.marcar(cfg.codigo,d,'pf_just',v); const m=await marcasDe(cfg.codigo,d); if(v) m.pf_just=v; else delete m.pf_just }
async function pfJustificar(box,cfg,d){ const c=conferenciaVend(cfg,d); if(!c||c.sem) return;
  const r=await dialogo(`<h3>✍ Justificar a diferença de ${dataBR(d).slice(0,5)}</h3><p>Colaboradores × posto: <b>${sinal(c.dc,'L')} L</b> em combustível e <b>${sinal(c.dx,'R$')}</b> no mix.</p><label class="f">Motivo<select id="pfjM">${['Venda duplicada cancelada pelo suporte (Redsoft)','Venda cancelada','Venda de vendedor não identificado','Outro'].map(x=>`<option>${x}</option>`).join('')}</select></label><label class="f">Detalhe (opcional; obrigatório em Outro)<input id="pfjT" maxlength="160" placeholder="Ex.: número do chamado"></label><p class="small muted">O total do posto continua o do último relatório de vendas do posto. Nenhuma venda é alterada.</p>`,[{t:'Cancelar',cls:'alt',v:null},{t:'Salvar',cls:'orange',ler:x=>({m:$('#pfjM',x).value,t:$('#pfjT',x).value.trim()})}]);
  if(!r) return; if(r.m==='Outro'&&!r.t) return toast('Escreva o motivo.');
  try{ await pfGravar(cfg,d,{txt:r.m==='Outro'?r.t:r.m+(r.t?' – '+r.t:''),por:S.eu?.nome||meuQuem(),em:new Date().toISOString(),dc:Math.round(c.dc*1000)/1000,dx:Math.round(c.dx*100)/100}); toast('Justificado'); pfInicio(box,cfg) }catch(e){ toast(e.msg||'Não salvou. Confira a internet.') } }
