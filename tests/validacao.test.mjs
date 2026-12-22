import test from 'node:test';
import assert from 'node:assert/strict';
import {
  API, municipioOficial, dadosParaSalvar, coordenadasValidas, lerNumero, requisicao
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

test('HTML do mapa usa cartografia real, duas camadas, marcador quando há GPS e créditos', () => {
  const html = htmlDoMapa('chave-teste', -8.0476, -34.877);
  assert.match(html, /maps\/satellite-v4\/256/);
  assert.match(html, /maps\/streets-v4\/256/);
  assert.match(html, /const centro=\[-8\.0476,-34\.877\]/);
  assert.match(html, /if\(true\)L\.circleMarker/);
  assert.match(html, /resources\/logo\.svg/);
  assert.match(html, /OpenStreetMap/);
  assert.match(htmlDoMapa('x', undefined, undefined), /if\(false\)L\.circleMarker/);
  const estranho = htmlDoMapa('</script><script>injetado', -8.04, -34.88);
  assert.ok(!estranho.includes('</script><script>injetado'));
  // Confere a sintaxe JS do código que roda dentro da WebView, sem acesso externo.
  const codigo = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(codigo));
});
