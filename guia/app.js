{
const $=i=>document.getElementById(i),E=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),
N=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),
P=n=>'$'+Math.round(n).toLocaleString('es-AR'),U=u=>/^https:\/\//.test(u||'')?E(u):'';
const G={
vestido:'<path d="M23 6l4 6h10l4-6 5 4-5 14 12 32q-21 8-42 0l12-32-5-14z"/><path class=s d="M23 24h18M27 26l-7 30M37 26l7 30"/>',
remera:'<path d="M22 8q10 9 20 0l15 9-7 12-6-4v31H20V25l-6 4-7-12z"/><path class=s d="M20 25v-5M44 25v-5"/>',
camisa:'<path d="M22 8l10 8 10-8 15 9-6 13-7-4v30H20V26l-7 4-6-13z"/><path class=s d="M32 16v40M24 9l8 11 8-11"/>',
jean:'<path d="M19 6h26l5 52H37l-5-32-5 32H14z"/><path class=s d="M19 13h26M32 13v13M21 14q1 7-3 9M43 14q-1 7 3 9"/>',
calza:'<path d="M20 6h24l1 24-3 28h-8l-2-28-2 28h-8l-3-28z"/><path class=s d="M20 13h24M23 30l1 27M41 30l-1 27"/>',
corpino:'<path d="M14 26q18 2 18 6 0-4 18-6 6 22-8 23-9 0-10-10-1 10-10 10-14-1-8-23z"/><path class=s d="M15 26l5-20M49 26l-5-20M20 30q9 2 11 9M44 30q-9 2-11 9"/>',
malla:'<path d="M19 6h5q-1 17 8 17t8-17h5q-2 16 2 28 1 8-8 24H25q-9-16-8-24 4-12 2-28z"/><path class=s d="M20 35q12 6 24 0"/>',
body:'<path d="M23 8q9 8 18 0l14 9-6 10-5-3v18q-6 2-8 14h-8q-2-12-8-14V24l-5 3-6-10z"/><path class=s d="M28 52h8"/>',
taco:'<path d="M8 18q8 1 13 11 6 14 31 16 7 1 6 9H36q-9 0-18-16l-2 20h-5z"/><path class=s d="M21 29q-3 3-3 9"/>',
zapa:'<path d="M7 24q8 5 16-3l5 1q8 13 24 16 7 2 6 14H7z"/><path class=s d="M7 45h51M28 30l5-4M33 34l5-4M38 37l4-4"/>',
cartera:'<path d="M12 28h40l4 28H8z"/><path class=k d="M21 29v-7q0-11 11-11t11 11v7"/><path class=s d="M27 42h10"/>',
collar:'<path d="M32 40l7 9-7 9-7-9z"/><path class=k d="M12 8q0 32 20 32T52 8"/><circle cx="17" cy="26" r="3.6"/><circle cx="23" cy="35" r="3.6"/><circle cx="47" cy="26" r="3.6"/><circle cx="41" cy="35" r="3.6"/>',
cama:'<path d="M8 42q24-5 48 0v14H8z"/><path d="M12 27q20-4 40 0v11q-20-4-40 0z"/><path d="M16 12q16-4 32 0v11q-16-4-32 0z"/><path class=s d="M8 49h48"/>',
saco:'<path d="M21 7l11 9 11-9 13 9 2 32-9 1-3-17 1 26H17l1-26-3 17-9-1 2-32z"/><path class=s d="M21 8l11 28L43 8M32 36v22"/>'};
const R={ // rubro: nombre corto, color, dibujos, letra
'ropa de mujer':['Mujer','#d2203c',['vestido','remera','jean'],0],'vestidos':['Vestidos','#c93a78',['vestido','vestido','vestido'],5],'fiesta':['Fiesta','#7b2160',['vestido','corpino','vestido'],1],'sastrería':['Sastrería','#4d5a66',['saco','camisa','jean'],5],'jeans':['Jeans','#2355a8',['jean','jean','remera'],3],'talles grandes':['Talles grandes','#0a7a68',['camisa','jean','vestido'],0],'lencería y pijamas':['Lencería y pijamas','#c24b72',['corpino','malla','corpino'],1],'mallas':['Mallas','#0b86ab',['malla','corpino','malla'],5],'deportiva':['Deportiva','#d9540f',['calza','remera','zapa'],4],'hombre':['Hombre','#31435c',['camisa','jean','remera'],3],'chicos':['Chicos','#e09a00',['remera','jean','vestido'],2],'bebés':['Bebés','#3f9a78',['body','remera','body'],2],'calzado':['Calzado','#8a4527',['taco','zapa','taco'],3],'carteras':['Carteras','#a8561a',['cartera','cartera','collar'],5],'bijou y accesorios':['Bijou y accesorios','#7d5bb0',['collar','cartera','collar'],1],'blanquería':['Blanquería','#467fa8',['cama','cama','cama'],0]};
const svg=k=>`<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">${G[k].replace(/class=s/g,'fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"').replace(/class=k/g,'fill="none" stroke="currentColor" stroke-width="3"')}</svg>`;
const PAR=['#efe7da','#d9b8a4','#dfe0da','#c9d3c0','#e8cfa6','#cfc8d6'],DARK=['#4a4260','#5a4152','#45465a','#3f4a50','#584a4a','#4b3f66'];
const TIP={'musculosa/top':'Musculosa o top','short/bermuda':'Short o bermuda','camisa/blusa':'Camisa o blusa','pantalon':'Pantalón','campera/abrigo':'Campera o abrigo','blazer/chaleco':'Blazer o chaleco','buzo/sweater':'Buzo o sweater','malla/bikini':'Malla o bikini','body/bebe':'Body','corpino':'Corpiño','bombacha/boxer':'Bombacha o bóxer','bijou':'Bijou'};
const tip=t=>TIP[t]||t[0].toUpperCase()+t.slice(1);
let T=[],X=[],M=Object.create(null),guard=new Set(),orden='min',rubro='',calle='';
const F={min:'',ori:'',niv:new Set(),pub:new Set(),ext:new Set()};
try{const g=JSON.parse(localStorage.getItem('guardadas')||'[]');if(Array.isArray(g))guard=new Set(g.filter(k=>typeof k==='string'))}catch{}

const niv=t=>t.nivel_precio?`<span class="pr" role="img" aria-label="Precio ${t.nivel_precio} de 5">${'$'.repeat(t.nivel_precio)}<i>${'$'.repeat(5-t.nivel_precio)}</i></span>`:'<span class="sd">Precio sin dato</span>';
const compra=t=>(t.solo_reventa?'Solo revendedores, ':'')+compra0(t).replace(/^M/,m=>t.solo_reventa?'m':m),compra0=t=>t.compra==='una'?'Sin mínimo publicado':t.compra==='minimo'?'Mínimo '+P(t.minimo):t.id==='swaga'?'Mínimo 10 prendas':'Mínimo a consultar';
const punt=()=>'';
const wa=t=>t.whatsapp?'https://wa.me/'+t.whatsapp.replace(/\D/g,'')+'?text='+encodeURIComponent("Hola, vi su tienda en avellanedaynazca.com.ar y quería hacerles una consulta: "):'';
const IC={Instagram:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.2" cy="6.8" r=".7"/></svg>',WhatsApp:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21l1.500-4.600A9 9 0 1 1 8 19.700z"/><path d="M8.500 8c0 4 3.500 7.500 7.500 7.500l.8-2-2.300-1.200-1 1c-1.300-.6-2.200-1.500-2.800-2.800l1-1L10.500 7.200z"/></svg>'};
const SM=new Set([]),OG=t=>{const[u,h]=t.web.split(/(?=#)/);return SM.has(t.id)||/^https:\/\/([^/]+\.)?modatex\.com\.ar\//.test(u)||/[?&]utm_source=/.test(u)?t.web:u+(u.includes('?')?'&':'?')+"utm_source=avellanedaynazca.com.ar&utm_medium=referral"+(h||'')};
const TI={'Ir a la tienda':'web',Instagram:'instagram',WhatsApp:'whatsapp'},links=(t,todos)=>{const a=[];if(U(t.web))a.push([OG(t),'Ir a la tienda']);if(U(t.instagram))a.push([t.instagram,'Instagram']);if(wa(t))a.push([wa(t),'WhatsApp']);if(todos){if(U(t.facebook))a.push([t.facebook,'Facebook']);if(U(t.tiktok))a.push([t.tiktok,'TikTok'])}return `<div class="lnk">${a.map(([u,n])=>`<a href="${U(u)}" target="_blank" rel="noopener" data-c="${E(t.id)} ${TI[n]||'otro'}"${!todos&&IC[n]?` class="ic" title="${n}"`:''}>${!todos&&IC[n]?`${IC[n]}<span class="sr">${n}</span>`:n}<span class="sr"> de ${E(t.nombre)}</span></a>`).join('')}</div>`};
const cora=t=>`<button class="gua" data-g="${E(t.id)}" aria-pressed="${guard.has(t.id)}" aria-label="Guardar ${E(t.nombre)}"><svg viewBox="0 0 24 24"><path d="M12 20.5C4 15 2.500 11 2.500 8.300A4.800 4.800 0 0 1 12 6.500a4.800 4.800 0 0 1 9.500 1.800C21.500 11 20 15 12 20.500z"/></svg></button>`;
const local=(t,i,tag='button')=>{const r=R[t.rubro],w=t.nombre.split(/\s+/),lg=t.nombre.length>15||w.some(p=>p.length>10);return `<${tag} class="loc l${r[3]}" ${tag==='button'?`data-t="${E(t.id)}"`:'aria-hidden="true"'} style="--c:${r[1]};--pared:light-dark(${PAR[i%6]},${DARK[i%6]});--h:${[58,34,76,46,90,40][(i*5+t.altura)%6]}px"><span class="piso"><i></i><i></i><i></i></span><span class="cart${lg?' lg':''}">${E(t.nombre)}</span><span class="fr"><span class="tol"></span><span class="vid">${r[2].map(svg).join('')}</span><span class="pta"></span>${reb(t)?'<span class="ofe">REBAJAS</span>':''}<span class="alt">${t.altura||''}</span></span></${tag}>`};
const carta=(t,por)=>`<article class="t" style="--c:${R[t.rubro][1]}"><div class="mini"><span class="tol"></span>${svg(R[t.rubro][2][0])}</div><div class="cu"><h3><button data-t="${E(t.id)}">${E(t.nombre)}</button></h3><p class="dir">${E(t.direcciones[0])}${t.direcciones.length>1?' y '+(t.direcciones.length-1)+' más':''}</p><div class="dt">${niv(t)}<span class="fac">${compra(t)}</span>${punt(t)}</div>${por?`<p class="por">${E(por)}</p>`:`<p class="des">${E(t.descripcion)}</p>`}${t.ofertas?`<p class="car">${E((reb(t)||t.ofertas[0]).texto)}</p>`:''}${links(t)}</div>${cora(t)}</article>`;

// ---------- buscador común ----------
const tx=t=>t._x??=N([t.nombre,t.descripcion,t.categorias,t.detalle_categorias,t.direcciones,t.talles,(t.precios||[]).map(p=>p.item)].flat(3).join(' '));
const FU=o=>/\d ?%|\bsale\b|rebaj|liquid|\d ?x ?\d|navid|reventon/i.test(N(o.texto))&&!/transferencia|efectivo|envio|cuota|desde \$|llevando|unidades|mayorista|cupon|suscrib|cantidad|compras de|codigo/i.test(N(o.texto)),reb=t=>(t.ofertas||[]).find(FU);let peques=false;const tp=(t,...k)=>(t.precios||[]).some(p=>k.includes(p.tipo)&&(p.publico==='ninos')===peques),ct=(t,k)=>t.categorias.includes(k),pb=(t,...k)=>k.some(x=>t.publico.includes(x));
const REG=[
[/\bvestid\w*/,'vestidos',t=>ct(t,'vestidos')||tp(t,'vestido')],[/\bfiesta|casamiento|\bnoche\b|egresad\w*|\bgala\b/,'fiesta',t=>ct(t,'fiesta')],[/\bjeans?\b|denim|vaquero/,'jeans',t=>ct(t,'jeans')||tp(t,'jean')],
[/\bmallas?\b|bikinis?|enteriza|traje de bano|pileta|playa/,'mallas',t=>ct(t,'mallas')||tp(t,'malla/bikini')],[/remer\w*/,'remeras',t=>tp(t,'remera')],[/camis(a|as|ita)\b|blusas?/,'camisas',t=>tp(t,'camisa/blusa')],[/pantalon\w*|palazzo/,'pantalones',t=>tp(t,'pantalon')],[/buzos?\b|sweaters?|pulover/,'buzos y sweaters',t=>tp(t,'buzo/sweater')||/buzo|sweater/.test(tx(t))],[/camperas?|abrigos?|tapado/,'camperas',t=>tp(t,'campera/abrigo')||/campera/.test(tx(t))],[/\bshorts?\b|bermudas?/,'shorts',t=>tp(t,'short/bermuda')],[/polleras?|faldas?/,'polleras',t=>tp(t,'pollera')],[/blazers?|sastrer\w*|\bsacos?\b|\btrajes?\b(?! de bano)|oficina/,'sastrería',t=>ct(t,'sastrería')||tp(t,'blazer/chaleco')],
[/zapat\w*|sandalias?|\bbotas?\b|calzado|borcegos?|zuecos?/,'calzado',t=>ct(t,'calzado')||tp(t,'calzado')],[/carteras?|mochilas?|bolsos?|rinoneras?/,'carteras',t=>ct(t,'carteras')],[/bijou\w*|\baros?\b|collar\w*|pulseras?|cintur\w*|\bcintos?\b|accesorios/,'accesorios',t=>ct(t,'bijou y accesorios')],
[/sabanas?|toallas?|toallon\w*|acolchados?|blanqu\w*|cortinas?|almohadas?|\bcama\b/,'blanquería',t=>ct(t,'blanquería')],[/lencer\w*|corpin\w*|bombachas?|ropa interior|pijamas?|boxers?/,'lencería y pijamas',t=>ct(t,'lencería y pijamas')||/pijama|ropa interior|boxer/.test(tx(t))],[/deport\w*|\bgym\b|gimnasio|calzas?|entren\w*|yoga|running/,'deportiva',t=>ct(t,'deportiva')||tp(t,'calza')],
[/talles? (grandes?|especiales?|amplios?)|plus|curvy|x{2,}l|talle (4[89]|5\d|6\d)/,'talles grandes',t=>ct(t,'talles grandes')],
[/\bhombres?|marido|\bnovio|masculin\w*/,'hombre',t=>pb(t,'hombre')],[/chic[oa]s?\b|\bnen[ea]s?|\bhij[oa]s?|\bninos?\b|\bninas?\b|infantil|colegi\w*|teens?/,'chicos',t=>pb(t,'ninos')],[/beb[ea]s?\b|recien nacid\w*|ajuar/,'bebés',t=>pb(t,'bebes')],[/\bmujer(es)?\b|femenin\w*/,'mujer',t=>pb(t,'mujer')],
[/sin minimo|(una|1) (sola|prenda|unidad)|de a un[ao]|por menor|minorista/,'sin mínimo publicado',t=>t.compra==='una'],[/no (sea|sean|muy|tan|demasiado| )*car[oa]s?/,'no muy cara',t=>t.nivel_precio&&t.nivel_precio<=3],[/barat\w*|economic\w*/,'barata',t=>t.nivel_precio&&t.nivel_precio<=2],
[/ofertas?|descuentos?|rebajas?|\bsale\b|promo\w*/,'con rebajas',t=>!!reb(t)],[/cambi\w*|devol\w*/,'publica cambios',t=>!!t.cambios],[/cuotas/,'cuotas',t=>/cuota/.test(N(JSON.stringify([t.pagos,t.ofertas])))],[/envio gratis/,'envío gratis',t=>/envio gratis|gratis/.test(N(JSON.stringify([t.envios,t.ofertas])))]];
const VAC=new Set('para como quiero busco necesito alguna alguno algun unas unos algo tienda tiendas local locales ropa donde comprar compra venden venda vendan tengan tenga tiene talle talles hasta menos pesos lucas entre sobre esta este estan flores avellaneda buenos aires online linda lindo lindas lindos buena buen buenos buenas precio precios sea sean muy mucho poco anos dos tres cuatro uno una con sin que los las del por mas pero tambien puede pueda regalo hay toda todo todos todas familia barrio zona calle cerca que ver marca marcas'.split(' '));
const enCalle=(t,k)=>k==='*'?chicas.includes(t.calle):t.calle===k||t.direcciones.some(d=>N(d).includes(ult(k))),ult=k=>N(k).split(' ').pop();
function leer(q){let s=' '+N(q)+' ',c=[];peques=/chic[oa]s?\b|nen[ea]|\bhij|\bnin[oa]|beb[ea]|infantil/.test(s);
 const solo=/^\s*av(da|enida)?\.?\s+avellaneda|^\s*avellaneda(\s+\d+)?\s*$/.test(s);
 for(const k of new Set(T.map(t=>t.calle))){const n=ult(k);if(k==='Otra'||n==='avellaneda'&&!solo)continue;const m=s.match(new RegExp('\\b'+n+'\\b(?:\\s+(\\d{2,4})\\b)?'));if(m){const al=m[1]&&T.filter(t=>t.direcciones.some(d=>new RegExp(n+'\\D*\\b'+m[1]+'\\b').test(N(d))));c.push([k+(al?.length?' '+m[1]:''),al?.length?t=>al.includes(t):t=>enCalle(t,k)]);s=s.replace(m[0],' ').replace(/\b(av|avda|avenida|calle)\b\.?/g,' ')}}
 for(const [r,n,f] of REG){const m=s.match(r);if(m){c.push([n,f]);s=s.replace(new RegExp(r.source,'g'),' ')}}
 for(const m of [...s.matchAll(/(\d[\d.]*)\s*(mil|k|lucas)?\b/g)]){let v=+m[1].replace(/\./g,'');if(m[2])v*=1000;if(v>=3000)c.push(['mínimo hasta '+P(v),t=>t.compra==='una'||t.minimo<=v]);s=s.replace(m[0],' ')}
 const w=s.split(/[^a-z0-9]+/).filter(p=>p.length>2&&!VAC.has(p));return{c,w}}
// "Isostacia" encuentra a "Isostasia": compara cómo suena el nombre
const FO=s=>N(s).replace(/ph/g,'f').replace(/ch/g,'x').replace(/h/g,'').replace(/qu|k|c(?![ei])/g,'k').replace(/c(?=[ei])|z/g,'s').replace(/v/g,'b').replace(/ll/g,'y').replace(/y/g,'i').replace(/[^a-z0-9]/g,'').replace(/(.)\1+/g,'$1');
const suena=(t,f)=>{const p=t.nombre.split(/[\s/(]+/);return f.length>3&&p.some((_,i)=>FO(p.slice(i).join('')).startsWith(f))};
// errores de escritura: la palabra conocida más parecida
const VOC='vestidos remeras camisas blusas pantalones jeans camperas abrigos buzos sweaters shorts bermudas polleras blazers mallas bikinis calzas corpiños bombachas lencería pijamas zapatillas zapatos sandalias botas borcegos calzado carteras mochilas bijou collares pulseras cinturones accesorios sábanas toallas acolchados cortinas almohadas blanquería deportiva fiesta sastrería hombre mujer chicos nenes bebés grandes ofertas'.split(' ');
const dist=(a,b)=>{let p=[...Array(b.length+1).keys()],pp;for(let i=1;i<=a.length;i++){const f=[i];for(let j=1;j<=b.length;j++){f[j]=Math.min(p[j]+1,f[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])f[j]=Math.min(f[j],pp[j-2]+1)}pp=p;p=f}return p[b.length]};
const sinS=s=>s.replace(/e?s$/,''),lim=n=>n>7?2:n>3?1:0;
const parecida=(p,l)=>{const a=sinS(FO(p));if(a.length<4)return;let m,d=9;for(const v of l){const b=sinS(FO(v)),x=dist(a,b);if(x<=lim(Math.min(a.length,b.length))&&x<d){d=x;m=v}}return m};
const CON=()=>[...VOC,...[...new Set(T.map(t=>t.calle))].filter(k=>k!=='Otra').map(ult)];
function buscar(q,ya){let n=N(q).trim();if(!n)return{r:T,d:[]};
 if(!ya&&!T.some(t=>(' '+N(t.nombre)).includes(' '+n))){const l=CON(),z=n.replace(/[a-z]{4,}/g,p=>leer(p).c.length?p:l.find(v=>sinS(FO(v))===sinS(FO(p)))||p);if(z!==n)return{...buscar(z,1),cor:z}}
 const {c,w}=leer(q),igual=T.filter(t=>N(t.nombre)===n);if(igual.length)return{r:igual,d:[]};
 if(!c.length&&!w.length&&/[a-z]/.test(n)&&!T.some(t=>N(t.nombre).startsWith(n)))return{r:T,d:[]};
 if(!c.length||w.length){let nom=T.filter(t=>N(t.nombre).includes(n));if(!nom.length)nom=T.filter(t=>suena(t,FO(q)));if(nom.length)return{r:nom,d:[]};if(!c.length&&!w.length)return{r:T,d:[]}}
 if(!ya){let z=n,hubo=0;for(const p of w){if(T.some(t=>tx(t).includes(p)))continue;const v=parecida(p,CON());if(v){z=z.replace(p,v);hubo=1}}if(hubo){const b=buscar(z,1);if(b.r.length)return{...b,cor:z}}}
 let r=T.map(t=>[t,c.filter(x=>x[1](t)).length,w.filter(p=>tx(t).includes(p)).length]);
 const need=c.length;let ex=r.filter(x=>x[1]===need&&(need||x[2]));
 if(w.length&&!need){const mx=Math.max(...ex.map(x=>x[2]),0);ex=ex.filter(x=>x[2]===mx)}
 if(need&&w.length){const b=ex.filter(x=>x[2]);if(b.length)ex=b}
 if(!ex.length&&!need){const f=parecida(n,T.flatMap(t=>[t.nombre,...t.nombre.split(/[\s/(]+/).filter(p=>p.length>3)]));if(f){const v=T.filter(t=>t.nombre===f||t.nombre.split(/[\s/(]+/).includes(f));return{r:v,d:[],cor:v.length===1?v[0].nombre:f}}}
 let par=false;if(!ex.length&&need>1){const mx=Math.max(...r.map(x=>x[1]));ex=r.filter(x=>x[1]===mx&&mx>0);par=true}
 return{r:ex.sort((a,b)=>b[2]-a[2]).map(x=>x[0]),d:c.map(x=>x[0]),par}}

const bay=t=>t.google?(t.google.puntaje*t.google.resenas+4.2*40)/(t.google.resenas+40):0;
const cm=t=>t.compra==='una'?0:t.minimo||1e9;
const OR={min:(a,b)=>cm(a)-cm(b)||(b.precios||[]).length-(a.precios||[]).length,pun:(a,b)=>bay(b)-bay(a),bar:(a,b)=>(a.nivel_precio||9)-(b.nivel_precio||9)||cm(a)-cm(b),car:(a,b)=>(b.nivel_precio||0)-(a.nivel_precio||0)||bay(b)-bay(a),nom:(a,b)=>a.nombre.localeCompare(b.nombre,'es')};
// origen: [nacional, importado], con 2 lo dice su web, 1 no lo aclara (así va si falta), 0 dice que es del otro. Con el filtro puesto van primero las que lo dicen
const deO=t=>(t.origen||[1,1])[F.ori==='nac'?0:1];
function filtradas(todas){const b=buscar($('q').value);let r=b.r.filter(t=>(todas||!calle||enCalle(t,calle))&&(!rubro||ct(t,rubro))&&(!F.min||(F.min==='una'?t.compra==='una':t.compra==='una'||t.minimo<=+F.min))&&(!F.niv.size||F.niv.has(String(t.nivel_precio)))&&(!F.pub.size||[...F.pub].some(p=>p==='casa'?ct(t,'blanquería'):t.publico.includes(p)))&&(!F.ori||deO(t))&&[...F.ext].every(e=>e==='of'?reb(t):e==='ca'?t.cambios:e==='tg'?ct(t,'talles grandes'):e==='pu'?t.google&&t.google.puntaje>=4.3&&t.google.resenas>=20:guard.has(t.id)));return{...b,r:[...r].sort((a,c)=>(F.ori?deO(c)-deO(a):0)||OR[orden](a,c))}}
let vista='ta',tope=48;
const enModatex=()=>{const n=N($('q').value).trim(),f=FO(n);return calle||rubro||F.min||F.ori||F.niv.size||F.pub.size||F.ext.size?[]:n?X.filter(x=>N(x.nombre).includes(n)||suena(x,f)):X};
const abecedario=l=>{const g={};for(const t of [...l].sort((a,b)=>N(a.nombre).localeCompare(N(b.nombre),'es'))){const c=N(t.nombre)[0].toUpperCase(),k=/[A-Z]/.test(c)?c:'0-9';(g[k]??=[]).push(t)}return Object.entries(g).sort((a,b)=>a[0].localeCompare(b[0]))};
function pintarAZ(l){const x=enModatex(),g=abecedario(l.concat(x));$('otx').hidden=!x.length;$('otx').textContent=`Hay ${x.length===1?'una más que vende':x.length+' más que venden'} dentro de Modatex y van solo con nombre y link: buscamos su dirección y no apareció, así que no sabemos si tienen local en la zona.`;$('abc').innerHTML=g.map(([k])=>`<button data-l="${k}" aria-label="Ir a la ${k}">${k}</button>`).join('');
 $('az').innerHTML=g.map(([k,v])=>`<section class="lz" id="z-${k}"><h3>${k}</h3><ul>${v.map(t=>t.url?`<li><a href="${U(t.url)}" target="_blank" rel="noopener"><b>${E(t.nombre)}</b><small>En Modatex, dirección sin confirmar</small></a></li>`:`<li><button data-t="${E(t.id)}"><b>${E(t.nombre)}</b><small>${niv(t)}</small><small>${R[t.rubro][0]}, ${E(t.direcciones[0])}</small><small>${compra(t).replace('Sin mínimo publicado','Sin mínimo').replace('Mínimo ','Mín. ').replace(', mínimo ',', mín. ')}</small></button></li>`).join('')}</ul></section>`).join('');$('abc').hidden=!g.length;$('abc').scrollLeft=0;letra()}
function letra(){if(vista!=='az')return;const y=$('abc').getBoundingClientRect().bottom+12;let a='';for(const s of $('az').children)if(s.getBoundingClientRect().top<=y)a=s.id.slice(2);for(const b of $('abc').children){const o=b.dataset.l===a,x=b.getAttribute('aria-current')==='true';if(o!==x){b.setAttribute('aria-current',o);if(o)$('abc').scrollLeft=b.offsetLeft-$('abc').offsetLeft-$('abc').clientWidth/2+21}}}
// ---------- mapa: se carga recién cuando alguien lo abre ----------
let mapa,pidiendo;
const traer=(t,a)=>new Promise((si,no)=>{const e=document.createElement(t);Object.assign(e,a);e.onload=si;e.onerror=no;document.head.append(e)});
function pintarMapa(l){const dir=d=>!calle||calle==='*'||N(d).includes(ult(calle));if(mapa)return mapa.actualizar(l,dir);if(pidiendo)return;
 $('mpt').textContent='Cargando el mapa…';pidiendo=(async()=>{try{const [r]=await Promise.all([fetch('mapa.json'),traer('link',{rel:'stylesheet',href:'mapa/mapa.css'}),traer('script',{src:'mapa/leaflet.js'})]);if(!r.ok)throw 0;const d=await r.json();await traer('script',{src:'mapa/grupos.js'});await traer('script',{src:'mapa/mapa.js'});
 mapa=crearMapa($('mp'),d,{E,color:t=>R[t.rubro][1],dibujo:t=>svg(R[t.rubro][2][0]),rubro:t=>R[t.rubro][0],calles:T.map(t=>t.calle),abrir:id=>{nuestro=true;location.hash='t-'+id}});$('mpt').textContent='Los números juntan locales cercanos: tocalos para acercarte. Tocá un local para ver su ficha.';if(vista==='ma')pintar()}
 catch(e){console.error(e);pidiendo=0;$('mpt').innerHTML='No se pudo cargar el mapa. <button type="button" class="lk" id="mpr">Probar de nuevo</button>'}})()}
function pintar(mas){if(mas!==1)tope=48;const b=filtradas(),n=b.r.length,az=vista==='az',ma=vista==='ma';$('vta').setAttribute('aria-pressed',!az&&!ma);$('vaz').setAttribute('aria-pressed',az);$('vma').setAttribute('aria-pressed',ma);$('lis').hidden=$('ord').hidden=az||ma;$('mpc').hidden=!ma;$('az').hidden=!az;$('abc').hidden=!az;$('mas').hidden=az||ma||n<=tope;$('mas').textContent=`Mostrar más (quedan ${n-tope})`;$('cnt').textContent=(n===1?'1 tienda':n+' tiendas')+(calle&&calle!=='*'?' en '+calle:calle?' en otras calles':'');$('tcal').hidden=!calle;const qq=$('q').value.trim(),eq=b.cor?` Buscamos “${E(b.cor)}”.`:'';
 $('nia').innerHTML=!qq?'Encuentra por nombre, prenda, rubro o calle, aunque lo escribas con algún error.':n?`${n===1?'Hay 1 tienda':`Hay ${n} tiendas`}${calle?' en la calle elegida':''}.${eq} <button type="button" class="lk" id="ver">Ver la lista</button>`:calle&&filtradas(1).r.length?`En esa calle no hay. En todas las calles hay ${filtradas(1).r.length}. <button type="button" class="lk" id="tc2">Ver todas las calles</button>`:'No encontramos tiendas con eso. Probá con otra palabra.';pintarCalle(b.r);if(az){$('lis').innerHTML='';pintarAZ(b.r);document.documentElement.style.setProperty('--bh',$('bar').offsetHeight+'px')}else{const x=$('q').value.trim()?enModatex().slice(0,6):[];$('otx').hidden=!x.length;$('otx').innerHTML='También venden en Modatex, sin dirección confirmada: '+x.map(o=>`<a href="${U(o.url)}" target="_blank" rel="noopener">${E(o.nombre)}</a>`).join(', ')+'.';$('az').innerHTML='';$('lis').innerHTML=ma?'':b.r.slice(0,tope).map(t=>carta(t)).join('');if(ma)pintarMapa(b.r)}
 const act=(F.min?1:0)+(F.ori?1:0)+F.niv.size+F.pub.size+F.ext.size;$('abre').textContent=act?`Filtros (${act})`:'Filtros';$('lim').hidden=!$('q').value;
 $('vac').hidden=(!!n||!!$('q').value.trim()&&!$('otx').hidden)&&!b.par;$('vac').textContent=!n?(F.ext.has('gu')&&!guard.size?'Todavía no tenés favoritas. Tocá el corazón de una tienda y queda acá, en este navegador.':'Ninguna tienda cumple con todo eso. Probá sacando un filtro o con menos palabras.'):b.par?'Ninguna cumple con todo lo que escribiste. Estas son las que más se acercan.':'';
 document.querySelectorAll('#rub button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.r===rubro))}
let fila=[],puestos=0;
const sumar=()=>{const v=fila.slice(puestos,puestos+24);if(!v.length)return;$('cua').insertAdjacentHTML('beforeend',v.map((t,i)=>{const k=puestos+i,a=fila[k-1];return((!calle||calle==='*')&&t.calle!==a?.calle?`<span class="esq">${E(t.calle==='Otra'?'Otras calles':t.calle)}</span>`:'')+local(t,k)}).join(''));puestos+=v.length};
function pintarCalle(l){const o=[...$('cal').options].map(x=>x.value),p=t=>{const i=o.indexOf(t.calle);return i<0?99:i};fila=[...l].sort((a,b)=>p(a)-p(b)||a.calle.localeCompare(b.calle)||a.altura-b.altura);puestos=0;$('cua').innerHTML='';sumar();$('cua').scrollLeft=0;const n=fila.length,q=n===1?'1 local':n+' locales';
 $('cin').textContent=!n?'Ningún local con esa búsqueda.':calle&&calle!=='*'?`${q} en orden de numeración. Tocá uno para entrar.`:calle?`${q} de calles con una o dos tiendas en la guía.`:`${q}, calle por calle. Tocá uno para entrar.`}
let chicas=[];

// ---------- ficha ----------
const sd=v=>v?E(v):'<span class="sd">sin dato</span>';
function ficha(t){window.contar?.(t.id,'ficha');const i=T.indexOf(t),pr=t.precios||[];$('dlg').innerHTML=`<button class="cer" id="cer">Cerrar</button><div class="dcab">${local(t,i,'div')}</div><div class="vereda"></div>
<div class="dcu"><div class="cabt"><h2 id="dtit">${E(t.nombre)}</h2>${cora(t)}</div><div class="dt">${niv(t)}<span class="fac">${compra(t)}</span>${punt(t)}</div><p style="margin-top:10px">${E(t.descripcion)}</p>${links(t,1)}${t.aviso?`<p class="avi"><b>Tené en cuenta.</b> ${E(t.aviso)}</p>`:''}
<h3>Ofertas</h3>${t.ofertas?`<ul class="of">${t.ofertas.map(o=>`<li><span class="car">${E(o.texto)}</span></li>`).join('')}</ul><p class="sd" style="font-size:14px;margin-top:8px">Vistas en su web el ${t.visto||'28/12/2026'}.</p>`:`<p class="sd">Sin ofertas publicadas el ${t.visto||'28/12/2026'}.</p>`}
<h3>Cómo se compra</h3><dl><dt>Mínimo</dt><dd>${E(t.minimo_texto||compra(t))}${t.nota_compra?`<br><span class="sd">${E(t.nota_compra)}</span>`:''}</dd><dt>Envíos</dt><dd>${sd(t.envios)}</dd><dt>Retiro</dt><dd>${sd(t.retiro)}</dd><dt>Pagos</dt><dd>${sd(t.pagos)}</dd><dt>Cambios</dt><dd>${sd(t.cambios)}</dd><dt>Talles</dt><dd>${sd(t.talles)}</dd><dt>WhatsApp</dt><dd>${sd(t.whatsapp)}</dd><dt>Dirección</dt><dd>${t.direcciones.map(E).join('<br>')}</dd></dl>
<h3>Precios vistos</h3>${pr.length?`<ul class="pl">${pr.map(p=>`<li><span>${E(p.item)}</span><b>${P(p.ars)}</b>${p.ref?`<small>${E(tip(p.tipo))}${p.publico==='ninos'?' de chicos':''}: el precio del medio en la guía es ${P(p.ref)}</small>`:''}</li>`).join('')}</ul>${t.nivel_precio?'':'<p class="sd" style="margin-top:6px">No alcanzan para ponerle un rango de precios.</p>'}`:'<p class="sd">Sin dato: no pudimos ver precios en su web.</p>'}
<h3>Reputación</h3><p>${U(t.resenas_url)?`<a href="${U(t.resenas_url)}" target="_blank" rel="noopener">Leer sus reseñas en Google Maps</a>`:'<a href="https://www.google.com/maps/search/'+encodeURIComponent(t.nombre+' '+t.direcciones[0]+' Flores Buenos Aires')+'" target="_blank" rel="noopener">Buscar sus reseñas en Google Maps</a>'}</p>${t.prensa?`<p style="margin-top:8px">La nombraron: ${t.prensa.map(p=>`<a href="${U(p.url)}" target="_blank" rel="noopener">${E(p.medio)}</a>${p.fecha?' ('+E(String(p.fecha).slice(0,4))+')':''}`).join(', ')}.</p>`:''}
${U(t.fuente)?`<p class="sd" style="font-size:14px;margin-top:22px">La dirección sale de <a href="${U(t.fuente)}" target="_blank" rel="noopener">esta página</a>. Datos relevados el ${t.visto||'28/12/2026'}.</p>`:''}<p style="margin-top:14px"><button type="button" class="bil" data-bic><svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#1b1a1f" stroke-width="2" stroke-linecap="round"><path d="M13 7.5 10.5 4M19 7.5 21.5 4M7.5 14 3.5 12M6.5 19H2.500M7.5 24l-3.5 2.500M24.5 14l4-2M25.5 19h4M24.5 24l3.5 2.5"/></g><path d="M10 11a6 5.5 0 0 1 12 0z" fill="#1b1a1f"/><ellipse cx="16" cy="19" rx="9.5" ry="10" fill="#cf1b37" stroke="#1b1a1f" stroke-width="2"/><path d="M16 9.500V29" stroke="#1b1a1f" stroke-width="2"/><g fill="#1b1a1f"><circle cx="11.5" cy="15.5" r="1.9"/><circle cx="20.5" cy="15.5" r="1.9"/><circle cx="11.5" cy="22" r="1.9"/><circle cx="20.5" cy="22" r="1.9"/></g></svg><span>Avisar un error de esta tienda</span></button></p></div>`;$('dlg').scrollTop=0}
let foco=null,nuestro=false;const HV={ta:'guia',az:'a-la-z',ma:'mapa'};
function ruta(){const h=location.hash.slice(1);const v={'a-la-z':'az',mapa:'ma'}[h];if(v&&vista!==v){vista=v;pintar();$('vaz').closest('section').scrollIntoView({block:'start'})}const t=h.startsWith('t-')&&M[h.slice(2)];if(t){ficha(t);if(!$('dlg').open){foco=document.activeElement;$('dlg').showModal()}document.documentElement.style.overflow='hidden'}else if($('dlg').open)$('dlg').close();rutaFav(h)}
const cerrar=()=>{if(nuestro){nuestro=false;history.back()}else location.hash=HV[vista]};
$('dlg').addEventListener('close',()=>{document.documentElement.style.overflow=$('favd')?.open?'hidden':'';if(location.hash.startsWith('#t-'))cerrar();foco?.focus?.({preventScroll:true})});
addEventListener('hashchange',ruta);

// ---------- mis favoritas ----------
const mias=()=>[...guard].filter(k=>M[k]).reverse(),leerGuard=()=>{try{const v=localStorage.getItem('guardadas'),g=v&&JSON.parse(v);if(Array.isArray(g))guard=new Set(g.filter(k=>typeof k==='string'))}catch{}},
 anotarGuard=()=>{try{localStorage.setItem('guardadas',JSON.stringify([...guard]))}catch{}},cuantas=n=>n===1?'1 tienda':n+' tiendas';
let ajena=null,favPropio=false,favReloj=0;
function favN(){document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',guard.has(b.dataset.g)));if(!$('favb'))return;const n=mias().length;$('favb').hidden=false;$('favn').hidden=!n;$('favn').textContent=n;$('favb').setAttribute('aria-label',n?'Mis favoritas, '+cuantas(n):'Mis favoritas')}
function favAviso(k){if(!$('favt'))return;if($('favd').open)pintarFav('',1);clearTimeout(favReloj);const si=guard.has(k)&&!document.querySelector('dialog[open]');$('favt').hidden=!si;if(si){$('favt').innerHTML='<span>Quedó en tus favoritas.</span><button type="button" id="favv">Ver la lista</button>';favReloj=setTimeout(()=>$('favt').hidden=true,5000)}}
// de lo que venga en el link solo se usan los nombres que existen en la guía
const abrirLista=h=>{let s=h.slice(6).split('&')[0];try{s=decodeURIComponent(s)}catch{}const v=[...new Set(s.toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean))].slice(0,2000);return{si:v.filter(k=>M[k]),no:v.filter(k=>!M[k]).length}};
const linkLista=()=>(document.querySelector('link[rel=canonical]')?.href||location.origin+'/')+'#lista='+mias().join('.');
function pintarFav(msj,soloTexto){const p=$('favp'),l=$('favl');let ids,h,t='';
 if(ajena){ids=ajena.si;const f=ids.filter(k=>!guard.has(k)).length,n=ids.length;h='Te mandaron una lista';
  t=n?`<p>${n===1?'Es 1 tienda':'Son '+cuantas(n)} de la guía.${ajena.no?ajena.no===1?' Venía otra que no encontramos.':` Venían otras ${ajena.no} que no encontramos.`:''}${f?' Si las sumás, las favoritas que ya tenías quedan como están.':''}</p>`+(f?`<div class="bib"><button type="button" class="bot" id="favs">${f===n?n===1?'Sumarla a mis favoritas':'Sumarlas a mis favoritas':f===1?'Sumar la que me falta':`Sumar las ${f} que me faltan`}</button></div>`:`<p class="favm">${n===1?'Ya la tenés':'Ya las tenés todas'} en tus favoritas.</p>`)
   :`<p>${ajena.no?'Las tiendas de este link no están en la guía.':'Este link vino sin tiendas.'} Pedile a quien te lo mandó que lo copie de nuevo.</p>`;
  if(!f)t+='<div class="bib"><button type="button" class="bot" id="favy">Ver mis favoritas</button></div>'}
 else{ids=mias();h='Mis favoritas';
  t=ids.length?`<p>${cuantas(ids.length)[0].toUpperCase()+cuantas(ids.length).slice(1)}, sin crear cuenta. Quedan en este navegador. Para verlas en otro celular o pasárselas a alguien, mandá el link de tu lista.</p><div class="bib">${navigator.share?'<button type="button" class="bot" id="favm">Mandar mi lista</button>':''}<button type="button" class="${navigator.share?'no':'bot'}" id="favk">Copiar el link</button></div>`
   :'<p>Todavía no tenés ninguna. Tocá el corazón de una tienda y la encontrás acá la próxima vez, sin crear cuenta.</p>'}
 $('favh').textContent=h;p.innerHTML=t+'<p class="favm" id="favr" role="status"></p>';$('favr').textContent=msj||'';if(!soloTexto)l.innerHTML=ids.map(k=>carta(M[k])).join('')}
function rutaFav(h){const d=$('favd');if(!d||h.startsWith('t-'))return;const rec=h.startsWith('lista=');
 if(rec||h==='favoritas'){const ya=d.open&&d.dataset.h===h;if(ya){document.documentElement.style.overflow='hidden';return}d.dataset.h=h;ajena=rec?abrirLista(h):null;pintarFav();$('favt').hidden=true;if(!d.open)d.showModal();d.scrollTop=0;document.documentElement.style.overflow='hidden';window.medirFav?.(rec?'recibir lista':'abrir')}
 else if(d.open)d.close()}
if($('favd')){
 $('favb').onclick=()=>{favPropio=true;location.hash='favoritas'};
 $('favd').addEventListener('close',()=>{document.documentElement.style.overflow='';const h=location.hash;if(h==='#favoritas'||h.startsWith('#lista=')){if(favPropio)history.back();else history.replaceState(null,'','#'+HV[vista])}favPropio=false});
 const copiar=async()=>{const u=linkLista();try{await navigator.clipboard.writeText(u);$('favr').textContent='Link copiado. Pegalo donde quieras: abre estas tiendas.'}catch{$('favr').innerHTML='Copiá este link:<input id="favu" readonly aria-label="Link de tu lista">';$('favu').value=u;$('favu').select()}};
 $('favd').addEventListener('click',async e=>{const i=e.target.id;
  if(i==='favc'||i==='favd')$('favd').close();
  else if(i==='favk'){window.medirFav?.('copiar link');copiar()}
  else if(i==='favm'){window.medirFav?.('mandar lista');try{await navigator.share({title:'Mis tiendas favoritas',text:'Mis tiendas favoritas de Flores:',url:linkLista()})}catch(x){if(x?.name!=='AbortError')copiar()}}
  else if(i==='favs'||i==='favy'){const nue=i==='favs'?ajena.si.filter(k=>!guard.has(k)):[];if(nue.length){leerGuard();nue.reverse().forEach(k=>guard.add(k));anotarGuard();window.medirFav?.('sumar lista');if(F.ext.has('gu'))pintar()}
   history.replaceState(null,'','#favoritas');$('favd').dataset.h='favoritas';ajena=null;favN();pintarFav(nue.length?'Listo, '+(nue.length===1?'se sumó 1 tienda.':'se sumaron '+nue.length+' tiendas.'):'');$('favd').scrollTop=0}});
 $('favt').addEventListener('click',e=>{if(e.target.id==='favv'){favPropio=true;location.hash='favoritas'}});
 addEventListener('storage',e=>{if(e.key==='guardadas'){leerGuard();favN();if(F.ext.has('gu'))pintar()}})}
// ---------- armado ----------
$('ej').innerHTML=['Vestidos de fiesta','Jeans sin mínimo','Talles grandes','Ropa de bebé','Sábanas','Zapatillas','Helguera'].map(x=>`<button type="button">${E(x)}</button>`).join('');
const aLista=()=>$('vta').closest('section').scrollIntoView({block:'start',behavior:'smooth'});
$('ej').onclick=e=>{const b=e.target.closest('button');if(b){$('q').value=b.textContent;pintar()}};
$('rub').innerHTML=Object.entries(R).map(([k,r])=>`<button data-r="${k}" aria-pressed="false" style="--c:${r[1]}">${svg(r[2][0])}${r[0]}</button>`).join('');
const op=(id,tipo,l)=>$(id).innerHTML=l.map(([v,n])=>`<label><input type="${tipo}" name="${id}" id="${id}-${v||'todas'}" value="${v}"${tipo==='radio'&&!v?' checked':''}><span>${n}</span></label>`).join('');
op('fmin','radio',[['','Todas'],['una','Sin mínimo publicado'],['50000','Hasta $50.000'],['100000','Hasta $100.000']]);
op('fniv','checkbox',[1,2,3,4,5].map(n=>[n,'$'.repeat(n)]));
op('fpub','checkbox',[['mujer','Mujer'],['hombre','Hombre'],['ninos','Chicos'],['bebes','Bebés'],['casa','Casa']]);
if($('fori'))op('fori','radio',[['','Todas'],['nac','Nacional o sin aclarar'],['imp','Importado o sin aclarar']]);
op('fext','checkbox',[['of','Con rebajas'],['ca','Publica cambios'],['tg','Talles grandes'],['gu','Mis favoritas']]);
$('fil').onchange=e=>{const x=e.target,k=x.name.slice(1);if(k==='min'||k==='ori')F[k]=x.value;else x.checked?F[k].add(x.value):F[k].delete(x.value);pintar()};
const limpiar=()=>{F.min=F.ori='';F.niv.clear();F.pub.clear();F.ext.clear();rubro='';calle='';$('cal').value='';$('q').value='';document.querySelectorAll('#fil input').forEach(i=>i.checked=i.type==='radio'&&!i.value);pintar()};
$('cero').onclick=limpiar;
$('abre').onclick=()=>{const o=$('fil').classList.toggle('on');$('abre').setAttribute('aria-expanded',o);if(o)$('fil').scrollIntoView({block:'nearest',behavior:'smooth'})};
$('rub').onclick=e=>{const b=e.target.closest('button');if(b){rubro=rubro===b.dataset.r?'':b.dataset.r;pintar()}};
$('ord').onchange=e=>{orden=e.target.value;pintar()};
$('mas').onclick=()=>{const n=tope;tope+=48;pintar(1);$('lis').children[n]?.querySelector('h3 button').focus({preventScroll:true})};
const ver=v=>{if(v===vista)return;vista=v;pintar();location.replace('#'+HV[v])};$('vta').onclick=()=>ver('ta');$('vaz').onclick=()=>ver('az');$('vma').onclick=()=>ver('ma');
$('iraz').onclick=e=>{e.preventDefault();ver('az');$('vaz').closest('section').scrollIntoView({block:'start',behavior:'smooth'})};
$('abc').onclick=e=>{const b=e.target.closest('button');if(b)$('z-'+b.dataset.l).scrollIntoView({block:'start'})};
let cua=0;addEventListener('scroll',()=>{if(vista==='az'&&!cua)cua=requestAnimationFrame(()=>{cua=0;letra()})},{passive:true});addEventListener('resize',()=>{if(vista==='az')document.documentElement.style.setProperty('--bh',$('bar').offsetHeight+'px')});
let esp;$('q').oninput=()=>{clearTimeout(esp);esp=setTimeout(pintar,160)};
$('lim').onclick=()=>{$('q').value='';pintar();$('q').focus()};
$('f').onsubmit=e=>{e.preventDefault();clearTimeout(esp);pintar();$('q').blur();if($('q').value.trim())aLista()};
$('cal').onchange=e=>{calle=e.target.value;pintar()};
$('cua').addEventListener('scroll',()=>{const x=$('cua');if(puestos<fila.length&&x.scrollLeft+x.clientWidth*2>x.scrollWidth)sumar()},{passive:true});
const paso=d=>$('cua').scrollBy({left:d*Math.max(160,$('cua').clientWidth*.75),behavior:'smooth'});$('ant').onclick=()=>paso(-1);$('sig').onclick=()=>paso(1);
$('cua').onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();paso(e.key==='ArrowRight'?1:-1)}};
document.addEventListener('click',e=>{const g=e.target.closest('[data-g]'),t=e.target.closest('[data-t]'),i=e.target.id;
 if(g){const k=g.dataset.g,sale=guard.has(k);leerGuard();sale?guard.delete(k):guard.add(k);if(!sale)window.medirFav?.('guardar');favAviso(k);try{localStorage.setItem('guardadas',JSON.stringify([...guard]))}catch{}favN();if(F.ext.has('gu'))pintar()}
 else if(t){nuestro=true;location.hash='t-'+t.dataset.t}
 else if(i==='cer'||i==='dlg')cerrar();
 else if(i==='mpr')pintar();
 else if(i==='tcal'||i==='tc2'){calle='';$('cal').value='';pintar()}
 else if(i==='ver')aLista()});
async function arrancar(){try{const [r,m,x]=await Promise.all([fetch('tiendas.json'),fetch('precios-del-medio.json'),fetch('modatex.json').catch(()=>null)]);X=x?.ok?await x.json():[];if(!r.ok||!m.ok)throw 0;T=await r.json();const med=await m.json();
 for(const t of T)M[t.id]=t;const c={};T.forEach(t=>c[t.calle]=(c[t.calle]||0)+1);chicas=Object.keys(c).filter(k=>c[k]<3);const gr=Object.keys(c).filter(k=>c[k]>2).sort((a,b)=>c[b]-c[a]);
 $('cal').innerHTML='<option value="">Todas las calles</option>'+gr.map(k=>`<option value="${E(k)}">${E(k)} (${T.filter(t=>enCalle(t,k)).length})</option>`).join('')+'<option value="*">Otras calles</option>';
 const ad=med.filter(x=>x.publico==='adulto'&&x.tiendas>=7).sort((a,b)=>a.ars-b.ars),mx=Math.max(...ad.map(x=>x.ars));$('med').innerHTML=ad.map(x=>`<li>${E(tip(x.tipo))}<div><span style="width:${(x.ars/mx*100).toFixed(1)}%"><em>${P(x.ars)}</em></span></div></li>`).join('');
 favN();pintar();ruta()}catch(e){console.error(e);$('cnt').textContent='No se pudieron cargar las tiendas';$('vac').hidden=false;$('vac').textContent='Recargá la página para probar de nuevo.'}}
arrancar();
}
