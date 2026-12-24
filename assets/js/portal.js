/* Acceso y portal de clientes. Código movido sin cambios desde index.html (rama portal-integration-v1).
   Usa window.IE_API_URL, que define config.js. */
(function(){
var $=function(i){return document.getElementById(i)};
/* ---- Acceso de clientes: API IE ---- */
var layer=$("loginLayer");
function showLogin(){layer.classList.add("open");layer.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";$("loginUser").focus()}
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
var selectedDashboard="ventas";
var dashboardCatalog=[
 {id:"ventas",code:"01",name:"Ventas",status:"Tablero analítico existente",description:"Ventas, comportamiento comercial y evolución de ingresos. La definición analítica del piloto existe; falta conectar al portal la fuente autorizada y validar sus indicadores."},
 {id:"caja",code:"02",name:"Flujo de caja",status:"Tablero analítico existente",description:"Entradas y salidas financieras disponibles. No se presentará utilidad ni margen sin información comparable y validada."},
 {id:"solicitudes",code:"03",name:"Solicitudes",status:"Tablero analítico existente",description:"Solicitudes, productos y abastecimiento. La vista del portal requiere conectar y validar los datos de la empresa."},
 {id:"inventario",code:"04",name:"Inventario",status:"Validación pendiente",description:"Inventario y variaciones. Este módulo permanece pendiente de cerrar sus validaciones antes de publicar indicadores."}
];
function renderDashboardWorkspace(){
 var host=$("dashboardModules");if(!host)return;
 host.textContent="";
 dashboardCatalog.forEach(function(module){
  var button=document.createElement("button");
  button.type="button";button.className="dash-module";
  button.setAttribute("aria-pressed",module.id===selectedDashboard?"true":"false");
  var code=document.createElement("span");code.className="dash-module-code";code.textContent=module.code;
  var name=document.createElement("strong");name.textContent=module.name;
  var status=document.createElement("small");status.textContent=module.status;
  button.appendChild(code);button.appendChild(name);button.appendChild(status);
  button.addEventListener("click",function(){selectedDashboard=module.id;renderDashboardWorkspace()});
  host.appendChild(button);
 });
 var selected=dashboardCatalog.find(function(item){return item.id===selectedDashboard})||dashboardCatalog[0];
 $("dashboardDetailTitle").textContent=selected.code+" · "+selected.name;
 $("dashboardDetailText").textContent=selected.description;
}

function portalStatus(message,isError){$("portalStatus").textContent=message||"";$("portalStatus").className=isError?"portal-error":"portal-muted"}
function showClientPortal(){
 $("clientPortal").hidden=false;
 document.querySelector("main").hidden=true;
 layer.classList.remove("open");layer.setAttribute("aria-hidden","true");document.body.style.overflow="";
 $("loginPassword").value="";$("loginStatus").textContent="";
 window.scrollTo(0,0);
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
}
async function openPlatformCompany(company){
 var reason=window.prompt("Motivo de acceso administrativo a "+company.name+" (quedará registrado):");
 if(!reason||reason.trim().length<10){portalStatus("Escribe un motivo de al menos 10 caracteres para registrar el acceso.",true);return;}
 portalStatus("Registrando acceso administrativo…");
 try{
  var response=await fetch(API_BASE+"/api/v1/platform/companies/"+encodeURIComponent(company.id)+"/access",{
   method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+accessToken},
   body:JSON.stringify({reason:reason.trim()})
  });
  var payload=await response.json().catch(function(){return {}});
  if(!response.ok)throw new Error(payload.detail||"No fue posible registrar el acceso.");
  selectedCompanyId=payload.id;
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
$("changeCompany").addEventListener("click",function(){
 if(isPlatformAdmin){renderPlatformCompanies()}else{renderCompanyChoices()}
});
$("openSettings").addEventListener("click",function(){$("companyHome").hidden=true;$("settingsCard").hidden=false;$("passwordStatus").textContent="";});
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
$("portalLogout").addEventListener("click",function(){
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
  accessToken=payload.access_token;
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
