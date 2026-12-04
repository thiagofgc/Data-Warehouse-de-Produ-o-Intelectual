/* DW-PI – interface (telas e navegação por hash). */
/* ===== INTERFACE ===== */
const $=id=>document.getElementById(id),app=$('app'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tbl=(h,rows)=>`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const NAV={Administrador_CPD:[['/admin/etl','Console ETL'],['/admin/logs','Logs e Quarentena']],Gestor_SAI:[['/sai/relatorios','Painel OLAP'],['/sai/quarentena','Quarentena'],['/dw/dep/indicadores','Indicadores']],Diretor_Reitoria:[['/dw/dep/indicadores','Indicadores e Orçamento']],Chefe_Departamento:[['/dw/dep/indicadores','Meu Departamento']],Docente:[['/docente/producoes','Minhas Produções']]};
function head(){$('top').innerHTML='<b>DW-PI · UCM / SAI / CPD</b>'+(me?(NAV[me.perfil].map(n=>`<a href="#${n[0]}">${n[1]}</a>`).join('')+`<span id="whoami">${esc(me.user)} (${me.perfil})</span><button class="s" id="btnSair">Sair</button>`):'')+'<a href="tests/test-runner.html">Abrir Testes (CT01–CT13)</a>';
 if(me)$('btnSair').onclick=()=>{me=null;location.hash='#/home';nav()}}
function nav(){head();const h=location.hash.slice(1)||'/home';
 if(!me)return pgLogin();if(h=='/home')return pgHome();
 const a=access(me,h);if(!a.ok){if(a.redirect){S.flash=a.msg;location.hash='#/home';return}return app.innerHTML=`<div class="card"><h2>HTTP ${a.code}</h2><div class="err" id="msgErro" role="alert">${a.msg}</div></div>`}
 const p=h.split('?')[0],q=new URLSearchParams(h.split('?')[1]||'');
 ({'/admin/etl':pgEtl,'/admin/logs':pgLogs,'/sai/quarentena':pgQuar,'/sai/relatorios':pgOlap,'/dw/dep/indicadores':()=>pgDep(q.get('dept')),'/docente/producoes':pgDoc}[p]||pgHome)()}
window.onhashchange=nav;

function pgLogin(){app.innerHTML=`<div class="card" style="max-width:460px;margin:auto"><h2>Acesso ao DW-PI</h2><div id="loginMsg"></div>
 <p><label for="usr">Usuário</label><br><input id="usr" autocomplete="off"></p><p><label for="pwd">Senha</label><br><input id="pwd" type="password"></p><button id="btnEntrar">Entrar</button>
 <h3 style="margin-top:16px">Preenchimento rápido (homologação)</h3>${['admin_cpd','gestor_sai','diretor_geral','chefe_dept_cs','leitor_comum'].map(u=>`<button class="s fill" data-u="${u}" style="margin:2px">${u}</button>`).join('')}</div>`;
 document.querySelectorAll('.fill').forEach(b=>b.onclick=()=>{$('usr').value=b.dataset.u;$('pwd').value=USERS.find(u=>u.user==b.dataset.u).pass});
 $('btnEntrar').onclick=()=>{const r=login($('usr').value.trim(),$('pwd').value);if(r.err)return $('loginMsg').innerHTML=`<div class="err" role="alert">${r.err}</div>`;me=r.u;location.hash='#/home';nav()}}
function pgHome(){app.innerHTML=`${S.flash?`<div class="err" id="msgErro" role="alert">${S.flash}</div>`:''}<div class="card"><h2>Bem-vindo, ${esc(me.user)}</h2><p>Perfil: <b>${me.perfil}</b>. Use o menu acima. Teste o RBAC digitando uma rota na barra de endereço, ex.: <code>#/sai/relatorios/consolidado</code> ou <code>#/dw/dep/indicadores?dept=medicina</code>.</p></div>`;S.flash=''}

function pgEtl(){app.innerHTML=`<div class="card"><h2>Console de Carga DW</h2><div class="row">
 <div><label for="modo">Modo</label><br><select id="modo"><option>Carga Completa / Snapshot</option><option>Carga Incremental</option></select></div>
 <div><b>Fontes</b><br><label><input type="checkbox" id="fSabi" checked> SABi</label><label><input type="checkbox" id="fLattes" checked> Lattes/CNPq</label><label><input type="checkbox" id="fCpd" checked> CPD Interno</label></div>
 <div><label for="arq">Arquivo Lattes</label><br><select id="arq"><option value="ok">lattes_curricula_valid_2026.xml</option><option value="invalido">lattes_curricula_invalid_schema.xml</option><option value="quarentena">lattes_com_inconsistencias.xml</option></select></div>
 <div><label for="falha">Simular falha (QA)</label><br><select id="falha"><option value="none">Nenhuma</option><option value="disco">Disco &lt; 500MB</option><option value="timeout">Timeout de rede (Lattes)</option><option value="bd">Queda de conexão BD</option></select></div></div>
 <p id="conn"></p><button id="btnIniciar">Iniciar Carga</button> <button class="s" id="btnCron">Simular Disparo Agendado</button> <button class="s" id="btnReset">Reset baseline</button>
 <p><small>Agendador: domingo 02:00h (janela 01:00–04:00h).</small></p><div id="confirm"></div></div>
 <div class="card"><h3>Execução</h3><div class="bar" role="progressbar"><i id="pg"></i></div><p id="pct">0%</p><div id="alerta"></div>
 <div class="row"><div class="kpi"><b id="cL">0</b>Registros Lidos</div><div class="kpi"><b id="cF">0</b>Filtrados</div><div class="kpi"><b id="cD">0</b>Duplicidades Consolidadas</div><div class="kpi"><b id="cQ">0</b>Enviados para Quarentena</div><div class="kpi"><b id="cG">0</b>Gravados no DW</div></div>
 <pre id="console"></pre><button class="s" id="btnLog">Download do Log de Erros</button> <a href="#/admin/logs"><button class="s">Visualizar Quarentena/Erros</button></a></div>`;
 const con=()=>{const f=$('falha').value;$('conn').innerHTML=`<span class="dot" style="background:#1a9c3c"></span>SABi: Conectado &nbsp; <span class="dot" style="background:${f=='timeout'?'#d33':'#e6b800'}"></span>Lattes/CNPq: ${f=='timeout'?'Indisponível':'Latência Alta'} &nbsp; <span class="dot" style="background:#1a9c3c"></span>CPD: Conectado`};con();$('falha').onchange=con;
 const show=async(r)=>{const c=$('console');c.textContent='';for(let i=1;i<=10;i++){$('pg').style.width=i*10+'%';$('pct').textContent=i*10+'%';await sleep(60)}
  ['Pré-validação OK',...r.log,`[${r.status}] ${r.msg}`].forEach(m=>c.textContent+=m+'\n');
  $('cL').textContent=r.lidos;$('cF').textContent=r.filtrados;$('cD').textContent=r.dup;$('cQ').textContent=r.rej;$('cG').textContent=r.grav;
  const cls=r.status=='SUCESSO'?'ok':r.status=='CARGA_PARCIAL'?'warn':'err';$('alerta').innerHTML=`<div class="${cls}" id="alertaEtl" role="alert">${esc(r.msg)}</div>`;
  if(r.status!='SUCESSO'&&r.status!='CARGA_PARCIAL'){$('pg').style.width='0';$('pct').textContent='0% (abortado)'}};
 const exec=async o=>{const r=runETL({modo:$('modo').value,fontes:{sabi:$('fSabi').checked,lattes:$('fLattes').checked,cpd:$('fCpd').checked},arq:$('arq').value,falha:$('falha').value,usuario:me.user,...o});
  if(r.status=='ERRNETWORKTIMEOUT'&&!o?.continuar&&!o?.cron){S.etl.pop();$('confirm').innerHTML=`<div class="warn" id="alertaConexao">ALERTA: Falha de conexão com a base Lattes. Deseja interromper todo o processo ou prosseguir com as demais fontes? <button id="btnProsseguir">Prosseguir</button> <button class="s" id="btnInterromper">Interromper</button></div>`;
   $('btnProsseguir').onclick=()=>{$('confirm').innerHTML='';exec({continuar:true})};$('btnInterromper').onclick=()=>{$('confirm').innerHTML='';S.etl.push(r);show(r)};return}
  await show(r)};
 $('btnIniciar').onclick=()=>{$('confirm').innerHTML=`<div class="warn" id="modalConfirma">Confirmar carga <b>${$('modo').value}</b> com as fontes selecionadas? <button id="btnConfirmar">Confirmar</button> <button class="s" id="btnCancelar">Cancelar</button></div>`;
  $('btnCancelar').onclick=()=>$('confirm').innerHTML='';$('btnConfirmar').onclick=()=>{$('confirm').innerHTML='';exec()}};
 $('btnCron').onclick=()=>{const r=runETL({modo:'Incremental',fontes:{sabi:1,lattes:1,cpd:1},arq:'ok',usuario:'cron'});show(r);$('console').textContent+='Notificação enviada ao CPD (simulada).\n'};
 $('btnReset').onclick=()=>{seed();me=S.users.find(u=>u.user==me.user);pgEtl()};
 $('btnLog').onclick=()=>{const l=S.etl.filter(r=>r.status!='SUCESSO').map(r=>`${r.ini} ${r.status} ${r.msg}`).join('\n')||'Sem erros.';const a=document.createElement('a');a.href='data:text/plain,'+encodeURIComponent(l);a.download='etl_error.log';a.click()}}

function quarTbl(){return S.quar.length?tbl(['#','Fonte','Motivo','Status','Ação'],S.quar.map(q=>[q.id,q.fonte,q.motivo,q.st,q.st=='PENDENTE'?`<button class="s rq" data-i="${q.id}" data-s="CONCILIADO">Conciliar</button> <button class="s rq" data-i="${q.id}" data-s="DESCARTADO">Descartar</button>`:'-'])):'<p>Quarentena vazia.</p>'}
function bindQ(){document.querySelectorAll('.rq').forEach(b=>b.onclick=()=>{S.quar.find(q=>q.id==b.dataset.i).st=b.dataset.s;nav()})}
function pgQuar(){app.innerHTML=`<div class="card"><h2>Quarentena ETL</h2><p>Itens em quarentena não entram nos indicadores até serem resolvidos.</p>${quarTbl()}</div>`;bindQ()}
function pgLogs(){app.innerHTML=`<div class="card"><h2>Log de Auditoria ETL</h2>${tbl(['#','Início','Modo','Fontes','Lidos','Dup.','Rej.','Gravados','Status','Mensagem'],S.etl.map(r=>[r.id,r.ini.slice(0,19),r.modo,r.fontes,r.lidos,r.dup,r.rej,r.grav,r.status,esc(r.msg)]))}</div>
 <div class="card"><h2>Quarentena</h2>${quarTbl()}</div><div class="card"><h2>Log de Segurança</h2>${tbl(['Data','Usuário','Rota','Evento'],S.seg.slice(-30).reverse().map(l=>[l.t.slice(0,19),l.u,esc(l.rota),l.tipo]))}</div>`;bindQ()}

let lastQ=null,lastF=null;
function pgOlap(){const ys=[2021,2022,2023,2024,2025,2026],opt=(a,s)=>a.map(y=>`<option ${y==s?'selected':''}>${y}</option>`).join('');
 app.innerHTML=`<div class="card"><h2>Painel OLAP – SAI</h2><div class="row"><div><label for="anoIni">Ano inicial</label><br><select id="anoIni">${opt(ys,2021)}</select></div><div><label for="anoFim">Ano final</label><br><select id="anoFim">${opt(ys,2026)}</select></div>
 <div><label for="fDept">Departamento</label><br><select id="fDept"><option value="">Todos</option>${DEPTS.map(d=>`<option value="${d.c}">${d.n}</option>`).join('')}</select></div>
 <div><label for="fQ">Qualis</label><br><select id="fQ"><option value="">Todos</option>${QUALIS.map(q=>`<option>${q}</option>`).join('')}</select></div></div>
 <p><b>Tipo:</b> ${TIPOS.map((t,i)=>`<label><input type="checkbox" class="tp" value="${t}" checked> ${t}</label>`).join('')}</p><p><label><input type="checkbox" id="simSlow"> Simular consulta lenta (timeout)</label></p>
 <button id="btnExec">Executar Consulta</button> <button class="s" id="btnLimpar">Limpar Filtros</button> <button class="s" id="btnSalvar">Salvar Visão</button> <button class="s" id="btnCsv">Exportar CSV</button> <button class="s" id="btnXml">Exportar XML</button> <button class="s" id="btnPesos">Configurar Pesos</button>
 <div id="visoes">${S.visoes.map((v,i)=>`<button class="s vs" data-i="${i}">${esc(v.nome)}</button>`).join(' ')}</div></div><div id="msg"></div><div id="res"></div><div id="pesos"></div>`;
 const flt=()=>({ini:+$('anoIni').value,fim:+$('anoFim').value,dept:$('fDept').value,qualis:$('fQ').value,tipos:[...document.querySelectorAll('.tp:checked')].map(x=>x.value)});
 const exec=()=>{const f=flt();lastF=f;$('msg').innerHTML='';
  if(f.ini>f.fim){$('res').innerHTML='';return $('msg').innerHTML=`<div class="err" id="msgErro" role="alert">A data inicial não pode ser posterior à data final</div>`}
  if($('simSlow').checked&&!f.dept){$('res').innerHTML='';return $('msg').innerHTML='<div class="err" id="msgErro" role="alert">Consulta muito abrangente. Por favor, aplique restrições de ano ou departamento.</div>'}
  const r=query(f);lastQ=r;
  if(!r.total){$('res').innerHTML='';return $('msg').innerHTML='<div class="warn" id="msgVazio">Nenhum registro encontrado para os parâmetros selecionados.</div>'}
  const mx=Math.max(...r.rows.map(x=>x.pts));
  $('res').innerHTML=`<div class="row"><div class="kpi"><b id="kTot">${r.total}</b>Total de Produções</div><div class="kpi"><b id="kPts">${r.pts}</b>Pontuação Total</div><div class="kpi"><b>${(r.pts/Math.max(1,S.docs.filter(d=>!f.dept||d.dept==f.dept).length)).toFixed(1)}</b>Média por Docente</div></div>
  <div class="card"><h3>Pontuação por Departamento</h3>${r.rows.map(x=>`<div style="display:flex;gap:8px;align-items:center;margin:3px 0"><span style="width:210px">${x.n}</span><div class="bar" style="flex:1"><i style="width:${x.pts/mx*100}%"></i></div><span>${x.pts.toFixed(1)}</span></div>`).join('')}</div>
  <div class="card"><h3>Tabela OLAP (clique no departamento para Drill-Down)</h3><table id="tOlap"><thead><tr><th>Departamento</th><th>Qtd</th><th>Pontos</th></tr></thead><tbody>${r.rows.map(x=>`<tr class="dd" data-c="${x.c}" tabindex="0" style="cursor:pointer"><td>▸ ${x.n}</td><td>${x.qtd}</td><td>${x.pts.toFixed(2)}</td></tr>`).join('')}<tr><th>TOTAL</th><th>${r.total}</th><th>${r.pts.toFixed(2)}</th></tr></tbody></table></div>`;
  document.querySelectorAll('.dd').forEach(tr=>tr.onclick=()=>{const nx=tr.nextElementSibling;if(nx?.classList.contains('sub')){while(nx.classList.contains('sub'))nx.remove();return}
   const x=r.rows.find(y=>y.c==tr.dataset.c);tr.insertAdjacentHTML('afterend',Object.values(x.docs).reverse().map(d=>`<tr class="sub" style="background:#f1f6fc"><td>&nbsp;&nbsp;↳ ${d.n}</td><td>${d.qtd}</td><td>${d.pts.toFixed(2)}</td></tr>`).join(''))})};
 $('btnExec').onclick=exec;$('btnLimpar').onclick=pgOlap;
 $('btnSalvar').onclick=()=>{const n=prompt('Nome da visão:');if(n){S.visoes.push({nome:n,f:flt()});pgOlap()}};
 document.querySelectorAll('.vs').forEach(b=>b.onclick=()=>{const f=S.visoes[b.dataset.i].f;$('anoIni').value=f.ini;$('anoFim').value=f.fim;$('fDept').value=f.dept;$('fQ').value=f.qualis;document.querySelectorAll('.tp').forEach(c=>c.checked=f.tipos.includes(c.value));exec()});
 const dl=(n,txt,m)=>{secLog(me,'/sai/relatorios','EXPORTACAO_RELATORIO',n);const a=document.createElement('a');a.href='data:'+m+';charset=utf-8,'+encodeURIComponent(txt);a.download=n;a.click()};
 $('btnCsv').onclick=()=>{exec();lastQ?.total&&dl('relatorio_sai.csv',csv(lastQ),'text/csv')};$('btnXml').onclick=()=>{exec();lastQ?.total&&dl('relatorio_sai.xml',xml(lastQ),'application/xml')};
 $('btnPesos').onclick=()=>{$('pesos').innerHTML=`<div class="card"><h3>Pesos (apenas Gestor SAI)</h3><div class="row">${TIPOS.map((t,i)=>`<div><label>${t}<br><input type="number" step="0.5" class="wt" data-k="${t}" value="${S.W.tipos[t]}"></label></div>`).join('')}</div><div class="row">${QUALIS.map(q=>`<div><label>${q}<br><input type="number" step="0.05" class="wq" data-k="${q}" value="${S.W.qualis[q]}" style="width:70px"></label></div>`).join('')}</div><button id="btnSalvaPesos">Salvar e Recalcular</button></div>`;
  $('btnSalvaPesos').onclick=()=>{document.querySelectorAll('.wt').forEach(i=>S.W.tipos[i.dataset.k]=+i.value);document.querySelectorAll('.wq').forEach(i=>S.W.qualis[i.dataset.k]=+i.value);secLog(me,'/sai/relatorios','ALTERACAO_PESOS');$('pesos').innerHTML='<div class="ok">Pesos atualizados.</div>';exec()}}}

function pgDep(dq){const ch=me.perfil=='Chefe_Departamento',dc=ch?me.dept:(dq||'cc'),ano=2025,can=me.perfil!='Chefe_Departamento';
 const sel=ch?`<b>${deptN(dc)}</b>`:`<select id="selDep">${DEPTS.map(d=>`<option value="${d.c}" ${d.c==dc?'selected':''}>${d.n}</option>`).join('')}</select>`;
 const ind=indic(dc,ano),rk=rank(ano);
 app.innerHTML=`<div class="card"><h2>Indicadores Departamentais – ${sel} (${ano})</h2>${ind.erro?`<div class="err" id="msgErro" role="alert">⚠ ${ind.erro}</div>`:`<div class="row"><div class="kpi"><b>${ind.pts}</b>Pontuação Total (${ind.var==null?'s/ base anterior':ind.var+'% vs '+(ano-1)})</div><div class="kpi"><b>${ind.media}</b>Média por Docente</div><div class="kpi"><b>${ind.pos}º</b>Ranking Institucional</div><div class="kpi"><b>${ind.n}</b>Docentes Ativos</div></div>
 <h3>Produção por Docente</h3>${tbl(['Docente','Obras','Pontos'],ind.docs.map(d=>[d.n,d.qtd,d.pts]))}`}</div>
 <div class="card"><h3>Simulação What-If (Projeção Departamental)</h3><p>Verba base: <b>${brl(DEPTS.find(d=>d.c==dc).v)}</b></p><label for="pct">Percentual de Projeção de Crescimento (%)</label> <input id="pct" value="15,0"> <button id="btnSim">Simular Novo Orçamento</button><div id="simRes"></div></div>
 ${can&&me.perfil!='Chefe_Departamento'?`<div class="card"><h3>Distribuição Orçamentária Global (${ano})</h3><div class="row"><div><label for="teto">Teto anual (R$)</label><br><input id="teto" value="5000000"></div><div><label for="wq">QUALIS A1/A2 %</label><br><input id="wq" value="60" size="4"></div><div><label for="wcl">Capítulos/Livros %</label><br><input id="wcl" value="25" size="4"></div><div><label for="wpat">Patentes %</label><br><input id="wpat" value="15" size="4"></div><button id="btnDist">Calcular Distribuição</button></div><div id="distRes"></div></div>`:''}
 <div class="card"><h3>Ranking e Benchmarking (${ano})</h3>${tbl(['#','Departamento','Docentes','Obras','Pontos'],rk.map((r,i)=>[i+1,r.n,r.docentes,r.qtd,r.qtd?r.pts:'0 – Sem produções registradas no período.']))}</div>`;
 if($('selDep'))$('selDep').onchange=e=>location.hash='#/dw/dep/indicadores?dept='+e.target.value;
 $('btnSim').onclick=()=>{const r=projecao(DEPTS.find(d=>d.c==dc).v,$('pct').value,me);$('simRes').innerHTML=r.erro?`<div class="err" id="msgErro" role="alert">${r.erro}</div>`:`<div class="ok">Orçamento Projetado 2027: <b id="valProj">${brl(r.valor)}</b> (simulação em memória; DW oficial inalterado)</div>`};
 if($('btnDist'))$('btnDist').onclick=()=>{const r=distribuir(+$('teto').value,{q:+$('wq').value,cl:+$('wcl').value,pat:+$('wpat').value},ano,me);
  $('distRes').innerHTML=r.erro?`<div class="err" role="alert">${r.erro}</div>`:tbl(['Departamento','%','Valor'],[...r.rows.map(x=>[x.n,x.pct.toFixed(2)+'%',brl(x.cents/100)]),['<b>TOTAL</b>','100%',`<b id="somaDist">${brl(r.totalCents/100)}</b>`]])+'<div class="ok">Proposta salva (status EM_ANALISE).</div>'}}

function pgDoc(){const mine=S.fatos.filter(f=>f.doc==me.doc);
 app.innerHTML=`<div class="card"><h2>Minhas Produções (${esc(S.docs[me.doc].nome)})</h2>${tbl(['Título','Tipo','Ano','Origem','Qualis','Pontos','Ação'],mine.map(f=>[esc(f.titulo),f.tipo,f.ano,f.fonte,f.q,pts(f).toFixed(2),`<button class="s sc" data-i="${f.id}">Solicitar Conferência (SABi / Lattes)</button>`]))}<div id="solMsg"></div></div>`;
 document.querySelectorAll('.sc').forEach(b=>b.onclick=()=>{S.sols.push({doc:me.doc,fato:+b.dataset.i,fonte:'SABi',st:'ABERTA'});$('solMsg').innerHTML='<div class="ok" id="msgSol">Solicitação de conferência aberta.</div>'})}
nav();
