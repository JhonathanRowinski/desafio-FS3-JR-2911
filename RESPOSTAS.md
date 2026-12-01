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
Também optei por manter os negócios mesmo quando havia repetição de CPF, processo e tribunal, sem descartar transações por esse motivo. Entendi que o objetivo da tarefa era migrar os dados e não tentar determinar nesse momento se as repetições eram indevidas. Elas podem ter alguma justificativa no contexto do sistema legado e merecem uma análise posterior. Além disso, a repetição de negócios não gera conflito nessa estrutura do banco de dados. Assim, apenas clientes e processos são cadastrados uma única vez, enquanto cada transação válida gera seu próprio negócio.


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

### Sintoma 1 — Depois da manutenção do RabbitMQ, a fila só cresce

**Causa: ausência de reconexão automática.**

**Linhas 11 e 12:**

```typescript
const conexao = await amqp.connect(process.env.RABBITMQ_URL!);
conexao.on('close', () => console.warn('[rabbitmq] conexão fechada'));
```

A conexão com o RabbitMQ é estabelecida apenas uma vez. O listener do evento `close` apenas registra a desconexão no console, sem executar nenhuma tentativa de reconexão.

**Linhas 14 a 17:**

```typescript
const canal = await conexao.createChannel();
await canal.prefetch(500); // aumentado para dar vazão no pico da manhã

await canal.consume(FILA, async (msg) => {
```

O canal e o consumer estão vinculados à conexão estabelecida anteriormente. Quando o RabbitMQ é reiniciado, esses recursos são encerrados e não são recriados automaticamente pela implementação atual.

**Linha 39:**

```typescript
setInterval(() => console.log('[worker] vivo'), 30_000);
```

O `setInterval()` mantém o event loop do Node.js ativo mesmo após a perda da conexão. Além disso, o log é emitido independentemente do estado operacional do consumer.

Isso explica por que os pods permanecem com o status `Running` e continuam emitindo logs, enquanto a fila acumula mensagens e apresenta zero consumers ativos.

**Solução:** implementar uma estratégia de reconexão automática que restabeleça a conexão, recrie o canal, reaplique suas configurações e registre novamente o consumer.

### Sintoma 2 — Comunicações duplicadas

**Causa: condição de corrida e ausência de uma restrição de unicidade no banco de dados.**

**Linhas 22 a 30:**

```typescript
const existente = await prisma.comunicacao.findFirst({
  where: { idExterno: evento.idExterno },
});
if (existente) {
  canal.ack(msg);
  return;
}

await prisma.comunicacao.create({ data: mapearComunicacao(evento) });
```

O código realiza uma consulta para verificar se a comunicação já existe e, caso não exista, realiza sua inserção. Entretanto, essas operações são independentes, permitindo uma condição de corrida (*race condition*).

Como existem quatro réplicas do worker e o publisher utiliza uma estratégia de entrega *at-least-once*, duas réplicas podem receber a mesma comunicação simultaneamente.

Nesse cenário:

1. O worker A consulta o banco e não encontra a comunicação.
2. O worker B consulta o banco e também não encontra a comunicação.
3. O worker A realiza a inserção.
4. O worker B realiza outra inserção com o mesmo `idExterno`.

Como a coluna `id_externo` possui apenas um índice convencional, e não uma restrição `UNIQUE`, o banco de dados permite ambas as inserções.

**Solução:** adicionar uma restrição UNIQUE à coluna id_externo e substituir as operações findFirst() e create() pelo método createMany() com skipDuplicates: true. Dessa forma, o próprio banco de dados garante a unicidade das comunicações, tratando conflitos de forma atômica e assegurando a idempotência da persistência, mesmo com múltiplas réplicas operando simultaneamente.

### Sintoma 3 — A DLQ está sempre vazia, embora o log mostre erros

**Causa 1: routing key incorreta.**

**Linha 8:**

```typescript
const DLQ_ROUTING_KEY = 'comunicacao.capturada.dql';
```

A routing key definida no código possui um erro de digitação: termina em `dql`, enquanto o binding configurado no RabbitMQ termina em `dlq`.

| Origem              | Routing key                 |
| ------------------- | --------------------------- |
| Consumer            | `comunicacao.capturada.dql` |
| Binding do RabbitMQ | `comunicacao.capturada.dlq` |

Consequentemente, as mensagens publicadas utilizando essa routing key não encontram uma fila de destino compatível, o que explica a DLQ vazia e o indicador `Publish (unroutable, dropped)` apresentado no RabbitMQ.

**Causa 2: ausência de confirmação da publicação.**

**Linha 14:**

```typescript
const canal = await conexao.createChannel();
```

O código utiliza um canal convencional, que não fornece confirmações de publicação (*publisher confirms*).

**Linhas 32 a 36:**

```typescript
} catch (erro) {
  console.error('[consumer] erro ao processar, enviando para a DLQ', erro);
  canal.publish(EXCHANGE, DLQ_ROUTING_KEY, msg.content);
  canal.ack(msg);
}
```

Na linha 34, a mensagem é publicada sem aguardar uma confirmação do RabbitMQ. Na linha 35, o `ack` é executado imediatamente, autorizando a remoção da mensagem original da fila.

Caso a publicação falhe, a mensagem original poderá ser removida sem que tenha sido encaminhada à DLQ, ocasionando perda de dados.

**Causa 3: ausência de verificação do roteamento.**

**Linha 34:**

```typescript
canal.publish(EXCHANGE, DLQ_ROUTING_KEY, msg.content);
```

A publicação não utiliza a opção `mandatory: true` nem possui tratamento para o evento `return`. Dessa forma, mensagens que não encontram uma fila de destino podem ser descartadas sem que o consumer seja notificado dessa falha.

Mesmo utilizando um canal com confirmação de publicação, é necessário verificar o roteamento, pois o RabbitMQ pode confirmar uma publicação que não foi encaminhada a nenhuma fila.

## 2. Problemas adicionais identificados

### 2.1. Prefetch elevado

**Linha 15:**

```typescript
await canal.prefetch(500); // aumentado para dar vazão no pico da manhã
```

O `prefetch` determina a quantidade máxima de mensagens entregues ao consumer que podem permanecer sem confirmação.

Com quatro réplicas e um `prefetch` de 500, o sistema pode manter até 2.000 mensagens não confirmadas simultaneamente.

Como o callback do consumer é assíncrono, várias mensagens podem ser processadas concorrentemente, aumentando o consumo de memória e a demanda sobre o pool de conexões do banco de dados.

**Solução:** reduzir o `prefetch`. Ajustar o valor com base em testes de carga e métricas de desempenho.


### (b) Trecho corrigido · até 40 linhas

Um trecho do código aplicando algumas das correções mencionadas. Tentei ao máximo atender o limite de 40 linhas. Não foquei em adicionar tratativas de erro e de observabilidade, foquei apenas em corrigir a lógica da solução dentro do limite.

```ts

const DLQ = 'comunicacoes.capturadas.dlq';

async function main() {
  while (true) {
    let connection: amqp.ChannelModel | undefined;

    try {
      connection = await amqp.connect(process.env.RABBITMQ_URL!);
      connection.on('error', console.error);

      const connectionClosed = new Promise<void>(resolve => {
        connection!.once('close', () => {
          console.warn('[rabbitmq] Connection closed.');
          resolve();
        });
      });

      const channel = await connection.createConfirmChannel();

      channel.on('error', console.error);
      channel.once('close', () => {
        void connection?.close().catch(() => {});
      });

      await channel.assertQueue(DLQ, { durable: true });
      await channel.prefetch(20);

      await channel.consume(QUEUE, async (message) => {
        if (!message) {
          void channel.close().catch(() => {});
          return;
        }

        try {
          const event = JSON.parse(message.content.toString());

          await prisma.comunicacao.createMany({
            data: mapearComunicacao(event),
            skipDuplicates: true,
          });

          channel.ack(message);
        } catch {
          channel.sendToQueue(DLQ, message.content, { persistent: true },
            error => error 
            ? channel.nack(message, false, true)
            : channel.ack(message));
        }
      });

      await connectionClosed;
    } catch (error) {
      console.error('[rabbitmq] Error:', error);
    } finally {
      await connection?.close().catch(() => {});
    }

    await new Promise(resolve => setTimeout(resolve, 3000));
  }
}

```

### (c) Como garantir gravação única

Para garantir que cada comunicação seja gravada uma única vez, eu adotaria uma estratégia de processamento idempotente, utilizando o campo idExterno como identificador único da comunicação.
Adicionaria uma restrição UNIQUE à coluna id_externo e utilizaria o método createMany() com a opção skipDuplicates: true. Assim, mesmo que várias réplicas tentem inserir a mesma comunicação simultaneamente, o próprio banco de dados garantirá que apenas uma inserção seja realizada.
Também manteria o ack somente após a conclusão bem-sucedida da operação no banco de dados. Dessa forma, caso uma comunicação seja gravada e ocorra uma falha antes da confirmação da mensagem, ela poderá ser entregue novamente sem gerar um registro duplicado.
Com essa abordagem, não preciso garantir que cada mensagem seja entregue ou processada uma única vez, mas sim que seu processamento, independentemente da quantidade de reentregas, resulte em um único registro no banco de dados.

## P3 — Kubernetes · 

### (a) Cadeia de causas · até 8 linhas

1. O PR #311 introduziu um cache em memória sem limite de tamanho ou expiração.
2. O pico de acessos provocou crescimento contínuo da memória utilizada pelos Pods.
3. O limite de 256 MiB do container, incompatível com o heap configurado, resultou em OOMKilled.
4. O Garbage Collector e as reinicializações elevaram o consumo de CPU.
5. O HPA reagiu aumentando a quantidade de réplicas de 3 para 10.
6. Os pools de até 20 conexões por réplica esgotaram a capacidade do PostgreSQL.
7. As probes dependentes do banco falharam, causando reinicializações e retirada de Pods do tráfego.
8. A redução da capacidade de atendimento resultou em erros 502/504 e indisponibilidade parcial.

### (b) 3 ações agora, em ordem

1. Conter o escalonamento horizontal: limitar temporariamente o HPA a três réplicas, reduzindo a pressão sobre o PostgreSQL e evitando que novas instâncias agravem o esgotamento das conexões.
2. Realizar o rollback da aplicação: recuperar a última imagem estável anterior ao PR #311 e realizar um novo deploy, eliminando a causa raiz do incidente. Como a imagem utiliza a tag latest, seria necessário identificar a versão anterior pelo seu digest, garantindo que a imagem correta seja restaurada.
3. Monitorar e validar a recuperação: acompanhar o consumo de memória e CPU, a quantidade de conexões com o banco, as reinicializações dos containers e a taxa de erros HTTP, além de validar o funcionamento da listagem de comunicações antes de restabelecer o escalonamento automático.

Observação: a limitação a três réplicas é uma medida emergencial baseada na capacidade atual do banco, não uma solução definitiva.

### (c) Mudanças nos manifests

### Deployment — `deployment.yaml`

```diff
 spec:
-  replicas: 3
+  strategy:
+    type: RollingUpdate
+    rollingUpdate:
+      maxSurge: 1
+      maxUnavailable: 0

-          image: registry.exemplo.com/comunicacoes/api:latest
-          imagePullPolicy: Always
+          image: registry.exemplo.com/comunicacoes/api@sha256:<digest>
+          imagePullPolicy: IfNotPresent

           env:
             - name: DATABASE_URL
-              value: "postgresql://app:S3nh4Forte!@postgres.interno:5432/app?connection_limit=20"
+              valueFrom:
+                secretKeyRef:
+                  name: api-comunicacoes-secret
+                  key: database-url
             - name: NODE_OPTIONS
-              value: "--max-old-space-size=1024"
+              value: "--max-old-space-size=256"

           resources:
             requests:
               cpu: 200m
-              memory: 256Mi
+              memory: 512Mi
             limits:
               cpu: "1"
-              memory: 256Mi
+              memory: 512Mi

+          startupProbe:
+            httpGet:
+              path: /health/live
+              port: 3000
+            periodSeconds: 5
+            timeoutSeconds: 2
+            failureThreshold: 30

           livenessProbe:
             httpGet:
-              path: /health
+              path: /health/live
               port: 3000
             periodSeconds: 10
-            timeoutSeconds: 1
+            timeoutSeconds: 2
             failureThreshold: 3

           readinessProbe:
             httpGet:
-              path: /health
+              path: /health/ready
               port: 3000
             periodSeconds: 10
-            timeoutSeconds: 1
+            timeoutSeconds: 3
+            failureThreshold: 3
```

### Horizontal Pod Autoscaler — `hpa.yaml`

```diff
   minReplicas: 3
   maxReplicas: 10
+  behavior:
+    scaleUp:
+      stabilizationWindowSeconds: 60
+      policies:
+        - type: Pods
+          value: 2
+          periodSeconds: 60
+    scaleDown:
+      stabilizationWindowSeconds: 300
+      policies:
+        - type: Percent
+          value: 25
+          periodSeconds: 60
   metrics:
     - type: Resource
       resource:
         name: cpu
         target:
           type: Utilization
           averageUtilization: 60
```

**Observações:** o Secret deverá armazenar a URL de conexão com
`connection_limit=5`, o digest deverá corresponder à imagem publicada
e os novos endpoints de saúde deverão ser implementados na aplicação.

Os valores propostos deverão ser validados através de testes de carga.
As alterações nos manifests não substituem a necessidade de corrigir
o crescimento ilimitado do cache no código da aplicação.

### (d) Por que homolog não pegou, e o que muda no processo

O ambiente de homologação é diferente do ambiente de produção, provavelmente com um volume significativamente menor de comunicações, além de uma quantidade inferior de acessos e processamento (mesmo que 2000 comunicações ainda sejam uma quantia bem considerável). Somado à ausência de testes de carga e às diferenças nas configurações de infraestrutura, como a utilização de apenas uma réplica, o ambiente permitiu validar o funcionamento da aplicação, mas não seu comportamento sob as condições reais de produção com quantidades semelhantes de processamento e consumo de memória. Dessa forma, problemas como o crescimento excessivo do cache, o escalonamento horizontal e o esgotamento das conexões com o banco de dados não foram identificados.

Para evitar novos incidentes, adotaria configurações de infraestrutura e uma massa de dados em homologação mais próximas às de produção. Considerando que o volume de acessos em homologação naturalmente é inferior, incluiria testes de carga no processo de validação dos deploys, simulando as condições de utilização de produção e avaliando o comportamento da aplicação, o consumo de recursos e o escalonamento automático antes da publicação de uma nova versão.

### (e) Mensagem para o CS · até 5 linhas, sem jargão

"Bom dia!
Identificamos uma instabilidade na consulta de comunicações após a atualização de sexta-feira.
O aumento de acessos nesta manhã agravou o problema, causando falhas e lentidão para alguns clientes.
Estamos trabalhando para restaurar a versão anterior e normalizar o atendimento.
Enviaremos uma nova atualização assim que confirmarmos a recuperação do serviço."

## P4 — Code review do PR #142 · 

| # | Arquivo:linha | Severidade | Comentário |
|---|---|---|---|
| 1 | `src/clientes/clientes-comunicacoes.service.ts:10-15` | Bloqueante | **SQL Injection:** O CPF é interpolado diretamente na consulta executada com `$queryRawUnsafe`, permitindo uma possível manipulação da instrução SQL. Utilizar os métodos de consulta do Prisma ou consultas parametrizadas com `$queryRaw`. |
| 2 | `src/clientes/clientes-comunicacoes.controller.ts:6-8` | Bloqueante | **Ausência de autenticação e autorização:** O controller não utiliza explicitamente o `JwtAuthGuard`, diferentemente do controller de comunicações. Garantir a autenticação e a autorização dos usuários, restringindo o acesso às informações dos clientes conforme suas permissões. |
| 3 | `src/clientes/clientes-comunicacoes.controller.ts:16` | Bloqueante | **Exposição de informações sensíveis nos logs:** O registro do CPF e de todos os headers da requisição pode expor dados pessoais, tokens de autenticação e cookies. Remover essas informações dos logs, mantendo apenas os dados necessários para rastreabilidade e monitoramento. |
| 4 | `src/clientes/clientes-comunicacoes.controller.ts:15,23-25` | Bloqueante | **Ausência de tipagem e validação dos parâmetros:** O CPF é recebido como `any` e os parâmetros não possuem validação. A ausência do CPF pode fazer com que o Prisma ignore o filtro, dependendo de sua configuração. Criar DTOs devidamente tipados, validar a obrigatoriedade, o formato e se os parâmetros são consistentes. |
| 5 | `src/clientes/clientes-comunicacoes.service.ts:10-22` | Importante | **Consultas ineficientes e ausência de paginação:** É realizada uma consulta adicional para cada comunicação encontrada. Além disso, a ausência de paginação pode comprometer o desempenho. Utilizar os recursos de consulta relacional do Prisma, implementar paginação e retornar apenas os campos necessários. A consulta pode ser otimizada e realizada uma unica vez. |
| 6 | `src/clientes/clientes-comunicacoes.service.ts:25-27` | Importante | **Tratamento inadequado de exceções:** O bloco `catch` retorna uma lista vazia para qualquer exceção, impossibilitando a diferenciação entre uma busca sem resultados e uma falha na aplicação. Utilizar o mecanismo de tratamento de exceções do projeto, garantindo o registro adequado dos erros e o retorno do status HTTP correspondente. |
| 7 | `src/clientes/clientes-comunicacoes.service.ts:34-41` | Importante | **Resultados incompletos na consulta por período:** O limite fixo de 100 registros pode gerar relatórios incompletos. Além disso, quando a data final é informada sem horário, as comunicações disponibilizadas ao longo do último dia podem ser desconsideradas. Implementar paginação com ordenação determinística e ajustar o intervalo de datas considerando o fuso horário da regra de negócio. |
| 8 | `prisma/schema.prisma:17` | Importante | **Alteração do banco de dados sem migration e índice:** A coluna CPF foi adicionada sem uma migration correspondente no PR e sem um índice que auxilie as consultas. Avaliar a possibilidade de adicionar a migration e um índice composto por CPF e identificador da comunicação. Definir uma estratégia para preenchimento do campo CPF nos registros existentes. |

**Decisão:**

❌ **Pedir mudanças**

**Feedback para quem abriu o PR (2–3 linhas):**

A implementação está bem direcionada à necessidade apresentada, mas precisamos ajustar alguns pontos de segurança, desempenho e confiabilidade.
O uso de IA é válido como apoio ao desenvolvimento, sendo importante revisar o código gerado e garantir sua aderência aos padrões do projeto.
Após esses ajustes e a inclusão de testes automatizados, podemos seguir com uma nova revisão. 😉

## P5 — Integração externa instável ·  até 150 palavras

Inicialmente, seria necessário rever a janela de execução do job, pois, se o job consulta um processo por vez, considerando o limite de 100 requisições por minuto, seria possível consultar apenas 6.000 processos por hora. Avaliaria a possibilidade de realizar consultas em lote, caso o fornecedor ofereça esse recurso.

Utilizaria uma fila persistente para distribuir as consultas, com controle de concorrência e Rate Limiting para respeitar o limite do fornecedor. Em caso de falhas temporárias, realizaria novas tentativas com intervalos progressivos. Cada mensagem seria confirmada somente após a atualização dos dados no banco, permitindo retomar o processamento sem reiniciar toda a operação.

Para os webhooks, utilizaria o identificador único do evento para evitar duplicidades e a versão ou data de ocorrência para identificar eventos antigos. Tanto nos webhooks quanto nas consultas do job, a atualização seria realizada de forma atômica, garantindo que informações antigas não sobrescrevam dados mais recentes.

## P6 — Consulta lenta · até 150 palavras + SQL

A consulta A realiza uma varredura completa da tabela devido à aplicação de uma expressão regular sobre a coluna numero_processo, impedindo o aproveitamento direto do índice existente. A solução consiste em aplicar a expressão regular sobre o parâmetro recebido, em vez de aplicá-la sobre os registros da tabela, gerando uma segunda representação do número do processo com a máscara padrão do CNJ.

A consulta B realiza uma varredura completa seguida de uma ordenação em disco. A solução consiste na criação de um índice composto sobre a data de disponibilização e o ID, juntamente com uma subconsulta responsável pela paginação e um `INNER JOIN` para recuperar somente os registros selecionados.

A consulta C realiza contagens custosas e utiliza uma condição com `OR`. A solução utiliza `CASE` para separar os cenários de contagem e reaproveita a estratégia da consulta A.

Validaria as melhorias utilizando `EXPLAIN (ANALYZE, BUFFERS)`, comparando os planos de execução, tempos de resposta, utilização de índices e operações de leitura em disco.

### Consulta A — Busca por número do processo

```sql
SELECT c.id, c.numero_processo, c.data_disponibilizacao,
       c.tipo, c.conteudo
FROM comunicacao c
WHERE c.numero_processo IN (
    $1,
    regexp_replace(
        $1,
        '^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$',
        '\1-\2.\3.\4.\5.\6'
    )
)
ORDER BY c.data_disponibilizacao DESC
LIMIT 20 OFFSET 0;
```

### Consulta B — Listagem sem filtro

**Criação do índice composto:**

```sql
CREATE INDEX CONCURRENTLY comunicacao_data_id_idx
ON comunicacao (
    data_disponibilizacao DESC,
    id DESC
);
```

**Nova consulta:**

```sql
SELECT c.id, c.numero_processo, c.data_disponibilizacao,
       c.tipo, c.conteudo
FROM comunicacao c
INNER JOIN (
    SELECT id, data_disponibilizacao
    FROM comunicacao
    ORDER BY data_disponibilizacao DESC, id DESC
    LIMIT 20 OFFSET 40000
) p ON c.id = p.id
ORDER BY c.data_disponibilizacao DESC, c.id DESC;
```

### Consulta C — Total para paginação

```sql
SELECT CASE
    WHEN $1::text IS NULL THEN (
        SELECT count(*)
        FROM comunicacao
    )
    ELSE (
        SELECT count(*)
        FROM comunicacao c
        WHERE c.numero_processo IN (
            $1,
            regexp_replace(
                $1,
                '^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$',
                '\1-\2.\3.\4.\5.\6'
            )
        )
    )
END AS total;
```

## P7 — Dados sensíveis e IA ·  até 150 palavras

Não recorreria necessariamente à IA para solucionar esse problema, pois acredito que nem todos os problemas do dia a dia exigem a utilização de agentes para serem solucionados. Inicialmente, buscaria alternativas de diagnóstico junto ao time, investigando a causa do erro.
Caso a utilização da IA fosse relevante para explorar novas abordagens ou agilizar a análise, realizaria previamente a sanitização manual do log, removendo todos os dados pessoais, tokens JWT, chaves privadas e demais informações confidenciais. Esses valores poderiam ser substituídos por dados fictícios ou marcadores, preservando apenas o contexto técnico necessário para a análise.
Não utilizaria IA caso não fosse possível garantir a remoção das informações confidenciais ou quando seu uso contrariasse as políticas de segurança da instituição.