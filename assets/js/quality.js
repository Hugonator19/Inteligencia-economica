/* Authorized monthly coverage. No credentials, tenant identifiers or client data here. */
(function(root,factory){
 var api=factory();
 if(typeof module==="object"&&module.exports)module.exports=api;
 else root.IEQuality=api;
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 var SOURCES=[
  {id:"calidad_datos",period:"anio_mes",label:"Calidad de ventas"},
  {id:"cobertura_financiera",period:"mes",label:"Cobertura de fuentes"},
  {id:"solicitudes_mensuales",period:"anio_mes_solicitud",label:"Solicitudes"}
 ];
 var STATES={
  complete:{label:"Mes completo",note:"Mes completo según la fuente de ventas; no es conciliación económica."},
  partial:{label:"Parcial",note:"Ventas registradas con cobertura incompleta según la fuente."},
  present:{label:"Presente",note:"Registros incorporados; no confirma la entrega completa."},
  candidate:{label:"Candidato",note:"Presencia documental candidata; sin validación de nómina."},
  absent:{label:"Sin registros",note:"No se identificaron registros en la fuente publicada; no demuestra que no fueran entregados."},
  unknown:{label:"Sin confirmar",note:"No hay evidencia suficiente para evaluar este mes."},
  review:{label:"Revisar",note:"La evidencia mensual es inconsistente; no se afirma cobertura."}
 };
 function month(value){
  if(typeof value!=="string")return null;
  var m=/^(\d{4})-(0[1-9]|1[0-2])(?:-\d{2})?$/.exec(value);
  return m?m[1]+"-"+m[2]:null;
 }
 function monthRange(first,last){
  if(!first||!last||first>last)return [];
  var y=Number(first.slice(0,4)),m=Number(first.slice(5)),out=[];
  while(out.length<1200){
   var key=String(y).padStart(4,"0")+"-"+String(m).padStart(2,"0");
   if(key>last)return out;
   out.push(key);
   if(++m>12){m=1;y++;}
  }
  throw new Error("El periodo de cobertura supera el límite de presentación.");
 }
 function sourceIndex(payload,spec){
  if(!payload||payload.dataset!==spec.id||!payload.coverage||!Array.isArray(payload.items))
   throw new Error("Respuesta de cobertura no reconocida.");
  var coverage=payload.coverage;
  if(payload.status!=="ready"||!payload.validation||payload.validation.replication!=="validated"){
   if(payload.status==="pending_data"&&payload.items.length===0&&coverage.has_more===false)
    return {available:false,map:new Map(),unassigned:0,first:null,last:null,meta:payload,spec:spec};
   throw new Error("La fuente no está validada técnicamente.");
  }
  if(!payload.batch_id||!payload.last_update||!Number.isFinite(Date.parse(payload.last_update))||
     payload.source!=="PostgreSQL local / publicacion_ie."+spec.id||
     coverage.has_more!==false||coverage.source_rows!==payload.items.length||
     coverage.returned_rows!==payload.items.length||!(payload.items.length>0))
   throw new Error("La respuesta no contiene el conjunto completo autorizado.");
  var map=new Map(),unassigned=0;
  payload.items.forEach(function(row){
   if(!row||typeof row!=="object")throw new Error("Registro mensual no reconocido.");
   var key=month(row[spec.period]);
   if(!key){unassigned++;return;}
   if(map.has(key))throw new Error("Hay periodos mensuales duplicados en una fuente.");
   map.set(key,row);
  });
  var keys=Array.from(map.keys()).sort();
  return {available:true,map:map,unassigned:unassigned,first:keys[0]||null,last:keys[keys.length-1]||null,meta:payload,spec:spec};
 }
 function cell(state,detail){return {state:state,detail:detail||STATES[state].note};}
 function flag(row,key,positive){
  if(!row||row[key]!==true&&row[key]!==false)return cell("unknown");
  return cell(row[key]?(positive||"present"):"absent");
 }
 function salesCell(q,f){
  if(!q)return flag(f,"ventas_presentes");
  if(f&&f.ventas_presentes===false)return cell("review");
  var days=q.dias_registrados;
  var detail=Number.isSafeInteger(days)&&days>=0?" Días registrados: "+days+".":"";
  if(q.mes_completo_fuente===true)return cell("complete",STATES.complete.note+detail);
  if(q.mes_completo_fuente===false)return cell("partial",STATES.partial.note+detail);
  return cell("present",STATES.present.note+detail);
 }
 function buildModel(payloads){
  if(!Array.isArray(payloads)||payloads.length!==SOURCES.length)
   throw new Error("No se recibieron todas las fuentes requeridas.");
  var indices=SOURCES.map(function(spec,i){return sourceIndex(payloads[i],spec);});
  var available=indices.filter(function(x){return x.available;});
  if(!available.length)return {months:[],rows:[],sources:indices,lastUpdate:null,batchId:null};
  var firstMeta=available[0].meta;
  if(indices.some(function(x){return x.meta.batch_id!==firstMeta.batch_id||
    x.meta.batch_rows!==firstMeta.batch_rows||x.meta.last_update!==firstMeta.last_update;}))
   throw new Error("Las fuentes pertenecen a lotes diferentes. Vuelve a consultar.");
  var allKeys=indices.reduce(function(acc,x){return acc.concat(Array.from(x.map.keys()));},[]).sort();
  var months=monthRange(allKeys[0],allKeys[allKeys.length-1]);
  var q=indices[0],f=indices[1],s=indices[2];
  var definitions=[
   {name:"Ventas y cuentas",source:"Calidad de ventas + cobertura",get:function(key){return salesCell(q.map.get(key),f.map.get(key));}},
   {name:"Movimientos de caja",source:"Cobertura de fuentes",get:function(key){return flag(f.map.get(key),"caja_presente");}},
   {name:"Documentos de compras y gastos",source:"Cobertura de fuentes",get:function(key){return flag(f.map.get(key),"documentos_presentes");}},
   {name:"Nómina",source:"Cobertura de fuentes · solo presencia",get:function(key){return flag(f.map.get(key),"nomina_candidata_presente","candidate");}},
   {name:"Inventarios",source:"Cobertura de fuentes",get:function(key){return flag(f.map.get(key),"inventario_presente");}},
   {name:"Solicitudes de compra",source:"Solicitudes",get:function(key){
    if(s.map.has(key))return cell("present");
    if(s.available&&s.first&&key>=s.first&&key<=s.last)return cell("absent");
    return cell("unknown");
   }}
  ];
  return {
   months:months,
   rows:definitions.map(function(def){return {name:def.name,source:def.source,cells:months.map(def.get)};}),
   sources:indices,lastUpdate:firstMeta.last_update,batchId:firstMeta.batch_id
  };
 }
 function el(doc,tag,cls,txt){
  var node=doc.createElement(tag);
  if(cls)node.className=cls;
  if(txt!==undefined)node.textContent=txt;
  return node;
 }
 function formatUpdate(value){
  if(!value)return "No disponible";
  return new Intl.DateTimeFormat("es-MX",{dateStyle:"medium",timeStyle:"short",timeZone:"America/Mexico_City"}).format(new Date(value))+" (hora de Ciudad de México)";
 }
 function render(host,model){
  var doc=host.ownerDocument;
  host.textContent="";
  if(!model.months.length){
   host.appendChild(el(doc,"p","sales-pending","No hay periodos mensuales autorizados disponibles."));
   return;
  }
  host.appendChild(el(doc,"p","sales-data-meta","Periodo de la matriz: "+model.months[0]+" a "+model.months[model.months.length-1]+
    " · Actualización del lote: "+formatUpdate(model.lastUpdate)+" · Cobertura parcial."));
  var intro=el(doc,"p","sales-quality-note","La matriz muestra la evidencia incorporada a SQL, no la recepción documental definitiva. Un mes sin registros o sin confirmar debe revisarse con el contador o la empresa.");
  host.appendChild(intro);
  var toolbar=el(doc,"div","quality-toolbar"),label=el(doc,"label","","Año de consulta");
  var filter=el(doc,"select","quality-year");filter.id="qualityYear";label.htmlFor=filter.id;
  var all=el(doc,"option","","Todos los meses");all.value="all";filter.appendChild(all);
  Array.from(new Set(model.months.map(function(x){return x.slice(0,4);}))).forEach(function(y){
   var option=el(doc,"option","",y);option.value=y;filter.appendChild(option);
  });
  toolbar.appendChild(label);toolbar.appendChild(filter);host.appendChild(toolbar);
  var legend=el(doc,"div","quality-legend");
  Object.keys(STATES).forEach(function(state){
   var item=el(doc,"span","quality-cell quality-"+state,STATES[state].label);item.title=STATES[state].note;legend.appendChild(item);
  });
  host.appendChild(legend);
  var wrap=el(doc,"div","quality-scroll");wrap.tabIndex=0;wrap.setAttribute("role","region");wrap.setAttribute("aria-label","Matriz mensual. Desplázate horizontalmente para ver más meses.");
  host.appendChild(wrap);
  function draw(){
   wrap.textContent="";
   var visible=model.months.map(function(m,i){return {month:m,index:i};}).filter(function(x){return filter.value==="all"||x.month.slice(0,4)===filter.value;});
   var table=el(doc,"table","quality-table");
   table.appendChild(el(doc,"caption","quality-table-caption","Cobertura por fuente y mes. Selecciona un año o desplázate horizontalmente."));
   var head=el(doc,"thead"),headRow=el(doc,"tr"),first=el(doc,"th","","Fuente");
   first.scope="col";headRow.appendChild(first);
   visible.forEach(function(x){var th=el(doc,"th","",x.month);th.scope="col";headRow.appendChild(th);});
   head.appendChild(headRow);table.appendChild(head);
   var body=el(doc,"tbody");
   model.rows.forEach(function(row){
    var tr=el(doc,"tr"),th=el(doc,"th","",row.name);th.scope="row";
    th.appendChild(el(doc,"small","quality-source",row.source));tr.appendChild(th);
    visible.forEach(function(x){
     var item=row.cells[x.index],td=el(doc,"td"),mark=el(doc,"span","quality-cell quality-"+item.state,STATES[item.state].label);
     mark.title=item.detail;mark.setAttribute("aria-label",STATES[item.state].label+". "+item.detail);
     td.appendChild(mark);tr.appendChild(td);
    });
    body.appendChild(tr);
   });table.appendChild(body);wrap.appendChild(table);
  }
  filter.value="all";filter.addEventListener("change",draw);draw();
  var detailHeading=el(doc,"h5","","Fuentes y alertas de trazabilidad");host.appendChild(detailHeading);
  var list=el(doc,"ul","quality-sources");
  model.sources.forEach(function(x){
   var c=x.meta.coverage;
   var message=x.spec.label+": "+(x.available?(x.meta.source+" · "+x.meta.items.length+" filas · periodo "+(c.period_start||"no disponible")+" a "+(c.period_end||"no disponible")):"Sin datos autorizados disponibles");
   if(x.unassigned)message+=" · Alerta: "+x.unassigned+" fila(s) sin mes asignable; no se incluyen en las celdas.";
   list.appendChild(el(doc,"li","",message));
  });
  host.appendChild(list);
  host.appendChild(el(doc,"p","sales-data-meta","Proveedores, activos fijos y estados contables: sin fuente mensual específica en la API para evaluar su cobertura. No se presentan como faltantes confirmados. Nómina: únicamente presencia candidata, sin personas, importes ni costo laboral."));
 }
 return {SOURCES:SOURCES,STATES:STATES,buildModel:buildModel,render:render};
});
