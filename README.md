# Fala Cidade 🏙️

O **Fala Cidade** é um aplicativo de participação cidadã. Com ele, qualquer pessoa pode **reportar problemas da cidade**, como buracos na rua, iluminação pública queimada, lixo acumulado ou calçadas danificadas, indicando o local no mapa.

A **prefeitura** acompanha esses reportes, prioriza o que for necessário e **resolve os problemas de forma mais rápida**. Já a **população** acompanha o andamento de cada reporte, do registro até a solução, o que dá mais transparência à relação entre cidadão e poder público.

O projeto é desenvolvido com o envolvimento da turma de **Análise e Desenvolvimento de Sistemas (ADS)**, que participa da construção do aplicativo como atividade prática do curso.

## Funcionalidades

- Login com conta Google (via Firebase Authentication)
- Navegação sem login, para consultar o mapa e a tela inicial
- Mapa com os problemas reportados
- Criação de reportes com ponto no mapa e endereço editável
- Perfil com foto da galeria, nome editável e informações da conta
- Conversa em tempo real no detalhe de cada reporte
- Painel com a contagem de reportes por status
- Acompanhamento do status dos reportes (em desenvolvimento)

## Tecnologias

- [Expo](https://expo.dev) SDK 58 + [Expo Router](https://docs.expo.dev/router/introduction/) (rotas baseadas em arquivos)
- React Native + TypeScript
- [Firebase](https://firebase.google.com/) (Authentication)
- `expo-auth-session` para o login com Google

## Pré-requisitos

- [Node.js](https://nodejs.org/) 22.13+ na série 22 ou 24.3+ na série 24
- npm
- Um projeto no [Firebase](https://console.firebase.google.com/) com o login do **Google** ativado em *Authentication*
- Para rodar no celular: o app [Expo Go](https://expo.dev/go) ou um emulador Android/iOS

## Configuração

1. Clone o repositório e instale as dependências:

   ```bash
   git clone <url-do-repositorio>
   cd Projeto_falaa_cidade
   npm install
   ```

2. Crie o arquivo `.env` na raiz do projeto a partir do exemplo:

   ```bash
   cp .envExample .env
   ```

3. Preencha o `.env` com as credenciais do seu projeto Firebase e do Google:

   | Variável | Onde encontrar |
   | --- | --- |
   | `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase → Configurações do projeto → Seus apps |
   | `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase → Configurações do projeto → Seus apps |
   | `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Firebase → Configurações do projeto → Seus apps |
   | `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase → Configurações do projeto → Seus apps |
   | `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase → Configurações do projeto → Seus apps |
   | `EXPO_PUBLIC_FIREBASE_APP_ID` | Firebase → Configurações do projeto → Seus apps |
   | `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google Cloud Console → APIs e serviços → Credenciais |

   > O `.env` está no `.gitignore`. Nunca faça commit das suas credenciais.

4. No Firebase Authentication, habilite **E-mail/senha** e **Google**. Para login e recuperação de senha na web, adicione o domínio do app à lista de domínios autorizados, incluindo `localhost` para desenvolvimento. O login com Google na web abre uma janela pelo Firebase.

## Como rodar

```bash
npm start          # inicia o servidor do Expo
npm run android    # abre no emulador/dispositivo Android
npm run ios        # abre no simulador iOS (somente macOS)
npm run web        # abre no navegador
```

Com o servidor rodando, escaneie o QR Code com o **Expo Go** para abrir no celular.

## Teste local do Firebase

Em um terminal, inicialize os emuladores de Authentication e Firestore com um projeto de demonstração.

```bash
npx firebase-tools emulators:start --only auth,firestore,storage --project demo-fala-cidade
```

Em outro terminal PowerShell, inicie a versão web conectada aos emuladores.

```powershell
$env:EXPO_PUBLIC_USE_FIREBASE_EMULATORS = "true"
npm run web
```

O link de confirmação do cadastro de teste aparece no terminal dos emuladores. As conversas usam `ocorrencias/{reporteId}/mensagens` e ficam disponíveis às contas com e-mail confirmado. Para liberar o chat no Firebase hospedado, mescle as regras dessa subcoleção em [firestore.rules](firestore.rules) com as regras do projeto e publique as alterações pelo Firebase.

O formulário consulta o endereço quando o usuário marca um ponto. Em instalações com mais tráfego, configure `EXPO_PUBLIC_GEOCODIFICADOR_REVERSO` com um endpoint compatível com Nominatim JSON v2 e limite as consultas no servidor. Confira também se as regras do Firestore hospedado aceitam o campo opcional `endereco`.

Para usar fotos de perfil em produção, habilite o Cloud Storage no projeto Firebase, configure `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` e mescle [storage.rules](storage.rules) com as regras do bucket antes de publicar.

## Scripts úteis

| Comando | Descrição |
| --- | --- |
| `npm start` | Inicia o Expo |
| `npm run build` | Exporta o site estático para `dist/` |
| `npm run lint` | Roda o ESLint |
| `npx tsc --noEmit` | Verifica os tipos do TypeScript |

## Publicação na Vercel

O arquivo `vercel.json` configura `npm run build` e publica a pasta `dist/`. Cadastre no ambiente da Vercel as variáveis públicas do Firebase usadas pelo projeto antes de gerar o site.

## Estrutura do projeto

```
app/                 # Telas e rotas (Expo Router)
  (tabs)/            # Navegação por abas
  login.tsx          # Tela de login
  mapa.tsx           # Mapa com os reportes
  criarReport.tsx    # Criação de reporte
  perfil.tsx         # Perfil do usuário
components/          # Componentes reutilizáveis
context/             # Contextos React (ex: autenticação)
hooks/               # Hooks customizados (ex: login com Google)
constants/           # Cores, temas e constantes
assets/              # Imagens e fontes
docs/                # Documentação e anotações do projeto
firebase-config.ts   # Inicialização do Firebase
```

## Fluxo de trabalho (Git)

- A branch principal é a `main`.
- Crie uma branch para cada tarefa: `feature/...`, `fix/...` ou `chore/...`.
- Abra um Pull Request para a `main` quando a tarefa estiver pronta.

## Documentação adicional

- [Atualização para o Expo SDK 57](docs/atualizacao-expo-sdk-57.md)
- [Documentação do Expo](https://docs.expo.dev/)
