# Implementação do MainLayout — Layout das páginas autenticadas

## 1. Objetivo

Implementar a estrutura visual principal das páginas autenticadas da aplicação JusCash, localizada no frontend `web/`.

O novo layout será denominado `MainLayout` e será responsável por hospedar as páginas de comunicações e detalhes de processos.

Utilizar como referência visual o screenshot do Figma fornecido junto a este prompt.

Nesta etapa, implementar exclusivamente:

- Estrutura principal do layout autenticado.
- Header.
- Sidebar.
- Logotipo institucional.
- Menu do usuário autenticado.
- Exibição das iniciais do usuário.
- Encerramento da sessão.
- Área de renderização das rotas filhas.
- Integração com as rotas autenticadas existentes.

Não implementar o conteúdo das páginas de comunicações ou processos nesta etapa.

## 2. Análise da implementação existente

Antes de iniciar, analisar:

- `AGENTS.md`.
- Estrutura atual do frontend.
- Implementação do `AuthLayout`.
- Implementação da `LoginPage` e da `RegisterPage`.
- Configuração atual das rotas.
- AuthService.
- AuthSession.
- Contexto e provider de autenticação.
- Mecanismos de proteção e redirecionamento de rotas.
- Estilos globais.
- Variáveis SCSS.
- Assets institucionais existentes.

A implementação atual é a referência obrigatória de arquitetura, organização, qualidade e padronização.

Não introduzir novas estratégias para responsabilidades que já possuem soluções implementadas no projeto.

## 3. Padrões de desenvolvimento

Preservar rigorosamente os padrões estabelecidos nas implementações anteriores, especialmente no AuthLayout, LoginPage e RegisterPage.

Manter consistência em:

- Estrutura e organização dos arquivos.
- Indentação.
- Formatação.
- Espaçamentos.
- Quebras de linha.
- Organização dos imports.
- Nomenclatura em inglês.
- Organização dos tipos, estados, referências e métodos.
- Organização do JSX.
- Ordenação das propriedades dos elementos HTML.
- Organização dos seletores e propriedades SCSS.
- Separação de responsabilidades.
- Documentação JSDoc em inglês.

A documentação deverá explicar não somente o que cada elemento faz, mas também sua responsabilidade e participação dentro do fluxo da aplicação.

Utilizar:

- React.
- TypeScript.
- HTML semântico.
- SCSS Modules.
- Variáveis SCSS existentes.
- Lucide React.
- React Router.
- Contexto de autenticação existente.

Não adicionar novas dependências.

Evitar abstrações desnecessárias, código excessivamente defensivo e componentes genéricos sem uma necessidade concreta.

## 4. Estrutura de arquivos

Criar o novo layout na mesma raiz do AuthLayout:

```text
web/src/
├── layouts/
│   ├── auth/
│   │   ├── auth.layout.tsx
│   │   └── auth.layout.module.scss
│   │
│   └── main/
│       ├── main.layout.tsx
│       └── main.layout.module.scss
```

O MainLayout deverá ser independente dos módulos de comunicações e processos.

Não criar o layout dentro do módulo de comunicações.

Inicialmente, manter o header, a sidebar e o menu do usuário dentro do próprio `MainLayout`.

Não criar componentes separados para essas estruturas nesta etapa.

Não criar handlers, hooks ou arquivos de models específicos para o layout sem uma necessidade concreta.

## 5. Estrutura principal

O layout deverá ocupar toda a área disponível da viewport.

Organizar sua estrutura em três regiões principais:

1. Header horizontal superior.
2. Sidebar vertical esquerda.
3. Área principal de conteúdo.

Representação estrutural:

```text
┌──────────────────────────────────────────────────────┐
│ Header                                     64px      │
├────────┬─────────────────────────────────────────────┤
│        │                                             │
│ Sidebar│                                             │
│        │                Main content                 │
│  72px  │                                             │
│        │                   Outlet                    │
│        │                                             │
└────────┴─────────────────────────────────────────────┘
```

O header deverá ocupar toda a largura da aplicação.

A sidebar deverá iniciar imediatamente abaixo do header e ocupar a altura restante da viewport.

A área principal deverá ocupar todo o espaço restante.

Utilizar CSS Grid ou Flexbox de maneira simples e consistente com a implementação do AuthLayout.

Evitar cálculos desnecessários de posicionamento, dimensões ou utilização excessiva de posicionamento absoluto.

Utilizar elementos HTML semanticamente apropriados.

O MainLayout deverá renderizar o componente `Outlet` do React Router na área principal.

## 6. Identidade visual

Reutilizar as variáveis e estilos existentes em `web/src/styles/`.

Considerar as especificações já estabelecidas:

| Propriedade | Valor |
|---|---|
| Background do header | `#FAFAFA` |
| Background da sidebar | `#FAFAFA` |
| Background principal | `#FFFFFF` |
| Cor das bordas | `#D4D4D4` |
| Cor principal do texto | `#262626` |
| Cor secundária do texto | `#6D6D6E` |
| Fonte | Inter |
| Espessura das bordas | `1px` |
| Altura do header | `64px` |
| Largura da sidebar | `72px` |

Utilizar as variáveis SCSS existentes para as cores e propriedades compartilhadas.

Não duplicar valores de cores que já possuem variáveis definidas.

As dimensões específicas do MainLayout poderão ser declaradas diretamente em seu SCSS Module.

Preservar a identidade visual da aplicação e reproduzir fielmente a referência fornecida.

## 7. Header

O header deverá possuir:

- Altura de `64px`.
- Largura de 100%.
- Background `#FAFAFA`.
- Borda inferior de `1px`, utilizando a cor de borda existente.
- Alinhamento vertical centralizado.

Dividir seu conteúdo em dois grupos:

### Grupo esquerdo

- Botão com o ícone `PanelLeft`.
- Logotipo institucional da JusCash.

### Grupo direito

- Botão do menu do usuário.
- Avatar circular com as iniciais.
- Ícone `ChevronDown`.

Utilizar Flexbox para posicionar os grupos nas extremidades do header.

Utilizar espaçamentos consistentes com o Figma.

### Botão PanelLeft

Utilizar o componente `PanelLeft` do Lucide React.

O botão deverá:

- Ser um elemento HTML `button`.
- Possuir `type="button"`.
- Possuir background transparente no estado normal.
- Possuir um efeito visual discreto de hover.
- Possuir border radius consistente com os demais controles.
- Possuir o ícone centralizado.
- Possuir descrição acessível.

O botão é exclusivamente visual nesta etapa.

Não implementar abertura, fechamento ou expansão da sidebar.

Não adicionar eventos de clique vazios, logs ou ações provisórias.

### Logotipo

Reutilizar exatamente o mesmo arquivo PNG colorido da JusCash utilizado no AuthLayout.

Verificar o caminho e o nome real do asset antes de implementar.

Não criar uma nova imagem.

Não reproduzir o logotipo utilizando texto, SVG ou CSS.

Preservar as proporções originais da imagem.

Utilizar aproximadamente `128px` de largura como referência inicial, ajustando conforme o Figma.

O logotipo não deverá possuir nenhuma ação de navegação nesta etapa.

## 8. Sidebar

A sidebar deverá possuir:

- Largura de `72px`.
- Background `#FAFAFA`.
- Borda direita de `1px`, utilizando a cor de borda existente.
- Altura correspondente ao espaço restante abaixo do header.

Organizar os botões verticalmente, alinhados horizontalmente ao centro da sidebar.

Utilizar espaçamentos e posicionamento consistentes com a referência visual.

### Ícones

Utilizar os seguintes componentes do Lucide React:

- `House`
- `Send`

Preservar a ordem apresentada no Figma:

1. House.
2. Send.

Cada ícone deverá estar dentro de um botão HTML.

Os botões deverão possuir:

- `type="button"`.
- Background transparente.
- Efeito discreto de hover.
- Border radius consistente com os demais controles.
- Ícone centralizado.
- Descrição acessível.

Utilizar aproximadamente `16px` para os ícones e `36px` para a área dos botões, ajustando conforme a referência visual.

Os botões são exclusivamente visuais nesta etapa.

Não implementar:

- Navegação.
- Seleção de rotas.
- Estados ativos.
- Redirecionamentos.
- Expansão da sidebar.
- Eventos de clique vazios.
- Funcionalidades provisórias.

Não criar rotas para funcionalidades representadas exclusivamente por esses ícones.

## 9. Menu do usuário

Implementar o menu do usuário no lado direito do header.

O botão responsável por abrir o menu deverá conter:

- Avatar circular com as iniciais do usuário autenticado.
- Ícone `ChevronDown`.

Obter o nome do usuário através do contexto de autenticação ou do mecanismo reativo de sessão existente.

Não realizar uma nova requisição à API para obter informações que já estão disponíveis na sessão.

Não acessar diretamente o localStorage dentro do MainLayout.

Não duplicar o estado da sessão em estados locais do componente.

### Iniciais do usuário

Implementar um método responsável por obter as iniciais a partir do nome completo presente na sessão autenticada.

Utilizar as seguintes regras:

- Remover espaços externos.
- Desconsiderar espaços adicionais entre os nomes.
- Para nomes compostos, utilizar a primeira letra do primeiro e do último nome.
- Para nomes simples, utilizar somente a primeira letra.
- Converter as iniciais para letras maiúsculas.

Exemplos:

```text
Carlos Nascimento    → CN
Maria Aparecida Silva → MS
João Pedro Santos     → JS
Rafael                → R
```

Manter esse método dentro do arquivo `main.layout.tsx`.

Não criar um utilitário compartilhado nesta etapa.

### Avatar

O avatar deverá possuir:

- Formato circular.
- Dimensões aproximadas de `32px` por `32px`.
- Background cinza-claro.
- Texto centralizado.
- Iniciais em letras maiúsculas.
- Cor principal de texto da aplicação.

Utilizar as variáveis existentes sempre que aplicáveis.

Ajustar o background, tamanho da fonte e peso conforme a referência visual.

O avatar deverá ser apresentado dentro do botão responsável pela abertura do menu.

Não utilizar imagens externas ou serviços de geração de avatares.

## 10. Dropdown menu

Ao clicar no botão do usuário, apresentar um pequeno menu flutuante abaixo do header, alinhado à extremidade direita do botão.

O menu deverá possuir somente uma opção:

```text
[LogOut] Sair
```

Utilizar o componente `LogOut` do Lucide React.

### Aparência

O menu deverá possuir:

- Background `#FAFAFA`.
- Borda de `1px` utilizando a cor de borda existente.
- Border radius consistente com os demais elementos.
- Sombra discreta, seguindo a identidade visual existente.
- Largura suficiente para acomodar o ícone e o texto.
- Espaçamento interno consistente com a aplicação.

A opção Sair deverá:

- Ser um elemento HTML `button`.
- Ocupar toda a largura interna disponível.
- Possuir o ícone à esquerda.
- Possuir o texto à direita do ícone.
- Possuir efeito visual discreto de hover.
- Utilizar a cor principal de texto da aplicação.

Não adicionar títulos, divisórias, informações de perfil ou outras opções.

Não implementar tela de perfil ou configurações.

### Comportamento

O menu deverá:

- Iniciar fechado.
- Abrir ao clicar no botão do usuário.
- Fechar ao clicar novamente no botão do usuário.
- Fechar ao clicar fora da sua área.
- Fechar ao pressionar Escape.
- Permitir interação por teclado.
- Fechar ao selecionar a opção Sair.

Utilizar um estado React local para controlar sua visibilidade.

Utilizar referências React quando necessário para identificar interações externas ao menu.

Caso sejam utilizados listeners de eventos globais, garantir sua remoção durante a limpeza do efeito e evitar mantê-los ativos desnecessariamente quando o menu estiver fechado.

Utilizar atributos de acessibilidade apropriados, incluindo `aria-expanded` e uma descrição acessível para o botão de abertura.

Utilizar botões HTML nativos e permitir a navegação pelo teclado.

Não implementar uma infraestrutura genérica de dropdowns ou tooltips.

Não adicionar bibliotecas externas.

## 11. Encerramento da sessão

Ao clicar na opção Sair, encerrar a sessão autenticada do usuário.

Analisar o AuthService e o AuthSession existentes antes de implementar essa operação.

Se já existir um método responsável pelo logout, reutilizá-lo.

Caso ainda não exista, adicionar ao AuthService um método de logout seguindo o mesmo padrão arquitetural utilizado pelas operações de login e cadastro.

Esse método deverá delegar a limpeza da sessão ao mecanismo existente de gerenciamento de sessão.

Exemplo conceitual:

```ts
/**
 * Terminates the current authenticated session and notifies
 * authentication consumers through the existing session mechanism.
 */
logout(): void {
  authSession.clearSession();
}
```

Adaptar ao contrato real do projeto.

Não acessar diretamente o localStorage.

Não remover manualmente chaves de armazenamento.

Não duplicar os mecanismos existentes de gerenciamento da sessão.

Não implementar um endpoint de logout inexistente.

Não alterar o backend.

O MainLayout deverá delegar o encerramento da sessão ao AuthService.

Após a limpeza da sessão, utilizar os mecanismos reativos e os guards existentes para impedir o acesso às rotas autenticadas e retornar o usuário à página de login.

Caso o redirecionamento já aconteça automaticamente através da proteção de rotas, não adicionar uma segunda navegação manual.

Preservar o comportamento de sincronização de sessão existente entre abas.

## 12. Área principal de conteúdo

A área principal deverá ser responsável por hospedar o conteúdo das páginas autenticadas utilizando o componente `Outlet`.

Exemplo conceitual:

```tsx
<main className={styles.content}>
  <Outlet />
</main>
```

A área deverá:

- Ocupar todo o espaço horizontal disponível após a sidebar.
- Ocupar todo o espaço vertical disponível abaixo do header.
- Possuir background branco.
- Possuir espaçamento interno consistente com o Figma.
- Utilizar inicialmente `24px` de padding.
- Permitir rolagem vertical quando o conteúdo ultrapassar o espaço disponível.
- Evitar que conteúdos largos expandam indevidamente o layout.

O header e a sidebar deverão permanecer visíveis enquanto o conteúdo principal é rolado.

Não adicionar títulos, cards, filtros, listagens, paginação ou outros conteúdos pertencentes às páginas filhas.

Esses elementos serão implementados posteriormente dentro dos respectivos módulos.

## 13. Integração com as rotas

Integrar o MainLayout à configuração de rotas existente.

O layout deverá hospedar as seguintes rotas autenticadas:

```text
/comunicacoes
/processos/:numero
```

Preservar:

- BrowserRouter.
- Estratégia de roteamento declarativo.
- Lazy loading existente.
- Separação das rotas por módulos.
- Guards de autenticação.
- Rotas públicas.
- Redirecionamentos existentes.
- Tratamento de rotas inexistentes.

Utilizar o MainLayout como elemento de uma rota pai sem segmento de URL, responsável por agrupar as páginas autenticadas.

Exemplo conceitual:

```text
Rotas públicas
└── AuthLayout
    ├── /login
    └── /cadastro

Rotas autenticadas
└── Proteção de autenticação
    └── MainLayout
        ├── /comunicacoes
        └── /processos/:numero
```

Adaptar essa estrutura à organização real das rotas existentes.

Não alterar os caminhos das rotas.

Não migrar para createBrowserRouter ou outra estratégia de roteamento.

O MainLayout deverá permanecer montado durante a navegação entre suas rotas filhas, evitando remontagens desnecessárias do header e da sidebar.

Utilizar as páginas provisórias existentes para validar a integração.

Não implementar seus conteúdos definitivos.

## 14. Responsividade

Preservar as dimensões definidas de `64px` para o header e `72px` para a sidebar.

A estrutura deverá se adaptar à largura disponível da viewport.

Garantir que:

- O header não provoque overflow horizontal.
- O logotipo preserve suas proporções.
- O menu do usuário permaneça acessível.
- A área principal utilize o espaço restante.
- O dropdown permaneça dentro dos limites da viewport.
- O conteúdo principal possa ser rolado quando necessário.

Não implementar drawer, sidebar retrátil, menu hamburguer ou navegação mobile alternativa nesta etapa.

Caso sejam necessários ajustes pontuais de espaçamento para resoluções menores, utilizar media queries simples e consistentes com o projeto.

Não alterar o comportamento responsivo do AuthLayout.

## 15. Documentação JSDoc

Seguir rigorosamente o padrão de documentação adotado nas versões atuais da LoginPage e da RegisterPage.

Documentar adequadamente:

- MainLayout.
- Método responsável pelas iniciais do usuário.
- Estado de visibilidade do menu.
- Referências relacionadas ao menu.
- Métodos de abertura e fechamento.
- Tratamento de interações externas.
- Efeitos React.
- Método responsável pelo logout.
- Nova operação do AuthService, caso necessária.
- Tipos ou propriedades introduzidos.
- Parâmetros e valores de retorno relevantes.

Utilizar documentação em inglês.

Os comentários deverão explicar a responsabilidade de cada elemento e sua participação no fluxo da aplicação.

Exemplo:

```ts
/**
 * Controls the visibility of the authenticated user menu,
 * allowing session-related actions to remain accessible
 * without interfering with the current page content.
 */
```

Exemplo:

```ts
/**
 * Derives the initials displayed in the authenticated user's avatar
 * from the name already available in the current session, avoiding
 * additional requests for profile information.
 *
 * @param name Full name associated with the authenticated session.
 * @returns Uppercase initials used to identify the user in the header.
 */
```

Evitar comentários superficiais, redundantes ou que apenas repitam os nomes dos métodos e propriedades.

Manter consistência de escrita e profundidade com a documentação existente.

## 16. Escopo das alterações

Arquivos previstos para criação:

```text
web/src/layouts/main/main.layout.tsx
web/src/layouts/main/main.layout.module.scss
```

Arquivos existentes que poderão ser alterados:

- Configuração das rotas autenticadas.
- AuthService, exclusivamente se for necessário adicionar a operação de logout.

Não alterar:

- Backend.
- Banco de dados.
- LoginPage.
- RegisterPage.
- LoginHandler.
- RegisterHandler.
- AuthLayout.
- Interceptors.
- Estratégia de armazenamento da sessão.
- Dependências.
- Configurações de build.
- Infraestrutura de deploy.
- Conteúdo das páginas de comunicações e processos.

Não realizar refatorações fora do escopo.

Não adicionar testes automatizados nesta etapa.

Não realizar commits automaticamente.

## 17. Critérios de aceitação

A implementação será considerada concluída quando:

- O MainLayout estiver localizado na mesma raiz do AuthLayout.
- O header possuir exatamente `64px` de altura.
- A sidebar possuir exatamente `72px` de largura.
- O header e a sidebar utilizarem o background `#FAFAFA`.
- As bordas utilizarem a cor já padronizada.
- O logotipo reutilizar o PNG existente.
- Os ícones reproduzirem a organização apresentada no Figma.
- Os botões decorativos possuírem hover e nenhuma ação de clique.
- As iniciais forem obtidas do nome disponível na sessão autenticada.
- O menu do usuário abrir corretamente.
- O menu apresentar exclusivamente a opção Sair.
- O menu fechar através das interações especificadas.
- A opção Sair encerrar corretamente a sessão.
- O usuário não conseguir permanecer em uma rota protegida após o logout.
- As rotas de comunicações e processos forem hospedadas pelo MainLayout.
- O header e a sidebar permanecerem montados durante a navegação entre as páginas internas.
- A área de conteúdo possuir comportamento adequado de rolagem.
- A implementação preservar a identidade visual e os padrões do projeto.
- A documentação seguir o padrão estabelecido.
- Nenhuma funcionalidade fora do escopo tiver sido implementada.

## 18. Validação final

Após concluir a implementação:

1. Executar o build do frontend.
2. Executar os comandos existentes de lint e verificação de tipos.
3. Verificar o posicionamento e as dimensões do header e da sidebar.
4. Verificar a fidelidade visual em relação ao Figma.
5. Verificar a apresentação das iniciais do usuário.
6. Verificar a abertura e o fechamento do dropdown.
7. Verificar o encerramento da sessão e o redirecionamento ao login.
8. Verificar o acesso às rotas autenticadas sem uma sessão válida.
9. Verificar a renderização das páginas filhas.
10. Verificar o comportamento em diferentes resoluções.
11. Revisar o diff final para identificar alterações fora do escopo.

Ao finalizar, apresentar um resumo objetivo dos arquivos criados e alterados, das decisões técnicas relevantes, das validações realizadas e de eventuais limitações.

Priorizar fidelidade visual, simplicidade, consistência arquitetural, organização do código e qualidade da documentação.









Evolução:
--------------------------------------------------------------------------------------------
# Implementação do controle de visibilidade e responsividade da sidebar

Atualizar o `MainLayout` existente para implementar o comportamento de abertura e fechamento da sidebar, incluindo sua adaptação para dispositivos com largura inferior a 768px.

## 1. Padronização

Antes de implementar, analisar a versão atual do `MainLayout` e as instruções existentes no `AGENTS.md`.

Preservar rigorosamente os padrões de implementação estabelecidos no projeto, especialmente nas páginas de login, cadastro e nos layouts existentes.

Manter consistência de:

- Indentação, formatação, espaçamentos e quebras de linha.
- Organização dos imports, estados, referências, efeitos e métodos.
- Nomenclatura em inglês.
- Estrutura e organização do JSX.
- Ordenação das propriedades dos elementos HTML.
- Organização dos seletores e propriedades SCSS.
- Documentação JSDoc em inglês, explicando a responsabilidade de cada elemento e sua participação no fluxo da aplicação.

Não introduzir abstrações desnecessárias ou novas dependências.

## 2. Controle de visibilidade

O botão existente no lado esquerdo do header, identificado pelo ícone `PanelLeft`, deverá passar a controlar a visibilidade da sidebar.

Implementar um estado React local responsável por controlar se a sidebar está aberta ou fechada.

Ao clicar no botão:

- Caso a sidebar esteja aberta, fechá-la.
- Caso a sidebar esteja fechada, abri-la novamente.

Preservar a aparência, o posicionamento e o efeito de hover existentes no botão.

Adicionar os atributos de acessibilidade necessários, incluindo `aria-expanded`, `aria-controls` e um `aria-label` correspondente à ação disponível.

## 3. Comportamento em desktop

Para larguras iguais ou superiores a 768px:

- A sidebar deverá iniciar aberta.
- A sidebar deverá manter sua largura de 72px.
- Quando aberta, deverá ocupar seu espaço normalmente dentro da estrutura do layout.
- Quando fechada, deverá liberar completamente o espaço anteriormente ocupado.
- A área principal deverá se expandir automaticamente para ocupar o espaço disponível.
- Ao abrir novamente, a área principal deverá retornar às dimensões correspondentes ao layout com sidebar.
- Não apresentar overlay ou sombreamento sobre o conteúdo.

O header deverá permanecer inalterado, ocupando toda a largura da viewport e mantendo sua altura de 64px.

## 4. Comportamento em dispositivos menores

Para larguras inferiores a 768px:

- A sidebar deverá iniciar fechada.
- Ao clicar no botão do header, a sidebar deverá abrir sobreposta à área principal.
- A abertura da sidebar não deverá redimensionar, deslocar ou alterar a largura do conteúdo da página.
- A sidebar deverá preservar sua largura de 72px.
- A sidebar deverá iniciar imediatamente abaixo do header e ocupar a altura restante da viewport.
- O header deverá permanecer visível e acessível.

Quando a sidebar estiver aberta, adicionar um overlay semitransparente escuro sobre a área principal da página.

Utilizar inicialmente:

```scss
background-color: rgba(0, 0, 0, 0.25);
```

O overlay deverá:

- Ocupar toda a área disponível abaixo do header.
- Permanecer acima do conteúdo da página.
- Permanecer abaixo da sidebar.
- Impedir interações com o conteúdo que estiver atrás dele.
- Fechar a sidebar quando receber um clique.
- Desaparecer completamente quando a sidebar for fechada.

Não utilizar filtros de desfoque no conteúdo.

A sidebar também deverá fechar ao pressionar Escape.

## 5. Alteração dinâmica da largura da viewport

O comportamento deverá ser atualizado automaticamente quando a largura da viewport cruzar o breakpoint de 768px, sem necessidade de recarregar a página.

Ao passar de desktop para mobile:

- Fechar automaticamente a sidebar.
- Expandir a área principal.
- Alterar o comportamento da sidebar para o modo sobreposto.

Ao passar de mobile para desktop:

- Abrir automaticamente a sidebar.
- Remover qualquer overlay existente.
- Restaurar o comportamento da sidebar integrada à estrutura do layout.

O estado da sidebar não deverá ser redefinido continuamente durante alterações de largura dentro de uma mesma faixa de resolução.

Utilizar preferencialmente `window.matchMedia` para identificar mudanças de breakpoint, em conjunto com as media queries do SCSS Module.

Garantir que eventuais listeners sejam removidos corretamente durante a limpeza dos efeitos React.

Não adicionar listeners redundantes de redimensionamento da janela.

## 6. Transições visuais

Adicionar uma transição curta e discreta durante a abertura e o fechamento da sidebar.

Em desktop, a transição deverá acompanhar a alteração do espaço ocupado pela sidebar.

Em mobile, utilizar uma transição horizontal de entrada e saída da sidebar, juntamente com uma transição de opacidade do overlay.

Utilizar aproximadamente 200ms de duração.

Evitar:

- Mudanças bruscas de posicionamento.
- Overflow horizontal.
- Barras de rolagem desnecessárias.
- Conteúdo oculto continuando acessível por teclado.
- Overlay invisível interceptando interações.
- Conflitos de sobreposição com o menu do usuário.

Respeitar a preferência `prefers-reduced-motion`.

## 7. Preservação da implementação existente

Preservar:

- Altura de 64px do header.
- Largura de 72px da sidebar.
- Cores, bordas e identidade visual existentes.
- Logotipo da JusCash.
- Ícones existentes.
- Efeitos de hover.
- Menu do usuário.
- Exibição das iniciais.
- Fluxo de logout.
- Renderização das rotas filhas através do `Outlet`.
- Comportamento de rolagem da área principal.
- Proteção das rotas autenticadas.

Não adicionar ações aos botões `House` e `Send` da sidebar.

Não alterar as rotas, páginas filhas ou mecanismos de autenticação.

## 8. Documentação

Adicionar ou atualizar a documentação JSDoc dos elementos relacionados à implementação, incluindo:

- Estado de visibilidade da sidebar.
- Identificação do modo de exibição responsivo.
- Método responsável pela alternância da sidebar.
- Efeito responsável pelo acompanhamento do breakpoint.
- Método responsável pelo fechamento através do overlay, caso exista.
- Tratamento da tecla Escape.

A documentação deverá explicar não somente o que cada elemento faz, mas também sua responsabilidade dentro do fluxo de interação e responsividade do layout.

Seguir o mesmo padrão de qualidade das documentações da LoginPage e da RegisterPage.

## 9. Escopo das alterações

Modificar exclusivamente os arquivos:

```text
web/src/layouts/main/main.layout.tsx
web/src/layouts/main/main.layout.module.scss
```

Verificar os caminhos reais antes de implementar.

Não criar componentes, hooks, serviços ou arquivos adicionais para essa funcionalidade.

Não realizar refatorações fora do escopo.

## 10. Validação final

Verificar os seguintes cenários:

- Sidebar inicialmente aberta em desktop.
- Abertura e fechamento através do botão do header.
- Expansão da área principal quando a sidebar estiver fechada em desktop.
- Fechamento automático ao reduzir a viewport para menos de 768px.
- Sidebar inicialmente fechada em mobile.
- Abertura sobreposta ao conteúdo em mobile.
- Exibição correta do overlay.
- Fechamento ao clicar no overlay.
- Fechamento ao pressionar Escape.
- Restauração do layout desktop ao retornar para uma largura igual ou superior a 768px.
- Ausência de overflow horizontal.
- Funcionamento normal do menu do usuário.
- Preservação da renderização das rotas filhas.

Executar o build e os comandos de lint e verificação de tipos existentes.

Não realizar commits automaticamente.

Priorizar simplicidade, consistência arquitetural, responsividade e qualidade da implementação.