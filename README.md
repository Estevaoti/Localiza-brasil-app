# Localiza Brasil 2.0.2

Meu nome é Estevão Enoque Israel de Melo Campelo, aluno de Análise e Desenvolvimento de Sistemas (ADS). Este é o meu projeto individual para a avaliação final/recuperação.

## Sobre o aplicativo

A ideia do Localiza Brasil é usar o GPS do celular para descobrir onde estou, identificar o município com os dados do IBGE e salvar essa localização para consultar depois.

Escolhi a API de Localidades do IBGE porque ela fornece o nome, o estado e o código oficial de cada município brasileiro. Assim, consigo associar as coordenadas do GPS a um município de forma padronizada.

O GPS fornece as coordenadas e o recurso de geocodificação do celular ajuda a encontrar a rua, o bairro e o município. O aplicativo faz uma requisição GET ao IBGE e confere o município e o estado para obter o código oficial.

## O que o aplicativo faz

- Início: detecta minha localização, mostra o endereço disponível, o código IBGE, as coordenadas e a bússola, além de permitir salvar a localização.
- Registros: permite consultar, pesquisar, editar e excluir as localizações salvas (CRUD).
- Mapa: mostra a localização atual ou um registro no OpenStreetMap, com zoom e opção de centralizar.
- Configurações: permite informar a chave do backend e verificar a conexão.

Também é possível copiar a localização, abrir o Google Maps e visualizar o satélite fora do aplicativo. O mapa interno não precisa de cadastro nem de uma chave do MapTiler.

## Tecnologias utilizadas

- React Native e Expo SDK 58: desenvolvimento do aplicativo.
- React Navigation: navegação entre as quatro telas.
- Expo Location: GPS, consulta de endereço e orientação da bússola.
- Fetch: comunicação com as APIs.
- Leaflet, WebView e OpenStreetMap: mapa dentro do aplicativo.
- Expo Clipboard e SecureStore: copiar localização e guardar a chave de acesso.
- Node.js, Express, MongoDB Atlas e Render: backend e armazenamento dos registros.

## Organização dos arquivos

| Arquivo ou pasta | Para que serve |
| --- | --- |
| App.js | Telas, navegação, localização e ações do usuário |
| servicos.js | Comunicação com o IBGE e o backend, além das validações |
| MapaInterativo.js | Componente do mapa |
| mapaHTML.js | Configuração do mapa OpenStreetMap |
| app.json e app.config.js | Configuração do Expo, permissões e ícones |
| eas.json | Configuração da geração do APK |
| package.json | Dependências e comandos do projeto |
| assets/ | Imagens e logo |
| tests/ | Testes automatizados |

## Como instalar e executar

Usei o GitHub e o Expo pelo navegador, sem precisar instalar ferramentas de programação no notebook.

1. Acesse o projeto Localiza Brasil no [Expo](https://expo.dev/).
2. Entre em Builds e clique em Build from GitHub (no projeto já conectado ao GitHub).
3. Selecione Android, branch main e perfil preview. Deixe a pasta base na raiz.
4. Confirme, aguarde a compilação e clique em Install.
5. Baixe o APK no celular Android e instale.
6. Abra Configurações no aplicativo e informe a API_KEY cadastrada no Render.
7. Clique em Verificar conexão e depois em Salvar configuração.
8. Na tela Início, toque em Detectar localização e permita o acesso ao GPS.

### Execução local (outra opção)

Para quem tem Node.js 22.13 ou superior e npm instalados:

```bash
git clone https://github.com/Estevaoti/Localiza-brasil-app.git
cd Localiza-brasil-app
npm install
npm start
```

Abra o projeto em um ambiente Android compatível com o Expo SDK 58. Recomendo o APK para testar os recursos nativos. Para rodar os testes de lógica, use `npm test`.

## Como testar as funções principais

1. Detecte uma localização e confira os dados do IBGE.
2. Salve a localização de teste e abra a tela Registros.
3. Pesquise e edite esse registro, confirmando as novas coordenadas.
4. Confira o registro no mapa, abra a opção Satélite externo e copie a localização.
5. Exclua o registro de teste.

O aplicativo envia ao backend o estado, município, código IBGE, latitude e longitude. Rua e bairro são consultados no celular, mas não são enviados para salvar no banco.

O GPS depende da permissão do usuário, e a precisão e os dados de endereço podem variar. O mapa e as APIs precisam de internet. Não existe rastreamento de outras pessoas nem em segundo plano. Use apenas localizações próprias ou de teste e nunca publique a chave do backend.

## Links

- [Repositório do backend](https://github.com/Estevaoti/Localiza-brasil-backend)
- [API hospedada no Render](https://localiza-brasil-backend.onrender.com/)
- [API de Localidades do IBGE utilizada](https://servicodados.ibge.gov.br/api/v1/localidades/municipios)
- [Documentação do IBGE](https://servicodados.ibge.gov.br/api/docs/)
- [OpenStreetMap](https://www.openstreetmap.org/) — mapa interno, com créditos visíveis e uso conforme a [política de tiles](https://operations.osmfoundation.org/policies/tiles/).
