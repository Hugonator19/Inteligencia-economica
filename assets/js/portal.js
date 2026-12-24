/* Acceso y portal de clientes. Código movido sin cambios desde index.html (rama portal-integration-v1).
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
 {id:"tomografia",code:"00",group:"Visión general",name:"Tomografía · Diagnóstico 360°",status:"En desarrollo",description:"Vista integral de la empresa: actividad comercial, operación, finanzas, recursos, desempeño y riesgos. Reúne las lecturas de los demás módulos en una radiografía ejecutiva.",items:["Resumen ejecutivo de la empresa","Indicadores clave y evolución histórica","Relación entre áreas y detección de señales","Estado de calidad y cobertura de los datos"]},
 {id:"radiografias",code:"00A",group:"Visión general",name:"Radiografías · Indicadores individuales",status:"En desarrollo",description:"Catálogo de indicadores individuales. Cada radiografía deberá explicar qué mide, fórmula, unidad, periodo, fuente, comportamiento e interpretación, además de sus límites.",items:["Ficha técnica y fórmula de cada indicador","Evolución, comparativos y segmentaciones","Definición de variables y fuentes","Interpretación y advertencias de uso"]},
 {id:"ventas",code:"01",group:"Actividad comercial",name:"Ventas",status:"Base analítica existente · conexión pendiente",description:"Ventas, comportamiento comercial y evolución de ingresos. La definición analítica del piloto existe; falta conectar al portal la fuente autorizada y validar su publicación.",items:["Ventas por día, semana y mes","Operaciones, cuentas y ticket promedio","Ventas por hora, día de semana y temporada","Productos, categorías y concentración","Comparativos entre periodos"]},
 {id:"clientes",code:"02",group:"Actividad comercial",name:"Clientes y demanda",status:"En desarrollo",description:"Lectura de la demanda y del comportamiento comercial a partir de los registros disponibles. No se inferirán identidades ni hábitos que los datos no permitan observar.",items:["Frecuencia y recurrencia cuando exista identificación válida","Mezcla de productos y patrones de compra","Concentración de demanda por horario y temporada","Cambios en la composición de ventas"]},
 {id:"caja",code:"03",group:"Finanzas",name:"Flujo de caja",status:"Base analítica existente · conexión pendiente",description:"Entradas y salidas financieras disponibles, con separación entre movimientos observados y conceptos pendientes de clasificación. No se presentará utilidad ni margen sin información comparable y validada.",items:["Entradas y salidas por periodo","Flujo neto observado","Composición y concentración de egresos","Compromisos y movimientos clasificados","Conciliaciones y conceptos pendientes"]},
 {id:"rentabilidad",code:"04",group:"Finanzas",name:"Costos y rentabilidad",status:"Pendiente de información comparable",description:"Análisis de costos, márgenes y rentabilidad cuando ventas, compras, inventario, gastos y nómina estén integrados con criterios comparables. No se estimará utilidad con datos incompletos.",items:["Costos fijos y variables, cuando puedan separarse","Costo por producto, servicio o unidad","Margen de contribución y rentabilidad","Punto de equilibrio","Puentes entre ventas, costos y gastos"]},
 {id:"inventario",code:"05",group:"Operación",name:"Inventario y abastecimiento",status:"Validación pendiente",description:"Existencias, variaciones, movimientos y abastecimiento. El módulo permanece pendiente de cerrar las validaciones de inventario antes de publicar indicadores.",items:["Existencias y movimientos","Variaciones y diferencias por periodo","Rotación y cobertura, si los datos lo permiten","Mermas y ajustes sujetos a validación","Necesidades de reposición"]},
 {id:"compras",code:"06",group:"Operación",name:"Compras y proveedores",status:"En desarrollo",description:"Seguimiento de compras, solicitudes y proveedores para entender abastecimiento, precios, frecuencia y cumplimiento, según la disponibilidad y calidad de las fuentes.",items:["Solicitudes y órdenes de compra","Precios y cambios de costo","Frecuencia y concentración por proveedor","Tiempos y cumplimiento de suministro","Referencias y productos por proveedor"]},
 {id:"solicitudes",code:"07",group:"Operación",name:"Solicitudes",status:"Base analítica existente · conexión pendiente",description:"Solicitudes, productos y abastecimiento. La vista analítica del piloto existe; falta conectar y validar los datos de cada empresa en el portal.",items:["Volumen y evolución de solicitudes","Productos solicitados","Solicitudes atendidas y pendientes, si existe estado","Comportamiento por periodo y proveedor"]},
 {id:"produccion",code:"08",group:"Producción y capacidad",name:"Producción y productividad",status:"En desarrollo",description:"Análisis de producción y uso de recursos para negocios que transforman insumos o prestan servicios. Se adapta al giro y a los registros disponibles.",items:["Volumen producido o servicios realizados","Consumo de insumos y recursos","Productividad por factor y periodo","Capacidad instalada y utilización","Costos y rendimiento por proceso"]},
 {id:"isocuantas",code:"09",group:"Producción y capacidad",name:"Tycoon · Isocuantas y combinación de factores",status:"En diseño",description:"Herramientas de economía de la producción para estudiar combinaciones de factores que permiten alcanzar un mismo nivel de producción. Las isocuantas se calcularán solo cuando existan datos suficientes sobre producción e insumos.",items:["Mapas de isocuantas por nivel de producción","Combinaciones de trabajo, capital e insumos","Tasa marginal de sustitución técnica, cuando aplique","Isocostos y elección de combinación eficiente","Escenarios de sustitución y restricciones"]},
 {id:"expansion",code:"10",group:"Producción y capacidad",name:"Tycoon · Expansión y segunda sucursal",status:"En diseño",description:"Simulador de escenarios para evaluar la apertura de otra sucursal, ampliación de capacidad o cambios de escala. No sustituye un estudio de inversión ni garantiza resultados.",items:["Escenarios de una segunda sucursal","Capacidad y demanda necesarias","Inversión inicial y costos recurrentes","Escenarios de producción y punto de equilibrio","Comparación de escenarios y supuestos"]},
 {id:"empleados",code:"11",group:"Personas y organización",name:"Empleados y desempeño",status:"En desarrollo",description:"Indicadores de personal y organización cuando existan datos autorizados, pertinentes y legalmente utilizables. La moral y el clima laboral requieren instrumentos específicos; no se inferirán de nómina.",items:["Plantilla y estructura de personal","Nómina y costo laboral","Productividad y desempeño con métricas definidas","Asistencia y rotación, si existen registros válidos","Clima y moral mediante mediciones apropiadas"]},
 {id:"inteligencia",code:"12",group:"Inteligencia económica",name:"Hallazgos, anomalías y oportunidades",status:"Motor en construcción",description:"Convierte cambios, desviaciones y patrones en hallazgos trazables. Cada resultado separa evidencia, interpretación, relevancia económica y acción por evaluar.",items:["Detección de anomalías y cambios atípicos","Concentraciones y tendencias relevantes","Oportunidades de mejora o crecimiento","Evidencia, origen y nivel de confianza","Recomendación de investigación o acción"]},
 {id:"escenarios",code:"13",group:"Inteligencia económica",name:"Pronósticos y simulador de escenarios",status:"Planeado",description:"Exploración de escenarios futuros con supuestos explícitos. Los resultados se presentarán como escenarios, no como certezas ni predicciones garantizadas.",items:["Proyección de ventas y demanda","Escenarios conservador, base y expansivo","Sensibilidad a precios, volumen y costos","Simulación de cambios operativos","Comparación entre resultado observado y escenario"]},
 {id:"comparativos",code:"14",group:"Inteligencia económica",name:"Comparativos y referencias",status:"Planeado",description:"Comparación de una empresa contra su propio historial, unidades o sucursales. Las referencias externas solo se mostrarán cuando exista una fuente legítima y comparable.",items:["Comparativos históricos","Comparativos entre sucursales autorizadas","Indicadores normalizados por unidad o escala","Referencias sectoriales con fuente y metodología"]},
 {id:"reportes",code:"15",group:"Entregables",name:"Reportes ejecutivos",status:"En desarrollo",description:"Reportes periódicos que sintetizan actividad, indicadores, calidad de datos y descubrimientos accionables, manteniendo evidencia y trazabilidad.",items:["Radiografía semanal del negocio","Reportes mensuales e históricos","De 1 a 3 descubrimientos con evidencia","Acciones sugeridas y seguimiento","Exportación y trazabilidad de versiones"]},
 {id:"calidad",code:"16",group:"Entregables",name:"Calidad y trazabilidad de datos",status:"Motor en construcción",description:"Controles para conocer qué tan confiable es cada fuente e indicador antes de utilizarlo en una decisión.",items:["Cobertura, duplicados y registros faltantes","Validaciones de consistencia y conciliación","Origen de cada dato e indicador","Historial de cambios y versiones","Indicadores bloqueados por falta de validación"]}
];
function applyBranding(branding){
 var root=$("clientPortal");
 var color=(branding&&branding.glass_color)||"#78B9D0";
 root.style.setProperty("--glass-accent",color);
 $("glassColor").value=color;
 $("glassColorValue").textContent=color.toUpperCase();
 var logo=(branding&&branding.logo_data_url)||"";
 var img=$("companyLogo"),preview=$("brandLogoPreview"),empty=$("brandLogoEmpty"),fallback=$("companyLogoFallback");
 if(logo){img.src=logo;img.hidden=false;preview.src=logo;preview.hidden=false;if(empty)empty.hidden=true;if(fallback)fallback.hidden=true;}
 else{img.removeAttribute("src");img.hidden=true;preview.removeAttribute("src");preview.hidden=true;if(empty)empty.hidden=false;if(fallback)fallback.hidden=false;}
}
async function loadBranding(tenantId){
 try{
  var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(tenantId)+"/branding",{headers:{Authorization:"Bearer "+accessToken}});
  if(!response.ok)throw new Error("No se pudo cargar la identidad visual.");
  var branding=await response.json();applyBranding(branding);
 }catch(error){applyBranding({glass_color:"#78B9D0",logo_data_url:null});}
}
function renderDashboardWorkspace(){
 var host=$("dashboardModules"),tabs=$("dashCategories");if(!host||!tabs)return;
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
  var status=document.createElement("small");status.className="dash-module-status";status.textContent="Base de datos: Cargando";
  button.appendChild(code);button.appendChild(name);button.appendChild(status);
  button.addEventListener("click",function(){selectedDashboard=module.id;renderDashboardWorkspace();if(window.IETrack)window.IETrack("module_open");});
  host.appendChild(button);
 });
 $("dashboardDetailTitle").textContent=selected.code+" · "+selected.name;
 $("dashboardDetailText").textContent=selected.description;
 var list=$("dashboardDetail").querySelector(".dash-detail-list");
 if(!list){list=document.createElement("ul");list.className="dash-detail-list";$("dashboardDetailText").insertAdjacentElement("afterend",list);}
 list.textContent="";
 selected.items.forEach(function(item){var li=document.createElement("li");li.textContent=item;list.appendChild(li);});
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
  var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/branding",{
   method:"PUT",headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({logo_data_url:logo,glass_color:$("glassColor").value})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(payload.detail||"No se pudo guardar la personalización.");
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
  var response=await fetch(API_BASE+"/api/v1/auth/forgot-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:$("forgotEmail").value.trim()})});
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(payload.detail||"No se pudo solicitar la recuperación.");
  $("forgotStatus").textContent=payload.message||"Si el correo está registrado, recibirás instrucciones.";
 }catch(error){$("forgotStatus").textContent=error.message||"No se pudo solicitar la recuperación.";}
});
$("resetPasswordForm").addEventListener("submit",async function(e){
 e.preventDefault();var a=$("resetNewPassword").value,b=$("resetConfirmPassword").value;
 if(a.length<12){$("resetStatus").textContent="Usa al menos 12 caracteres.";return;}
 if(a!==b){$("resetStatus").textContent="Las contraseñas no coinciden.";return;}
 $("resetStatus").textContent="Actualizando contraseña…";
 try{
  var response=await fetch(API_BASE+"/api/v1/auth/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:resetToken,new_password:a})});
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(payload.detail||"El enlace no es válido o ya venció.");
  $("resetStatus").textContent="Contraseña actualizada. Ya puedes iniciar sesión.";
  resetToken=null;history.replaceState(null,"",window.location.pathname);$("resetPasswordForm").reset();
  setTimeout(function(){loginMode("login");},1800);
 }catch(error){$("resetStatus").textContent=error.message||"No se pudo cambiar la contraseña.";}
});
if(resetToken){showLogin();loginMode("reset");}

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
  var response=await fetch(API_BASE+"/api/v1/analytics/summary?days=30",{headers:{Authorization:"Bearer "+accessToken}});
  var data=await response.json().catch(function(){return {};});
  if(!response.ok)throw new Error(data.detail||"No se pudo consultar la analítica.");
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
 portalStatus(platformCompanies.length+" empresa(s) registradas en el sistema.");\n loadAnalyticsSummary();
}
async function openPlatformCompany(company){
 var reason="Mantenimiento administrativo de plataforma";
 portalStatus("Abriendo espacio de empresa con permisos globales…");
 try{
  var response=await fetch(API_BASE+"/api/v1/platform/companies/"+encodeURIComponent(company.id)+"/access",{
   method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({reason:reason.trim()})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(payload.detail||"No fue posible registrar el acceso.");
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
  button.textContent=company.name+" · "+company.role;
  button.addEventListener("click",function(){openCompany(company.id)});
  host.appendChild(button);
 });
 $("companyPicker").hidden=false;$("companyHome").hidden=true;$("platformDirectory").hidden=true;
 $("portalHeading").textContent="Tus empresas";
}
async function openCompany(companyId){
 portalStatus("Verificando permisos de acceso…");
 try{
  var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(companyId),{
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
  $("companyRole").textContent="Perfil autorizado: "+company.role;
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
    var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents/"+encodeURIComponent(doc.id)+"/history",{headers:{Authorization:"Bearer "+accessToken}});
    var payload=await response.json().catch(function(){return {};});
    if(!response.ok)throw new Error(payload.detail||"No se pudo consultar el historial.");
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
     var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents/"+encodeURIComponent(doc.id)+"/activity",{headers:{Authorization:"Bearer "+accessToken}});
     var payload=await response.json().catch(function(){return {};});
     if(!response.ok)throw new Error(payload.detail||"No se pudo consultar la actividad.");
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
    var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents/"+encodeURIComponent(doc.id)+"/download",{headers:{Authorization:"Bearer "+accessToken}});
    var payload=await response.json().catch(function(){return {};});
    if(!response.ok)throw new Error(payload.detail||"No se pudo preparar la descarga.");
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
  var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents",{headers:{Authorization:"Bearer "+accessToken}});
  var payload=await response.json().catch(function(){return {};});
  if(!response.ok)throw new Error(payload.detail||"No se pudo consultar la biblioteca.");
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
  var response=await fetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents",{
   method:"POST",headers:{Authorization:"Bearer "+accessToken},body:form
  });
  var payload=await response.json().catch(function(){return {};});
  if(!response.ok)throw new Error(payload.detail||"No se pudo guardar el documento.");
  $("libraryUploadForm").reset();$("librarySeriesId").value="";$("libraryUploadStatus").textContent="Documento guardado en la biblioteca.";
  await loadLibrary();
 }catch(error){$("libraryUploadStatus").textContent=error.message||"No se pudo guardar el documento.";}
});
$("changeCompany").addEventListener("click",function(){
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
  var response=await fetch(API_BASE+"/api/v1/auth/change-password",{
   method:"POST",
   headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({current_password:currentPassword,new_password:newPassword})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(payload.detail||"No fue posible cambiar la contraseña.");
  $("changePasswordForm").reset();
  status.textContent="Contraseña actualizada correctamente.";
 }catch(error){status.textContent=error.message||"No fue posible cambiar la contraseña.";}
});
$("refreshAnalytics").addEventListener("click",loadAnalyticsSummary);\n$("portalLogout").addEventListener("click",function(){
 accessToken=null;authorizedCompanies=[];platformCompanies=[];isPlatformAdmin=false;selectedCompanyId=null;
 $("clientPortal").hidden=true;document.querySelector("main").hidden=false;
 $("companyPicker").hidden=true;$("platformDirectory").hidden=true;$("companyHome").hidden=true;$("settingsCard").hidden=true;
 $("changePasswordForm").reset();
 $("loginUser").value="";$("loginPassword").value="";
 window.scrollTo(0,0);
});
$("loginPreview").addEventListener("submit",async function(e){
 e.preventDefault();
 var email=$("loginUser").value.trim();
 var password=$("loginPassword").value;
 $("loginStatus").textContent="Conectando con IE…";
 try{
  if(!API_BASE){throw new Error("El portal todavía está esperando la conexión segura con el servidor. Inténtalo más tarde.");}
  var response=await fetch(API_BASE+"/api/v1/auth/login",{
   method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({email:email,password:password})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(payload.detail||"No fue posible iniciar sesión (HTTP "+response.status+").");
  accessToken=payload.access_token;\n  if(window.IETrack)window.IETrack("portal_login");
  var platformResponse=await fetch(API_BASE+"/api/v1/platform/me",{
   headers:{Authorization:"Bearer "+accessToken}
  });
  if(!platformResponse.ok)throw new Error("La sesión inició, pero no fue posible verificar los permisos.");
  var platformPayload=await platformResponse.json();
  isPlatformAdmin=!!platformPayload.is_platform_admin;
  showClientPortal();
  if(isPlatformAdmin){
   var directoryResponse=await fetch(API_BASE+"/api/v1/platform/companies",{headers:{Authorization:"Bearer "+accessToken}});
   var directoryPayload=await directoryResponse.json().catch(function(){return []});
   if(!directoryResponse.ok)throw new Error("No fue posible cargar el directorio global.");
   platformCompanies=directoryPayload;
   renderPlatformCompanies();
  }else{
   var companiesResponse=await fetch(API_BASE+"/api/v1/companies",{headers:{Authorization:"Bearer "+accessToken}});
   var companiesPayload=await companiesResponse.json().catch(function(){return []});
   if(!companiesResponse.ok)throw new Error("La sesión inició, pero no fue posible consultar tus empresas.");
   authorizedCompanies=companiesPayload;
   if(!authorizedCompanies.length)throw new Error("Tu usuario no tiene empresas activas asignadas.");
   if(authorizedCompanies.length===1){await openCompany(authorizedCompanies[0].id)}
   else{renderCompanyChoices();portalStatus("Selecciona la empresa en la que deseas trabajar.")}
  }
 }catch(error){
  accessToken=null;
  $("loginStatus").textContent=error.message||"No fue posible conectar con el servidor.";
 }finally{$("loginPassword").value=""}
});

})();
