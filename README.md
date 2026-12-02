<div align="center">

# 🩺 TechDiagnose

**Diagnóstico de problemas de TI construído sobre o padrão arquitetural Blackboard (Quadro-Negro).**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Vitest](https://img.shields.io/badge/Vitest-2-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev)
[![Docker](https://img.shields.io/badge/Docker-compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)

![Testes da API](https://img.shields.io/badge/testes_API-612_passando-brightgreen)
![Testes do Web](https://img.shields.io/badge/testes_Web-60_passando-brightgreen)
![Lint](https://img.shields.io/badge/ESLint-0_avisos-4B32C3?logo=eslint&logoColor=white)

*Trabalho Final da disciplina de Arquitetura e Padrões de Software, CEFET/RJ.*

</div>

---

Imagine o balcão de suporte de uma empresa. Alguém chega e diz: *"meu computador está lento e estou sem internet"*.
Um bom time de suporte não responde com uma única pessoa: o técnico de hardware pensa em memória e disco, o de rede
pensa em DNS e placa de rede, e cada um aponta suspeitas e o que o levou a suspeitar.

O **TechDiagnose** simula exatamente isso com software: um conjunto de **especialistas independentes** (as *Knowledge
Sources*) analisa o relato do usuário e escreve suas conclusões em um **quadro-negro compartilhado** (o *Blackboard*),
enquanto um **coordenador** (o *Control Component*) decide quem fala a cada rodada. O resultado são hipóteses de causa
ordenadas por confiança, cada uma com as evidências que a apoiam ou a refutam.

### ✨ Destaques

- 🧩 **Padrão Blackboard fiel ao livro:** Blackboard, 5 Knowledge Sources e Control Component, com as regras de
  comunicação garantidas por testes automatizados.
- 🔎 **Diagnóstico progressivo:** a cada iteração uma especialista acrescenta hipóteses e evidências ao quadro; o loop
  termina sozinho quando ninguém tem mais nada a acrescentar.
- ⚖️ **Evidências que apoiam (`SUPPORTS`) e que refutam (`REFUTES`):** "a internet está funcionando" derruba a confiança
  das hipóteses de rede.
- 👥 **Três papéis** (`USER`, `TECH`, `ADMIN`) com fila de atendimento, máquina de estados do chamado e revisão humana
  das hipóteses.
- 🏛️ **Arquitetura em camadas** (Clean/Hexagonal): o domínio não conhece Express, Prisma nem bcrypt, e um teste falha
  se isso mudar.
- ✅ **672 testes automatizados** (612 na API e 60 no Web), ESLint, Prettier, CI no GitHub Actions e
  `docker compose up` para subir tudo.

## 📑 Índice

1. [A ideia do projeto](#ideia)
2. [O padrão Blackboard em 5 minutos](#blackboard)
3. [Exemplo completo de um diagnóstico](#exemplo)
4. [Stack e requisitos](#stack)
5. [Como rodar o projeto do zero](#como-rodar)
6. [Estrutura do repositório](#estrutura)
7. [Arquitetura em camadas](#camadas)
8. [Como uma requisição percorre o sistema](#requisicao)
9. [API HTTP](#api)
10. [Banco de dados](#banco)
11. [Frontend](#frontend)
12. [Testes e qualidade](#testes)
13. [Convenções do projeto](#convencoes)
14. [Glossário](#glossario)
15. [Referências](#referencias)
16. [Autores](#autores)

---

<a id="ideia"></a>

## 1. 💡 A ideia do projeto

O fluxo completo é simples:

1. O usuário **relata um incidente** com três informações: título, descrição e equipamento.
2. As **Knowledge Sources** analisam o relato (descrição + equipamento).
3. Cada uma levanta **hipóteses de causa** ("Possível falha ou sobrecarga na memória RAM") com um **nível de confiança**
   (0 a 95%) e **evidências** ("Sintoma 'lento' relatado").
4. O sistema mostra o resultado: hipóteses ordenadas da mais para a menos provável.
5. A equipe de suporte atende o chamado, muda o status e **confirma ou descarta** as hipóteses.

### O que este projeto é (e o que não é)

- **É** uma demonstração prática e fiel do padrão Blackboard, com arquitetura em camadas e ampla cobertura de testes.
- **Não é** um sistema de IA. As regras dos especialistas são **palavras-chave** de propósito: o objetivo acadêmico é
  a arquitetura (quem conversa com quem, quem decide o quê), não a sofisticação do diagnóstico.

### Quem usa

| Papel | O que faz |
|---|---|
| `USER` | Cadastra-se, relata incidentes, edita ou exclui os próprios enquanto estão **Abertos**, executa diagnósticos e vê o histórico **dos próprios incidentes**. É o único papel criado pelo cadastro. |
| `TECH` | Equipe de suporte: vê a **fila com os chamados de todos**, muda o status (Aberto → Em andamento → Resolvido) e **confirma ou descarta hipóteses** do diagnóstico (a revisão é gravada no quadro como evidência). |
| `ADMIN` | Tudo do `TECH`, mais **gerenciar os papéis** dos usuários e excluir qualquer chamado. |

### Funcionalidades

- 🔐 Cadastro, login e sessão com JWT; rotas protegidas por papel.
- 📝 Relato, edição, exclusão e detalhes de incidentes.
- 📄 Lista de chamados com **paginação, busca (título/equipamento) e filtro por status**.
- 🧠 Execução do diagnóstico, **histórico** de diagnósticos por incidente e tela de resultado com hipóteses ordenadas
  por confiança, barras de progresso e evidências com selos **Apoia** / **Refuta**.
- 🛠️ Fila de atendimento para `TECH`/`ADMIN`, com máquina de estados do chamado e revisão de hipóteses.
- 👑 Tela **Gerenciar Usuários** para o `ADMIN`.
- 🐳 `docker compose`, CI (GitHub Actions), ESLint e Prettier.

### 🛡️ Segurança e isolamento de dados

- **Um `USER` nunca vê nem executa nada sobre incidentes de outro usuário.** A resposta é **404** (e não 403), para não
  revelar que o incidente existe. `TECH` e `ADMIN` enxergam todos.
- Todo acesso a incidente ou diagnóstico usa o `userId` do **token**, nunca do corpo da requisição.
- Senhas guardadas com **bcrypt**; sessão com **JWT** assinado; entradas validadas com **Zod**.
- Os repositórios recusam consultas sem `userId`/`incidentId`, porque um filtro `undefined` no Prisma seria ignorado e
  devolveria dados de todos os usuários.
- Segredos ficam no `.env`, que não vai para o repositório.

---

<a id="blackboard"></a>

## 2. 🧠 O padrão Blackboard em 5 minutos

### A analogia

Uma sala com vários especialistas em volta de um **quadro-negro**. Cada um olha o quadro e, quando vê algo que sabe
analisar, escreve ali sua contribuição. **Ninguém conversa diretamente com ninguém**: toda comunicação acontece
escrevendo e lendo o quadro. Um **coordenador** escolhe quem fala a cada rodada e encerra quando ninguém tem mais
nada a acrescentar.

### Os três componentes e onde estão no código

| Componente | Papel | Arquivo |
|---|---|---|
| **Blackboard** (o quadro) | Guarda o estado do diagnóstico **em memória**: o incidente, fatos, hipóteses e evidências. | `apps/api/src/domain/blackboard/Blackboard.js` |
| **Knowledge Sources** (KS, os especialistas) | Cada uma lê o quadro e, se tiver o que dizer, adiciona hipóteses e evidências. | `apps/api/src/domain/knowledge-sources/KS1_Hardware/` ... `KS5_Security/` |
| **Control Component** (o coordenador) | Pergunta a cada KS "você pode agir?", escolhe uma, manda executar e repete. | `apps/api/src/domain/control/ControlComponent.js` |

```text
                  +--------------------------------------------+
                  |             Control Component              |
                  |  repete: 1) quem pode executar?            |
                  |          2) executa UMA (menor índice)     |
                  |  para quando ninguém pode (ou no limite)   |
                  +---------+---------------------^------------+
                            | execute(bb)         | canExecute(bb)
                  +---------v---------------------+------------+
                  |  KS1 Hardware   KS2 Network   KS3 SO       |
                  |  KS4 Software   KS5 Security               |
                  +---------+----------------------------------+
                            |  lê e escreve (única forma de comunicação)
                  +---------v----------------------------------+
                  |        Blackboard (objeto em memória)      |
                  |  incident | facts | hypotheses | evidences |
                  +--------------------------------------------+
```

### O que fica escrito no quadro

| Entidade | Campos | Significado |
|---|---|---|
| **Fact** (fato) | `id`, `description`, `createdAt` | Informação objetiva. O primeiro fato é sempre o incidente relatado. |
| **Hypothesis** (hipótese) | `id`, `description`, `source`, `confidence` (0 a 100), `status` (`OPEN`, `CONFIRMED`, `REJECTED`) | Uma suspeita de causa. `source` é a KS que a gerou (ex.: `KS1_Hardware`). |
| **Evidence** (evidência) | `id`, `description`, `supports` (id da hipótese), `polarity` (`SUPPORTS` ou `REFUTES`), `source` | O que justifica a hipótese (apoia) ou a enfraquece (refuta). |

### As regras de ouro

1. **KS nunca chamam outras KS.** Só leem e escrevem no Blackboard.
2. **O Control Component não sabe nada de TI.** Nada de `if (sintoma === 'travando')`. Ele só chama `canExecute()` e
   `execute()`. Um teste automatizado falha se uma palavra-chave de TI aparecer no código dele.
3. **O Blackboard é memória.** Uma instância nova por diagnóstico. Só vai ao banco no final, como JSON
   (`Blackboard.getState()` → coluna `Diagnosis.state`).
4. **Toda KS para de poder executar depois de rodar** (`canExecute` vira `false` quando as hipóteses dela já estão no
   quadro). Sem isso o loop não termina; por segurança o Control corta em `maxIterations` (padrão 10).

---

<a id="exemplo"></a>

## 3. 🔬 Exemplo completo de um diagnóstico

Incidente relatado:

| Título | Descrição | Equipamento |
|---|---|---|
| Computador com problemas | Computador lento e sem internet | Desktop Dell |

O que acontece por dentro (a análise usa só `description` + `equipment`, **sem o título**):

| Iteração | Quem pode executar? | Escolhida | O que ela escreve no quadro |
|---|---|---|---|
| 1 | KS1 (palavra "lento") e KS2 (palavra "internet") | **KS1_Hardware** (menor índice) | Hipóteses "Possível falha ou sobrecarga na memória RAM" e "Disco rígido com setores defeituosos", cada uma com a evidência `Sintoma 'lento' relatado` |
| 2 | Só a KS2 (a KS1 já escreveu o que tinha) | **KS2_Network** | Hipóteses "Perda de pacotes na rede" e "Falha na placa de rede ou driver", cada uma com a evidência `Sintoma 'internet' relatado` |
| 3 | Ninguém | (fim) | Resultado: `iterations = 2`, `finishedBy = "NO_MORE_ACTIONS"` |

Resultado final (a tela de diagnóstico mostra as hipóteses ordenadas por confiança):

| Hipótese | Origem | Confiança | Evidência |
|---|---|---|---|
| Possível falha ou sobrecarga na memória RAM | KS1_Hardware | 55% | Sintoma 'lento' relatado |
| Disco rígido com setores defeituosos | KS1_Hardware | 55% | Sintoma 'lento' relatado |
| Perda de pacotes na rede | KS2_Network | 55% | Sintoma 'internet' relatado |
| Falha na placa de rede ou driver | KS2_Network | 55% | Sintoma 'internet' relatado |

### Como a confiança é calculada

| Parte | Valor |
|---|---|
| Base de toda hipótese gerada | 40 |
| Cada palavra-chave encontrada na **descrição** | +15 |
| Cada palavra-chave encontrada no **equipamento** (campo estruturado, pesa mais) | +20 |
| Palavra que aparece nos dois campos | soma os dois bônus (+35) |
| Cada frase **refutadora** presente no relato | −30 |
| Limites | mínimo 0, máximo 95 |

O teto é 95 porque uma regra automática nunca tem certeza absoluta: quem "confirma" é a revisão humana (`CONFIRMED`).
Por isso o exemplo acima ficou todo em 55% (40 + 15). Já "Tela azul toda vez que ligo o Windows, depois da atualização"
gera, só na KS3, "Driver desatualizado" com 85% (casou "tela azul", "atualização" e "windows") e as outras duas
hipóteses com 70%.

### Evidências que refutam

Cada regra de uma KS pode declarar `refutedBy`, uma lista de frases que contradizem a hipótese. Com o relato
*"A internet está funcionando, mas o site não abre"*, a KS2 ainda levanta "Perda de pacotes na rede" (a palavra
"internet" aparece), mas grava a evidência `Relato contradiz a hipótese: 'internet esta funcionando'` com polaridade
`REFUTES`, e a confiança cai de 55% para **25%**. A hipótese de DNS ("site não abre") não é afetada.

### Variações do português

Cada KS declara, além das palavras-chave, as **variações** aceitas: "lentas" e "lentidão" valem como "lento"; "travou" e
"congelou" valem como "travando". A evidência sempre usa a palavra-chave canônica. A análise também aceita sozinha
plural simples (`-s`/`-es`/`-ões`), hífen opcional ("wifi", "wi fi" e "wi-fi"), acentos e maiúsculas. A palavra precisa
aparecer **inteira**: "ram" não casa com "programa".

### Formato salvo no banco

`Diagnosis.state`, resultado de `Blackboard.getState()`, abreviado:

```json
{
  "incident": { "title": "Computador com problemas", "description": "Computador lento e sem internet", "equipment": "Desktop Dell" },
  "facts": [
    { "id": "…", "description": "Incidente relatado — Título: Computador com problemas | Equipamento: Desktop Dell | Descrição: Computador lento e sem internet", "createdAt": "2026-11-20T10:00:00.000Z" }
  ],
  "hypotheses": [
    { "id": "h-1", "description": "Possível falha ou sobrecarga na memória RAM", "source": "KS1_Hardware", "confidence": 55, "status": "OPEN" }
  ],
  "evidences": [
    { "id": "…", "description": "Sintoma 'lento' relatado", "supports": "h-1", "polarity": "SUPPORTS", "source": "KS1_Hardware" }
  ]
}
```

---

<a id="stack"></a>

## 4. 🧰 Stack e requisitos

| Parte | Tecnologias |
|---|---|
| Monorepo | npm workspaces (`apps/*`) |
| Backend (`apps/api`) | Node.js, Express 4, JavaScript (ESM, **sem TypeScript**), Prisma 5, PostgreSQL, Zod, bcrypt, jsonwebtoken |
| Frontend (`apps/web`) | React 18, Vite 5, Tailwind CSS 3, React Router 6, Axios (JSX, **sem TypeScript**) |
| Testes | Vitest nos dois apps; Supertest (HTTP) na API; Testing Library + jsdom no web |
| Qualidade e DevOps | ESLint 9, Prettier 3, Docker Compose, GitHub Actions |

**Para rodar com Docker**, basta ter o Docker (com o Compose). **Para rodar sem Docker**, você precisa de:

| Ferramenta | Versão | Conferir com |
|---|---|---|
| Node.js | 18.18 ou superior (recomendado 20 LTS) | `node -v` |
| npm | 9 ou superior (vem com o Node) | `npm -v` |
| PostgreSQL | 14 ou superior (local **ou** via Docker) | `docker --version` ou `psql --version` |
| Git | qualquer versão recente | `git --version` |

---

<a id="como-rodar"></a>

## 5. 🚀 Como rodar o projeto do zero

Tempo estimado: 5 a 15 minutos. Os comandos são para Linux/macOS; no Windows, use o PowerShell (`Copy-Item` no lugar de
`cp`) ou o Git Bash.

### 5.1 Obter o código

```bash
git clone <URL-DO-REPOSITORIO> techdiagnose     # ou extraia o .zip recebido
cd techdiagnose
```

### 5.2 Caminho rápido: tudo com Docker Compose 🐳

Um único comando sobe o **PostgreSQL, a API e o frontend**, aplica as migrations e cria os usuários de demonstração:

```bash
docker compose up --build
```

Depois é só abrir **http://localhost:5173** e entrar com uma das [contas de demonstração](#contas-demo).

| Comando | Para que serve |
|---|---|
| `docker compose up -d postgres` | Sobe **só o banco** (para desenvolver com `npm run dev:api` e `npm run dev:web`) |
| `docker compose down` | Para tudo, mantendo os dados |
| `docker compose down -v` | Para tudo **e apaga** o banco |

Portas e segredo podem ser trocados em um `.env` na raiz (`POSTGRES_PORT`, `API_PORT`, `WEB_PORT`, `JWT_SECRET`).
Se escolheu este caminho, pule para a [seção 5.6](#roteiro).

### 5.3 Caminho manual (desenvolvimento)

**a) Instalar as dependências** (API e web de uma vez, via workspaces):

```bash
npm install
```

**b) Subir o banco PostgreSQL**, de uma destas formas:

- **Docker Compose:** `docker compose up -d postgres`
- **Docker avulso:**

  ```bash
  docker run --name techdiagnose-pg \
    -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=techdiagnose \
    -p 5432:5432 -v techdiagnose-data:/var/lib/postgresql/data \
    -d postgres:17
  ```

- **PostgreSQL instalado na máquina:** crie o usuário e o banco (ajuste os valores se quiser):

  ```bash
  psql -U postgres -c "CREATE USER \"user\" WITH PASSWORD 'password';"
  psql -U postgres -c "CREATE DATABASE techdiagnose OWNER \"user\";"
  ```

**c) Configurar as variáveis de ambiente:**

```bash
cp apps/api/.env.example apps/api/.env          # Windows (PowerShell): Copy-Item apps/api/.env.example apps/api/.env
```

Edite `apps/api/.env`:

| Variável | Para que serve | Valor de desenvolvimento |
|---|---|---|
| `PORT` | Porta da API | `3000` (padrão se omitida) |
| `DATABASE_URL` | Conexão com o PostgreSQL | Docker: `postgresql://postgres:postgres@localhost:5432/techdiagnose?schema=public` · PostgreSQL local: `postgresql://user:password@localhost:5432/techdiagnose?schema=public` |
| `JWT_SECRET` | Segredo que assina os tokens de login | Qualquer texto longo e aleatório (veja abaixo) |
| `JWT_EXPIRES_IN` | Validade do token | `1d` |
| `CORS_ORIGIN` | Endereço do frontend que pode chamar a API | `http://localhost:5173` |

Para gerar um `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

A API **recusa subir** se alguma variável obrigatória faltar, apontando qual. O `apps/web/.env` é opcional: em
desenvolvimento o Vite já encaminha `/api` para `http://localhost:3000`.

**d) Criar as tabelas e os usuários de demonstração:**

```bash
npm run prisma:generate      # gera o cliente do Prisma a partir do schema.prisma
npm run prisma:migrate       # aplica as 3 migrations (cria User, Incident e Diagnosis)
npm run prisma:seed          # cria os usuários de teste (Admin, Tech, User) e chamados de exemplo
```

**e) Subir a API e o frontend** (dois terminais):

```bash
# terminal 1
npm run dev:api              # http://localhost:3000  (reinicia sozinha ao salvar arquivos)

# terminal 2
npm run dev:web              # http://localhost:5173
```

Confira a API em `http://localhost:3000/api/health`: deve responder `{"status":"ok"}`.

<a id="contas-demo"></a>

### 5.4 👤 Contas de demonstração

O comando `npm run prisma:seed` (ou o `docker compose up`) já cria **um usuário de cada papel** e alguns chamados de
exemplo:

| E-mail | Senha | Papel |
|---|---|---|
| `admin@techdiagnose.com` | `123456` | `ADMIN` |
| `tecnico@techdiagnose.com` | `123456` | `TECH` |
| `usuario@techdiagnose.com` | `123456` | `USER` |

O seed pode ser executado mais de uma vez sem duplicar nada. O cadastro pela tela cria sempre `USER`; o `ADMIN` promove
outros usuários em **Gerenciar Usuários** (o novo papel vale a partir do **próximo login** do usuário promovido). A
senha `123456` é só para demonstração.

### 5.5 Rodar os testes

```bash
npm test                     # API + web. Não precisam de banco nem de servidor rodando.
```

<a id="roteiro"></a>

### 5.6 🧪 Roteiro de teste manual

1. Abra `http://localhost:5173` e entre como `usuario@techdiagnose.com` (ou clique em **Criar conta**).
2. Clique em **Relatar Novo Problema** e preencha, por exemplo:
   - Título: `Computador com problemas`
   - Equipamento: `Desktop Dell`
   - Descrição: `Computador lento e sem internet`
3. Na Dashboard, clique em **Executar Diagnóstico** no card do chamado.
4. Você chega à tela de diagnóstico com 4 hipóteses (2 da KS1_Hardware, 2 da KS2_Network), cada uma com 55% e uma
   evidência (a tabela da [seção 3](#exemplo)).
5. Teste outros relatos. Textos que ativam cada especialista:

| Especialista | Exemplo de descrição |
|---|---|
| KS1_Hardware | `O notebook está aquecendo, fazendo barulho e desliga sozinho` |
| KS2_Network | `Estou offline: o wi-fi conecta mas o site não abre` |
| KS3_OperatingSystem | `Tela azul toda vez que ligo o Windows` |
| KS4_Software | `O Excel está fechando sozinho e dá erro ao abrir a planilha` |
| KS5_Security | `Arquivo bloqueado, acesso negado e um pop-up de vírus` |
| Evidência que refuta (KS2) | `A internet está funcionando, mas o site não abre` (a hipótese de rede cai para 25% e ganha uma evidência **Refuta**) |

6. Saia e entre como `tecnico@techdiagnose.com`: você verá a fila de todos os chamados, poderá mudar o status e
   **confirmar ou descartar** hipóteses.
7. Entre como `admin@techdiagnose.com` e abra **Gerenciar Usuários** para alterar papéis.
8. Para testar a lista de chamados, crie mais de 10 chamados e experimente a busca, o filtro de status e os botões
   **Anterior** / **Próxima**.

### ✅ Deu certo se...

- [ ] `GET /api/health` responde `{"status":"ok"}`
- [ ] Você consegue entrar com as contas de demonstração (ou criar uma conta)
- [ ] Um incidente criado aparece na Dashboard
- [ ] "Executar Diagnóstico" leva à tela com hipóteses, barras de confiança e evidências
- [ ] `npm test` termina sem falhas

---

<a id="estrutura"></a>

## 6. 🗂️ Estrutura do repositório

```text
techdiagnose/
├── package.json                 workspaces e scripts da raiz (dev:*, test, lint, format, prisma:*)
├── README.md                    este arquivo
├── docker-compose.yml           PostgreSQL + API + Web com um comando (Dockerfiles em apps/api e apps/web)
├── eslint.config.mjs            regras do ESLint (flat config) para api e web
├── .prettierrc.json             estilo do Prettier (e .prettierignore, .editorconfig)
├── .github/workflows/ci.yml     CI: npm ci, lint, format:check, testes e build do web
└── apps/
    ├── api/                     BACKEND (Express + Prisma), em ESM
    │   ├── .env.example
    │   ├── Dockerfile
    │   ├── prisma/
    │   │   ├── schema.prisma    modelos User, Incident, Diagnosis
    │   │   ├── seed.js          usuários e chamados de demonstração
    │   │   └── migrations/      uma pasta por mudança no banco
    │   └── src/
    │       ├── server.js        só chama app.listen
    │       ├── app.js           monta Express: cors, json, rotas em /api, errorHandler
    │       ├── config/env.js    lê e valida o .env com Zod
    │       ├── domain/          NÚCLEO: regras puras, sem frameworks
    │       │   ├── entities/    User, Incident, Diagnosis, Fact, Hypothesis, Evidence
    │       │   ├── errors/      erros de domínio (DomainErrors.js)
    │       │   ├── blackboard/  Blackboard.js
    │       │   ├── knowledge-sources/
    │       │   │   ├── KnowledgeSource.js     classe base: canExecute() e execute()
    │       │   │   ├── KS1_Hardware/ ... KS5_Security/
    │       │   │   ├── shared/keywordAnalysis.js   palavras-chave, variações, refutações e confiança
    │       │   │   └── index.js
    │       │   └── control/     ControlComponent.js
    │       ├── application/     CASOS DE USO e PORTAS (interfaces)
    │       │   ├── ports/       UserRepository, IncidentRepository, DiagnosisRepository, HashService, TokenService
    │       │   └── use-cases/   auth/, incidents/, diagnosis/, users/
    │       ├── infra/           IMPLEMENTAÇÕES técnicas das portas
    │       │   ├── database/    client do Prisma e repositórios Prisma*
    │       │   └── security/    BcryptHashService, JwtTokenService
    │       └── interfaces/http/ ENTRADA HTTP
    │           ├── controllers/ traduzem HTTP <-> casos de uso
    │           ├── middlewares/ authMiddleware, roleMiddleware, errorHandler, handleDomainError
    │           ├── routes/      *Routes.js e index.js (montagem das dependências)
    │           └── validators/  schemas Zod
    └── web/                     FRONTEND (React + Vite + Tailwind)
        ├── Dockerfile, nginx.conf
        └── src/
            ├── main.jsx, App.jsx
            ├── pages/           Login, Register, Dashboard, CreateIncident, IncidentList,
            │                    IncidentDetails, DiagnosisResult, AdminUsers
            ├── components/      StatusBadge
            ├── routes/          AppRoutes.jsx, ProtectedRoute.jsx
            ├── contexts/        AuthContext.jsx (sessão do usuário)
            ├── services/api.js  instância do Axios (token JWT e tratamento de 401)
            └── tests/
```

Os testes ficam em pastas `tests/` ao lado do código que testam (por exemplo `domain/blackboard/tests/`).

---

<a id="camadas"></a>

## 7. 🏛️ Arquitetura em camadas

O backend segue uma arquitetura em camadas (inspirada em Clean/Hexagonal Architecture). A ideia central: **o núcleo
(domínio) não conhece o mundo externo.** Banco, HTTP e criptografia são detalhes plugados nas bordas.

```text
  HTTP (Express)                                              Banco / bibliotecas
       |                                                             ^
       v                                                             |
 interfaces/http  ---->  application  ---->  domain  <----  infra  --+
 (controllers,           (casos de uso,      (entidades,    (Prisma, bcrypt, jwt)
  rotas, validators)      portas)             Blackboard,    implementa as PORTAS
                                              KS, Control)   definidas em application
```

| Camada | Contém | Pode importar | **Não** pode importar |
|---|---|---|---|
| `domain` | Entidades, erros, Blackboard, KS, Control | Só `domain` e JavaScript puro (`node:crypto` é aceito) | Express, Prisma, Zod, bcrypt, jsonwebtoken, `application`, `infra`, `interfaces`, `config` |
| `application` | Casos de uso e portas | `domain` | Express, Prisma, bcrypt, jsonwebtoken |
| `infra` | Repositórios Prisma, bcrypt, JWT | `domain`, `application` (portas) | `interfaces` |
| `interfaces/http` | Controllers, rotas, middlewares, validators | Tudo acima | Regra de negócio (controller só orquestra) |

**Portas e adaptadores, em uma frase:** a porta (`application/ports/UserRepository.js`) diz *o que* o caso de uso
precisa ("buscar usuário por e-mail"); o adaptador (`infra/database/repositories/PrismaUserRepository.js`) diz *como*
isso é feito com o Prisma. Em testes, trocamos o adaptador por um falso. É por isso que os testes dos casos de uso
não precisam de banco.

**Onde as dependências são montadas:** nos arquivos `interfaces/http/routes/*Routes.js` (injeção manual:
cria o repositório, entrega ao caso de uso, entrega ao controller).

**Quem garante a regra:** `src/tests/domainPurity.test.js` falha se algum arquivo de `domain/` importar um framework
ou outra camada.

---

<a id="requisicao"></a>

## 8. 🔄 Como uma requisição percorre o sistema

Exemplo: o usuário clica em **Executar Diagnóstico**.

1. `IncidentList.jsx` chama `api.post('/incidents/<id>/diagnose')` (Axios, que injeta o token JWT).
2. O proxy do Vite (ou o nginx, no Docker) encaminha para `POST /api/incidents/<id>/diagnose` na API.
3. `authMiddleware` valida o token e preenche `req.user = { id, role, email }` (401 se inválido).
4. `DiagnosisController.run` chama `RunDiagnosis.execute({ incidentId, userId })`. Não tem regra de negócio.
5. `RunDiagnosis`:
   1. busca o incidente com `incidentRepository.findById(incidentId, userId)`. Se não existir **ou for de outro
      usuário**, lança `IncidentNotFoundError` (vira 404);
   2. cria um `Blackboard` novo com título, descrição e equipamento;
   3. cria as 5 KS (a ordem da lista é a prioridade) e entrega ao `ControlComponent`;
   4. `control.run(blackboard)` faz o loop e devolve `{ state, iterations, finishedBy }`;
   5. valida e salva via `diagnosisRepository.create(...)`, que grava o `state` direto na coluna Json.
6. O controller responde `201 { diagnosis }`; o frontend redireciona para `/incidents/<id>/diagnosis`.
7. `DiagnosisResult.jsx` chama `GET /incidents/<id>/diagnosis` e desenha os cards.

---

<a id="api"></a>

## 9. 🌐 API HTTP

Base: `http://localhost:3000/api`. Corpo e resposta em JSON. Rotas protegidas exigem o cabeçalho
`Authorization: Bearer <token>` (o token vem do login/cadastro).

| Método e caminho | Auth | Corpo | Sucesso |
|---|---|---|---|
| `GET /health` | não | | `200 { status: "ok" }` |
| `POST /auth/register` | não | `{ name, email, password }` | `201 { user, token }` |
| `POST /auth/login` | não | `{ email, password }` | `200 { user, token }` |
| `GET /auth/me` | sim | | `200 { user }` |
| `POST /incidents` | sim | `{ title, description, equipment }` | `201 { incident }` |
| `GET /incidents` | sim | query: `page`, `limit`, `search`, `status` (opcionais; veja abaixo) | `200 { incidents, pagination }` (mais recentes primeiro; `USER` vê só os seus, `TECH`/`ADMIN` veem todos, com `ownerName` e `diagnosisCount`) |
| `GET /incidents/:id` | sim | | `200 { incident }` (inclui `permissions: { canEdit, canDelete }` do usuário logado) |
| `PUT /incidents/:id` | dono | `{ title, description, equipment }` | `200 { incident }` (só com status `OPEN`) |
| `DELETE /incidents/:id` | dono ou ADMIN | | `204` (apaga também os diagnósticos; o dono só com status `OPEN`) |
| `PATCH /incidents/:id/status` | TECH/ADMIN | `{ status }` | `200 { incident }` (respeita a máquina de estados abaixo) |
| `POST /incidents/:id/diagnose` | sim | | `201 { diagnosis }` (executa **e salva**) |
| `GET /incidents/:id/diagnosis` | sim | | `200 { diagnosis }` (o mais recente) |
| `GET /incidents/:id/diagnoses` | sim | | `200 { diagnoses }` (histórico resumido, mais recente primeiro) |
| `GET /incidents/:id/diagnoses/:diagnosisId` | sim | | `200 { diagnosis }` (um diagnóstico específico) |
| `PATCH /incidents/:id/diagnoses/:diagnosisId/hypotheses/:hypothesisId` | TECH/ADMIN | `{ status }` (`CONFIRMED`, `REJECTED` ou `OPEN`) | `200 { diagnosis }` |
| `GET /users` | ADMIN | | `200 { users }` |
| `PATCH /users/:id/role` | ADMIN | `{ role }` | `200 { user }` (o ADMIN não altera o próprio papel) |

### Paginação, busca e filtro

Exemplo: `GET /incidents?page=2&limit=10&search=monitor&status=OPEN`.

| Parâmetro | Padrão | Regra |
|---|---|---|
| `page` | `1` | inteiro ≥ 1 |
| `limit` | `10` | inteiro de 1 a 50 |
| `search` | (sem busca) | até 100 caracteres; procura em **título e equipamento**, sem diferenciar maiúsculas |
| `status` | (todos) | `OPEN`, `IN_PROGRESS` ou `RESOLVED` |

Parâmetros vazios (`?status=`) são ignorados; valores inválidos respondem 400 em português. A resposta traz
`pagination: { page, limit, total, totalPages }`, em que `total` é a quantidade de chamados que atendem aos filtros (não
só os da página). O escopo por dono continua valendo: o `total` de um `USER` conta apenas os chamados dele.

### Máquina de estados do chamado

Definida em `domain/entities/Incident.js` (`STATUS_TRANSITIONS`):

| De | Para | Significado |
|---|---|---|
| `OPEN` | `IN_PROGRESS` | técnico assume o chamado |
| `IN_PROGRESS` | `RESOLVED` | chamado resolvido |
| `IN_PROGRESS` | `OPEN` | devolvido à fila |
| `RESOLVED` | `IN_PROGRESS` | reaberto |

Qualquer outra transição responde 409.

### Revisão de hipóteses

O técnico atua como uma **Knowledge Source humana**. Confirmar grava no quadro uma evidência `SUPPORTS` de origem
`Revisão técnica`; descartar grava uma `REFUTES`; reabrir remove a revisão. Só a revisão mais recente de cada hipótese
fica no quadro, e a hipótese guarda `reviewedBy` e `reviewedAt`.

### Validação e formato das respostas

Regras de validação: `name` mínimo 2; `email` válido; `password` mínimo 6; `title` mínimo 3; `description` mínimo 10;
`equipment` mínimo 2.

Formato de um `diagnosis`: `{ id, incidentId, state, iterations, finishedBy, createdAt }`, em que `finishedBy` é
`"NO_MORE_ACTIONS"` (terminou naturalmente) ou `"MAX_ITERATIONS_REACHED"` (cortado pelo limite) e `state` é o JSON
da [seção 3](#exemplo).

### Erros

Sempre `{ "error": "mensagem em português" }`. Erros de validação trazem também `details` (campo e mensagem).

| Status | Quando |
|---|---|
| 400 | Dados inválidos |
| 401 | Sem token, token inválido/expirado ou credenciais erradas |
| 403 | Papel sem permissão (ex.: `USER` mudando status, `TECH` editando chamado de outro) |
| 404 | Incidente inexistente **ou de outro usuário** (de propósito, para não revelar que existe); diagnóstico, hipótese ou usuário inexistente |
| 409 | E-mail já cadastrado; transição de status não permitida; editar/excluir chamado que não está `OPEN` |
| 500 | Erro inesperado (`{ "error": "Erro interno do servidor" }`; o detalhe vai para o log) |

---

<a id="banco"></a>

## 10. 🗄️ Banco de dados

Três tabelas, em cadeia:

```text
User 1 ---- N Incident 1 ---- N Diagnosis
```

| Tabela | Campos principais |
|---|---|
| `User` | `id` (uuid), `name`, `email` (único), `password` (hash bcrypt), `role` (`USER`/`TECH`/`ADMIN`), datas |
| `Incident` | `id`, `title`, `description`, `equipment`, `status` (`OPEN`/`IN_PROGRESS`/`RESOLVED`, padrão `OPEN`), `userId`, datas |
| `Diagnosis` | `id`, `incidentId`, `state` (**JSONB**: o resultado de `getState()`), `iterations`, `finishedBy`, `createdAt` |

Pontos de atenção:

- **O Blackboard não é uma tabela.** Fatos, hipóteses e evidências vivem dentro do JSON `Diagnosis.state`.
- Um incidente pode ter **vários** diagnósticos (cada "Executar Diagnóstico" cria um novo); a leitura devolve o mais recente.
- As chaves estrangeiras usam `ON DELETE RESTRICT`: a exclusão de um incidente apaga seus diagnósticos na mesma
  transação, e não é possível apagar um usuário que tenha incidentes.
- O schema é gerenciado por **migrations versionadas** do Prisma (`apps/api/prisma/migrations`).

---

<a id="frontend"></a>

## 11. 🎨 Frontend

| Rota | Página | Acesso | O que faz |
|---|---|---|---|
| `/login` | `Login.jsx` | público | Entrar |
| `/register` | `Register.jsx` | público | Criar conta |
| `/dashboard` | `Dashboard.jsx` | logado | Boas-vindas, botão "Relatar Novo Problema" e lista de chamados (`IncidentList.jsx`) com busca, filtro de status e paginação |
| `/incidents/new` | `CreateIncident.jsx` | logado | Formulário de novo chamado |
| `/incidents/:id` | `IncidentDetails.jsx` | logado | Detalhes, histórico de diagnósticos, status e ações permitidas ao papel |
| `/incidents/:id/edit` | `CreateIncident.jsx` | logado | Edição de um chamado `OPEN` |
| `/incidents/:id/diagnosis` | `DiagnosisResult.jsx` | logado | Resultado do diagnóstico mais recente |
| `/incidents/:id/diagnoses/:diagnosisId` | `DiagnosisResult.jsx` | logado | Um diagnóstico específico do histórico |
| `/admin/users` | `AdminUsers.jsx` | `ADMIN` | Gerenciar papéis dos usuários |
| qualquer outra | | | Redireciona para `/dashboard` |

- **Sessão:** `contexts/AuthContext.jsx` guarda `user`, `token` e `loading`. O token fica no `localStorage`
  (chave `techdiagnose.token`) e, ao abrir o app, a sessão é restaurada com `GET /auth/me`. Hook: `useAuth()`.
- **Rotas protegidas:** `routes/ProtectedRoute.jsx` manda para `/login` se não houver usuário e, quando recebe `roles`,
  devolve à Dashboard quem não tem o papel exigido.
- **Chamadas à API:** sempre por `services/api.js`. Ele injeta `Authorization: Bearer <token>` e, em resposta 401
  fora do login/cadastro, limpa o token e leva para `/login`.
- **Lista de chamados:** a busca é aplicada 300 ms depois de parar de digitar (ou com Enter); mudar a busca ou o filtro
  volta para a página 1; a caixa de busca não perde o foco enquanto a lista recarrega.
- **Idioma:** toda a interface e as mensagens de erro exibidas ao usuário estão em português do Brasil.
- **Visual:** Tailwind com paleta slate (neutros) e teal (destaque); cards brancos sobre fundo `slate-100`.

---

<a id="testes"></a>

## 12. ✅ Testes e qualidade

```bash
npm test                              # API + web
npm run test:api                      # só a API
npm run test:web                      # só o web
npm run test -w apps/api -- KS1       # só arquivos cujo nome contém "KS1"
```

| Suíte | Testes | Arquivos |
|---|---|---|
| **API** | **612** | 28 |
| **Web** | **60** | 7 |
| **Total** | **672** | 35 |

| O que é testado | Onde | Como |
|---|---|---|
| Entidades, Blackboard, Control | `domain/**/tests/` | Unitários, JS puro |
| Cada Knowledge Source | `domain/knowledge-sources/KS*/tests/` | Um contrato comum (`tests/ksTestHelpers.js`: palavras-chave, variações, refutação, idempotência) mais casos específicos |
| Pureza do domínio | `src/tests/domainPurity.test.js` | Falha se o domínio importar framework ou outra camada |
| Casos de uso | `application/use-cases/**/tests/` | Repositórios falsos |
| Controllers | `interfaces/http/controllers/tests/` | Casos de uso e `res` falsos |
| Rotas HTTP de ponta a ponta | `src/tests/*.routes.test.js` | Supertest + **Prisma falso em memória** (`vi.mock` do client) |
| Repositórios Prisma | `src/tests/Prisma*.test.js` | Cliente Prisma falso |
| Telas e componentes | `apps/web/src/tests/` | Testing Library + jsdom, API mockada |

A suíte automatizada **não usa o PostgreSQL real**, então roda igual em qualquer máquina. O fluxo contra o banco real é
conferido pelo [roteiro manual](#roteiro).

### Lint e formatação

| Comando | O que faz |
|---|---|
| `npm run lint` | ESLint em `apps/api` e `apps/web` (0 avisos) |
| `npm run lint:fix` | Corrige sozinho o que o ESLint sabe corrigir |
| `npm run format` | Prettier reescreve os arquivos (aspas simples, `;`, vírgula final, até 120 colunas) |
| `npm run format:check` | Só confere a formatação, sem alterar nada |

### Integração contínua

O workflow `.github/workflows/ci.yml` roda a cada push ou pull request na `main` (Node 20 e 22): `npm ci`, lint,
checagem de formatação, `npm test` e build do frontend.

---

<a id="convencoes"></a>

## 13. 📐 Convenções do projeto

- **Idioma:** código (classes, variáveis, rotas, tabelas) em **inglês**. Textos da interface, mensagens de erro da API e
  dados de domínio (palavras-chave e descrições de hipóteses) em **português do Brasil**. Exceção: as pastas e classes das
  KS têm underscore (`KS1_Hardware`).
- **JavaScript puro**, sem TypeScript. No backend (ESM) os imports levam a extensão (`'./arquivo.js'`).
- **Arquitetura limpa:** o domínio não importa frameworks; os controllers só validam a entrada, chamam um caso de uso e
  traduzem erros; os casos de uso dependem só de portas e do domínio e devolvem objetos simples.
- **Control Component e KS:** o `ControlComponent` não tem conhecimento de TI (nem em comentários) e as KS são
  independentes entre si.
- **Erros de domínio** (`domain/errors/DomainErrors.js`) são traduzidos para HTTP:

  | Erro | HTTP |
  |---|---|
  | `ValidationError` | 400 |
  | `InvalidCredentialsError` | 401 |
  | `IncidentNotFoundError`, `DiagnosisNotFoundError` | 404 |
  | `EmailAlreadyExistsError` | 409 |

- **Isolamento por usuário:** todo acesso a incidente ou diagnóstico passa pelo `userId` do token.
- **Banco e segredos:** migrations só para frente; `.env` nunca vai para o repositório.
- **Estilo:** ESLint + Prettier (veja a [seção 12](#testes)).

---

<a id="glossario"></a>

## 14. 📖 Glossário

| Termo | Significado |
|---|---|
| **Incidente** | O problema de TI relatado pelo usuário (título, descrição, equipamento, status). |
| **Diagnóstico** | O resultado salvo de uma execução do motor sobre um incidente. |
| **Blackboard** | O "quadro" em memória onde as KS escrevem fatos, hipóteses e evidências. |
| **Knowledge Source (KS)** | Especialista independente que lê o quadro e escreve nele. |
| **Control Component** | O coordenador que escolhe qual KS executa a cada iteração. |
| **Fato** | Informação objetiva no quadro (o primeiro é o incidente). |
| **Hipótese** | Suspeita de causa, com confiança de 0 a 100. |
| **Evidência** | Justificativa que apoia (`SUPPORTS`) ou refuta (`REFUTES`) uma hipótese. |
| **Iteração** | Uma rodada do loop do Control: uma KS executada. |
| **Caso de uso (use case)** | Uma ação da aplicação (ex.: `RunDiagnosis`), isolada de HTTP e de banco. |
| **Porta (port)** | Interface que o caso de uso exige (ex.: `IncidentRepository`). |
| **Adaptador / infra** | Implementação concreta de uma porta (ex.: `PrismaIncidentRepository`). |
| **Migration** | Arquivo SQL versionado que muda o banco de forma controlada. |
| **JWT** | Token assinado que prova a identidade nas chamadas à API. |

---

<a id="referencias"></a>

## 15. 📚 Referências

- Buschmann, F. et al. *Pattern-Oriented Software Architecture, Volume 1: A System of Patterns* (1996): o padrão Blackboard.
- Erman, L. D. et al. *The Hearsay-II Speech-Understanding System* (1980): o sistema clássico que originou a ideia.
- Martin, R. C. *Clean Architecture* e Cockburn, A. *Hexagonal Architecture* (Ports and Adapters): base da divisão em camadas.
- Documentação: [Prisma](https://www.prisma.io/docs), [Vitest](https://vitest.dev), [Vite](https://vitejs.dev), [React Router](https://reactrouter.com), [Tailwind CSS](https://tailwindcss.com/docs).

---

<a id="autores"></a>

## 16. 👨‍💻 Autores

Projeto desenvolvido por (em ordem alfabética):

1. Ana Clara dos Santos Morais
2. Fernando Maio Novo Pereira Nunes
3. João Matheus Ambrosio Sandi
4. Manuela Ribeiro Rodrigues da Silva
5. Ryan Filipe de Mendonça Borges

### 🎓 Disciplina

**Trabalho Final** da disciplina de **Arquitetura e Padrões de Software**, no **CEFET/RJ**.

<div align="center">

*TechDiagnose: três componentes, cinco especialistas e um quadro-negro.* 🩺

</div>
