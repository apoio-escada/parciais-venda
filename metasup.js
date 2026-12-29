/* Parciais de Venda 2.69.0 (29/12/2026) – meta de superação: quem já bateu a META DO MÊS numa linha (combustível, lubrificante…) passa a ter META DIA nova:
   a que o líder definir ou, sem ela, a tirada dos melhores dias de venda dele no mês. Nunca fica menor que a meta do dia normal (a do líder vale como digitada).
   Só muda a meta do DIA nas telas; a meta do mês, a do líder e a do posto continuam as oficiais. Guardado nas marcas do dia 1º do mês (md_<código>). */
const SUP_LIN=()=>['comb','lub','adt','car','pec','arla','gd'];
const SUP_MODO=[['tres','Média dos 3 melhores dias de venda do mês'],['semana','Média do melhor dia da semana dele (ex.: as sextas)'],['melhor','Igual ao melhor dia de venda do mês']];
const supMarca=(cfg,mes,cod)=>((S.marcas||{})[cfg.codigo+'_'+mes+'-01']||{})['md_'+cod]||{};
async function supCarrega(cfg,forcar){ if(S.mode!=='api'||!cfg||!rec('metaSup',cfg)) return; const d=hoje().slice(0,8)+'01', k=cfg.codigo+'_'+d; if(forcar&&S.marcas) delete S.marcas[k]; try{ await comTempo(marcasDe(cfg.codigo,d),6000) }catch{} S._sup={} }
/** Guarda por 5 s para não refazer a conta a cada pessoa da lista. */
function supMemo(k,f){ const c=S._sup=S._sup||{}, x=c[k]; if(x&&Date.now()-x.t<5000) return x.v; const v=f(); c[k]={t:Date.now(),v}; return v }
const supDias=(cfg,d)=>supMemo('d|'+cfg.codigo+'|'+d,()=>{ const o={}; for(let x=d.slice(0,8)+'01';x<d;x=addDias(x,1)){ const a=colabAgg(cfg,x,x); for(const vd in a) (o[vd]=o[vd]||[]).push({d:x,v:a[vd].v}) } return o });
/** Linhas em que a pessoa já tinha batido o mês antes do dia d: {linha:{mes,feito,normal,auto,lider,meta}} */
function supDe(cfg,k,d){ if(!k||!rec('metaSup',cfg)||!vendeK(cfg,k)) return {}; return supMemo('p|'+cfg.codigo+'|'+k.cod+'|'+d,()=>{ const m0=d.slice(0,8)+'01', D=supDias(cfg,d)[String(k.cod)]||[], out={}; if(!D.length) return out;
  const M=metaColPer(cfg,k,m0,fimMes(d)), lid=supMarca(cfg,d.slice(0,7),k.cod), modo=rec('metaSupModo',cfg); let n=0; for(let x=m0;x<=fimMes(d);x=addDias(x,1)) if(trabalha(k,x)) n++;
  SUP_LIN().forEach(id=>{ const val=o=>id==='comb'?somaG(cfg,o,'comb'):(+o?.[id]||0), mes=val(M), feito=D.reduce((a,x)=>a+val(x.v),0); if(!(mes>0&&feito>=mes)) return;
    const V=D.map(x=>({d:x.d,v:val(x.v)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v), med=L=>L.length?L.reduce((a,x)=>a+x.v,0)/L.length:0; let auto=0;
    if(modo==='melhor') auto=V[0]?.v||0; else if(modo==='semana'){ const G={}; V.forEach(x=>(G[diaSemana(x.d)]=G[diaSemana(x.d)]||[]).push(x)); auto=Math.max(0,...Object.values(G).map(med)) } else auto=med(V.slice(0,3));
    const normal=mes/Math.max(1,n), a=Math.max(auto,normal), l=+lid[id]||0; out[id]={mes,feito,normal,auto:a,lider:l,meta:l>0?l:a} }); return out }) }
/** Meta do dia já com a superação (combustível: cada produto sobe na mesma proporção). */
function metaDiaSup(cfg,k,d){ const b=metaDiaColab(cfg,k,d); if(!b) return b; const s=supDe(cfg,k,d); if(!Object.keys(s).length) return b; const o={...b}, g=grupo(cfg,'comb'), t=somaG(cfg,b,'comb');
  if(s.comb&&t>0) g.forEach(c=>o[c.id]=(b[c.id]||0)*s.comb.meta/t); for(const id in s) if(id!=='comb'&&!g.some(c=>c.id===id)) o[id]=s[id].meta; return o }
const metaDiaSupP=(cfg,k,d)=>(k&&trabalha(k,d)&&metaDiaSup(cfg,k,d))||zeros(cfg);
const SUP_NOME={comb:'Combustível',lub:'Lubrificante',adt:'Aditivos',car:'Car Care',pec:'Peças',arla:'Arla',gd:'Dura Mais'};
const supTexto=cfg=>rec('metaSup',cfg)?` Quem já bateu o mês (META DIA em verde) recebe a meta do líder ou, sem ela, ${SUP_MODO.find(x=>x[0]===rec('metaSupModo',cfg))?.[1].toLowerCase()||''}.`:'';
/** Janela para o líder (a equipe dele) ou o gerente definir a meta do dia de quem já bateu o mês. */
async function supEditar(cfg,K,d,depois){ await supCarrega(cfg,true); const L=K.map(k=>({k,s:supDe(cfg,k,d)})).filter(x=>Object.keys(x.s).length); if(!L.length) return toast('Ninguém desta equipe bateu a meta do mês ainda.');
  const un=id=>id==='comb'||id==='gd'?'L':'R$', f=(v,id)=>un(id)==='L'?fmtN(v,0)+' L':fmtR(v);
  const r=await dialogo(`<h3>🎯 Meta do dia de quem já bateu o mês</h3><p class="small muted">Em branco = automática. Vale até o fim do mês. Não muda a meta do mês, a do líder nem a do posto.</p><div style="max-height:56vh;overflow:auto">${L.map(({k,s})=>`<div class="cat" style="margin:6px 0"><b>${esc(nomeKc(k))}</b>${Object.entries(s).map(([id,x])=>`<div class="row" style="gap:8px;flex-wrap:nowrap;align-items:center;margin:4px 0"><span class="grow small"><b>${SUP_NOME[id]}</b> 🏆 ${fmtP(x.feito/x.mes)} do mês<br><span class="muted">era ${f(x.normal,id)} · automática <b>${f(x.auto,id)}</b></span></span><input inputmode="decimal" data-sup="${esc(k.cod)}|${id}" value="${x.lider?fmtN(x.lider,un(id)==='L'?0:2):''}" placeholder="${un(id)}" aria-label="Meta do dia ${SUP_NOME[id]} de ${esc(nomeK(k))}" style="width:110px;text-align:right"></div>`).join('')}</div>`).join('')}</div>`,
    [{t:'Cancelar',cls:'alt',v:null},{t:'Salvar',cls:'orange',ler:x=>$$('[data-sup]',x).map(i=>[...i.dataset.sup.split('|'),i.value.trim()])}]);
  if(!r) return; const mes=d.slice(0,7), N={}; for(const [cod,id,t] of r){ const v=t?numBR(t):0; if(t&&!(v>0)) return toast('Confira o valor de '+SUP_NOME[id]+'.'); (N[cod]=N[cod]||{})[id]=v }
  let n=0; try{ for(const cod in N){ const a=supMarca(cfg,mes,cod), b={...a}; let mudou=false; for(const id in N[cod]){ if((+a[id]||0)!==N[cod][id]) mudou=true; if(N[cod][id]) b[id]=N[cod][id]; else delete b[id] } if(!mudou) continue;
      const tem=SUP_LIN().some(i=>b[i]), v=tem?{...b,por:S.eu?.nome||meuQuem(),em:new Date().toISOString()}:null; await Store.marcar(cfg.codigo,mes+'-01','md_'+cod,v); const m=await marcasDe(cfg.codigo,mes+'-01'); if(v) m['md_'+cod]=v; else delete m['md_'+cod]; n++ }
    toast(n?'Meta do dia salva':'Nada mudou') }catch(e){ toast(e.msg||'Não salvou. Confira a internet.') } S._sup={}; depois&&depois() }
