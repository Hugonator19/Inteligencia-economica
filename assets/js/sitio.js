/* Interacción del sitio público. No llama a la API: de eso se encarga portal.js. */
(function(){
var $=function(i){return document.getElementById(i)},S=window.IE_SITIO||{},doc=document,lento=matchMedia("(prefers-reduced-motion:reduce)").matches;
function todos(q,f){Array.prototype.forEach.call(doc.querySelectorAll(q),f)}
function el(t,c,x){var e=doc.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
doc.documentElement.classList.add("js");

/* ---- Navegación ---- */
var menu=$("menu"),ab=$("abrirMenu");
function abre(v){menu.classList.toggle("abierto",v);ab.setAttribute("aria-expanded",v);doc.body.style.overflow=v?"hidden":""}
ab.addEventListener("click",function(){abre(ab.getAttribute("aria-expanded")!=="true")});
menu.addEventListener("click",function(e){if(e.target.closest("a")&&menu.classList.contains("abierto"))abre(false)});
doc.addEventListener("keydown",function(e){if(e.key==="Escape"&&menu.classList.contains("abierto")){abre(false);ab.focus()}});
matchMedia("(min-width:1081px)").addEventListener("change",function(e){if(e.matches&&menu.classList.contains("abierto"))abre(false)});
var ruta=$("ruta");
function baja(){$("cabecera").classList.toggle("baja",scrollY>8);
 if(!lento){var r=ruta.getBoundingClientRect(),p=(innerHeight*.86-r.top)/(innerHeight*.55);ruta.style.setProperty("--p",Math.max(0,Math.min(1,p)))}
 var act="inicio";["inicio","que-hacemos","soluciones","como-funciona","nosotros","contacto"].forEach(function(i){if($(i).getBoundingClientRect().top<innerHeight*.4)act=i});
 todos("#menu a",function(a){if(a.hash==="#"+act)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current")})}
addEventListener("scroll",baja,{passive:true});addEventListener("resize",baja);baja();

/* ---- Acceso: todos los botones usan el inicio de sesión existente (#openLogin) ---- */
var capa=$("loginLayer"),quien=null;
todos("[data-login]",function(b){b.addEventListener("click",function(){quien=b;abre(false);$("openLogin").click()})});
$("openLogin").addEventListener("click",function(e){if(e.isTrusted){quien=$("openLogin");if(menu.classList.contains("abierto")){abre(false);doc.body.style.overflow="hidden"}}});
capa.addEventListener("keydown",function(e){if(e.key!=="Tab")return;var f=capa.querySelectorAll("button,input"),a=f[0],z=f[f.length-1];
 if(e.shiftKey&&doc.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&doc.activeElement===z){e.preventDefault();a.focus()}});
new MutationObserver(function(){if(!capa.classList.contains("open")&&quien){if($("clientPortal").hidden)quien.focus();quien=null}}).observe(capa,{attributes:true,attributeFilter:["class"]});
new MutationObserver(function(){doc.body.classList.toggle("en-portal",!$("clientPortal").hidden)}).observe($("clientPortal"),{attributes:true,attributeFilter:["hidden"]});
/* Aviso si el servidor tarda, y errores visibles cuando la ventana de acceso ya se cerró */
var reloj;
new MutationObserver(function(){var t=$("loginStatus").textContent,conecta=/^Conectando/.test(t);clearTimeout(reloj);$("loginEspera").hidden=true;
 if(conecta)reloj=setTimeout(function(){$("loginEspera").hidden=false},6000);
 else if(t&&!$("clientPortal").hidden){$("portalStatus").textContent=t+" Cierra sesión y vuelve a intentarlo.";$("portalStatus").className="portal-error"}
}).observe($("loginStatus"),{childList:true,characterData:true,subtree:true});
if(location.hash==="#acceso")$("openLogin").click();

/* ---- Antes y después ---- */
var R=[
 {a:["Punto de venta","03/11/26","cafe molido 1k","12",""],b:["Punto de venta","3 nov 2026","Café molido 1 kg","12","Validado"],c:"ok",k:12},
 {a:["Excel de caja","2026-11-03","CAFÉ MOLIDO 1KG","12",""],b:["Excel de caja","3 nov 2026","Café molido 1 kg","12","Repetido: no se suma"],c:"rep",k:12},
 {a:["Pedidos por WhatsApp","3-nov","cafe 1 kilo","8",""],b:["Pedidos por WhatsApp","3 nov 2026","Café molido 1 kg","8","Validado"],c:"ok",k:8},
 {a:["Libreta de mostrador","mar 3","Café M. kg","5",""],b:["Libreta de mostrador","3 nov 2026","Café molido 1 kg","5","Validado"],c:"ok",k:5},
 {a:["Libreta de mostrador","","café","?",""],b:["Libreta de mostrador","Sin fecha","Café molido 1 kg","","Falta la cantidad: se pide a mostrador"],c:"fal",k:0}];
function regs(v){var h=$("regs");h.textContent="";var s=0;
 R.forEach(function(r){var tr=el("tr",v?r.c:""),d=v?r.b:r.a;d.forEach(function(t,i){var td=el("td",i===3?"n":i===4?"et":"");if(t)td.appendChild(el("span","",t));tr.appendChild(td)});h.appendChild(tr);if(!v||r.c==="ok")s+=r.k});
 $("suma").textContent=s+" kg";$("sumaN").textContent=v?"validados, con un registro por confirmar":"si se suman los archivos tal como llegan";
 todos("#demo .seg button",function(b){b.setAttribute("aria-pressed",(+b.dataset.v===v))})}
todos("#demo .seg button",function(b){b.addEventListener("click",function(){regs(+b.dataset.v)})});regs(0);

/* ---- Ventas por hora ---- */
var HO=[14,22,31,38,52,74,68,29,24,35,47,40],max=Math.max.apply(0,HO),hh=$("horas");
HO.forEach(function(v){var i=el("i");i.style.height=v/max*100+"%";hh.appendChild(i)});
function hora(){var i=+$("hora").value,v=HO[i],p=Math.round((1-v/max)*100),h=9+i,flo=v<max*.45;
 Array.prototype.forEach.call(hh.children,function(e,j){e.className=j===i?"sel"+(flo?" baja":""):""});
 var t=h+":00 a "+(h+1)+":00: "+v+" cuentas. "+(p?p+" % menos que la hora más fuerte."+(flo?" Vale la pena revisarla.":""):"Es la hora más fuerte del día.");
 $("horaO").textContent=t;$("hora").setAttribute("aria-valuetext",t)}
$("hora").addEventListener("input",hora);hora();

/* ---- Portal de demostración (empresas y cifras ficticias) ---- */
var M=["Jun","Jul","Ago","Sep","Oct","Nov"];
var E=[
 {n:"Cafetería Demo",v:[182,176,190,204,198,221],f:[["Ventas",100],["Compras",96],["Gastos",91],["Nómina",40]],h:[["La tarde entre semana creció tres meses seguidos.","Con evidencia"],["Un insumo se compró dos veces la misma semana.","Por revisar"]]},
 {n:"Ferretería Demo",v:[340,352,361,338,322,309],f:[["Ventas",100],["Compras",72],["Gastos",95],["Nómina",100]],h:[["Las ventas bajan desde septiembre y la baja se concentra en una categoría.","Con evidencia"],["Hay compras sin proveedor identificado.","Falta información"]]},
 {n:"Distribuidora Demo",v:[510,498,535,561,549,583],f:[["Ventas",100],["Compras",98],["Gastos",97],["Nómina",96]],h:[["Dos rutas concentran los retrasos de entrega.","Con evidencia"],["Un gasto de octubre se sale de lo normal.","Por revisar"]]}];
var cual=0;
function graf(){var g=$("apG"),w=g.clientWidth,h=g.clientHeight;if(!w)return;var v=E[cual].v,lo=Math.min.apply(0,v),hi=Math.max.apply(0,v),x=function(i){return 22+i*(w-50)/5},y=function(n){return 34+(hi-n)/(hi-lo)*(h-84)},d="M"+x(0)+" "+y(v[0]),t="";
 for(var i=1;i<6;i++){var c=(x(i)-x(i-1))/2;d+="C"+(x(i-1)+c)+" "+y(v[i-1])+" "+(x(i)-c)+" "+y(v[i])+" "+x(i)+" "+y(v[i])}
 v.forEach(function(n,i){t+='<text x="'+x(i)+'" y="'+(h-4)+'" text-anchor="middle">'+M[i]+'</text><text'+(i===5?' class="u"':'')+' x="'+x(i)+'" y="'+(y(n)-15)+'" text-anchor="middle">'+n+'</text><circle cx="'+x(i)+'" cy="'+y(n)+'" r="'+(i===5?8:4.5)+'" fill="'+(i===5?'#e6a84d':'#17b8a6')+'"/>'});
 g.innerHTML='<svg role="img" aria-label="Ventas de junio a noviembre: '+v.join(", ")+' mil pesos"><path d="'+d+'" fill="none" stroke="#17b8a6" stroke-width="5" stroke-linecap="round"/>'+t+'</svg>'}
function empresa(i){cual=i;var e=E[i],a=e.v[5],b=e.v[4],c=(a/b-1)*100,inc=e.f.filter(function(f){return f[1]<90}),pr=Math.round(e.f.reduce(function(s,f){return s+f[1]},0)/e.f.length),cs=(c>0?"+":"−")+Math.abs(c).toFixed(1)+" %";
 todos("#emp button",function(x,j){x.setAttribute("aria-pressed",j===i)});
 $("apN").textContent=e.n;
 $("apR").textContent="Las ventas de noviembre "+(c>0?"subieron ":"bajaron ")+Math.abs(c).toFixed(1)+" % contra octubre. "+(inc.length?"Todavía no se calcula la utilidad porque la información de "+inc[0][0].toLowerCase()+" está incompleta.":"La información alcanza para calcular la utilidad del mes.");
 var k=$("apK");k.textContent="";[["Ventas del mes","$"+a+" mil"],["Contra octubre",cs],["Información completa",pr+" %"],["Utilidad",inc.length?"Falta "+inc[0][0].toLowerCase():"Lista para calcular",inc.length]].forEach(function(q){var d=el("div",q[2]?"no":"");d.appendChild(el("span","",q[0]));d.appendChild(el("b","",q[1]));k.appendChild(d)});
 var s=$("apE");s.textContent="";e.f.forEach(function(f){var d=el("div",f[1]<90?"baj":"");d.appendChild(el("span","",f[0]));d.appendChild(el("span","",f[1]+" %"));var z=el("i");z.style.setProperty("--w",f[1]+"%");d.appendChild(z);s.appendChild(d)});
 var h=$("apH");h.textContent="";e.h.forEach(function(q){var l=el("li");l.appendChild(el("span","",q[0]));l.appendChild(el("em","",q[1]));h.appendChild(l)});graf()}
E.forEach(function(e,i){var b=el("button","",e.n);b.type="button";b.addEventListener("click",function(){empresa(i)});$("emp").appendChild(b)});empresa(0);
new ResizeObserver(graf).observe($("apG"));

/* ---- Planes: los mismos precios y alcances del sitio anterior ---- */
var PL=[
 ["Arranque Digital","$0 de implementación","Mensualidad $1,490 · primer mes sin costo",[
  "Acceso al portal IE y 1 tablero comercial",
  "Integración de 1 fuente de datos",
  "Diagnóstico inicial y controles básicos de calidad",
  "Actualización mensual y soporte estándar",
  "Base de datos propia de la empresa y entrega de SQL al finalizar"
 ]],
 ["Control Empresarial","$24,900 a $34,900","Mensualidad $3,500 a $4,900",[
  "Todo lo incluido en Arranque Digital",
  "Hasta 2 fuentes unificadas y 2 tableros",
  "Limpieza, conciliación y trazabilidad de registros",
  "Biblioteca digital e historial de entregables",
  "Base de datos propia de la empresa y entrega de SQL al finalizar"
 ]],
 ["Inteligencia Empresarial","$45,000 a $65,000","Mensualidad $7,500 a $11,000",[
  "Todo lo incluido en Control Empresarial",
  "Hasta 5 fuentes y 4 tableros con validaciones",
  "Indicadores financieros y operativos según disponibilidad",
  "Reporte ejecutivo periódico y seguimiento mensual",
  "Roles de usuario, bitácora y biblioteca documental",
  "Base de datos propia de la empresa y entrega de SQL al finalizar"
 ]],
 ["Inteligencia Avanzada","Desde $95,000 · proyectos complejos desde $160,000","Mensualidad $15,000 a $25,000+",[
  "Todo lo incluido en Inteligencia Empresarial",
  "Múltiples sucursales e integraciones especializadas",
  "Modelos de rentabilidad y simulación de escenarios",
  "Indicadores a la medida y permisos avanzados",
  "Acompañamiento ejecutivo y revisión de desempeño",
  "Base de datos propia de la empresa y entrega de SQL al finalizar"
 ]]];
PL.forEach(function(p,i){var d=el("article","plan"+(i?"":" inicio"));d.appendChild(el("h3","",p[0]));d.appendChild(el("p","pr",p[1]));d.appendChild(el("p","me",p[2]));var u=el("ul");p[3].forEach(function(t){u.appendChild(el("li","",t))});d.appendChild(u);
 var a=el("a","btn","Me interesa");a.href="#contacto";a.setAttribute("aria-label","Me interesa "+p[0]);a.addEventListener("click",function(){$("cPlan").value=p[0]});d.appendChild(a);$("planesL").appendChild(d);$("cPlan").appendChild(el("option","",p[0]))});

/* ---- Contacto ---- */
todos("[data-correo]",function(e){e.hidden=!S.correo;e.textContent=S.correo||"";e.href="mailto:"+S.correo});
function mensaje(){var mal=null;["cNombre","cEmpresa"].forEach(function(i){var v=!$(i).value.trim();$(i).setAttribute("aria-invalid",v);if(v&&!mal)mal=$(i)});
 $("cAviso").textContent=mal?"Escribe tu nombre y el de tu empresa para continuar.":"";if(mal){mal.focus();return null}
 return"Hola, soy "+$("cNombre").value.trim()+", de "+$("cEmpresa").value.trim()+" ("+$("cGiro").value+"). Quiero agendar un diagnóstico inicial."+($("cPlan").value?" Me interesa el plan "+$("cPlan").value+".":"")+($("cPregunta").value.trim()?" Me gustaría saber: "+$("cPregunta").value.trim():"")}
$("formaContacto").addEventListener("submit",function(e){e.preventDefault();var t=mensaje();if(t)location.href="mailto:"+S.correo+"?subject="+encodeURIComponent("Diagnóstico inicial")+"&body="+encodeURIComponent(t)});
$("cCorreo").addEventListener("click",function(){var t=mensaje();if(t)location.href="mailto:"+S.correo+"?subject="+encodeURIComponent("Diagnóstico inicial")+"&body="+encodeURIComponent(t)});

/* ---- Entrada suave: el contenido siempre es visible, solo se desplaza ---- */
if(!lento){var io=new IntersectionObserver(function(l){l.forEach(function(e){if(e.isIntersecting){e.target.classList.add("ya");io.unobserve(e.target)}})},{rootMargin:"0px 0px -6% 0px"});
 todos(".demo,.pz,.app,.giros li,.prin li,.forma",function(e){e.classList.add("sube");io.observe(e)})}

/* Analítica propia y opcional: solo se activa tras consentimiento afirmativo. */
(function(){
 var banner=document.getElementById("cookieConsent");
 var consentKey="ie_analytics_consent_v1";
 var api=(window.IE_API_URL||"").replace(/\\/$/,"");
 function readCookie(name){var match=document.cookie.match(new RegExp("(?:^|; )"+name+"=([^;]*)"));return match?decodeURIComponent(match[1]):"";}
 function writeCookie(name,value,days){document.cookie=name+"="+encodeURIComponent(value)+"; Max-Age="+(days*86400)+"; Path=/; SameSite=Lax; Secure";}
 function sessionId(){
  var id=readCookie("ie_analytics_session");
  if(!id){id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID().replace(/-/g,""):("ie"+Date.now().toString(36)+Math.random().toString(36).slice(2));writeCookie("ie_analytics_session",id,180);}
  return id;
 }
 function track(eventName){
  if(localStorage.getItem(consentKey)!=="accepted"||!api)return;
  var id=sessionId();
  fetch(api+"/api/v1/analytics/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:id,event_name:eventName,page_path:location.pathname})}).catch(function(){});
 }
 window.IETrack=track;
 function setConsent(value){
  localStorage.setItem(consentKey,value);
  if(value!=="accepted"){document.cookie="ie_analytics_session=; Max-Age=0; Path=/; SameSite=Lax; Secure";}
  if(banner)banner.hidden=true;
  if(value==="accepted")track("page_view");
 }
 if(banner){
  var saved=localStorage.getItem(consentKey);
  banner.hidden=!!saved;
  document.getElementById("acceptCookies").addEventListener("click",function(){setConsent("accepted");});
  document.getElementById("rejectCookies").addEventListener("click",function(){setConsent("rejected");});
  document.getElementById("cookiePreferences").addEventListener("click",function(){banner.hidden=false;});
 }
 if(localStorage.getItem(consentKey)==="accepted")track("page_view");
 document.querySelectorAll("[data-login],#openLogin").forEach(function(el){el.addEventListener("click",function(){track("login_open");});});
 document.querySelectorAll("#planesL a").forEach(function(el){el.addEventListener("click",function(){track("plan_interest");});});
 var contact=document.getElementById("formaContacto");
 if(contact)contact.addEventListener("focusin",function(){track("contact_open");},{once:true});
})();
})();
