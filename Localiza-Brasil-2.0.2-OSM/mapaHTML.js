import { coordenadasValidas } from './servicos.js';

// Cartografia OpenStreetMap: tiles públicos, créditos visíveis e sem chave.
// Sem ponto GPS, exibe a visão geral do Brasil; não cria um marcador fictício.
export function htmlDoMapa(latitude, longitude) {
  const temPonto = coordenadasValidas(latitude, longitude);
  const centro = temPonto ? [latitude, longitude] : [-15.8, -47.9];
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline' https://cdn.jsdelivr.net; img-src https://tile.openstreetmap.org https://cdn.jsdelivr.net data:; connect-src https://tile.openstreetmap.org;">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"
 integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="anonymous">
<style>
html,body,#map{height:100%;width:100%;margin:0;background:#191919}
body{font-family:Arial,sans-serif}
button{font:600 13px Arial;border:0;padding:10px 12px;border-radius:7px;background:#151515;color:white;cursor:pointer}
#center{position:absolute;z-index:1000;right:10px;top:10px;box-shadow:0 2px 5px #0005}
#status{position:absolute;z-index:1000;left:12px;right:12px;top:65px;background:#202020;color:white;padding:12px;border-radius:8px;text-align:center;font-size:13px}
.leaflet-control-attribution{font-size:10px!important;background:#fff!important;color:#111!important}
.leaflet-control-attribution a{color:#111111!important;text-decoration:underline}
</style></head><body>
<div id="map" aria-label="Mapa interativo do OpenStreetMap"></div>
<button id="center" aria-label="Centralizar mapa">Centralizar</button>
<div id="status">Carregando mapa...</div>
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
 mensagem('O mapa não carregou. Confira a internet e toque em Recarregar mapa.');
} else {
 const centro=${JSON.stringify(centro)};
 const zoom=${temPonto ? 16 : 4};
 const map=L.map('map',{minZoom:2,maxZoom:19,attributionControl:true}).setView(centro,zoom);
 map.attributionControl.setPrefix(false);
 const credit='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> | <a href="https://www.openstreetmap.org/fixthemap">Reportar erro</a>';
 // Requisições apenas dos tiles da região visualizada; sem prefetch ou modo offline.
 const camada=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   attribution:credit,maxZoom:19,maxNativeZoom:19,updateWhenIdle:true,keepBuffer:1,noWrap:true
 });
 let temImagem=false;
 camada.on('loading',()=>{temImagem=false;mensagem('Carregando mapa...');});
 camada.on('tileload',()=>{temImagem=true;mensagem('');});
 camada.on('tileerror',()=>{if(!temImagem)mensagem('Falha ao carregar o mapa. Verifique a internet e tente recarregar.');});
 camada.addTo(map);
 if(${temPonto})L.circleMarker(centro,{radius:9,color:'#111111',weight:3,fillColor:'#ffffff',fillOpacity:1}).addTo(map);
 document.getElementById('center').onclick=()=>map.setView(centro,zoom);
 setTimeout(()=>map.invalidateSize(),200);
}
</script></body></html>`;
}
