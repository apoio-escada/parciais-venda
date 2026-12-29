/* Lista de clientes do B2Click 1.0.0 (29/12/2026) – leitor único, usado pelo Parciais e pela Troca de Óleo.
   Aproveita só o código e o nome. CPF, CNPJ, telefone, valor e lucro do relatório são ignorados e não saem do aparelho. */
(function(){
 const N=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim(), cod=v=>String(v??'').replace(/\.0+$/,'').trim();
 const COD=['CODIGO','COD CLIENTE','CODIGO CLIENTE','COD AGENTE','CODIGO DO CLIENTE','CLIENTE CODIGO','COD','AGENTE'], NOM=['NOME','NOME CLIENTE','NOME DO CLIENTE','RAZAO SOCIAL','NOME AGENTE','NOME RAZAO SOCIAL','CLIENTE'];
 const acha=(H,L)=>{ for(const x of L){ const i=H.indexOf(x); if(i>=0) return i } return -1 };
 /** linhas = planilha em matriz. Devolve null se não for lista de clientes. */
 function ler(rows){ const top=N(rows.slice(0,8).map(r=>(r||[]).join(' ')).join(' '));
  for(let i=0;i<Math.min(25,rows.length);i++){ const H=(rows[i]||[]).map(N); const c=acha(H,COD), n=acha(H,NOM); if(c<0||n<0||c===n) continue;
   if(H.some(x=>/PRODUTO|PRECO|BARRA|ESTOQUE|FUNCAO|^META|VENDEDOR|HISTORICO|SUGEST|NOME GRUPO|TROCO|CANCEL/.test(x))) return null;
   if(!/CLIENTE/.test(top)&&!H.some(x=>/COD EMPRESA|NOME FANTASIA|CNPJ|CPF|LUCRO|CIDADE|LIMITE|TELEFONE/.test(x))) return null;
   const cE=H.indexOf('COD EMPRESA'), cF=H.indexOf('NOME FANTASIA'), L=[], v=new Set();
   rows.slice(i+1).forEach(r=>{ const k=cod(r&&r[c]), nome=String((r&&r[n])??'').replace(/\s+/g,' ').trim().slice(0,120), e=cE>=0?cod(r[cE]):''; if(!/^\d+$/.test(k)||!/[A-Za-zÀ-ú]/.test(nome)||v.has(e+'|'+k)) return; v.add(e+'|'+k); L.push({e,f:cE>=0&&cF>=0?String(r[cF]??'').trim():'',Codigo:k,Nome:nome}) });
   if(!L.length) return null;
   const emp=new Map(); L.forEach(x=>{ const g=emp.get(x.e)||{e:x.e,f:x.f,n:0}; g.n++; emp.set(x.e,g) }); return {lista:L,empresas:[...emp.values()]} }
  return null }
 window.CLIENTES_B2={ler,de:(R,e)=>R.lista.filter(x=>x.e===e).map(x=>({Codigo:x.Codigo,Nome:x.Nome})),versao:'1.0.0'};
})();
