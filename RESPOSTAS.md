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
