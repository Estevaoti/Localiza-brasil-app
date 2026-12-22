import { coordenadasValidas } from './servicos.js';

// Leaflet faz a interação; MapTiler fornece imagens reais e cartografia.
// A chave do backend nunca é repassada ao navegador interno.
export function htmlDoMapa(chave, latitude, longitude) {
  const temPonto = coordenadasValidas(latitude, longitude);
  const centro = temPonto ? [latitude, longitude] : [-15.8, -47.9];
  // JSON seguro para inclusão no HTML: nenhum valor pode encerrar o script.
  const chaveJSON = JSON.stringify(chave).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline' https://cdn.jsdelivr.net; img-src https://api.maptiler.com data:; connect-src https://api.maptiler.com;">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"
 integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="anonymous">
<style>
html,body,#map{height:100%;width:100%;margin:0;background:#20282b}
body{font-family:Arial,sans-serif}
#controls{position:absolute;z-index:1000;top:10px;right:10px;display:flex;gap:5px;padding:4px;border-radius:10px;background:rgba(15,20,23,.94)}
button{font:600 13px Arial;border:0;padding:10px 12px;border-radius:7px;background:#293137;color:white;cursor:pointer}
button.active{background:#e3f3ff;color:#152731}
#center{position:absolute;z-index:1000;right:10px;top:65px;background:#151d23;color:white}
#status{position:absolute;z-index:1000;left:12px;right:12px;top:110px;background:#1b2228;color:white;padding:12px;border-radius:8px;text-align:center;font-size:13px}
#logo{position:absolute;z-index:1000;bottom:22px;left:5px;background:rgba(255,255,255,.92);border-radius:3px;padding:3px;line-height:0}
#logo img{width:72px;height:auto}
.leaflet-control-attribution{font-size:9px!important}
</style></head><body>
<div id="map" aria-label="Mapa interativo"></div>
<div id="controls"><button id="sat" class="active" aria-pressed="true">Satélite</button><button id="street" aria-pressed="false">Comum</button></div>
<button id="center" aria-label="Centralizar mapa">Centralizar</button>
<div id="status">Carregando mapa...</div>
<a id="logo" href="https://www.maptiler.com/"><img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler"></a>
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"
 integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin="anonymous"></script>
<script>
const status = document.getElementById('status');
function mensagem(t) { status.textContent = t; status.style.display = t ? 'block' : 'none'; }
document.addEventListener('click', function(e) {
 const a=e.target.closest('a');
 if(a && a.getAttribute('href') && a.getAttribute('href').startsWith('https://')) {
   e.preventDefault();
   if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({tipo:'credito', url:a.href}));
 }
});
if(typeof L==='undefined'){
 mensagem('O mapa não carregou. Confira a internet e toque em Recarregar mapa no aplicativo.');
} else {
 const key=encodeURIComponent(${chaveJSON});
 const centro=${JSON.stringify(centro)};
 const zoom=${temPonto ? 16 : 4};
 const map=L.map('map',{minZoom:2,maxZoom:19,attributionControl:true}).setView(centro,zoom);
 map.attributionControl.setPrefix(false);
 const credit='&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> | &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
 // Reaproveita o mesmo mapa e seu zoom ao alternar as camadas.
 const layers={
 sat:L.tileLayer('https://api.maptiler.com/maps/satellite-v4/256/{z}/{x}/{y}.png?key='+key,{attribution:credit,maxZoom:19}),
 street:L.tileLayer('https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key='+key,{attribution:credit,maxZoom:19})
 };
 let active;
 function trocar(modo){
   if(active===layers[modo])return;
   if(active)map.removeLayer(active);
   active=layers[modo];
   mensagem('Carregando mapa...');
   active.addTo(map);
   ['sat','street'].forEach(id=>{
     document.getElementById(id).classList.toggle('active',id===modo);
     document.getElementById(id).setAttribute('aria-pressed',String(id===modo));
   });
 }
 Object.values(layers).forEach(layer=>{
   layer.on('tileload',()=>{if(layer===active) mensagem('');});
   layer.on('tileerror',()=>{if(layer===active) mensagem('Falha ao carregar imagens. Confira a internet, a chave MapTiler e o limite do plano.');});
 });
 if(${temPonto})L.circleMarker(centro,{radius:9,color:'white',weight:3,fillColor:'#38bdf8',fillOpacity:1}).addTo(map);
 document.getElementById('sat').onclick=()=>trocar('sat');
 document.getElementById('street').onclick=()=>trocar('street');
 document.getElementById('center').onclick=()=>map.setView(centro,zoom);
 trocar('sat');
 setTimeout(()=>map.invalidateSize(),200);
}
</script></body></html>`;
}

