# 1. Introdução
A JusCash Comunicações disponibiliza, por HTTP, uma base de comunicações processuais fictícias inspiradas em publicações do Diário de Justiça Eletrônico Nacional. O servidor recebe cadastros e autentica usuários. As rotas protegidas listam tribunais e comunicações e apresentam os detalhes de um processo identificado pelo número CNJ.
O frontend usa o JWT obtido no login, permite combinar critérios de busca e abre a consulta das movimentações ao selecionar uma comunicação. A interface usa uma lista de siglas definida no frontend. A API também disponibiliza o catálogo pelo endpoint de tribunais. A API fornece o texto integral armazenado para que a interface decida como exibi-lo. Os dados vêm dos JSON versionados em ~dados/~. A aplicação consulta a base PostgreSQL sem sincronização com o CNJ.
O escopo documentado compreende cinco endpoints de negócio e a documentação interativa. O resumo com IA e a integração com uma fonte externa de publicações ficam fora do escopo implementado.
# 2. Stack tecnológica
As versões exatas das bibliotecas abaixo vêm do ~package-lock.json~. As referências de infraestrutura vêm das imagens do Dockerfile e do Compose. O capítulo 8 discrimina os intervalos aceitos pelos manifests.
| Tecnologia | Versão ou referência | Responsabilidade |
| Node.js / npm | 24 / 11 na imagem validada | Runtime JavaScript; instalação e execução dos scripts. |
| TypeScript | 5.9.3 | Tipagem, decorators e compilação para CommonJS com alvo ES2022. |
| NestJS | 11.2.12 (core) | Módulos, HTTP com Express, DI, pipes, guards e filtros. |
| Prisma ORM | 6.19.3 | Cliente tipado, schema, migrations e execução dos seeds. |
| PostgreSQL | postgres:17 | Persistência relacional, integridade e colunas JSONB. |
| JWT | HS256; @nestjs/jwt 11.0.2 | Emissão de tokens de acesso e verificação de assinatura e expiração. |
| Argon2 | argon2 0.45.2; Argon2id | Geração e verificação de hashes de senha com salt. |
| Swagger / OpenAPI | 11.4.8 / 3.0.0 | UI e contrato HTTP serializado pela API. |
| Jest | 30.5.2 | Testes unitários e de integração com transformação TypeScript. |
| Docker / Compose | node:24-bookworm-slim; Compose v2+ como interface | Build em dois estágios, rede do projeto, healthcheck e volume. As versões do Engine e do Compose não são fixadas pelo repositório. |
<page>
# 3. Arquitetura da aplicação
## 3.1 Organização e fluxo HTTP
A API é uma aplicação NestJS modular em um único processo. ~AppModule~ reúne os módulos de negócio, o acesso ao banco, a configuração e o filtro global. ~main.ts~ instala o pipe de validação e o Swagger, habilita os hooks de encerramento e continua para o listener HTTP.
[codigo]
api/
  src/
    app.module.ts, main.ts
    config/                          ambiente, validação e Swagger
    common/                          guard, filtro, DTOs, paginação e CNJ
    infra/database/                  PrismaModule e PrismaService
    infra/security/                  contratos de hash e emissão de token
    modules/
      auth/                          controller, service, DTOs e models
      users/                         contrato e persistência de usuários
      courts/                        catálogo de tribunais
      communications/                busca, projeções e repositório
      processes/                     composição dos detalhes de processo
  prisma/                            schema, migrations e seeds
  scripts/                           preparação do banco de testes
  test/integration/                  suítes HTTP e fixtures
  Dockerfile
dados/                               JSON de tribunais e comunicações
docker-compose.yaml
[/codigo]
!diagram http | Caminho de uma requisição que consulta o banco e tratamento transversal de falhas.
O guard roda antes do pipe. Para handlers marcados com ~@Public()~, o guard permite a passagem sem exigir token. O pipe transforma a entrada para o DTO; o controller converte dados HTTP em argumentos ou models de aplicação e, no caminho de volta, monta a resposta pública.
A persistência passa pelos repositórios concretos, que usam ~PrismaService~. O filtro captura exceções em todas as etapas do fluxo HTTP; a seta do diagrama representa esse caminho transversal a partir do handler.
<page>
## 3.2 Módulos, contratos e provedores
!diagram modules | Dependências entre módulos. A seta sai do módulo que importa em direção ao módulo importado.
~AuthModule~ importa ~UsersModule~ e ~SecurityModule~ e registra ~JwtAuthGuard~ como ~APP_GUARD~. O módulo de usuários exporta ~UserRepository~. ~CommunicationsModule~ exporta ~CommunicationRepository~, reutilizado por ~ProcessesModule~. O processo é composto a partir das comunicações e dispensa módulo de persistência próprio.
| Componente | Responsabilidade e fronteira |
| Controllers | Definem rotas, status, entradas e saídas HTTP. Instanciam DTOs de resposta a partir do retorno dos services. |
| Services | Coordenam autenticação, normalização e regras de consulta. Recebem abstrações por injeção no construtor. |
| Repositories | As classes abstratas são tokens de DI. O módulo liga cada contrato à implementação Prisma com useClass. As implementações projetam os campos necessários e convertem falhas do banco em exceções da aplicação. |
| Models de aplicação | Transportam dados e resultados entre camadas, como UserModel, CommunicationModel e PageModel. São distintos dos models gerados pelo Prisma e dos contratos serializados. |
| DTOs | Os DTOs de entrada usam class-validator e class-transformer. Os de resposta definem campos públicos e formatam data, CNJ, destinatários e metadados. |
| Infraestrutura | PrismaModule é global. PrismaService estende o Prisma Client e chama $disconnect no shutdown. SecurityModule liga PasswordHasher e TokenGenerator às implementações com useExisting. |
| Compartilhados | ValidationPipe, AppExceptionFilter, JwtAuthGuard, utilitários CNJ e componentes de paginação são comuns aos módulos. |
## 3.3 Validação e erros
O pipe global usa ~transform: true~, ~whitelist: true~, ~forbidNonWhitelisted: true~ e desativa conversão implícita. A fábrica de exceções retorna ~400~ com as mensagens dos campos inválidos em ~detail~. Transformações explícitas convertem paginação decimal para inteiros antes da validação.
~AppExceptionFilter~ preserva mensagens públicas das ~HttpException~ e normaliza a resposta em ~statusCode~, ~message~ e ~detail~ opcional. Falhas inesperadas retornam ~500~ com mensagem genérica. A causa técnica mantida em exceções de persistência permanece interna.
<page>
# 4. Autenticação e segurança
## 4.1 Cadastro de usuário
~RegisterRequestDto~ exige um nome com caractere diferente de espaço, e-mail válido e senha de pelo menos oito caracteres. A validação acontece antes do serviço. O nome é aparado e o e-mail é aparado e convertido para minúsculas; e-mails com espaços externos já podem ser rejeitados pelo DTO. A senha chega ao hash com os caracteres originais.
!diagram registro | Cadastro bem-sucedido após o guard público e a validação do DTO. As setas tracejadas indicam retorno.
~AuthService.register~ consulta o e-mail normalizado e gera o hash Argon2id por meio de ~PasswordHasher~. A biblioteca gera o salt. O Prisma armazena o hash codificado. A consulta prévia e a conversão do erro Prisma ~P2002~ em ~409~ tratam duplicidade, inclusive entre requisições concorrentes.
## 4.2 Login e emissão do JWT
!diagram login | Login bem-sucedido. PrismaUserRepository consulta o usuário no PostgreSQL; a figura agrupa esse acesso na linha do repositório.
O fluxo usa ~findByEmail~ e verifica o hash com ~PasswordHasher.verify~. Usuário ausente e senha incorreta recebem a mesma mensagem pública. Em caso de sucesso, ~JwtTokenGenerator~ assina o JWT e o controller retorna o token e o nome.
<page>
## 4.3 Acesso protegido e claims
!diagram protegido | Rota protegida com token válido. O handler chega ao repositório quando a operação demanda persistência.
| Item | Comportamento implementado |
| Assinatura | ~JwtService.signAsync~ usa HS256 e um segredo compartilhado. ~SecurityModule~ e ~JwtTokenGenerator~ usam ~JWT_EXPIRES_IN_SECONDS~ como ~expiresIn~, em segundos. |
| ~sub~ | E-mail normalizado do usuário autenticado. O guard exige uma string não vazia e atribui ~request.user = { email }~. |
| ~iat~ e ~exp~ | Emissão e expiração em segundos Unix. A diferença ~exp - iat~ indica a duração do token. |
| Verificação | ~JwtService.verifyAsync~ restringe algoritmo a HS256 e verifica assinatura e expiração. O guard extrai o token de ~Authorization: Bearer <JWT>~. |
| Erros | Token ausente, inválido, expirado ou sem subject aceito produz ~401~ com ~message: "Unauthorized"~. |
| Configuração | ~JWT_SECRET~ requer pelo menos 32 bytes. O bootstrap converte ~JWT_EXPIRES_IN_SECONDS~ com ~Number~ e exige um inteiro positivo dentro do limite seguro do JavaScript. |
A configuração padrão do projeto define uma validade de uma hora (3.600 segundos) no ~.env.example~ e no Docker Compose. A variável é obrigatória na inicialização e a API não fornece um valor de fallback. Por exemplo, com ~JWT_EXPIRES_IN_SECONDS=1800~, os novos tokens são emitidos com validade de 30 minutos.
O mesmo guard protege ~GET /tribunais~, ~GET /comunicacoes~ e ~GET /processos/:numero~. A validação resolve a identidade pelo subject do token verificado, sem nova leitura do usuário a cada consulta. Cadastro e login são públicos.
O segredo padrão do Docker Compose é público e facilita a avaliação local sem um arquivo ~.env~. Ele é inadequado para produção; defina no deploy um segredo exclusivo e seguro. Os exemplos neste manual usam marcadores para JWT e segredos privados.
<page>
# 5. Contratos HTTP e OpenAPI
## 5.1 Convenções e cadastro
Requisições ~POST~ enviam ~Content-Type: application/json~. As três consultas ~GET~ exigem ~Authorization: Bearer <JWT>~ e recebem dados pela URL. Os exemplos usam ~http://localhost:3000~ como base. Campos de saída descritos nas tabelas estão sempre presentes, salvo a indicação explícita de propriedade opcional.
| Estrutura de erro | Tipo | Presença e finalidade |
| ~statusCode~ | number | Obrigatório. Status HTTP numérico. |
| ~message~ | string | Obrigatório. Mensagem pública. |
| ~detail~ | string ou string[] | Opcional. Detalhe de negócio ou mensagens de validação por campo. |
### POST /auth/cadastro
Registra uma conta com e-mail único. API pública, sem parâmetros de rota ou consulta. O corpo é obrigatório e campos extras são rejeitados.
| Corpo | Tipo | Obrigatoriedade e restrição |
| ~name~ | string | Obrigatório, de 1 a 150 caracteres e com ao menos um caractere diferente de espaço. |
| ~email~ | string | Obrigatório, formato de e-mail e no máximo 255 caracteres. |
| ~password~ | string | Obrigatório, mínimo de oito caracteres. |
[codigo]
POST /auth/cadastro
Content-Type: application/json

{"name":"Maria da Silva","email":"maria@example.com","password":"SenhaLocal123"}
[/codigo]
**Sucesso 201 Created.** O corpo é vazio. O cadastro persiste a conta e deixa a emissão do JWT para o login.
**Erros.** ~400~ para corpo inválido; ~409~ para e-mail já cadastrado; ~500~ para falhas internas.
[codigo]
HTTP/1.1 409 Conflict
Content-Type: application/json

{
  "statusCode": 409,
  "message": "Usuário já cadastrado.",
  "detail": "Já existe uma conta associada ao e-mail informado. Utilize outro e-mail ou realize o login."
}
[/codigo]
<page>
## 5.2 Login e tribunais
### POST /auth/login
Autentica a conta e emite o JWT. API pública, sem parâmetros de rota ou consulta. Exige corpo JSON; campos extras são rejeitados.
| Campo | Tipo | Contrato |
| Entrada ~email~ | string | Obrigatório, formato de e-mail e no máximo 255 caracteres. |
| Entrada ~password~ | string | Obrigatório e não vazio. A verificação usa a senha recebida. |
| Saída ~accessToken~ | string | JWT assinado; use o valor no header Bearer. |
| Saída ~name~ | string | Nome salvo no cadastro. |
[codigo]
POST /auth/login
Content-Type: application/json

{"email":"maria@example.com","password":"SenhaLocal123"}

HTTP/1.1 200 OK
{"accessToken":"<JWT>","name":"Maria da Silva"}
[/codigo]
**Erros.** ~400~ para entrada inválida, ~401~ para credenciais incorretas e ~500~ para falha interna.
[codigo]
HTTP/1.1 401 Unauthorized
{"statusCode":401,"message":"E-mail ou senha incorretos.",
 "detail":"Verifique os dados e tente novamente."}
[/codigo]
### GET /tribunais
Fornece o catálogo do filtro de tribunal. Exige Bearer JWT. A rota é fixa e a operação não declara consulta, corpo ou paginação. Retorna ~200~ com o array completo em ordem ascendente por ~acronym~; a resposta pode ser ~[]~.
| Item da resposta | Tipo | Significado |
| ~acronym~ | string | Sigla e identificação única do tribunal. |
| ~name~ | string ou null | Nome completo, quando disponível. A propriedade é sempre presente. |
[codigo]
GET /tribunais
Authorization: Bearer <JWT>

HTTP/1.1 200 OK
[{"acronym":"TJSP","name":"Tribunal de Justiça de São Paulo"}]
[/codigo]
A lista acima é um recorte representativo do catálogo. **Erros.** ~401~ para falha de Bearer e ~500~ para falha interna.
[codigo]
HTTP/1.1 401 Unauthorized
{"statusCode":401,"message":"Unauthorized"}
[/codigo]
<page>
## 5.3 Busca de comunicações
### GET /comunicacoes
Pesquisa publicações, com filtros combináveis e projeção pública. Exige Bearer JWT. A rota é fixa, sem parâmetros de caminho ou corpo. Todos os parâmetros de consulta são opcionais.
| Consulta | Tipo | Formato, padrão e regra |
| ~numeroProcesso~ | string | CNJ com 20 dígitos ou máscara padrão. Sem filtro quando omitido. |
| ~tribunal~ | string | 1 a 10 caracteres ASCII alfanuméricos. Normalizado para maiúsculas. |
| ~dataInicio~, ~dataFim~ | string | Datas válidas no formato YYYY-MM-DD. Limites inclusivos e independentes. |
| ~page~ / ~pageSize~ | inteiros | Padrões 1 / 10. Tamanho de 1 a 50. Offset de até 1.000. |

| Saída | Tipo | Significado |
| ~items~ | CommunicationItemDto[] | Publicações da página, possivelmente vazio. |
| ~page~, ~pageSize~ | integer | Página solicitada e tamanho efetivo. |
| ~totalItems~, ~totalPages~ | integer | Total filtrado e número de páginas calculadas. |

| Item da página | Tipo | Significado |
| ~processNumber~ / ~courtAcronym~ | string / string | CNJ com máscara e sigla do tribunal. |
| ~availableAt~ | string (date) | Data serializada como YYYY-MM-DD. |
| ~recipients~ | string[] | Nomes dos destinatários na ordem armazenada; pode ser vazio. |
| ~content~ / ~type~ | string ou null | Texto integral e tipo da comunicação. Campos presentes, com null quando ausentes no banco. |
| ~className~ | string ou null | Classe processual associada à comunicação. |
[codigo]
GET /comunicacoes?numeroProcesso=83864791420218260432&tribunal=TJSP&pageSize=1
Authorization: Bearer <JWT>

HTTP/1.1 200 OK
{"items":[{"processNumber":"8386479-14.2021.8.26.0432","courtAcronym":"TJSP",
 "availableAt":"2025-07-16","recipients":["Marcos Oliveira","Mariana Costa"],
 "content":"Texto integral da publicação armazenada.",
 "type":"Edital","className":"Cumprimento de sentença"}],
 "page":1,"pageSize":1,"totalItems":3,"totalPages":3}
[/codigo]
O campo ~content~ é ilustrativo. A requisição solicita um item por página e o total corresponde às três comunicações do CNJ no seed.
**Erros.** ~400~ para filtro inválido, intervalo invertido ou paginação inválida, ~401~ para Bearer ausente ou inválido e ~500~ para falha interna.
[codigo]
HTTP/1.1 400 Bad Request
{"statusCode":400,"message":"Dados inválidos.",
 "detail":"A data inicial deve ser anterior ou igual à data final."}
[/codigo]
<page>
## 5.4 Detalhes de um processo
### GET /processos/:numero
Compõe o cabeçalho do processo e sua página de movimentações. Exige Bearer JWT. A operação recebe parâmetros de caminho e consulta, sem corpo.
| Entrada | Tipo | Obrigatoriedade e padrão |
| Caminho ~numero~ | string | Obrigatório. CNJ com máscara ou 20 dígitos. |
| Consulta ~page~, ~pageSize~ | integer | Opcionais. Padrões 1 e 10. Tamanho máximo 50 e offset máximo 1.000. |
Os objetos ~header~ e ~communications~ são obrigatórios. O primeiro representa o processo; o segundo adota a estrutura paginada a seguir.
| Objeto e campo | Tipo | Significado |
| Header: ~processNumber~ / ~courtAcronym~ | string / string | CNJ formatado e tribunal da última comunicação. |
| Header: ~className~ | string ou null | Classe processual da última comunicação. |
| Header: ~recipients~ | string[] | Destinatários da última comunicação. |
| Header: ~totalCommunications~ | integer | Quantidade de comunicações do processo. |
| Header: ~hasFinalJudgment~ | boolean | Correspondência textual em alguma comunicação do processo. |
| Página: ~items~ | objeto[] | Movimentações da página no formato CommunicationMovementDto. |
| Página: ~page~ / ~pageSize~ | integer | Página e tamanho solicitados. |
| Página: ~totalItems~ / ~totalPages~ | integer | Total do processo e páginas calculadas. |
| Item: ~availableAt~, ~recipients~, ~content~ | string (date), string[], string ou null | Data, nomes dos destinatários e texto integral da movimentação. |
[codigo]
GET /processos/8386479-14.2021.8.26.0432?pageSize=1
Authorization: Bearer <JWT>

HTTP/1.1 200 OK
{"header":{"processNumber":"8386479-14.2021.8.26.0432",
 "courtAcronym":"TJSP","className":"Cumprimento de sentença",
 "recipients":["Marcos Oliveira","Mariana Costa"],
 "totalCommunications":3,"hasFinalJudgment":false},
 "communications":{"items":[{"availableAt":"2025-07-16",
 "recipients":["Marcos Oliveira","Mariana Costa"],
 "content":"Texto integral da publicação armazenada."}],
 "page":1,"pageSize":1,"totalItems":3,"totalPages":3}}
[/codigo]
O campo ~content~ acima é ilustrativo. O ~header~ permanece disponível inclusive em páginas vazias permitidas.
**Erros.** ~400~ para CNJ ou paginação inválidos, ~401~ para falha de autenticação, ~404~ para processo sem comunicações e ~500~ para falha interna.
[codigo]
HTTP/1.1 404 Not Found
{"statusCode":404,"message":"Processo não encontrado.",
 "detail":"Não há comunicações cadastradas para o número informado."}
[/codigo]
<page>
## 5.5 Swagger / OpenAPI
A interface fica em ~http://localhost:3000/api~. O JSON em ~http://localhost:3000/api-json~ pode ser importado em clientes compatíveis com OpenAPI 3.0. As operações se organizam nas tags Authentication, Courts, Communications e Processes. O esquema de segurança ~access-token~ é HTTP Bearer no formato JWT. A UI não persiste a autorização entre sessões.
| Etapa | Procedimento na interface |
| 1. Cadastrar | Expanda POST /auth/cadastro, clique em Try it out, preencha name, email e password e execute. |
| 2. Autenticar | Em POST /auth/login, use as credenciais e copie accessToken do JSON. |
| 3. Autorizar | Clique em Authorize, cole o JWT sem o prefixo Bearer e confirme. |
| 4. Consultar | Expanda a rota protegida, clique em Try it out, informe os parâmetros e execute. Confira Request URL, status e corpo. |
A especificação OpenAPI 3.0.0 foi consultada na aplicação em execução local e conferida contra os controllers e DTOs. Regras que dependem de mais de um parâmetro, como o offset calculado e a ordem das datas, são impostas na aplicação e detalhadas neste manual.
# 6. Estratégia de consulta
## 6.1 Filtros, datas e paginação
A busca valida estruturalmente o CNJ em dois formatos e remove a máscara antes de comparar com a coluna ~processNumber~. A busca por tribunal converte a sigla informada para maiúsculas. Os critérios fornecidos compõem uma única condição de filtro; ~findPage~ e ~count~ constroem o mesmo predicado.
Para datas, ~dataInicio~ vira o início daquele dia em UTC (inclusivo) e ~dataFim~ vira o início do dia seguinte em UTC (exclusivo). O limite superior aberto inclui todo o último dia informado. Datas calendáricas inválidas e início posterior ao fim retornam ~400~. A data é persistida em ~DATE~, sem horário.
O PostgreSQL faz a ordenação por ~availableAt DESC, id DESC~ e a paginação. A consulta de itens e a contagem rodam em paralelo. O resultado usa os metadados de ~PageModel~.
[codigo]
offset     = (page - 1) * pageSize
totalPages = Math.ceil(totalItems / pageSize)
[/codigo]
| page | pageSize | Offset | Comportamento |
| 1 | 10 | 0 | Padrões. A primeira página começa no primeiro resultado. |
| 2 | 50 | 50 | Aceito. O banco ignora os primeiros 50 registros. |
| 21 | 50 | 1.000 | Aceito, no limite. |
| 22 | 50 | 1.050 | HTTP 400, mesmo se a consulta tiver poucos registros. |
| 1001 | 1 | 1.000 | Aceito. O teto é de registros ignorados. |
<page>
## 6.2 Páginas vazias e composição do processo
~page~ e ~pageSize~ aceitam inteiros positivos escritos em decimal; valores com sinal, fração ou notação científica são rejeitados. O DTO admite ~page~ até ~Number.MAX_SAFE_INTEGER~ e ~pageSize~ até 50; a regra no repositório rejeita offsets acima de 1.000 nas duas rotas. O número máximo efetivamente aceito de página muda com o tamanho. Parâmetros desconhecidos produzem ~400~.
Uma busca sem correspondências devolve ~items: []~, ~totalItems: 0~ e ~totalPages: 0~. Uma página fora do conjunto de resultados, dentro do offset permitido, mantém os totais. Nos detalhes, um processo existente mantém o cabeçalho mesmo quando a página de movimentações fica vazia.
| Operação em ProcessService | Origem e finalidade |
| ~findLatest(processNumber)~ | Escolhe a comunicação de maior data e maior ID no empate. Fornece CNJ, classe, sigla e destinatários do cabeçalho. |
| ~count({ processNumber })~ | Conta as comunicações do processo. O mesmo valor preenche header.totalCommunications e communications.totalItems. |
| ~hasFinalJudgment~ | Procura a sequência literal em qualquer comunicação do CNJ e seleciona somente id. |
| ~findProcessPage~ | Aplica ordenação, projeção e janela no banco. Exibe data, destinatários e conteúdo por movimentação. |
As quatro consultas rodam em paralelo com ~Promise.all~. Se ~findLatest~ não encontra registro, o service responde ~404~. A escolha do cabeçalho é independente da página. Os destinatários do cabeçalho vêm apenas da última comunicação.
### Identificação textual de trânsito em julgado
[codigo]
where: {
  processNumber,
  content: { contains: 'transitou em julgado', mode: 'insensitive' }
},
select: { id: true }
[/codigo]
~findFirst~ retorna um registro ou ~null~. O resultado booleano indica se o trecho ocorreu, inclusive em comunicações antigas ou fora da página. Por ser busca por substring, ~não transitou em julgado~ contém o mesmo trecho e pode produzir um falso positivo. O indicador textual não reflete uma interpretação jurídica.
<page>
# 7. Dados e persistência
## 7.1 Diagrama entidade-relacionamento
!diagram er | Estrutura física das tabelas de negócio. A notação de multiplicidade 1 e 0..N indica, respectivamente, o tribunal obrigatório e suas zero ou mais comunicações.
~Communication.courtAcronym~ referencia ~Court.acronym~. Cada comunicação pertence a exatamente um tribunal. Um tribunal pode ter nenhuma ou várias comunicações. ~User~ é independente dessas tabelas. A tabela gerenciada pelo Prisma para histórico de migrations, ~_prisma_migrations~, é infraestrutura e está fora do diagrama de domínio.
Os processos são agrupamentos lógicos por ~Communication.processNumber~, uma coluna textual sem unicidade que preserva zeros à esquerda. As consultas associam registros pelo CNJ; o banco não persiste uma tabela de processos nem vínculo entre usuários e publicações.
## 7.2 Índices e integridade
| Objeto físico | Colunas e aplicação |
| Court_pkey | PK em acronym. Garante unicidade do tribunal e suporta lookup pela sigla e ordenação quando o plano optar pelo índice. |
| Communication_pkey | PK em id. Preserva o identificador original único e auxilia buscas por ID. |
| User_pkey / User_email_key | PK em id e índice único em email. O e-mail normalizado é a chave de busca no cadastro e login. |
| Communication_processNumber_idx | processNumber. Pode beneficiar as consultas repetidas por número CNJ e sua contagem. |
| Communication_courtAcronym_idx | courtAcronym. Pode beneficiar o filtro por tribunal e operações da chave estrangeira. |
| Communication_availableAt_idx | availableAt. Pode beneficiar intervalos sobre a data e buscas pela ordem de data. |
Os índices individuais são B-tree por padrão do PostgreSQL. A chave estrangeira ~Communication_courtAcronym_fkey~ tem ~ON DELETE CASCADE~ e ~ON UPDATE CASCADE~. A exclusão do tribunal remove suas comunicações; a alteração da sigla propaga a chave. A utilização efetiva dos índices depende do plano do PostgreSQL; este manual não atribui planos de execução.
<page>
## 7.3 Dicionário de dados
Os nomes abaixo são físicos, com maiúsculas preservadas no SQL. A obrigatoriedade descreve colunas do PostgreSQL. O marcador «sem default» significa que nenhum padrão é declarado na migration.
### User
Conta autenticável; o e-mail é único e a senha persiste apenas como hash.
| Campo | Prisma | PostgreSQL | Nulo | Chave, default e finalidade |
| ~id~ | Int | SERIAL | Não | PK; sequência por autoincremento. |
| ~name~ | String | VARCHAR(150) | Não | Sem default; nome de exibição aparado. |
| ~email~ | String | VARCHAR(255) | Não | UQ; sem default; e-mail normalizado. |
| ~passwordHash~ | String | VARCHAR(255) | Não | Sem default; hash Argon2id codificado. |
| ~createdAt~ | DateTime | TIMESTAMP(3) | Não | DEFAULT CURRENT_TIMESTAMP; criação. |
| ~updatedAt~ | DateTime | TIMESTAMP(3) | Não | Sem default SQL; Prisma atribui com @updatedAt. |
### Court
Catálogo de tribunais que publicam comunicações.
| Campo | Prisma | PostgreSQL | Nulo | Chave, default e finalidade |
| ~acronym~ | String | VARCHAR(10) | Não | PK; sem default; sigla original. |
| ~name~ | String? | VARCHAR(150) | Sim | Sem default; nome completo. |
### Communication
Publicação individual. Todas as colunas abaixo estão sem default SQL.
| Campo | Prisma | PostgreSQL | Nulo | Chave e finalidade |
| ~id~ | Int | INTEGER | Não | PK; identificador original, sem sequência. |
| ~availableAt~ | DateTime | DATE | Não | Data de disponibilização; índice. |
| ~courtAcronym~ | String | VARCHAR(10) | Não | FK para Court.acronym; índice. |
| ~processNumber~ | String | VARCHAR(20) | Não | CNJ sem máscara na importação; índice. |
| ~type~ | String? | VARCHAR(100) | Sim | Tipo da publicação. |
| ~courtUnitName~ | String? | VARCHAR(255) | Sim | Nome do órgão. |
| ~content~ | String? | VARCHAR(2000) | Sim | Texto publicado. |
| ~className~ | String? | VARCHAR(255) | Sim | Classe processual. |
| ~channelCode~ | String? | VARCHAR(10) | Sim | Código do meio. |
| ~channelName~ | String? | VARCHAR(255) | Sim | Descrição do meio. |
| ~recipients~ | Json? | JSONB | Sim | Lista do seed com name e pole. |
| ~recipientLawyers~ | Json? | JSONB | Sim | Advogados com name, oabNumber e oabState. |
<page>
## 7.4 Migrations e seeds
As migrations são versionadas em ~api/prisma/migrations/~. O schema em ~api/prisma/schema.prisma~ define o cliente e o datasource PostgreSQL. ~npm run db:generate~ gera o Prisma Client. ~npm run db:migrate~ aplica as migrations pendentes com ~prisma migrate deploy~; ~db:migrate:dev~ é o script de evolução em desenvolvimento.
| Migration | Efeito |
| 20261201092243_init | Cria Court e Communication, três índices B-tree e a FK com propagação. |
| 20261201103740_add_user | Cria User e o índice único de email. |
[codigo]
ALTER TABLE "Communication" ADD CONSTRAINT "Communication_courtAcronym_fkey"
  FOREIGN KEY ("courtAcronym") REFERENCES "Court"("acronym")
  ON DELETE CASCADE ON UPDATE CASCADE;
[/codigo]
!diagram seed | Inicialização de um banco vazio. O CLI aplica as migrations; o seed usa um Prisma Client e encerra a conexão no bloco finally.
| Arquivo ou etapa | Transformação e chave |
| ~dados/tribunais.json~ | 10 registros. sigla vira acronym, nome vira name. Upsert por acronym. |
| ~dados/comunicacoes.json~ | 120 itens em items. Campos de origem mapeiam para as colunas de Communication. Upsert pelo id original. |
| ~seedDemoUser~ | Em ambiente diferente de production, calcula o hash e faz upsert pelo e-mail de demonstração. |
As datas da origem são construídas à meia-noite UTC. O seed preserva o CNJ textual. Destinatários passam de ~nome/polo~ para ~name/pole~ e os dados de advogados são extraídos do objeto ~advogado~. A ordem tribunais, comunicações e usuário garante que a FK encontre os tribunais. ~update: {}~ preserva os dados já existentes; a execução repetida não duplica registros.
Os campos JSONB armazenam estruturas flexíveis vinculadas à publicação, sem FKs para pessoas. O seed grava SQL NULL com ~Prisma.DbNull~ para dados ausentes. Os DTOs retornam nomes dos destinatários e omitem a lista interna de advogados.
O seed de demonstração só roda fora de ~production~. A conta pública é ~teste@juscash.com~, senha ~JusCash@123~. Em um volume novo no Docker Compose, crie a conta via ~POST /auth/cadastro~ antes de usar o login.
O runner usa ~try/catch/finally~, define o código de saída 1 em caso de erro e fecha a conexão. Os upserts são sequenciais, sem transação única abrangendo os arquivos. Uma falha pode deixar registros importados antes do erro, que são preservados em uma nova execução.
<page>
# 8. Dependências diretas
## 8.1 Produção
A coluna «Declarada» contém o intervalo em ~package.json~. «Resolvida» identifica a versão exata do lockfile utilizada por ~npm ci~.
| Pacote | Declarada | Resolvida | Finalidade no projeto |
| ~@nestjs/common~ | ^11.1.11 | 11.2.12 | Decorators, pipes, guards, interfaces HTTP e exceções. |
| ~@nestjs/config~ | ^4.0.4 | 4.0.4 | Carregamento do ambiente, validação e ConfigService. |
| ~@nestjs/core~ | ^11.1.11 | 11.2.12 | Bootstrap, controle da aplicação e injeção de dependências. |
| ~@nestjs/jwt~ | ^11.0.2 | 11.0.2 | JwtModule e JwtService para assinatura e verificação. |
| ~@nestjs/platform-express~ | ^11.1.11 | 11.2.12 | Adaptador HTTP padrão da aplicação. |
| ~@nestjs/swagger~ | ^11.4.8 | 11.4.8 | Decorators, plugin do build e OpenAPI/Swagger UI. |
| ~@prisma/client~ | ^6.19.3 | 6.19.3 | Cliente gerado utilizado por repositories e seeds. |
| ~argon2~ | ^0.45.2 | 0.45.2 | Hash e verificação Argon2id. |
| ~class-transformer~ | ^0.5.1 | 0.5.1 | Transformação HTTP e conversão explícita da paginação. |
| ~class-validator~ | ^0.15.1 | 0.15.1 | Validação declarativa dos DTOs. |
| ~prisma~ | ^6.19.3 | 6.19.3 | CLI de geração, migrate deploy e db seed na inicialização. |
| ~reflect-metadata~ | ^0.2.2 | 0.2.2 | Metadados empregados pelo ecossistema NestJS e pelos decorators. |
| ~rxjs~ | ^7.8.2 | 7.8.2 | Suporte reativo usado pelo runtime NestJS. |
| ~tsx~ | ^4.20.6 | 4.23.15 | Executa prisma/seed.ts e seus imports TypeScript em runtime. |
~prisma~ e ~tsx~ ficam em ~dependencies~ porque a imagem final executa CLI e seed antes de subir a API. O build gera o cliente antes de remover as dependências exclusivamente de desenvolvimento.
<page>
## 8.2 Desenvolvimento
| Pacote | Declarada | Resolvida | Finalidade no projeto |
| ~@eslint/js~ | ^10.0.1 | 10.0.1 | Regras JavaScript recomendadas do ESLint. |
| ~@nestjs/cli~ | ^11.0.14 | 11.0.24 | Build e execução com watch; carrega o plugin Swagger. |
| ~@nestjs/testing~ | ^11.2.12 | 11.2.12 | Compilação do módulo de testes HTTP da aplicação. |
| ~@types/jest~ | ^30.0.0 | 30.0.0 | Tipos das funções, mocks e assertions do Jest. |
| ~@types/node~ | ^24.10.1 | 24.19.4 | Tipagem das APIs Node.js. |
| ~@types/supertest~ | ^7.2.1 | 7.2.1 | Tipos do cliente HTTP das suítes. |
| ~dotenv~ | ^18.0.10 | 18.0.10 | Leitura do .env em scripts e setup de integração. |
| ~eslint~ | ^10.16.0 | 10.16.0 | Análise estática do código TypeScript configurado. |
| ~jest~ | ^30.5.2 | 30.5.2 | Executor e framework de testes. |
| ~prettier~ | ^3.6.2 | 3.10.1 | Formatação sob demanda com npm run format. |
| ~supertest~ | ^7.3.2 | 7.3.2 | Requisições HTTP contra a aplicação Nest de teste. |
| ~ts-jest~ | ^29.4.15 | 29.4.15 | Transforma testes TypeScript para execução no Jest. |
| ~ts-node~ | ^10.9.2 | 10.9.2 | Ferramenta declarada para execução TypeScript em desenvolvimento. |
| ~tsconfig-paths~ | ^4.2.0 | 4.2.0 | Ferramenta declarada para resolução de caminhos TypeScript. |
| ~typescript~ | ^5.9.3 | 5.9.3 | Compilador e verificação de tipos. |
| ~typescript-eslint~ | ^8.74.0 | 8.74.0 | Integração TypeScript e regras recomendadas do ESLint. |
~ts-node~ e ~tsconfig-paths~ constam do manifest, sem invocação direta nos scripts documentados. A lista ~allowScripts~ versionada permite scripts de instalação dos pacotes identificados com versão, entre eles Prisma, Argon2 e esbuild.
<page>
# 9. Configuração e execução
## 9.1 Variáveis por ambiente
| Variável | Obrigatoriedade | Padrão ou exemplo seguro |
| ~DATABASE_URL~ | Necessária para Prisma e acesso ao banco da aplicação. | Sem padrão local. Ex.: postgresql://USER:PASSWORD@localhost:5432/juscash?schema=public. O Compose resolve postgres:5432 internamente. |
| ~TEST_DATABASE_URL~ | Obrigatória para integração. | Sem padrão automático. Ex.: postgresql://TEST_USER:TEST_PASSWORD@localhost:5432/juscash_test?schema=public. |
| ~JWT_SECRET~ | Exigida no bootstrap; mínimo de 32 bytes. | Sem padrão na API. O Compose tem fallback público de demonstração. Em deploy, injete um segredo exclusivo pelo ambiente. |
| ~JWT_EXPIRES_IN_SECONDS~ | Obrigatória. Inteiro positivo seguro em JavaScript. | Padrão do projeto: 3600 no .env.example e no Compose. Ajuste em api/.env ou no serviço api do Compose. |
| ~NODE_ENV~ | Opcional para iniciar a API; controla seed e testes. | .env.example usa development; Docker configura production. Use test ou development no banco de integração. |
| ~PORT~ | Opcional. | 3000 por padrão da API. O Compose define 3000 explicitamente. |
| ~POSTGRES_USER~, ~POSTGRES_PASSWORD~, ~POSTGRES_DB~ | Inicializam o PostgreSQL no Compose. | Usuário postgres, senha pública local e banco juscash. Em deploy, use credenciais próprias. |
A aplicação usa ~ConfigModule.forRoot~ e valida as variáveis de assinatura no bootstrap. O Prisma usa ~DATABASE_URL~. Os testes substituem esse valor no processo pelo URL dedicado, após validação do nome do banco e do protocolo. O PostgreSQL do Compose usa ~POSTGRES_USER~, ~POSTGRES_PASSWORD~ e ~POSTGRES_DB~ na inicialização do volume local.
## 9.2 Do clone limpo à API local
Use Docker com Compose para o banco, ou um PostgreSQL 17 acessível. Para rodar a API no host, use Node.js 24 e npm 11 como referência. Na raiz do clone, execute ~docker compose up -d postgres~ e aguarde o healthcheck.
Entre em ~api/~, instale com ~npm ci~ e copie ~.env.example~ para ~.env~ (~cp .env.example .env~ no Linux ou ~Copy-Item .env.example .env~ no PowerShell). Preencha a conexão, o segredo e a validade. É possível gerar um segredo com ~node -p "require('node:crypto').randomBytes(32).toString('hex')"~.
[codigo]
# Em api/
npm run db:generate
npm run db:migrate
npm run db:seed
npm run start:dev

# Em api/, para executar a versão compilada
npm run build
npm run start:prod
[/codigo]
Para preparar um banco de produção, use as credenciais e o segredo desse ambiente e defina ~NODE_ENV=production~ antes do seed e da execução. Mantenha ~TEST_DATABASE_URL~ separado. A URL base local é ~http://localhost:3000~, com Swagger em ~/api~ e JSON em ~/api-json~.
<page>
# 10. Arquitetura Docker
## 10.1 Build e infraestrutura
O Dockerfile usa ~node:24-bookworm-slim~ no build e no runtime. Ambos instalam OpenSSL e certificados CA. O build instala o lockfile com ~npm ci~, suprime a geração automática do cliente no pós-install e executa ~npm run db:generate~ com o schema disponível.
O build compila o NestJS e executa ~npm prune --omit=dev~. O estágio final recebe ~dist/src~, módulos de produção, schema, migrations e seeds. Os JSON entram em ~/app/dados/~ e os dois arquivos TypeScript de hashing preservam os imports de ~users.seed.ts~. A imagem final usa o usuário ~node~, ~NODE_ENV=production~ e porta 3000.
!diagram infra | HTTP e conexão do PostgreSQL no Compose. A API local utiliza a publicação do Postgres no host quando executada fora do container.
| Serviço | Rede, portas e persistência |
| ~api~ | Container juscash-api, host 3000 para porta 3000 do container. Acessa postgres:5432 pelo nome do serviço. |
| ~postgres~ | Container juscash-postgres, imagem postgres:17, publicação 127.0.0.1:5432:5432. Monta postgres_data em /var/lib/postgresql/data. |
| Rede padrão | Criada pelo Compose. Os serviços se resolvem pelo nome; uma API no host usa localhost:5432. |
<page>
## 10.2 Inicialização e encerramento
!diagram startup | Ordem de inicialização. A API aguarda service_healthy; migrations e seed precisam finalizar com sucesso para o Node iniciar.
O healthcheck usa ~pg_isready -U postgres -d juscash~ com intervalo e timeout de cinco segundos e até dez tentativas. O comando final encadeia ~npm run db:migrate && npm run db:seed && exec node dist/src/main.js~. Após ~exec~, o processo Node recebe diretamente os sinais do Docker. O NestJS executa seus hooks e o Prisma encerra a conexão.
## 10.3 Operação a partir da raiz
[codigo]
docker compose up --build -d
docker compose ps
docker compose logs -f api postgres
docker compose down
[/codigo]
O Compose integra API e banco com ~restart: unless-stopped~ nos dois serviços. A inicialização dispensa um ~.env~ local. Em deploy, injete um segredo JWT próprio e configure a conexão do banco para o ambiente. O comando ~docker compose down~ encerra serviços e preserva o volume nomeado.
Ao recriar os containers mantendo o volume, o PostgreSQL mantém os dados. ~migrate deploy~ aplica apenas migrations pendentes e os upserts do seed preservam registros existentes.
<page>
# 11. Testes e qualidade
## 11.1 Estratégia e cenários
O Jest unitário executa ~*.spec.ts~ em ~src/~. Services são instanciados com mocks manuais; repositories substituem operações Prisma por mocks e verificam argumentos, seleção e erros. A integração usa Supertest com o NestJS inicializado, validação global e acesso real ao PostgreSQL de teste.
| Componente ou módulo | Cenários representativos |
| AuthService / UserRepository | Normalização, hash, autenticação, conflitos, projeções do Prisma e tradução de falhas. |
| JwtAuthGuard e auth HTTP | Rota pública, assinatura inválida, token vencido, sub, duração esperada no cenário de login, duplicidade concorrente e erros de campos. |
| CourtService / CourtRepository / GET | Ordenação, seleção de sigla e nome, nome nulo, catálogo vazio e proteção JWT. |
| CommunicationService / Repository / GET | Datas inclusivas, filtros isolados e combinados, empates, limites de offset, serialização, destinatários e autenticação. |
| ProcessService / GET | Composição do header, última comunicação, movimentos paginados, busca textual, isolamento por processo e 404. |
## 11.2 Configuração e comandos
Ambas as configurações usam ~testEnvironment: 'node'~, ~ts-jest~ com ~tsconfig.json~ e ~clearMocks~. A integração seleciona ~*.e2e-spec.ts~ em ~test/integration/~, aplica ~setup.ts~ e usa timeout de 30 segundos. O helper cria usuários identificáveis e limpa apenas e-mails, IDs e siglas rastreados, respeitando a FK.
O script verifica se ~TEST_DATABASE_URL~ usa PostgreSQL e termina em ~/juscash_test~. A preparação consulta o banco administrativo ~postgres~ e cria o banco quando ausente e autorizado em ~local~, ~development~ ou ~test~. Após aplicar as migrations ao banco de testes, o Jest roda em série. ~NODE_ENV=production~ é rejeitado. A integração requer também um segredo JWT válido.
[codigo]
# Em api/
npm run test
npm run test:watch
npm run test:cov
npm run test:integration
npm run lint
npm run build
[/codigo]
O teste de integração de login verifica a assinatura HS256 do JWT retornado por ~POST /auth/login~ e compara ~exp - iat~ com o valor de ~JWT_EXPIRES_IN_SECONDS~, convertido em número. A duração esperada é a configurada no ambiente de teste.
A cobertura unitária é gerada em ~coverage/unit~. O ESLint aplica os presets JavaScript e TypeScript, com regras do projeto para aspas, ponto e vírgula, espaço e variáveis não utilizadas. O build do Nest exclui suítes e usa metadados de decorators e o plugin Swagger.
Na revisão desta edição, o Jest executou 113 testes unitários em oito suítes, todos aprovados. O lint também foi executado com sucesso.
<page>
# 12. Decisões, premissas e limitações
| Decisão observada | Efeito ou alcance |
| Módulos, repositories e DTOs | Mantêm transporte, aplicação e persistência com responsabilidades identificáveis. Testes unitários verificam contratos de consulta com mocks. |
| JWT e Argon2id | As rotas de consulta usam tokens assinados com expiração, e o banco armazena hashes. A API atual expõe cadastro e login, sem endpoints de renovação ou revogação. |
| Normalização dos dados | O e-mail é persistido em minúsculas. O CNJ permanece textual para preservar zeros. A validação de CNJ verifica a estrutura e não calcula o dígito verificador. |
| Offset limitado e ordenação estável | O teto de 1.000 registros ignorados limita a janela acessível. Data e ID resolvem empates para um conjunto estável; consultas e contagens paralelas não são protegidas por um snapshot único. |
| Seed idempotente | A reexecução insere as chaves ausentes e mantém registros já existentes. Alterações no JSON não são propagadas às chaves existentes. |
| Persistência e isolamento | O Compose usa volume nomeado. As suítes HTTP usam o banco dedicado juscash_test e retiram suas próprias fixtures. |
| Indicador textual | O booleano verifica substring em qualquer comunicação. Frases negativas ou contextualizadas podem produzir correspondência. |
A especificação descreve o contrato HTTP local, sem afirmar que exista um ambiente externo publicado. O plano de execução de consultas depende do PostgreSQL e dos dados presentes. A PK, a FK e os índices do manual foram conferidos nas migrations, sem extrapolar desempenho ou afirmar uso de índices.
## 12.1 Rastreabilidade técnica
| Tema | Fontes no repositório |
| Arquitetura e segurança | api/src/app.module.ts, main.ts, config/, common/ e infra/security/. |
| Contratos e consultas | api/src/modules/*/controllers, dto, services e repositories; OpenAPI servido em /api-json. |
| Modelo físico e dados | api/prisma/schema.prisma, prisma/migrations/, prisma/seeds/ e dados/*.json. |
| Build e operação | api/package.json, api/package-lock.json, Dockerfile, .env.example e docker-compose.yaml. |
| Testes e qualidade | api/jest.*.config.cjs, tsconfig*.json, eslint.config.mjs, src/**/*.spec.ts, test/integration/ e scripts de banco de testes. |
