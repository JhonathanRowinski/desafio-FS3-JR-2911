# JusCash Comunicações

API inicial do desafio técnico JusCash, estruturada como monólito modular com NestJS e PostgreSQL. Nesta etapa foram configurados o Prisma, os modelos de tribunais e comunicações, a migration inicial e os scripts para importar os dados fornecidos.

## Tecnologias

- Node.js 26 e npm
- NestJS 11 e TypeScript 5
- PostgreSQL 17
- Prisma ORM 6

## Organização do repositório

- `api/src/`: aplicação NestJS e infraestrutura de acesso ao banco em `infra/database/`.
- `api/prisma/`: schema, migrations e scripts de seed.
- `api/.env.example`: modelo das variáveis de ambiente.
- `dados/`: arquivos JSON originais, lidos diretamente pelos seeds.
- `docker-compose.yaml`: configuração PostgreSQL existente na raiz.
- `problemas/`: arquivos do restante do desafio, preservados.

Os módulos de funcionalidades serão organizados por contexto à medida que suas responsabilidades forem implementadas. Esta etapa não inclui endpoints de negócio.

## Requisitos para execução local

- Node.js 20 ou superior e npm.
- Docker Desktop e Docker Compose.
- O serviço PostgreSQL 17 definido pelo Docker Compose existente.

## Instalação e execução

Execute cada comando a partir do diretório indicado.

1. Na **raiz do repositório**, inicie o PostgreSQL existente:

   ```powershell
   docker compose up -d postgres
   ```

2. No diretório **`api/`**, instale as dependências:

   ```powershell
   npm install
   ```

3. No diretório **`api/`**, crie o arquivo `.env` usando `.env.example` como referência. Configure `DATABASE_URL` para o PostgreSQL local. O valor ilustrativo é:

   ```dotenv
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/juscash?schema=public"
   ```

4. No diretório **`api/`**, gere o Prisma Client e aplique as migrations pendentes:

   ```powershell
   npm run db:generate
   npm run db:migrate
   ```

   Para criar e aplicar uma migration durante o desenvolvimento, no mesmo diretório execute `npm run db:migrate:dev -- --name nome-da-migration`.

5. No diretório **`api/`**, importe tribunais e comunicações:

   ```powershell
   npm run db:seed
   ```

   O seed lê `dados/tribunais.json` e `dados/comunicacoes.json` relativamente à raiz do repositório. A importação é independente da inicialização da API e pode ser executada novamente sem sobrescrever registros existentes.

6. No diretório **`api/`**, inicie a API em desenvolvimento:

   ```powershell
   npm run start:dev
   ```

   A aplicação inicia na porta `3000`, ou na porta informada pela variável `PORT`. Ainda não há endpoints de negócio nesta etapa.

## Modelagem e decisões técnicas

O banco contém `Court` e `Communication`. A sigla do tribunal é sua chave primária; cada comunicação armazena seu ID original, data, sigla do tribunal e número do processo como campos obrigatórios. Os campos opcionais, incluindo destinatários e advogados em JSONB, aceitam nulo. O número do processo não é único. A relação usa chave estrangeira com exclusão em cascata e há índices individuais para número do processo, tribunal e data de disponibilização.

A API usa uma instância de `PrismaService` fornecida pelo módulo global do banco. O Prisma 6 carrega `DATABASE_URL` pelo `.env` e executa o seed configurado em `package.json`. As datas são interpretadas como meia-noite UTC e armazenadas no tipo PostgreSQL `DATE` para preservar o dia de origem.

## Próximas etapas

Exemplos de requisições e a explicação do fluxo de trabalho do Kanban serão acrescentados quando essas funcionalidades forem implementadas.
