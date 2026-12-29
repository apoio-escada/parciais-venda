/* Parciais de Venda 2.71.0 (29/12/2026) – porta única: qualquer relatório anexado aqui vai para o app certo.
   O arquivo é entregue na própria tela do app de destino, que confere e grava como sempre (as permissões continuam as dele).
   O Resgate Banho fica fora: é independente. Liga/desliga: Ajustes › Recursos › "distribui". Carregado antes do script principal. */
const DIST={
 fin:{nome:'Relatório do B2Click: troco, fichas, canceladas ou formas de pagamento',app:'Conferência de Caixas',ic:'💰',url:'../fechamento-caixa/?embed=rel#relatorios',sel:'#relArq',vai:'#relLido',depois:'Confira e toque em gravar no quadro abaixo.'},
 razao:{nome:'Relatório razão (conta caixa)',app:'Conferência de Caixas',ic:'📗',url:'../fechamento-caixa/?embed=razao#razao',sel:'#rzArq',vai:'#rzLido',depois:'Confira os dias e toque em "Gravar conferência".'},
 turno:{nome:'Fechamento de turno (fita do caixa)',app:'PDV Fechamento',ic:'🧮',url:'../fechamento-caixa/pdv/subir.html?de=parciais',sel:'#arq',vai:'#regs',depois:'O app reconhece de quem é o caixa. O fechamento aparece só para essa pessoa.'},
 recolha:{nome:'XML de NF-e emitida pelo posto',app:'Recolha NF-e',ic:'📑',url:'recolha/',sel:'#arq',depois:'Só sobem os XML que batem com uma transação pendente dos portais.'},
 clientes:{nome:'Lista de clientes',app:'Comanda e Troca de Óleo',ic:'👤'}};
const DIST_SET=[['💰 Caixa e financeiro',[['fin','Troco, fichas, canceladas ou formas de pagamento'],['razao','Relatório razão'],['turno','Fechamento de turno (PDF)']]],['👤 Clientes e NF-e emitida',[['clientes','Lista de clientes (Comanda e Troca de Óleo)'],['recolha','XML de NF-e emitida, ou ZIP (Recolha)']]]];
const distOn=()=>{ try{ return S.mode==='api'&&rec('distribui',cfgDe(S.posto)) }catch{ return false } };
async function distPdfTexto(f){ if(!(await garantirLib('pdf'))) return ''; const d=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise; let t=''; for(let p=1;p<=Math.min(2,d.numPages);p++) t+=(await (await d.getPage(p)).getTextContent()).items.map(i=>i.str).join(' ')+' '; return semAc(t).toUpperCase().replace(/[^A-Z0-9]+/g,'') }
/** Diz se o arquivo é de outro app: {t, ...} ou null (segue o caminho normal do Parciais). */
async function distTipo(f){ const n=f.name.toLowerCase();
 if(/\.zip$/.test(n)) return {t:'recolha'};
 if(/\.xml$/.test(n)||/\/xml$/.test(f.type)){ const nf=lerXmlNFe(await f.text()); return nf&&/PICHILAU/i.test(semAc(nf.fornecedor))?{t:'recolha'}:null }
 if(/\.pdf$/.test(n)||f.type==='application/pdf'){ let t=''; try{ t=await distPdfTexto(f) }catch{ return null }
  if(/RELATORIODETROCO|RELATORIODEOPNF|RELATORIODEVENDASCANCELADAS/.test(t)) return {t:'fin'};
  if(/RESUMODEPRODUTOSVENDIDOS|COMISSAOSOBREVENDAS/.test(t)) return null;
  if(/NUMEROTURNO|LISTAGEMDESANGRIAS|RESUMODOMOVIMENTOEMDINHEIRO/.test(t)) return {t:'turno'};
  if(/RELATORIORAZAO/.test(t)||(/PLANODECONTAS/.test(t)&&/SALDOINICIAL/.test(t))) return {t:'razao'}; return null }
 if(/\.(xlsx|xls|csv|ods)$/.test(n)){ if(!(await garantirLib('xlsx'))) return null; const wb=XLSX.read(new Uint8Array(await f.arrayBuffer()),{type:'array'}), rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:true}), H=rows.slice(0,40).map(r=>r.map(x=>semAc(x).trim())), tem=x=>H.some(r=>r.includes(x));
  if(tem('TIPO_CANC')||tem('COD_FORMA_PAGTO')||tem('VALOR TROCO')||(tem('NOME AGENTE')&&tem('VL.CANC'))) return {t:'fin'};
  if(H.some(r=>r.includes('HISTORICO')&&r.includes('SALDO')&&r.includes('DEBITO'))) return {t:'razao'};
  const R=window.CLIENTES_B2&&CLIENTES_B2.ler(rows); if(R) return {t:'clientes',R} }
 return null }
/** Abre o app de destino num quadro e entrega o arquivo no campo de anexar dele. */
async function distManda(t,fs){ fs=[].concat(fs); if(t.t==='clientes') return distClientes(t,fs[0]); const D=DIST[t.t], box=$('#lido');
 box.innerHTML=`<div class="card"><h3>${D.ic} ${esc(D.nome)}</h3><p style="margin:0 0 4px">Este arquivo é do app <b>${esc(D.app)}</b>. Já estou levando para lá.</p><p class="small muted" id="dsSt" role="status">Abrindo…</p><iframe id="dsIf" title="${esc(D.app)}" src="${D.url}" style="width:100%;height:78vh;min-height:520px;border:1px solid var(--line);border-radius:12px;background:var(--card)"></iframe></div>`;
 const st=x=>{ const e=$('#dsSt'); if(e) e.innerHTML=x }, q=$('#dsIf'), fim=Date.now()+4*60000; let senha=false;
 while(Date.now()<fim){ await new Promise(r=>setTimeout(r,350)); if(!q.isConnected) return; let d=null; try{ d=q.contentDocument }catch{} if(!d) continue;
  if(d.querySelector('#trava, #luC')){ if(!senha){ senha=true; st('Digite a sua senha no quadro. Depois disso o arquivo entra sozinho.') } continue }
  const inp=d.querySelector(D.sel), W=q.contentWindow; if(!inp||d.readyState!=='complete'||(W.S&&W.S.carregado&&!W.S.carregado.cfg)) continue;
  await new Promise(r=>setTimeout(r,500)); const dt=new W.DataTransfer(); fs.forEach(f=>dt.items.add(new W.File([f],f.name,{type:f.type}))); inp.files=dt.files; inp.dispatchEvent(new W.Event('change',{bubbles:true}));
  if(D.vai) for(let i=0;i<20;i++){ await new Promise(r=>setTimeout(r,400)); const e=d.querySelector(D.vai); if(e&&e.textContent.trim()&&!/^Lendo/.test(e.textContent.trim())){ e.scrollIntoView({block:'center'}); break } }
  st('✅ Arquivo entregue. '+esc(D.depois)); return true }
 st(`Não consegui entregar. Seu login pode não ter acesso ao app ${esc(D.app)}.`); return false }
/* clientes: um arquivo, dois apps */
async function distServ(pasta,corpo){ const t=await (await fetch(`../${pasta}/config.js`,{cache:'no-store'})).text(), u=(t.match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)||[])[0]; if(!u) throw new Error('Não achei o endereço do app.'); let j; try{ j=await (await fetch(u,{method:'POST',body:JSON.stringify({...corpo,token:SESS.tok})})).json() }catch{ throw new Error('Sem resposta do app. Tente de novo.') } if(j.erro) throw new Error(j.msg||j.erro); return j }
async function distPostoComanda(){ const L=(await distServ('comanda',{acao:'inicio'})).postos||[]; if(L.length<2) return L[0]&&L[0].Codigo; const nz=x=>semAc(x).replace(/POSTO|PICHILAU|\bBR\b/g,'').replace(/\s+/g,' ').trim(), n=nz((cfgDe(S.posto)||{}).nome||''), p=L.find(x=>x.Codigo===S.posto)||L.find(x=>n&&(nz(x.Nome).includes(n)||nz(x.Codigo)===n)); if(!p) throw new Error('Não achei este posto na Comanda. Suba por lá em Ajustes › Clientes.'); return p.Codigo }
async function distClientes(t,f){ const box=$('#lido'); let R=t.R; if(!R){ if(!(await garantirLib('xlsx'))) throw new Error('O leitor de planilha não carregou.'); const wb=XLSX.read(new Uint8Array(await f.arrayBuffer()),{type:'array'}); R=CLIENTES_B2.ler(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:true})) } if(!R) throw new Error('Não achei as colunas de código e nome do cliente nesta planilha.');
 const pad=(R.empresas.find(x=>x.e===S.posto)||R.empresas[0]).e;
 box.innerHTML=`<div class="card"><h3>👤 Lista de clientes</h3><p class="small muted">${esc(f.name)}</p>${R.empresas.length>1?`<label class="f">Empresa do B2Click<select id="dcE">${R.empresas.map(x=>`<option value="${esc(x.e)}" ${x.e===pad?'selected':''}>${esc(x.e)} ${esc(x.f)} (${x.n})</option>`).join('')}</select></label>`:''}
  <p style="margin:0 0 8px"><b id="dcN"></b> Entram só o <b>código</b> e o <b>nome</b>. CPF, CNPJ, telefone e valores do arquivo não são enviados.</p>
  <label class="ck"><input type="checkbox" id="dcC" checked> Comanda Eletrônica</label><label class="ck"><input type="checkbox" id="dcT" checked> Troca de Óleo</label>
  <p class="small muted">Quem já está cadastrado continua com placas, telefone e observações.</p><button class="btn orange" id="dcOk">Mandar para os apps</button><div id="dcR" role="status"></div></div>`;
 const L=()=>CLIENTES_B2.de(R,$('#dcE')?$('#dcE').value:pad), cont=()=>{ $('#dcN').textContent=L().length+' clientes.' }; cont(); if($('#dcE')) $('#dcE').onchange=cont;
 $('#dcOk').onclick=async e=>{ const b=e.currentTarget, C=$('#dcC').checked, T=$('#dcT').checked, lista=L(); if(!C&&!T) return toast('Marque pelo menos um app'); if(lista.length>3000) toast('Vão os 3.000 primeiros'); b.disabled=true; b.textContent='Mandando…'; let ok=true;
  const um=async(nome,fn)=>{ const p=document.createElement('div'); p.className='aviso'; p.textContent=nome+': mandando…'; $('#dcR').appendChild(p); try{ const j=await fn(); p.className='aviso ok'; p.textContent='✅ '+nome+': '+(j.msg||'pronto') }catch(er){ ok=false; p.className='aviso bad'; p.textContent=nome+': '+(er.message||'não entrou') } };
  $('#dcR').innerHTML=''; if(C) await um('Comanda',async()=>distServ('comanda',{acao:'importarClientes',posto:await distPostoComanda(),lista})); if(T) await um('Troca de Óleo',()=>distServ('troca-oleo',{acao:'importarClientes',lista}));
  b.disabled=ok; b.textContent=ok?'Pronto':'Tentar de novo' } }

/* 2.71.0 – emojis da imagem da parcial: dois só para quem bateu a meta do dia (José, 29/12) */
function emoParc(pc,pp){ if(pc>=1.3) return '🚀🎆'; if(pc>=1.2) return '🚀🚀'; if(pc>=1.1) return '🏆🚀'; if(pc>=1) return '😎🚀'; if(pc>=.9) return '👀😬'; const r=pp==null?pc:pp; return r>=1?'💪':r>=.7?'🏃':'😰' }
const emoCorP=(pc,pp)=>pc>=1?'#C9EFC6':pc>=.9||(pp!=null&&pp>=1)?'#FFE2A8':'#FFD0CC';
const EMO_LEG='Bateu a meta do dia: 😎🚀 100% · 🏆🚀 110% · 🚀🚀 120% · 🚀🎆 130%  |  Quase: 👀😬 90%  |  💪 no ritmo · 🏃 correndo atrás · 😰 longe';
