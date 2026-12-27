/* Navegación mínima para la página informativa de privacidad. */
(function(){
 var menu=document.getElementById("menu"),button=document.getElementById("abrirMenu");
 if(!menu||!button)return;
 function close(){menu.classList.remove("abierto");button.setAttribute("aria-expanded","false");document.body.style.overflow="";}
 button.addEventListener("click",function(){var open=button.getAttribute("aria-expanded")!=="true";menu.classList.toggle("abierto",open);button.setAttribute("aria-expanded",String(open));document.body.style.overflow=open?"hidden":"";});
 menu.addEventListener("click",function(e){if(e.target.closest("a"))close();});
 document.addEventListener("keydown",function(e){if(e.key==="Escape"){close();button.focus();}});
})();