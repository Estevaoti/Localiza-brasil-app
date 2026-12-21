
# Localiza Brasil

## Identificação

- Aluno: Estevão Enoque Israel de Melo Campelo
- Curso: Análise e Desenvolvimento de Sistemas
- Ato: Avaliação final individual
- Projeto: Localiza Brasil

## Projeto

O Localiza Brasil é um aplicativo mobile desenvolvido em React Native e Expo, que integra dados públicos do IBGE com a localização geográfica do usuário.

O aplicativo permite identificar o município, estado, código IBGE, latitude e longitude do dispositivo, armazenando os registros em um banco de dados na nuvem.

## Justificativa da escolha da API

A API de Localidades do IBGE foi escolhida por disponibilizar informações oficiais sobre os municípios brasileiros.

Sua utilização permite relacionar a localização geográfica do usuário com dados territoriais confiáveis, demonstrando a integração entre serviços públicos, geolocalização e persistência de dados.

Documentação oficial:
https://servicodados.ibge.gov.br/api/docs/

Rota utilizada:
https://servicodados.ibge.gov.br/api/v1/localidades/municipios

## Tecnologias utilizadas

- React Native
- JavaScript
- Expo SDK 58
- Expo Location
- Fetch API
- Node.js
- Express
- MongoDB Atlas
- Render
- GitHub
- EAS Build

## Funcionalidades disponíveis

- Captura da localização do dispositivo.
- Solicitação de permissão de localização.
- Consulta de municípios pela API do IBGE.
- Exibição de município, estado e código IBGE.
- Exibição de latitude e longitude.
- Cadastro de registros pelo backend.
- Consulta do histórico de registros.
- Configuração de acesso por API_KEY.
- Tratamento de erros e indicadores de carregamento.

## Estrutura do projeto

| Arquivo | Responsabilidade |
|---|---|
| App.js | Interface, navegação, geolocalização e integração com as APIs |
| package.json | Dependências e scripts |
| app.json | Configurações do Expo e permissões Android |
| eas.json | Configuração de compilação do APK |
| README.md | Documentação do projeto |

## Como funciona

1. O usuário autoriza o acesso à localização.
2. O aplicativo captura a latitude e longitude.
3. A geocodificação reversa identifica município e estado.
4. A API do IBGE fornece o código oficial do município.
5. O aplicativo envia as informações ao backend pela rota POST.
6. O MongoDB armazena os dados.
7. A rota GET recupera os registros para a tela de histórico.

## Como executar localmente

Pré-requisitos:

- Node.js compatível com o Expo SDK utilizado.
- npm.
- Expo Go compatível ou ambiente Android configurado.

Comandos:

    git clone https://github.com/Estevaoti/Localiza-brasil-app.git
    cd Localiza-brasil-app
    npm install
    npx expo start

Também é possível testar pelo Expo Snack e Expo Go, utilizando uma versão compatível das dependências.

## Configuração de acesso

Na tela Configurar acesso, informe a API_KEY cadastrada no backend.

A chave não deve ser publicada no GitHub. Ela permanece temporariamente na memória do aplicativo durante a sessão.

## Backend

https://github.com/Estevaoti/Localiza-brasil-backend

API hospedada:

https://localiza-brasil-backend.onrender.com/

## Segurança e privacidade

O acesso aos registros é protegido por uma chave de autorização.

O aplicativo solicita permissão antes de acessar a localização. As coordenadas são armazenadas quando o usuário realiza uma consulta com a chave de acesso configurada.

O projeto possui finalidade acadêmica e utiliza uma chave compartilhada, não contas individuais.

## Compilação Android

O arquivo eas.json possui o perfil preview, configurado para gerar um APK por meio do Expo EAS Build.

## Autor

Estevão Enoque Israel de Melo Campelo
