# Parte 2 — Respostas

> Seja direto: diagnóstico, solução, prioridade e trade-offs. Respeite os limites; o que passar deles
> não será lido.

## P1 — Migração entre bancos com estruturas diferentes ·

### (a) Problemas encontrados e decisões
| Problema nos dados | Linhas (ID) | Decisão | Por quê |
|---|---|---|---|
| CPF inválido | 1006 | Rejeitar o cliente e o negócio associado, registrando o motivo da rejeição. | Não é possível estabelecer um cadastro de cliente confiável sem um CPF válido. |
| Número CNJ inválido ou incompleto | 1004 e 1013 | Rejeitar o processo e o negócio associado, documentando a inconsistência. | O número precisa atender ao padrão CNJ e possuir dígitos verificadores válidos. |
| Sigla de tribunal desconhecida | 1005 | Rejeitar o processo e o negócio associado, informando a sigla não reconhecida. | Não é possível identificar com segurança o tribunal de origem. |
| CPF e número CNJ duplicados | 1001 e 1010 | Cadastrar o cliente e o processo apenas uma vez e reutilizar seus identificadores nos negócios. | Evitar duplicidade de entidades, preservando cada transação individualmente. |
| Status não reconhecido | 1009 | Rejeitar os negócios e registrar os respectivos motivos. | Evitar atribuir um status incorreto quando não existe uma correspondência definida no destino. |
| Datas de compra inválidas ou ausentes | 1007 e 1008 | Atribuir `NULL` à data e registrar um aviso, mantendo o negócio. | A data é opcional e sua ausência ou inconsistência não deve impedir a migração do negócio. |
| Formatos diferentes de CPF e CNJ | Diversos registros | Remover pontuações e caracteres de formatação, mantendo apenas os dígitos antes da validação. | Permitir a identificação e comparação dos mesmos documentos independentemente da formatação original. |
| Siglas de tribunais com diferenças de escrita | Diversos registros | Ajustar maiúsculas, minúsculas e caracteres especiais, utilizando correspondências explícitas de siglas e nomes oficiais. | Reconhecer diferentes representações do mesmo tribunal sem aceitar valores desconhecidos. |
| Nomes de usuários com capitalização inconsistente | Diversos registros | Padronizar os nomes para letras maiúsculas antes de persistir os dados. | Manter um padrão único de apresentação dos nomes no banco de destino. |
| Status com diferenças de escrita e representação | Diversos registros | Ajustar a escrita dos valores e utilizar correspondências explícitas para convertê-los aos status definidos no novo sistema. | Garantir que diferentes representações do mesmo status sejam interpretadas corretamente, sem aceitar valores desconhecidos. |
| Deságio sem padronização | Diversos registros | Padronizar os valores removendo o caractere `%` e ajustando o separador decimal. Verificar se o valor percentual é válido; caso contrário, atribuir `NULL` ao campo e registrar um aviso, sem rejeitar o negócio. | Garantir que o deságio seja armazenado em um formato numérico consistente, preservando o negócio quando a informação opcional for inválida. |
| Valores monetários sem padronização | Diversos registros | Interpretar os diferentes separadores de milhar e decimais, validar as casas decimais e converter os valores para centavos. Quando ausentes ou inválidos, atribuir `NULL` e registrar um aviso, mantendo o negócio. | Garantir consistência e precisão no armazenamento dos valores monetários, sem descartar negócios por informações opcionais. |

Resumidamente, o legado apresenta falta de padronização e inconsistências em diversos campos. Por isso priorizei a formatação e a validação dos dados buscando preservar o máximo possível das informações.
Quando não foi possível validar algum dado obrigatório, rejeitei o registro e documentei o motivo. Já nos campos opcionais, mantive o negócio na migração atribuindo `NULL` ao campo inválido e registrando um aviso.
Também optei por manter os negócios mesmo quando havia repetição de CPF, processo ou tribunal, sem descartar transações por esse motivo. Entendi que o objetivo da tarefa era migrar os dados e não tentar determinar nesse momento se as repetições eram indevidas. Elas podem ter alguma justificativa no contexto do sistema legado e merecem uma análise posterior. Além disso, a repetição de negócios não gera conflito nessa estrutura do banco de dados. Assim, apenas clientes e processos são cadastrados uma única vez, enquanto cada transação válida gera seu próprio negócio.


### (b) Código
<!-- em problemas/01-migracao/solucao/ — DTOs + transformação → saida.json + ≥ 3 testes (pytest). Diga como rodar: -->
## Como executar

A partir da raiz do projeto, acesse o diretório da solução:

```bash
cd problemas/01-migracao/solucao
```

### Executar a migração

Para processar o arquivo legado e gerar os arquivos JSON:

```bash
python migrar.py
```

### Executar os testes

Para executar os testes:

```bash
python -m pytest
```


### (c) Como rodar em produção · até 10 linhas

Eu começaria realizando um backup consistente da base de produção e restaurando-o em um ambiente controlado onde executaria a migração e validaria os resultados. Após essa etapa, prepararia uma instância separada do PostgreSQL para receber a carga inicial, isolando o processo do ambiente utilizado pela aplicação principal. Como o sistema legado continuaria recebendo alterações, avaliaria uma estratégia como CDC (Change Data Capture) ou mecanismo semelhante para identificar e processar incrementalmente os novos registros e as alterações realizadas. Também monitoraria os dados sincronizados, pois inconsistências ou particularidades ainda não identificadas no legado podem exigir ajustes no script e adaptações na estratégia de migração. Acompanharia possíveis divergências até a virada. Após a validação final, direcionaria a aplicação para o PostgreSQL, mantendo o banco antigo preservado temporariamente para uma eventual necessidade de rollback. Os dados que forem rejeitados no processo por inconsistências devem ser analisados em separado para serem inseridos na nova base somente após serem corrigidos.


## P2 — Fila RabbitMQ · 

### (a) Causa de cada sintoma (aponte as linhas)

### (b) Trecho corrigido · até 40 linhas
```ts
```

### (c) Como garantir gravação única

## P3 — Kubernetes · 

### (a) Cadeia de causas · até 8 linhas

### (b) 3 ações agora, em ordem
1.
2.
3.

### (c) Mudanças nos manifests
```yaml
```

### (d) Por que homolog não pegou, e o que muda no processo

### (e) Mensagem para o CS · até 5 linhas, sem jargão

## P4 — Code review do PR #142 · 

| # | Arquivo:linha | Severidade | Comentário |
|---|---|---|---|

**Decisão:** <!-- aprovar / pedir mudanças -->

**Feedback para quem abriu o PR (2–3 linhas):**

## P5 — Integração externa instável ·  até 150 palavras

## P6 — Consulta lenta · até 150 palavras + SQL

```sql
```

## P7 — Dados sensíveis e IA ·  até 150 palavras
