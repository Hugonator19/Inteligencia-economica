/* Test the production navigation using synthetic responses; no real network, accounts, or client information. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const Q=require("../assets/js/quality.js");
const source=fs.readFileSync(require.resolve("../assets/js/portal.js"),"utf8");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
function chunk(from,to){
 const a=source.indexOf(from),b=source.indexOf(to,a+1);
 assert.ok(a>=0&&b>a,"production function markers");
 return source.slice(a,b);
}
const actualFunctions=[
 chunk('var selectedDashboard="ventas";','/* Si no hay conexión'),
 chunk("function resetDashboardView(){","function clearCompany(){"),
 chunk("function updateLiveModuleStatus(","$("+'"glassColor"'+").addEventListener")
].join("\n");
class Node{
 constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.attributes={};this.listeners={};this.value="";this._text="";this.parent=null;const c=new Set();this.classList={toggle(k,on){if(on)c.add(k);else c.delete(k);},remove(k){c.delete(k);},contains(k){return c.has(k);}};}
 appendChild(n){this.children.push(n);n.parent=this;return n;}
 remove(){if(this.parent){this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}}
 set textContent(v){this._text=String(v);this.children.forEach(n=>n.parent=null);this.children=[];}
 get textContent(){return this._text+" "+this.children.map(n=>n.textContent).join(" ");}
 get isConnected(){return this===this.ownerDocument.root||!!this.parent?.isConnected;}
 setAttribute(k,v){this.attributes[k]=v;}
 removeAttribute(k){delete this.attributes[k];}
 addEventListener(k,fn){this.listeners[k]=fn;}
 scrollIntoView(){}
 find(id){return this.id===id?this:this.children.map(n=>n.find(id)).find(Boolean);}
}
function fixture(id,period,field){
 const item={[field]:period};
 if(id==="calidad_datos"){item.mes_completo_fuente=true;item.dias_registrados=31;}
 if(id==="cobertura_financiera"){item.ventas_presentes=true;item.nomina_candidata_presente=null;}
 return {dataset:id,source:"PostgreSQL local / publicacion_ie."+id,status:"ready",validation:{replication:"validated"},batch_id:"TEST",batch_rows:7,last_update:"2031-02-01T00:00:00Z",coverage:{source_rows:1,returned_rows:1,has_more:false,period_start:"2031-01",period_end:"2031-01"},items:[item]};
}
const response=(payload,ok=true)=>({ok,status:ok?200:403,json:async()=>payload});
function harness(options={}){
 const doc={createElement(tag){return new Node(this,tag);}};doc.root=doc.createElement("root");
 const ids=["dashboardWorkspace","dashboardKpis","salesMainChart","salesFindings","salesChartDetail","dashConnectionState","dashNavStatus","dashPeriod","dashUpdated","dashSelectedModuleStatus","dashTitle","dashboardDetailTitle","dashboardDetailText","dashboardComingSoon","dashboardModules","dashCategories","dashboardDetail"];
 ids.forEach(id=>{const n=doc.createElement("div");n.id=id;doc.root.appendChild(n);});
 const $=id=>doc.root.find(id);
 const calls=[];
 const authFetch=async(url,opts)=>{
  calls.push({url,opts});
  if(url.includes("/publication/")){
   const id=url.split("/publication/")[1].split("?")[0];
   if(options.defer)await options.defer;
   if(options.denied)return response({detail:"Sin acceso autorizado"},false);
   const fields={calidad_datos:"anio_mes",cobertura_financiera:"mes",solicitudes_mensuales:"anio_mes_solicitud"};
   return response(fixture(id,id==="cobertura_financiera"?"2031-01-01":"2031-01",fields[id]));
  }
  if(url.endsWith("/summary"))return response({status:"ready",sales:{revenue_accounts:123},period_start:"2031-01-01",period_end:"2031-01-31"});
  return response({items:[]});
 };
 const appendText=(parent,tag,cls,value)=>{const n=doc.createElement(tag);n.className=cls;n.textContent=value;return parent.appendChild(n);};
 const ctx=vm.createContext({$,document:doc,window:{IEQuality:Q},API_BASE:"https://example.invalid",accessToken:"TEST-TOKEN",selectedCompanyId:"TEST-COMPANY",authFetch,appendText,detailText:p=>p.detail||"",salesDate:v=>v||"—",salesDateTime:v=>v||"No disponible",salesMoney:String,salesNumber:String,renderKpi:()=>{},renderSalesChart:()=>{},renderTopList:()=>{}});
 vm.runInContext(actualFunctions,ctx);
 return {ctx,$,calls,run:code=>vm.runInContext(code,ctx)};
}
test("production loads quality before portal with cache-busted V21.6 assets",()=>{
 const a=html.indexOf('src="./assets/js/quality.js?v=20270102-quality-v21-6"');
 const b=html.indexOf('src="./assets/js/portal.js?v=20270102-quality-v21-6"');
 assert.ok(a>=0&&b>a);
});
test("production preserves 18 catalog cards, enables only sales and quality",async()=>{
 const h=harness();await h.run("renderDashboardWorkspace()");
 assert.equal(h.$("dashboardModules").children.length,18);
 assert.equal(h.$("dashboardModules").children.filter(n=>n.tagName==="button").length,2);
 assert.equal(h.$("dashLiveModule-ventas").attributes["aria-pressed"],"true");
 assert.match(h.$("dashNavStatus").textContent,/1 disponibles.*1 por consultar.*16 en preparación/);
});
test("quality uses three tenant-scoped authenticated endpoints and can return to sales",async()=>{
 const h=harness();await h.run("renderDashboardWorkspace()");
 await h.run('selectLiveDashboard("calidad")');
 const qualityCalls=h.calls.filter(c=>c.url.includes("/publication/"));
 assert.equal(qualityCalls.length,3);
 assert.ok(qualityCalls.every(c=>c.url.includes("/tenants/TEST-COMPANY/analytics/publication/")&&c.opts.headers.Authorization==="Bearer TEST-TOKEN"));
 assert.ok(h.$("qualityDashboardData")?.isConnected);
 assert.equal(h.$("salesDashboardData"),undefined);
 assert.equal(h.$("dashLiveModule-calidad").attributes["aria-pressed"],"true");
 assert.equal(h.$("dashboardWorkspace").classList.contains("quality-selected"),true);
 assert.match(h.$("dashNavStatus").textContent,/2 disponibles.*16 en preparación/);
 await h.run('selectLiveDashboard("ventas")');
 assert.ok(h.$("salesDashboardData")?.isConnected);
 assert.equal(h.$("qualityDashboardData"),undefined);
 assert.equal(h.$("dashboardWorkspace").classList.contains("quality-selected"),false);
});
test("late quality response cannot replace sales after module switch",async()=>{
 let release;const defer=new Promise(r=>release=r);
 const h=harness({defer});await h.run("renderDashboardWorkspace()");
 const pending=h.run('selectLiveDashboard("calidad")');
 await h.run('selectLiveDashboard("ventas")');
 release();await pending;
 assert.equal(h.$("dashboardDetailTitle").textContent.trim(),"Ventas");
 assert.equal(h.$("qualityDashboardData"),undefined);
 assert.ok(h.$("salesDashboardData")?.isConnected);
});
test("late quality response cannot appear in another company",async()=>{
 let release;const defer=new Promise(r=>release=r);
 const h=harness({defer});await h.run("renderDashboardWorkspace()");
 const pending=h.run('selectLiveDashboard("calidad")');
 await h.run('resetDashboardView();selectedCompanyId="OTHER-TEST";selectLiveDashboard("ventas")');
 release();await pending;
 assert.equal(h.$("qualityDashboardData"),undefined);
 assert.equal(h.$("dashboardDetailTitle").textContent.trim(),"Ventas");
});
test("denied quality data stays unavailable; no table rendered",async()=>{
 const h=harness({denied:true});await h.run("renderDashboardWorkspace()");
 await h.run('selectLiveDashboard("calidad")');
 assert.match(h.$("qualityDashboardData").textContent,/Sin acceso autorizado/);
 assert.match(h.$("dashConnectionState").textContent,/Cobertura no disponible/);
 assert.equal(h.$("dashQualityModuleStatus").attributes["data-source-status"],"error");
});
