/* Sitio público IE: navegación, planes, contacto y consentimiento. */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var S=window.IE_SITIO||{},doc=document,menu=$("menu"),menuButton=$("abrirMenu"),layer=$("loginLayer");
var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
doc.documentElement.classList.add("js");
function all(selector,fn){Array.prototype.forEach.call(doc.querySelectorAll(selector),fn);}
function el(tag,className,text){var node=doc.createElement(tag);if(className)node.className=className;if(text!=null)node.textContent=text;return node;}
function menuOpen(open){
 if(!menu||!menuButton)return;
 menu.classList.toggle("abierto",!!open);
 menuButton.setAttribute("aria-expanded",open?"true":"false");
 doc.body.style.overflow=open?"hidden":"";
}
if(menu&&menuButton){
 menuButton.addEventListener("click",function(){menuOpen(menuButton.getAttribute("aria-expanded")!=="true");});
 menu.addEventListener("click",function(e){if(e.target.closest("a")&&menu.classList.contains("abierto"))menuOpen(false);});
 doc.addEventListener("keydown",function(e){if(e.key==="Escape"&&menu.classList.contains("abierto")){menuOpen(false);menuButton.focus();}});
 var wide=matchMedia("(min-width:1441px)"),wideChange=function(e){if(e.matches)menuOpen(false);};
 if(wide.addEventListener)wide.addEventListener("change",wideChange);else if(wide.addListener)wide.addListener(wideChange);
}
all("[data-demo]",function(button){button.addEventListener("click",function(){window.location.href="./demo.html";});});
all("[data-login]",function(button){button.addEventListener("click",function(){menuOpen(false);var open=$("openLogin");if(open)open.click();});});
all("[data-correo]",function(link){link.textContent=S.correo||"";link.href=S.correo?"mailto:"+S.correo:"#";link.hidden=!S.correo;});
all("#menu a",function(link){link.addEventListener("click",function(){all("#menu a",function(a){a.removeAttribute("aria-current");});link.setAttribute("aria-current","true");});});
if(layer){
 layer.addEventListener("keydown",function(e){
  if(e.key!=="Tab")return;
  var visible=Array.prototype.filter.call(layer.querySelectorAll("button,input"),function(node){return node.offsetParent!==null&&!node.disabled;});
  if(!visible.length)return;
  var first=visible[0],last=visible[visible.length-1];
  if(e.shiftKey&&doc.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&doc.activeElement===last){e.preventDefault();first.focus();}
 });
}
var lastLoginTrigger=null;
all("[data-login],#openLogin",function(node){node.addEventListener("click",function(){lastLoginTrigger=node;});});
if(layer&&window.MutationObserver){
 new MutationObserver(function(){
  if(!layer.classList.contains("open")&&lastLoginTrigger){if($("clientPortal").hidden)lastLoginTrigger.focus();lastLoginTrigger=null;}
 }).observe(layer,{attributes:true,attributeFilter:["class"]});
}
if($("clientPortal")&&window.MutationObserver){
 new MutationObserver(function(){doc.body.classList.toggle("en-portal",!$("clientPortal").hidden);}).observe($("clientPortal"),{attributes:true,attributeFilter:["hidden"]});
}
if($("loginStatus")&&$("loginEspera")&&window.MutationObserver){
 var waitTimer=null;
 new MutationObserver(function(){
  var message=$("loginStatus").textContent||"",connecting=/^Conectando/.test(message);
  clearTimeout(waitTimer);$("loginEspera").hidden=true;
  if(connecting)waitTimer=setTimeout(function(){$("loginEspera").hidden=false;},6000);
  else if(message&&$("clientPortal")&&!$("clientPortal").hidden){$("portalStatus").textContent=message+" Cierra sesión y vuelve a intentarlo.";$("portalStatus").className="portal-error";}
 }).observe($("loginStatus"),{childList:true,characterData:true,subtree:true});
}
if(location.hash==="#acceso"&&$("openLogin"))$("openLogin").click();

/* Planes: precios y alcances viven únicamente aquí. */
var plans=[
 {name:"Arranque Digital",setup:"$0",monthly:"$1,490",offer:"Primer mes sin costo",who:"Para una pyme que quiere empezar por ventas y una sola fuente.",tag:"Punto de partida",items:["Acceso al portal IE y 1 tablero comercial","Integración de 1 fuente de datos","Diagnóstico inicial y controles básicos de calidad","Actualización mensual y soporte estándar","Base de datos de la empresa y entrega de SQL al cierre, según contrato"]},
 {name:"Control Empresarial",setup:"$24,900 a $34,900",monthly:"Desde $3,500",who:"Para empresas que necesitan cruzar más de una fuente y consultar dos tableros.",items:["Todo lo incluido en Arranque Digital","Hasta 2 fuentes unificadas y 2 tableros","Limpieza, conciliación y trazabilidad de registros","Biblioteca digital e historial de entregables","Base de datos de la empresa y entrega de SQL al cierre, según contrato"]},
 {name:"Inteligencia Empresarial",setup:"$45,000 a $65,000",monthly:"Desde $7,500",who:"Para negocios con varias fuentes y seguimiento periódico de indicadores.",items:["Todo lo incluido en Control Empresarial","Hasta 5 fuentes y 4 tableros con validaciones","Indicadores financieros y operativos según disponibilidad","Reporte ejecutivo periódico y seguimiento mensual","Roles de usuario, bitácora y biblioteca documental"]},
 {name:"Inteligencia Avanzada",setup:"Desde $95,000; proyectos complejos desde $160,000",monthly:"Desde $15,000",who:"Para operaciones con varias sucursales o integraciones especializadas.",items:["Todo lo incluido en Inteligencia Empresarial","Múltiples sucursales e integraciones especializadas","Modelos de rentabilidad y escenarios, si los datos lo permiten","Indicadores a la medida y permisos avanzados","Acompañamiento ejecutivo y revisión de desempeño"]}
];
var planHost=$("planesL"),planSelect=$("cPlan");
plans.forEach(function(plan,index){
 var card=el("article","plan"+(index===0?" inicio":""));
 if(index===0)card.appendChild(el("span","plan-badge","Punto de partida"));
 card.appendChild(el("h3","",plan.name));
 card.appendChild(el("p","plan-para",plan.who));
 var price=el("div","plan-prices");
 var setup=el("div","plan-price");setup.appendChild(el("span","","Pago inicial · implementación"));setup.appendChild(el("strong","",plan.setup));
 var monthly=el("div","plan-price");monthly.appendChild(el("span","",plan.offer?"Mensualidad · "+plan.offer:"Mensualidad"));monthly.appendChild(el("strong","",plan.monthly));
 price.appendChild(setup);price.appendChild(monthly);card.appendChild(price);
 var list=el("ul","plan-includes");plan.items.forEach(function(item){list.appendChild(el("li","",item));});card.appendChild(list);
 card.appendChild(el("p","plan-deliverables","Entregables: reporte semanal, mensual, semestral y anual."));
 card.appendChild(el("p","plan-excludes","No incluye licencias externas, infraestructura adicional ni trabajos fuera del alcance. La disponibilidad de indicadores depende de la calidad y suficiencia de tus datos."));
 var choose=el("a","btn btn-l","Pedir diagnóstico");choose.href="#contacto";choose.dataset.plan=plan.name;card.appendChild(choose);
 if(planHost)planHost.appendChild(card);
 if(planSelect)planSelect.appendChild(el("option","",plan.name)).value=plan.name;
});
all("[data-plan]",function(link){link.addEventListener("click",function(){if(planSelect)planSelect.value=link.dataset.plan;});});

/* Contacto por correo con alternativas para quien no tiene un programa configurado. */
function makeMessage(){
 var name=$("cNombre"),company=$("cEmpresa"),notice=$("cAviso");
 var invalid=null;
 [name,company].forEach(function(input){var bad=!input.value.trim();input.setAttribute("aria-invalid",bad?"true":"false");if(bad&&!invalid)invalid=input;});
 if(invalid){notice.textContent="Escribe tu nombre y el de tu empresa para continuar.";invalid.focus();return null;}
 if(!S.correo){notice.textContent="El correo de contacto todavía no está configurado.";return null;}
 notice.textContent="";
 return "Hola, soy "+name.value.trim()+", de "+company.value.trim()+" ("+$("cGiro").value+"). Quiero solicitar un diagnóstico inicial."+
  ($("cPlan").value?" Me interesa el plan "+$("cPlan").value+".":"")+
  ($("cPregunta").value.trim()?" Mi pregunta es: "+$("cPregunta").value.trim():"");
}
function copyText(value,status){
 if(!value){status.textContent="No hay contenido para copiar.";return;}
 function fallback(){
  var area=el("textarea","copy-fallback");area.value=value;doc.body.appendChild(area);area.select();
  var ok=false;try{ok=doc.execCommand("copy");}catch(e){}area.remove();
  status.textContent=ok?"Copiado.":"No se pudo copiar automáticamente. Selecciona y copia el texto manualmente.";
 }
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(value).then(function(){status.textContent="Copiado.";}).catch(fallback);}
 else fallback();
}
var form=$("formaContacto");
if(form)form.addEventListener("submit",function(e){
 e.preventDefault();var message=makeMessage();if(!message)return;
 window.location.href="mailto:"+encodeURIComponent(S.correo)+"?subject="+encodeURIComponent("Diagnóstico inicial IE")+"&body="+encodeURIComponent(message);
});
if($("copiarMensaje"))$("copiarMensaje").addEventListener("click",function(){var message=makeMessage();if(message)copyText(message,$("contactCopyStatus"));});
if($("copiarCorreo"))$("copiarCorreo").addEventListener("click",function(){copyText(S.correo,$("contactCopyStatus"));});

/* Consentimiento: analítica opcional solo tras aceptación explícita. */
(function(){
 var banner=$("cookieConsent"),key="ie_analytics_consent_v1",api=(window.IE_API_URL||"").replace(/\/$/,"");
 function stored(){try{return localStorage.getItem(key)||"";}catch(e){return "";}}
 function save(value){try{localStorage.setItem(key,value);}catch(e){}}
 function cookie(name){var match=document.cookie.match(new RegExp("(?:^|; )"+name+"=([^;]*)"));return match?decodeURIComponent(match[1]):"";}
 function sessionId(){var id=cookie("ie_analytics_session");if(!id){id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID().replace(/-/g,""):"ie"+Date.now().toString(36)+Math.random().toString(36).slice(2);document.cookie="ie_analytics_session="+encodeURIComponent(id)+"; Max-Age=15552000; Path=/; SameSite=Lax; Secure";}return id;}
 function track(eventName){if(stored()!=="accepted"||!api)return;fetch(api+"/api/v1/analytics/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:sessionId(),event_name:eventName,page_path:location.pathname})}).catch(function(){});}
 window.IETrack=track;
 function setConsent(value){save(value);if(value!=="accepted")document.cookie="ie_analytics_session=; Max-Age=0; Path=/; SameSite=Lax; Secure";if(banner)banner.hidden=true;if(value==="accepted")track("page_view");}
 if(banner){
  banner.hidden=!!stored();
  if($("acceptCookies"))$("acceptCookies").addEventListener("click",function(){setConsent("accepted");});
  if($("rejectCookies"))$("rejectCookies").addEventListener("click",function(){setConsent("rejected");});
  if($("cookiePreferences"))$("cookiePreferences").addEventListener("click",function(){banner.hidden=false;});
 }
 all("[data-login],#openLogin",function(node){node.addEventListener("click",function(){track("login_open");});});
 all("#planesL [data-plan]",function(node){node.addEventListener("click",function(){track("plan_interest");});});
 if(form)form.addEventListener("focusin",function(){track("contact_open");},{once:true});
})();
})();