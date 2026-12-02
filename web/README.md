# JusCash Comunicações

Frontend em React, TypeScript e Vite. Execute os comandos a partir de web/.

| Comando | Finalidade |
| --- | --- |
| npm run dev | Inicia o servidor de desenvolvimento. |
| npm run build | Verifica os tipos e gera o build de produção. |
| npm run lint | Executa o ESLint. |

## Estrutura de src/

- assets/ reúne os arquivos estáticos importados pelo código.
- core/ reúne a infraestrutura global em config/, http/, router/ e providers/.
- shared/ reúne código reutilizável em components/, hooks/, utils/ e types/.
- modules/ organiza a apresentação por funcionalidade (auth, communications e processes), com pages/ e components/ em cada módulo.
- data/ organiza repositórios, DTOs e mappers por funcionalidade.
- layouts/ reúne estruturas de página reutilizáveis.
- styles/ reúne os estilos globais.
- App.tsx e main.tsx são os pontos de entrada da aplicação.

Os subdiretórios são criados quando recebem código. Use kebab-case em nomes de arquivos e diretórios, preservando App.tsx e main.tsx.

- Páginas ficam em modules/{module}/pages/{page}/{page}.page.tsx. Handlers ficam junto à página com o sufixo .handler.ts, e models ficam em modules/{module}/pages/models/.
- Schemas e hooks específicos ficam junto à página quando a complexidade ou a reutilização justificar a extração.
- Repositórios ficam em data/{module}/{module}.repository.ts. DTOs e mappers ficam no diretório da respectiva funcionalidade em data/.
