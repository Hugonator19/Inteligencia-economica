/* Demo IE: navegación, gráficas con escala y detalle accesible. */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
var views=["overview","sales","products","operations","findings"];
var titles={overview:"Resumen ejecutivo",sales:"Actividad comercial",products:"Productos y demanda",operations:"Operación",findings:"Hallazgos IE"};
function show(name){
 views.forEach(function(view){$("view-"+view).classList.toggle("active",view===name);});
 document.querySelectorAll("[data-view]").forEach(function(button){button.classList.toggle("active",button.dataset.view===name);});
 $("viewTitle").textContent=titles[name]||titles.overview;
 $("sidebar").classList.remove("open");$("mobileMenu").setAttribute("aria-expanded","false");
 window.scrollTo({top:0,behavior:reduce?"auto":"smooth"});
}
document.querySelectorAll("[data-view],[data-goto]").forEach(function(button){button.addEventListener("click",function(){show(button.dataset.view||button.dataset.goto);});});
$("mobileMenu").addEventListener("click",function(){
 var open=!$("sidebar").classList.contains("open");
 $("sidebar").classList.toggle("open",open);$("mobileMenu").setAttribute("aria-expanded",open?"true":"false");
});
$("exitDemo").addEventListener("click",function(){location.href="./index.html";});

var weeks=["S1","S2","S3","S4"];
var series={revenue:[186,201,214,241],orders:[720,784,821,959]};
function chart(host,values,metric,detail){
 if(!host)return;
 var w=Math.max(host.clientWidth,300),h=240,p=54,bottom=36,max=Math.max.apply(null,values)*1.18;
 var x=function(i){return p+i*(w-2*p)/(values.length-1);};
 var y=function(v){return h-bottom-v/max*(h-66);};
 var path=values.map(function(v,i){return(i?"L":"M")+x(i)+" "+y(v);}).join(" ");
 var unit=metric==="revenue"?" mil MXN":" operaciones";
 var axis="",dots="",labels="";
 [0,.5,1].forEach(function(f){
  var yy= h-bottom-f*(h-66),value=max*f;
  axis+='<line x1="'+p+'" y1="'+yy+'" x2="'+(w-p)+'" y2="'+yy+'" class="chart-gridline"/>';
  axis+='<text x="'+(p-9)+'" y="'+(yy+4)+'" text-anchor="end" class="chart-axis-label">'+(metric==="revenue"?"$"+Math.round(value)+"k":Math.round(value))+'</text>';
 });
 values.forEach(function(value,i){
  var amount=metric==="revenue"?"$"+value+" mil MXN":value+" operaciones";
  dots+='<circle cx="'+x(i)+'" cy="'+y(value)+'" r="22" class="chart-hit" data-index="'+i+'" tabindex="0" role="button" aria-label="'+weeks[i]+": "+amount+'"/>';
  dots+='<circle cx="'+x(i)+'" cy="'+y(value)+'" r="5" class="chart-dot"/>';
  labels+='<text x="'+x(i)+'" y="'+(y(value)-13)+'" text-anchor="middle" class="chart-value-label">'+(metric==="revenue"?"$"+value+"k":value)+'</text>';
  labels+='<text x="'+x(i)+'" y="'+(h-8)+'" text-anchor="middle" class="chart-axis-label">'+weeks[i]+'</text>';
 });
 host.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="group" aria-label="Gráfica de '+(metric==="revenue"?"ingresos en miles de pesos":"operaciones")+' por semana. Toca un punto para consultar el detalle.">'+axis+'<path d="'+path+'" class="chart-line"/>'+dots+labels+'</svg>';
 if(detail)detail.textContent="Selecciona un punto de la gráfica para consultar el valor.";
 host.querySelectorAll("[data-index]").forEach(function(point){
  function select(){var i=Number(point.dataset.index);detail.textContent=weeks[i]+" · "+(metric==="revenue"?"$"+values[i]+" mil MXN":values[i]+" operaciones");}
  point.addEventListener("click",select);
  point.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();select();}});
 });
}
function draw(){
 var metric=$("chartMetric").value;
 chart($("mainChart"),series[metric],metric,$("mainChartDetail"));
 chart($("salesChart"),series.revenue,"revenue",$("salesChartDetail"));
}
$("chartMetric").addEventListener("change",draw);draw();window.addEventListener("resize",draw);

/* Indicadores ilustrativos: se identifican siempre como ficticios. */
document.querySelectorAll(".spark").forEach(function(element){
 var values=element.dataset.values.split(",").map(Number),w=180,h=28,max=Math.max.apply(null,values);
 var d=values.map(function(value,i){return(i?"L":"M")+(i*180/(values.length-1))+" "+(h-value/max*24+2);}).join(" ");
 element.innerHTML='<svg viewBox="0 0 180 28" preserveAspectRatio="none" aria-hidden="true"><path d="'+d+'" fill="none" stroke="#65cbb9" stroke-width="2" stroke-linecap="round"/></svg>';
});
var names=["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"],day=[52,64,71,75,91,100,48];
$("weekday").innerHTML=names.map(function(name,i){return'<div><b>'+day[i]+'</b><i style="--h:'+day[i]+'%"></i><span>'+name.slice(0,3)+'</span></div>';}).join("");

var products=[["Latte clásico","1,284","$128,400","100"],["Cappuccino","986","$98,600","77"],["Americano","842","$67,360","66"],["Pan de masa madre","614","$49,120","48"],["Cold brew","502","$55,220","39"]];
$("productsTable").innerHTML='<div class="data-row head"><span>Producto</span><span>Operaciones</span><span>Ingresos</span><span>Índice vs. líder</span></div>'+products.map(function(product){return'<div class="data-row"><strong>'+product[0]+'</strong><span>'+product[1]+'</span><span>'+product[2]+'</span><span class="bar-track"><i style="--w:'+product[3]+'%"></i></span></div>';}).join("");
})();