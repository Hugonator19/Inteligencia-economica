/* Portada: los puntos sueltos del símbolo se ordenan en la curva cuando se conecta su fuente. */
(function(){
var cv=document.getElementById("lienzo"),host=document.getElementById("fuentes"),lec=document.getElementById("lectura");
if(!cv||!host||!lec)return;
var x=cv.getContext("2d");if(!x)return;
var F=[["ventas","Ventas","cuánto vendes y cuándo"],["compras","Compras","a quién le compras y cuánto"],["inventario","Inventario","qué falta reponer"],["gastos","Gastos","en qué se va el dinero"],["nomina","Nómina","cuánto pesa el equipo en tus costos"]];
var on=[false,false,false,false,false],av=[0,0,0,0,0],ult=-1,quieto=matchMedia("(prefers-reduced-motion:reduce)").matches;
/* Curva del símbolo de IE, en proporción al lienzo */
var C=[[.05,.86,.24,.86,.32,.42,.47,.42],[.47,.42,.57,.42,.59,.54,.69,.54],[.69,.54,.81,.54,.86,.32,.93,.14]],T=[];
C.forEach(function(c){for(var i=0;i<60;i++){var t=i/60,u=1-t;T.push([u*u*u*c[0]+3*u*u*t*c[2]+3*u*t*t*c[4]+t*t*t*c[6],u*u*u*c[1]+3*u*u*t*c[3]+3*u*t*t*c[5]+t*t*t*c[7]])}});T.push([.93,.14]);
var s=7;function az(){s=(s*16807)%2147483647;return s/2147483647}
var P=[];for(var i=0;i<170;i++){var f=i%5;P.push({f:f,hx:.02+az()*.96,hy:.03+az()*.94,k:(f+az())/5,r:1.6+az()*3.4,d:az()*.5,x:0,y:0,ox:0,oy:0})}
var W=0,H=0,m=null,vivo=false,vis=true,am=0;
function pt(k){var a=Math.min(k,.9999)*(T.length-1),i=a|0,b=a-i;return[T[i][0]+(T[i+1][0]-T[i][0])*b,T[i][1]+(T[i+1][1]-T[i][1])*b]}
function mide(){var d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);despierta()}
function suave(t){return t<0?0:t>1?1:t*t*(3-2*t)}
function cuadro(){
 var mueve=false,g=Math.max(8,W*.022),todo=on.every(Boolean);
 for(var i=0;i<5;i++){var q=on[i]?1:0,dv=q-av[i];if(Math.abs(dv)>.002){av[i]=quieto?q:av[i]+Math.sign(dv)*Math.min(Math.abs(dv),.018);mueve=true}else av[i]=q}
 var da=(todo?1:0)-am;if(Math.abs(da)>.01){am=quieto?(todo?1:0):am+da*.09;mueve=true}else am=todo?1:0;
 x.clearRect(0,0,W,H);x.lineCap="round";x.lineJoin="round";
 /* guía tenue del recorrido completo */
 x.strokeStyle="#1d2f3f";x.lineWidth=g;x.beginPath();T.forEach(function(p,i){x[i?"lineTo":"moveTo"](p[0]*W,p[1]*H)});x.stroke();
 /* tramo de cada fuente conectada */
 x.strokeStyle="#17b8a6";
 for(i=0;i<5;i++){var a=suave((av[i]-.45)/.55);if(a<=0)continue;x.beginPath();for(var j=0;j<=24;j++){var p=pt((i+a*j/24)/5);x[j?"lineTo":"moveTo"](p[0]*W,p[1]*H)}x.stroke()}
 P.forEach(function(p){
  var e=suave((av[p.f]-p.d*.5)/.55),c=pt(p.k),tx=p.hx+(c[0]-p.hx)*e,ty=p.hy+(c[1]-p.hy)*e,rx=0,ry=0;
  if(m&&e<1){var dx=tx*W-m[0],dy=ty*H-m[1],q=Math.hypot(dx,dy)||1,R=95;if(q<R){var z=(1-q/R)*34*(1-e);rx=dx/q*z;ry=dy/q*z}}
  p.ox+=(rx-p.ox)*.16;p.oy+=(ry-p.oy)*.16;if(Math.abs(rx-p.ox)+Math.abs(ry-p.oy)>.2)mueve=true;
  if(e>=.995)return;
  x.globalAlpha=1-Math.max(0,e-.75)*3.6;x.fillStyle="#ecdfc8";x.beginPath();x.arc(tx*W+p.ox,ty*H+p.oy,p.r,0,7);x.fill();x.globalAlpha=1});
 /* el punto de decisión: apagado hasta que hay con qué decidir */
 var o=T[T.length-1],r=g*1.45;
 x.fillStyle="#1d2f3f";x.beginPath();x.arc(o[0]*W,o[1]*H,r,0,7);x.fill();
 if(am>0){x.fillStyle="#e6a84d";x.beginPath();x.arc(o[0]*W,o[1]*H,r*am,0,7);x.fill()}
 if(mueve&&vis)requestAnimationFrame(cuadro);else vivo=false}
function despierta(){if(!vivo){vivo=true;requestAnimationFrame(cuadro)}}
function lista(a){return a.length<2?a.join(""):a.slice(0,-1).join(", ")+" y "+a[a.length-1]}
function lee(){
 var hay=on.filter(Boolean).length,fu=F.filter(function(f,i){return!on[i]}).map(function(f){return f[1].toLowerCase()});
 if(!hay)return"Cada punto es un registro suelto. Mientras no se junten, no cuentan nada.";
 if(hay===5)return"Las cinco fuentes están conectadas. Ya pueden analizarse en conjunto; cada resultado conserva su evidencia y sus límites.";
 var i=ult>=0&&on[ult]?ult:on.indexOf(true),t="Con "+F[i][1].toLowerCase()+" ya se puede revisar "+F[i][2]+". ";
 return t+"Para una lectura completa faltan "+lista(fu)+". No damos por calculada la utilidad hasta conciliar inventario, compras y egresos."
}
F.forEach(function(f,i){var b=document.createElement("button");b.type="button";b.textContent=f[1];b.setAttribute("aria-pressed","false");
 b.addEventListener("click",function(){clearTimeout(auto);pon(i,!on[i])});host.appendChild(b)});
function pon(i,v){on[i]=v;ult=v?i:ult;host.children[i].setAttribute("aria-pressed",v);lec.textContent=lee();despierta()}
lec.textContent=lee();
/* arranca con dos fuentes conectadas; el resto lo hace quien visita */
var auto=setTimeout(function(){pon(0,true);auto=setTimeout(function(){pon(1,true)},quieto?0:900)},quieto?0:700);
cv.addEventListener("pointermove",function(e){var b=cv.getBoundingClientRect();m=[e.clientX-b.left,e.clientY-b.top];if(!quieto)despierta()});
["pointerleave","pointercancel"].forEach(function(n){cv.addEventListener(n,function(){m=null;despierta()})});
if(window.ResizeObserver)new ResizeObserver(mide).observe(cv);else{window.addEventListener("resize",mide);mide()}
if(window.IntersectionObserver)new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)despierta()}).observe(cv);
})();
