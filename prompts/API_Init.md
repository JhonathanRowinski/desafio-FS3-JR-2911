# Etapa 1 — Estrutura inicial da API, persistência e importação de dados

Implemente a primeira etapa do desafio técnico JusCash, contemplando a estrutura inicial da API NestJS, a configuração do Prisma ORM com PostgreSQL, a modelagem do banco de dados, a migration inicial e os scripts de seed.

Mantenha a implementação simples, organizada e restrita ao escopo definido neste documento. Evite abstrações, dependências e complexidades desnecessárias.

## 1. Contexto do ambiente

O ambiente de desenvolvimento utiliza Windows.

O repositório está localizado em:

```text
C:\Dev\project\desafio-FS3-JR-2911
```

Os arquivos JSON de origem estão localizados em:

```text
C:\Dev\project\desafio-FS3-JR-2911\dados\tribunais.json
C:\Dev\project\desafio-FS3-JR-2911\dados\comunicacoes.json
```

O Docker Desktop e o Docker Compose já estão instalados e configurados.

O PostgreSQL 17 já está em execução em um container Docker, com o banco de dados criado e disponível para conexão.

String de conexão local:

```dotenv
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/juscash?schema=public"
```

Não é necessário instalar o Docker, instalar o PostgreSQL ou criar outro banco de dados.

O arquivo `docker-compose.yml` já existe na raiz do repositório. Não mova, modifique ou substitua esse arquivo nesta etapa.

Antes de iniciar a implementação, analise a estrutura atual do repositório e os arquivos existentes.

## 2. Tecnologias

Utilize:

- Node.js;
- NestJS;
- TypeScript;
- PostgreSQL 17;
- Prisma ORM;
- npm como gerenciador de pacotes.

Utilize versões estáveis e compatíveis entre si.

Configure o Prisma de acordo com a versão instalada, respeitando os mecanismos de configuração, geração do client, migrations e execução de seeds correspondentes à versão utilizada.

## 3. Localização da API

Crie um novo diretório chamado `api` diretamente na raiz do repositório.

O caminho absoluto deverá ser:

```text
C:\Dev\project\desafio-FS3-JR-2911\api
```

Inicialize o projeto NestJS diretamente dentro desse diretório.

Toda a implementação do backend, incluindo código-fonte, dependências, configurações, testes, schema do Prisma, migrations e scripts de seed, deverá estar contida no diretório `api/`.

Não inicialize o projeto NestJS diretamente na raiz do repositório e não crie diretórios redundantes, como `api/api/`.

A estrutura geral do repositório deverá respeitar a seguinte organização:

```text
desafio-FS3-JR-2911/
├── api/                     # Diretório a ser criado
├── dados/                   # Diretório existente
│   ├── tribunais.json
│   └── comunicacoes.json
├── docker-compose.yml       # Arquivo existente
├── README.md
└── ...                      # Demais arquivos existentes
```

Preserve os demais arquivos e diretórios do desafio.

O README principal deverá permanecer na raiz do repositório, assim como o Docker Compose e os arquivos JSON originais.

## 4. Arquitetura da API

Utilize uma arquitetura de monólito modular, organizada verticalmente por funcionalidades, com separação interna de responsabilidades.

Utilize a seguinte estrutura arquitetural como referência:

```text
api/
├── prisma/
│   ├── migrations/
│   ├── seeds/
│   │   ├── courts.seed.ts
│   │   └── communications.seed.ts
│   ├── schema.prisma
│   └── seed.ts
│
├── src/
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── dto/
│   │   │   ├── models/
│   │   │   └── auth.module.ts
│   │   │
│   │   ├── users/
│   │   │   ├── services/
│   │   │   ├── repositories/
│   │   │   ├── dto/
│   │   │   ├── models/
│   │   │   └── users.module.ts
│   │   │
│   │   ├── courts/
│   │   │   ├── controllers/
│   │   │   ├── services/
│   │   │   ├── repositories/
│   │   │   ├── dto/
│   │   │   ├── models/
│   │   │   └── courts.module.ts
│   │   │
│   │   └── communications/
│   │       ├── controllers/
│   │       ├── services/
│   │       ├── repositories/
│   │       ├── dto/
│   │       ├── models/
│   │       └── communications.module.ts
│   │
│   ├── infra/
│   │   ├── database/
│   │   │   ├── prisma.module.ts
│   │   │   └── prisma.service.ts
│   │   └── security/
│   │
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── filters/
│   │   ├── exceptions/
│   │   └── utils/
│   │
│   ├── config/
│   ├── app.module.ts
│   └── main.ts
│
├── test/
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── nest-cli.json
```

Arquivos adicionais exigidos pelas ferramentas utilizadas poderão ser criados conforme necessário.

### Responsabilidades arquiteturais

- `modules/`: funcionalidades da aplicação, organizadas por contexto.
- `controllers/`: recebimento de requisições HTTP e retorno de respostas.
- `services/`: regras de negócio e coordenação das operações.
- `repositories/`: acesso e persistência de dados.
- `dto/`: contratos de entrada e saída da API.
- `models/`: modelos utilizados pela aplicação.
- `infra/database/`: configuração e gerenciamento do Prisma Client.
- `infra/security/`: futuras implementações relacionadas à segurança, autenticação e criptografia.
- `common/`: recursos compartilhados entre módulos.
- `config/`: configurações da aplicação.

Nesta etapa, implemente apenas a estrutura inicial dos módulos e os componentes necessários para a configuração e utilização do banco de dados.

A árvore representa a arquitetura pretendida para o projeto. Não crie classes vazias, implementações fictícias ou abstrações sem utilização apenas para preencher diretórios.

Não implemente controllers de negócio, autenticação, cadastro de usuários, filtros, paginação ou outras funcionalidades nesta etapa.

Remova implementações demonstrativas geradas pelo NestJS que não façam parte do escopo do projeto, como o endpoint padrão Hello World, ajustando eventuais testes gerados que dependam dessas implementações.

Utilize nomes em inglês para arquivos, classes, funções, variáveis, entidades e propriedades.

## 5. Configuração do Prisma

Configure o Prisma ORM para utilizar PostgreSQL.

Utilize a string de conexão disponibilizada na seção de contexto do ambiente.

Armazene a string de conexão no arquivo `api/.env`.

Disponibilize um arquivo `api/.env.example` contendo as variáveis necessárias e valores ilustrativos.

Garanta que arquivos contendo credenciais locais estejam devidamente ignorados pelo Git.

Implemente `PrismaModule` e `PrismaService` no diretório `src/infra/database/`, permitindo que os módulos da aplicação utilizem o Prisma Client por meio da injeção de dependências do NestJS.

Gerencie corretamente o ciclo de vida da conexão com o banco de dados, incluindo seu encerramento durante o desligamento da aplicação.

Evite a criação desnecessária de múltiplas instâncias do Prisma Client durante a execução da API.

## 6. Modelagem do banco de dados

Nesta etapa, crie apenas as entidades `Court` e `Communication`.

Não crie uma entidade separada para processos judiciais.

O número do processo deverá ser armazenado diretamente na entidade `Communication`, podendo aparecer em múltiplos registros.

### 6.1. Court

| Campo | Tipo Prisma | Tipo PostgreSQL | Aceita NULL | Restrições |
|---|---|---|---|---|
| `acronym` | String | VARCHAR(10) | Não | Chave primária |
| `name` | String? | VARCHAR(150) | Sim | — |

A sigla deverá identificar unicamente cada tribunal.

### 6.2. Communication

| Campo | Tipo Prisma | Tipo PostgreSQL | Aceita NULL | Restrições |
|---|---|---|---|---|
| `id` | Int | INTEGER | Não | Chave primária |
| `availableAt` | DateTime | DATE | Não | — |
| `courtAcronym` | String | VARCHAR(10) | Não | Chave estrangeira |
| `processNumber` | String | VARCHAR(20) | Não | — |
| `type` | String? | VARCHAR(100) | Sim | — |
| `courtUnitName` | String? | VARCHAR(255) | Sim | — |
| `content` | String? | VARCHAR(2000) | Sim | — |
| `className` | String? | VARCHAR(255) | Sim | — |
| `channelCode` | String? | VARCHAR(10) | Sim | — |
| `channelName` | String? | VARCHAR(255) | Sim | — |
| `recipients` | Json? | JSONB | Sim | — |
| `recipientLawyers` | Json? | JSONB | Sim | — |

Utilize os tipos nativos do PostgreSQL no schema do Prisma para garantir os tipos e tamanhos definidos.

Somente os campos `id`, `availableAt`, `courtAcronym` e `processNumber` deverão ser obrigatórios na entidade `Communication`.

Todos os demais campos deverão aceitar valores nulos.

O campo `id` deverá receber o identificador original do arquivo JSON, sem geração automática.

O campo `processNumber` deverá ser armazenado como string, preservando possíveis zeros à esquerda.

Não adicione restrição de unicidade ao campo `processNumber`, pois um processo poderá possuir diversas comunicações.

### 6.3. Relacionamento

Estabeleça um relacionamento de um para muitos entre `Court` e `Communication`.

- Um tribunal poderá possuir diversas comunicações.
- Cada comunicação deverá estar relacionada a um tribunal.
- O relacionamento deverá utilizar `Communication.courtAcronym` como chave estrangeira, referenciando `Court.acronym`.
- Configure a exclusão em cascata utilizando `onDelete: Cascade`.

Exemplo:

```prisma
court Court @relation(
  fields: [courtAcronym],
  references: [acronym],
  onDelete: Cascade
)
```

A exclusão em cascata deverá existir apenas como configuração do relacionamento no banco de dados.

Não implemente operações ou endpoints de exclusão nesta etapa.

### 6.4. Índices

Crie três índices individuais na entidade `Communication`:

```prisma
@@index([processNumber])
@@index([courtAcronym])
@@index([availableAt])
```

Esses índices serão utilizados posteriormente nas consultas de comunicações, filtragem por tribunal, filtragem por período e recuperação do histórico de determinado processo.

Não crie índices compostos nesta etapa.

### 6.5. Campos JSONB

Quando não for nulo, o campo `recipients` deverá armazenar um array de objetos com a seguinte estrutura:

```typescript
{
  name: string;
  pole: string;
}[]
```

Quando não for nulo, o campo `recipientLawyers` deverá armazenar um array de objetos com a seguinte estrutura:

```typescript
{
  name: string;
  oabNumber: string;
  oabState: string;
}[]
```

Não crie tabelas adicionais para destinatários ou advogados.

## 7. Migration inicial

Utilize o Prisma Migrate para gerar a migration inicial do banco de dados.

A migration deverá contemplar:

- Criação da tabela de tribunais;
- Criação da tabela de comunicações;
- Tipos e tamanhos das colunas;
- Nulabilidade das colunas;
- Chaves primárias;
- Chave estrangeira;
- Relacionamento entre as entidades;
- Exclusão em cascata;
- Três índices individuais.

Revise o SQL gerado automaticamente e verifique sua correspondência com o schema definido.

Mantenha os arquivos SQL gerados no diretório `api/prisma/migrations/`.

Não substitua o mecanismo de migrations do Prisma por scripts SQL manuais.

Aplique a migration no banco de dados PostgreSQL local já disponibilizado.

Não execute operações destrutivas ou comandos de reset do banco de dados.

Caso existam tabelas ou migrations anteriores incompatíveis com a estrutura proposta, interrompa essa operação e informe o problema.

## 8. Scripts de seed

Implemente os scripts responsáveis pela importação dos dados originais para o PostgreSQL.

### 8.1. Arquivos de origem

Os arquivos estão localizados no diretório `dados/`, a partir da raiz do repositório:

```text
dados/tribunais.json
dados/comunicacoes.json
```

Utilize diretamente esses arquivos.

Não mova, copie, duplique ou modifique os arquivos originais.

Resolva os caminhos dos arquivos de maneira portável, utilizando caminhos relativos à estrutura do repositório.

Não utilize os caminhos absolutos do ambiente Windows diretamente no código-fonte.

Evite depender exclusivamente do diretório de trabalho atual para localizar os arquivos.

### 8.2. Estrutura dos scripts

```text
api/prisma/
├── schema.prisma
├── migrations/
├── seed.ts
└── seeds/
    ├── courts.seed.ts
    └── communications.seed.ts
```

O arquivo `seed.ts` deverá ser responsável por:

- Inicializar o Prisma Client;
- Executar a importação dos tribunais;
- Executar a importação das comunicações;
- Tratar eventuais erros;
- Encerrar a conexão com o banco de dados, inclusive em caso de falha.

O arquivo `courts.seed.ts` deverá ser responsável pela leitura, pelo mapeamento e pela persistência dos tribunais.

O arquivo `communications.seed.ts` deverá ser responsável pela leitura, pelo mapeamento e pela persistência das comunicações.

Utilize funções simples e tipos TypeScript para representar os dados de entrada.

Não crie DTOs, serviços, repositories ou camadas adicionais exclusivamente para os scripts de seed.

### 8.3. Estratégia de persistência

Utilize o método `upsert` do Prisma com o bloco `update` vazio.

Para os tribunais, utilize a sigla como identificador:

```typescript
await prisma.court.upsert({
  where: {
    acronym: court.sigla,
  },
  create: {
    acronym: court.sigla,
    name: court.nome,
  },
  update: {},
});
```

Para as comunicações, utilize o ID original como identificador no `where` e realize o mapeamento dos campos no bloco `create`.

O seed deverá ser idempotente, permitindo múltiplas execuções sem duplicar registros ou sobrescrever informações existentes.

Importe obrigatoriamente os tribunais antes das comunicações, respeitando a integridade referencial.

Não implemente tabelas de histórico ou mecanismos adicionais de versionamento dos seeds.

### 8.4. Mapeamento dos tribunais

| Campo original (JSON) | Campo no Prisma |
|---|---|
| `sigla` | `acronym` |
| `nome` | `name` |

### 8.5. Mapeamento das comunicações

| Campo original (JSON) | Campo no Prisma |
|---|---|
| `id` | `id` |
| `data_disponibilizacao` | `availableAt` |
| `siglaTribunal` | `courtAcronym` |
| `tipoComunicacao` | `type` |
| `nomeOrgao` | `courtUnitName` |
| `texto` | `content` |
| `numero_processo` | `processNumber` |
| `nomeClasse` | `className` |
| `meio` | `channelCode` |
| `meiocompleto` | `channelName` |
| `destinatarios` | `recipients` |
| `destinatarioadvogados` | `recipientLawyers` |

### 8.6. Mapeamento de Recipients

Mapeie os objetos presentes no array `destinatarios`, mantendo somente os campos abaixo:

| Campo original | Campo normalizado |
|---|---|
| `nome` | `name` |
| `polo` | `pole` |

### 8.7. Mapeamento de RecipientLawyers

Mapeie os objetos presentes no array `destinatarioadvogados`, extraindo as propriedades do objeto `advogado`.

| Campo original | Campo normalizado |
|---|---|
| `advogado.nome` | `name` |
| `advogado.numero_oab` | `oabNumber` |
| `advogado.uf_oab` | `oabState` |

Os objetos resultantes deverão possuir uma estrutura plana, sem manter o objeto intermediário `advogado`.

### 8.8. Tratamento dos dados

Considere os arquivos JSON fornecidos como fontes de dados confiáveis.

Não implemente validações adicionais dos registros.

Considere que todos os números dos processos possuem 20 dígitos sem máscara.

Preserve os números dos processos exatamente como estão no arquivo original, sem aplicar normalização, formatação ou validação de dígitos verificadores.

Converta `data_disponibilizacao` para o tipo esperado pelo Prisma, preservando a data original e evitando alterações decorrentes de fuso horário.

Respeite a nulabilidade definida no schema.

Caso um campo opcional possua valor nulo ou esteja ausente no arquivo de origem, preserve essa ausência como `NULL` no banco de dados.

Para os campos JSONB:

- Caso o valor original seja nulo ou ausente, armazene `NULL` no banco de dados, utilizando o mecanismo apropriado do Prisma, como `Prisma.DbNull`.
- Caso o valor original seja um array vazio, preserve o array vazio.
- Caso o valor original seja um array preenchido, realize o mapeamento definido anteriormente.

Não substitua valores nulos por strings vazias ou arrays vazios.

Não realize truncamentos silenciosos, substituições arbitrárias ou descartes de registros.

Caso encontre dados incompatíveis com o schema definido, informe o problema em vez de alterar unilateralmente a modelagem.

### 8.9. Logs e tratamento de erros

Registre no console:

- Início da execução do seed;
- Início e conclusão da importação dos tribunais;
- Quantidade de tribunais processados;
- Início e conclusão da importação das comunicações;
- Quantidade de comunicações processadas;
- Conclusão da execução do seed.

Evite logs individuais para cada registro importado.

Em caso de erro, registre informações suficientes para identificar a falha, interrompa a execução e retorne um código de saída diferente de zero.

Não exponha credenciais nos logs.

Garanta o encerramento da conexão com o banco de dados.

## 9. Comandos de execução

Configure os scripts necessários no `api/package.json`, incluindo:

| Script | Responsabilidade |
|---|---|
| `db:generate` | Gerar o Prisma Client |
| `db:migrate` | Aplicar migrations pendentes com `prisma migrate deploy` |
| `db:migrate:dev` | Criar e aplicar migrations em desenvolvimento com `prisma migrate dev` |
| `db:seed` | Executar os scripts de seed com `prisma db seed` |

Configure a execução do seed conforme os requisitos da versão instalada do Prisma.

Mantenha a execução das migrations, dos seeds e a inicialização da API como operações independentes.

O seed não deverá ser executado automaticamente durante a inicialização da aplicação.

Preserve os scripts convencionais do NestJS para compilação, execução e desenvolvimento.

## 10. Docker

O arquivo `docker-compose.yml` existente deverá permanecer na raiz do repositório.

O PostgreSQL já está em execução e disponível para conexão.

Nesta etapa, a API NestJS deverá ser executada localmente, fora do Docker, utilizando a conexão disponibilizada pelo container do PostgreSQL.

Não crie um Dockerfile para a API nesta etapa.

Não adicione novos serviços ao Docker Compose existente.

Não altere, remova ou recrie o container e o volume existentes sem autorização.

A conteinerização da API e a configuração da execução integrada dos serviços serão realizadas em uma etapa posterior.

## 11. Documentação

Crie ou atualize o README principal, localizado na raiz do repositório.

O README deverá ser atualizado progressivamente durante o desenvolvimento e, ao final do projeto, deverá contemplar os seguintes requisitos obrigatórios do desafio:

- Visão geral do projeto;
- Requisitos para execução local;
- Instruções de instalação e execução;
- Exemplos de requisições à API;
- Explicação do fluxo de trabalho do Kanban.

Nesta primeira etapa, documente:

- Visão geral do projeto;
- Tecnologias utilizadas;
- Arquitetura e organização dos diretórios;
- Requisitos para execução local;
- Instalação das dependências;
- Inicialização do PostgreSQL utilizando a configuração Docker existente;
- Configuração das variáveis de ambiente;
- Geração do Prisma Client;
- Execução das migrations;
- Execução dos scripts de seed;
- Inicialização da API.

Indique explicitamente o diretório a partir do qual cada comando deverá ser executado.

Utilize caminhos relativos e comandos reproduzíveis em outros ambientes. Não utilize os caminhos absolutos da máquina de desenvolvimento como requisito de execução.

Utilize português brasileiro para a documentação.

Os exemplos de requisições e a explicação do fluxo de trabalho do Kanban deverão ser complementados nas próximas etapas.

Não documente funcionalidades que ainda não foram implementadas.

Preserve as informações relevantes já existentes no README.

## 12. Verificações

Após concluir a implementação, execute as seguintes verificações:

1. Verifique a conexão com o PostgreSQL local.
2. Valide o schema do Prisma.
3. Gere o Prisma Client.
4. Gere e revise a migration inicial.
5. Aplique a migration no banco de dados.
6. Execute os scripts de seed.
7. Consulte a quantidade de tribunais e comunicações importados.
8. Compare as quantidades com os registros presentes nos arquivos originais, considerando possíveis duplicidades de identificadores.
9. Execute o seed novamente.
10. Verifique se a segunda execução não criou registros duplicados nem sobrescreveu registros existentes, comparando os dados antes e depois da execução.
11. Verifique o relacionamento entre tribunais e comunicações.
12. Verifique se a exclusão em cascata foi configurada corretamente, inspecionando a definição da chave estrangeira, sem excluir registros.
13. Verifique se a nulabilidade das colunas corresponde à modelagem definida.
14. Verifique se os campos JSONB foram armazenados conforme o mapeamento definido.
15. Verifique se os índices foram criados corretamente.
16. Verifique se a API compila e inicializa corretamente.

Caso alguma verificação não possa ser executada devido a limitações do ambiente, informe explicitamente essa limitação.

Não declare verificações como concluídas caso elas não tenham sido efetivamente executadas.

## 13. Restrições

- Não implemente funcionalidades além do escopo desta etapa.
- Não implemente autenticação ou cadastro de usuários.
- Não implemente endpoints de negócio, filtros ou paginação.
- Não implemente operações de exclusão.
- Não crie uma entidade separada para processos.
- Não crie tabelas adicionais para destinatários ou advogados.
- Não crie índices compostos.
- Não implemente mecanismos de versionamento dos seeds.
- Não modifique os arquivos JSON originais.
- Não altere a configuração Docker existente.
- Não instale ferramentas globalmente sem necessidade.
- Não adicione dependências ou abstrações desnecessárias.
- Não execute operações destrutivas sobre o banco de dados.
- Não altere arquivos relacionados às soluções dos problemas da segunda parte do desafio.
- Não altere a modelagem definida sem autorização.
- Não execute `git add`, `git commit` ou `git push`.

Todos os commits serão realizados manualmente pelo responsável pelo projeto.

## 14. Entrega

Ao finalizar, apresente um resumo contendo:

- Arquivos criados e modificados;
- Árvore arquitetural efetivamente implementada;
- Versões das principais dependências instaladas;
- Schema do banco de dados;
- Configurações realizadas;
- Comandos executados;
- Quantidade de tribunais importados;
- Quantidade de comunicações importadas;
- Resultado da verificação de idempotência;
- Resultado das demais verificações;
- Eventuais problemas ou limitações encontrados;
- Decisões técnicas que precisaram ser tomadas durante a implementação.

Não avance para a próxima etapa sem autorização.