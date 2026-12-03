# Uso de IA

## Ferramentas

- **ChatGPT (GPT-6.2):** utilizado para análise de requisitos, discussão de soluções técnicas, esclarecimento de dúvidas, elaboração de prompts e revisão de código.
- **OpenAI Codex (GPT-6.2 Sol e GPT-5.6 Luna):** utilizado para implementação de funcionalidades, geração de código, refatorações, testes automatizados e elaboração de documentações diretamente no repositório.

## O que você delegou e o que fez sozinho

| Parte | Delegado à IA | Feito/decidido por você |
|---|---|---|
| API | Implementação de funcionalidades, geração de código, testes automatizados e documentação técnica. | Definição da arquitetura, organização do projeto, regras de negócio, decisões técnicas, revisão e ajustes nas implementações. |
| Front | Implementação de páginas, componentes, estilos, integração com a API e elaboração do manual do usuário. | Definição da arquitetura, organização dos componentes, comportamentos da interface, padrões de desenvolvimento, revisão visual e ajustes no código. |
| Problemas (Parte 2) | Auxílio na análise dos problemas, identificação de possíveis causas e sugestões de soluções. | Análise crítica das sugestões, avaliação das alternativas, definição das soluções finais e elaboração das respostas. |

## Prompts mais importantes

Vou deixar dois exemplos de prompt completos que executei e que o Codex executou bem e no fim não precisei iterar. Vou criar uma pasta na raiz chamada [prompts](/prompts/) contendo dois casos.
O [primeiro](/prompts/API_Init.md) foi um prompt para criar a base do projeto da API contendo a configuração do Prisma com PostgreSQL, a modelagem do banco de dados, a migration inicial e os scripts de seed.
O [segundo](/prompts/MainLayout.md) foi para a criação do conteiner inicial do projeto web, para servir de base às rotas de comunicacoes e processos.
Ambos os prompts foram escritos pelo GTP-6.2 atuando em assistência comigo, fazendo o levantamento dos requisitos para a implementação e posteriormente gerando o prompt que seria lido e desenvolvido pelo Codex.

## Onde a IA errou

Em vários momentos o Codex me retornou implementações imprecisas, a maioria das vezes por adicionar complexidade demais onde não era necessário e ter dificuldade de manter o padrão de código que eu gostaria. Um exemplo simples disso foi no script python gerado na resposta da primeira pergunta. O agente teve dificuldade de chegar a um resultado que cobrisse a quantidade de abstrações presentes no legado.csv. Durante execução dos testes unitários e analisando os resultados do saida.json manualmente, pude captar inconsistências. Evoluí e detalhei melhor o prompt de geração do script até chegar em um resultado bom. Alguns trechos do script eu tive que escrever manualmente e utilizar de exemplo no prompt como um auxílio para o agente chegar em um resultado satisfatório.

## Como você validou o que foi gerado

Eu segui um padrão de implementação incremental e todas as implementações realizadas foram validadas por mim de duas formas, ou manualmente, verificando cada arquivo gerado, implementação e execução, ou em alguns casos utilizando testes unitários e testes de integração, como foi no back-end. Para validar e testar o fluxo defini alguns cases de teste que deveriam ter retornos específicos, validando o comportamento e o fluxo. Outro exemplo que citei anteriormente foi na problemática n° 1 do questionário. Validei algumas vezes o script python com os testes unitários e o teste de migração onde o script não passou nos testes, até que cheguei em um resultado aceitável.

## Onde você preferiu não usar IA, e por quê

Eu sinceramente utilizei IA em todo o processo de desenvolvimento, mas nas decisões fundamentais não utilizei. O alicerce do projeto, decisões de arquitetura, padrão de código, padrão de documentação, libs, em resumo a base do projeto e os requisitos foram decididos por mim, em algumas situações solicitei sujestões.
Sempre coube a mim compreender qual decisão tomar e porque, de acordo com o cenario.

## O que você ensinaria ao time sobre usar IA neste tipo de trabalho

Acredito que a IA seja uma ferramenta importante para aumentar a entrega no trabalho e está revolucionando o processo de desenvolvimento de software, mas seu uso ainda precisa ser direcionado pelo desenvolvedor.
Ensinaria o time a definir os requisitos, a arquitetura e os padrões de desenvolvimento antes de solicitar implementações, dividindo as tarefas em etapas menores e fornecendo instruções claras.
Nas minhas experiências pessoais, percebo que boa parte dos resultados negativos de implementações está relacionada à falta de contexto, análise ou levantamento de requisitos antes de elaborar o prompt. Quanto mais informações relevantes fornecemos ao agente e menos espaço deixamos para abstrações, mais assertivos tendem a ser os resultados.
Também considero fundamental questionar as soluções sugeridas e tomar cuidado com o compartilhamento de informações sensíveis, afinal, independente de quem gerou o código, a responsabilidade pela qualidade e pela entrega continua sendo do desenvolvedor.