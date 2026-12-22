# Localiza Brasil — Aplicativo mobile 2.0.2

**Aluno:** Estevão Enoque Israel de Melo Campelo  
**Curso:** Análise e Desenvolvimento de Sistemas (ADS)  
**Atividade:** Avaliação Final / Recuperação Individual

## 1. Objetivo

Aplicativo desenvolvido com React Native e Expo para obter a localização do usuário,
identificar oficialmente o município brasileiro pela API do IBGE e salvar a relação
entre as informações geográficas e o código do município em um banco de dados na nuvem.

## 2. Repositórios e API

- Aplicativo: https://github.com/Estevaoti/Localiza-brasil-app
- Backend: https://github.com/Estevaoti/Localiza-brasil-backend
- API no Render: https://localiza-brasil-backend.onrender.com
- Documentação oficial do IBGE: https://servicodados.ibge.gov.br/api/docs/
- Endpoint do IBGE: GET https://servicodados.ibge.gov.br/api/v1/localidades/municipios

### Justificativa da API escolhida

A API de Localidades oferece o nome, o identificador oficial e a unidade federativa
dos municípios brasileiros. Ao relacionar o município identificado pelo aparelho
com os dados do IBGE, asseguramos uma identificação padronizada, em vez de inventar
códigos ou depender apenas do nome de uma cidade.

O GPS fornece latitude e longitude. A geocodificação reversa do dispositivo
identifica o endereço. O HTTP GET ao IBGE confirma o município e a UF e fornece
o código oficial. O IBGE não fornece o GPS, nem rua ou bairro.

## 3. Tecnologias

- React Native, JavaScript e Expo SDK 58.
- React Navigation (Bottom Tabs).
- Expo Location (GPS, geocodificação reversa e sensor de orientação).
- Fetch API (requisições HTTP/HTTPS).
- Expo Clipboard (cópia de localização) e Expo SecureStore (chave do backend local).
- React Native WebView, Leaflet 1.9.4 e OpenStreetMap (mapa interno); Google Maps URLs (satélite externo).
- Backend Node.js, Express, Mongoose, MongoDB Atlas e Render.

## 4. Telas e funcionalidades

| Tela | Responsabilidades |
|---|---|
| Início | Detectar GPS, mostrar endereço e código IBGE, mapa interativo, bússola, salvar e copiar localização. |
| Registros | Listar registros persistidos, buscar por município/UF/código/coordenadas, editar, excluir e ver no mapa. |
| Mapa | Visualizar o GPS atual ou um registro, navegar e aproximar/afastar no mapa comum, copiar e abrir o satélite no Google Maps externo. |
| Configurações | Configurar a chave do backend, verificar conexão e acessar documentação. |

A edição permite informar outras coordenadas ou capturar o GPS atual e reconfirmar
o município e a UF no IBGE antes do PUT. A exclusão exige confirmação. A interface
tem tema preto profissional em preto, branco e cinza e a logo fornecida pelo aluno. Cores específicas de aviso e exclusão mantêm sua função semântica.

A rua e o bairro são mostrados quando a geocodificação disponibiliza esses dados.
O backend mantém os cinco campos previamente testados. Rua, número e bairro
**não são persistidos** por esse backend; na aba Mapa, um registro antigo tem
a opção de consultar novamente seu endereço.

## 5. Contrato do backend

As quatro rotas de registros usam o cabeçalho `x-api-key`.

| Método | Endpoint | Função |
|---|---|---|
| POST | /registros | Cadastrar e persistir uma localização. |
| GET | /registros | Recuperar registros. |
| PUT | /registros/:id | Atualizar um registro existente. |
| DELETE | /registros/:id | Excluir um registro existente. |

Exemplo de corpo do POST ou PUT (dados ilustrativos):

```json
{
  "estado": "Pernambuco",
  "municipio": "Recife",
  "codigoIBGE": 2611606,
  "latitude": -8.0476,
  "longitude": -34.8770
}
```

O POST é realizado apenas após o usuário tocar em salvar. A aplicação não envia
localizações automaticamente ao MongoDB.

## 6. Estrutura do projeto

```text
App.js                 telas, navegação, estado compartilhado e recursos GPS
servicos.js            validação de dados, API REST, IBGE e URL satélite
MapaInterativo.js      componente de mapa dentro da WebView
mapaHTML.js            configuração Leaflet, tiles OpenStreetMap e créditos
package.json           dependências Expo / React Native e scripts
app.json               configuração Expo existente, mantida no repositório
app.config.js          complementa o app.json com ícones e permissões
eas.json               perfil preview de compilação Android (APK)
assets/
  localiza-icon.png    logo enviada pelo aluno, em PNG
  localiza-adaptive.png logo com margem de segurança para o Android
tests/
  validacao.test.mjs   testes das regras e do contrato HTTP usando respostas simuladas
README.md              documentação
```

## 7. Configuração e execução local (para desenvolvedor/professor)

Pré-requisitos: Node.js compatível com Expo SDK 58 (22.13 ou superior), npm
e aparelho Android ou emulador Android compatível.

```bash
git clone https://github.com/Estevaoti/Localiza-brasil-app.git
cd Localiza-brasil-app
npm install
npx expo install --check
npm start
```

O aluno pode desenvolver e compilar pela web; os comandos acima apenas documentam
a execução local. A aplicação é voltada ao Android. O mapa interno, os sensores,
o armazenamento seguro e as confirmações são adequados ao dispositivo nativo,
não à prévia web do Expo Snack.

## 8. Configuração e compilação sem terminal local

1. Mantenha o repositório atual e o app.json original com owner, slug,
   android.package e extra.eas.projectId. O app.config.js complementa essas configurações.
2. Atualize os demais arquivos no GitHub Web e confirme as alterações.
3. No projeto existente em https://expo.dev/, confira a integração com GitHub.
4. Inicie um build Android com a branch main e o perfil preview, que usa buildType apk.
   A integração do GitHub com EAS exige um projeto previamente configurado e
   um build anterior bem-sucedido, além das permissões de acesso ao repositório.
5. Instale o APK do build concluído.
6. Na aba Configurações, informe a API_KEY já cadastrada no Render. Ela não é
   a senha do MongoDB. Toque em Verificar conexão e salve a configuração.

## 9. Mapa real, sem cadastro ou chave

O mapa comum é carregado diretamente em uma WebView com Leaflet 1.9.4 e
tiles públicos de OpenStreetMap, por HTTPS. A primeira visualização é o Brasil;
quando o GPS fornece coordenadas (ou o usuário seleciona um registro), o mapa
centraliza no ponto e exibe um marcador. É possível navegar, ampliar, diminuir
e recentralizar o mapa.

- OpenStreetMap: https://www.openstreetmap.org/
- Política de uso dos tiles: https://operations.osmfoundation.org/policies/tiles/
- A atribuição OpenStreetMap contributors permanece visível, com link para
  os créditos e para reportar problemas de cartografia.
- Respeitamos os cabeçalhos de cache, identificamos o aplicativo no User-Agent
  e não disponibilizamos download em massa ou modo offline.
- A disponibilidade do serviço público é de melhor esforço; o mapa precisa
  de internet. Os pedidos de tiles permitem ao provedor inferir a área vista.
- O botão **Satélite externo** é habilitado após detectar ou escolher uma
  localização. Ele abre Google Maps em modo satélite e centralizado naquele ponto,
  pelo mecanismo oficial Maps URLs, sem integrar o SDK do Google Maps e sem chave.
  O mapa satélite é apresentado no aplicativo Google Maps ou no navegador externo,
  não no mapa interno. O controle de zoom pode variar conforme o dispositivo.
- O botão Google Maps normal abre a busca pelas coordenadas com marcador.
  Documentação: https://developers.google.com/maps/documentation/urls/get-started.
- Não é necessário cadastro adicional de mapa; apenas a chave do backend
  previamente configurada no Render continua necessária para o CRUD.
  Ela não é repassada à WebView, ao OpenStreetMap ou ao Google Maps.

## 10. Fluxo de dados

```mermaid
flowchart LR
 GPS[GPS e geocodificação] --> APP[Localiza Brasil]
 IBGE[API de Localidades IBGE] -->|GET| APP
 APP -->|POST GET PUT DELETE| BACK[API Express no Render]
 BACK <--> DB[(MongoDB Atlas)]
 MAP[OpenStreetMap via Leaflet] --> APP
 APP -->|URL externa| GM[Google Maps satélite]
```

## 11. Segurança e limitações

- Solicitação de autorização de GPS em primeiro plano; sem rastreamento em segundo plano.
- API_KEY do backend informada no app, armazenada com SecureStore,
  sem incluir seu valor no código ou em prints/vídeos.
- O backend usa uma chave compartilhada acadêmica; não há contas individuais.
  Apenas use dados próprios ou de teste. Quem possui a chave pode acessar os registros.
- A geocodificação pode não identificar rua/bairro, e a bússola só funciona se o
  dispositivo fornecer orientação válida. Se a identificação do IBGE falhar,
  o cadastro ou a edição ficam bloqueados para evitar um código incorreto.
- O Render gratuito pode demorar a responder após inatividade; aguarde e
  confira o histórico antes de repetir uma alteração que tenha dado timeout.
- O mapa interno requer internet e está sujeito à disponibilidade dos servidores
  públicos de OpenStreetMap. Satélite externo requer Google Maps ou navegador.
- Sem WhatsApp, sem rastreamento contínuo e sem alteração do schema existente. A geolocalização é do próprio dispositivo, com autorização; o app não rastreia outras pessoas.

## 12. Testes

Para executar os testes de lógica e de contrato HTTP simulado em um ambiente com Node:

```bash
npm test
```

Eles não substituem os testes com o servidor real nem os testes no aparelho.
Para demonstração: autorize o GPS, confirme o município/código IBGE, cadastre
uma localização de teste, consulte-a, pesquise, edite usando outras coordenadas
ou GPS atual, confira o mapa comum e o botão Satélite externo, copie o link e exclua o registro de teste.

## 13. Autor

Estevão Enoque Israel de Melo Campelo — projeto acadêmico individual de ADS.
