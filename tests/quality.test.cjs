/* Synthetic fixtures only. No client records or connection details. */
const test=require("node:test");
const assert=require("node:assert/strict");
const Q=require("../assets/js/quality.js");
const fixture=(id,items,start="2030-01",end="2030-03")=>({
 dataset:id,source:"PostgreSQL local / publicacion_ie."+id,status:"ready",
 validation:{replication:"validated"},batch_id:"TEST-BATCH",batch_rows:99,
 last_update:"2030-04-01T12:00:00Z",coverage:{source_rows:items.length,returned_rows:items.length,has_more:false,period_start:start,period_end:end},items
});
function payloads(){
 return [
  fixture("calidad_datos",[{anio_mes:"2030-01",dias_registrados:31,mes_completo_fuente:true},{anio_mes:"2030-02",dias_registrados:12,mes_completo_fuente:false}]),
  fixture("cobertura_financiera",[
   {mes:"2030-01-01",ventas_presentes:true,caja_presente:true,documentos_presentes:false,nomina_candidata_presente:true,inventario_presente:null},
   {mes:"2030-02-01",ventas_presentes:true,caja_presente:false,documentos_presentes:true,nomina_candidata_presente:false,inventario_presente:true},
   {mes:"2030-03-01",ventas_presentes:false,caja_presente:null,documentos_presentes:null,nomina_candidata_presente:null,inventario_presente:false},
   {mes:"2030-04-01",ventas_presentes:null,caja_presente:null,documentos_presentes:null,nomina_candidata_presente:null,inventario_presente:null}
  ],"2030-01","2030-04"),
  fixture("solicitudes_mensuales",[{anio_mes_solicitud:"2030-01"},{anio_mes_solicitud:"2030-03"},{anio_mes_solicitud:null}])
 ];
}
const state=(m,row,month)=>m.rows[row].cells[m.months.indexOf(month)].state;
test("periods sorted and six source rows, including calendar-only months",()=>{
 const m=Q.buildModel(payloads());
 assert.deepEqual(m.months,["2030-01","2030-02","2030-03","2030-04"]);assert.equal(m.rows.length,6);
});
test("sales distinguishes complete, partial, absent, and unknown",()=>{
 const m=Q.buildModel(payloads());
 assert.deepEqual(m.rows[0].cells.map(x=>x.state),["complete","partial","absent","unknown"]);
});
test("presence flags preserve null rather than treating it as false",()=>{
 const m=Q.buildModel(payloads());
 assert.equal(state(m,1,"2030-01"),"present");assert.equal(state(m,1,"2030-02"),"absent");assert.equal(state(m,1,"2030-03"),"unknown");
 assert.equal(state(m,4,"2030-01"),"unknown");
});
test("payroll is candidate only; no amount or person exposed in cells",()=>{
 const p=payloads();p[1].items[0].private_test_field="DO NOT RENDER";
 const m=Q.buildModel(p);
 assert.equal(state(m,3,"2030-01"),"candidate");
 assert.equal(state(m,3,"2030-02"),"absent");
 assert.doesNotMatch(JSON.stringify(m.rows),/DO NOT RENDER/);
});
test("undated request rows are reported but not assigned to any month",()=>{
 const m=Q.buildModel(payloads());
 assert.equal(m.sources[2].unassigned,1);
 assert.equal(state(m,5,"2030-01"),"present");assert.equal(state(m,5,"2030-02"),"absent");
 assert.equal(state(m,5,"2030-03"),"present");assert.equal(state(m,5,"2030-04"),"unknown");
});
test("contradictory sales flags are review, not complete",()=>{
 const p=payloads();p[1].items[0].ventas_presentes=false;
 assert.equal(state(Q.buildModel(p),0,"2030-01"),"review");
});
test("mixed batches or timestamps rejected",()=>{
 const p=payloads();p[2].batch_id="ANOTHER-TEST";assert.throws(()=>Q.buildModel(p),/lotes diferentes/);
 const p2=payloads();p2[1].last_update="2030-04-02T00:00:00Z";assert.throws(()=>Q.buildModel(p2),/lotes diferentes/);
});
test("partial transport or unverified replica rejected",()=>{
 const p=payloads();p[0].coverage.has_more=true;assert.throws(()=>Q.buildModel(p),/conjunto completo/);
 const p2=payloads();p2[0].validation.replication="pending";assert.throws(()=>Q.buildModel(p2),/no está validada/);
});
test("duplicate month is not arbitrarily overwritten",()=>{
 const p=payloads();p[0].items[1].anio_mes="2030-01";assert.throws(()=>Q.buildModel(p),/duplicados/);
});
test("empty authorized source remains unknown, not absent",()=>{
 const p=payloads();p[2]={...p[2],status:"pending_data",validation:{replication:"pending"},items:[],coverage:{source_rows:0,returned_rows:0,has_more:false}};
 const m=Q.buildModel(p);assert.equal(state(m,5,"2030-01"),"unknown");
});
test("calendar gap remains unknown rather than fabricated zero",()=>{
 const p=payloads();p[1].items.splice(1,1);p[1].coverage.source_rows=3;p[1].coverage.returned_rows=3;
 const m=Q.buildModel(p);assert.equal(state(m,1,"2030-02"),"unknown");
});
/* Minimal DOM adapter to exercise the real renderer and year selection without Internet or browser dependencies. */
class Node {
 constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.attributes={};this.listeners={};this.value="";this._text="";}
 appendChild(x){this.children.push(x);return x;}
 set textContent(v){this._text=String(v);this.children=[];}
 get textContent(){return this._text+this.children.map(x=>x.textContent).join(" ");}
 setAttribute(k,v){this.attributes[k]=v;}
 addEventListener(k,v){this.listeners[k]=v;}
 find(tag){return this.tagName===tag?this:this.children.map(x=>x.find(tag)).find(Boolean);}
}
test("renderer produces semantic table, year filter, and undated alert with text nodes",()=>{
 const doc={createElement(tag){return new Node(this,tag);}};
 const host=doc.createElement("section");Q.render(host,Q.buildModel(payloads()));
 assert.ok(host.find("table"));assert.ok(host.find("thead"));assert.ok(host.find("tbody"));
 assert.match(host.textContent,/1 fila\(s\) sin mes asignable/);
 assert.match(host.textContent,/Sin confirmar/);assert.match(host.textContent,/Candidato/);
 const select=host.find("select");assert.equal(select.value,"all");select.value="2030";select.listeners.change();
 assert.ok(host.find("table"));assert.match(host.textContent,/2030-04/);
});
