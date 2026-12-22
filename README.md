# Localiza Brasil — Aplicativo Mobile

## Identificação

- Aluno: Estevão Enoque Israel de Melo Campelo
- Curso: Análise e Desenvolvimento de Sistemas
- Avaliação Final individual
- Projeto: Localiza Brasil

## 1. Projeto

O Localiza Brasil é um aplicativo mobile desenvolvido em React Native e Expo que integra a localização geográfica do usuário com dados públicos oficiais do IBGE.

O aplicativo identifica o município, estado, latitude, longitude e código oficial do IBGE, permitindo armazenar e consultar essas informações por meio de um backend conectado ao MongoDB Atlas.

## 2. Objetivo

Demonstrar conhecimentos de desenvolvimento mobile, consumo de APIs REST, geolocalização, navegação entre telas e persistência de dados em um banco de dados na nuvem.

## 3. Justificativa da escolha da API

A API de Localidades do IBGE foi escolhida por disponibilizar informações oficiais sobre os municípios brasileiros.

Sua utilização permite associar as coordenadas geográficas obtidas pelo dispositivo aos dados territoriais oficiais do município, tornando as informações apresentadas mais confiáveis e padronizadas.

Documentação oficial:
https://servicodados.ibge.gov.br/api/docs/

Endpoint utilizado:
https://servicodados.ibge.gov.br/api/v1/localidades/municipios

Método HTTP: GET.

## 4. Tecnologias utilizadas

- React Native
- Expo
- JavaScript
- Expo Location
- Fetch API
- Node.js
- Express
- MongoDB Atlas
- Render
- GitHub
- Expo EAS Build

## 5. Funcionalidades implementadas

- Solicitação de permissão de localização.
- Obtenção de latitude e longitude.
- Identificação do município e estado por geocodificação reversa.
- Consulta ao código oficial do município no IBGE.
- Cadastro de registros no backend.
- Consulta ao histórico de registros.
- Configuração da chave de acesso.
- Tratamento de erros e indicadores de carregamento.

## 6. Telas do aplicativo

**Tela inicial:** apresenta os dados da localização atual e permite realizar consultas.

**Histórico de registros:** apresenta as localizações armazenadas no banco de dados.

**Configurar acesso:** permite informar a chave utilizada na comunicação com o backend.

## 7. Estrutura do projeto

| Arquivo | Responsabilidade |
|---|---|
| App.js | Componentes, interface, navegação, GPS e integração com APIs |
| package.json | Dependências do projeto |
| app.json | Configurações do Expo |
| eas.json | Configuração da compilação Android |
| README.md | Documentação do projeto |

## 8. Fluxo de funcionamento

1. O usuário autoriza o acesso à localização.
2. O Expo Location obtém as coordenadas geográficas.
3. A geocodificação reversa identifica o município e o estado.
4. O aplicativo consulta a API do IBGE.
5. O código oficial do município é identificado.
6. Os dados são apresentados na interface.
7. Com a chave configurada, o aplicativo envia os dados ao backend utilizando POST.
8. O MongoDB Atlas armazena o registro.
9. O histórico recupera os registros utilizando GET.

## 9. Como executar localmente

Pré-requisitos:

- Node.js compatível com a versão do Expo.
- npm.
- Dispositivo Android ou ambiente de testes compatível.

Comandos de instalação e execução:

    git clone https://github.com/Estevaoti/Localiza-brasil-app.git
    cd Localiza-brasil-app
    npm install
    npx expo start

Também é possível utilizar o Expo Snack para testes compatíveis com suas dependências ou gerar uma compilação Android pelo EAS Build.

## 10. Configuração do backend

Endereço da API:

https://localiza-brasil-backend.onrender.com

Repositório do backend:

https://github.com/Estevaoti/Localiza-brasil-backend

Para acessar os registros, informe na tela Configurar acesso a chave cadastrada no servidor.

## 11. Segurança e privacidade

O aplicativo solicita autorização antes de obter a localização do dispositivo.

As rotas de armazenamento e consulta são protegidas por uma chave enviada no cabeçalho x-api-key.

A chave permanece na memória do aplicativo durante a sessão e não deve ser publicada no GitHub.

O projeto possui finalidade acadêmica e utiliza uma chave compartilhada, sem autenticação individual de usuários.

## 12. Compilação Android

O arquivo eas.json contém as configurações utilizadas pelo Expo EAS Build para gerar uma versão instalável do aplicativo Android.

## 13. Melhorias planejadas

- Implementação do React Navigation.
- Edição e exclusão de registros.
- Mapa interativo com visualização por satélite.
- Atualização da identidade visual.

## 14. Autor

Estevão Enoque Israel de Melo Campelo

Projeto acadêmico individual de Análise e Desenvolvimento de Sistemas.
