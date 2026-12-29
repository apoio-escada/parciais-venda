/* Parciais de Venda 2.70.0 (29/12/2026) – quem fez e quem lançou cada parcial de fechamento.
   Ranking no Início, abaixo dos preços (parcRk). A parcial é do líder de plantão pela escala; se outra pessoa enviou, conta como "lançada por outro". */
const nomeCurto=n=>{ const p=String(n||'').trim().split(/\s+/); return p.map((x,i)=>i&&/^(de|da|do|dos|das|e)$/i.test(x)?x.toLowerCase():x[0]?x[0].toUpperCase()+x.slice(1).toLowerCase():'').slice(0,2).join(' ') };
/** Login (ex.: "magno") → nome da pessoa, quando só uma pessoa do posto combina. */
function parcNome(por){ const w=semAc(por).split(/[\s.]+/).filter(Boolean), cfg=cfgDe(S.posto), ok=n=>{ const t=semAc(n).split(/\s+/); return w.every(x=>t.includes(x)) }; if(!cfg||!w.length) return nomeCurto(por);
  if(S.eu?.nome&&semAc(S.eu.usuario||'')===semAc(por)) return nomeCurto(S.eu.nome); const u=L=>{ const s=[...new Set(L.filter(ok).map(nomeCurto))]; return s.length===1?s[0]:'' };
  return u((cfg.lideres||[]).map(l=>l.nome||''))||u(pessoasPosto(cfg).filter(k=>/LIDER|GERENTE|TRIAGEM|CHEFE/.test(semAc((k.funcao||'')+' '+(k.papel||'')))).map(k=>k.nome||''))||nomeCurto(por) }
/** Quem enviou a parcial p e se foi o próprio líder de plantão l. */
function parcQuem(p,l){ if(!p) return {nome:'',proprio:false}; const tk=semAc(l?.nome||'').split(/\s+/).filter(x=>x.length>2), por=String(p.por||'').trim();
  if(p.env?.nome) return {nome:nomeCurto(p.env.nome),proprio:false};
  if(por&&!/^(pista|admin|col:)/i.test(por)){ const w=semAc(por).split(/[\s.]+/).filter(Boolean); return {nome:parcNome(por),proprio:w.length>0&&w.every(x=>tk.includes(x))} }
  const n=p.lider?.nome||''; if(!n||/^hist/i.test(n)) return {nome:/^admin/i.test(por)?'Administrador':'Lançamento do mês',proprio:false};
  return {nome:nomeCurto(n),proprio:!!l?.id&&p.lider.id===l.id} }
/** Parcial que cobriu um fechamento não enviado: a marcada para aquele turno ou a primeira até 4 h depois do horário. */
function parcCobre(PS,t,hm){ return PS.find(p=>p.tipo==='fech'&&+p.turno===t&&hmin(p.h)>hm)||PS.find(p=>hmin(p.h)>hm&&hmin(p.h)<=hm+240&&p.tipo!=='fech')||null }
const parcHora=d=>d?pad(d.getHours())+':'+pad(d.getMinutes()):'';
function parcLancou(x){ if(!x.cob) return ''; const em=x.cob.em?new Date(x.cob.em):null, h=em&&isoLocal(em)===x.d?parcHora(em):em?`${pad(em.getHours())}:${pad(em.getMinutes())} de ${dataBR(isoLocal(em)).slice(0,5)}`:x.cob.h, q=parcQuem(x.cob,x.lider);
  return `lançado por ${q.nome||'–'} às ${h}`+(em&&Math.abs(hmin(x.cob.h)-hmin(parcHora(em)))>5?` (relatório das ${x.cob.h})`:'') }
/** Esperadas do período já vencidas e o resumo por líder. */
function parcResumo(cfg,de,ate){ const hj=hojeReal(), ag=new Date(), tol=+((cfg.alertaParcial||{}).min||10), E=[], R={}, O={};
  for(let d=de;d<=ate&&d<=hj;d=addDias(d,1)) parcEsperadas(cfg,d).forEach(x=>{ if(x.t==='vend'){ if(d<hj) E.push(x); return } const lim=new Date(x.d+'T'+x.h+':00'); lim.setMinutes(lim.getMinutes()+tol); if(x.feita||ag>lim) E.push(x) });
  E.forEach(x=>{ const k=x.lider.id||'-', r=R[k]=R[k]||{nome:x.lider.nome||'Sem líder',esp:0,ok:0,atr:0,outro:0,falta:0,vEsp:0,vOk:0,faltas:[]}; if(x.t==='vend'){ r.vEsp++; if(x.feita) r.vOk++; else r.faltas.push(dataBR(x.d).slice(0,5)+' comissão'); return }
    r.esp++; if(!x.feita){ r.falta++; r.faltas.push(dataBR(x.d).slice(0,5)+' '+x.h) } else if(!x.proprio){ r.outro++; O[x.quem]=(O[x.quem]||0)+1 } else if(x.noPrazo) r.ok++; else r.atr++;
    if(!x.feita&&x.cob&&x.d===hj){ const q=parcQuem(x.cob,x.lider); if(!q.proprio&&q.nome) O[q.nome]=(O[q.nome]||0)+1 } });
  return {E,L:Object.values(R).map(r=>({...r,pc:r.esp?(r.ok+r.atr*.5)/r.esp:0})).sort((a,b)=>b.pc-a.pc||a.falta-b.falta),O:Object.entries(O).sort((a,b)=>b[1]-a[1])} }
function parcRankIni(box,cfg){ if(!box) return; box.innerHTML=''; if(!cfg||!pfVe()||!rec('parcRk',cfg)) return; const t=hojeReal(), per=S.parcRkPer||'mes', de=per==='7'?addDias(t,-6):t.slice(0,8)+'01', X=parcResumo(cfg,de,t); if(!X.L.length) return;
  box.innerHTML=`<div class="card" style="margin:12px 0 0;padding:10px"><div class="row" style="justify-content:space-between;gap:6px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">🏅 Parciais anexadas e não anexadas</h3>${chipsHtml([['mes','Este mês'],['7','7 dias']],per,'data-prk')}</div>
   <div class="scroll" style="margin-top:6px"><table class="t small"><thead><tr><th>#</th><th style="text-align:left">Líder</th>${['✅','⏰','👤','❌','Nota'].map(x=>`<th style="text-align:center">${x}</th>`).join('')}</tr></thead><tbody>${X.L.map((r,i)=>`<tr><td>${i+1}º</td><td style="text-align:left"><b>${esc(nomeCurto(r.nome))}</b></td><td style="text-align:center;color:#0B8A3A"><b>${r.ok}</b></td><td style="text-align:center;color:#B26A00">${r.atr}</td><td style="text-align:center;color:#13509B">${r.outro}</td><td style="text-align:center;color:#C62828"><b>${r.falta}</b></td><td style="text-align:center"><b>${fmtP(r.pc)}</b></td></tr>`).join('')}</tbody></table></div>
   ${X.O.length?`<p class="small" style="margin:6px 0 0">👤 <b>Quem lançou pelos outros:</b> ${X.O.slice(0,5).map(([n,q])=>`${esc(n)} (${q})`).join(' · ')}</p>`:''}
   <p class="small" style="margin:6px 0 0">✅ no prazo · ⏰ atrasada · 👤 outra pessoa lançou · ❌ não anexada</p><p class="small muted" style="margin:4px 0 0">Parciais de fechamento, pelo líder de plantão. Nota: no prazo vale 1, atrasada vale meia.${souGer()?' <a href="#relatorios" id="prkVer">Ver dia a dia</a>':''}</p></div>`;
  $$('[data-prk]',box).forEach(b=>b.onclick=()=>{ S.parcRkPer=b.dataset.prk; parcRankIni(box,cfg) }); const v=$('#prkVer',box); if(v) v.onclick=()=>{ S.rel='parcRank' } }
