// Integração HTTP e regras compartilhadas pelo aplicativo.
export const API = 'https://localiza-brasil-backend.onrender.com';
export const IBGE = 'https://servicodados.ibge.gov.br/api/v1/localidades/municipios';

export const normalizar = valor => String(valor ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

const normalizarUF = valor => normalizar(valor)
  .replace(/^(estado (de|do|da) |state of )/, '');

export const ufDoMunicipio = m =>
  m['regiao-imediata']?.['regiao-intermediaria']?.UF ||
  m.microrregiao?.mesorregiao?.UF;

// Confere as duas informações (município e UF); não inventa o código do IBGE.
export function municipioOficial(lista, endereco) {
  const estado = normalizarUF(endereco.region);
  if (!estado || (endereco.isoCountryCode && endereco.isoCountryCode !== 'BR')) return null;
  const nomes = [endereco.city, endereco.subregion].map(normalizar).filter(Boolean);
  for (const nome of nomes) {
    const municipio = lista.find(m => {
      const uf = ufDoMunicipio(m);
      return uf && normalizar(m.nome) === nome &&
        [normalizar(uf.sigla), normalizar(uf.nome)].includes(estado);
    });
    if (municipio) return municipio;
  }
  return null;
}

// Validação de limites geográficos, também usada em edição manual.
export function coordenadasValidas(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) &&
    lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

export function lerNumero(texto) {
  if (!String(texto ?? '').trim()) return NaN;
  return Number(String(texto).trim().replace(',', '.'));
}

// Envia apenas os cinco campos aceitos pelo backend publicado e testado.
export function dadosParaSalvar(d) {
  if (!d || !coordenadasValidas(d.latitude, d.longitude) ||
      !Number.isInteger(d.codigoIBGE) || d.codigoIBGE < 1000000 || d.codigoIBGE > 9999999 ||
      typeof d.estado !== 'string' || !d.estado.trim() ||
      typeof d.municipio !== 'string' || !d.municipio.trim()) {
    throw new Error('Confirme as coordenadas e o município no IBGE antes de salvar.');
  }
  const { estado, municipio, codigoIBGE, latitude, longitude } = d;
  return { estado, municipio, codigoIBGE, latitude, longitude };
}

export async function buscarJSON(url, options = {}, tempo = 75000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), tempo);
  try {
    const resp = await fetch(url, { ...options, signal: controller.signal });
    const dados = await resp.json().catch(() => null);
    if (!resp.ok) {
      const mensagem = typeof dados?.erro === 'string' ? dados.erro :
        (resp.status === 401 ? 'Chave de acesso incorreta.' : 'Falha HTTP (' + resp.status + ').');
      throw new Error(mensagem);
    }
    if (dados === null) throw new Error('Resposta inesperada do serviço.');
    return dados;
  } catch (erro) {
    if (erro.name === 'AbortError') {
      throw new Error('O serviço demorou a responder. Se você enviou uma alteração, confira o histórico antes de repetir.');
    }
    throw erro;
  } finally {
    clearTimeout(timer);
  }
}

export async function requisicao(chave, rota, metodo = 'GET', corpo) {
  if (!chave) throw new Error('Informe a API_KEY na aba Configurações.');
  return buscarJSON(API + rota, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'x-api-key': chave },
    ...(corpo ? { body: JSON.stringify(corpo) } : {})
  });
}

// Google Maps URLs: abre o mapa externo em modo satélite, sem Maps SDK ou chave.
export function linkSatelite(latitude, longitude) {
  if (!coordenadasValidas(latitude, longitude)) throw new Error('Detecte ou selecione uma localização.');
  return 'https://www.google.com/maps/@?api=1&map_action=map&center=' +
    encodeURIComponent(latitude + ',' + longitude) + '&zoom=17&basemap=satellite';
}
