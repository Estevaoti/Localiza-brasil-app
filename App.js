
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  TextInput
} from 'react-native';

import * as Location from 'expo-location';

const API_URL =
  'https://localiza-brasil-backend.onrender.com';

export default function App() {

  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [tela, setTela] = useState('inicio');
  const [historico, setHistorico] = useState([]);
  const [salvo, setSalvo] = useState(false);
  const [mensagem, setMensagem] = useState('');

  // Comunicação com o backend
  async function requisicao(metodo, corpo) {

    if (!apiKey.trim()) {
      throw new Error('Configure sua chave de acesso.');
    }

    const resposta = await fetch(
      `${API_URL}/registros`,
      {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim()
        },
        ...(corpo
          ? { body: JSON.stringify(corpo) }
          : {})
      }
    );

    const resultado = await resposta.json();

    if (!resposta.ok) {
      throw new Error(
        resultado.erro || 'Erro de comunicação.'
      );
    }

    return resultado;
  }

  // Detectar localização
  async function localizar() {

    setCarregando(true);
    setSalvo(false);
    setMensagem('');

    try {

      const permissao =
        await Location.requestForegroundPermissionsAsync();

      if (permissao.status !== 'granted') {
        throw new Error(
          'Permissão de localização necessária.'
        );
      }

      const local =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced
        });

      const { latitude, longitude } = local.coords;

      const enderecos =
        await Location.reverseGeocodeAsync({
          latitude,
          longitude
        });

      const endereco = enderecos[0];

      if (!endereco) {
        throw new Error(
          'Localização não identificada.'
        );
      }

      const municipio =
        endereco.city || endereco.subregion;

      const estado = endereco.region;

      // Consultar API do IBGE
      const resposta = await fetch(
        'https://servicodados.ibge.gov.br/api/v1/localidades/municipios'
      );

      if (!resposta.ok) {
        throw new Error('Falha na consulta ao IBGE.');
      }

      const municipios = await resposta.json();

      const normalizar = (valor) =>
        String(valor || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim();

      const encontrado = municipios.find((item) => {

        const uf =
          item['regiao-imediata']
            ?.['regiao-intermediaria']?.UF
          || item.microrregiao?.mesorregiao?.UF;

        return (
          normalizar(item.nome) ===
            normalizar(municipio)
          &&
          (
            normalizar(uf?.nome) ===
              normalizar(estado)
            ||
            normalizar(uf?.sigla) ===
              normalizar(estado)
          )
        );
      });

      const registro = {
        estado,
        municipio,
        codigoIBGE: encontrado?.id || null,
        latitude,
        longitude
      };

      setDados(registro);

      if (!registro.codigoIBGE) {
        setMensagem(
          'Código IBGE não encontrado. Registro não salvo.'
        );
        return;
      }

      if (!apiKey.trim()) {
        setMensagem(
          'Localização encontrada. Configure a chave para salvar.'
        );
        return;
      }

      // Salvar no MongoDB
      try {

        await requisicao('POST', registro);

        setSalvo(true);

        setMensagem(
          'Registro salvo no banco de dados!'
        );

      } catch (erro) {

        setMensagem(
          'Localização encontrada, mas não salva: '
          + erro.message
        );

      }

    } catch (erro) {

      setMensagem(erro.message);

      Alert.alert('Atenção', erro.message);

    } finally {

      setCarregando(false);

    }
  }

  // Consultar histórico
  async function buscarHistorico() {

    if (!apiKey.trim()) {
      setTela('configuracao');
      setMensagem('Informe sua chave de acesso.');
      return;
    }

    setTela('historico');
    setCarregando(true);
    setMensagem('');
    setHistorico([]);

    try {

      const registros = await requisicao('GET');

      setHistorico(registros);

    } catch (erro) {

      setMensagem(erro.message);

    } finally {

      setCarregando(false);

    }
  }

  // Componente de botão
  function Botao({
    titulo,
    acao,
    secundario = false
  }) {

    return (
      <TouchableOpacity
        style={[
          styles.botao,
          secundario && styles.botaoSecundario
        ]}
        onPress={acao}
        disabled={carregando}
      >
        <Text
          style={[
            styles.textoBotao,
            secundario && styles.textoSecundario
          ]}
        >
          {titulo}
        </Text>
      </TouchableOpacity>
    );
  }

  return (

    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >

      <View style={styles.cabecalho}>

        <Text style={styles.titulo}>
          Localiza Brasil
        </Text>

        <Text style={styles.subtitulo}>
          Sua localização em um toque
        </Text>

      </View>

      {/* TELA INICIAL */}

      {tela === 'inicio' && (

        <>

          <View style={styles.cartao}>

            <Text style={styles.icone}>📍</Text>

            <Text style={styles.rotulo}>
              Sua localização
            </Text>

            {dados ? (

              <>

                <Text style={styles.cidade}>
                  {dados.municipio}
                </Text>

                <Text style={styles.info}>
                  {dados.estado}
                </Text>

                <Text style={styles.info}>
                  Código IBGE: {
                    dados.codigoIBGE || 'Não encontrado'
                  }
                </Text>

                <Text style={styles.info}>
                  Latitude: {dados.latitude.toFixed(5)}
                </Text>

                <Text style={styles.info}>
                  Longitude: {dados.longitude.toFixed(5)}
                </Text>

                {salvo && (

                  <Text style={styles.sucesso}>
                    ✓ Registro salvo no MongoDB
                  </Text>

                )}

              </>

            ) : (

              <Text style={styles.info}>
                Nenhuma localização consultada.
              </Text>

            )}

          </View>

          <Botao
            titulo="Detectar localização"
            acao={localizar}
          />

          <Botao
            titulo="📋 Histórico de registros"
            acao={buscarHistorico}
            secundario
          />

          <Botao
            titulo="⚙ Configurar acesso"
            acao={() => {
              setMensagem('');
              setTela('configuracao');
            }}
            secundario
          />

        </>

      )}

      {/* TELA DE CONFIGURAÇÃO */}

      {tela === 'configuracao' && (

        <>

          <View style={styles.cartao}>

            <Text style={styles.icone}>🔐</Text>

            <Text style={styles.cidade}>
              Configurar acesso
            </Text>

            <Text style={styles.info}>
              Informe a API_KEY cadastrada no Render.
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Digite sua API_KEY"
              value={apiKey}
              onChangeText={setApiKey}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.aviso}>
              A chave fica somente na memória do aplicativo
              durante esta sessão.
            </Text>

          </View>

          <Botao
            titulo="Confirmar configuração"
            acao={() => {

              if (!apiKey.trim()) {
                setMensagem('Informe uma chave.');
                return;
              }

              setMensagem(
                'Chave configurada. Detecte sua localização.'
              );

              setTela('inicio');

            }}
          />

          <Botao
            titulo="Voltar"
            acao={() => {
              setMensagem('');
              setTela('inicio');
            }}
            secundario
          />

        </>

      )}

      {/* TELA DE HISTÓRICO */}

      {tela === 'historico' && (

        <>

          <Text style={styles.tituloSecao}>
            Histórico de registros
          </Text>

          {!carregando &&
            !mensagem &&
            historico.length === 0 && (

            <Text style={styles.info}>
              Nenhum registro encontrado.
            </Text>

          )}

          {historico.map((item) => (

            <View
              key={item._id}
              style={styles.cartaoHistorico}
            >

              <Text style={styles.cidade}>
                📍 {item.municipio}
              </Text>

              <Text style={styles.info}>
                {item.estado}
              </Text>

              <Text style={styles.info}>
                Código IBGE: {item.codigoIBGE}
              </Text>

              <Text style={styles.info}>
                Latitude: {item.latitude}
              </Text>

              <Text style={styles.info}>
                Longitude: {item.longitude}
              </Text>

              <Text style={styles.data}>
                {new Date(
                  item.createdAt
                ).toLocaleString('pt-BR')}
              </Text>

            </View>

          ))}

          <Botao
            titulo="Atualizar histórico"
            acao={buscarHistorico}
          />

          <Botao
            titulo="Voltar ao início"
            acao={() => {
              setMensagem('');
              setTela('inicio');
            }}
            secundario
          />

        </>

      )}

      {carregando && (

        <View style={styles.carregamento}>

          <ActivityIndicator
            size="large"
            color="#166534"
          />

          <Text style={styles.info}>
            Aguarde, processando...
          </Text>

        </View>

      )}

      {!!mensagem && (

        <Text style={styles.mensagem}>
          {mensagem}
        </Text>

      )}

      <Text style={styles.rodape}>
        Localiza Brasil | Projeto acadêmico ADS
      </Text>

    </ScrollView>

  );
}

const styles = StyleSheet.create({

  container: {
    flexGrow: 1,
    backgroundColor: '#F1F5F9',
    paddingBottom: 35
  },

  cabecalho: {
    backgroundColor: '#166534',
    paddingTop: 65,
    paddingBottom: 35,
    alignItems: 'center'
  },

  titulo: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: 'bold'
  },

  subtitulo: {
    color: '#DCFCE7',
    fontSize: 15,
    marginTop: 8
  },

  cartao: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    padding: 25,
    borderRadius: 18,
    alignItems: 'center',
    elevation: 3
  },

  icone: {
    fontSize: 45
  },

  rotulo: {
    color: '#64748B',
    fontSize: 15,
    marginVertical: 10
  },

  cidade: {
    color: '#166534',
    fontSize: 23,
    fontWeight: 'bold',
    textAlign: 'center'
  },

  info: {
    color: '#475569',
    fontSize: 15,
    marginTop: 10,
    textAlign: 'center'
  },

  botao: {
    backgroundColor: '#166534',
    padding: 18,
    borderRadius: 12,
    marginHorizontal: 20,
    marginBottom: 12,
    alignItems: 'center'
  },

  textoBotao: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center'
  },

  botaoSecundario: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#166534'
  },

  textoSecundario: {
    color: '#166534'
  },

  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 15,
    marginTop: 20,
    backgroundColor: '#F8FAFC',
    color: '#1E293B',
    fontSize: 16
  },

  aviso: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 15
  },

  sucesso: {
    color: '#15803D',
    fontWeight: 'bold',
    marginTop: 20,
    textAlign: 'center'
  },

  tituloSecao: {
    fontSize: 23,
    color: '#166534',
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 25
  },

  cartaoHistorico: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 15,
    padding: 20,
    borderRadius: 15,
    elevation: 2
  },

  data: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 15,
    textAlign: 'center'
  },

  carregamento: {
    marginVertical: 20,
    alignItems: 'center'
  },

  mensagem: {
    color: '#475569',
    textAlign: 'center',
    marginHorizontal: 25,
    marginTop: 15,
    fontSize: 14
  },

  rodape: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 35,
    fontSize: 12
  }

});
