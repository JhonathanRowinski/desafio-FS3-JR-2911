# 1. Acesso ao JusCash Comunicações

O JusCash Comunicações é uma aplicação web para consultar uma base de comunicações processuais inspiradas em publicações do Diário de Justiça Eletrônico Nacional (DJEN). Você pode combinar filtros, localizar um processo e ler suas movimentações em uma única tela de detalhes.

A base desta entrega é demonstrativa. Para verificar informações oficiais ou prazos processuais, consulte a publicação original e os canais do tribunal.

## 1.1 Entrar na aplicação

1. Abra, no navegador, o endereço disponibilizado para uso do sistema.
2. Na tela **Bem-vindo de volta**, preencha **E-mail** e **Senha** da sua conta.
3. Use o ícone de olho para exibir ou ocultar a senha, se precisar conferir o que digitou.
4. Selecione **Entrar**. Quando o acesso for confirmado, a página **Comunicações** será aberta.

Se o formulário informar que o e-mail ou a senha estão incorretos, confira os dois campos e tente novamente. Se ainda não tiver conta, selecione **Cadastre-se**.

![Tela de entrada com campos de e-mail e senha.](assets/screenshots/login.jpg)

<page>

# 2. Criar uma conta

1. Na tela de entrada, selecione **Cadastre-se**.
2. Em **Nome completo**, informe o nome que será associado à conta.
3. Em **E-mail**, informe um endereço válido.
4. Em **Senha**, defina uma senha com pelo menos oito caracteres. Repita a mesma senha em **Confirme sua senha**.
5. Selecione **Criar conta**. Se houver uma mensagem de validação junto a um campo, corrija-o e envie o formulário novamente.

Uma conta criada com sucesso normalmente entra na aplicação automaticamente. Se a mensagem informar que a conta foi criada, mas não foi possível entrar automaticamente, selecione **Entrar** e use o e-mail e a senha que acabou de cadastrar. Se o e-mail já estiver em uso, acesse a conta existente.

![Tela de cadastro com os quatro campos necessários.](assets/screenshots/registration.jpg)

<page>

# 3. Consultar comunicações

Após entrar, a página **Comunicações** reúne os filtros e os resultados. O cabeçalho mostra o logotipo e, à direita, o menu com as iniciais da sua conta. Use o botão à esquerda do logotipo para abrir ou fechar a barra lateral. Os ícones da barra lateral são visuais nesta versão.

Cada resultado mostra o número do processo, a classe processual quando disponível, a data de disponibilização, o tribunal, o tipo de comunicação, os destinatários e uma prévia do conteúdo. Para ler a comunicação completa e consultar as demais movimentações, selecione o cartão na lista. O botão **Resumir** está visível na interface e ainda não gera resumos.

![Página de Comunicações com cabeçalho, filtros e um resultado demonstrativo.](assets/screenshots/communications-list.jpg)

## 3.1 Carregar mais resultados

Quando houver mais resultados, **Ler mais** aparece após o último cartão. Selecione o botão para acrescentar novos resultados abaixo dos atuais. O botão desaparece após o último lote. Se surgir uma falha, os cartões anteriores permanecem na tela e você pode selecionar **Ler mais** novamente.

![Botão Ler mais abaixo dos resultados.](assets/screenshots/load-more.jpg)

<page>

# 4. Filtrar comunicações

## 4.1 Número do processo

1. No campo **Buscar por número do processo**, informe o número CNJ. Use o formato com pontuação, como **0000001-11.2025.8.26.0001**, ou os mesmos 20 dígitos sem pontuação.
2. Selecione a lupa ou pressione **Enter**. Se a busca indicar que o número é inválido, confira a quantidade de dígitos, o formato e o número informado.
3. Use o **X** do campo para limpar o número e voltar a consultar sem esse critério.

## 4.2 Tribunal

1. Selecione **Selecione um tribunal** para abrir a lista de siglas.
2. Selecione a sigla desejada, por exemplo **TJSP**. A busca é atualizada após a seleção.
3. Para mudar o tribunal ou consultar todos, abra o filtro novamente. Escolha a nova sigla ou **Todos os tribunais**.

![Lista de tribunais com a opção Todos os tribunais.](assets/screenshots/court-filter.jpg)

<page>

# 5. Usar datas e combinar filtros

## 5.1 Selecionar um intervalo

1. Selecione **Data inicial - Data final** para abrir o calendário. Use as setas do calendário para mudar de mês.
2. Selecione as duas datas que limitam a consulta. A lista só é atualizada depois da segunda seleção. Para consultar um único dia, selecione a mesma data duas vezes.
3. Confira o intervalo no campo. Para remover esse critério, selecione o **X** ao lado do período.

![Calendário usado para definir a data inicial e a data final.](assets/screenshots/date-range-filter.jpg)

## 5.2 Combinar critérios

Para consultar o que foi publicado por um tribunal em um mês, escolha a sigla e depois as duas datas que delimitam o período. Se também souber o número CNJ, informe-o e confirme com a lupa ou **Enter**. A busca considera os critérios em conjunto. Limpar um deles preserva os demais.

<page>

# 6. Ver os detalhes de um processo

1. Em **Comunicações**, selecione o cartão do processo que deseja consultar.
2. No cabeçalho de detalhes, confira o número, a classe quando disponível, o tribunal, os destinatários e o total de atualizações do processo. Esse total inclui todas as páginas.
3. Leia as movimentações na ordem apresentada. Cada cartão traz data, destinatários e o texto integral disponível.
4. Para retornar à lista, selecione **Diário Oficial** no caminho acima do cabeçalho.

![Detalhes de um processo demonstrativo com indicador e trecho destacado.](assets/screenshots/process-details.jpg)

## 6.1 Interpretar o indicador de trânsito em julgado

O indicador **Transitou em julgado** pode aparecer em dois lugares. No cabeçalho, representa o sinalizador fornecido pelo sistema para o processo como um todo. Em um cartão, indica que o texto daquela movimentação contém a expressão. A interface destaca as ocorrências da frase em vermelho no próprio conteúdo.

O destaque é uma indicação de leitura. Confira o contexto da movimentação e a fonte oficial antes de interpretar o estado jurídico do processo.

<page>

# 7. Navegar pelas movimentações

Quando houver mais de uma página, os controles aparecem abaixo das movimentações. Selecione **Anterior**, **Próximo** ou um número de página disponível. A página atual tem uma borda de destaque, e as reticências representam páginas intermediárias omitidas. Depois que uma nova página carrega, a tela volta ao topo. Se a consulta falhar, a página anterior volta a aparecer e você pode tentar novamente.

![Controles de paginação das movimentações com a primeira página selecionada.](assets/screenshots/pagination.jpg)

## 7.1 Entender o carregamento e os resultados vazios

Os blocos cinza que aparecem durante uma consulta indicam que os dados estão carregando. Aguarde até que os cartões ou a mensagem de resultado sejam exibidos.

Se aparecer **Nenhuma comunicação encontrada**, a consulta terminou sem correspondências para os critérios escolhidos. Revise o número e as datas, troque o tribunal ou retire um filtro para ampliar a busca. Uma falha de carregamento aparece em uma mensagem de erro.

![Exemplo de uma consulta concluída sem resultados.](assets/screenshots/communications-empty-state.jpg)

<page>

# 8. Mensagens de erro e saída

## 8.1 O que fazer quando uma operação falhar

**Erros de campo** aparecem perto do dado que precisa ser corrigido. **Mensagens do formulário**, como credenciais incorretas ou e-mail já cadastrado, aparecem dentro do próprio formulário.

As **mensagens temporárias** aparecem no canto superior direito quando uma operação falha. Leia o que ocorreu e tente novamente. Você pode fechar a mensagem pelo **X** ou aguardar até que ela desapareça. Se a abertura dos detalhes falhar, use **Diário Oficial** para voltar à lista e selecionar o processo novamente.

![Mensagem temporária de falha ao carregar comunicações.](assets/screenshots/error-toast.jpg)

## 8.2 Encerrar a sessão

1. No canto superior direito, abra o menu identificado pelas iniciais da sua conta.
2. Selecione **Sair**. O sistema encerra a sessão e retorna à tela de login.

Se a sessão expirar enquanto você usa o sistema, entre novamente para recuperar o acesso às páginas protegidas.

![Menu do usuário com a opção Sair.](assets/screenshots/user-menu.jpg)

<page>

# 9. Usar a aplicação no celular

Acesse pelo navegador do celular. Os filtros se organizam em uma coluna quando falta espaço. O botão à esquerda do logotipo abre a barra lateral sobre o conteúdo. Para fechá-la, use o mesmo botão ou toque fora da barra.

Selecione um cartão para entrar nos detalhes. Os dados do processo e o conteúdo das movimentações se ajustam à largura da tela. Quando os textos **Anterior** e **Próximo** não couberem, use as setas da paginação.

![Tela de detalhes no navegador móvel, com os dados do processo organizados em coluna.](assets/screenshots/mobile-process-details.jpg)

As capturas deste manual foram feitas na aplicação em uma prévia local com dados fictícios.
