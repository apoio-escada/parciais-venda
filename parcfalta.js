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
    const c=conferenciaVend(cfg,d); if(c&&!c.sem&&(Math.abs(c.dc)>=tol||Math.abs(c.dx)>=tol)) out.push({d,t:'dif',txt:`colaboradores não batem com o posto: ${[Math.abs(c.dc)>=tol?(c.dc<0?'faltam ':'sobram ')+fmtN(Math.abs(c.dc),0)+' L em combustível':'',Math.abs(c.dx)>=tol?(c.dx<0?'faltam ':'sobram ')+fmtR(Math.abs(c.dx))+' no mix':''].filter(Boolean).join(' e ')}. Suba os dois relatórios do dia inteiro de novo`}) }
  const ag=new Date(); parcEsperadas(cfg,t).forEach(x=>{ if(x.t==='vend'||x.feita) return; const lim=new Date(t+'T'+x.h+':00'); lim.setMinutes(lim.getMinutes()+(+((cfg.alertaParcial||{}).min)||10)); if(ag>lim) out.push({d:t,t:'fech',txt:`falta a parcial das ${x.h}${x.lider?.id?' ('+x.lider.nome+')':''}`}) });
  return out.sort((a,b)=>a.d<b.d?1:-1) }
const pfLinhas=(L,n)=>L.slice(0,n).map(x=>`<div style="margin:3px 0"><b>${x.d===hojeReal()?'Hoje':dataBR(x.d).slice(0,5)}</b>: ${esc(x.txt)}</div>`).join('')+(L.length>n?`<details><summary class="small">ver mais ${L.length-n}</summary>${L.slice(n).map(x=>`<div style="margin:3px 0"><b>${dataBR(x.d).slice(0,5)}</b>: ${esc(x.txt)}</div>`).join('')}</details>`:'');
function pfInicio(box,cfg){ if(!box) return; box.innerHTML=''; if(!cfg||!pfVe()||!rec('pfOn',cfg)) return; const L=pfLista(cfg); if(!L||!L.length) return;
  box.innerHTML=`<div class="aviso bad" id="pfCard" style="margin:0 0 10px"><b>📎 Falta anexar no Parciais (${L.length})</b>${pfLinhas(L,4)}${L.some(x=>x.t!=='fech')?'<p class="small" style="margin:6px 0">Enquanto faltar, a venda do colaborador não bate com a do posto.</p>':'<p style="margin:4px"></p>'}<a class="btn orange sm" href="#enviar">Anexar agora</a></div>` }
/** Na hora marcada (e na primeira abertura depois dela) o lembrete abre na frente, uma vez por dia em cada aparelho e login. */
async function pfHora(){ if(S._pfRoda) return; const cfg=cfgDe(S.posto); if(!cfg||S.posto==='REDE'||!pfVe()||!rec('pfOn',cfg)||!rec('pfJanela',cfg)) return;
  const h=String(rec('pfHora',cfg)), t=hojeReal(), k='pfVisto_'+meuQuem(); if(agoraHM()<h||lsGet(k)===t||document.hidden) return;
  S._pfRoda=1; try{ await entradaLivre(); if(!pfVe()) return; await carregarDias([cfg.codigo],addDias(t,-40),t); const L=pfLista(cfg); if(!L) return; lsSet(k,t); if(!L.length) return;
    if(S.organizar) S.organizar=false; if((location.hash||'#inicio')==='#inicio') pfInicio($('#pfIni'),cfg);
    const r=await dialogo(`<h3>📎 Falta anexar no Parciais</h3>${pfLinhas(L,6)}<p class="small muted">Anexe o quanto antes.${L.some(x=>x.t!=='fech')?' No B2Click: relatório de comissão sobre vendas por vendedor, do dia inteiro.':''}</p>`,[{t:'Depois',cls:'alt',v:null},{t:'Anexar agora',cls:'orange',v:'ir'}]);
    if(r==='ir') location.hash='#enviar' }catch(e){ console.warn('lembrete',e) }finally{ S._pfRoda=0 } }
function pfIniciar(){ clearInterval(S._pfT); S._pfT=setInterval(pfHora,20000); setTimeout(pfHora,4000) }
