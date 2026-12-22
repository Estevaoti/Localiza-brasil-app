import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { coordenadasValidas } from './servicos';
import { htmlDoMapa } from './mapaHTML';

function Painel({ texto }) {
  return <View style={st.painel}>
    <Icon name="map-outline" size={42} color="#ffffff"/>
    <Text style={st.msg}>{texto}</Text>
  </View>;
}

// Mapa interno renderizado pelo Leaflet. Não depende de credenciais.
// A API_KEY do Render nunca é enviada ao mapa nem aos serviços externos.
export default function MapaInterativo({ ponto, onSatellite, altura = 300 }) {
  const lat = ponto?.latitude;
  const lon = ponto?.longitude;
  const temPonto = coordenadasValidas(lat, lon);
  const [reload, setReload] = useState(0);
  const source = useMemo(() => ({ html: htmlDoMapa(lat, lon) }), [lat, lon]);
  const linksPermitidos = [
    'https://www.openstreetmap.org/copyright',
    'https://www.openstreetmap.org/fixthemap'
  ];
  function mensagem(event) {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.tipo === 'credito' && linksPermitidos.includes(msg.url)) {
        Linking.openURL(msg.url).catch(() => {});
      }
    } catch (_) {}
  }
  return <View style={[st.container, { height: altura }]}>
    <WebView key={reload} source={source} style={{ flex: 1, backgroundColor: '#191919' }}
      originWhitelist={['*']} javaScriptEnabled domStorageEnabled={false}
      mixedContentMode="never" allowFileAccess={false} allowUniversalAccessFromFileURLs={false}
      nestedScrollEnabled setSupportMultipleWindows={false}
      applicationNameForUserAgent="LocalizaBrasilMobile/2.0.2 (+https://github.com/Estevaoti/Localiza-brasil-app)"
      cacheEnabled cacheMode="LOAD_DEFAULT"
      onMessage={mensagem}
      onShouldStartLoadWithRequest={r => r.url === 'about:blank' || r.url.startsWith('data:text/html')}
      startInLoadingState renderLoading={() => <View style={st.painel}><ActivityIndicator color="#ffffff"/></View>}
      renderError={() => <Painel texto="Não foi possível abrir o mapa. Verifique a conexão e recarregue."/>}/>
    <View style={st.barra}>
      <Pressable accessibilityRole="button" accessibilityLabel="Recarregar mapa"
        onPress={() => setReload(v => v + 1)} style={st.recarregar}>
        <Icon name="refresh" color="#dddddd" size={17}/><Text style={st.btnTexto}>Recarregar</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Abrir satélite no Google Maps"
        onPress={onSatellite} disabled={!temPonto} style={[st.satelite, !temPonto && st.inativo]}>
        <Icon name="satellite-variant" color="#111111" size={17}/><Text style={st.satTexto}>Satélite externo</Text>
        <Icon name="open-in-new" color="#111111" size={14}/>
      </Pressable>
    </View>
  </View>;
}

const st = StyleSheet.create({
  container: { backgroundColor: '#191919', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#333333' },
  painel: { flex: 1, padding: 18, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#161616' },
  msg: { textAlign: 'center', color: '#c8c8c8', fontSize: 14, lineHeight: 21 },
  btnTexto: { color: '#f5f5f5', fontSize: 12, fontWeight: '700' },
  satTexto: { color: '#111111', fontSize: 12, fontWeight: '700' },
  barra: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 7, backgroundColor: '#161616' },
  recarregar: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', gap: 5, flexDirection: 'row' },
  satelite: { flex: 1.4, minHeight: 42, alignItems: 'center', justifyContent: 'center', gap: 5, flexDirection: 'row', backgroundColor: '#ffffff', borderRadius: 9, paddingHorizontal: 5 },
  inativo: { opacity: .45 }
});
