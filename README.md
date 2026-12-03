# JusCash Comunicações — JhonathanRowinski

Aplicação web para consultar comunicações processuais de uma base demonstrativa inspirada no Diário de Justiça Eletrônico Nacional (DJEN). O usuário pode criar uma conta, combinar filtros por número CNJ, tribunal e período e selecionar uma comunicação para abrir os detalhes do processo, com o texto integral das movimentações disponíveis.

[Enunciado](ENUNCIADO.md) · [Manual do Usuário (PDF)](docs/web-user-manual.pdf) · [Documentação Técnica da API (PDF)](docs/api-technical-documentation.pdf)

## Visão geral

| Componente | Responsabilidade | Documentação |
| --- | --- | --- |
| Frontend | Cadastro, login, sessão, listagem filtrável e detalhes paginados do processo. A lista acrescenta novos registros pelo botão **Ler mais**. | [`web/`](web/README.md) |
| API | Gerencia contas, emite o token de acesso e oferece consultas de tribunais, comunicações e detalhes de processos. | [`api/`](api/README.md) |
| PostgreSQL | Armazena usuários, tribunais e comunicações. O seed importa os dados do desafio. | [Schema Prisma](api/prisma/schema.prisma) · [Dados de origem](dados/) |
| Documentação | Reúne os PDFs, suas fontes em Markdown e o gerador. | [`docs/`](docs/) |

As telas de login e cadastro são públicas. A listagem e os detalhes exigem uma sessão válida. A partir dos detalhes, o link **Diário Oficial** volta à listagem. O [diretório de problemas](problemas/) e o arquivo [RESPOSTAS.md](RESPOSTAS.md) reúnem os demais materiais do desafio.

## Como rodar

### Requisitos para execução local

- Git, Node.js 24 e npm 11 como ambiente de referência.
- Docker Engine ou Docker Desktop com Docker Compose v2 para iniciar os serviços do projeto.
- PostgreSQL 17 acessível à API. O Compose já fornece essa versão.
- Python 3.12 ou posterior, necessário apenas para regenerar os PDFs.

### 1. Clone o repositório

```sh
git clone https://github.com/JhonathanRowinski/desafio-FS3-JR-2911.git
cd desafio-FS3-JR-2911
```

### 2. Suba a API e o PostgreSQL com Docker Compose

Na **raiz do repositório**, onde fica o [`docker-compose.yaml`](docker-compose.yaml), execute:

```sh
docker compose up --build -d
docker compose ps
```

O container da API aguarda o PostgreSQL ficar saudável, aplica as migrations e importa os dados antes de iniciar o NestJS. Para acompanhar a inicialização, use `docker compose logs -f api postgres`.

O Compose fornece um segredo JWT público para demonstração local. Em produção, configure um segredo próprio com pelo menos 32 bytes e credenciais de banco próprias. Para parar os serviços mantendo os dados do volume `postgres_data`, execute `docker compose down` na raiz.

### 3. Inicie o frontend localmente

Em outro terminal, a partir da **raiz do repositório**:

```sh
cd web
npm ci
```

Ainda em `web/`, copie o arquivo de exemplo se `.env.development.local` ainda não existir.

| Terminal | Comando |
| --- | --- |
| Linux ou macOS | `cp .env.example .env.development.local` |
| PowerShell | `Copy-Item .env.example .env.development.local` |

Mantenha `VITE_API_URL=http://localhost:3000` para a API padrão. Se a API usar outro endereço ou porta, ajuste a variável e reinicie o Vite. Em desenvolvimento, o navegador chama `/api/` no Vite. O proxy remove esse prefixo e encaminha a chamada à API.

```sh
npm run dev
```

### 4. Abra a aplicação e entre

| Recurso | Endereço padrão |
| --- | --- |
| Frontend | [http://localhost:5173](http://localhost:5173) |
| Endereço base da API | `http://localhost:3000` |
| Swagger UI | [http://localhost:3000/api](http://localhost:3000/api) |
| OpenAPI em JSON | [http://localhost:3000/api-json](http://localhost:3000/api-json) |
| PostgreSQL no host | `localhost:5432` |

Se o Vite usar outra porta, abra o endereço mostrado no terminal. Em um banco novo do Compose, use **Cadastre-se** no frontend. Após criar a conta, o sistema tenta entrar automaticamente.

O seed cria a conta abaixo em ambientes com `NODE_ENV` diferente de `production`. O Compose padrão usa `production`, por isso essa conta não é criada automaticamente em um volume novo.

| Conta de teste local | Valor |
| --- | --- |
| E-mail | `teste@juscash.com` |
| Senha | `JusCash@123` |

### Alternativa. Execute a API no host

Para trabalhar no backend com recarga automática, pare o container da API se estiver em execução. Na **raiz**:

```sh
docker compose stop api
docker compose up -d postgres
docker compose ps postgres
cd api
npm ci
```

Em `api/`, copie `.env.example` para `.env` se o arquivo ainda não existir. Use `cp .env.example .env` no Linux ou macOS e `Copy-Item .env.example .env` no PowerShell.

| Variável | Configuração local |
| --- | --- |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/juscash?schema=public` para o PostgreSQL padrão do Compose. |
| `JWT_SECRET` | Segredo de pelo menos 32 bytes. Gere um valor com o comando abaixo e salve a saída em `api/.env`. |
| `JWT_EXPIRES_IN_SECONDS` | `3600` no arquivo de exemplo. |
| `NODE_ENV` | `development` para execução local e criação da conta de teste pelo seed. |
| `PORT` | Opcional, com padrão `3000`. Se alterada, atualize `VITE_API_URL` no frontend. |

```sh
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Aguarde o PostgreSQL ficar saudável e execute em `api/`:

```sh
npm run db:generate
npm run db:migrate
npm run db:seed
npm run start:dev
```

Em outro terminal, siga a [etapa de instalação e execução do frontend](#3-inicie-o-frontend-localmente).

### Testes, lint e build

| Em `api/` | Finalidade |
| --- | --- |
| `npm run test` | Executa os testes unitários com Jest. |
| `npm run test:cov` | Gera a cobertura dos testes unitários. |
| `npm run test:integration` | Prepara o banco de testes e executa as suítes HTTP. |
| `npm run lint` | Verifica o código com ESLint. |
| `npm run build` | Compila a API. |

Para a integração, execute `npm run db:generate` em `api/` e configure `JWT_SECRET`, `JWT_EXPIRES_IN_SECONDS` e `TEST_DATABASE_URL` no `.env`. Use o banco separado `juscash_test`, por exemplo `postgresql://postgres:postgres@localhost:5432/juscash_test?schema=public` com o Compose local. Se o banco ainda não existir, o script precisa de permissão para criá-lo. Execute com `NODE_ENV=development` ou `test`.

| Em `web/` | Finalidade |
| --- | --- |
| `npm run lint` | Verifica o código com ESLint. |
| `npm run build` | Verifica os tipos e gera o frontend estático em `dist/`. |
| `npm run preview` | Serve localmente o build gerado. |

Para compilar o frontend, configure `VITE_API_URL` no ambiente ou em `.env.production.local` com o endereço que o navegador deverá acessar. Em publicação, sirva `index.html` nos acessos diretos às rotas da interface. Veja a [configuração de build e publicação](web/README.md#verificações-e-build).

## Exemplos de requisições à API

Os exemplos usam `http://localhost:3000` e os dados importados pelo seed. No [Swagger UI](http://localhost:3000/api), faça login e informe o `accessToken` no botão **Authorize** para executar as consultas protegidas.

| Método e rota | Acesso | Resultado |
| --- | --- | --- |
| `POST /auth/cadastro` | Público | Cria a conta e retorna `201`. E-mail já cadastrado retorna `409`. |
| `POST /auth/login` | Público | Retorna `accessToken` e `name`. Credenciais inválidas retornam `401`. |
| `GET /tribunais` | Bearer JWT | Lista as siglas e os nomes dos tribunais. |
| `GET /comunicacoes` | Bearer JWT | Lista comunicações paginadas por número, tribunal e período. |
| `GET /processos/:numero` | Bearer JWT | Retorna `header` e `communications`. Um CNJ válido sem registros associados retorna `404`. |

### Cadastro e login

Exemplo em Bash. Se a conta já existir, execute apenas o login e use a senha correspondente.

```bash
BASE_URL='http://localhost:3000'

curl -fsS -i "$BASE_URL/auth/cadastro" \
  -H 'Content-Type: application/json' \
  --data '{"name":"Maria da Silva","email":"maria@example.com","password":"SenhaLocal123"}'

TOKEN=$(curl -fsS "$BASE_URL/auth/login" \
  -H 'Content-Type: application/json' \
  --data '{"email":"maria@example.com","password":"SenhaLocal123"}' |
  node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).accessToken')
```

### Consultas autenticadas

```bash
# Listar tribunais
curl -fsS -H "Authorization: Bearer $TOKEN" "$BASE_URL/tribunais"

# Combinar processo, tribunal e período
curl -fsS -G -H "Authorization: Bearer $TOKEN" "$BASE_URL/comunicacoes" \
  --data-urlencode 'numeroProcesso=8386479-14.2021.8.26.0432' \
  --data-urlencode 'tribunal=TJSP' \
  --data-urlencode 'dataInicio=2025-06-01' \
  --data-urlencode 'dataFim=2025-07-31' \
  --data-urlencode 'page=1' \
  --data-urlencode 'pageSize=10'

# Abrir os detalhes e a primeira página de movimentações
curl -fsS -H "Authorization: Bearer $TOKEN" \
  "$BASE_URL/processos/8386479-14.2021.8.26.0432?page=1&pageSize=10"
```

<details>
<summary>Exemplos equivalentes no PowerShell</summary>

```powershell
$api = 'http://localhost:3000'
$credentials = @{ email = 'maria@example.com'; password = 'SenhaLocal123' }
$account = $credentials + @{ name = 'Maria da Silva' }

# Pule o cadastro se a conta já existir
Invoke-RestMethod -Method Post -Uri "$api/auth/cadastro" -ContentType 'application/json' -Body ($account | ConvertTo-Json)
$session = Invoke-RestMethod -Method Post -Uri "$api/auth/login" -ContentType 'application/json' -Body ($credentials | ConvertTo-Json)
$auth = @{ Authorization = "Bearer $($session.accessToken)" }

Invoke-RestMethod -Uri "$api/tribunais" -Headers $auth
$filters = 'numeroProcesso=8386479-14.2021.8.26.0432&tribunal=TJSP&dataInicio=2025-06-01&dataFim=2025-07-31&page=1&pageSize=10'
Invoke-RestMethod -Uri "$api/comunicacoes?$filters" -Headers $auth
Invoke-RestMethod -Uri "$api/processos/8386479-14.2021.8.26.0432?page=1&pageSize=10" -Headers $auth
```

</details>

As datas dos filtros são inclusivas e usam `YYYY-MM-DD`. A API aceita CNJ com máscara ou 20 dígitos. As consultas paginadas retornam `items`, `page`, `pageSize`, `totalItems` e `totalPages`. O padrão é página 1 com 10 itens, o máximo é 50 itens por página e o deslocamento máximo é de 1.000 registros. A aplicação web solicita 10 itens por página.

## Decisões técnicas

| Decisão | Motivo e consequência |
| --- | --- |
| NestJS 11 e TypeScript 5 em um monólito modular | Autenticação, usuários, tribunais, comunicações e processos têm responsabilidades separadas e compartilham o serviço HTTP. Controllers e DTOs definem os contratos, services coordenam as operações e repositórios acessam o banco. |
| React 19, TypeScript 6, Vite 8 e React Router | O frontend organiza telas, rotas e consultas por funcionalidade. Páginas, handlers e repositórios separam interação, fluxo de consulta e acesso HTTP. O Vite oferece recarga rápida e proxy local. |
| Axios e Context API | Um cliente HTTP compartilhado envia o Bearer token nas requisições protegidas. O contexto disponibiliza a sessão à interface e aos guards. A API valida a autorização. |
| Prisma 6 e PostgreSQL 17 | Migrations versionam a estrutura. Uma chave estrangeira liga cada comunicação a um tribunal. Índices por CNJ, tribunal e data dão suporte aos filtros. O CNJ é texto para preservar os zeros à esquerda, e a data usa `DATE` para representar o dia civil. |
| Processo derivado das comunicações | Os detalhes combinam dados da comunicação mais recente e o histórico, dispensando uma entidade de processo separada. O resultado depende das comunicações disponíveis na base. |
| Argon2id e JWT com expiração | A API armazena hashes de senha e emite tokens assinados. O cliente encerra a sessão ao sair ou quando ela deixa de ser válida. A API atual não possui rotas de renovação ou revogação de token. |
| Paginação por página e tamanho | A listagem acrescenta lotes com **Ler mais**, e o histórico usa controles numerados. O limite de deslocamento restringe a janela de consulta disponível. |
| SCSS Modules, Lucide, React DayPicker e React Loading Skeleton | Os estilos ficam próximos dos componentes. As bibliotecas oferecem ícones, seleção de intervalo e feedback de carregamento sem exigir um kit completo de interface. |

## Documentação e manuais

| Material | Arquivo |
| --- | --- |
| Manual do Usuário | [PDF](docs/web-user-manual.pdf) · [Fonte Markdown](docs/web/user-manual.md) |
| Documentação Técnica da API | [PDF](docs/api-technical-documentation.pdf) · [Fonte Markdown](docs/api/technical-documentation.md) |
| Instruções por componente | [API](api/README.md) · [Frontend](web/README.md) |
| Materiais do desafio | [Enunciado](ENUNCIADO.md) · [Respostas](RESPOSTAS.md) · [Registro de uso de IA](AI_USAGE.md) |

### Regenerar os PDFs

Caso queira alterar ou gerar novamente as documentações em PDF, na **raiz do repositório**, com Python 3.12 ou posterior:

```sh
python -m pip install -r docs/scripts/requirements.txt
python docs/scripts/generate-docs.py
```

O gerador lê os arquivos Markdown e os recursos locais e grava os dois PDFs diretamente em `docs/`. Para gerar apenas um documento:

```sh
python docs/scripts/generate-docs.py api
python docs/scripts/generate-docs.py web
```
