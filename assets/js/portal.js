/* Acceso y portal de clientes.
   Usa window.IE_API_URL, que define config.js. */
(function(){
var $=function(i){return document.getElementById(i)};
/* ---- Acceso de clientes: API IE ---- */
var layer=$("loginLayer");
function showLogin(){if(typeof loginMode==="function")loginMode("login");layer.classList.add("open");layer.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";$("loginUser").focus()}
function hideLogin(){layer.classList.remove("open");layer.setAttribute("aria-hidden","true");document.body.style.overflow="";$("loginStatus").textContent="";$("loginPassword").value=""}
$("openLogin").addEventListener("click",showLogin);
$("closeLogin").addEventListener("click",hideLogin);
layer.addEventListener("click",function(e){if(e.target===layer)hideLogin()});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&layer.classList.contains("open"))hideLogin()});
var API_BASE=(window.IE_API_URL||"").replace(/\/$/,"");
var accessToken=null;
var authorizedCompanies=[];
var platformCompanies=[];
var isPlatformAdmin=false;
var selectedCompanyId=null;
var libraryDocuments=[];
var selectedDashboard="ventas";
var dashboardCatalog=[
 {id:"tomografia",code:"00",group:"Visión general",name:"Tomografía · Diagnóstico 360°",status:"En desarrollo",description:"Vista general de la empresa."},
 {id:"radiografias",code:"00A",group:"Visión general",name:"Radiografías · Indicadores individuales",status:"En desarrollo",description:"Ficha individual de cada indicador."},
 {id:"ventas",code:"01",group:"Actividad comercial",name:"Ventas",status:"Base analítica existente · conexión pendiente",description:"Ventas y su evolución."},
 {id:"clientes",code:"02",group:"Actividad comercial",name:"Clientes y demanda",status:"En desarrollo",description:"Comportamiento de la demanda."},
 {id:"caja",code:"03",group:"Finanzas",name:"Flujo de caja",status:"Base analítica existente · conexión pendiente",description:"Entradas y salidas de dinero."},
 {id:"rentabilidad",code:"04",group:"Finanzas",name:"Costos y rentabilidad",status:"Pendiente de información comparable",description:"Costos y rentabilidad, cuando la información esté completa."},
 {id:"inventario",code:"05",group:"Operación",name:"Inventario y abastecimiento",status:"Validación pendiente",description:"Existencias y abastecimiento."},
 {id:"compras",code:"06",group:"Operación",name:"Compras y proveedores",status:"En desarrollo",description:"Compras y proveedores."},
 {id:"solicitudes",code:"07",group:"Operación",name:"Solicitudes",status:"Base analítica existente · conexión pendiente",description:"Solicitudes y su seguimiento."},
 {id:"produccion",code:"08",group:"Producción y capacidad",name:"Producción y productividad",status:"En desarrollo",description:"Producción y uso de recursos."},
 {id:"capacidad",code:"09",group:"Producción y capacidad",name:"Tycoon · Capacidad y recursos",status:"En diseño",description:"Simulador para comparar formas de producir."},
 {id:"expansion",code:"10",group:"Producción y capacidad",name:"Tycoon · Expansión y segunda sucursal",status:"En diseño",description:"Simulador para evaluar una ampliación."},
 {id:"empleados",code:"11",group:"Personas y organización",name:"Empleados y desempeño",status:"En desarrollo",description:"Indicadores del equipo, con datos autorizados."},
 {id:"inteligencia",code:"12",group:"Inteligencia económica",name:"Hallazgos, anomalías y oportunidades",status:"Motor en construcción",description:"Hallazgos con su evidencia."},
 {id:"escenarios",code:"13",group:"Inteligencia económica",name:"Pronósticos y simulador de escenarios",status:"Planeado",description:"Escenarios con supuestos explícitos."},
 {id:"comparativos",code:"14",group:"Inteligencia económica",name:"Comparativos y referencias",status:"Planeado",description:"Comparación contra tu propio historial."},
 {id:"reportes",code:"15",group:"Entregables",name:"Reportes ejecutivos",status:"En desarrollo",description:"Reportes periódicos."},
 {id:"calidad",code:"16",group:"Entregables",name:"Calidad y trazabilidad de datos",status:"Consulta autorizada",description:"Cobertura mensual y trazabilidad de las fuentes incorporadas."}
];
/* Si no hay conexión o el navegador bloquea la petición, el aviso sale en español. */
function request(url,options){
 return fetch(url,options).catch(function(){throw new Error("No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.");});
}
/* Toda petición con sesión pasa por aquí.
   - Si la persona ya cambió de empresa o cerró sesión, la respuesta vieja se descarta.
   - Si el servidor responde 401, la sesión terminó: se limpia todo y se pide entrar de nuevo. */
var vista=0;
async function authFetch(url,options){
 var mia=vista,response=await request(url,options),body=await response.json().catch(function(){return null;});
 if(mia!==vista)return new Promise(function(){});
 if(response.status===401){endSession("Tu sesión terminó. Vuelve a entrar.");return new Promise(function(){});}
 return {ok:response.ok,status:response.status,json:async function(){if(body===null)throw new Error("El servidor respondió algo que no se pudo leer.");return body;}};
}
function clearCompany(){
 vista++;selectedCompanyId=null;libraryDocuments=[];resetDashboardContent();
 $("libraryDocuments").textContent="";$("libraryCount").textContent="";$("libraryUploadStatus").textContent="";
 $("libraryUploadForm").reset();$("librarySeriesId").value="";$("libraryFilter").value="";
 $("libraryWorkspace").hidden=true;$("dashboardWorkspace").hidden=false;$("settingsCard").hidden=true;$("companyHome").hidden=true;
 $("companyName").textContent="";$("companyRole").textContent="";$("brandLogo").value="";
 $("changePasswordForm").reset();$("passwordStatus").textContent="";$("brandingStatus").textContent="";
 applyBranding(null);
}
function endSession(message){
 clearCompany();
 accessToken=null;authorizedCompanies=[];platformCompanies=[];isPlatformAdmin=false;
 $("companyChoices").textContent="";$("platformCompanyChoices").textContent="";
 $("analyticsKpis").textContent="";$("analyticsPages").textContent="";$("analyticsEvents").textContent="";
 $("clientPortal").hidden=true;document.querySelector("main").hidden=false;
 $("companyPicker").hidden=true;$("platformDirectory").hidden=true;portalStatus("");
 $("loginUser").value="";$("loginPassword").value="";
 window.scrollTo(0,0);
 if(message){showLogin();$("loginStatus").textContent=message;}
}
/* Cuando falla una validación, «detail» puede venir como lista: se convierte a texto. */
function detailText(p){var d=p&&p.detail;if(d==="Not Found")return "Esta función todavía no está disponible en el servidor.";return typeof d==="string"?d:Array.isArray(d)?d.map(function(x){return x&&x.msg||"";}).filter(Boolean).join(". "):"";}
var roleNames={owner:"Propietario",admin:"Administrador",viewer:"Consulta"};
function roleName(role){return roleNames[role]||role;}
function safeColor(value){return /^#[0-9a-f]{6}$/i.test(value||"")?value:"#78B9D0";}
function safeLogo(value){return /^data:image\/(png|jpeg|webp|svg\+xml);base64,[a-z0-9+\/=\s]+$/i.test(value||"")?value:"";}
function applyBranding(branding){
 var root=$("clientPortal");
 var color=safeColor(branding&&branding.glass_color);
 root.style.setProperty("--glass-accent",color);
 $("glassColor").value=color;
 $("glassColorValue").textContent=color.toUpperCase();
 var logo=safeLogo(branding&&branding.logo_data_url);
 var img=$("companyLogo"),preview=$("brandLogoPreview"),empty=$("brandLogoEmpty"),fallback=$("companyLogoFallback");
 if(logo){img.src=logo;img.hidden=false;preview.src=logo;preview.hidden=false;if(empty)empty.hidden=true;if(fallback)fallback.hidden=true;}
 else{img.removeAttribute("src");img.hidden=true;preview.removeAttribute("src");preview.hidden=true;if(empty)empty.hidden=false;if(fallback)fallback.hidden=false;}
}
async function loadBranding(tenantId){
 try{
  var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(tenantId)+"/branding",{headers:{Authorization:"Bearer "+accessToken}});
  if(!response.ok)throw new Error("No se pudo cargar la identidad visual.");
  var branding=await response.json();applyBranding(branding);
 }catch(error){applyBranding({glass_color:"#78B9D0",logo_data_url:null});}
}

function salesValueAvailable(value){return value!==null&&value!==undefined&&value!==""&&Number.isFinite(Number(value));}
function salesMoney(value){return salesValueAvailable(value)?new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0}).format(Number(value)):"No disponible";}
function salesNumber(value){return salesValueAvailable(value)?new Intl.NumberFormat("es-MX",{maximumFractionDigits:2}).format(Number(value)):"No disponible";}
function salesBars(title,items,labelFn,valueFn){
 var section=document.createElement("section");section.className="sales-chart-card";
 var heading=document.createElement("h5");heading.textContent=title;section.appendChild(heading);
 if(!items.length){var empty=document.createElement("p");empty.textContent="Sin datos para este periodo.";section.appendChild(empty);return section;}
 var max=Math.max.apply(null,items.map(function(item){var v=valueFn(item);return salesValueAvailable(v)?Number(v):0;}));
 if(max<=0)max=1;
 items.forEach(function(item){
  var value=valueFn(item),row=document.createElement("div");row.className="sales-chart-row";
  var label=document.createElement("span");label.className="sales-chart-label";label.textContent=labelFn(item);
  var track=document.createElement("span");track.className="sales-chart-track";
  var fill=document.createElement("span");fill.className="sales-chart-fill";fill.style.width=(salesValueAvailable(value)?Math.max(0,Number(value)/max*100):0)+"%";track.appendChild(fill);
  var amount=document.createElement("strong");amount.className="sales-chart-value";amount.textContent=salesMoney(value);
  row.appendChild(label);row.appendChild(track);row.appendChild(amount);section.appendChild(row);
 });
 return section;
}
/* Dashboard data belongs only to the current company and mounted module. */
function resetDashboardContent(){
 var detail=$("dashboardDetail");if(!detail)return;
 ["salesDashboardData","qualityDashboardData"].forEach(function(id){var old=$(id);if(old)old.remove();});
 var placeholder=detail.querySelector(".dash-empty");if(placeholder)placeholder.hidden=false;
 setDashboardState("Pendiente de conexión");
}
function setDashboardState(message){
 var detail=$("dashboardDetail"),state=detail&&detail.querySelector(".dash-detail-head .dash-state");
 if(state)state.textContent=message;
 var overall=$("dashConnectionState");if(overall)overall.textContent=message;
}
function currentDashboard(host,company,requestView,module){
 return host.isConnected&&vista===requestView&&selectedCompanyId===company&&selectedDashboard===module&&!!accessToken;
}
async function loadQualityDashboard(){
 var detail=$("dashboardDetail");if(!detail||!selectedCompanyId||!accessToken)return;
 var company=selectedCompanyId,requestView=vista;
 var host=document.createElement("section");host.id="qualityDashboardData";host.className="quality-dashboard-data";
 var loading=document.createElement("p");loading.textContent="Consultando cobertura mensual autorizada…";host.appendChild(loading);detail.appendChild(host);
 var placeholder=detail.querySelector(".dash-empty");if(placeholder)placeholder.hidden=true;
 setDashboardState("Consultando cobertura…");
 try{
  if(!window.IEQuality)throw new Error("El módulo de cobertura no está disponible. Actualiza la página.");
  var base=API_BASE+"/api/v1/tenants/"+encodeURIComponent(company)+"/analytics/publication/";
  var headers={Authorization:"Bearer "+accessToken};
  var results=await Promise.all(window.IEQuality.SOURCES.map(function(spec){return authFetch(base+spec.id+"?limit=1000",{headers:headers,cache:"no-store"});}));
  var payloads=await Promise.all(results.map(function(r){return r.json();}));
  if(!currentDashboard(host,company,requestView,"calidad"))return;
  for(var i=0;i<results.length;i++)if(!results[i].ok)throw new Error(detailText(payloads[i])||"No hay acceso autorizado a esta fuente.");
  var model=window.IEQuality.buildModel(payloads);
  window.IEQuality.render(host,model);
  setDashboardState(model.months.length?"Cobertura parcial · lote validado":"Sin datos autorizados disponibles");
 }catch(error){
  if(!currentDashboard(host,company,requestView,"calidad"))return;
  host.textContent="";
  var message=document.createElement("p");message.className="sales-pending";
  message.textContent=error.message||"No fue posible consultar la cobertura.";
  host.appendChild(message);setDashboardState("Cobertura no disponible");
 }
}
async function loadSalesDashboard(){
 var detail=$("dashboardDetail");if(!detail||!selectedCompanyId||!accessToken)return;
 var company=selectedCompanyId,requestView=vista;
 var old=$("salesDashboardData");if(old)old.remove();
 var host=document.createElement("section");host.id="salesDashboardData";host.className="sales-dashboard-data";
 var loading=document.createElement("p");loading.textContent="Consultando ventas verificadas…";host.appendChild(loading);
 detail.appendChild(host);
 var stale=detail.querySelector(".dash-empty");if(stale)stale.hidden=true;
 var state=detail.querySelector(".dash-detail-head .dash-state");if(state)state.textContent="Consultando datos verificados…";
 var base=API_BASE+"/api/v1/tenants/"+encodeURIComponent(selectedCompanyId)+"/analytics/sales";
 try{
  var headers={Authorization:"Bearer "+accessToken};
  var results=await Promise.all([
   authFetch(base+"/summary",{headers:headers}),
   authFetch(base+"/daily?days=30",{headers:headers}),
   authFetch(base+"/products?limit=8",{headers:headers}),
   authFetch(base+"/categories?limit=8",{headers:headers})
  ]);
  var payloads=await Promise.all(results.map(function(r){return r.json();}));
  if(!currentDashboard(host,company,requestView,"ventas"))return;
  for(var i=0;i<results.length;i++)if(!results[i].ok)throw new Error(detailText(payloads[i])||"No se pudo consultar la información comercial.");
  host.textContent="";
  var summary=payloads[0];
  if(summary.status!=="ready"){
   var pending=document.createElement("p");pending.className="sales-pending";
   pending.textContent=summary.message||"La información comercial está pendiente de carga y validación.";
   host.appendChild(pending);setDashboardState("Ventas pendientes de datos");return;
  }
  var sales=summary.sales||{};
  var meta=document.createElement("p");meta.className="sales-data-meta";
  meta.textContent="Periodo fuente: "+(summary.period_start||"—")+" a "+(summary.period_end||"—")+
   " · Último mes completo: "+(summary.latest_complete_month||"No disponible");
  host.appendChild(meta);
  var kpis=document.createElement("div");kpis.className="sales-kpis";
  [["Ingresos registrados",salesMoney(sales.revenue_accounts)],["Cuentas",salesNumber(sales.accounts)],
   ["Piezas",salesNumber(sales.pieces)],["Días con actividad",salesNumber(sales.days_with_activity)]].forEach(function(item){
    var card=document.createElement("article");card.className="sales-kpi";
    var label=document.createElement("span");label.textContent=item[0];
    var value=document.createElement("strong");value.textContent=item[1];
    card.appendChild(label);card.appendChild(value);kpis.appendChild(card);
   });
  host.appendChild(kpis);
  var stateReady=detail.querySelector(".dash-detail-head .dash-state");if(stateReady)stateReady.textContent="Datos conectados · lote validado";
  var connectionState=$("dashConnectionState");if(connectionState)connectionState.textContent="Datos conectados · validados";
  var note=document.createElement("p");note.className="sales-quality-note";
  note.textContent=summary.quality_note||"Los ingresos no equivalen a utilidad.";
  host.appendChild(note);
  var dailyTitle=document.createElement("h5");dailyTitle.textContent="Actividad diaria · últimos 30 días";host.appendChild(dailyTitle);
  var daily=payloads[1].items||[];
  host.appendChild(salesBars("Gráfica · ingresos diarios (últimos 14 días)",daily.slice(-14),function(x){return x.fecha;},function(x){return x.ingreso_cuentas;}));
  if(!daily.length){var noDaily=document.createElement("p");noDaily.textContent="Sin registros diarios en el periodo.";host.appendChild(noDaily);}
  else{
   var table=document.createElement("div");table.className="sales-data-table";
   daily.slice(-14).reverse().forEach(function(item){
    var line=document.createElement("div");line.className="sales-data-row";
    var day=document.createElement("span");day.textContent=item.fecha;
    var accounts=document.createElement("span");accounts.textContent=salesNumber(item.cuentas)+" cuentas";
    var amount=document.createElement("strong");amount.textContent=salesMoney(item.ingreso_cuentas);
    line.appendChild(day);line.appendChild(accounts);line.appendChild(amount);table.appendChild(line);
   });host.appendChild(table);
  }
  [["Productos principales · "+(payloads[2].period||""),payloads[2].items||[],function(x){return x.producto;},function(x){return salesMoney(x.ingreso_pagado);} ],
   ["Categorías principales · "+(payloads[3].period||""),payloads[3].items||[],function(x){return x.categoria;},function(x){return salesMoney(x.ingreso_pagado);} ]].forEach(function(section){
    var title=document.createElement("h5");title.textContent=section[0];host.appendChild(title);
    if(!section[1].length){var empty=document.createElement("p");empty.textContent="Sin datos validados para mostrar.";host.appendChild(empty);return;}
    var ranked=section[1].slice(0,8);
    host.appendChild(salesBars(section[0],ranked,section[2],function(x){return x.ingreso_pagado;}));
   });
 }catch(error){
  if(!currentDashboard(host,company,requestView,"ventas"))return;
  host.textContent="";
  var message=document.createElement("p");message.className="sales-pending";
  message.textContent=error.message||"No fue posible cargar las ventas.";
  host.appendChild(message);
  var failedState=detail.querySelector(".dash-detail-head .dash-state");if(failedState)failedState.textContent="Error al conectar ventas";
  var failedConnection=$("dashConnectionState");if(failedConnection)failedConnection.textContent="Error de conexión de ventas";
 }
}

function renderDashboardWorkspace(){
 var host=$("dashboardModules"),tabs=$("dashCategories");if(!host||!tabs)return;
 resetDashboardContent();
 host.textContent="";tabs.textContent="";
 var selected=dashboardCatalog.find(function(item){return item.id===selectedDashboard})||dashboardCatalog[0];
 var groups=[];
 dashboardCatalog.forEach(function(module){if(groups.indexOf(module.group)<0)groups.push(module.group)});
 groups.forEach(function(groupName){
  var tab=document.createElement("button");tab.type="button";tab.className="dash-category";
  tab.setAttribute("role","tab");tab.setAttribute("aria-selected",groupName===selected.group?"true":"false");
  tab.textContent=groupName;tab.addEventListener("click",function(){
   var first=dashboardCatalog.find(function(item){return item.group===groupName});
   if(first){selectedDashboard=first.id;renderDashboardWorkspace();}
  });tabs.appendChild(tab);
 });
 dashboardCatalog.filter(function(module){return module.group===selected.group}).forEach(function(module){
  var button=document.createElement("button");button.type="button";button.className="dash-module";
  button.setAttribute("aria-pressed",module.id===selectedDashboard?"true":"false");
  var code=document.createElement("span");code.className="dash-module-code";code.textContent=module.code;
  var name=document.createElement("strong");name.textContent=module.name;
  var status=document.createElement("small");status.className="dash-module-status";status.textContent=module.id==="ventas"||module.id==="calidad"?"Consulta autorizada · según fuente":"Pendiente de conexión";
  button.appendChild(code);button.appendChild(name);button.appendChild(status);
  button.addEventListener("click",function(){selectedDashboard=module.id;renderDashboardWorkspace();if(window.IETrack)window.IETrack("module_open");});
  host.appendChild(button);
 });
 $("dashboardDetailTitle").textContent=selected.code+" · "+selected.name;
 $("dashboardDetailText").textContent=selected.description;
 var connected=selectedDashboard==="ventas"||selectedDashboard==="calidad";
 var workspace=$("dashboardWorkspace");
 if(workspace)workspace.classList.toggle("dashboard-connected-module",connected);
 if(selectedDashboard==="ventas")loadSalesDashboard();
 else if(selectedDashboard==="calidad")loadQualityDashboard();
}

$("glassColor").addEventListener("input",function(){var c=$("glassColor").value.toUpperCase();$("glassColorValue").textContent=c;$("clientPortal").style.setProperty("--glass-accent",c);});
$("brandLogo").addEventListener("change",function(){
 var file=this.files&&this.files[0];if(!file)return;
 if(file.size>600*1024){$("brandingStatus").textContent="El archivo supera 600 KB. Reduce su tamaño e inténtalo de nuevo.";this.value="";return;}
 var reader=new FileReader();reader.onload=function(){var img=$("brandLogoPreview");img.src=reader.result;img.hidden=false;$("brandLogoEmpty").hidden=true;};reader.readAsDataURL(file);
});
$("removeBrandLogo").addEventListener("click",function(){
 $("brandLogo").value="";$("brandLogoPreview").removeAttribute("src");$("brandLogoPreview").hidden=true;$("brandLogoEmpty").hidden=false;
});
$("brandingForm").addEventListener("submit",async function(e){
 e.preventDefault();if(!selectedCompanyId)return;
 var logo=$("brandLogoPreview").hidden?null:$("brandLogoPreview").src;
 $("brandingStatus").textContent="Guardando identidad visual…";
 try{
  var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/branding",{
   method:"PUT",headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({logo_data_url:logo,glass_color:$("glassColor").value})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"No se pudo guardar la personalización.");
  applyBranding(payload);$("brandLogo").value="";
  $("brandingStatus").textContent="Identidad visual guardada para esta empresa.";
 }catch(error){$("brandingStatus").textContent=error.message||"No se pudo guardar la personalización.";}
});

var resetToken=new URLSearchParams(window.location.search).get("reset_token");
function loginMode(mode){
 $("loginPreview").hidden=mode!=="login";
 $("forgotPasswordForm").hidden=mode!=="forgot";
 $("resetPasswordForm").hidden=mode!=="reset";
 $("loginTitle").textContent=mode==="login"?"Acceso a tu empresa":mode==="forgot"?"Recuperar contraseña":"Crear contraseña nueva";
}
$("showForgotPassword").addEventListener("click",function(){ $("forgotEmail").value=$("loginUser").value.includes("@")?$("loginUser").value:"";loginMode("forgot");});
$("backToLogin").addEventListener("click",function(){loginMode("login");});
$("forgotPasswordForm").addEventListener("submit",async function(e){
 e.preventDefault();$("forgotStatus").textContent="Solicitando enlace…";
 try{
  var response=await request(API_BASE+"/api/v1/auth/forgot-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:$("forgotEmail").value.trim()})});
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"No se pudo solicitar la recuperación.");
  $("forgotStatus").textContent=payload.message||"Si el correo está registrado, recibirás instrucciones.";
 }catch(error){$("forgotStatus").textContent=error.message||"No se pudo solicitar la recuperación.";}
});
$("resetPasswordForm").addEventListener("submit",async function(e){
 e.preventDefault();var a=$("resetNewPassword").value,b=$("resetConfirmPassword").value;
 if(a.length<12){$("resetStatus").textContent="Usa al menos 12 caracteres.";return;}
 if(a!==b){$("resetStatus").textContent="Las contraseñas no coinciden.";return;}
 $("resetStatus").textContent="Actualizando contraseña…";
 try{
  var response=await request(API_BASE+"/api/v1/auth/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:resetToken,new_password:a})});
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"El enlace no es válido o ya venció.");
  $("resetStatus").textContent="Contraseña actualizada. Ya puedes iniciar sesión.";
  resetToken=null;$("resetPasswordForm").reset();
  setTimeout(function(){loginMode("login");},1800);
 }catch(error){$("resetStatus").textContent=error.message||"No se pudo cambiar la contraseña.";}
});
/* El token no se queda en la barra de direcciones ni en el historial. */
if(resetToken){history.replaceState(null,"",window.location.pathname);showLogin();loginMode("reset");$("resetNewPassword").focus();}

function portalStatus(message,isError){$("portalStatus").textContent=message||"";$("portalStatus").className=isError?"portal-error":"portal-muted"}
function showClientPortal(){
 $("clientPortal").hidden=false;
 document.querySelector("main").hidden=true;
 layer.classList.remove("open");layer.setAttribute("aria-hidden","true");document.body.style.overflow="";
 $("loginPassword").value="";$("loginStatus").textContent="";
 window.scrollTo(0,0);
}
async function loadAnalyticsSummary(){
 var kpis=$("analyticsKpis"),pages=$("analyticsPages"),events=$("analyticsEvents");
 if(!kpis||!accessToken)return;
 kpis.textContent="Consultando actividad…";
 try{
  var response=await authFetch(API_BASE+"/api/v1/analytics/summary?days=30",{headers:{Authorization:"Bearer "+accessToken}});
  var data=await response.json().catch(function(){return {};});
  if(!response.ok)throw new Error(detailText(data)||"No se pudo consultar la analítica.");
  kpis.textContent="";
  [["Sesiones únicas",data.unique_sessions],["Vistas de página",data.page_views],["Eventos registrados",data.events_total]].forEach(function(item){
   var card=document.createElement("div");card.className="analytics-kpi";
   var label=document.createElement("span");label.textContent=item[0];
   var value=document.createElement("strong");value.textContent=String(item[1]||0);
   card.appendChild(label);card.appendChild(value);kpis.appendChild(card);
  });
  pages.textContent="";
  (data.top_pages||[]).forEach(function(item){var li=document.createElement("li");li.textContent=item.path+" · "+item.views;pages.appendChild(li);});
  if(!pages.children.length){var empty=document.createElement("li");empty.textContent="Sin visitas consentidas todavía.";pages.appendChild(empty);}
  events.textContent="";
  (data.events||[]).forEach(function(item){var li=document.createElement("li");li.textContent=item.name.replace(/_/g," ")+" · "+item.count;events.appendChild(li);});
  if(!events.children.length){var emptyEvent=document.createElement("li");emptyEvent.textContent="Sin eventos todavía.";events.appendChild(emptyEvent);}
  $("analyticsPrivacyNote").textContent=data.privacy_note||"Datos agregados de navegación.";
 }catch(error){kpis.textContent=error.message||"No se pudo cargar la analítica.";}
}
function renderPlatformCompanies(){
 var host=$("platformCompanyChoices");host.textContent="";
 platformCompanies.forEach(function(company){
  var button=document.createElement("button");
  button.type="button";button.className="company-choice";
  button.textContent=company.name+" · "+(company.is_active?"Activa":"Inactiva")+" · "+company.member_count+" usuario(s) · SQL: "+(company.data_source_status||"sin configurar");
  button.disabled=!company.is_active;
  button.addEventListener("click",function(){openPlatformCompany(company)});
  host.appendChild(button);
 });
 $("platformDirectory").hidden=false;
 $("companyPicker").hidden=true;
 $("companyHome").hidden=true;
 $("portalHeading").textContent="Administración de IE";
 portalStatus(platformCompanies.length+" empresa(s) registradas en el sistema.");
 loadAnalyticsSummary();
}
async function openPlatformCompany(company){
 var reason="Mantenimiento administrativo de plataforma";
 clearCompany();
 portalStatus("Abriendo espacio de empresa con permisos globales…");
 try{
  var response=await authFetch(API_BASE+"/api/v1/platform/companies/"+encodeURIComponent(company.id)+"/access",{
   method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({reason:reason.trim()})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"No fue posible registrar el acceso.");
  selectedCompanyId=payload.id;
  $("brandingForm").hidden=false;$("brandingPermissionNotice").hidden=true;
  $("libraryUploadPanel").hidden=false;
  await loadBranding(selectedCompanyId);
  $("platformDirectory").hidden=true;$("companyHome").hidden=false;
  $("portalHeading").textContent="Contexto de empresa";
  $("companyName").textContent=payload.name;
  $("companyRole").textContent="Administrador de plataforma · acceso auditado";
  $("portalMessage").textContent="Acceso administrativo registrado. Esta vista permite inspeccionar la estructura del portal; los indicadores solo estarán disponibles mediante autorización de datos específica.";
  $("changeCompany").hidden=false;
  selectedDashboard="ventas";renderDashboardWorkspace();
  portalStatus("");
 }catch(error){portalStatus(error.message||"Error al abrir la empresa.",true)}
}
function renderCompanyChoices(){
 var host=$("companyChoices");host.textContent="";
 authorizedCompanies.forEach(function(company){
  var button=document.createElement("button");
  button.type="button";button.className="company-choice";
  button.textContent=company.name+" · "+roleName(company.role);
  button.addEventListener("click",function(){openCompany(company.id)});
  host.appendChild(button);
 });
 $("companyPicker").hidden=false;$("companyHome").hidden=true;$("platformDirectory").hidden=true;
 $("portalHeading").textContent="Tus empresas";
}
async function openCompany(companyId){
 clearCompany();
 portalStatus("Verificando permisos de acceso…");
 try{
  var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(companyId),{
   headers:{Authorization:"Bearer "+accessToken}
  });
  if(!response.ok){if(response.status===404)throw new Error("No tienes acceso a esa empresa.");throw new Error("No se pudo verificar la empresa (HTTP "+response.status+").")}
  var company=await response.json();
  selectedCompanyId=company.id;
  var canBrand=["owner","admin"].includes(company.role);$("brandingForm").hidden=!canBrand;$("brandingPermissionNotice").hidden=canBrand;
  $("libraryUploadPanel").hidden=!canBrand;
  await loadBranding(selectedCompanyId);
  $("companyPicker").hidden=true;$("companyHome").hidden=false;
  $("portalHeading").textContent="Panel de empresa";
  $("companyName").textContent=company.name;
  $("companyRole").textContent="Perfil autorizado: "+roleName(company.role);
  $("portalMessage").textContent="Acceso verificado. Selecciona un módulo para revisar su estado de conexión y validación.";
  $("changeCompany").hidden=authorizedCompanies.length<2;
  selectedDashboard="ventas";renderDashboardWorkspace();
  portalStatus("");
 }catch(error){portalStatus(error.message||"Error al consultar la empresa.",true)}
}

function formatFileSize(bytes){
 if(bytes<1024)return bytes+" B";
 if(bytes<1024*1024)return (bytes/1024).toFixed(1)+" KB";
 return (bytes/1024/1024).toFixed(1)+" MB";
}
function renderLibraryDocuments(){
 var host=$("libraryDocuments");host.textContent="";
 var filter=$("libraryFilter").value;
 var docs=libraryDocuments.filter(function(doc){return !filter||doc.category===filter;});
 $("libraryCount").textContent=docs.length+" documento(s)";
 if(!docs.length){
  var empty=document.createElement("div");empty.className="library-empty";
  empty.innerHTML="<strong>Tu biblioteca está lista</strong><span>Aquí aparecerán tus reportes semanales, análisis y entregables cuando se carguen.</span>";
  host.appendChild(empty);return;
 }
 docs.forEach(function(doc){
  var card=document.createElement("article");card.className="library-document";
  var icon=document.createElement("span");icon.className="library-file-icon";icon.textContent=doc.content_type==="application/pdf"?"PDF":"DOC";
  var info=document.createElement("div");info.className="library-document-info";
  var title=document.createElement("strong");title.textContent=doc.title;
  var meta=document.createElement("p");meta.textContent=(doc.period_label?doc.period_label+" · ":"")+"Versión "+doc.version+" · "+formatFileSize(doc.size_bytes)+" · "+new Date(doc.created_at).toLocaleDateString("es-MX");
  var sub=document.createElement("small");sub.textContent=doc.original_filename+" · "+doc.uploaded_by_name;
  info.appendChild(title);info.appendChild(meta);info.appendChild(sub);
  var actions=document.createElement("div");actions.className="library-document-actions";
  var historyButton=document.createElement("button");historyButton.type="button";historyButton.className="btn alt";historyButton.textContent="Historial";
  historyButton.addEventListener("click",async function(){
   var historyBox=card.nextElementSibling;
   if(historyBox&&historyBox.classList.contains("library-history")){historyBox.remove();return;}
   historyButton.disabled=true;
   try{
    var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents/"+encodeURIComponent(doc.id)+"/history",{headers:{Authorization:"Bearer "+accessToken}});
    var payload=await response.json().catch(function(){return {};});
    if(!response.ok)throw new Error(detailText(payload)||"No se pudo consultar el historial.");
    var box=document.createElement("div");box.className="library-history";
    (payload.versions||[]).forEach(function(version){
     var line=document.createElement("p");line.textContent="Versión "+version.version+" · "+new Date(version.created_at).toLocaleString("es-MX")+" · "+version.original_filename;box.appendChild(line);
    });
    card.insertAdjacentElement("afterend",box);
   }catch(error){$("libraryUploadStatus").textContent=error.message||"No se pudo consultar el historial.";}
   finally{historyButton.disabled=false;}
  });
  actions.appendChild(historyButton);
  if(!$("libraryUploadPanel").hidden){
   var activityButton=document.createElement("button");activityButton.type="button";activityButton.className="btn alt";activityButton.textContent="Actividad";
   activityButton.addEventListener("click",async function(){
    var activityBox=card.nextElementSibling;
    if(activityBox&&activityBox.classList.contains("library-history")){activityBox.remove();return;}
    activityButton.disabled=true;
    try{
     var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents/"+encodeURIComponent(doc.id)+"/activity",{headers:{Authorization:"Bearer "+accessToken}});
     var payload=await response.json().catch(function(){return {};});
     if(!response.ok)throw new Error(detailText(payload)||"No se pudo consultar la actividad.");
     var box=document.createElement("div");box.className="library-history";
     (payload.events||[]).forEach(function(event){
      var line=document.createElement("p");line.textContent=(event.action==="upload"?"Cargó":"Descargó")+" · "+event.user+" · "+new Date(event.created_at).toLocaleString("es-MX");box.appendChild(line);
     });
     if(!box.childNodes.length){var none=document.createElement("p");none.textContent="Sin actividad registrada.";box.appendChild(none);}
     card.insertAdjacentElement("afterend",box);
    }catch(error){$("libraryUploadStatus").textContent=error.message||"No se pudo consultar la actividad.";}
    finally{activityButton.disabled=false;}
   });
   actions.appendChild(activityButton);
   var versionButton=document.createElement("button");versionButton.type="button";versionButton.className="btn alt";versionButton.textContent="Nueva versión";
   versionButton.addEventListener("click",function(){
    $("librarySeriesId").value=doc.series_id;$("libraryTitleInput").value=doc.title;
    $("libraryCategoryInput").value=doc.category;$("libraryPeriodInput").value=doc.period_label||"";
    $("libraryFileInput").focus();$("libraryUploadStatus").textContent="Selecciona el archivo actualizado para crear la siguiente versión.";
    $("libraryUploadForm").scrollIntoView({behavior:"smooth",block:"center"});
   });
   actions.appendChild(versionButton);
  }
  var download=document.createElement("button");download.type="button";download.className="btn alt";download.textContent="Descargar";
  download.addEventListener("click",async function(){
   download.disabled=true;download.textContent="Preparando…";
   try{
    var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents/"+encodeURIComponent(doc.id)+"/download",{headers:{Authorization:"Bearer "+accessToken}});
    var payload=await response.json().catch(function(){return {};});
    if(!response.ok)throw new Error(detailText(payload)||"No se pudo preparar la descarga.");
    if(!/^https:\/\//i.test(payload.download_url||""))throw new Error("El servidor envió una liga de descarga no válida.");
    var link=document.createElement("a");link.href=payload.download_url;link.target="_blank";link.rel="noopener";link.download=payload.filename;document.body.appendChild(link);link.click();link.remove();
   }catch(error){$("libraryUploadStatus").textContent=error.message||"Error al descargar.";}
   finally{download.disabled=false;download.textContent="Descargar";}
  });
  actions.appendChild(download);card.appendChild(icon);card.appendChild(info);card.appendChild(actions);host.appendChild(card);
 });
}
async function loadLibrary(){
 if(!selectedCompanyId)return;
 $("libraryCount").textContent="Consultando biblioteca…";
 try{
  var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents",{headers:{Authorization:"Bearer "+accessToken}});
  var payload=await response.json().catch(function(){return {};});
  if(!response.ok)throw new Error(detailText(payload)||"No se pudo consultar la biblioteca.");
  libraryDocuments=payload.documents||[];renderLibraryDocuments();
 }catch(error){$("libraryDocuments").textContent=error.message||"No se pudo cargar la biblioteca.";$("libraryCount").textContent="Sin conexión";}
}
$("openLibrary").addEventListener("click",function(){
 $("dashboardWorkspace").hidden=true;$("libraryWorkspace").hidden=false;$("libraryUploadStatus").textContent="";loadLibrary();
});
$("backToDashboard").addEventListener("click",function(){
 $("libraryWorkspace").hidden=true;$("dashboardWorkspace").hidden=false;
});
$("libraryFilter").addEventListener("change",renderLibraryDocuments);
$("libraryUploadForm").addEventListener("submit",async function(e){
 e.preventDefault();
 var file=$("libraryFileInput").files&&$("libraryFileInput").files[0];
 if(!file){$("libraryUploadStatus").textContent="Selecciona un archivo.";return;}
 var form=new FormData();
 form.append("file",file);form.append("title",$("libraryTitleInput").value.trim());
 form.append("category",$("libraryCategoryInput").value);
 form.append("period_label",$("libraryPeriodInput").value.trim());
 if($("librarySeriesId").value)form.append("series_id",$("librarySeriesId").value);
 $("libraryUploadStatus").textContent="Guardando documento de forma privada…";
 try{
  var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents",{
   method:"POST",headers:{Authorization:"Bearer "+accessToken},body:form
  });
  var payload=await response.json().catch(function(){return {};});
  if(!response.ok)throw new Error(detailText(payload)||"No se pudo guardar el documento.");
  $("libraryUploadForm").reset();$("librarySeriesId").value="";$("libraryUploadStatus").textContent="Documento guardado en la biblioteca.";
  await loadLibrary();
 }catch(error){$("libraryUploadStatus").textContent=error.message||"No se pudo guardar el documento.";}
});
$("changeCompany").addEventListener("click",function(){
 clearCompany();
 if(isPlatformAdmin){renderPlatformCompanies()}else{renderCompanyChoices()}
});
$("openSettings").addEventListener("click",function(){$("companyHome").hidden=true;$("settingsCard").hidden=false;$("passwordStatus").textContent="";$("brandingStatus").textContent="";$("brandLogo").value="";$("brandingForm").reset();loadBranding(selectedCompanyId);});
$("closeSettings").addEventListener("click",function(){$("settingsCard").hidden=true;$("companyHome").hidden=false;$("changePasswordForm").reset();$("passwordStatus").textContent="";});
$("changePasswordForm").addEventListener("submit",async function(e){
 e.preventDefault();
 var currentPassword=$("currentPassword").value;
 var newPassword=$("newPassword").value;
 var confirmPassword=$("confirmPassword").value;
 var status=$("passwordStatus");
 if(newPassword.length<12){status.textContent="La nueva contraseña debe tener al menos 12 caracteres.";return;}
 if(newPassword!==confirmPassword){status.textContent="La confirmación no coincide.";return;}
 status.textContent="Actualizando contraseña…";
 try{
  var response=await request(API_BASE+"/api/v1/auth/change-password",{
   method:"POST",
   headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({current_password:currentPassword,new_password:newPassword})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"No fue posible cambiar la contraseña.");
  $("changePasswordForm").reset();
  status.textContent="Contraseña actualizada correctamente.";
 }catch(error){status.textContent=error.message||"No fue posible cambiar la contraseña.";}
});
$("refreshAnalytics").addEventListener("click",loadAnalyticsSummary);
$("portalLogout").addEventListener("click",function(){endSession("");});
$("loginPreview").addEventListener("submit",async function(e){
 e.preventDefault();
 var enviar=this.querySelector("[type=submit]");if(enviar.disabled)return;enviar.disabled=true;
 var email=$("loginUser").value.trim();
 var password=$("loginPassword").value;
 $("loginStatus").textContent="Conectando con IE…";
 try{
  if(!API_BASE){throw new Error("El portal todavía está esperando la conexión segura con el servidor. Inténtalo más tarde.");}
  var response=await request(API_BASE+"/api/v1/auth/login",{
   method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({email:email,password:password})
  });
  var payload=await response.json().catch(function(){return {}});
  enviar.disabled=false;
  if(!response.ok)throw new Error(detailText(payload)||"No fue posible iniciar sesión (HTTP "+response.status+").");
  if(!payload.access_token)throw new Error("El servidor no entregó una sesión válida.");
  vista++;
  accessToken=payload.access_token;
  if(window.IETrack)window.IETrack("portal_login");
  var platformResponse=await authFetch(API_BASE+"/api/v1/platform/me",{
   headers:{Authorization:"Bearer "+accessToken}
  });
  if(!platformResponse.ok)throw new Error("La sesión inició, pero no fue posible verificar los permisos.");
  var platformPayload=await platformResponse.json();
  isPlatformAdmin=!!platformPayload.is_platform_admin;
  showClientPortal();
  if(isPlatformAdmin){
   var directoryResponse=await authFetch(API_BASE+"/api/v1/platform/companies",{headers:{Authorization:"Bearer "+accessToken}});
   var directoryPayload=await directoryResponse.json().catch(function(){return []});
   if(!directoryResponse.ok)throw new Error("No fue posible cargar el directorio global.");
   platformCompanies=directoryPayload;
   renderPlatformCompanies();
  }else{
   var companiesResponse=await authFetch(API_BASE+"/api/v1/companies",{headers:{Authorization:"Bearer "+accessToken}});
   var companiesPayload=await companiesResponse.json().catch(function(){return []});
   if(!companiesResponse.ok)throw new Error("La sesión inició, pero no fue posible consultar tus empresas.");
   authorizedCompanies=companiesPayload;
   if(!authorizedCompanies.length)throw new Error("Tu usuario no tiene empresas activas asignadas.");
   if(authorizedCompanies.length===1){await openCompany(authorizedCompanies[0].id)}
   else{renderCompanyChoices();portalStatus("Selecciona la empresa en la que deseas trabajar.")}
  }
 }catch(error){
  var aviso=error.message||"No fue posible conectar con el servidor.";
  /* Si el portal ya se había abierto, se cierra para que el aviso se vea. */
  if(!$("clientPortal").hidden)endSession(aviso);
  else{accessToken=null;$("loginStatus").textContent=aviso;}
 }finally{enviar.disabled=false;$("loginPassword").value=""}
});

})();

