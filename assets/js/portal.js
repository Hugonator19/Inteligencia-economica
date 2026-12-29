/* Acceso y portal de clientes.
   Usa window.IE_API_URL, que define config.js. */
(function(){
var $=function(i){return document.getElementById(i)};
/* ---- Acceso de clientes: API IE ---- */
var layer=$("loginLayer");
var loginReturnFocus=null;
function showLogin(){loginReturnFocus=document.activeElement;if(typeof loginMode==="function")loginMode("login");layer.classList.add("open");layer.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";$("loginUser").focus()}
function hideLogin(){layer.classList.remove("open");layer.setAttribute("aria-hidden","true");document.body.style.overflow="";$("loginStatus").textContent="";$("loginPassword").value="";if(loginReturnFocus&&typeof loginReturnFocus.focus==="function")loginReturnFocus.focus();loginReturnFocus=null}
$("openLogin").addEventListener("click",showLogin);
$("closeLogin").addEventListener("click",hideLogin);
layer.addEventListener("click",function(e){if(e.target===layer)hideLogin()});
document.addEventListener("keydown",function(e){
 if(!layer.classList.contains("open"))return;
 if(e.key==="Escape"){hideLogin();return;}
 if(e.key!=="Tab")return;
 var focusable=Array.prototype.slice.call(layer.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function(node){return node.getClientRects().length>0;});
 if(!focusable.length){e.preventDefault();return;}
 var first=focusable[0],last=focusable[focusable.length-1];
 if(e.shiftKey&&(document.activeElement===first||!layer.contains(document.activeElement))){e.preventDefault();last.focus();}
 else if(!e.shiftKey&&(document.activeElement===last||!layer.contains(document.activeElement))){e.preventDefault();first.focus();}
});
var API_BASE=(window.IE_API_URL||"").replace(/\/$/,"");
var accessToken=null;
var authorizedCompanies=[];
var platformCompanies=[];
var isPlatformAdmin=false;
var isPlatformContext=false;
var selectedCompanyId=null;
var libraryDocuments=[];
var canManageLibrary=false;
var selectedDashboard="ventas";
var salesLoadVersion=0;
var dashboardCatalog=[
 {id:"tomografia",group:"Visión general",name:"Radiografía general",status:"En preparación",description:"Lectura ejecutiva del negocio y relación entre sus principales indicadores."},
 {id:"radiografias",group:"Visión general",name:"Indicadores por área",status:"En preparación",description:"Ficha de cada indicador con definición, periodo, unidad, fuente y estado."},
 {id:"ventas",group:"Actividad comercial",name:"Ventas",status:"Consultando disponibilidad",description:"Ingresos registrados, cuentas, piezas y evolución por fecha."},
 {id:"clientes",group:"Actividad comercial",name:"Clientes y demanda",status:"En preparación",description:"Comportamiento de clientes, recurrencia y demanda, cuando existan datos suficientes."},
 {id:"caja",group:"Finanzas",name:"Flujo de caja",status:"En preparación",description:"Entradas y salidas de dinero, conciliadas por periodo."},
 {id:"rentabilidad",group:"Finanzas",name:"Costos y rentabilidad",status:"En preparación",description:"Costos, costo de ventas y rentabilidad, sin confundir ingresos con utilidad."},
 {id:"inventario",group:"Operación",name:"Inventario y abastecimiento",status:"En preparación",description:"Existencias, movimientos y necesidades de reposición."},
 {id:"compras",group:"Operación",name:"Compras y proveedores",status:"En preparación",description:"Compras, precios, frecuencia y comportamiento de proveedores."},
 {id:"solicitudes",group:"Operación",name:"Solicitudes",status:"En preparación",description:"Solicitudes recibidas, atendidas y pendientes."},
 {id:"produccion",group:"Producción y capacidad",name:"Producción y productividad",status:"En preparación",description:"Volumen, tiempos y aprovechamiento de recursos."},
 {id:"capacidad",group:"Producción y capacidad",name:"Capacidad y recursos",status:"En preparación",description:"Capacidad operativa y uso de recursos."},
 {id:"expansion",group:"Producción y capacidad",name:"Expansión y segunda sucursal",status:"En preparación",description:"Escenarios para evaluar crecimiento y nuevas ubicaciones."},
 {id:"empleados",group:"Personas y organización",name:"Equipo y nómina",status:"En preparación",description:"Costos de personal e indicadores organizacionales, con datos autorizados."},
 {id:"inteligencia",group:"Inteligencia económica",name:"Hallazgos y oportunidades",status:"En preparación",description:"Cambios, anomalías y oportunidades respaldados por evidencia."},
 {id:"escenarios",group:"Inteligencia económica",name:"Pronósticos y escenarios",status:"En preparación",description:"Proyecciones con supuestos y límites explícitos."},
 {id:"comparativos",group:"Inteligencia económica",name:"Comparativos y referencias",status:"En preparación",description:"Comparación con el historial propio del negocio."},
 {id:"reportes",group:"Entregables",name:"Reportes ejecutivos",status:"En preparación",description:"Reportes semanales, mensuales, semestrales y anuales."},
 {id:"calidad",group:"Entregables",name:"Calidad y trazabilidad de datos",status:"En preparación",description:"Origen, consistencia, faltantes y confiabilidad de cada fuente."}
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
function resetDashboardView(){
 salesLoadVersion++;
 var old=document.getElementById("salesDashboardData");if(old)old.remove();
 ["dashboardKpis","salesMainChart","salesFindings","salesChartDetail"].forEach(function(id){var node=$(id);if(node)node.textContent="";});
 $("dashConnectionState").textContent="Sin empresa seleccionada";
 var navStatus=$("dashNavStatus");if(navStatus)navStatus.textContent="Esperando la información de esta empresa…";
 $("dashPeriod").textContent="Periodo pendiente";
 $("dashUpdated").textContent="Actualización pendiente";
 var moduleStatus=$("dashSalesModuleStatus");if(moduleStatus)moduleStatus.textContent="Sin datos";
 var selectedStatus=$("dashSelectedModuleStatus");if(selectedStatus)selectedStatus.textContent="Sin datos";
 $("dashboardDetailTitle").textContent="Ventas";
 $("dashboardDetailText").textContent="Selecciona una empresa para consultar sus datos.";
 $("dashboardComingSoon").textContent="Los 18 módulos forman parte de la radiografía de IE. Se habilitan gradualmente conforme existan datos, validaciones y permisos.";
 var navStatus=$("dashNavStatus");if(navStatus)navStatus.textContent="Consultando disponibilidad de los módulos…";
}
function clearCompany(){
 vista++;selectedCompanyId=null;isPlatformContext=false;libraryDocuments=[];canManageLibrary=false;selectedDashboard="ventas";
 $("libraryDocuments").textContent="";$("libraryCount").textContent="";$("libraryUploadStatus").textContent="";
 $("libraryUploadForm").reset();$("librarySeriesId").value="";$("libraryFilter").value="";
 $("libraryWorkspace").hidden=true;$("libraryUploadPanel").hidden=true;$("openLibraryUpload").hidden=true;$("openLibrary").hidden=true;
 $("dashboardWorkspace").hidden=false;$("settingsCard").hidden=true;$("companyHome").hidden=true;
 $("companyName").textContent="";$("companyRole").textContent="";$("companyInitials").textContent="";
 $("changePasswordForm").reset();$("passwordStatus").textContent="";$("brandingStatus").textContent="";
 $("brandingForm").reset();$("brandLogo").value="";$("brandLogoPreview").removeAttribute("src");$("brandLogoPreview").hidden=true;
 $("brandLogoEmpty").hidden=false;applyBranding(null);resetDashboardView();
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
 else if($("openLogin"))$("openLogin").focus();
}
/* Cuando falla una validación, «detail» puede venir como lista: se convierte a texto. */
function detailText(p){var d=p&&p.detail;if(d==="Not Found")return "Esta función todavía no está disponible en el servidor.";return typeof d==="string"?d:Array.isArray(d)?d.map(function(x){return x&&x.msg||"";}).filter(Boolean).join(". "):"";}
var roleNames={owner:"Propietario",admin:"Administrador",viewer:"Consulta"};
function roleName(role){return roleNames[role]||role;}
function safeColor(value){
 if(!/^#[0-9a-f]{6}$/i.test(value||""))return "#168E86";
 var n=parseInt(value.slice(1),16),rgb=[(n>>16)&255,(n>>8)&255,n&255].map(function(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
 var luminance=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 return 1.05/(luminance+.05)>=3?value:"#168E86";
}
function safeLogo(value){return /^data:image\/(png|jpeg|webp);base64,[a-z0-9+\/=\s]+$/i.test(value||"")?value:"";}
function applyBranding(branding){
 var root=$("clientPortal"),home=$("companyHome"),color=safeColor(branding&&branding.glass_color);
 root.style.setProperty("--glass-accent",color);
 $("glassColor").value=color;$("glassColorValue").textContent=color.toUpperCase();
 var logo=safeLogo(branding&&branding.logo_data_url),preview=$("brandLogoPreview"),empty=$("brandLogoEmpty");
 var image=$("companyLogo"),fallback=$("companyLogoFallback");
 if(logo){
  if(image){image.src=logo;image.hidden=false;}
  if(fallback)fallback.hidden=true;
  if(preview){preview.src=logo;preview.hidden=false;}
  if(empty)empty.hidden=true;
  if(home)home.style.setProperty("--company-watermark",'url("'+logo+'")');
 }else{
  if(image){image.removeAttribute("src");image.hidden=true;}
  if(fallback){fallback.hidden=false;fallback.textContent=companyInitials($("companyName").textContent);}
  if(preview){preview.removeAttribute("src");preview.hidden=true;}
  if(empty)empty.hidden=false;
  if(home)home.style.setProperty("--company-watermark","none");
 }
}
function companyInitials(name){
 var words=String(name||"").trim().split(/\s+/).filter(Boolean);
 return words.length>1?(words[0][0]+words[1][0]).toUpperCase():(words[0]||"IE").slice(0,2).toUpperCase();
}
async function loadBranding(tenantId){
 try{
  var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(tenantId)+"/branding",{headers:{Authorization:"Bearer "+accessToken}});
  if(!response.ok)throw new Error("No se pudo cargar la identidad visual.");
  var branding=await response.json();applyBranding(branding);
 }catch(error){applyBranding({glass_color:"#78B9D0",logo_data_url:null});}
}

function salesMoney(value){if(value===null||value===undefined||value===""||!Number.isFinite(Number(value)))return "No disponible";return new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value));}
function salesNumber(value){if(value===null||value===undefined||value===""||!Number.isFinite(Number(value)))return "No disponible";return new Intl.NumberFormat("es-MX",{maximumFractionDigits:2}).format(Number(value));}
function salesDate(value){
 if(!value)return "—";
 var d=new Date(String(value).slice(0,10)+"T12:00:00");
 return isNaN(d.getTime())?String(value):d.toLocaleDateString("es-MX",{day:"numeric",month:"short"}).replace(".","");
}
function salesDateTime(value){
 if(!value)return "No informada por el servidor";
 var d=new Date(value);return isNaN(d.getTime())?String(value):d.toLocaleString("es-MX",{dateStyle:"medium",timeStyle:"short"});
}
function appendText(parent,tag,className,value){
 var el=document.createElement(tag);if(className)el.className=className;el.textContent=value==null?"":String(value);parent.appendChild(el);return el;
}
function renderKpi(host,label,value,definition,unit,period,state){
 var card=document.createElement("article");card.className="sales-kpi";
 appendText(card,"span","sales-kpi-label",label);appendText(card,"strong","",value);appendText(card,"small","sales-kpi-period",period);
 var details=document.createElement("details");details.className="sales-kpi-info";
 appendText(details,"summary","","Cómo se calcula");appendText(details,"p","",definition);
 appendText(details,"p","","Unidad: "+unit+" · Fuente: Ventas · Estado: "+state);
 card.appendChild(details);host.appendChild(card);
}
function renderMiniSparkline(host,values){
 var ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 120 32");svg.setAttribute("aria-hidden","true");svg.setAttribute("class","sales-mini-sparkline");
 if(!values.length){host.appendChild(svg);return;}
 var max=Math.max.apply(null,values.concat([1])),min=Math.min.apply(null,values.concat([0])),range=max-min||1;
 var d=values.map(function(v,i){var x=values.length<2?60:i*120/(values.length-1),y=27-(v-min)/range*22;return(i?"L":"M")+x+" "+y;}).join(" ");
 var path=document.createElementNS(ns,"path");path.setAttribute("d",d);path.setAttribute("class","sales-mini-sparkline-path");svg.appendChild(path);host.appendChild(svg);
}
function renderSalesChart(host,items,periodLabel,validationLabel,sourceRows,partialRows){
 host.textContent="";items=items.filter(function(item){return item.ingreso_cuentas!==null&&item.ingreso_cuentas!==undefined&&item.ingreso_cuentas!==""&&isFinite(Number(item.ingreso_cuentas));});
 if(!items.length){appendText(host,"p","sales-pending","No hay actividad diaria disponible para este periodo.");return;}
 var values=items.map(function(x){return Number(x.ingreso_cuentas||0);});
 var max=Math.max.apply(null,values.concat([1])),width=820,height=280,left=70,right=20,top=18,bottom=48;
 var x=function(i){return left+(items.length<2?0:i*(width-left-right)/(items.length-1));};
 var y=function(v){return top+(max-v)/max*(height-top-bottom);};
 var ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 "+width+" "+height);svg.setAttribute("role","group");svg.setAttribute("aria-label","Ingresos registrados por fecha. Pasa el cursor o enfoca un punto para ver el detalle y la tendencia reciente.");
 [0,.5,1].forEach(function(p){
  var yy=top+p*(height-top-bottom),line=document.createElementNS(ns,"line");
  line.setAttribute("x1",left);line.setAttribute("x2",width-right);line.setAttribute("y1",yy);line.setAttribute("y2",yy);line.setAttribute("class","sales-axis");svg.appendChild(line);
  var label=document.createElementNS(ns,"text");label.setAttribute("x",left-10);label.setAttribute("y",yy+5);label.setAttribute("text-anchor","end");label.setAttribute("class","sales-axis-label");label.textContent=salesMoney(max*(1-p));svg.appendChild(label);
 });
 var path=document.createElementNS(ns,"path"),d="";
 items.forEach(function(item,i){d+=(i?" L":"M")+x(i)+" "+y(values[i]);});
 path.setAttribute("d",d);path.setAttribute("class","sales-line");svg.appendChild(path);
 var wrap=document.createElement("div");wrap.className="sales-chart-wrap";wrap.appendChild(svg);
 var tooltip=document.createElement("div");tooltip.className="sales-hover-card sales-point-tooltip";tooltip.hidden=true;tooltip.setAttribute("role","status");wrap.appendChild(tooltip);
 var detail=$("salesChartDetail");
 items.forEach(function(item,i){
  var group=document.createElementNS(ns,"g"),hit=document.createElementNS(ns,"circle"),dot=document.createElementNS(ns,"circle");
  var date=salesDate(item.fecha),amount=salesMoney(values[i]),accounts=salesNumber(item.cuentas)+" cuentas";
  hit.setAttribute("cx",x(i));hit.setAttribute("cy",y(values[i]));hit.setAttribute("r","22");hit.setAttribute("class","sales-hit");hit.setAttribute("tabindex","0");hit.setAttribute("role","button");hit.setAttribute("aria-label",date+": "+amount+", "+accounts+". Ver tendencia de las fechas anteriores.");
  dot.setAttribute("cx",x(i));dot.setAttribute("cy",y(values[i]));dot.setAttribute("r","5");dot.setAttribute("class","sales-dot");
  function showPoint(){
   tooltip.textContent="";
   appendText(tooltip,"strong","sales-hover-title",date);
   appendText(tooltip,"span","sales-hover-value",amount);
   appendText(tooltip,"span","sales-hover-meta",accounts+" · Ingresos registrados · Periodo: "+periodLabel+" · Fuente: API de ventas · Estado: "+validationLabel);
   var trend=document.createElement("div");trend.className="sales-hover-trend";
   appendText(trend,"small","","Tendencia · hasta 7 fechas con actividad");
   renderMiniSparkline(trend,values.slice(Math.max(0,i-6),i+1));tooltip.appendChild(trend);
   tooltip.hidden=false;
   tooltip.style.left=Math.max(12,Math.min(88,x(i)/width*100))+"%";
   tooltip.style.top=Math.max(2,y(values[i])/height*100-7)+"%";
   if(detail)detail.textContent=date+" · "+amount+" · "+accounts;
  }
  function hidePoint(){if(document.activeElement!==hit)tooltip.hidden=true;}
  hit.addEventListener("pointerenter",showPoint);hit.addEventListener("pointerleave",hidePoint);
  hit.addEventListener("focus",showPoint);hit.addEventListener("blur",function(){tooltip.hidden=true;});
  hit.addEventListener("click",showPoint);
  hit.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();showPoint();}});
  group.appendChild(hit);group.appendChild(dot);svg.appendChild(group);
  if(i===0||i===items.length-1||i%3===0){var label=document.createElementNS(ns,"text");label.setAttribute("x",x(i));label.setAttribute("y",height-12);label.setAttribute("text-anchor","middle");label.setAttribute("class","sales-axis-label");label.textContent=date;svg.appendChild(label);}
 });
 host.appendChild(wrap);
 var first=salesDate(items[0].fecha),last=salesDate(items[items.length-1].fecha);
 appendText(host,"p","sales-chart-caption","Ingresos registrados por fecha (MXN) · hasta 14 fechas más recientes con actividad, consultadas dentro de los últimos 30 días. Rango mostrado: "+first+" a "+last+". Periodo general del módulo: "+periodLabel+". Fuente: API de ventas. Estado: "+validationLabel+". Registros fuente informados: "+(sourceRows===null||sourceRows===undefined?"No informado":salesNumber(sourceRows))+". Registros de mes parcial informados: "+(partialRows===null||partialRows===undefined?"No informado":salesNumber(partialRows))+". No representa utilidad.");
 if(detail)detail.textContent="Pasa el cursor sobre un punto o selecciónalo con el teclado para consultar el valor y su tendencia reciente.";
 var fold=document.createElement("details");fold.className="sales-data-fold";appendText(fold,"summary","","Ver detalle de las "+items.length+" fechas con actividad");
 var table=document.createElement("table"),thead=document.createElement("thead"),trh=document.createElement("tr");
 ["Fecha","Cuentas","Ingresos registrados"].forEach(function(t){appendText(trh,"th","",t);});thead.appendChild(trh);table.appendChild(thead);
 var tbody=document.createElement("tbody");
 items.slice().reverse().forEach(function(item){var tr=document.createElement("tr");appendText(tr,"td","",salesDate(item.fecha));appendText(tr,"td","",salesNumber(item.cuentas));appendText(tr,"td","",salesMoney(item.ingreso_cuentas));tbody.appendChild(tr);});
 table.appendChild(tbody);fold.appendChild(table);host.appendChild(fold);
}
function renderTopList(host,title,items,nameField,periodLabel,errorMessage){
 var section=document.createElement("section");section.className="sales-top-list";appendText(section,"h4","",title);
 appendText(section,"p","sales-data-meta","Ordenado por ingresos pagados, no por unidades vendidas. La API usa por defecto el último mes completo para esta clasificación; el portal no aplica un filtro distinto. Periodo general del módulo: "+periodLabel+". Fuente: API de ventas. Los importes faltantes no se convierten en cero.");
 if(!items.length){appendText(section,"p","sales-pending",errorMessage?"No disponible: "+errorMessage:"Sin datos para mostrar.");host.appendChild(section);return;}
 var validItems=items.filter(function(item){return item.ingreso_pagado!==null&&item.ingreso_pagado!==undefined&&item.ingreso_pagado!==""&&Number.isFinite(Number(item.ingreso_pagado));});
 var missingItems=items.length-validItems.length;
 if(!validItems.length){appendText(section,"p","sales-pending","El servidor no entregó importes válidos para construir esta clasificación.");host.appendChild(section);return;}
 var sorted=validItems.slice().sort(function(a,b){return Number(b.ingreso_pagado)-Number(a.ingreso_pagado);}).slice(0,8);
 var max=Math.max.apply(null,sorted.map(function(item){return Number(item.ingreso_pagado);}).concat([1]));
 sorted.forEach(function(item,index){
  var row=document.createElement("div");row.className="sales-top-row";row.tabIndex=0;row.setAttribute("role","group");
  var name=item[nameField]||"Sin nombre",amount=Number(item.ingreso_pagado),share=max?amount/max*100:0;
  row.setAttribute("aria-label",(index+1)+". "+name+": "+salesMoney(amount)+" de ingresos pagados.");
  appendText(row,"span","sales-top-name",(index+1)+". "+name);
  var track=document.createElement("span");track.className="sales-top-track";
  var fill=document.createElement("span");fill.className="sales-top-fill";fill.style.width=Math.max(0,Math.min(100,share))+"%";track.appendChild(fill);row.appendChild(track);
  appendText(row,"strong","",salesMoney(amount));
  var tip=document.createElement("span");tip.className="sales-hover-card sales-top-tooltip";tip.hidden=true;
  appendText(tip,"strong","sales-hover-title",name);
  appendText(tip,"span","sales-hover-value",salesMoney(amount));
  appendText(tip,"span","sales-hover-meta","Ingreso pagado · Periodo: "+periodLabel+" · Fuente: API de ventas · Posición "+(index+1)+" de "+sorted.length);
  var micro=document.createElement("span");micro.className="sales-hover-trend";appendText(micro,"small","","Índice frente al producto líder");var mini=document.createElement("span");mini.className="sales-top-track sales-top-track-tooltip";var miniFill=document.createElement("span");miniFill.className="sales-top-fill";miniFill.style.width=Math.max(0,Math.min(100,share))+"%";mini.appendChild(miniFill);micro.appendChild(mini);tip.appendChild(micro);row.appendChild(tip);
  function show(){tip.hidden=false;}function hide(){if(document.activeElement!==row)tip.hidden=true;}
  row.addEventListener("pointerenter",show);row.addEventListener("pointerleave",hide);row.addEventListener("focus",show);row.addEventListener("blur",function(){tip.hidden=true;});
  section.appendChild(row);
 });
 if(missingItems)appendText(section,"p","sales-data-meta",missingItems+" registro(s) omitido(s) por importe faltante o no numérico; no se interpretaron como cero.");
 host.appendChild(section);
}
async function loadSalesDashboard(){
 var requestVersion=++salesLoadVersion,companyAtStart=selectedCompanyId;
 var detail=$("dashboardDetail"),kpis=$("dashboardKpis"),chart=$("salesMainChart"),findings=$("salesFindings");
 if(!detail||!companyAtStart||!accessToken)return;
 if(isPlatformContext){kpis.textContent="";chart.textContent="";findings.textContent="";$("dashConnectionState").textContent="Contexto administrativo";$("dashSalesModuleStatus").textContent="Datos no autorizados";$("dashSelectedModuleStatus").textContent="Datos no autorizados";$("dashPeriod").textContent="Periodo no consultado";$("dashUpdated").textContent="Actualización no consultada";appendText(kpis,"p","sales-pending","El acceso administrativo permite abrir el contexto de la empresa y queda auditado, pero no concede por sí mismo permiso para consultar sus datos analíticos.");appendText(chart,"p","sales-pending","Consulta de ventas no ejecutada: se requiere autorización de datos específica en el servidor.");appendText(findings,"p","sales-pending","No se consultaron datos ni se generaron hallazgos en este contexto administrativo.");return;}
 var old=$("salesDashboardData");if(old)old.remove();
 kpis.textContent="";chart.textContent="";findings.textContent="";
 appendText(kpis,"p","sales-pending","Consultando los datos de ventas…");
 $("dashConnectionState").textContent="Consultando datos de la empresa…";$("dashSalesModuleStatus").textContent="Consultando…";
 $("dashPeriod").textContent="Consultando periodo…";$("dashUpdated").textContent="Consultando actualización…";
 var base=API_BASE+"/api/v1/tenants/"+encodeURIComponent(companyAtStart)+"/analytics/sales";
 try{
  var headers={Authorization:"Bearer "+accessToken};
  var summaryResponse=await authFetch(base+"/summary",{headers:headers});
  var summary=await summaryResponse.json();
  if(!summaryResponse.ok)throw new Error(detailText(summary)||"No se pudo consultar el resumen de ventas.");
  if(requestVersion!==salesLoadVersion||selectedCompanyId!==companyAtStart)return;
  var ready=summary.status==="ready";
  var statusText=ready?"Disponible":summary.status==="pending_data"?"Pendiente de datos":summary.status?"Estado no reconocido: "+String(summary.status):"Estado no confirmado";
  var moduleStatusText=ready?"Disponible parcialmente":statusText;
  $("dashConnectionState").textContent=ready?"Resumen de ventas disponible":statusText;
  $("dashSalesModuleStatus").textContent=moduleStatusText;
  var navStatus=$("dashNavStatus");if(navStatus)navStatus.textContent=ready?"1 módulo disponible parcialmente · 17 en preparación":moduleStatusText+" · 17 en preparación";
  var selectedStatus=$("dashSelectedModuleStatus");if(selectedStatus)selectedStatus.textContent=moduleStatusText;
  $("dashPeriod").textContent="Periodo: "+salesDate(summary.period_start)+" – "+salesDate(summary.period_end);
  $("dashUpdated").textContent="Última actualización: "+salesDateTime(summary.updated_at||summary.loaded_at);
  kpis.textContent="";chart.textContent="";findings.textContent="";
  if(!ready){
   appendText(kpis,"p","sales-pending",summary.message||"El servidor no reporta datos de ventas disponibles para esta empresa.");
   appendText(chart,"p","sales-pending","La gráfica aparecerá cuando el servidor entregue datos para el periodo.");
   appendText(findings,"p","sales-pending","No se mostrarán hallazgos ni recomendaciones sin datos suficientes.");
   return;
  }
  var responses=await Promise.all([
   authFetch(base+"/daily?days=30",{headers:headers}),
   authFetch(base+"/products?limit=8",{headers:headers}),
   authFetch(base+"/categories?limit=8",{headers:headers})
  ]);
  var payloads=await Promise.all(responses.map(function(r){return r.json().catch(function(){return {};});}));
  if(requestVersion!==salesLoadVersion||selectedCompanyId!==companyAtStart)return;
  var sales=summary.sales||{},period=salesDate(summary.period_start)+" – "+salesDate(summary.period_end);
  renderKpi(kpis,"Ingresos registrados",salesMoney(sales.revenue_accounts),"Suma de los ingresos registrados en las cuentas de venta.","MXN",period,statusText);
  renderKpi(kpis,"Cuentas",salesNumber(sales.accounts),"Número de cuentas de venta registradas.","Cuentas",period,statusText);
  renderKpi(kpis,"Piezas",salesNumber(sales.pieces),"Cantidad de piezas registrada en las ventas.","Piezas",period,statusText);
  renderKpi(kpis,"Días con actividad",salesNumber(sales.days_with_activity),"Días del periodo con al menos una cuenta de venta.","Días",period,statusText);
  var daily=responses[0].ok&&Array.isArray(payloads[0].items)?payloads[0].items:[];
  if(responses[0].ok)renderSalesChart(chart,daily.slice(-14),period,statusText,summary.source_rows,summary.partial_month_rows);
  else appendText(chart,"p","sales-pending","Gráfica no disponible: "+(detailText(payloads[0])||"el servidor no entregó el detalle diario."));
  appendText(findings,"p","sales-quality-note",summary.quality_note||"Los ingresos registrados no equivalen a utilidad.");
  appendText(findings,"p","sales-evidence-note","El servidor no entregó hallazgos de negocio con evidencia para este periodo. No se infieren causas ni recomendaciones.");
  responses.forEach(function(response,index){if(!response.ok){var names=["detalle diario","ranking de productos","ranking de categorías"];appendText(findings,"p","sales-evidence-note","No disponible: "+names[index]+". "+(detailText(payloads[index])||"El servidor no entregó este detalle."));}});
  var detailHost=document.createElement("div");detailHost.id="salesDashboardData";detailHost.className="sales-dashboard-data";
  var topLists=document.createElement("div");topLists.className="sales-top-grid";
  renderTopList(topLists,"Productos con más ingresos registrados",responses[1].ok&&Array.isArray(payloads[1].items)?payloads[1].items:[],"producto",period,responses[1].ok?null:(detailText(payloads[1])||"el servidor no entregó el ranking de productos."));
  renderTopList(topLists,"Categorías con más ingresos registrados",responses[2].ok&&Array.isArray(payloads[2].items)?payloads[2].items:[],"categoria",period,responses[2].ok?null:(detailText(payloads[2])||"el servidor no entregó el ranking de categorías."));
  detailHost.appendChild(topLists);detail.appendChild(detailHost);
 }catch(error){
  if(requestVersion!==salesLoadVersion||selectedCompanyId!==companyAtStart)return;
  kpis.textContent="";chart.textContent="";findings.textContent="";
  $("dashConnectionState").textContent="Error al consultar ventas";$("dashSalesModuleStatus").textContent="Error de conexión";
  var navStatus=$("dashNavStatus");if(navStatus)navStatus.textContent="1 módulo con error · 17 en preparación";
  var selectedStatus=$("dashSelectedModuleStatus");if(selectedStatus)selectedStatus.textContent="Error de conexión";
  appendText(kpis,"p","sales-pending",error.message||"No fue posible cargar los datos de ventas.");
  appendText(chart,"p","sales-pending","La gráfica no está disponible por un error de conexión.");
  appendText(findings,"p","sales-pending","No se generarán hallazgos mientras no se pueda consultar la fuente.");
 }
}
function renderDashboardWorkspace(){
 var host=$("dashboardModules"),tabs=$("dashCategories");if(!host)return;
 host.textContent="";if(tabs){tabs.textContent="";tabs.hidden=true;}
 dashboardCatalog.forEach(function(module){
  var card=document.createElement("article");card.className="dash-module"+(module.id==="ventas"?" dash-module-live":"");
  if(module.id==="ventas")card.setAttribute("aria-current","true");
  appendText(card,"span","dash-module-group",module.group);
  appendText(card,"strong","",module.name);
  var status=appendText(card,"small","dash-module-status",module.status);
  if(module.id==="ventas")status.id="dashSalesModuleStatus";
  host.appendChild(card);
 });
 $("dashboardDetailTitle").textContent="Ventas";
 $("dashboardDetailText").textContent="Ingresos registrados y actividad comercial. Los datos se muestran cuando el servidor confirma su disponibilidad.";
 $("dashboardComingSoon").textContent="Los 18 módulos forman parte de la radiografía de IE. Se habilitan gradualmente conforme existan datos, validaciones y permisos.";
 resetDashboardView();loadSalesDashboard();
}
$("glassColor").addEventListener("input",function(){
 var raw=$("glassColor").value,c=safeColor(raw).toUpperCase();
 if(c!==raw.toUpperCase())$("brandingStatus").textContent="Ese color tiene poco contraste. Se usó un acento turquesa legible.";
 $("glassColor").value=c;$("glassColorValue").textContent=c;$("clientPortal").style.setProperty("--glass-accent",c);
});
$("brandLogo").addEventListener("change",function(){
 var file=this.files&&this.files[0];if(!file)return;
 if(["image/png","image/jpeg","image/webp"].indexOf(file.type)<0){$("brandingStatus").textContent="Usa un logotipo PNG, JPG o WEBP.";this.value="";return;}
 if(file.size>600*1024){$("brandingStatus").textContent="El archivo supera 600 KB. Reduce su tamaño e inténtalo de nuevo.";this.value="";return;}
 var reader=new FileReader();reader.onload=function(){var img=$("brandLogoPreview");img.src=reader.result;img.hidden=false;$("brandLogoEmpty").hidden=true;};reader.readAsDataURL(file);
});
$("removeBrandLogo").addEventListener("click",function(){
 $("brandLogo").value="";$("brandLogoPreview").removeAttribute("src");$("brandLogoPreview").hidden=true;$("brandLogoEmpty").hidden=false;
});
$("brandingForm").addEventListener("submit",async function(e){
 e.preventDefault();if(isPlatformContext||!canManageLibrary||!selectedCompanyId){$("brandingStatus").textContent="No tienes permiso para modificar la identidad visual de esta empresa.";return;}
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
 e.preventDefault();
 var submit=this.querySelector('[type="submit"]');if(submit.disabled)return;
 if(!$("forgotEmail").checkValidity()){$("forgotEmail").reportValidity();return;}
 submit.disabled=true;$("forgotStatus").textContent="Solicitando enlace…";
 try{
  var response=await request(API_BASE+"/api/v1/auth/forgot-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:$("forgotEmail").value.trim()})});
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"No se pudo solicitar la recuperación.");
  $("forgotStatus").textContent=payload.message||"Si el correo está registrado, recibirás instrucciones.";
 }catch(error){$("forgotStatus").textContent=error.message||"No se pudo solicitar la recuperación.";}
 finally{submit.disabled=false;}
});
$("resetPasswordForm").addEventListener("submit",async function(e){
 e.preventDefault();
 var submit=this.querySelector('[type="submit"]');if(submit.disabled)return;
 var a=$("resetNewPassword").value,b=$("resetConfirmPassword").value;
 if(!resetToken){$("resetStatus").textContent="Este enlace no contiene un token de recuperación. Solicita uno nuevo.";return;}
 if(a.length<12){$("resetStatus").textContent="Usa al menos 12 caracteres.";return;}
 if(a!==b){$("resetStatus").textContent="Las contraseñas no coinciden.";return;}
 submit.disabled=true;$("resetStatus").textContent="Actualizando contraseña…";
 try{
  var response=await request(API_BASE+"/api/v1/auth/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:resetToken,new_password:a})});
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"El enlace no es válido o ya venció.");
  $("resetStatus").textContent="Contraseña actualizada. Ya puedes iniciar sesión.";
  resetToken=null;$("resetPasswordForm").reset();
  setTimeout(function(){loginMode("login");},1800);
 }catch(error){$("resetStatus").textContent=error.message||"No se pudo cambiar la contraseña.";}
 finally{submit.disabled=false;}
});
/* El token no se queda en la barra de direcciones ni en el historial. */
if(resetToken){history.replaceState(null,"",window.location.pathname);showLogin();loginMode("reset");$("resetNewPassword").focus();}

function portalStatus(message,isError){$("portalStatus").textContent=message||"";$("portalStatus").className=isError?"portal-error":"portal-muted"}
function showClientPortal(){
 $("clientPortal").hidden=false;
 document.querySelector("main").hidden=true;
 layer.classList.remove("open");layer.setAttribute("aria-hidden","true");document.body.style.overflow="";
 loginReturnFocus=null;
 $("loginPassword").value="";$("loginStatus").textContent="";
 var heading=$("portalHeading");if(heading){heading.setAttribute("tabindex","-1");heading.focus();}
 window.scrollTo(0,0);
}
function loadAnalyticsSummary(){
 var kpis=$("analyticsKpis"),pages=$("analyticsPages"),events=$("analyticsEvents");
 if(!kpis)return;
 kpis.textContent="No disponible: la API actual no expone un endpoint de resumen de analítica.";
 pages.textContent="";
 events.textContent="";
 var p=document.createElement("li");p.textContent="La consulta de páginas más visitadas requiere soporte del servidor.";pages.appendChild(p);
 var e=document.createElement("li");e.textContent="El registro y consulta de eventos requieren soporte del servidor.";events.appendChild(e);
 $("analyticsPrivacyNote").textContent="No se muestran cifras simuladas. La analítica del sitio está pendiente de integración con la API.";
}
async function loadPlatformDirectory(){
 var host=$("platformCompanyChoices");
 host.textContent="Cargando directorio de empresas…";
 $("platformDirectory").hidden=false;$("companyPicker").hidden=true;$("companyHome").hidden=true;
 $("portalHeading").textContent="Administración de IE";
 try{
  var response=await authFetch(API_BASE+"/api/v1/platform/companies",{headers:{Authorization:"Bearer "+accessToken}});
  var payload=await response.json().catch(function(){return []});
  if(!response.ok)throw new Error("No fue posible cargar el directorio global.");
  platformCompanies=payload;
  renderPlatformCompanies();
 }catch(error){
  host.textContent="";
  var message=document.createElement("p");message.className="portal-error";message.textContent=error.message||"No fue posible cargar el directorio.";
  var retry=document.createElement("button");retry.type="button";retry.className="btn alt";retry.textContent="Reintentar";retry.addEventListener("click",loadPlatformDirectory);
  host.appendChild(message);host.appendChild(retry);
  portalStatus("La sesión sigue activa. Puedes reintentar la carga del directorio.",true);
 }
}
function renderPlatformCompanies(){
 var host=$("platformCompanyChoices");host.textContent="";
 platformCompanies.forEach(function(company){
  var button=document.createElement("button");
  button.type="button";button.className="company-choice";
  button.textContent=company.name+" · "+(company.is_active?"Activa":"Inactiva")+" · "+company.member_count+" usuario(s) · Fuente de datos: "+(company.data_source_status||"sin configurar");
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
 var reason=window.prompt("Escribe el motivo concreto para abrir "+company.name+" como administrador:");
 if(!reason||reason.trim().length<8){portalStatus("Escribe un motivo concreto de al menos 8 caracteres antes de abrir la empresa.",true);return;}
 clearCompany();
 portalStatus("Abriendo espacio de empresa con permisos globales…");
 try{
  var response=await authFetch(API_BASE+"/api/v1/platform/companies/"+encodeURIComponent(company.id)+"/access",{
   method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({reason:reason.trim()})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"No fue posible registrar el acceso.");
  selectedCompanyId=payload.id;isPlatformContext=true;
  $("brandingForm").hidden=true;$("brandingPermissionNotice").hidden=true;
  canManageLibrary=false;$("libraryUploadPanel").hidden=true;$("openLibraryUpload").hidden=true;$("openLibrary").hidden=true;
  applyBranding(null);
  $("platformDirectory").hidden=true;$("companyHome").hidden=false;
  $("portalHeading").textContent="Contexto de empresa";
  $("companyName").textContent=payload.name;$("companyInitials").textContent=companyInitials(payload.name);$("companyLogoFallback").textContent=companyInitials(payload.name);
  $("companyRole").textContent="Administrador de plataforma · acceso auditado";
  $("portalMessage").textContent="Acceso administrativo registrado. Esta vista permite inspeccionar la estructura del portal; los indicadores solo estarán disponibles mediante autorización de datos específica.";
  $("changeCompany").hidden=false;
  selectedDashboard="ventas";renderDashboardWorkspace();
  portalStatus("");
 }catch(error){
  $("platformDirectory").hidden=false;$("companyPicker").hidden=true;$("companyHome").hidden=true;$("portalHeading").textContent="Administración de IE";
  portalStatus(error.message||"Error al abrir la empresa.",true);
 }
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
  selectedCompanyId=company.id;isPlatformContext=false;
  var canBrand=["owner","admin"].includes(company.role);$("brandingForm").hidden=!canBrand;$("brandingPermissionNotice").hidden=canBrand;
  canManageLibrary=canBrand;$("libraryUploadPanel").hidden=true;$("openLibraryUpload").hidden=!canBrand;$("openLibrary").hidden=false;
  await loadBranding(selectedCompanyId);
  $("companyPicker").hidden=true;$("companyHome").hidden=false;
  $("portalHeading").textContent="Panel de empresa";
  $("companyName").textContent=company.name;$("companyInitials").textContent=companyInitials(company.name);$("companyLogoFallback").textContent=companyInitials(company.name);
  $("companyRole").textContent="Perfil autorizado: "+roleName(company.role);
  $("portalMessage").textContent="Acceso verificado. Selecciona un módulo para revisar su estado de conexión y validación.";
  $("changeCompany").hidden=authorizedCompanies.length<2;
  selectedDashboard="ventas";renderDashboardWorkspace();
  portalStatus("");
 }catch(error){
  selectedCompanyId=null;isPlatformContext=false;canManageLibrary=false;
  if(isPlatformAdmin)renderPlatformCompanies();else renderCompanyChoices();
  portalStatus(error.message||"Error al consultar la empresa.",true);
 }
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
  if(canManageLibrary){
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
    $("libraryUploadPanel").hidden=false;$("libraryFileInput").focus();$("libraryUploadStatus").textContent="Selecciona el archivo actualizado para crear la siguiente versión.";
    $("libraryUploadForm").scrollIntoView({behavior:"smooth",block:"center"});
   });
   actions.appendChild(versionButton);
  }
  var download=document.createElement("button");download.type="button";download.className="btn alt";download.textContent="Descargar";
  download.addEventListener("click",async function(){
   download.disabled=true;download.textContent="Preparando…";
   var downloadView=vista,downloadTenant=selectedCompanyId;
   try{
    var response=await request(API_BASE+"/api/v1/companies/"+encodeURIComponent(downloadTenant)+"/documents/"+encodeURIComponent(doc.id)+"/download",{headers:{Authorization:"Bearer "+accessToken}});
    if(response.status===401){endSession("Tu sesión terminó. Vuelve a entrar.");return;}
    if(downloadView!==vista||downloadTenant!==selectedCompanyId)return;
    if(!response.ok){var payload=await response.json().catch(function(){return {};});throw new Error(detailText(payload)||"No se pudo preparar la descarga.");}
    var blob=await response.blob();
    if(downloadView!==vista||downloadTenant!==selectedCompanyId)return;
    var objectUrl=URL.createObjectURL(blob);
    var link=document.createElement("a");link.href=objectUrl;link.download=doc.original_filename;document.body.appendChild(link);link.click();link.remove();
    setTimeout(function(){URL.revokeObjectURL(objectUrl);},1000);
   }catch(error){$("libraryUploadStatus").textContent=error.message||"Error al descargar.";}
   finally{download.disabled=false;download.textContent="Descargar";}
  });
  actions.appendChild(download);card.appendChild(icon);card.appendChild(info);card.appendChild(actions);host.appendChild(card);
 });
}
async function loadLibrary(){
 if(!selectedCompanyId)return;
 if(isPlatformContext){$("libraryDocuments").textContent="La biblioteca no está disponible en el contexto administrativo de inspección.";$("libraryCount").textContent="Acceso restringido";return;}
 $("libraryCount").textContent="Consultando biblioteca…";
 try{
  var response=await authFetch(API_BASE+"/api/v1/companies/"+encodeURIComponent(selectedCompanyId)+"/documents",{headers:{Authorization:"Bearer "+accessToken}});
  var payload=await response.json().catch(function(){return {};});
  if(!response.ok)throw new Error(detailText(payload)||"No se pudo consultar la biblioteca.");
  libraryDocuments=payload.documents||[];renderLibraryDocuments();
 }catch(error){$("libraryDocuments").textContent=error.message||"No se pudo cargar la biblioteca.";$("libraryCount").textContent="Sin conexión";}
}
$("openLibrary").addEventListener("click",function(){
 if(isPlatformContext)return;
 $("dashboardWorkspace").hidden=true;$("libraryWorkspace").hidden=false;$("libraryUploadPanel").hidden=true;$("libraryUploadStatus").textContent="";loadLibrary();
});
$("backToDashboard").addEventListener("click",function(){
 $("libraryWorkspace").hidden=true;$("dashboardWorkspace").hidden=false;
});
$("libraryFilter").addEventListener("change",renderLibraryDocuments);
$("openLibraryUpload").addEventListener("click",function(){if(!canManageLibrary)return;$("libraryUploadPanel").hidden=!$("libraryUploadPanel").hidden;if(!$("libraryUploadPanel").hidden)$("libraryTitleInput").focus();});
$("libraryUploadForm").addEventListener("submit",async function(e){
 e.preventDefault();
 if(isPlatformContext||!canManageLibrary||!selectedCompanyId){$("libraryUploadStatus").textContent="No tienes permiso para modificar esta biblioteca.";return;}
 var file=$("libraryFileInput").files&&$("libraryFileInput").files[0];
 if(!file){$("libraryUploadStatus").textContent="Selecciona un archivo.";return;}
 var allowedExtensions=[".pdf",".xlsx",".xls",".csv",".docx",".doc",".png",".jpg",".jpeg",".webp"];
 var extension=(file.name.match(/\.[^.]+$/)||[""])[0].toLowerCase();
 var allowedMimes=["application/pdf","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-excel","text/csv","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/msword","image/png","image/jpeg","image/webp"];
 if(file.type&&allowedMimes.indexOf(file.type)<0){$("libraryUploadStatus").textContent="El contenido del archivo no coincide con los tipos permitidos.";return;}
 if(allowedExtensions.indexOf(extension)<0){$("libraryUploadStatus").textContent="Tipo de archivo no permitido. Usa PDF, Excel, CSV, Word o imagen.";return;}
 if(file.size>20*1024*1024){$("libraryUploadStatus").textContent="El archivo supera el límite de 20 MB.";return;}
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
$("openSettings").addEventListener("click",function(){$("companyHome").hidden=true;$("settingsCard").hidden=false;$("passwordStatus").textContent="";$("brandingStatus").textContent="";$("brandLogo").value="";$("brandingForm").reset();$("brandingForm").hidden=isPlatformContext; if(isPlatformContext){applyBranding(null);}else{loadBranding(selectedCompanyId);}});
$("closeSettings").addEventListener("click",function(){$("settingsCard").hidden=true;$("companyHome").hidden=false;$("changePasswordForm").reset();$("passwordStatus").textContent="";});
$("changePasswordForm").addEventListener("submit",async function(e){
 e.preventDefault();
 var submit=this.querySelector('[type="submit"]');if(submit.disabled)return;
 var currentPassword=$("currentPassword").value;
 var newPassword=$("newPassword").value;
 var confirmPassword=$("confirmPassword").value;
 var status=$("passwordStatus");
 if(newPassword.length<12){status.textContent="La nueva contraseña debe tener al menos 12 caracteres.";return;}
 if(newPassword!==confirmPassword){status.textContent="La confirmación no coincide.";return;}
 submit.disabled=true;status.textContent="Actualizando contraseña…";
 try{
  var response=await authFetch(API_BASE+"/api/v1/auth/change-password",{
   method:"POST",
   headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({current_password:currentPassword,new_password:newPassword})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(detailText(payload)||"No fue posible cambiar la contraseña.");
  $("changePasswordForm").reset();
  status.textContent="Contraseña actualizada correctamente.";
 }catch(error){status.textContent=error.message||"No fue posible cambiar la contraseña.";}
 finally{submit.disabled=false;}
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
   await loadPlatformDirectory();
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
  if(isPlatformAdmin&&accessToken){
   $("clientPortal").hidden=false;document.querySelector("main").hidden=true;
   $("platformDirectory").hidden=false;$("companyHome").hidden=true;
   portalStatus(aviso,true);
  }else if(!$("clientPortal").hidden)endSession(aviso);
  else{accessToken=null;$("loginStatus").textContent=aviso;}
 }finally{enviar.disabled=false;$("loginPassword").value=""}
});

})();
