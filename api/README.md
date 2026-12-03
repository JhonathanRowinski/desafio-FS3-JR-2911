# API JusCash Comunicações

A API permite que advogados criem uma conta, façam login e consultem comunicações processuais importadas dos dados do case. A busca oferece filtros por número CNJ, tribunal e período. A consulta de um processo reúne os dados da comunicação mais recente e suas movimentações paginadas.

O NestJS 11 organiza a aplicação em módulos TypeScript 5. O Prisma ORM 6 gerencia a persistência de usuários, tribunais e comunicações no PostgreSQL 17. As senhas são armazenadas com hash Argon2id. O login emite um JWT assinado com HS256 para acesso às rotas protegidas. A configuração padrão do projeto define uma validade de uma hora (3.600 segundos), ajustável pela variável de ambiente `JWT_EXPIRES_IN_SECONDS`.

## Requisitos

| Modalidade | Requisitos |
| --- | --- |
| API e banco no Docker | Docker Engine ou Docker Desktop com Docker Compose v2 ou posterior. A imagem da API fornece Node.js 24 e npm 11. A imagem do banco fornece PostgreSQL 17. |
| API executada localmente | Node.js 24 e npm 11 como ambiente de referência, com acesso ao PostgreSQL 17. O banco pode rodar no Docker Compose. |

## Instalação e execução

### API e banco no Docker Compose

Depois de clonar o repositório, execute na **raiz**, onde fica o `docker-compose.yaml`.

```sh
docker compose up --build -d
docker compose ps
docker compose logs -f api postgres
```

O serviço `api` aguarda o PostgreSQL ficar saudável e executa as migrations e os seeds automaticamente antes de iniciar o NestJS. Essas etapas já fazem parte da inicialização. O volume nomeado `postgres_data` mantém os registros após a recriação dos containers e após `docker compose down`.

Para facilitar a execução e a avaliação do projeto, optei por disponibilizar um valor padrão para `JWT_SECRET` no Docker Compose (`juscash-local-development-secret`), permitindo a inicialização dos serviços sem a necessidade de configurar previamente um arquivo `.env`.

O valor, por ser público, não é seguro para ambientes de produção. Sua utilização é destinada exclusivamente à demonstração local do projeto. Em um ambiente de deploy, deve ser substituído por um segredo próprio e seguro, configurado por meio das variáveis de ambiente da plataforma de hospedagem.

Para encerrar os serviços mantendo o volume, execute na **raiz**.

```sh
docker compose down
```

**Atenção:** a utilização de `docker compose down -v` remove o volume persistente do PostgreSQL, excluindo os dados armazenados nesse volume.

### API executada localmente

1. Na **raiz do repositório**, caso o container da API esteja em execução, encerre-o para evitar conflitos na porta 3000.

   ```sh
   docker compose stop api
   ```

2. Ainda na **raiz do repositório**, inicie apenas o PostgreSQL. Aguarde o serviço aparecer como saudável.

   ```sh
   docker compose up -d postgres
   docker compose ps postgres
   ```

3. No diretório **`api/`**, instale as dependências do lockfile.

   ```sh
   npm ci
   ```

4. Ainda em **`api/`**, copie `.env.example` para `.env`. Use o comando do seu terminal.

   **Linux**

   ```sh
   cp .env.example .env
   ```

   **PowerShell**

   ```powershell
   Copy-Item .env.example .env
   ```

   Configure `DATABASE_URL` e `JWT_SECRET` conforme a tabela de variáveis abaixo. Para gerar um valor aleatório para `JWT_SECRET`, execute:

   ```sh
   node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

   Copie o valor gerado para a variável `JWT_SECRET` no arquivo `.env`.

5. Em **`api/`**, gere o Prisma Client, aplique as migrations, importe os dados e inicie a API em desenvolvimento.

   ```sh
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   npm run start:dev
   ```

   Com a API rodando no host, use `localhost:5432` para acessar a porta publicada do banco. Dentro do Compose, a API usa `postgres:5432`, o nome do serviço na rede interna.

6. Para executar a versão compilada, configure `NODE_ENV=production` e execute em **`api/`**.

   ```sh
   npm run build
   npm run start:prod
   ```

   Se estiver preparando um banco novo para produção, configure a URL desse banco e `NODE_ENV=production` antes de executar `npm run db:migrate` e `npm run db:seed`.

### URLs locais

| Recurso | Endereço |
| --- | --- |
| URL base da API | http://localhost:3000 |
| Swagger UI | http://localhost:3000/api |
| OpenAPI em JSON | http://localhost:3000/api-json |

### Documentação interativa — Swagger

A API disponibiliza uma documentação interativa por meio do Swagger UI, permitindo consultar os endpoints implementados, seus parâmetros, modelos de entrada e saída, códigos de resposta HTTP e requisitos de autenticação.

Com a API em execução, acesse:

**[http://localhost:3000/api](http://localhost:3000/api)**

O Swagger permite realizar requisições diretamente pelo navegador, sem a necessidade de instalar ferramentas adicionais, como Postman ou Insomnia.

Para testar os endpoints:

1. Expanda o endpoint `POST /auth/cadastro`, clique em **Try it out**, preencha os dados de cadastro e clique em **Execute**. Caso já possua uma conta, ignore esta etapa.
2. Expanda o endpoint `POST /auth/login`, clique em **Try it out**, informe o e-mail e a senha cadastrados e execute a requisição.
3. Copie o valor da propriedade `accessToken` retornada no corpo da resposta.
4. Clique no botão **Authorize**, localizado na parte superior da página.
5. Informe o token JWT recebido, sem adicionar manualmente o prefixo `Bearer`, e confirme a autorização.
6. Expanda qualquer endpoint protegido, clique em **Try it out**, informe os parâmetros necessários e execute a requisição.

Após a autorização, o Swagger adicionará automaticamente o cabeçalho `Authorization: Bearer` às requisições que exigem autenticação.

Caso o token expire, realize um novo login e atualize a autorização no Swagger.

A especificação OpenAPI também está disponível em formato JSON no endereço [http://localhost:3000/api-json](http://localhost:3000/api-json), podendo ser utilizada para importar a documentação em outras ferramentas compatíveis.

### Variáveis de ambiente

As URLs abaixo usam as credenciais públicas do PostgreSQL local definido no Compose.

| Variável | Finalidade | Desenvolvimento | Testes | Produção |
| --- | --- | --- | --- | --- |
| `DATABASE_URL` | Conexão do Prisma com o banco da aplicação. | `postgresql://postgres:postgres@localhost:5432/juscash?schema=public` | A integração substitui esse valor por `TEST_DATABASE_URL`. | O Compose usa o host `postgres`. Em deploy, use a URL e as credenciais do banco do ambiente. |
| `TEST_DATABASE_URL` | Conexão exclusiva das suítes de integração. | Opcional para iniciar a API. | Exemplo local: `postgresql://postgres:postgres@localhost:5432/juscash_test?schema=public`. O nome do banco deve ser `juscash_test`. | Dispensável para iniciar a API. |
| `JWT_SECRET` | Chave de assinatura HS256 com, no mínimo, 32 bytes. | Gere uma chave local para `api/.env` ou use o valor público do Compose para demonstração. | Configure uma chave de teste com pelo menos 32 bytes. | Defina um segredo exclusivo e seguro. |
| `JWT_EXPIRES_IN_SECONDS` | Validade do token em segundos. A variável é obrigatória e aceita um inteiro positivo dentro do limite seguro do JavaScript. | O `.env.example` fornece `3600`. Ajuste em `api/.env`. | O teste de integração de login verifica se a duração do JWT corresponde ao valor configurado nesta variável. | Defina a duração no ambiente. No Compose, ajuste no serviço `api`, que vem com `3600`. |
| `NODE_ENV` | Ambiente da aplicação, avaliado pelo seed e pelos scripts de teste. | `development` | `test` | `production`, definido pelo Compose. |
| `PORT` | Porta HTTP da API. | Opcional, com padrão `3000`. | As suítes HTTP inicializam a aplicação de teste. | O Compose define e publica `3000`. |

### Usuário de demonstração

O seed cria o usuário de demonstração quando `NODE_ENV` é diferente de `production`.

| Campo | Valor |
| --- | --- |
| E-mail | `teste@juscash.com` |
| Senha | `JusCash@123` |

Na execução padrão via Docker Compose, `NODE_ENV=production` impede a criação automática desse usuário. Em um banco novo do Compose, cadastre sua conta em `POST /auth/cadastro` antes de fazer login.

O usuário de demonstração é destinado exclusivamente aos ambientes locais de desenvolvimento e teste.

## Testes e verificações

Execute os comandos em **`api/`**, depois de instalar as dependências.

| Comando | Finalidade |
| --- | --- |
| `npm run test` | Executa os testes unitários. |
| `npm run test:watch` | Executa os testes unitários em modo watch. |
| `npm run test:cov` | Gera a cobertura unitária em `coverage/unit/`. |
| `npm run test:integration` | Prepara o banco de testes e executa as suítes HTTP. |
| `npm run lint` | Verifica o código com ESLint. |
| `npm run build` | Compila a API e gera o entry point `dist/src/main.js`. |

Antes de rodar a integração, gere o Prisma Client com `npm run db:generate` e configure `JWT_SECRET`, `JWT_EXPIRES_IN_SECONDS` e `TEST_DATABASE_URL`. O banco `juscash_test` deve estar isolado do banco da aplicação.

O script acessa o banco administrativo `postgres` para verificar se `juscash_test` existe. Caso precise criá-lo, o usuário do banco deve ter permissão de criação e `NODE_ENV` deve ser `local`, `development` ou `test`. Em seguida, o script aplica as migrations ao banco de testes e executa as suítes. A execução é bloqueada quando `NODE_ENV=production`.

## Exemplos de requisições

Os exemplos partem de uma API em `http://localhost:3000` e de um banco preparado pelos seeds. Os comandos HTTP podem ser executados de qualquer diretório. No PowerShell, use `curl.exe` no lugar de `curl` nos exemplos compartilhados.

As mesmas requisições também podem ser realizadas diretamente pelo Swagger UI, conforme as instruções apresentadas anteriormente.

### Cadastro e login

`POST /auth/cadastro` aceita `name`, `email` e `password`. Informe um e-mail válido e uma senha de pelo menos oito caracteres. O sucesso retorna `201 Created` com corpo vazio. Para um e-mail já cadastrado, a API retorna `409 Conflict`.

`POST /auth/login` retorna `200 OK` com `accessToken` e `name`. Credenciais incorretas retornam `401 Unauthorized`.

**Linux**

```bash
BASE_URL='http://localhost:3000'

printf '%s' '{"name":"Maria da Silva","email":"maria@example.com","password":"SenhaLocal123"}' |
  curl -sS -i -H 'Content-Type: application/json' --data-binary '@-' "$BASE_URL/auth/cadastro"

printf '%s' '{"email":"maria@example.com","password":"SenhaLocal123"}' |
  curl -sS -H 'Content-Type: application/json' --data-binary '@-' "$BASE_URL/auth/login"
```

**PowerShell**

```powershell
$BASE_URL = 'http://localhost:3000'

'{"name":"Maria da Silva","email":"maria@example.com","password":"SenhaLocal123"}' |
  curl.exe -sS -i -H 'Content-Type: application/json' --data-binary '@-' "$BASE_URL/auth/cadastro"

'{"email":"maria@example.com","password":"SenhaLocal123"}' |
  curl.exe -sS -H 'Content-Type: application/json' --data-binary '@-' "$BASE_URL/auth/login"
```

A resposta tem este formato, com o JWT representado por um marcador.

```json
{
  "accessToken": "<JWT>",
  "name": "Maria da Silva"
}
```

Copie o valor de `accessToken` para `TOKEN`. Use `TOKEN='<JWT>'` no Linux ou `$TOKEN = '<JWT>'` no PowerShell, substituindo `<JWT>` pelo token recebido. As consultas usam o cabeçalho `Authorization: Bearer`.

### Tribunais

`GET /tribunais` retorna `200 OK` com um array ordenado por sigla. Cada item contém `acronym` e `name`. O nome pode ser nulo.

```bash
curl -sS -H "Authorization: Bearer $TOKEN" "$BASE_URL/tribunais"
```

Um dos itens retornados pelo seed é o TJSP.

```json
{
  "acronym": "TJSP",
  "name": "Tribunal de Justiça de São Paulo"
}
```

### Comunicações

`GET /comunicacoes` retorna `200 OK` com os itens paginados. Os filtros podem ser combinados. Os itens são ordenados da data de disponibilização mais recente para a mais antiga, com desempate por ID decrescente.

| Filtro | Formato |
| --- | --- |
| `numeroProcesso` | Número CNJ com máscara ou com 20 dígitos. |
| `tribunal` | Sigla do tribunal com até 10 caracteres alfanuméricos. A API aceita letras minúsculas. |
| `dataInicio` | Data inicial inclusiva em `YYYY-MM-DD`. |
| `dataFim` | Data final inclusiva em `YYYY-MM-DD`. |

A validação do número CNJ considera seu formato estrutural, sem realizar a validação dos dígitos verificadores.

```bash
# Listar a primeira página com cinco itens
curl -sS -G -H "Authorization: Bearer $TOKEN" "$BASE_URL/comunicacoes" --data-urlencode 'page=1' --data-urlencode 'pageSize=5'

# Buscar por processo
curl -sS -G -H "Authorization: Bearer $TOKEN" "$BASE_URL/comunicacoes" --data-urlencode 'numeroProcesso=83864791420218260432'

# Buscar por tribunal
curl -sS -G -H "Authorization: Bearer $TOKEN" "$BASE_URL/comunicacoes" --data-urlencode 'tribunal=TJSP'

# Buscar por período
curl -sS -G -H "Authorization: Bearer $TOKEN" "$BASE_URL/comunicacoes" --data-urlencode 'dataInicio=2025-06-01' --data-urlencode 'dataFim=2025-07-31'

# Combinar processo, tribunal e período
curl -sS -G -H "Authorization: Bearer $TOKEN" "$BASE_URL/comunicacoes" --data-urlencode 'numeroProcesso=8386479-14.2021.8.26.0432' --data-urlencode 'tribunal=TJSP' --data-urlencode 'dataInicio=2025-06-12' --data-urlencode 'dataFim=2025-06-12'
```

O último exemplo retorna uma comunicação no banco recém-semeado.

```json
{
  "items": [
    {
      "availableAt": "2025-06-12",
      "recipients": ["Marcos Oliveira", "Mariana Costa", "Amélia Pereira"],
      "content": "Cite-se a parte ré para, querendo, apresentar contestação no prazo legal, sob pena de revelia e presunção de veracidade dos fatos alegados na petição inicial. Decorrido o prazo sem manifestação, certifique-se e venham os autos conclusos para deliberação.",
      "processNumber": "8386479-14.2021.8.26.0432",
      "courtAcronym": "TJSP",
      "type": "Citação"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalItems": 1,
  "totalPages": 1
}
```

### Detalhes do processo

`GET /processos/:numero` aceita o CNJ com ou sem máscara. A resposta `200 OK` reúne um `header` com os dados da comunicação mais recente, informações consolidadas do processo e as movimentações paginadas em `communications`.

A API verifica a presença da expressão `transitou em julgado` em todas as comunicações do processo, sem diferenciar maiúsculas e minúsculas e independentemente da página solicitada.

A identificação do trânsito em julgado é baseada exclusivamente na presença textual dessa expressão, sem análise do contexto jurídico da comunicação. Portanto, expressões negativas, como `não transitou em julgado`, também podem resultar em `hasFinalJudgment: true`.

Um número CNJ com formato válido, mas sem comunicações associadas, retorna `404 Not Found`.

```bash
curl -sS -H "Authorization: Bearer $TOKEN" "$BASE_URL/processos/8386479-14.2021.8.26.0432?page=1&pageSize=1"
```

```json
{
  "header": {
    "processNumber": "8386479-14.2021.8.26.0432",
    "className": "Cumprimento de sentença",
    "courtAcronym": "TJSP",
    "recipients": ["Marcos Oliveira", "Mariana Costa"],
    "totalCommunications": 3,
    "hasFinalJudgment": false
  },
  "communications": {
    "items": [
      {
        "availableAt": "2025-07-16",
        "recipients": ["Marcos Oliveira", "Mariana Costa"],
        "content": "Edital de intimação com prazo de 20 dias, expedido nos autos em epígrafe, para ciência de terceiros interessados sobre os embargos de declaração opostos. Ref.: os embargos de declaração opostos (ID 48265472). Publique-se. Intimem-se. Cumpra-se. Considerando o pedido formulado pela parte, determino a juntada dos documentos e a posterior conclusão dos autos."
      }
    ],
    "page": 1,
    "pageSize": 1,
    "totalItems": 3,
    "totalPages": 3
  }
}
```

### Paginação e erros

As duas rotas paginadas aceitam `page` e `pageSize` como inteiros positivos. Os valores padrão são `1` e `10`, respectivamente. `pageSize` aceita até `50` e o offset, calculado por `(page - 1) * pageSize`, pode chegar a **1.000 registros ignorados**. Com `pageSize=50`, `page=21` atinge o limite e `page=22` o excede.

Uma página além do último resultado, dentro do limite de offset, retorna `200 OK` com `items: []` e mantém os totais da consulta. Quando nenhum registro corresponde aos filtros de `/comunicacoes`, `totalItems` e `totalPages` são `0`.

| Status | Quando ocorre |
| --- | --- |
| `400 Bad Request` | Corpo, filtro, formato do CNJ ou paginação inválidos. Inclui parâmetros desconhecidos nas rotas que validam parâmetros de consulta, data inicial posterior à final, tamanho acima de 50 e offset acima de 1.000. |
| `401 Unauthorized` | Credenciais incorretas no login ou token ausente, inválido ou expirado em uma rota protegida. |
| `404 Not Found` | Um número CNJ com formato válido não possui comunicações associadas na consulta de detalhes. |
| `409 Conflict` | O e-mail informado no cadastro já existe. |
| `500 Internal Server Error` | Falha inesperada durante o processamento da requisição. |

Exemplo de requisição com offset acima do limite.

```bash
curl -sS -i -H "Authorization: Bearer $TOKEN" "$BASE_URL/comunicacoes?page=22&pageSize=50"
```

```json
{
  "statusCode": 400,
  "message": "Dados inválidos.",
  "detail": "O limite de paginação foi excedido."
}
```

Erros de validação de campos retornam `detail` como uma lista de mensagens. Uma requisição a uma rota protegida sem token retorna o seguinte corpo.

```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

## Documentação técnica da API

Acesse o [PDF](../docs/api-technical-documentation.pdf) ou a [fonte Markdown](../docs/api/technical-documentation.md). Os comandos de geração estão no [README principal](../README.md#regenerar-os-pdfs).
