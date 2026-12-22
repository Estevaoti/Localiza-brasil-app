import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { htmlDoMapa } from './mapaHTML';

function Painel({ texto, onConfig }) {
  return <View style={st.painel}>
    <Icon name="map-outline" size={42} color="#79b8ff"/>
    <Text style={st.msg}>{texto}</Text>
    {!!onConfig && <Pressable accessibilityRole="button" style={st.botao} onPress={onConfig}>
      <Text style={st.btnTexto}>Configurar mapa</Text>
    </Pressable>}
  </View>;
}

export default function MapaInterativo({ chaveMapa, ponto, onConfig, altura = 300 }) {
  const lat = ponto?.latitude;
  const lon = ponto?.longitude;
  const [reload, setReload] = useState(0);
  const source = useMemo(() => ({ html: htmlDoMapa(chaveMapa, lat, lon) }), [chaveMapa, lat, lon]);
  const linksPermitidos = [
    'https://www.maptiler.com/', 'https://www.maptiler.com/copyright/',
    'https://www.openstreetmap.org/copyright'
  ];
  function mensagem(event) {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.tipo === 'credito' && linksPermitidos.includes(msg.url)) {
        Linking.openURL(msg.url).catch(() => {});
      }
    } catch (_) {}
  }
  if (!chaveMapa) return <View style={[st.container, { height: altura }]}>
    <Painel texto="Configure a chave gratuita do MapTiler para visualizar o mapa real dentro do app." onConfig={onConfig}/>
  </View>;
  return <View style={[st.container, { height: altura }]}>
    <WebView key={reload} source={source} style={{ flex: 1, backgroundColor: '#20282b' }}
      originWhitelist={['*']} javaScriptEnabled domStorageEnabled={false}
      mixedContentMode="never" allowFileAccess={false} allowUniversalAccessFromFileURLs={false}
      nestedScrollEnabled setSupportMultipleWindows={false}
      applicationNameForUserAgent="LocalizaBrasilMobile/2.0"
      onMessage={mensagem}
      onShouldStartLoadWithRequest={r => r.url === 'about:blank' || r.url.startsWith('data:text/html')}
      startInLoadingState renderLoading={() => <View style={st.painel}><ActivityIndicator color="#79b8ff"/></View>}
      renderError={() => <Painel texto="Não foi possível abrir o mapa. Verifique a conexão e recarregue."/>}/>
    <Pressable accessibilityRole="button" onPress={() => setReload(v => v + 1)} style={st.recarregar}>
      <Icon name="refresh" color="#d5dee7" size={16}/><Text style={st.btnTexto}>Recarregar mapa</Text>
    </Pressable>
  </View>;
}

const st = StyleSheet.create({
  container: { backgroundColor: '#20282b', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#30363d' },
  painel: { flex: 1, padding: 18, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#151a20' },
  msg: { textAlign: 'center', color: '#c4ceda', fontSize: 14, lineHeight: 21 },
  botao: { backgroundColor: '#244d71', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 10 },
  btnTexto: { color: '#e4edf7', fontSize: 12, fontWeight: '700' },
  recarregar: { minHeight: 37, alignItems: 'center', justifyContent: 'center', gap: 6, flexDirection: 'row', backgroundColor: '#151a20' }
});
