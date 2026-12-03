# Frontend JusCash Comunicações

Interface web para criar uma conta, entrar e consultar comunicações processuais da base demonstrativa do desafio. A listagem permite combinar filtros por número CNJ, tribunal e data. Ao selecionar um resultado, a tela de detalhes exibe os dados gerais do processo e suas movimentações.

## Requisitos

- Node.js 24 LTS e npm 11 como ambiente de referência, compatível com o ecossistema do frontend.
- API JusCash em execução e com dados importados. Consulte as instruções de [execução da API](../api/README.md#instalação-e-execução).
- Docker Compose v2 se for iniciar a API e o banco com o Compose. O frontend roda pelo Vite fora dos containers.

A interface usa React 19, TypeScript 6, Vite 8 e React Router. Axios faz a comunicação HTTP. Os estilos usam SCSS Modules, os ícones vêm de Lucide React e os estados de carregamento usam React Loading Skeleton. O filtro de período usa React DayPicker.

## Instalação e execução

1. Na **raiz do repositório**, inicie a API e o PostgreSQL. Se já tiver uma API rodando localmente, use o endereço dela e pule esta etapa.

   ```sh
   docker compose up --build -d
   docker compose ps
   ```

   O container da API roda as migrations e importa os dados de demonstração antes de iniciar. O Swagger fica em `http://localhost:3000/api`.

2. Em **`web/`**, instale as dependências do lockfile.

   ```sh
   npm ci
   ```

3. Ainda em **`web/`**, copie `.env.example` para `.env.development.local`. Use o comando do seu terminal e preserve o arquivo se ele já estiver configurado.

   **Linux ou macOS**

   ```sh
   cp .env.example .env.development.local
   ```

   **PowerShell**

   ```powershell
   Copy-Item .env.example .env.development.local
   ```

   Mantenha `VITE_API_URL=http://localhost:3000` para o Compose padrão. Se a API usar outra porta ou endereço, atualize a variável e reinicie o Vite. Em desenvolvimento, o navegador chama `/api/` no servidor do Vite, que encaminha a requisição à API e remove esse prefixo.

4. Em **`web/`**, inicie o frontend.

   ```sh
   npm run dev
   ```

   Abra o endereço exibido no terminal. A porta padrão é `5173`. Em um banco novo do Compose, clique em **Cadastre-se** na tela de login para criar uma conta. O [README da API](../api/README.md#usuário-de-demonstração) descreve a conta de demonstração criada pelo seed em ambientes fora de produção.

### URLs locais

| Recurso | Endereço padrão |
| --- | --- |
| Frontend em desenvolvimento | `http://localhost:5173` |
| API | `http://localhost:3000` |
| Swagger UI | `http://localhost:3000/api` |
| Prévia do build | `http://localhost:4173` |

### Variáveis de ambiente

| Variável | Uso |
| --- | --- |
| `VITE_API_URL` | Obrigatória. Em desenvolvimento, aponta para a URL base da API, sem acrescentar o prefixo `/api` do Vite. Em produção, informe a URL base que o navegador deverá acessar. |
| `NODE_ENV` | O arquivo de exemplo contém `development`. Mantenha esse valor no arquivo específico de desenvolvimento e deixe o Vite selecionar o ambiente de produção ao executar o build. |

Variáveis `VITE_*` passam a fazer parte do código enviado ao navegador. Use esse prefixo somente para configurações públicas.

## Rotas e comportamento

| Rota | Acesso | Função |
| --- | --- | --- |
| `/` | Qualquer usuário | Redireciona para Comunicações se houver sessão válida ou para Login. |
| `/login` | Sem sessão | Autentica o usuário e abre Comunicações. |
| `/cadastro` | Sem sessão | Cria uma conta e tenta autenticar o usuário automaticamente. |
| `/comunicacoes` | Com sessão | Lista comunicações, aplica filtros e carrega lotes adicionais com **Ler mais**. |
| `/processos/:numero` | Com sessão | Exibe os dados do processo e o texto integral das movimentações, com paginação. |

- A sessão usa o JWT emitido pela API, persiste no navegador e é encerrada por expiração, rejeição da sessão autenticada pela API ou pela opção **Sair**. A autorização das consultas é aplicada pela API.
- Na listagem, a pesquisa por número aceita CNJ com máscara ou 20 dígitos e verifica os dígitos de controle. O filtro de datas só é aplicado após selecionar os dois extremos. A consulta cancela buscas que se tornaram obsoletas.
- Os detalhes podem ser abertos por um cartão ou por URL direta. O cabeçalho usa o indicador de trânsito em julgado retornado pela API. Cada movimentação destaca as ocorrências da expressão no próprio texto.
- Credenciais inválidas e conflitos de cadastro aparecem no formulário. Falhas inesperadas são apresentadas em avisos temporários. O botão **Resumir** e os atalhos da barra lateral são visuais nesta versão.

### Integração com a API

| Operação | Endpoint |
| --- | --- |
| Criar conta | `POST /auth/cadastro` |
| Entrar | `POST /auth/login` |
| Consultar comunicações | `GET /comunicacoes` |
| Consultar detalhes e movimentações | `GET /processos/:numero` |

A listagem e os detalhes solicitam 10 registros por página. O filtro de tribunal usa uma lista de siglas definida no frontend. Consulte os [contratos e exemplos HTTP](../api/README.md#exemplos-de-requisições) para ver os parâmetros e as respostas.

## Organização de `src/`

| Diretório | Responsabilidade |
| --- | --- |
| `assets/` | Logotipo, imagens e fontes da interface. |
| `core/` | Configuração de ambiente, sessão, cliente HTTP, providers e roteamento global. |
| `data/` | Repositórios e contratos HTTP de autenticação, comunicações e processos. |
| `layouts/` | Estruturas compartilhadas das telas públicas e autenticadas. |
| `modules/` | Rotas, páginas, handlers e componentes organizados por funcionalidade. |
| `shared/` | Componentes, hooks e utilitários reutilizados entre módulos. |
| `styles/` | Variáveis SCSS, tipografia e estilos globais. |

`main.tsx` monta os providers e `App.tsx` inicia a navegação. As páginas usam `{nome}.page.tsx`, os handlers ficam junto das páginas e os repositórios seguem `data/{módulo}/{módulo}.repository.ts`. Arquivos e diretórios usam kebab-case, exceto entradas convencionais como `App.tsx`.

## Verificações e build

Execute em **`web/`**.

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Inicia o Vite em modo de desenvolvimento. |
| `npm run lint` | Verifica o código com ESLint. |
| `npm run build` | Verifica os tipos com TypeScript e gera os arquivos estáticos em `dist/`. |
| `npm run preview` | Serve localmente o conteúdo de `dist/` para inspecionar o build. |

Antes de gerar o build, defina `VITE_API_URL` no ambiente do processo ou em `.env.production.local`. O valor é incorporado durante a compilação. Use `npm run dev` para testar o fluxo completo com a API local pelo proxy de desenvolvimento.

Para publicar, sirva `dist/` e configure o servidor para entregar `index.html` nas rotas da interface, inclusive em acessos diretos aos detalhes. O Compose do projeto sobe API e banco. Se o frontend e a API forem publicados juntos na mesma origem, configure um proxy no servidor de publicação para encaminhar as chamadas da API. Para origens distintas, a infraestrutura da API precisa permitir as requisições do frontend via CORS.

## Manual do usuário

- [Manual do Usuário (PDF)](../docs/web-user-manual.pdf)
- [Fonte Markdown](../docs/web/user-manual.md)
- [Como regenerar os PDFs](../README.md#regenerar-os-pdfs)
