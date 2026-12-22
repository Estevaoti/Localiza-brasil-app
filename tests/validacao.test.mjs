import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
  API, municipioOficial, dadosParaSalvar, coordenadasValidas, lerNumero, requisicao, linkSatelite
} from '../servicos.js';
import { htmlDoMapa } from '../mapaHTML.js';

const cidades = [
  { id: 2602902, nome: 'Cabo de Santo Agostinho', 'regiao-imediata': {
    'regiao-intermediaria': { UF: { sigla: 'PE', nome: 'Pernambuco' } }
  }},
  { id: 2611606, nome: 'Recife', microrregiao: { mesorregiao: { UF: { nome: 'Pernambuco', sigla: 'PE' } } } }
];
const registro = {
  estado: 'Pernambuco', municipio: 'Recife', codigoIBGE: 2611606,
  latitude: -8.0476, longitude: -34.877
};

test('Confirma o município pelo nome e pela unidade federativa do IBGE', () => {
  assert.equal(municipioOficial(cidades, { city: 'Cabo de Santo Agostinho', region: 'PE', isoCountryCode: 'BR' }).id, 2602902);
  assert.equal(municipioOficial(cidades, { city: 'Bairro', subregion: 'Recife', region: 'Estado de Pernambuco' }).id, 2611606);
  assert.equal(municipioOficial(cidades, { city: 'Recife', region: 'PB' }), null);
  assert.equal(municipioOficial(cidades, { city: 'Recife', region: 'PE', isoCountryCode: 'US' }), null);
});

test('Valida coordenadas e envia somente os cinco campos aceitos pelo servidor', () => {
  assert.equal(coordenadasValidas(-90, 180), true);
  assert.equal(coordenadasValidas(-91, 180), false);
  assert.equal(lerNumero('-8,0476'), -8.0476);
  assert.ok(Number.isNaN(lerNumero('')));
  assert.deepEqual(dadosParaSalvar({ ...registro, nome: 'Extra', rua: 'Rua exemplo', precisao: 18 }), registro);
  assert.throws(() => dadosParaSalvar({ ...registro, codigoIBGE: undefined }));
  assert.throws(() => dadosParaSalvar({ ...registro, longitude: 181 }));
});

test('Monta POST, GET, PUT e DELETE corretamente, usando a chave só no cabeçalho', async () => {
  const original = globalThis.fetch;
  const chamadas = [];
  globalThis.fetch = async (url, options) => {
    chamadas.push({ url, ...options });
    return new Response(JSON.stringify(options.method === 'GET' ? [registro] : registro), { status: options.method === 'POST' ? 201 : 200 });
  };
  try {
    await requisicao('chave-teste', '/registros', 'POST', registro);
    await requisicao('chave-teste', '/registros');
    await requisicao('chave-teste', '/registros/id-teste', 'PUT', registro);
    await requisicao('chave-teste', '/registros/id-teste', 'DELETE');
    assert.deepEqual(chamadas.map(x => x.method), ['POST', 'GET', 'PUT', 'DELETE']);
    assert.equal(chamadas[0].url, API + '/registros');
    assert.equal(chamadas[2].url, API + '/registros/id-teste');
    assert.equal(chamadas[1].body, undefined);
    assert.equal(chamadas[3].body, undefined);
    assert.equal(chamadas[0].headers['x-api-key'], 'chave-teste');
    assert.deepEqual(JSON.parse(chamadas[2].body), registro);
    await assert.rejects(requisicao('', '/registros'), /API_KEY/);
    globalThis.fetch = async () => new Response(JSON.stringify({ erro: 'Acesso não autorizado' }), { status: 401 });
    await assert.rejects(requisicao('errada', '/registros'), /Acesso não autorizado/);
  } finally { globalThis.fetch = original; }
});

test('Mapa interno usa OpenStreetMap, créditos, pontos e zoom sem chave de API', () => {
  const html = htmlDoMapa(-8.0476, -34.877);
  assert.ok(html.includes('https://tile.openstreetmap.org/{z}/{x}/{y}.png'));
  assert.ok(html.includes('const centro=[-8.0476,-34.877]'));
  assert.ok(html.includes('if(true)L.circleMarker'));
  assert.ok(html.includes('OpenStreetMap contributors'));
  assert.ok(html.includes('www.openstreetmap.org/fixthemap'));
  assert.ok(htmlDoMapa(undefined,undefined).includes('if(false)L.circleMarker'));
  assert.ok(!html.includes('maptiler') && !html.includes('?key='));
  const codigo = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(codigo));

  // Executa o JS do mapa contra um Leaflet simulado: confere montagem dos tiles,
  // centralização, marcador e status visual sem depender de internet.
  const calls = [];
  const status = { style: {} }, center = {};
  const mapa = {
    setView: (coords, zoom) => { calls.push(['view', Array.from(coords), zoom]); return mapa; },
    attributionControl: { setPrefix() {} }, invalidateSize() {}
  };
  const camada = { on(ev, cb) { calls.push(['event', ev]); this[ev] = cb; return this; },
    addTo(m) { calls.push(['layer', m===mapa]); this.loading(); this.tileload(); return this; } };
  const document = { getElementById(id) { return id==='status' ? status : center; }, addEventListener() {} };
  const L = {
    map() { return mapa; },
    tileLayer(url,opts) { calls.push(['tiles',url,opts.attribution]); return camada; },
    circleMarker(coords) { calls.push(['marker',Array.from(coords)]); return { addTo() {} }; }
  };
  vm.runInNewContext(codigo,{document,L,setTimeout:(cb)=>cb()});
  assert.deepEqual(calls[0],['view',[-8.0476,-34.877],16]);
  assert.equal(calls.find(c=>c[0]==='tiles')[1],'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
  assert.ok(calls.some(c=>c[0]==='marker'));
  assert.equal(status.style.display,'none');
  assert.equal(typeof center.onclick,'function');
  center.onclick();
  assert.deepEqual(calls.at(-1),['view',[-8.0476,-34.877],16]);
});

test('Satélite externo usa URL oficial com centro, zoom, basemap e sem chave', () => {
  const u = new URL(linkSatelite(-8.0476,-34.877));
  assert.equal(u.origin,'https://www.google.com');
  assert.equal(u.pathname,'/maps/@');
  assert.equal(u.searchParams.get('api'),'1');
  assert.equal(u.searchParams.get('map_action'),'map');
  assert.equal(u.searchParams.get('center'),'-8.0476,-34.877');
  assert.equal(u.searchParams.get('zoom'),'17');
  assert.equal(u.searchParams.get('basemap'),'satellite');
  assert.equal(u.searchParams.has('key'),false);
  assert.throws(()=>linkSatelite(undefined,-34.877));
});
