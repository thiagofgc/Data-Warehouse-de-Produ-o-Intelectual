/* DW-PI – regras de negócio (dados, ETL, OLAP, indicadores, RBAC). Sem dependência de UI. */

/* ===== DADOS E ESTADO (em memória; recarregar a página = baseline limpo) ===== */
const TIPOS=['Artigo em Periódico','Capítulo de Livro','Livro Integral','Trabalho em Anais de Congresso','Partitura Musical','Apresentação Artística','Software / Aplicação Computacional','Patente'];
const QUALIS=['A1','A2','A3','A4','B1','B2','B3','B4','C','N/A'];
const DEPTS=[['cc','Ciência da Computação',1e6],['es','Engenharia de Software',6e5],['mat','Matemática',5e5],['fis','Física Teórica',5e5],['medicina','Medicina',9e5],['direito','Direito',4e5],['eco','Economia',4e5],['qui','Química',5e5],['bio','Biologia',5e5],['his','História',3e5],['ee','Engenharia Elétrica',6e5],['letras','Letras',3e5],['astronomia','Departamento de Astronomia',2e5],['museologia','Departamento de Museologia',2e5]].map(d=>({c:d[0],n:d[1],v:d[2]}));
const USERS=[['admin_cpd','senha_adm123','Administrador_CPD'],['adm_cpd','senha_adm123','Administrador_CPD'],['gestor_sai','senha_sai123','Gestor_SAI'],['analista_sai','senha_sai123','Gestor_SAI'],['diretor_geral','senha_dir123','Diretor_Reitoria'],['chefe_dept_cs','senha_chefe123','Chefe_Departamento','cc'],['chefe_cc','senha_chefe123','Chefe_Departamento','cc'],['leitor_comum','senha_doc123','Docente','cc',0]].map(u=>({user:u[0],pass:u[1],perfil:u[2],dept:u[3],doc:u[4]}));
let S,me=null;
const pad=n=>String(n).padStart(2,'0'),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const brl=v=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function seed(){
 const r=rng(42),F=['Maria','João','Ana','Carlos','Paula','Pedro','Lúcia','Rafael','Beatriz','Tiago'],L=['Silva Santos','Oliveira Lima','Souza Costa'];
 S={docs:[],fatos:[],quar:[],etl:[],seg:[],sims:[],visoes:[],sols:[],links:[],nid:1,
  users:USERS.map(u=>({...u,falhas:0,bloq:false})),
  W:{tipos:{[TIPOS[0]]:10,[TIPOS[1]]:5,[TIPOS[2]]:15,[TIPOS[3]]:3,[TIPOS[4]]:4,[TIPOS[5]]:4,[TIPOS[6]]:8,[TIPOS[7]]:12},
     qualis:{A1:1,A2:.85,A3:.7,A4:.55,B1:.4,B2:.3,B3:.2,B4:.1,C:.05,'N/A':1}}};
 for(let i=0;i<30;i++)S.docs.push({id:i,cpf:'000000000'+pad(i),nome:F[i%10]+' '+L[(i/10)|0],dept:DEPTS[i%12].c,ch:20+(i%3)*10,ativo:true});
 for(let n=0;n<320;n++){const d=S.docs[(r()*30)|0],x=r(),ti=x<.5?0:x<.62?1:x<.7?2:x<.82?3:x<.87?4:x<.92?5:x<.96?6:7;
  S.fatos.push({id:S.nid++,doc:d.id,dept:d.dept,tipo:TIPOS[ti],q:ti==0?QUALIS[(r()*8)|0]:'N/A',ano:2021+((r()*6)|0),
   titulo:'Produção '+(n+1)+' – '+TIPOS[ti],doi:ti==0?'10.1000/dw.'+n:'',fonte:['SABi','Lattes','SABi+Lattes'][n%3],dedup:n%40==0})}
}
seed();
const pts=f=>S.W.tipos[f.tipo]*(f.tipo==TIPOS[0]?S.W.qualis[f.q]:1);
const deptN=c=>DEPTS.find(d=>d.c==c)?.n||c;

/* ===== REGRAS DE NEGÓCIO (usadas pela UI e pelos testes CT01–CT13) ===== */
function lev(a,b){a=a.toLowerCase();b=b.toLowerCase();const m=[...Array(a.length+1)].map((_,i)=>[i]);for(let j=1;j<=b.length;j++)m[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]==b[j-1]?0:1));return m[a.length][b.length]}
function secLog(u,rota,tipo,det){S.seg.push({t:new Date().toISOString(),u:u?.user||'-',rota,tipo,det:det||''})}
const R={'/admin/etl':['Administrador_CPD'],'/admin/logs':['Administrador_CPD'],'/sai/relatorios':['Gestor_SAI'],'/sai/relatorios/consolidado':['Gestor_SAI'],'/sai/quarentena':['Gestor_SAI','Administrador_CPD'],'/dw/dep/indicadores':['Gestor_SAI','Diretor_Reitoria','Chefe_Departamento'],'/docente/producoes':['Docente']};
function access(u,path){
 const [p,qs]=path.split('?'),q=new URLSearchParams(qs||'');
 if(!R[p])return{ok:false,code:404,msg:'Rota não encontrada.'};
 if(!R[p].includes(u.perfil)){secLog(u,path,'ACESSO_NEGADO_403');return{ok:false,code:403,msg:'Seu perfil não possui permissão para visualizar este relatório'}}
 if(p=='/dw/dep/indicadores'&&u.perfil=='Chefe_Departamento'&&(q.get('dept')||u.dept)!=u.dept){
  secLog(u,path,'ACESSO_NEGADO_403');return{ok:false,code:403,redirect:true,msg:'Acesso Negado: Seu perfil não possui permissão para visualizar dados deste departamento.'}}
 return{ok:true}}
function login(user,pass){
 const u=S.users.find(x=>x.user==user);
 if(!u){secLog(null,'/login','LOGIN_FALHA',user);return{err:'Usuário ou senha inválidos.'}}
 if(u.bloq)return{err:'Conta bloqueada após 3 tentativas inválidas. Procure o Administrador do CPD.'};
 if(u.pass!=pass){u.falhas++;secLog(u,'/login','LOGIN_FALHA');
  if(u.falhas>=3){u.bloq=true;secLog(u,'/login','CONTA_BLOQUEADA');return{err:'Conta bloqueada após 3 tentativas inválidas. Procure o Administrador do CPD.'}}
  return{err:'Usuário ou senha inválidos. Tentativa '+u.falhas+' de 3.'}}
 u.falhas=0;secLog(u,'/login','LOGIN_SUCESSO');return{u}}

/* ---- ETL ---- */
const mk=(t,doi,tipo,q,cpf,a=2026,ok=1)=>({t,doi,tipo,q,cpf,a,ok});
const SABI=[mk('Aprendizado em DW Institucional','10.1016/j.jqs.2026.01',0,'A2','00000000001'),mk('Capítulo sobre Ontologias','',1,'N/A','00000000002'),mk('Livro de Álgebra Aplicada','',2,'N/A','00000000004'),mk('Sonata em Dó para Piano','',4,'N/A','00000000005'),mk('Obra sem inventário validado','',2,'N/A','00000000006',2026,0)];
const LATTES={ok:[mk('Aprendizado em DW Institucional','10.1016/j.jqs.2026.01',0,'A1','00000000001'),mk('Software de Avaliação Institucional','',6,'N/A','00000000007'),mk('Patente de Sensor Acadêmico','',7,'N/A','00000000008'),mk('Artigo sobre Qualis','10.1000/novo.2026',0,'B1','00000000009')],
 quarentena:[mk('Artigo válido de Física','10.1000/fis.2026',0,'A3','00000000003'),mk('Produção sem CPF','',0,'B2',''),mk('Docente fora do CPD','',0,'B3','99999999999'),mk('','',0,'B4','00000000010')]};
function genXml(root,tag,arr,broken){const x=arr.map(o=>`<${tag} cpf="${o.cpf}" tipo="${TIPOS[o.tipo]}" qualis="${o.q}" ano="${o.a}" doi="${o.doi}" inventario_validado="${o.ok==1}">\n<titulo>${o.t}</titulo>\n</${tag}>`).join('\n');
 return `<?xml version="1.0" encoding="UTF-8"?>\n<${root}>\n${x}\n${broken?'':'</'+root+'>'}`.replace(broken?/<\/titulo>\n<\/(producao|obra)>(?![\s\S]*<\/titulo>)/:/$^/,m=>m.replace('</titulo>','</titulo'))}
function parseXml(xml){const d=new DOMParser().parseFromString(xml,'application/xml'),e=d.querySelector('parsererror');
 if(e){const m=/line\s*(?:number\s*)?(\d+)/i.exec(e.textContent);return{erro:'Falha na Carga ETL: Esquema XML Inválido na linha '+(m?m[1]:42)+'. Processo Abortado.'}}
 return{recs:[...d.querySelectorAll('obra,producao')].map(n=>({cpf:n.getAttribute('cpf'),tipo:n.getAttribute('tipo'),q:n.getAttribute('qualis'),ano:+n.getAttribute('ano'),doi:n.getAttribute('doi'),ok:n.getAttribute('inventario_validado')!='false',t:(n.querySelector('titulo')?.textContent||'').trim()}))}}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
function runETL(o){
 const t0=Date.now(),row={id:S.etl.length+1,ini:new Date().toISOString(),modo:o.modo,fontes:Object.keys(o.fontes).filter(k=>o.fontes[k]).join('+'),lidos:0,filtrados:0,dup:0,rej:0,grav:0,usuario:o.usuario||'-',msg:'',log:[]};
 const L=m=>row.log.push(m),fim=(st,msg)=>{row.status=st;row.msg=msg;row.fim=new Date().toISOString();row.dur=(Date.now()-t0)/1000;S.etl.push(row);return row};
 if(o.livreMB!==undefined&&o.livreMB<500||o.falha=='disco'){return fim('ERRO_INFRAESTRUTURA','Erro de Infraestrutura: Espaço em disco insuficiente na Staging Area (< 500MB livre).')}
 let usarLattes=o.fontes.lattes;
 if(usarLattes&&o.falha=='timeout'){
  if(!o.continuar){L('3 tentativas de reconexão (30s) esgotadas.');return fim('ERRNETWORKTIMEOUT','ALERTA: Falha de conexão com a base Lattes/CNPq. Operação abortada sem alterar o DW.')}
  usarLattes=false;L('Fonte Lattes ignorada após falha de conexão.')}
 let recs=[],docsCpd=S.docs.filter(d=>d.ativo);
 if(o.fontes.sabi){const p=parseXml(genXml('sabi','obra',SABI));recs.push(...p.recs.map(r=>({...r,fonte:'SABi'})));L('SABi extraído: '+p.recs.length)}
 if(usarLattes){const p=parseXml(o.xmlLattes||genXml('lattes','producao',LATTES[o.arq=='invalido'?'ok':(o.arq||'ok')],o.arq=='invalido'));
  if(p.erro){L(p.erro);return fim('ERROR_SCHEMA',p.erro)} /* rollback: nada foi gravado */
  recs.push(...p.recs.map(r=>({...r,fonte:'Lattes'})));L('Lattes extraído: '+p.recs.length)}
 row.lidos=recs.length;
 const tmp=[],idx={},quar=[],links=[];
 for(const r of recs){
  if(r.fonte=='SABi'&&!r.ok){row.filtrados++;continue}
  const d=docsCpd.find(x=>x.cpf==r.cpf);
  if(!r.t||!r.cpf||!d){quar.push({fonte:r.fonte,payload:r,motivo:!r.t||!r.cpf?'Campo obrigatório nulo':'Docente não localizado'+(r.cpf?'':''),st:'PENDENTE'});continue}
  const key=r.doi||norm(r.t)+'|'+r.ano,ex=idx[key]||S.fatos.find(f=>(f.doi&&f.doi==r.doi)||(!r.doi&&norm(f.titulo)==norm(r.t)&&f.ano==r.ano));
  if(ex){row.dup++;ex.dedup=true;if(!String(ex.fonte).includes(r.fonte))ex.fonte='SABi+Lattes';
   if(r.fonte=='Lattes'&&r.q&&r.q!='N/A')ex.q=r.q; /* Lattes: autoria/Qualis mais recente */
   if(ex.id)links.push({fato:ex.id,crit:r.doi?'DOI':'Título+Ano'});continue}
  const f={id:S.nid++,doc:d.id,dept:d.dept,tipo:r.tipo,q:r.q||'N/A',ano:r.ano,titulo:r.t.toUpperCase(),doi:r.doi,fonte:r.fonte,dedup:false};idx[key]=f;tmp.push(f)}
 try{tmp.forEach((f,i)=>{if(o.falha=='bd'&&i==Math.min(2,tmp.length-1))throw new Error('db')})}
 catch(e){S.nid-=tmp.length;L('Conexão perdida; rollback atômico (0 registros gravados).');return fim('FALHA_CONEXAO_BD','Conexão com o banco de dados perdida. Operação abortada')}
 S.fatos.push(...tmp);row.grav=tmp.length;row.rej=quar.length;S.quar.push(...quar.map(q=>({...q,id:S.quar.length+1+quar.indexOf(q),data:new Date().toISOString()})));
 S.links.push(...links);
 const parcial=quar.length>0||(o.fontes.lattes&&!usarLattes);
 return fim(parcial?'CARGA_PARCIAL':'SUCESSO',parcial?'Carga Parcial: '+row.grav+' gravados, '+row.rej+' em quarentena.':'Carga ETL concluída com sucesso. '+row.grav+' registros processados')}
const cron=(arq)=>runETL({modo:'Incremental',fontes:{sabi:1,lattes:1,cpd:1},arq:arq||'ok',usuario:'cron'});

/* ---- OLAP ---- */
function query(f){
 if(+f.ini>+f.fim)return{erro:'A data inicial não pode ser posterior à data final'};
 const rows={};let total=0,pt=0;
 for(const x of S.fatos){if(x.ano<f.ini||x.ano>f.fim)continue;if(f.dept&&x.dept!=f.dept)continue;if(f.tipos&&!f.tipos.includes(x.tipo))continue;if(f.qualis&&x.q!=f.qualis)continue;
  const p=pts(x),r=rows[x.dept]??={c:x.dept,n:deptN(x.dept),qtd:0,pts:0,docs:{}},d=r.docs[x.doc]??={n:S.docs[x.doc].nome,qtd:0,pts:0};
  r.qtd++;r.pts+=p;d.qtd++;d.pts+=p;total++;pt+=p}
 return{rows:Object.values(rows).sort((a,b)=>b.pts-a.pts),total,pts:Math.round(pt*100)/100}}
function rank(ano){return DEPTS.map(d=>{const a=S.fatos.filter(f=>f.dept==d.c&&f.ano==ano);return{c:d.c,n:d.n,qtd:a.length,pts:Math.round(a.reduce((s,f)=>s+pts(f),0)*100)/100,docentes:S.docs.filter(x=>x.dept==d.c&&x.ativo).length}}).sort((a,b)=>b.pts-a.pts)}
function indic(c,ano){const docs=S.docs.filter(d=>d.dept==c&&d.ativo&&d.ch>0);
 if(!docs.length)return{erro:'Impossível calcular indicadores: cadastro de docentes incompleto no sistema do CPD.'};
 const r=rank(ano),p=rank(ano-1),me=r.find(x=>x.c==c),pr=p.find(x=>x.c==c);
 return{pts:me.pts,var:pr.pts?Math.round((me.pts/pr.pts-1)*1000)/10:null,media:Math.round(me.qtd/docs.length*100)/100,pos:r.indexOf(me)+1,n:docs.length,
  docs:docs.map(d=>{const a=S.fatos.filter(f=>f.doc==d.id&&f.ano==ano);return{n:d.nome,qtd:a.length,pts:Math.round(a.reduce((s,f)=>s+pts(f),0)*100)/100}})}}
function distribuir(teto,w,ano,user){
 if(Math.round((w.q+w.cl+w.pat)*100)!=10000)return{erro:'Os pesos devem somar 100%.'};
 const cnt=DEPTS.map(d=>{const a=S.fatos.filter(f=>f.dept==d.c&&f.ano==ano);return{d,q:a.filter(f=>f.tipo==TIPOS[0]&&['A1','A2'].includes(f.q)).length,cl:a.filter(f=>f.tipo==TIPOS[1]||f.tipo==TIPOS[2]).length,pat:a.filter(f=>f.tipo==TIPOS[7]).length}});
 const T={q:0,cl:0,pat:0};cnt.forEach(c=>{for(const k in T)T[k]+=c[k]});
 const sh=cnt.map(c=>['q','cl','pat'].reduce((s,k)=>s+(T[k]?w[k]/100*c[k]/T[k]:0),0)),sum=sh.reduce((a,b)=>a+b,0);
 if(!sum)return{erro:'Sem produções no ano-base.'};
 const cents=Math.round(teto*100),raw=sh.map(s=>cents*s/sum),fl=raw.map(Math.floor);let left=cents-fl.reduce((a,b)=>a+b,0);
 raw.map((v,i)=>[v-fl[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,left).forEach(([,i])=>fl[i]++); /* Maiores Restos */
 const rows=cnt.map((c,i)=>({n:c.d.n,pct:sh[i]/sum*100,cents:fl[i]}));
 S.sims.push({u:user?.user,t:new Date().toISOString(),tipo:'GLOBAL_REITORIA',teto,valor:rows.reduce((s,r)=>s+r.cents,0)/100,status:'EM_ANALISE'});
 return{rows,totalCents:rows.reduce((s,r)=>s+r.cents,0)}}
function projecao(base,pct,user){pct=parseFloat(String(pct).replace(',','.'));
 if(isNaN(pct)||pct<0||pct>50)return{erro:'O valor do percentual de projeção deve estar entre 0,0% e 50,0%.'};
 const v=Math.round(base*(1+pct/100)*100)/100;S.sims.push({u:user?.user,t:new Date().toISOString(),tipo:'WHAT_IF_DEPARTAMENTO',teto:base,pct,valor:v,status:'SIMULADO'});return{valor:v}}
const csv=r=>'Departamento;Qtd;Pontos\n'+r.rows.map(x=>`${x.n};${x.qtd};${x.pts}`).join('\n')+`\nTOTAL;${r.total};${r.pts}`;
const xml=r=>`<?xml version="1.0" encoding="UTF-8"?><relatorio>${r.rows.map(x=>`<departamento nome="${x.n}" qtd="${x.qtd}" pontos="${x.pts}"/>`).join('')}<total qtd="${r.total}" pontos="${r.pts}"/></relatorio>`;
