import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Image, Linking, Modal, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, TextInput, View
} from 'react-native';
import { DarkTheme, NavigationContainer, useFocusEffect, useIsFocused } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import * as Clipboard from 'expo-clipboard';
import * as SecureStore from 'expo-secure-store';
import MapaInterativo from './MapaInterativo';
import {
  IBGE, buscarJSON, coordenadasValidas, dadosParaSalvar, lerNumero,
  municipioOficial, normalizar, requisicao, ufDoMunicipio
} from './servicos';

const Tab = createBottomTabNavigator();
const Contexto = createContext(null);
const useApp = () => useContext(Contexto);
const C = {
  bg: '#0c1014', card: '#151b22', text: '#f0f4f8', muted: '#a0aeba',
  line: '#2a353f', blue: '#79c5fc', primary: '#246594',
  danger: '#883b41', notice: '#f6c778'
};

const coord = d => `${Number(d.latitude).toFixed(6)}, ${Number(d.longitude).toFixed(6)}`;
const endereco = d => [d.rua, d.numero, d.bairro].filter(Boolean).join(', ') || 'Rua e bairro não disponíveis';
const linkLocal = d => 'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent(d.latitude + ',' + d.longitude);
const erroAlerta = e => Alert.alert('Atenção', e.message || 'Não foi possível concluir. Tente novamente.');

// GPS e geocodificação são executados com permissão, apenas em primeiro plano.
async function garantirPermissao() {
  const p = await Location.requestForegroundPermissionsAsync();
  if (p.status !== 'granted') throw new Error('Permita o acesso à localização nas configurações do celular.');
}

async function capturarGPS() {
  await garantirPermissao();
  if (!(await Location.hasServicesEnabledAsync())) throw new Error('Ative a localização (GPS) do aparelho.');
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude, precisao: pos.coords.accuracy };
}

async function enderecoDoPonto(ponto) {
  await garantirPermissao();
  const [a] = await Location.reverseGeocodeAsync({
    latitude: ponto.latitude, longitude: ponto.longitude
  });
  if (!a) throw new Error('O endereço não foi identificado pelo aparelho.');
  return a;
}

function detalhesEndereco(a) {
  return { rua: a.street || '', numero: a.streetNumber || '', bairro: a.district || '' };
}

function Botao({ label, icon, onPress, disabled, secundario, perigo }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    disabled={disabled} style={({ pressed }) => [
      s.botao, secundario && s.secundario, perigo && s.perigo,
      disabled && s.inativo, pressed && s.pressionado
    ]}>
    {icon && <Icon name={icon} size={20} color={secundario ? C.blue : C.text}/>}
    <Text style={[s.botaoTexto, secundario && { color: C.blue }]}>{label}</Text>
  </Pressable>;
}

function Campo({ label, ...props }) {
  return <View style={s.campoWrap}>
    <Text style={s.label}>{label}</Text>
    <TextInput {...props} placeholderTextColor="#8794a1" style={s.campo}/>
  </View>;
}

async function abrirMapa(d) {
  if (!d || !coordenadasValidas(d.latitude, d.longitude)) return Alert.alert('Detecte ou selecione uma localização.');
  try { await Linking.openURL(linkLocal(d)); } catch (e) { erroAlerta(e); }
}

// Copia informações de localização e um link clicável, sem compartilhar automaticamente.
async function copiarLocalizacao(d) {
  try {
    await Clipboard.setStringAsync([
      [d.municipio, d.estado].filter(Boolean).join(' - '),
      endereco(d), coord(d), linkLocal(d)
    ].filter(Boolean).join('\n'));
    Alert.alert('Localização copiada', 'Endereço disponível, coordenadas e link copiados.');
  } catch (e) { erroAlerta(e); }
}

function Informacoes({ dados, heading }) {
  const direcao = heading == null ? '' :
    ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(heading / 45) % 8];
  return <View style={s.card}>
    <View style={s.linha}>
      <Icon name="map-marker-radius-outline" color={C.blue} size={29}/>
      <View style={s.col}>
        <Text style={s.h2}>{dados.municipio || 'Localização detectada'}</Text>
        <Text style={s.sub}>{dados.estado || 'Estado não confirmado'}</Text>
      </View>
    </View>
    <Text style={s.sub}>{endereco(dados)}</Text>
    <View style={s.divisor}/>
    <View style={s.linha}>
      <View style={s.col}>
        <Text style={s.label}>Código oficial do IBGE</Text>
        <Text style={s.codigo}>{dados.codigoIBGE || 'Não confirmado'}</Text>
      </View>
      <Icon name={dados.codigoIBGE ? 'check-decagram' : 'alert-circle-outline'}
        size={25} color={dados.codigoIBGE ? '#82d7aa' : C.notice}/>
    </View>
    <View style={s.linha}>
      <View style={s.col}><Text style={s.label}>Latitude</Text><Text selectable style={s.valor}>{Number(dados.latitude).toFixed(6)}</Text></View>
      <View style={s.col}><Text style={s.label}>Longitude</Text><Text selectable style={s.valor}>{Number(dados.longitude).toFixed(6)}</Text></View>
    </View>
    {Number.isFinite(dados.precisao) && <Text style={s.label}>Precisão estimada do GPS: {Math.round(dados.precisao)} m</Text>}
    {heading !== undefined && <View style={s.bussola}>
      <Icon name="compass-outline" size={40} color={C.blue}
        style={{ transform: [{ rotate: (heading == null ? 0 : -heading) + 'deg' }] }}/>
      <View style={s.col}>
        <Text style={s.label}>Bússola digital</Text>
        <Text style={s.valor}>{heading == null ? 'Sensor indisponível / aguardando' : direcao + ' · ' + Math.round(heading) + '°'}</Text>
      </View>
    </View>}
  </View>;
}

function Inicio({ navigation }) {
  const { dados, localizar, busy, mensagem, saved, salvar, saving, chaveMapa } = useApp();
  const [heading, setHeading] = useState(null);
  const focada = useIsFocused();
  // Não mantém o sensor de bússola ligado fora desta aba.
  useFocusEffect(useCallback(() => {
    let ativo = true;
    let inscricao;
    setHeading(null);
    if (dados) {
      Location.watchHeadingAsync(h => {
        const valor = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        if (ativo) setHeading(h.accuracy > 0 && Number.isFinite(valor) && valor >= 0 ? valor : null);
      }).then(x => { if (ativo) inscricao = x; else x.remove(); })
        .catch(() => { if (ativo) setHeading(null); });
    }
    return () => { ativo = false; inscricao?.remove(); };
  }, [!!dados]));

  return <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
    <View style={s.tituloLinha}>
      <View style={s.col}><Text style={s.titulo}>Sua localização</Text>
        <Text style={s.sub}>GPS e dados oficiais do IBGE</Text></View>
      <Icon name="crosshairs-gps" color={C.blue} size={30}/>
    </View>
    {focada && <MapaInterativo chaveMapa={chaveMapa} ponto={dados}
      onConfig={() => navigation.navigate('Configurações')} altura={300}/>}
    <Botao label={busy ? 'Detectando localização...' : 'Detectar localização'}
      icon="crosshairs-gps" onPress={localizar} disabled={busy || saving}/>
    {busy && <ActivityIndicator color={C.blue}/>}
    {!!mensagem && <Text style={s.aviso}>{mensagem}</Text>}
    {dados ? <>
      <Informacoes dados={dados} heading={heading}/>
      <Botao label={saving ? 'Salvando...' : saved ? 'Registro salvo' : 'Salvar localização'}
        icon="content-save-outline" onPress={salvar} disabled={!dados.codigoIBGE || busy || saving || saved}/>
      <View style={s.linha}>
        <View style={s.col}><Botao secundario label="Copiar localização" icon="content-copy" onPress={() => copiarLocalizacao(dados)}/></View>
        <View style={s.col}><Botao secundario label="Google Maps" icon="open-in-new" onPress={() => abrirMapa(dados)}/></View>
      </View>
    </> : <View style={s.card}><Text style={s.sub}>Autorize a localização para encontrar o município, consultar o código IBGE e guardar o registro.</Text></View>}
    <Botao secundario label="Meus registros" icon="format-list-bulleted" onPress={() => navigation.navigate('Registros')}/>
  </ScrollView>;
}

function Registros({ navigation }) {
  const { chave, ready, setMapaRegistro, consultarPonto } = useApp();
  const [lista, setLista] = useState([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState('');
  const [editar, setEditar] = useState(null);
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [preview, setPreview] = useState(null);
  const [consultando, setConsultando] = useState(false);
  const [operando, setOperando] = useState(false);
  const cacheReq = useRef(0);

  const carregar = useCallback(async () => {
    if (!ready) return;
    const id = ++cacheReq.current;
    setLoading(true); setErro('');
    try {
      const r = await requisicao(chave, '/registros');
      if (!Array.isArray(r)) throw new Error('Resposta inesperada do servidor.');
      if (id === cacheReq.current) setLista(r);
    } catch (e) {
      if (id === cacheReq.current) { setLista([]); setErro(e.message); }
    } finally { if (id === cacheReq.current) setLoading(false); }
  }, [chave, ready]);

  // GET atualizado sempre que a aba Registros recebe foco.
  useFocusEffect(useCallback(() => {
    carregar();
    return () => { cacheReq.current++; };
  }, [carregar]));

  const filtrados = lista.filter(d =>
    normalizar([d.municipio, d.estado, d.codigoIBGE, d.latitude, d.longitude].join(' ')).includes(normalizar(busca))
  );

  function abrirEdicao(item) {
    setEditar(item); setLat(String(item.latitude)); setLon(String(item.longitude)); setPreview(null);
  }
  function cancelarEdicao() {
    if (!operando && !consultando) { setEditar(null); setPreview(null); }
  }

  // Editar pode usar coordenadas manuais ou o GPS. O IBGE é consultado novamente.
  async function validarEdicao(usandoGPS = false) {
    setConsultando(true); setPreview(null);
    try {
      const ponto = usandoGPS ? await capturarGPS() : { latitude: lerNumero(lat), longitude: lerNumero(lon) };
      if (!coordenadasValidas(ponto.latitude, ponto.longitude)) throw new Error('Informe latitude entre -90 e 90 e longitude entre -180 e 180.');
      setLat(String(ponto.latitude)); setLon(String(ponto.longitude));
      setPreview(await consultarPonto(ponto));
    } catch (e) { erroAlerta(e); }
    finally { setConsultando(false); }
  }

  // PUT mantém o mesmo _id e atualiza os cinco campos compatíveis com a API.
  async function gravarEdicao() {
    if (!editar || !preview || operando) return;
    setOperando(true);
    try {
      await requisicao(chave, '/registros/' + encodeURIComponent(editar._id), 'PUT', dadosParaSalvar(preview));
      setEditar(null); setPreview(null);
      await carregar();
      Alert.alert('Registro atualizado', 'O registro original foi alterado no MongoDB.');
    } catch (e) { erroAlerta(e); }
    finally { setOperando(false); }
  }

  // DELETE só ocorre depois da confirmação explícita do usuário.
  function remover(item) {
    Alert.alert('Excluir registro?', 'Excluir a localização de ' + item.municipio + '?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        setOperando(true);
        try {
          await requisicao(chave, '/registros/' + encodeURIComponent(item._id), 'DELETE');
          await carregar();
          Alert.alert('Registro excluído');
        } catch (e) { erroAlerta(e); }
        finally { setOperando(false); }
      }}
    ]);
  }

  return <View style={[s.tela, s.listaTela]}>
    <View style={s.tituloLinha}>
      <View style={s.col}><Text style={s.titulo}>Registros</Text><Text style={s.sub}>Localizações salvas no MongoDB</Text></View>
      <Pressable accessibilityLabel="Atualizar registros" onPress={carregar} disabled={loading} style={s.iconBtn}>
        <Icon name="refresh" color={C.blue} size={25}/>
      </Pressable>
    </View>
    <Campo label="Pesquisar" placeholder="Município, UF, código ou coordenadas" value={busca} onChangeText={setBusca}/>
    {!!erro && <View style={s.card}><Text style={s.aviso}>{erro}</Text>
      <Botao secundario label={chave ? 'Tentar novamente' : 'Configurar acesso'}
        onPress={chave ? carregar : () => navigation.navigate('Configurações')}/>
    </View>}
    <Text style={s.label}>{filtrados.length} registro(s)</Text>
    <FlatList style={{ flex: 1 }} data={filtrados} keyExtractor={x => x._id}
      keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 20 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={carregar} colors={[C.primary]} tintColor={C.blue}/>}
      ListEmptyComponent={!loading && !erro ? <Text style={s.sub}>Nenhum registro encontrado.</Text> : null}
      renderItem={({ item }) => <View style={s.card}>
        <View style={s.linha}>
          <Icon name="map-marker" size={25} color={C.blue}/>
          <View style={s.col}><Text style={s.h2}>{item.municipio}</Text>
            <Text style={s.sub}>{item.estado} · IBGE {item.codigoIBGE}</Text></View>
        </View>
        <Text selectable style={s.valor}>{coord(item)}</Text>
        {item.createdAt && <Text style={s.label}>{new Date(item.createdAt).toLocaleString('pt-BR')}</Text>}
        <Botao secundario label="Ver no mapa" icon="map-outline" onPress={() => { setMapaRegistro(item); navigation.navigate('Mapa'); }}/>
        <Botao secundario label="Copiar localização" icon="content-copy" onPress={() => copiarLocalizacao(item)}/>
        <View style={s.linha}>
          <View style={s.col}><Botao secundario label="Editar" icon="pencil-outline" disabled={operando} onPress={() => abrirEdicao(item)}/></View>
          <View style={s.col}><Botao perigo label="Excluir" icon="delete-outline" disabled={operando} onPress={() => remover(item)}/></View>
        </View>
      </View>}/>
    <Modal visible={!!editar} transparent animationType="slide" onRequestClose={cancelarEdicao}>
      <View style={s.modalFundo}>
        <SafeAreaView edges={['bottom']} style={s.modal}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, padding: 18 }}>
            <Text style={s.titulo}>Editar registro</Text>
            <Text style={s.sub}>Altere as coordenadas ou use seu GPS. Confirme o município pelo IBGE antes de salvar.</Text>
            <Campo label="Latitude" value={lat} editable={!operando && !consultando}
              onChangeText={v => { setLat(v); setPreview(null); }} autoCorrect={false}/>
            <Campo label="Longitude" value={lon} editable={!operando && !consultando}
              onChangeText={v => { setLon(v); setPreview(null); }} autoCorrect={false}/>
            <Botao secundario label="Usar GPS atual" icon="crosshairs-gps"
              disabled={consultando || operando} onPress={() => validarEdicao(true)}/>
            <Botao secundario label="Consultar IBGE" icon="magnify"
              disabled={consultando || operando} onPress={() => validarEdicao()}/>
            {consultando && <ActivityIndicator color={C.blue}/>}
            {preview && <Informacoes dados={preview}/>}
            <Botao label={operando ? 'Salvando...' : 'Salvar alterações'} icon="check"
              disabled={!preview || operando || consultando} onPress={gravarEdicao}/>
            <Botao secundario label="Cancelar" disabled={operando || consultando} onPress={cancelarEdicao}/>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  </View>;
}

function Mapa({ navigation }) {
  const { dados, mapaRegistro, setMapaRegistro, chaveMapa } = useApp();
  const ponto = mapaRegistro || dados;
  const focada = useIsFocused();
  const [detalhes, setDetalhes] = useState(null);
  const [buscandoEndereco, setBuscandoEndereco] = useState(false);
  useEffect(() => { setDetalhes(null); }, [ponto?._id, ponto?.latitude, ponto?.longitude]);

  async function consultarEndereco() {
    if (!ponto) return;
    setBuscandoEndereco(true);
    const lat = ponto.latitude, lon = ponto.longitude;
    try {
      const a = await enderecoDoPonto(ponto);
      setDetalhes({ latitude: lat, longitude: lon, ...detalhesEndereco(a) });
    } catch (e) { erroAlerta(e); }
    finally { setBuscandoEndereco(false); }
  }
  const exibido = ponto && detalhes && detalhes.latitude === ponto.latitude && detalhes.longitude === ponto.longitude
    ? { ...ponto, ...detalhes } : ponto;
  return <ScrollView style={s.tela} contentContainerStyle={s.conteudo}>
    <View style={s.tituloLinha}>
      <View style={s.col}><Text style={s.titulo}>Mapa</Text>
        <Text style={s.sub}>{mapaRegistro ? 'Registro selecionado' : 'Localização atual'}</Text></View>
      <Icon name="layers-outline" color={C.blue} size={30}/>
    </View>
    {focada && <MapaInterativo chaveMapa={chaveMapa} ponto={ponto} altura={410}
      onConfig={() => navigation.navigate('Configurações')}/>}
    {exibido ? <>
      <Informacoes dados={exibido}/>
      {mapaRegistro && <Botao secundario label={buscandoEndereco ? 'Consultando endereço...' : 'Consultar rua e bairro'}
        icon="map-search-outline" onPress={consultarEndereco} disabled={buscandoEndereco}/>}
      <Botao secundario label="Copiar localização" icon="content-copy" onPress={() => copiarLocalizacao(exibido)}/>
      <Botao label="Abrir no Google Maps" icon="open-in-new" onPress={() => abrirMapa(exibido)}/>
    </> : <Botao label="Detectar minha localização" onPress={() => navigation.navigate('Início')}/>}
    {mapaRegistro && <Botao secundario label="Voltar à localização atual" disabled={buscandoEndereco}
      onPress={() => setMapaRegistro(null)} icon="crosshairs-gps"/>}
  </ScrollView>;
}

function Configuracoes() {
  const { chave, chaveMapa, salvarChaves, ready } = useApp();
  const [valor, setValor] = useState('');
  const [mapa, setMapa] = useState('');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { setValor(chave); setMapa(chaveMapa); }, [chave, chaveMapa, ready]);

  async function aplicar() {
    setOcupado(true);
    try {
      await salvarChaves(valor.trim(), mapa.trim());
      Alert.alert('Configuração salva', 'As chaves ficam no armazenamento seguro do aparelho.');
    } catch (e) { erroAlerta(e); }
    finally { setOcupado(false); }
  }

  async function verificar() {
    setOcupado(true);
    try {
      const r = await requisicao(valor.trim(), '/registros');
      if (!Array.isArray(r)) throw new Error('Resposta inesperada.');
      Alert.alert('Conexão OK', 'Backend autenticado e respondendo.');
    } catch(e) { erroAlerta(e); }
    finally { setOcupado(false); }
  }

  return <ScrollView style={s.tela} contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
    <Text style={s.titulo}>Configurações</Text>
    <View style={s.card}>
      <Text style={s.h2}>Acesso ao backend</Text>
      <Text style={s.sub}>Informe a mesma API_KEY configurada no Render.</Text>
      <Campo label="Chave do Render" value={valor} onChangeText={setValor} secureTextEntry
        autoCapitalize="none" autoCorrect={false} editable={!ocupado}/>
      <Botao secundario label="Verificar conexão" disabled={!valor.trim() || ocupado} onPress={verificar} icon="server-network"/>
    </View>
    <View style={s.card}>
      <Text style={s.h2}>Mapa satélite</Text>
      <Text style={s.sub}>Use sua chave MapTiler do plano gratuito para este projeto acadêmico.</Text>
      <Campo label="Chave MapTiler" value={mapa} onChangeText={setMapa} secureTextEntry
        autoCapitalize="none" autoCorrect={false} editable={!ocupado}/>
      <Botao secundario label="Criar chave de mapa" icon="open-in-new"
        onPress={() => Linking.openURL('https://cloud.maptiler.com/').catch(erroAlerta)}/>
    </View>
    <Botao label={ocupado ? 'Aguarde...' : 'Salvar configuração'} onPress={aplicar}
      disabled={!ready || ocupado} icon="content-save-outline"/>
    <View style={s.card}>
      <Text style={s.h2}>Localiza Brasil 2.0</Text>
      <Text style={s.sub}>Estevão Enoque Israel de Melo Campelo</Text>
      <Text style={s.sub}>Análise e Desenvolvimento de Sistemas</Text>
      <Botao secundario label="Documentação do IBGE" icon="open-in-new"
        onPress={() => Linking.openURL('https://servicodados.ibge.gov.br/api/docs/').catch(erroAlerta)}/>
    </View>
  </ScrollView>;
}

function Cabecalho() {
  return <SafeAreaView edges={['top']} style={s.header}>
    <View style={s.headerLinha}>
      <Image source={require('./assets/localiza-icon.png')} style={s.logo} resizeMode="contain"/>
      <Text style={s.headerTitulo}>Localiza Brasil</Text>
    </View>
  </SafeAreaView>;
}

export default function App() {
  const [chave, setChave] = useState('');
  const [chaveMapa, setChaveMapa] = useState('');
  const [ready, setReady] = useState(false);
  const [dados, setDados] = useState(null);
  const [mapaRegistro, setMapaRegistro] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const cacheMunicipios = useRef(null);
  const gpsEmAndamento = useRef(false);
  const saveEmAndamento = useRef(false);

  // Não publica nenhuma chave no GitHub e não usa a URI do banco no aplicativo.
  useEffect(() => {
    let ativo = true;
    Promise.all([
      SecureStore.getItemAsync('localiza-api-key'),
      SecureStore.getItemAsync('localiza-maptiler-key')
    ]).then(([api, map]) => { if (ativo) { setChave(api || ''); setChaveMapa(map || ''); } })
      .catch(() => { if (ativo) Alert.alert('Atenção', 'Não foi possível ler as chaves. Configure novamente.'); })
      .finally(() => { if (ativo) setReady(true); });
    return () => { ativo = false; };
  }, []);

  async function salvarChaves(api, map) {
    const gravar = (k, v) => v ? SecureStore.setItemAsync(k, v) : SecureStore.deleteItemAsync(k);
    await gravar('localiza-api-key', api);
    setChave(api);
    await gravar('localiza-maptiler-key', map);
    setChaveMapa(map);
  }

  // O GPS entrega coordenadas. O aparelho identifica o endereço.
  // A API do IBGE confirma a identificação oficial do município e sua UF.
  async function consultarPonto(ponto, aoObterEndereco) {
    if (!coordenadasValidas(ponto.latitude, ponto.longitude)) throw new Error('Coordenadas inválidas.');
    const a = await enderecoDoPonto(ponto);
    if (a.isoCountryCode && a.isoCountryCode !== 'BR') throw new Error('O projeto consulta os municípios do Brasil.');
    const parcial = {
      ...ponto, ...detalhesEndereco(a),
      municipio: a.city || a.subregion || '', estado: a.region || ''
    };
    aoObterEndereco?.(parcial);

    if (!cacheMunicipios.current) {
      const lista = await buscarJSON(IBGE, {}, 30000);
      if (!Array.isArray(lista)) throw new Error('Resposta inesperada do IBGE.');
      cacheMunicipios.current = lista;
    }
    const m = municipioOficial(cacheMunicipios.current, a);
    if (!m) throw new Error('Município ou UF não confirmados no IBGE. Cadastro bloqueado para evitar dados incorretos.');
    return { ...parcial, municipio: m.nome, estado: ufDoMunicipio(m).nome, codigoIBGE: m.id };
  }

  async function localizar() {
    if (gpsEmAndamento.current || saveEmAndamento.current) return;
    gpsEmAndamento.current = true;
    setBusy(true); setDados(null); setSaved(false); setMensagem(''); setMapaRegistro(null);
    try {
      const base = await capturarGPS();
      setDados(base);
      setDados(await consultarPonto(base, setDados));
    } catch (e) { setMensagem(e.message || 'Não foi possível obter a localização.'); }
    finally { gpsEmAndamento.current = false; setBusy(false); }
  }

  // POST só após o toque do usuário e a confirmação do município.
  async function salvar() {
    if (!dados?.codigoIBGE || saved || gpsEmAndamento.current || saveEmAndamento.current) return;
    saveEmAndamento.current = true;
    setSaving(true);
    try {
      await requisicao(chave, '/registros', 'POST', dadosParaSalvar(dados));
      setSaved(true);
      Alert.alert('Registro salvo', 'GPS e código IBGE persistidos no MongoDB.');
    } catch (e) { erroAlerta(e); }
    finally { saveEmAndamento.current = false; setSaving(false); }
  }

  const icones = { 'Início': 'home-outline', 'Registros': 'format-list-bulleted', 'Mapa': 'map-outline', 'Configurações': 'cog-outline' };
  return <SafeAreaProvider>
    <StatusBar style="light"/>
    <Contexto.Provider value={{
      chave, chaveMapa, ready, salvarChaves, dados, busy, mensagem, localizar, saved,
      salvar, saving, mapaRegistro, setMapaRegistro, consultarPonto
    }}>
      <NavigationContainer theme={{ ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, primary: C.blue, card: C.card, text: C.text, border: C.line } }}>
        <Tab.Navigator screenOptions={({ route }) => ({
          header: () => <Cabecalho/>,
          tabBarActiveTintColor: C.blue, tabBarInactiveTintColor: C.muted,
          tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
          tabBarIcon: ({ color, size }) => <Icon name={icones[route.name]} color={color} size={size}/>
        })}>
          <Tab.Screen name="Início" component={Inicio}/>
          <Tab.Screen name="Registros" component={Registros}/>
          <Tab.Screen name="Mapa" component={Mapa}/>
          <Tab.Screen name="Configurações" component={Configuracoes}/>
        </Tab.Navigator>
      </NavigationContainer>
    </Contexto.Provider>
  </SafeAreaProvider>;
}

// Estilos: superfícies escuras, contraste alto e azul para ações de navegação.
const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: C.bg },
  conteudo: { padding: 14, gap: 12, paddingBottom: 24 },
  listaTela: { padding: 14, gap: 12 },
  header: { backgroundColor: '#111820', borderBottomWidth: 1, borderBottomColor: C.line },
  headerLinha: { height: 58, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 37, height: 37, borderRadius: 10 },
  headerTitulo: { color: C.text, fontSize: 21, fontWeight: '800', letterSpacing: -.5 },
  tituloLinha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titulo: { fontSize: 25, fontWeight: '800', color: C.text, letterSpacing: -.6 },
  card: { backgroundColor: C.card, padding: 16, borderRadius: 15, borderWidth: 1, borderColor: C.line, gap: 12 },
  h2: { fontSize: 19, fontWeight: '700', color: C.text, letterSpacing: -.3 },
  codigo: { fontSize: 24, fontWeight: '800', color: C.blue },
  label: { fontSize: 12, fontWeight: '600', color: C.muted },
  sub: { fontSize: 14, color: C.muted, lineHeight: 21 },
  valor: { color: C.text, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  divisor: { height: 1, backgroundColor: C.line },
  linha: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  col: { flex: 1, gap: 4 },
  bussola: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10, borderTopWidth: 1, borderColor: C.line },
  aviso: { fontSize: 14, color: C.notice, lineHeight: 21 },
  botao: { backgroundColor: C.primary, minHeight: 50, borderRadius: 11, padding: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  botaoTexto: { color: C.text, fontWeight: '700', fontSize: 13, flexShrink: 1, textAlign: 'center' },
  secundario: { backgroundColor: '#1d2730', borderWidth: 1, borderColor: '#344653' },
  perigo: { backgroundColor: C.danger },
  inativo: { opacity: .45 },
  pressionado: { opacity: .76 },
  iconBtn: { backgroundColor: C.card, padding: 10, borderRadius: 10, borderColor: C.line, borderWidth: 1 },
  campoWrap: { gap: 7 },
  campo: { backgroundColor: '#10171d', borderColor: C.line, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, color: C.text, fontSize: 15 },
  modalFundo: { flex: 1, backgroundColor: 'rgba(0,0,0,.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: C.card, maxHeight: '90%', borderTopLeftRadius: 20, borderTopRightRadius: 20 }
});
