import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView
} from 'react-native';
import * as Location from 'expo-location';

export default function App() {
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(false);

  async function localizar() {
    setCarregando(true);

    try {
      const permissao =
        await Location.requestForegroundPermissionsAsync();

      if (permissao.status !== 'granted') {
        Alert.alert('Permissão de localização necessária');
        return;
      }

      const local = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });

      const { latitude, longitude } = local.coords;

      const enderecos = await Location.reverseGeocodeAsync({
        latitude,
        longitude
      });

      const endereco = enderecos[0];

      if (!endereco) {
        throw new Error('Localização não identificada');
      }

      const municipio = endereco.city || endereco.subregion;
      const estado = endereco.region;

      const resposta = await fetch(
        'https://servicodados.ibge.gov.br/api/v1/localidades/municipios'
      );

      if (!resposta.ok) {
        throw new Error('Falha na consulta ao IBGE');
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
          item['regiao-imediata']?.['regiao-intermediaria']?.UF
          || item.microrregiao?.mesorregiao?.UF;

        return (
          normalizar(item.nome) === normalizar(municipio) &&
          (
            normalizar(uf?.nome) === normalizar(estado) ||
            normalizar(uf?.sigla) === normalizar(estado)
          )
        );
      });

      setDados({
        estado,
        municipio,
        codigoIBGE: encontrado?.id || null,
        latitude,
        longitude
      });

    } catch (erro) {
      Alert.alert(
        'Atenção',
        'Não foi possível consultar sua localização.'
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo}>Localiza Brasil</Text>
        <Text style={styles.subtitulo}>
          Sua localização em um toque
        </Text>
      </View>

      <View style={styles.cartao}>
        <Text style={styles.icone}>📍</Text>
        <Text style={styles.rotulo}>Sua localização</Text>

        {dados ? (
          <>
            <Text style={styles.cidade}>{dados.municipio}</Text>
            <Text style={styles.info}>{dados.estado}</Text>
            <Text style={styles.info}>
              Código IBGE: {dados.codigoIBGE || 'Não encontrado'}
            </Text>
            <Text style={styles.info}>
              Latitude: {dados.latitude.toFixed(5)}
            </Text>
            <Text style={styles.info}>
              Longitude: {dados.longitude.toFixed(5)}
            </Text>
          </>
        ) : (
          <Text style={styles.info}>
            Nenhuma localização consultada.
          </Text>
        )}
      </View>

      <TouchableOpacity
        style={styles.botao}
        onPress={localizar}
        disabled={carregando}
      >
        {carregando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.textoBotao}>
            Detectar localização
          </Text>
        )}
      </TouchableOpacity>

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
    paddingBottom: 30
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
    alignItems: 'center'
  },
  textoBotao: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold'
  },
  rodape: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 35,
    fontSize: 12
  }
});
