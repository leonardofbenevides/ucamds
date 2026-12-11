// O shell da aplicação, montado a partir do contrato — nunca escrito à mão.
import { geometria } from '../cena-pilha.mjs';
//
// POR QUE ESTE ARQUIVO EXISTE
//
// As 7 telas de spec/templates.json escreviam cada uma o seu próprio shell.
// O resultado, medido no repositório antes desta mudança: sete faixas
// diferentes. Uma com chip de campus, outra sem; uma com o nome do usuário em
// <br>, outra em pilha flex; larguras de conteúdo em 72rem, 68rem, 48rem e
// nenhuma; `rgba(255,255,255,.16)` cravado em três delas, invisível para o
// tema escuro e proibido pela ADR-007. Nenhuma tinha skip-link, <main> ou
// navegação.
//
// Ou seja: o design system reproduzia, nos próprios exemplos, exatamente os
// defeitos que spec/components/app-shell.json condena — "três sistemas, três
// marcas". Um shell montado de um lugar só torna esse desvio impossível.
//
// A CONFIGURAÇÃO vem da spec (projeto.shell + template.shell); o MARKUP vem
// daqui; o ESTILO vem de dist/css/ucam.css. Três responsabilidades, três
// lugares — e a tela só descreve o que é dela.

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Sem parâmetro de tamanho: o degrau do ícone é do PAPEL e sai da folha
// (bloco "escala de ícone por papel" em tools/build-css.mjs). O antigo
// segundo argumento `sm` era a marcação escolhendo o tamanho — e é por isso
// que o mesmo chevron saía com dois tamanhos conforme a barra.
const ic = (nome) =>
  `<svg class="ic" aria-hidden="true"><use href="#i-${nome}"/></svg>`;

/**
 * O DESTINO de um item de navegação — e o que fazer quando não há nenhum.
 *
 * Todo item do shell nascia `href="#"`. Clicar em "Gerencial" recarregava a
 * mesma tela com um `#` a mais na barra de endereço: o protótipo desenhava a
 * navegação e não navegava. Quem abria a Caixa de entrada para conferir o
 * arranjo mestre-detalhe não tinha como chegar ao Painel gerencial sem voltar
 * ao site e clicar noutra tela — ou seja, a única coisa que o app-shell existe
 * para provar era justamente a que não dava para experimentar.
 *
 * Quem resolve o destino é build-templates.mjs, que conhece TODAS as telas
 * geradas; aqui só se lê `i.href`. O renderizador continua burro de propósito.
 *
 * Item SEM destino não vira link morto. Vira `<span>`/`<button>` com
 * `data-sem-tela`, que é a verdade: o item existe no contrato do sistema e a
 * tela de referência ainda não foi desenhada. É a mesma regra que este arquivo
 * já aplica ao chevron e ao ramo — não prometer o que não há —, aplicada agora
 * ao próprio `href`. Um `<a href="#">` promete página e entrega recarga.
 */
const semTela = ' data-sem-tela title="Sem tela de referência desenhada."';

/** `<a href>` quando há destino; `<span role=link aria-disabled>` quando não. */
const linkOuMarca = (destino, classe, atributos, dentro) =>
  destino
    ? `<a class="${classe}" href="${esc(destino)}"${atributos}>${dentro}</a>`
    : `<span class="${classe}" role="link" aria-disabled="true"${atributos}${semTela}>${dentro}</span>`;

/** O mesmo, para item de popover: o papel ali é `menuitem`, não `link`. */
const itemMenu = (i, icone = '') => {
  const dentro = icone + `<span>${esc(i.rotulo)}</span>`;
  const atual = i.ativo ? ' aria-current="page"' : '';
  return i.href
    ? `<a class="ucam-menu__item" role="menuitem" tabindex="-1" href="${esc(i.href)}"${atual}>${dentro}</a>`
    : `<span class="ucam-menu__item" role="menuitem" tabindex="-1" aria-disabled="true"${atual}${semTela}>${dentro}</span>`;
};

/** Iniciais para o avatar: primeira e última palavra do nome. */
function iniciais(nome = '') {
  const p = String(nome).trim().split(' ').filter(Boolean);
  if (!p.length) return '';
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}

/**
 * Monta o shell inteiro em volta do conteúdo da tela.
 *
 * @param {object} cfg
 *   sistema      {string}  nome do sistema. NUNCA "Universidade Candido Mendes":
 *                          o logo já diz, e repetir é o defeito do SIGFIN.
 *   campus       {string=} unidade ativa. Vira o chip de contexto.
 *   usuario      {string=} nome de quem está logado.
 *   nav          {Array=}  [{ titulo, itens: [{ rotulo, icone?, contagem?, ativo? }] }]
 *   navBusca     {boolean} campo de busca no menu. Obrigatório acima de 20 itens.
 *   navId        {string=} id do <nav>, para o aria-controls do botão de menu.
 *   rodape       {string=} texto do rodapé. Ausente = sem rodapé.
 *   largura      {'padrao'|'larga'|'estreita'|'foco'}
 *                          foco = tarefa única (login, confirmação): 25rem,
 *                          a medida do formulário curto. estreita (48rem) é
 *                          largura de LEITURA e é larga demais para isso.
 *   centrado     {boolean} centraliza o conteúdo no eixo do bloco — login, erro.
 *   idConteudo   {string=} id do <main>, alvo do skip-link.
 *   logo         {boolean} logo institucional na faixa. A página hospedeira
 *                          precisa declarar --ucam-appbar-logo; sem isso o
 *                          elemento nasce sem largura e some.
 * @param {string} conteudo  HTML da tela, sem shell.
 */
export function renderShell(cfg = {}, conteudo = '') {
  const {
    sistema = 'Sistema',
    campus = null,
    campusOpcoes = null,
    usuario = null,
    nav = [],
    /* Coluna de módulos. Presente = moldura com rail e SEM faixa superior.
     * Com `topo` ou `railComoMenu`, os mesmos itens viram o menu de sistemas
     * — na testeira deitada num caso, na faixa de identidade no outro. */
    rail = null,
    /* A lista de módulos SEM a coluna de 72px: os mesmos itens viram o
     * lançador da faixa, e a lateral volta a ser a navegação do módulo.
     *
     * É o arranjo que a anatomia do app-shell descreve como padrão — faixa
     * obrigatória, navegação "fixa em desktop" — e que as duas molduras
     * anteriores negavam, cada uma por um lado: a de rail tirava a faixa, a
     * de topo tirava a lateral. Com o rail recolhido no lançador a largura
     * gasta em cromo cai de 390px (72 de rail + 318 de coluna) para 318, e a
     * troca de sistema continua a um clique — que é o que a coluna existia
     * para dar.
     *
     * Só tem efeito sem `topo`: lá o lançador já é da primeira fileira. */
    railComoMenu = false,
    /* A COLUNA CARREGA A IDENTIDADE E A FAIXA DEIXA DE EXISTIR.
     *
     * O quarto arranjo, e o único em que não há testeira nenhuma: marca, nome
     * do sistema, campus, busca global e conta descem todos para a lateral,
     * que passa a ir do topo ao pé da janela. O conteúdo fica com a largura
     * inteira e ganha a própria barra de visão — trilha, título e ferramentas
     * — em três fileiras rasas coladas no alto do painel.
     *
     * Por que ele existe: a faixa de 72px atravessava o campo de leitura em
     * TODA tela para carregar cinco papéis que a coluna já podia carregar de
     * graça — ela está ali de qualquer forma. O que a faixa devolvia em troca
     * da altura era presença de marca; e a marca continua presente, no alto
     * da coluna, onde o olho a procura ao abrir o sistema.
     *
     * Consequência que ele assume: abaixo de 64rem a navegação é painel
     * sobreposto e não há faixa para hospedar o botão que a abre. Por isso o
     * arranjo emite a .ucam-mobilebar — uma fileira rasa que só existe nessa
     * largura. Sem ela o sistema inteiro ficaria sem navegação no celular,
     * que é o defeito que o arranjo de rail já teve e corrigiu com o
     * .ucam-rail__menu. */
    lateral = false,
    /* Sem faixa, e SEM que isso implique o arranjo lateral.
     *
     * A tela de entrada precisava de uma coisa só — não emitir a testeira,
     * porque antes de entrar não há busca, campus nem conta para hospedar.
     * O que ela usava para conseguir isso era `lateral`, que suprime a faixa
     * como EFEITO COLATERAL e arrasta junto tudo o que o arranjo lateral
     * decide: painel de conteúdo sem margem, sem raio e sem sombra.
     *
     * O login não é o arranjo lateral. Ele não tem coluna de navegação para
     * arranjar. Pedir o efeito pelo nome é o que permite que a tela de
     * entrada volte a ter a moldura que todas as outras têm (ADR-021).
     */
    semFaixa = false,
    /* Testeira no topo e conteúdo em largura cheia. Ver blocoTopo, abaixo. */
    topo = false,
    /* Cor da FILEIRA DE IDENTIDADE da testeira: 'marca' | 'escura' | 'clara'.
     * Só a primeira fileira; a de seções fica sempre na superfície. Ver o
     * comentário de .ucam-topbar__identidade em build-css.mjs. */
    topoCor = 'marca',
    /* Símbolo da marca no topo do rail (caminho do SVG; entra por mask). */
    railMarca = null,
    navAcao = null,
    /* FAVORITOS: o que quem usa fixou — telas, filtros salvos, registros.
     * [{ rotulo, icone?, href?, ativo? }]. Vazio = o grupo não é emitido.
     * Ver o bloco "grupo Favoritos" abaixo. */
    favoritos = [],
    /* Rodapé da navegação: o que não é destino de trabalho — configuração,
     * ajuda. Ver o comentário do bloco, mais abaixo. */
    navRodape = [],
    navBusca = false,
    busca = null,
    buscaAtalho = null,
    /* O QUE A BUSCA GLOBAL ACHA. Grupos de resultado, na ordem em que a
     * aplicação quer que apareçam:
     *
     *   [{ id, titulo, icone?, itens: [{ rotulo, meta?, icone?, href?,
     *      tela?, nav?, recente? }] }]
     *
     * Vazio é uma declaração legítima e não um esquecimento: sem grupos a
     * busca continua achando os DESTINOS do próprio menu, que o shell deriva
     * sozinho, e nada mais. É a mesma regra que `busca` já segue — o shell
     * não presume que a aplicação tem registro para procurar. */
    buscaResultados = [],
    navId = 'nav-app',
    rodape = null,
    largura = 'padrao',
    centrado = false,
    idConteudo = 'conteudo',
    logo = true,
    /* A MARQUINHA DO MÓDULO na faixa (ADR-033): ícone e categoria do projeto.
     * Com logo=false a faixa abre com o ladrilho e o nome do sistema; o lockup
     * da universidade fica na gaveta e no rodapé. */
    moduloIcone = null,
    moduloCategoria = null,
    projetoId = null,
    /* Destino da MARCA: o "início" do módulo. Sai de build-templates.mjs, que
     * sabe qual é a primeira tela do projeto. Sem ele a marca vira <span>, e
     * não um link que recarrega a mesma página — que é o defeito do parque. */
    inicio = null,
    /* Destino de "Meus dados", no menu da conta. Idem. */
    perfil = null,
    /* Destino de "Manual de uso", no menu da conta (02/12/2026): a página do
     * guia do sistema, aberta na seção da tela atual. Sem destino o item não
     * sai — um manual que não abre é pior que nenhum. `manualAtivo` marca o
     * item quando a página aberta É o manual. */
    manual = null,
    manualAtivo = false,
    /* NOTIFICAÇÕES: número de não lidas, ou null para não emitir o sino.
     *
     * É número e não booleano porque sino sem contagem obriga a abrir para
     * saber se há algo — e o custo de abrir é a tela inteira mudando por uma
     * pergunta de um dígito. Zero é um valor legítimo e diferente de null:
     * com zero o sino aparece sem selo, dizendo "em dia"; com null a
     * aplicação declara que não tem notificação nenhuma e o sino não existe.
     * Botão que abre lista vazia é a mesma promessa falsa do lançador sem
     * rail. */
    notificacoes = null,
    notificacoesItens = [],
    saida = null,
    /* A COLUNA QUE NÃO É MENU. Marcação do Trilho A que ocupa o
     * .ucam-nav__scroll no lugar dos grupos: as etapas da prova e o cartão do
     * candidato, no Vestibular (04/10/2026). A coluna continua sendo o mesmo
     * <nav>, com a mesma gaveta abaixo de 64rem e o mesmo rodapé; só o miolo
     * muda. Desenhar as etapas no corpo da tela faria a referência mentir
     * sobre onde elas ficam. `navRotulo` nomeia o <nav> quando o que está
     * nele não é a navegação principal ("Etapas da prova"). */
    navHtml = null,
    navRotulo = null,
  } = cfg;

  const temNav = (Array.isArray(nav) && nav.length > 0) || Boolean(navHtml);

  /* A COLUNA de 72px só existe quando o rail não virou menu. As três molduras
   * saem destas duas linhas, e não de `rail` cru espalhado por dez condições:
   *   railColuna    -> rail + lateral, sem faixa
   *   topo          -> testeira deitada, sem lateral
   *   railComoMenu  -> faixa + lateral, com a lista de módulos no lançador */
  const railColuna = Boolean(rail) && !topo && !railComoMenu && !lateral;
  /* O LANÇADOR de sistemas: a mesma lista do rail, recolhida num botão da
   * faixa. Existe nos dois arranjos que dispensam a coluna. */
  const temLancador = Boolean(rail?.itens?.length) && !railColuna;

  // O botão de menu só existe se houver menu. Botão que abre nada é pior que
  // botão ausente: promete navegação e entrega vazio.
  //
  // Sem cor cravada por style inline. Ela era var(--ucam-color-text-on-brand)
  // — branco — porque a faixa era sempre bordô; com a faixa clara como padrão
  // o ícone virava branco sobre branco. A cor vem da faixa, por herança.
  const botaoMenu = temNav
    ? `<button class="ucam-btn ucam-btn--icon ucam-btn--ghost ucam-appbar__menu" type="button" aria-label="Abrir navegação" aria-expanded="false" aria-controls="${esc(navId)}">${ic('menu')}</button>`
    : '';

  /* O BOTÃO DE RECOLHER A COLUNA, na CABEÇA DA FAIXA.
   *
   * Ele morava no pé da navegação, numa barra própria, e o argumento de então
   * era que lá ele ganhava vizinhos — configuração e ajuda — em vez de flutuar
   * sozinho no alto. O argumento não sobreviveu ao estado RECOLHIDO, que é o
   * estado em que o botão mais importa: recolhida, a coluna é uma tira de
   * ícones de 40px todos centrados, e o botão do pé continuava alinhado à
   * ESQUERDA por uma regra que o mandava encostar na prumada dos itens de
   * menu. Ele saía torto justamente quando era a única saída do estado.
   *
   * O defeito de fundo, porém, era outro: o controle que ABRE a navegação
   * ficava no fim dela. Para reabrir uma coluna recolhida a pessoa tinha de
   * varrer a tira inteira até o pé — e num menu que rola, o pé nem sempre está
   * onde se olha.
   *
   * Agora ele fica na PONTA da faixa, imediatamente acima da coluna que
   * governa, no mesmo slot em que o botão de menu vive abaixo de 64rem. Um
   * endereço só para "mostrar/esconder a navegação", nas duas larguras, e uma
   * posição que NÃO MUDA entre recolhido e aberto — que é o que faltava.
   *
   * Os dois nunca aparecem juntos: o de menu some a partir de 64rem, onde a
   * navegação vira coluna fixa; este só existe a partir de 64rem, porque
   * abaixo disso recolher não significa nada. */
  // O botão de recolher NÃO vive na faixa (ver barraRecolher, abaixo).

  // Busca global da faixa. Só existe quando a spec declara o que ela procura:
  // `busca` é o texto do placeholder, e placeholder genérico ("Buscar…") não
  // diz onde a busca vai olhar. Sem declaração, não há campo — o shell não
  // presume que a aplicação tem o que buscar.
  //
  // O rótulo é <label class="ucam-sr-only">, não placeholder: placeholder
  // some ao digitar e leva o nome do campo junto. O atalho vai em
  // aria-keyshortcuts (o que o leitor de tela anuncia) e a tecla desenhada
  // ao lado é aria-hidden — mesma informação, dois canais, sem duplicar na
  // leitura.
  const idBusca = `${navId}-busca`;
  /* O CAMPO, sem o contêiner. Os dois arranjos que hospedam a busca global —
   * a faixa e a coluna do arranjo lateral — querem o mesmo input, o mesmo
   * rótulo invisível e as mesmas teclas desenhadas; o que muda é só a caixa
   * em volta e, com ela, a classe. Emitir isto duas vezes era o caminho
   * conhecido para a coluna ganhar aria-keyshortcuts e a faixa não. */
  const idPainelBusca = `${idBusca}-painel`;
  const miolodBusca = () =>
    `<label class="ucam-sr-only" for="${esc(idBusca)}">${esc(busca)}</label>` +
    ic('search') +
    /* COMBOBOX, e não campo solto. O painel que abre é uma lista de opções
     * navegável pelas setas, e é isso que role/aria-expanded/aria-controls
     * dizem — sem eles o leitor de tela anuncia "campo de busca" e a lista
     * que aparece embaixo não existe para quem não a vê. O item corrente é
     * apontado por aria-activedescendant, que é como uma lista de resultados
     * se percorre sem tirar o foco de onde se digita.
     *
     * autocomplete="off" porque a sugestão do navegador abriria uma segunda
     * lista POR CIMA desta, com outros itens e outro comportamento de seta. */
    `<input id="${esc(idBusca)}" type="search" data-busca placeholder="${esc(busca)}"` +
    ` role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false"` +
    ` aria-controls="${esc(idPainelBusca)}"` +
    // aria-keyshortcuts tem sintaxe própria (Control+K, sem espaços e com o
    // nome da tecla por extenso). O que se DESENHA é "Ctrl", que é o que está
    // escrito no teclado de quem usa; o que se ANUNCIA é o formato que a
    // especificação define. Mesma tecla, duas grafias, cada uma no canal que
    // a entende.
    (buscaAtalho
      ? ` aria-keyshortcuts="${esc(buscaAtalho.replace(/\s*\+\s*/g, '+').replace(/\bCtrl\b/i, 'Control'))}"`
      : '') +
    `>` +
    // 18/11/2026 ("retire esses textos de helper e atalhos"): a tecla não é
    // mais desenhada no campo; o atalho vale e o aria-keyshortcuts o anuncia.
    '';

  /* ===================================================== A BUSCA GLOBAL ===
   *
   * O campo da faixa era um campo morto. Ele desenhava a tecla de atalho,
   * declarava aria-keyshortcuts e, cumprido o atalho, entregava um cursor
   * piscando: digitar não produzia nada, e não havia como produzir — não
   * existia nada do outro lado. O contrato do command já registrava o
   * defeito com todas as letras ("o sistema anuncia uma tecla que não faz
   * coisa alguma"), e a correção de então foi ligar o atalho ao FOCO. Focar
   * um campo que não acha nada é a mesma promessa, adiada um passo.
   *
   * Agora o campo abre um painel ancorado nele, que filtra ENQUANTO SE
   * DIGITA. Três decisões:
   *
   * 1. ANCORADO, não modal. A paleta de comando (command.json) é a caixa
   *    sobreposta que leva a TELAS e AÇÕES por Ctrl+K; esta procura
   *    REGISTRO, e registro se procura sem perder de vista a tela em que se
   *    está — o filtro aplicado, a fila aberta, o campus ativo. Duas
   *    superfícies diferentes porque são duas perguntas diferentes; é o que
   *    o próprio contrato da paleta manda ("a paleta leva a telas e ações; a
   *    busca da testeira procura registro").
   *
   * 2. ABRE VAZIA, e vazia já é útil. Sem termo ela mostra o que se marcou
   *    como RECENTE mais os destinos do menu — a mesma lista, sem digitar.
   *    Painel que só existe depois da terceira letra obriga a adivinhar se
   *    há algo do outro lado.
   *
   * 3. OS ESCOPOS SÃO DINÂMICOS. Cada grupo presente vira um filtro com a
   *    CONTAGEM do termo corrente, e o filtro sem resultado se desabilita em
   *    vez de sumir: chip que aparece e desaparece a cada tecla é a lista
   *    dançando debaixo do ponteiro.
   *
   * Os DESTINOS não vêm da spec: são derivados do menu que já está montado
   * — grupos, favoritos e rodapé —, com o mesmo rótulo, o mesmo ícone e o
   * mesmo href. Escrever a lista de novo na spec seria a segunda cópia que o
   * spec/README proíbe, e a primeira a desatualizar. */
  const itensDeDestino = () => {
    const vistos = new Set();
    const saida = [];
    const junta = (i, secao) => {
      if (!i?.href || vistos.has(i.href + i.rotulo)) return;
      vistos.add(i.href + i.rotulo);
      saida.push({ rotulo: i.rotulo, meta: secao, icone: i.icone, href: i.href });
    };
    for (const g of nav ?? []) {
      for (const i of g.itens ?? []) {
        junta(i, g.titulo);
        for (const f of i.itens ?? []) junta(f, i.rotulo);
      }
    }
    for (const f of favoritos ?? []) junta(f, 'Favoritos');
    for (const r of navRodape ?? []) junta(r, 'Sistema');
    return saida;
  };

  const gruposBusca = busca
    ? [
        ...(Array.isArray(buscaResultados) ? buscaResultados : []).filter(
          (g) => g?.itens?.length,
        ),
        { id: 'ir', titulo: 'Ir para', icone: 'arrowRight', itens: itensDeDestino() },
      ].filter((g) => g.itens.length)
    : [];

  /* A CHAVE DE BUSCA de um item é rótulo + apoio (+ termos, palavras que
   * acham o item sem estar escritas nele: o código da matriz acha o curso),
   * sem acento e em caixa
   * baixa. Sem tirar o acento, "Analitico" não acha "Analytics" e — pior —
   * "Secretaria" não acha "Secretária": digitar o acento certo vira
   * requisito, e ninguém digita acento numa busca. */
  const chave = (t = '') =>
    String(t)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const itemBusca = (i, gid, n) => {
    const idOpcao = `${idPainelBusca}-o${n}`;
    const abre = i.href
      ? `<a class="ucam-busca__item" href="${esc(i.href)}"`
      : '<button class="ucam-busca__item" type="button"';
    return (
      abre +
      ` role="option" id="${esc(idOpcao)}" aria-selected="false" tabindex="-1"` +
      ` data-escopo="${esc(gid)}" data-chave="${esc(chave(`${i.rotulo} ${i.meta ?? ''} ${i.termos ?? ''}`))}"` +
      (i.recente ? ' data-recente' : '') +
      '>' +
      ic(i.icone ?? 'search') +
      `<span class="ucam-busca__rotulo" data-realcavel>${esc(i.rotulo)}</span>` +
      (i.meta ? `<span class="ucam-busca__meta" data-realcavel>${esc(i.meta)}</span>` : '') +
      (i.href ? '</a>' : '</button>')
    );
  };

  let nOpcao = 0;
  const painelBusca = gruposBusca.length
    ? `<div class="ucam-busca" id="${esc(idPainelBusca)}" hidden>` +
      /* Os escopos. "Tudo" primeiro e pressionado: um grupo de filtros sem
       * nenhum ativo não diz que está mostrando tudo, diz que está quebrado. */
      '<div class="ucam-busca__escopos" role="group" aria-label="Filtrar resultados por tipo">' +
      '<button class="ucam-busca__escopo" type="button" data-escopo="" aria-pressed="true">Tudo' +
      '<span class="ucam-busca__n" data-n="" aria-hidden="true"></span></button>' +
      gruposBusca
        .map(
          (g) =>
            `<button class="ucam-busca__escopo" type="button" data-escopo="${esc(g.id)}" aria-pressed="false">` +
            esc(g.titulo) +
            `<span class="ucam-busca__n" data-n="${esc(g.id)}" aria-hidden="true"></span></button>`,
        )
        .join('') +
      '</div>' +
      `<div class="ucam-busca__rolagem" role="listbox" aria-label="Resultados da busca">` +
      gruposBusca
        .map(
          (g) =>
            `<div class="ucam-busca__grupo" data-grupo="${esc(g.id)}">` +
            `<p class="ucam-busca__titulo">${esc(g.titulo)}</p>` +
            g.itens.map((i) => itemBusca(i, g.id, ++nOpcao)).join('') +
            '</div>',
        )
        .join('') +
      '</div>' +
      /* O VAZIO diz o termo de volta. "Nada encontrado" sozinho deixa a
       * dúvida de o quê — se do termo digitado ou do escopo escolhido. */
      '<p class="ucam-busca__vazio" hidden>Nada encontrado para ' +
      '<strong data-termo></strong>.</p>' +
      '<div class="ucam-busca__rodape">' +
      // A legenda de teclas saiu (18/11/2026); fica a contagem.
      '<span class="ucam-busca__folga"></span>' +
      '<span data-contagem aria-live="polite"></span>' +
      '</div></div>'
    : '';

  const campoBusca = busca && !lateral
    ? `<div class="ucam-appbar__search" data-busca-caixa>` + miolodBusca() + painelBusca + `</div>`
    : '';

  /* A LUPA, abaixo de nav-fixa (a folha a mostra só ali). A caixa de busca
   * sai da faixa nessa largura; a lupa a traz de volta por cima da faixa,
   * com o mesmo campo e o mesmo painel (buscaGlobalScript). Nome acessível
   * "Buscar" e a mesma barra "/" do campo. */
  const botaoBusca = campoBusca
    ? `<button class="ucam-appbar__lancador ucam-appbar__buscar" type="button" aria-label="Buscar" aria-keyshortcuts="/" aria-controls="${esc(idBusca)}" aria-expanded="false" data-busca-abrir>` + ic('search') + '</button>'
    : '';

  /* A MESMA BUSCA, na coluna do arranjo lateral.
   *
   * Não é a nav-search: aquela peneira o MENU, esta procura no CONTEÚDO do
   * sistema. As duas podem coexistir e coexistem — o contrato do app-shell já
   * separa as duas —, e é por isso que esta carrega classe própria em vez de
   * herdar a da outra. */
  const buscaLateral = busca && lateral
    ? `<div class="ucam-nav__busca" data-busca-caixa>` + miolodBusca() + painelBusca + `</div>`
    : '';

  // O CAMPUS É UM SELECT (ADR-033). Contexto crítico — a mesma tela mostra
  // dados diferentes por campus —, e a peça que troca um valor entre opções já
  // existe no sistema: o select, com o mesmo gatilho, o mesmo chevron e a
  // mesma lista de todo formulário. Foi chip em pastilha com rótulo esmaecido e
  // menu de itens radio: um select que não se parecia com nenhum select.
  //
  // O rótulo "Campus" é do leitor de tela na faixa ("Campos" sozinho não diz
  // que é campus) e visível na coluna lateral, onde há largura. Sem
  // `campusOpcoes` não há o que escolher, e a peça é só texto — um gatilho que
  // abre uma lista de um item promete escolha e não tem.
  //
  // O mesmo seletor serve às três molduras; só uma delas é emitida por tela,
  // então o id não se repete.
  const idCampus = `${navId}-campus`;
  const opcoesCampus = Array.isArray(campusOpcoes) ? campusOpcoes.filter(Boolean) : [];
  const trocaCampus = campus && opcoesCampus.length > 1;

  const seletorCampus = (mod, rotuloVisivel) => {
    if (!campus) return '';
    const rotulo = rotuloVisivel ? 'ucam-campus__rotulo' : 'ucam-sr-only';
    return trocaCampus
      ? `<span class="ucam-campus ucam-campus--${mod}">` +
          `<label class="${rotulo}" for="${esc(idCampus)}">Campus</label>` +
          `<select class="ucam-select ucam-select--${mod}" id="${esc(idCampus)}" data-campus-select>` +
          opcoesCampus.map((c) => `<option${c === campus ? ' selected' : ''}>${esc(c)}</option>`).join('') +
          '</select></span>'
      : `<span class="ucam-campus ucam-campus--${mod}">` +
          `<span class="${rotulo}">Campus</span>` +
          `<span class="ucam-campus__valor">${esc(campus)}</span></span>`;
  };

  /* O SINO, entre o contexto e o lançador.
   *
   * A contagem fica FORA do aria-label e dentro do botão, num <span> que o
   * leitor de tela lê em sequência: "Notificações, 3 não lidas". Pôr o número
   * só no aria-label deixaria o selo visual sem equivalente quando ele muda —
   * e ele muda sozinho, que é o caso em que um rótulo escrito uma vez mente.
   *
   * Acima de 99 o selo mostra "99+" e o nome acessível mantém o número
   * exato: o selo tem 18px e não é onde se lê "1.204", mas quem ouve não tem
   * por que receber a aproximação. */
  /* A LISTA do sino, que faltava.
   *
   * Um aviso que não leva a lugar nenhum CONTINUA NA LISTA e só não vira link
   * — a mesma regra que o menu de navegação e a busca global já seguem para
   * destino não desenhado neste conjunto. Fingir o link seria pior que não
   * ter; tirar o aviso faria o selo contar o que a lista não mostra.
   *
   * "Marcar todas como lidas" some depois de agir: o que não tem mais efeito
   * não fica oferecido (é o que o "Remover ordenação" do menu da coluna já
   * faz). */
  const idSino = `${navId}-sino`;
  const idSinoMenu = `${navId}-sino-menu`;
  const plural = (n) => (n === 1 ? 'não lida' : 'não lidas');

  const avisoDaLista = (n) => {
    const miolo =
      ic(n.icone || 'bell') +
      '<span class="ucam-menu__identidade">' +
      `<span class="ucam-menu__nome">${esc(n.titulo)}</span>` +
      (n.quando ? `<span class="ucam-menu__meta">${esc(n.quando)}</span>` : '') +
      '</span>';
    return n.href
      ? `<a class="ucam-menu__item" role="menuitem" tabindex="-1" href="${esc(n.href)}" data-fluxo="a">${miolo}</a>`
      : `<span class="ucam-menu__item" role="menuitem" tabindex="-1">${miolo}</span>`;
  };

  const painelNotificacoes =
    `<div class="ucam-menu ucam-menu--lancador ucam-menu--notificacoes" id="${esc(idSinoMenu)}" role="menu" aria-labelledby="${esc(idSino)}" hidden>` +
    `<p class="ucam-menu__titulo" data-notificacoes-titulo>Notificações${notificacoes > 0 ? ` · ${notificacoes} ${plural(notificacoes)}` : ''}</p>` +
    (notificacoesItens.length
      ? notificacoesItens.map(avisoDaLista).join('') +
        '<div class="ucam-menu__sep" role="separator"></div>' +
        '<button class="ucam-menu__item" role="menuitem" tabindex="-1" type="button" data-fluxo="c" data-acao="marcar-lidas"' +
        (notificacoes > 0 ? '' : ' hidden') +
        `>${ic('check')}<span>Marcar todas como lidas</span></button>`
      : '<p class="ucam-menu__vazio">Nada por aqui. Você é avisado quando algum registro precisar de você.</p>') +
    '</div>';

  const sinoNotificacoes =
    notificacoes != null && !lateral
      ? '<div class="ucam-appbar__notificacoes">' +
        `<button class="ucam-appbar__lancador" type="button" id="${esc(idSino)}" data-menu aria-haspopup="menu" aria-expanded="false" aria-controls="${esc(idSinoMenu)}" aria-label="Notificações">` +
        ic('bell') +
        (notificacoes > 0
          ? `<span class="ucam-appbar__selo" aria-hidden="true">${notificacoes > 99 ? '99+' : notificacoes}</span>` +
            `<span class="ucam-sr-only">, ${notificacoes} ${plural(notificacoes)}</span>`
          : '<span class="ucam-sr-only">, nenhuma não lida</span>') +
        '</button>' +
        painelNotificacoes +
        '</div>'
      : '';

  const chipCampus = seletorCampus('faixa', false);

  // A CONTA, e não mais três peças soltas.
  //
  // A faixa emitia avatar + nome por extenso + botão "Sair" lado a lado, e os
  // três ocupavam a ponta direita em TODA tela de TODO sistema. O nome de quem
  // está logado é o dado que menos muda na aplicação — quem lê já sabe — e
  // sair é ação rara: nenhum dos dois compra rótulo permanente ao lado da
  // marca. Recolhidos no menu, sobra o avatar, que é o que o olho usa para
  // achar a conta.
  //
  // O chevron fica porque AQUI o popover existe. É a mesma regra que este
  // arquivo aplica ao botão de menu e ao chip de campus, na direção contrária:
  // lá o chevron sai por prometer o que não há; aqui ele entra por haver.
  //
  // Quem identifica é o .ucam-sr-only dentro do gatilho — o nome sai do
  // DESENHO, não da árvore de acessibilidade. O bloco de identidade repetido
  // dentro do menu é aria-hidden pelo mesmo motivo: para quem ouve ele seria
  // o nome dito duas vezes seguidas.
  // O menu em si é o MESMO nos dois arranjos — na faixa e no pé do rail. Ele
  // desce do avatar num caso e sobe dele no outro, e é só isso que muda: uma
  // classe de posicionamento. Duplicar o conteúdo do menu por arranjo era o
  // caminho para o Protocolo oferecer "Meus dados" e o SigFin não.
  const idConta = `${navId}-conta`;
  const idContaMenu = `${navId}-conta-menu`;
  const menuDaConta = (modificador = '') =>
    `<div class="ucam-menu${modificador}" id="${esc(idContaMenu)}" role="menu" aria-labelledby="${esc(idConta)}" hidden>` +
    '<div class="ucam-menu__conta" aria-hidden="true">' +
    `<span class="ucam-avatar ucam-avatar--sm">${esc(iniciais(usuario ?? ''))}</span>` +
    '<span class="ucam-menu__identidade">' +
    `<span class="ucam-menu__nome">${esc(usuario ?? '')}</span>` +
    (campus ? `<span class="ucam-menu__meta">Campus ${esc(campus)}</span>` : '') +
    '</span></div>' +
    '<div class="ucam-menu__sep" role="separator"></div>' +
    itemMenu({ rotulo: 'Meus dados', href: perfil }, ic('user')) +
    (manual ? itemMenu({ rotulo: 'Manual de uso', href: manual, ativo: manualAtivo }, ic('bookOpen')) : '') +
    '<div class="ucam-menu__sep" role="separator"></div>' +
    // O TEMA mora na conta porque é preferência de quem usa, não da tela. Três
    // escolhas, e não um interruptor: quem quer que a tela acompanhe o
    // dispositivo precisa poder dizer isso, e um interruptor de dois estados
    // não tem onde. O PADRÃO É O CLARO (ADR-065, 06/10/2026). O aria-checked
    // real sai do temaScript no carregamento; aqui nasce o padrão.
    `<div role="group" aria-labelledby="${esc(idContaMenu)}-tema">` +
    `<p class="ucam-menu__titulo" id="${esc(idContaMenu)}-tema">Tema</p>` +
    [
      ['light', 'sun', 'Claro'],
      ['dark', 'moon', 'Escuro'],
      ['system', 'monitor', 'Como o dispositivo'],
    ]
      .map(
        ([v, i, r]) =>
          `<button class="ucam-menu__item" role="menuitemradio" aria-checked="${v === 'light'}" tabindex="-1" type="button" data-tema="${v}">${ic(i)}<span>${r}</span></button>`,
      )
      .join('') +
    '</div>' +
    '<div class="ucam-menu__sep" role="separator"></div>' +
    (saida
      ? `<a class="ucam-menu__item" role="menuitem" tabindex="-1" href="${esc(saida)}" data-fluxo="a">${ic('logOut')}<span>Sair</span></a>`
      : `<button class="ucam-menu__item" role="menuitem" tabindex="-1" type="button">${ic('logOut')}<span>Sair</span></button>`) +
    '</div>';

  const menuConta = usuario
    ? '<div class="ucam-appbar__account">' +
      `<button class="ucam-appbar__user" type="button" id="${esc(idConta)}" aria-haspopup="menu" aria-expanded="false" aria-controls="${esc(idContaMenu)}" data-conta>` +
      `<span class="ucam-appbar__avatar" aria-hidden="true">${esc(iniciais(usuario))}</span>` +
      `<span class="ucam-sr-only">Conta de ${esc(usuario)}</span>` +
      `<svg class="ic ucam-appbar__chevron" aria-hidden="true"><use href="#i-chevronDown"/></svg>` +
      '</button>' +
      menuDaConta() +
      '</div>'
    : '';

  // A COLUNA DE MÓDULOS. Cada item é um sistema do parque, não uma seção
  // deste sistema — é o que permite trocar de módulo sem voltar ao Portal.
  // Só ícone: 72px não comportam rótulo, e o nome acessível vai no aria-label.
  const itensRail = (rail?.itens ?? [])
    .map((i) =>
      linkOuMarca(
        i.href,
        'ucam-rail__item',
        ` aria-label="${esc(i.rotulo)}"` + (i.ativo ? ' aria-current="page"' : ''),
        ic(i.icone ?? 'layoutGrid'),
      ),
    )
    .join('');

  // O GATILHO DA NAVEGAÇÃO, no rail.
  //
  // A moldura com rail não emite faixa, e a faixa é onde mora o botão de menu.
  // Abaixo de 64rem a navegação do módulo é painel sobreposto — ou seja, ela
  // sai da tela e espera alguém abrir. Sem este botão ninguém abria: no
  // celular o sistema inteiro se reduzia à coluna de ícones do rail, com os
  // rótulos e o submenu inalcançáveis por toque E por teclado. O contrato do
  // app-shell promete navegação sobreposta abaixo de 64rem; sem gatilho a
  // promessa é a mesma mentira que o chevron sem popover que este arquivo já
  // recusa em dois outros lugares.
  //
  // Primeiro filho de propósito: quem navega por teclado encontra "abrir
  // navegação" antes da lista de módulos, que é a ordem em que a decisão
  // acontece — ver este menu ou trocar de sistema.
  const botaoMenuRail =
    railColuna && temNav
      ? `<button class="ucam-rail__item ucam-rail__menu" type="button" aria-label="Abrir navegação" aria-expanded="false" aria-controls="${esc(navId)}">${ic('menu')}</button>`
      : '';

  const blocoRail = railColuna
    ? '<nav class="ucam-rail" aria-label="Módulos">' +
      (railMarca ? '<span class="ucam-rail__marca" aria-hidden="true"></span>' : '') +
      botaoMenuRail +
      itensRail +
      (usuario
        ? '<div class="ucam-rail__conta">' +
          `<button class="ucam-rail__usuario" type="button" id="${esc(idConta)}" aria-haspopup="menu" aria-expanded="false" aria-controls="${esc(idContaMenu)}" data-conta>` +
          `<span class="ucam-avatar" aria-hidden="true">${esc(iniciais(usuario))}</span>` +
          `<span class="ucam-sr-only">Conta de ${esc(usuario)}</span>` +
          '</button>' +
          menuDaConta(' ucam-menu--rail') +
          '</div>'
        : '') +
      '</nav>'
    : '';

  // O SELETOR DE SISTEMA. Sem faixa superior, o nome do sistema precisa de
  // lugar — e o lugar é o alto da navegação que ele governa, não uma testeira
  // que atravessa a tela. Enquanto a troca não existir é um <span> e não um
  // <button>: a mesma regra que este arquivo já aplica ao botão de menu e ao
  // chip de campus — chevron que promete popover inexistente é mentira.
  //
  // O BOTÃO DE RECOLHER acompanha o nome do sistema. É <button> com
  // aria-expanded apontando a própria navegação: o estado da coluna é o
  // mesmo que o leitor de tela ouve, então não há como o visual e o anúncio
  // divergirem. O rótulo é sempre "Recolher navegação" — quem inverte a
  // frase conforme o estado obriga quem usa leitor de tela a reler o botão
  // para saber o que ele faz agora; aria-expanded já carrega o estado.
  /* COM FAIXA, esta fileira NÃO EXISTE. O nome do sistema já está na marca da
   * faixa, a 60px de distância vertical, e repeti-lo numa fileira própria de
   * 3.75rem é o defeito que o SIGFIN comete ao escrever "Universidade Candido
   * Mendes" duas vezes na mesma tela. O botão de recolher, que morava aqui por
   * carona, desce para o pé da coluna — ver barraRecolher. */
  const seletorSistema =
    railColuna && sistema
      ? '<div class="ucam-nav__sistema">' +
        '<span class="ucam-icon-tile ucam-icon-tile--marca" aria-hidden="true">' +
        ic(rail.icone ?? 'clipboardList') +
        '</span><span class="ucam-nav__sistema-nome">' +
        esc(sistema) +
        '</span>' +
        `<button class="ucam-nav__recolher" type="button" data-recolher aria-controls="${esc(navId)}" aria-expanded="true" aria-label="Recolher navegação">` +
        '<svg class="ic " aria-hidden="true"><use href="#i-menu"/></svg>' +
        '</button></div>'
      : '';

  // Um item de menu, em duas formas.
  //
  // FOLHA: <a> com aria-current. É a forma de sempre.
  //
  // RAMO: item que traz `itens` dentro. Vira <button aria-expanded> mais uma
  // lista recuada por um FILETE VERTICAL — o desenho do sidebar-menu-sub da
  // ZardUI (`border-l border-sidebar-border`). O filete não é enfeite: recuo
  // sozinho não diz de quem o subitem depende, e quando o pai rola para fora
  // do campo de visão a lista apenas indentada perde o dono. A linha é o que
  // ainda liga os dois.
  //
  // Ramo NÃO é destino: é <button>, não <a>. Um <a href="#"> que só abre a
  // lista promete uma página e não entrega nenhuma — a mesma regra do chevron,
  // aplicada ao elemento em vez da seta.
  const item = (i, idPai) => {
    const icone = i.icone ? ic(i.icone) : '';
    const contagem =
      i.contagem != null
        ? `<span class="ucam-nav__count">${esc(i.contagem)}</span>`
        : '';
    const filhos = Array.isArray(i.itens) ? i.itens : [];

    if (!filhos.length) {
      // aria-current NÃO é enfeite: é o seletor de que sai o destaque
      // visual. Quem esquecer o atributo vê o item ativo sumir.
      const atual = i.ativo ? ' aria-current="page"' : '';
      return linkOuMarca(
        i.href,
        'ucam-nav__item',
        atual,
        `${icone}<span>${esc(i.rotulo)}</span>${contagem}`,
      );
    }

    // O ramo nasce ABERTO quando guarda o item ativo: menu que esconde a tela
    // em que se está obriga a caçar de onde se veio.
    const aberto = filhos.some((f) => f.ativo);
    const idSub = `${idPai}-${esc(i.id ?? String(i.rotulo).toLowerCase().replace(/\W+/g, '-'))}`;
    const subitens = filhos
      .map((f) =>
        linkOuMarca(
          f.href,
          'ucam-nav__subitem',
          f.ativo ? ' aria-current="page"' : '',
          `<span>${esc(f.rotulo)}</span>` +
            (f.contagem != null ? `<span class="ucam-nav__count">${esc(f.contagem)}</span>` : ''),
        ),
      )
      .join('');

    return (
      '<div class="ucam-nav__branch">' +
      `<button class="ucam-nav__item ucam-nav__item--ramo" type="button" aria-expanded="${aberto}" aria-controls="${idSub}" data-ramo>` +
      icone +
      `<span>${esc(i.rotulo)}</span>` +
      contagem +
      '<svg class="ic ucam-nav__chevron" aria-hidden="true"><use href="#i-chevronDown"/></svg>' +
      '</button>' +
      `<div class="ucam-nav__sub" id="${idSub}"${aberto ? '' : ' hidden'}>${subitens}</div>` +
      '</div>'
    );
  };

  // O GRUPO FAVORITOS — o que quem usa fixou, antes dos grupos do sistema.
  //
  // Num sistema de vinte destinos, os três que uma pessoa abre todo dia não
  // são os três de outra, e a ordem fixa do menu não serve às duas. O Portal
  // já tinha "Acessos frequentes" como PÁGINA; isto é a versão que mora na
  // coluna, sem trocar de tela. Attio, Notion e Linear têm o mesmo grupo no
  // mesmo lugar, pelo mesmo motivo.
  //
  // O título é <button aria-expanded>, não <p>: o grupo recolhe, pelo mesmo
  // script dos ramos (data-ramo). Vazio, ele não é emitido — um título
  // "Favoritos" sobre nada é convite a um recurso que a tela não explicou.
  //
  // Cada item é o <a> de sempre com um <button> de desfixar AO LADO — nunca
  // dentro, que é alvo aninhado e HTML inválido. O botão senta sobre a ponta
  // direita do item por posição e só aparece sob o ponteiro ou com foco. É
  // interruptor de ícone com aria-pressed=true: a estrela cheia diz "está
  // fixado", e o nome acessível diz o que o clique faz.
  const idFavoritos = `${navId}-favoritos`;
  const grupoFavoritos = (favoritos || []).length
    ? '<div class="ucam-nav__group">' +
      `<button class="ucam-nav__group-title ucam-nav__group-title--recolhivel" type="button" aria-expanded="true" aria-controls="${esc(idFavoritos)}" data-ramo>` +
      '<span>Favoritos</span>' +
      '<svg class="ic ucam-nav__chevron" aria-hidden="true"><use href="#i-chevronDown"/></svg>' +
      '</button>' +
      `<div class="ucam-nav__fixados" id="${esc(idFavoritos)}">` +
      favoritos
        .map(
          (i) =>
            '<div class="ucam-nav__fixado">' +
            linkOuMarca(
              i.href,
              'ucam-nav__item',
              i.ativo ? ' aria-current="page"' : '',
              (i.icone ? ic(i.icone) : '') + `<span>${esc(i.rotulo)}</span>`,
            ) +
            `<button class="ucam-btn ucam-btn--ghost ucam-btn--icon ucam-btn--sm ucam-nav__desfixar" type="button" aria-pressed="true" aria-label="Remover ${esc(i.rotulo)} dos favoritos">` +
            '<svg class="ic" aria-hidden="true"><use href="#i-star"/></svg>' +
            '</button></div>',
        )
        .join('') +
      '</div></div>'
    : '';

  const grupos = navHtml ? navHtml : grupoFavoritos + (nav || [])
    .map((g) => {
      const itens = (g.itens || []).map((i) => item(i, navId)).join('');
      // RÓTULO SÓ COM DOIS ITENS OU MAIS (08/10/2026, ADR-070). "Trabalho"
      // sobre "Fila de análise" era o mesmo destino dito duas vezes, e a coluna
      // da Isenção lia três grupos para cinco destinos. O grupo continua
      // existindo — é ele que dá o vão entre blocos —, só o título cala.
      const titulo = g.titulo && (g.itens || []).length > 1
        ? `<p class="ucam-nav__group-title">${esc(g.titulo)}</p>`
        : '';
      return `<div class="ucam-nav__group">${titulo}${itens}</div>`;
    })
    .join('');

  // A AÇÃO PRIMÁRIA do módulo, no topo da navegação e fora da rolagem.
  //
  // Vem do shell do PROJETO, não da tela: "criar requerimento" é fato do
  // Protocolo inteiro, não de uma tela dele. Fica fora do .ucam-nav__scroll de
  // propósito — a ação de criar não pode depender de onde o menu foi rolado.
  //
  // <button> ENQUANTO não houver para onde ir; <a> quando houver.
  //
  // O argumento antigo — "quem cria abre um formulário dentro da aplicação, e
  // um link prometeria clique do meio e abrir-em-nova-aba que a tela não
  // entrega" — valia enquanto a ação não tinha destino nenhum. No conjunto de
  // telas de referência ela TEM: "Novo requerimento" é a tela
  // protocolo-novo-requerimento, um documento próprio. Aqui o link entrega
  // exatamente o que promete, inclusive o clique do meio.
  // Uma por módulo — a segunda seria navegação disfarçada de ação.
  //
  // SECUNDÁRIO, e não primário (ADR-050). Primário na coluna fazia duas
  // pastilhas bordô em toda tela que tem a sua — Setores com "Novo setor" a
  // um palmo — e o argumento da ADR-023 ("a moldura já é secundária em cor de
  // fundo") caiu quando a moldura ficou branca. O lugar fixo no alto da
  // coluna já diz que é a ação do módulo; o bordô fica para a tela.
  const acaoNav = navAcao
    ? '<div class="ucam-nav__cta">' +
      (navAcao.href
        ? `<a class="ucam-btn ucam-btn--secondary" href="${esc(navAcao.href)}">`
        : '<button class="ucam-btn ucam-btn--secondary" type="button">') +
      (navAcao.icone ? ic(navAcao.icone) : '') +
      `<span>${esc(navAcao.rotulo)}</span>` +
      (navAcao.href ? '</a>' : '</button>') +
      '</div>'
    : '';

  const buscaNav = navBusca
    ? `<div class="ucam-nav__search"><div class="ucam-field"><label class="ucam-sr-only" for="${esc(navId)}-b">Buscar no menu</label><input class="ucam-input" id="${esc(navId)}-b" type="search" placeholder="Buscar no menu"></div></div>`
    : '';

  // O RODAPÉ DA NAVEGAÇÃO — o SidebarFooter da ZardUI.
  //
  // Configuração e ajuda ou estavam misturadas aos destinos de trabalho, ou
  // não estavam em lugar nenhum. Não são a mesma coisa: "Análise" é onde o dia
  // acontece; "Configurações" é onde se vai duas vezes por ano. Somadas à
  // lista, disputam com o trabalho a mesma varredura vertical; no pé da
  // coluna ficam onde o olho já as procura — e FORA da rolagem, que é o ponto:
  // o menu do SigFin tem mais de cem itens, e a ajuda não pode morar depois de
  // todos eles.
  const rodapeNav = (navRodape ?? []).length
    ? '<div class="ucam-nav__footer">' +
      navRodape
        .map((i) =>
          linkOuMarca(
            i.href,
            'ucam-nav__item',
            i.ativo ? ' aria-current="page"' : '',
            (i.icone ? ic(i.icone) : '') + `<span>${esc(i.rotulo)}</span>`,
          ),
        )
        .join('') +
      '</div>'
    : '';

  /* O BOTÃO DE RECOLHER, no pé da coluna quando não há fileira de sistema.
   *
   * Sozinho no alto ele era um chevron solto sobre o vazio: nada à esquerda,
   * nada abaixo até a ação primária, e a única marca gráfica acima do botão
   * bordô mais pesado da tela. No pé ele ganha vizinhos — configuração e
   * ajuda —, sai da frente da ação que se usa todo dia e fica onde o olho já
   * procura o que é da MOLDURA e não do trabalho.
   *
   * Fora do .ucam-nav__scroll, como o resto do rodapé: recolher não pode
   * depender de onde o menu foi rolado. */
  /* O LANÇADOR DE SISTEMAS — o rail recolhido num botão.
   *
   * Vive aqui, acima da faixa, porque as DUAS molduras sem coluna o usam: a
   * de topo, na primeira fileira da testeira, e a de faixa + lateral, ao lado
   * do botão de menu. Um por arranjo seriam duas listas de módulos para
   * manter em dia — e é assim que um sistema ganha "Acadêmico" no menu e o
   * outro não. */
  const idSistemas = `${navId}-sistemas`;
  const idSistemasMenu = `${navId}-sistemas-menu`;

  /* A CAIXA é do arranjo; a LISTA é do parque.
   *
   * A faixa hospeda o lançador num canto e a coluna do arranjo lateral o
   * hospeda no alto — mas os itens, o popover e o rótulo são os mesmos nos
   * dois. Parametrizar a classe do contêiner e do botão é o que impede a
   * segunda cópia da lista, que é como um sistema ganha "Acadêmico" no menu e
   * o outro não. Só um dos dois é emitido por tela, então os ids não colidem. */
  const lancadorSistemas = (classeCaixa, classeBotao) => temLancador
      ? `<div class="${classeCaixa}">` +
        `<button class="${classeBotao}" type="button" id="${esc(idSistemas)}" aria-haspopup="menu" aria-expanded="false" aria-controls="${esc(idSistemasMenu)}" data-menu aria-label="Trocar de sistema">` +
        ic('layoutGrid') +
        '</button>' +
        `<div class="ucam-menu ucam-menu--lancador ucam-menu--apps" id="${esc(idSistemasMenu)}" role="menu" aria-labelledby="${esc(idSistemas)}" hidden>` +
        '<p class="ucam-menu__titulo" aria-hidden="true">Sistemas</p>' +
        rail.itens
          .map((i) => itemMenu(i, ic(i.icone ?? 'layoutGrid')))
          .join('') +
        '</div></div>'
      : '';

  const menuSistemas = lancadorSistemas('ucam-appbar__sistemas', 'ucam-appbar__lancador');


  /* ======================================================= ARRANJO LATERAL ===
   *
   * Tudo o que a faixa carregava, na coluna. A ordem da lateral não é a da
   * faixa deitada de pé: é a ordem em que se procura cada coisa.
   *
   *   marca + sistema     quem eu sou           (uma vez, ao chegar)
   *   campus              QUAIS dados eu vejo   (confere-se sempre)
   *   ação primária       o que eu crio         (todo dia)
   *   busca global        o que eu procuro      (todo dia)
   *   destinos            para onde eu vou      (todo dia, e rola)
   *   ajuste e ajuda      moldura               (duas vezes por ano)
   *   conta               quem está logado      (raro, e é onde se sai)
   *
   * As três últimas ficam FORA da rolagem, no pé: um menu de cem itens não
   * pode enterrar o "Sair" depois de todos eles. */

  /* O botão de recolher vive na fileira da marca — o canto onde as referências
   * de sistema denso o põem, e onde ele tem vizinho. Nos arranjos com faixa ele
   * mora na .ucam-nav__recolher-barra, no TOPO da coluna.
   *
   * HAMBÚRGUER, e não mais o par de setas (11/09/2026). A seta "«" girava
   * 180° conforme o estado e pedia para ser lida a cada vez; o hambúrguer é o
   * desenho que todo mundo já reconhece como "a navegação abre e fecha aqui",
   * e não muda de forma — quem diz o estado é o aria-expanded e a própria
   * largura da coluna. */
  const recolherLateral = temNav
    ? `<button class="ucam-nav__recolher" type="button" data-recolher aria-controls="${esc(navId)}" aria-expanded="true" aria-label="Recolher navegação">` +
      '<svg class="ic " aria-hidden="true"><use href="#i-menu"/></svg></button>'
    : '';

  /* O CAMPUS, em fileira própria e de largura cheia.
   *
   * Na faixa ele era um chip espremido entre a busca e o avatar. Aqui é uma
   * fileira inteira logo abaixo da marca, que é o peso que a evidência do
   * app-shell pede: "é informação crítica: a mesma tela mostra dados diferentes
   * por campus". O seletor é o MESMO da faixa — mesmo id, mesma lista —,
   * porque só um dos dois arranjos é emitido; aqui o rótulo fica visível. */
  const campusLateral = campus && lateral
    ? '<div class="ucam-nav__contexto">' + seletorCampus('nav', true) + '</div>'
    : '';

  /* A MARCA no alto da coluna. Ver o comentário da opção `lateral`. */
  const navTopo = lateral
    ? '<div class="ucam-nav__topo">' +
      '<div class="ucam-nav__marca">' +
      lancadorSistemas('ucam-nav__sistemas', 'ucam-nav__lancador') +
      linkOuMarca(
        inicio,
        'ucam-nav__brand',
        '',
        // Mesma regra da faixa: a logo é decorativa porque o nome do sistema ao
        // lado, dentro do mesmo link, já dá o nome acessível.
        (logo ? '<span class="ucam-nav__logo" aria-hidden="true"></span>' : '') +
          `<span class="ucam-nav__brand-nome">${esc(sistema)}</span>`,
      ) +
      recolherLateral +
      '</div>' +
      campusLateral +
      '</div>'
    : '';

  /* A CONTA no pé da coluna, e com NOME VISÍVEL.
   *
   * Na faixa sobrava só o avatar, e estava certo: ali o nome custava largura ao
   * lado da marca. No pé de uma coluna de 318px ele não disputa com nada — a
   * linha está vazia de qualquer forma — e responde de graça a pergunta que um
   * avatar de duas letras faz o usuário adivinhar. O menu é o mesmo da faixa; o
   * que muda é a direção em que ele abre. */
  const contaLateral = usuario && lateral
    ? '<div class="ucam-nav__conta">' +
      `<button class="ucam-nav__conta-gatilho" type="button" id="${esc(idConta)}" aria-haspopup="menu" aria-expanded="false" aria-controls="${esc(idContaMenu)}" data-conta>` +
      `<span class="ucam-avatar ucam-avatar--sm" aria-hidden="true">${esc(iniciais(usuario))}</span>` +
      '<span class="ucam-nav__conta-identidade" aria-hidden="true">' +
      `<span class="ucam-nav__conta-nome">${esc(usuario)}</span>` +
      (campus ? `<span class="ucam-nav__conta-meta">Campus ${esc(campus)}</span>` : '') +
      '</span>' +
      `<span class="ucam-sr-only">Conta de ${esc(usuario)}</span>` +
      '<svg class="ic ucam-nav__conta-chevron" aria-hidden="true"><use href="#i-chevronsUpDown"/></svg>' +
      '</button>' +
      menuDaConta(' ucam-menu--conta-nav') +
      '</div>'
    : '';

  /* A FILEIRA DO CELULAR. Só existe abaixo de 64rem, e existe porque abaixo de
   * 64rem a coluna é painel sobreposto e não há faixa para hospedar o botão que
   * a abre. Carrega o gatilho e o nome do sistema, e nada mais: o resto da
   * identidade está na coluna, a uma tecla de distância. */
  const barraMovel = lateral && temNav
    ? '<div class="ucam-mobilebar">' +
      `<button class="ucam-btn ucam-btn--icon ucam-btn--ghost ucam-mobilebar__menu" type="button" aria-label="Abrir navegação" aria-expanded="false" aria-controls="${esc(navId)}">` +
      ic('menu') +
      '</button>' +
      `<span class="ucam-mobilebar__sistema">${esc(sistema)}</span>` +
      '</div>'
    : '';




  // A CABEÇA DA GAVETA: só existe no modo sobreposto, e só no arranjo com
  // faixa. Abaixo de nav-fixa o painel entra POR CIMA da faixa (z.nav > z.faixa,
  // de propósito: é ele que cobre) — e cobria também o botão que o abriu.
  // Sobrava Esc, o escurecimento ou um link como saída, nenhum deles visível.
  // Medido em 10/09/2026 a 820 e 390px: painel a partir de y=0, sem nome do
  // sistema e sem fechar. A cabeça devolve os dois; o botão de fechar é o
  // primeiro focável, para que quem abre pelo teclado saiba sair antes de
  // andar. O arranjo `lateral` já tem o topo com marca e não precisa disto.
  // A gaveta abre com a MESMA identidade da faixa que ela cobre: a marquinha
  // do módulo e o nome do sistema (ADR-033, revista em 24/09/2026 — o lockup
  // aqui, com a faixa mostrando a marquinha, era o mesmo lugar com duas
  // identidades; "não faz sentido isso aqui, padronize"). O lockup só fica
  // quando a própria faixa o usa. Abaixo de faixa-minima — onde o select saiu
  // da faixa — entra o campus ativo: contexto que muda o significado da tela
  // não some, muda de lugar.
  const cabecaGaveta =
    !lateral && temNav
      ? '<div class="ucam-nav__gaveta">' +
        '<span class="ucam-nav__gaveta-id">' +
        (logo
          ? '<span class="ucam-nav__gaveta-marca" aria-hidden="true"></span>'
          : moduloIcone
            ? `<span class="ucam-icon-tile ucam-appbar__marca${moduloCategoria ? ` ucam-icon-tile--${esc(moduloCategoria)}` : ''}" aria-hidden="true">${ic(moduloIcone)}</span>`
            : '') +
        `<span class="ucam-nav__gaveta-sistema">${esc(sistema)}</span>` +
        '</span>' +
        `<button class="ucam-btn ucam-btn--icon ucam-btn--ghost ucam-nav__fechar" type="button" aria-label="Fechar navegação" aria-controls="${esc(navId)}">` +
        '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>' +
        '</button></div>' +
        (campus ? `<p class="ucam-nav__gaveta-campus">Campus ${esc(campus)}</p>` : '')
      : '';

  /* A BARRA DO TOPO com o botão de recolher, nos arranjos com faixa. O botão
   * chegou a morar na cabeça da faixa (10/09/2026), antes da marca, e o
   * usuário mandou tirá-lo de lá: a faixa é da instituição e do sistema, e um
   * controle da coluna na frente da logo lia como parte da marca. Foi para o
   * pé da coluna, e em 11/09/2026 o usuário pediu o hambúrguer no TOPO dela:
   * é a primeira coisa que o olho encontra ao entrar na coluna, e é onde a
   * coluna recolhida ainda tem o que mostrar. Fica DENTRO da coluna, não na
   * faixa — o motivo da primeira mudança continua de pé. Na régua de 20
   * quando aberta, centrado quando recolhida. No arranjo lateral ele já vive
   * na fileira da marca, que também é o topo. */
  const barraRecolher = temNav && !lateral
    ? '<div class="ucam-nav__recolher-barra">' + recolherLateral + '</div>'
    : '';

  const blocoNav = temNav
    ? `<nav class="ucam-nav" id="${esc(navId)}" aria-label="${esc(navRotulo || 'Navegação principal')}">${barraRecolher}${cabecaGaveta}${navTopo}${seletorSistema}${acaoNav}${buscaLateral}${buscaNav}<div class="ucam-nav__scroll">${grupos}</div>${rodapeNav}${contaLateral}</nav><div class="ucam-nav-scrim"></div>`
    : '';

  /* `pleno` é o único valor que NÃO é largura de leitura: ele desliga o teto
   * e o recuo para que o conteúdo alcance a borda da moldura. Existe para a
   * tela cujo conteúdo É o arranjo da moldura inteira — a entrada, em duas
   * colunas que precisam encostar no raio do painel. Fora desse caso, texto
   * sem teto de medida é o defeito que as outras quatro larguras corrigem. */
  const classeConteudo =
    largura === 'larga'
      ? 'ucam-content ucam-content--larga'
      : largura === 'estreita'
        ? 'ucam-content ucam-content--estreita'
        : largura === 'foco'
          ? 'ucam-content ucam-content--foco'
          : largura === 'pleno'
            ? 'ucam-content ucam-content--pleno'
            : 'ucam-content';

  // A marca no rodapé só onde a faixa NÃO a leva — uma vez por tela (ADR-033).
  // Desde a ADR-060 toda faixa leva a logo; sobram os arranjos sem faixa.
  const blocoRodape = rodape
    ? `<footer class="ucam-shell__footer">${logo || !(topo || railColuna || lateral || semFaixa) ? '' : '<span class="ucam-shell__footer-marca" role="img" aria-label="Universidade Candido Mendes"></span>'}${rodape}</footer>`
    : '';

  // Com rail, a FAIXA NÃO EXISTE. Não é a faixa escondida por CSS: ela não é
  // emitida. Uma testeira presente no documento e invisível continuaria na
  // ordem de tabulação e no leitor de tela, anunciando marca, busca e sair
  // que ninguém vê — e o skip-link passaria por cima dela.
  // SUBPALETA DO SISTEMA (ADR-037, em teste): a categoria vai no SHELL, e não
  // na faixa, porque a família da ação troca na tela inteira. O Portal
  // (lockup) não declara: é o saguão, e fica no bordô.
  const sistemaAttr = (!logo && moduloCategoria ? ` data-sistema="${esc(moduloCategoria)}"` : '') + (projetoId ? ` data-projeto="${esc(projetoId)}"` : '');

  const faixa = topo || railColuna || lateral || semFaixa
    ? ''
    // A faixa é de MARCA desde 25/09/2026: fundo na superfície de marca do
    // sistema (a subpaleta troca --ucam-color-surface-brand por sistema) e
    // tudo sobre ela em on-brand. O Portal, sem data-sistema, fica no bordô.
    : `<header class="ucam-appbar ucam-appbar--marca${logo ? ' ucam-appbar--lockup' : ''}">` +
      botaoMenu +
      linkOuMarca(
        inicio,
        'ucam-appbar__brand',
        '',
        // A logo e a marquinha são decorativas AQUI porque o nome do sistema ao
        // lado, dentro do mesmo link, já dá o nome acessível. Anunciar as duas
        // sairia como "Universidade Candido Mendes Protocolo" em toda página.
        //
        // A MARQUINHA (ADR-033): o lockup de 110px abria a faixa de todo
        // sistema e era ele que a estourava a 320 e a 480px. O ladrilho do
        // módulo diz em que sistema se está com a mesma cor da grade do Portal;
        // a universidade fica onde ela é o assunto.
        //
        // A LOGO VOLTA A TODA FAIXA (ADR-060, 06/10/2026): "podemos adicionar
        // a logo da UCAM em todas as aplicações?". Ela abre a faixa, o filete
        // a separa, e a marquinha continua dizendo QUAL sistema. O que a
        // ADR-033 resolveu segue resolvido: abaixo de nav-fixa a logo que tem
        // marquinha ao lado some (build-css.mjs), e a faixa estreita abre só
        // com o ladrilho e o nome. O Portal não tem marquinha e fica como era.
        `<span class="ucam-appbar__logo" aria-hidden="true"></span><span class="ucam-appbar__divider"></span>` +
          (!logo && moduloIcone
            ? `<span class="ucam-icon-tile ucam-appbar__marca${moduloCategoria ? ` ucam-icon-tile--${esc(moduloCategoria)}` : ''}" aria-hidden="true">${ic(moduloIcone)}</span>`
            : '') + `<span class="ucam-appbar__system">${esc(sistema)}</span>`,
      ) +
      `<span class="ucam-appbar__spacer"></span>` +
      campoBusca +
      (campoBusca ? `<span class="ucam-appbar__spacer"></span>` : '') +
      botaoBusca +
      chipCampus +
      (chipCampus && (sinoNotificacoes || menuSistemas || menuConta)
        ? `<span class="ucam-appbar__divider"></span>`
        : '') +
      sinoNotificacoes +
      // O RAIL, recolhido, na PONTA DIREITA — encostado na conta.
      //
      // A coluna prometia trocar de sistema sem passar pelo Portal; tirar a
      // coluna e não repor a promessa seria trocar largura por função. O que
      // mudou em 09/09/2026 foi o LADO. Ele nasceu na ponta esquerda, onde a
      // coluna de 72px ficava, e ali disputava a entrada da faixa com o botão
      // de menu e com a marca: três alvos antes do nome do sistema, e o
      // primeiro deles levando para FORA do sistema em que a pessoa está.
      //
      // À direita ele encosta na conta, e o grupo passa a ter um assunto só —
      // quem sou eu, onde estou, para onde saio. É onde uma década de Google
      // Workspace pôs a grade de aplicativos, e reaproveitar esse hábito custa
      // menos que ensinar um novo: aqui o público são alunos e servidores que
      // já usam Gmail e Drive todo dia.
      menuSistemas +
      menuConta +
      `</header>`;

  /* =====================================================================
   * A MOLDURA DE TOPO.
   *
   * Por que ela existe, medido na Caixa de entrada do Protocolo a 1440px:
   * o rail come 72px, a navegação lateral come mais 305, e a tela — que é um
   * mestre-detalhe, ou seja, DUAS colunas de conteúdo — recebia 1063 para
   * dividir entre a lista e o registro. Vinte e seis por cento da janela
   * gastos em cromo que não muda entre telas, contra um conteúdo que precisa
   * justamente de largura. Deitada, a mesma navegação custa 40px de ALTURA e
   * devolve a largura inteira.
   *
   * DUAS FILEIRAS, não uma:
   *   1ª — identidade e contexto: sistemas, marca, sistema atual, busca,
   *        campus, conta. Não muda ao navegar.
   *   2ª — as seções DESTE sistema, mais a ação primária. Muda por sistema.
   * Numa fileira só, um sistema com oito seções disputaria espaço horizontal
   * com a busca e a conta, e a primeira coisa a ser cortada seria a
   * navegação. Separadas, cada fileira tem um dono.
   *
   * O RAIL NÃO SOME, MUDA DE FORMA. A coluna de módulos prometia troca de
   * sistema sem passar pelo Portal; aqui a mesma lista é o menu do botão de
   * grade, na primeira fileira. Tirar a promessa junto com a coluna seria
   * trocar largura por função.
   *
   * ABAIXO DE 64rem a segunda fileira sai e a navegação volta a ser o painel
   * sobreposto de sempre, aberto pelo botão de menu da primeira. Uma fileira
   * de seções com rolagem horizontal no celular esconde item sem dizer que
   * escondeu — é a gaveta que resolve isso, e ela já existe.
   * ===================================================================== */

  /* Um item da fileira de seções. Folha vira <a>; ramo vira <button> com menu
   * — a mesma regra do menu lateral, pelo mesmo motivo: ramo não é destino.
   * Deitado, o ramo abre para BAIXO em vez de empurrar os irmãos para o lado,
   * que é o que a lista recuada faria numa fileira horizontal. */
  const itemTopo = (i) => {
    const icone = i.icone ? ic(i.icone) : '';
    const contagem =
      i.contagem != null ? `<span class="ucam-topnav__count">${esc(i.contagem)}</span>` : '';
    const filhos = Array.isArray(i.itens) ? i.itens : [];

    if (!filhos.length) {
      const atual = i.ativo ? ' aria-current="page"' : '';
      return linkOuMarca(
        i.href,
        'ucam-topnav__item',
        atual,
        `${icone}<span>${esc(i.rotulo)}</span>${contagem}`,
      );
    }

    const idr = `${navId}-topo-${esc(i.id ?? String(i.rotulo).toLowerCase().replace(/\W+/g, '-'))}`;
    const temAtivo = filhos.some((f) => f.ativo);
    return (
      '<div class="ucam-topnav__branch">' +
      `<button class="ucam-topnav__item ucam-topnav__item--ramo" type="button" id="${idr}-g" aria-haspopup="menu" aria-expanded="false" aria-controls="${idr}" data-menu${temAtivo ? ' aria-current="true"' : ''}>` +
      icone +
      `<span>${esc(i.rotulo)}</span>` +
      contagem +
      '<svg class="ic ucam-topnav__chevron" aria-hidden="true"><use href="#i-chevronDown"/></svg>' +
      '</button>' +
      `<div class="ucam-menu" id="${idr}" role="menu" aria-labelledby="${idr}-g" hidden>` +
      filhos.map((f) => itemMenu(f)).join('') +
      '</div></div>'
    );
  };

  /* O filete entre grupos preserva a única informação que a lista vertical
   * dava de graça: que "Caixa de entrada" e "Setores" não são irmãos. Sem ele
   * a fileira vira uma régua de sete itens equivalentes. O título do grupo em
   * si não entra — deitado ele custaria mais largura do que informa. */
  const topnavItens = (nav || [])
    .map((g) => `<div class="ucam-topnav__grupo">${(g.itens || []).map(itemTopo).join('')}</div>`)
    .join('<span class="ucam-topnav__sep" aria-hidden="true"></span>');

  /* A ação do módulo é SECUNDÁRIA na fileira, e é uma decisão de hierarquia,
   * não de gosto. Cheia, ela ficava bordô a 90px de um 'Concluir' também
   * bordô, e o olho passava a ter dois primários na mesma tela — com o agravante
   * de o da moldura estar sempre ali, em toda tela, competindo com a ação que
   * de fato pertence à página aberta. Contornada, ela continua sendo o único
   * botão da fileira e segue óbvia; o que ela deixa de fazer é disputar. */
  const acaoTopo = navAcao
    ? '<button class="ucam-btn ucam-btn--secondary ucam-btn--sm ucam-topnav__cta" type="button">' +
      (navAcao.icone ? ic(navAcao.icone) : '') +
      `<span>${esc(navAcao.rotulo)}</span>` +
      '</button>'
    : '';

  const blocoTopo = topo
    ? '<header class="ucam-topbar">' +
      // A fileira de identidade É uma .ucam-appbar. Não "parece com": ela
      // carrega a classe, e com ela as cinco derivadas de cor (filete,
      // esmaecido, hover, contorno de controle, anel de foco) que o bloco de
      // .ucam-appbar já resolve a partir de bg e fg. Sem isso, uma fileira
      // bordô precisaria redeclarar o tratamento do campo de busca, do chip de
      // campus e do avatar — que é literalmente como o parque legado chegou a
      // três faixas diferentes para a mesma universidade.
      //
      // O que a classe de modificação abaixo NÃO herda é a moldura flutuante:
      // margem, raio e sombra saem em .ucam-topbar__identidade, porque aqui a
      // testeira atravessa a tela de ponta a ponta.
      `<div class="ucam-appbar ucam-appbar--marca ucam-topbar__identidade">` +
      botaoMenu +
      // A MESMA MARCA DA FAIXA (leva 4, 23/10/2026). A testeira de topo ficou
      // parada antes da ADR-060 e abria só com o nome do sistema, sem a logo
      // da universidade nem a marquinha que diz qual sistema é. Quando os
      // painéis (Captação, Polos, Turmas) passaram a usar este arranjo, a
      // diferença apareceu: o mesmo sistema perdia a identidade ao trocar de
      // forma de navegação.
      linkOuMarca(
        inicio,
        'ucam-appbar__brand',
        '',
        `<span class="ucam-appbar__logo" aria-hidden="true"></span><span class="ucam-appbar__divider"></span>` +
          (!logo && moduloIcone
            ? `<span class="ucam-icon-tile ucam-appbar__marca${moduloCategoria ? ` ucam-icon-tile--${esc(moduloCategoria)}` : ''}" aria-hidden="true">${ic(moduloIcone)}</span>`
            : '') + `<span class="ucam-appbar__system">${esc(sistema)}</span>`,
      ) +
      '<span class="ucam-topbar__folga"></span>' +
      campoBusca +
      botaoBusca +
      chipCampus +
      sinoNotificacoes +
      // Mesmo lado, mesmo motivo que na faixa: a fileira de identidade da
      // testeira É uma .ucam-appbar, e as duas molduras não podem discordar
      // sobre onde mora a grade de sistemas.
      menuSistemas +
      menuConta +
      '</div>' +
      (temNav
        ? '<nav class="ucam-topnav" aria-label="Seções do sistema">' +
          `<div class="ucam-topnav__scroll">${topnavItens}</div>` +
          acaoTopo +
          '</nav>'
        : '') +
      '</header>'
    : '';

  const estiloRail = railMarca ? ` style="--ucam-rail-marca:url('${esc(railMarca)}')"` : '';

  return (
    `<div class="ucam-shell${temNav ? '' : ' ucam-shell--sem-nav'}${topo ? ' ucam-shell--topo' : railColuna ? ' ucam-shell--rail' : lateral ? ' ucam-shell--lateral' : ''}" data-nav="closed"${estiloRail}${sistemaAttr}>` +
    `<a class="ucam-skip" href="#${esc(idConteudo)}">Pular para o conteúdo</a>` +
    // A REGIÃO VIVA DA TELA, vazia e sem tamanho. Toast está fora do
    // catálogo por decisão (alert.json): mensagem que some não pode carregar
    // informação necessária. O preço dessa escolha é que a confirmação de
    // ação vira mudança na própria tela — selo que troca, linha que entra,
    // botão que muda de nome — e NADA disso chega a quem não vê a tela. É
    // aqui que essas mudanças ganham palavra. Precisa existir desde o
    // carregamento: região criada junto com o texto não é observada.
    '<p class="ucam-sr-only" role="status" data-anuncio></p>' +
    blocoRail +
    blocoTopo +
    barraMovel +
    (topo ? '' : faixa) +
    blocoNav +
    // tabindex="-1" é obrigatório: sem ele o foco não pousa no destino e o
    // skip-link move só a rolagem, deixando o teclado onde estava.
    `<main class="ucam-main${centrado ? ' ucam-main--centrado' : ''}" id="${esc(idConteudo)}" tabindex="-1">` +
    `<div class="${classeConteudo}">${conteudo}</div>` +
    `</main>` +
    blocoRodape +
    `</div>`
  );
}

/**
 * Mescla a configuração de shell do PROJETO com a da TELA.
 *
 * O projeto declara o que é dele — sistema, campus, usuário, menu — e a tela
 * declara só o que é dela: qual item do menu está ativo e a largura que o
 * conteúdo pede. É o que impede a tela de reinventar a faixa.
 */
/**
 * O ÍNDICE DE DESTINOS do conjunto inteiro de telas.
 *
 * Vive aqui, e não no gerador, porque são DOIS os geradores que montam shell —
 * build-templates.mjs (as páginas autônomas) e build-index.mjs (o preview que
 * vai para o site) — e um índice por gerador é o caminho conhecido para duas
 * respostas diferentes à mesma pergunta. É a mesma razão pela qual o markup do
 * shell mora num arquivo só.
 *
 * As telas geradas são IRMÃS no mesmo diretório: de protocolo-gerencial.html
 * para protocolo-analytics.html o caminho é o nome do arquivo, e nada mais.
 *
 * Quem casa item de menu com tela é o próprio `shell.navAtivo` que a tela já
 * declarava para se marcar como atual — não há tabela de rotas paralela para
 * sair de sincronia. Duas telas com o mesmo navAtivo (a Caixa de entrada e o
 * Requerimento em página) — vence a primeira, que é a lista; o detalhe se
 * alcança de dentro dela, que é como o mestre-detalhe funciona.
 */
export function indiceDeDestinos(projetos = []) {
  const porProjeto = {};
  const porId = {};
  // A TELA DE ENTRADA, que é para onde "Sair" leva. Ela se declara
  // (shell.entrada) e vale para todos os projetos: sair do SigFin e sair do
  // Protocolo terminam no mesmo lugar.
  let entrada = null;

  for (const p of projetos) {
    if (!p.templates?.length) continue;
    const arquivo = (t) => `${p.id}-${t.id}.html`;
    porProjeto[p.id] = arquivo(p.templates[0]);
    for (const t of p.templates) if (t.shell?.entrada) entrada = arquivo(t);
    const porNav = {};
    const porTela = {};
    for (const t of p.templates) {
      porTela[t.id] = arquivo(t);
      const alvo = t.shell?.navAtivo;
      if (alvo && !porNav[alvo]) porNav[alvo] = arquivo(t);
    }
    // O manual de uso do projeto (build-templates, a partir de spec/guias/).
    porId[p.id] = { porNav, porTela, manual: `${p.id}-manual.html` };
  }

  /* O CONTEÚDO da tela também navega, e escreve a rota do SITE.
   *
   * Os cartões da Grade de módulos e os links do rodapé do login apontam
   * `#/templates/<projeto>/<tela>` — endereço certo dentro da documentação e
   * âncora morta na página autônoma. O menu passar a navegar e o conteúdo não
   * passaria a impressão de um protótipo funcionando pela metade, e justamente
   * na tela cujo trabalho INTEIRO é levar a outro sistema.
   *
   * A tradução acontece na geração, e não na spec, porque o mesmo preview
   * serve aos dois destinos: a documentação continua recebendo a rota que
   * entende. */
  const religaPreview = (html = '') =>
    String(html)
      .replace(
        /#\/templates\/([a-z0-9-]+)\/([a-z0-9-]+)/g,
        (achado, projetoId, telaId) => porId[projetoId]?.porTela[telaId] ?? achado,
      )
      /* O RECORTE VAI NO HREF (08/10/2026, ADR-070). O preview guarda o filtro
       * em data-filtro, fora da rota, para o validador cobrar a convenção; aqui,
       * com a rota já virada em arquivo, a query entra no href — antes só
       * entrava no clique (filtroScript), e clique do meio, "copiar link" e o
       * leitor de tela recebiam a fila inteira. Só quando a rota foi religada:
       * no site a âncora continua #/templates/... e o clique segue cuidando. */
      .replace(
        /<a\b([^>]*?)\bhref=(['"])([^'"#?][^'"?]*)\2([^>]*?)\bdata-filtro=(['"])([^'"]+)\5/g,
        (_, antes, q, href, meio, q2, filtro) => `<a${antes}href=${q}${href}?${filtro}${q}${meio}data-filtro=${q2}${filtro}${q2}`,
      );

  return { de: (p) => ({ ...porId[p.id], porProjeto, entrada }), religaPreview };
}

export function shellDaTela(projeto = {}, template = {}, destinos = {}) {
  const base = projeto.shell ?? {};
  const tela = template.shell ?? {};
  const ativo = tela.navAtivo ?? null;

  const manualHref = destinos.manual
    ? template.id === 'manual'
      ? destinos.manual
      : `${destinos.manual}#tela-${template.id}`
    : null;

  // O ÍNDICE DE DESTINOS, montado por build-templates.mjs — que é o único
  // lugar que conhece as onze telas ao mesmo tempo.
  //
  //   porNav      id do item de menu   -> arquivo da tela que o realiza
  //   porTela     id do template       -> arquivo
  //   porProjeto  id do projeto        -> arquivo da primeira tela dele
  //
  // O item de menu vira link quando existe tela para ele, e só então. Um menu
  // de seis itens em que dois têm tela desenhada não deve fingir seis.
  const { porNav = {}, porTela = {}, porProjeto = {} } = destinos;

  // O ativo desce um nível: `navAtivo` pode nomear um item de primeiro nível
  // OU um subitem. Sem descer, um sistema com submenu perderia o destaque
  // justamente nas telas mais profundas — que são as que mais precisam dele.
  //
  // O destino desce junto, e pela mesma razão.
  /* ÂNCORA vence o índice de destinos. Há item de menu cujo destino é uma
   * SEÇÃO da página que já está aberta — "Acessos frequentes" é o primeiro
   * bloco da própria grade de módulos, não uma segunda tela. Sem esta linha
   * ele cairia no ramo de "sem tela desenhada" e viraria um span desabilitado:
   * o menu declararia inalcançável um destino que está a 400px de rolagem.
   *
   * A âncora sai da spec e entra crua no href. O propagador de consulta das
   * páginas autônomas só reescreve href que termina em .html, então ela passa
   * intacta — e é o comportamento certo: consulta é estado da moldura, e pular
   * para uma seção da mesma página não troca de moldura. */
  const marca = (i) => ({
    ...i,
    ativo: ativo != null && i.id === ativo,
    href: i.ancora ?? porNav[i.id] ?? null,
    ...(Array.isArray(i.itens) ? { itens: i.itens.map(marca) } : {}),
  });

  const nav = (base.nav ?? []).map((g) => ({
    ...g,
    itens: (g.itens ?? []).map(marca),
  }));

  // O rail e o menu de sistemas trocam de SISTEMA, não de seção: o destino
  // deles é a primeira tela do outro projeto, e a chave é `projeto` na spec.
  const rail = base.rail
    ? {
        ...base.rail,
        itens: (base.rail.itens ?? []).map((i) => ({ ...i, href: porProjeto[i.projeto] ?? null })),
      }
    : base.rail;

  // Os favoritos apontam uma tela (id do template), um item de menu, ou nada.
  // Com "filtro" ({controle: valor}) o destino leva o recorte na query, e o
  // filtroScript o aplica ao abrir: um favorito chamado "Aguardando análise"
  // que abria a fila inteira prometia o que não entregava (28/09/2026).
  const comFiltro = (href, filtro) =>
    href && filtro ? href + (href.includes('?') ? '&' : '?') + new URLSearchParams(filtro).toString() : href;
  const favoritos = (base.favoritos ?? []).map((i) => ({
    ...i,
    href: comFiltro(i.href ?? (i.tela ? porTela[i.tela] : null) ?? (i.nav ? porNav[i.nav] : null) ?? null, i.filtro),
  }));

  /* Os RESULTADOS DA BUSCA apontam tela ou item de menu, pela mesma regra
   * dos favoritos. Item sem destino desenhado continua na lista e continua
   * achável — ele só não vira link. Tirá-lo seria fazer a busca mentir sobre
   * o que o sistema tem; fingir um link seria pior. */
  const buscaResultados = (base.buscaResultados ?? []).map((g) => ({
    ...g,
    itens: (g.itens ?? []).map((i) => ({
      ...i,
      href: i.href ?? (i.tela ? porTela[i.tela] : null) ?? (i.nav ? porNav[i.nav] : null) ?? null,
    })),
  }));

  /* Os AVISOS do sino apontam uma tela, pela mesma regra dos favoritos — e,
   * pela mesma regra, aviso cujo destino não está desenhado neste conjunto
   * continua na lista sem virar link. A contagem do selo tem de bater com o
   * que a lista mostra; tirar o aviso sem destino faria o selo contar o que
   * ninguém acha. */
  // A tela pode trazer os próprios avisos: o candidato no Portal não vê os da
  // coordenação (isenção, 28/09/2026 — o sino do aluno listava outros alunos).
  const notificacoesItens = (tela.notificacoesItens ?? base.notificacoesItens ?? []).map((n) => ({
    ...n,
    href: n.href ?? (n.tela ? porTela[n.tela] : null) ?? (n.nav ? porNav[n.nav] : null) ?? null,
  }));

  // A ação primária aponta uma TELA do próprio projeto, pelo id do template.
  const navAcao = base.navAcao
    ? { ...base.navAcao, href: porTela[base.navAcao.tela] ?? null }
    : base.navAcao;

  return {
    ...base,
    rail,
    navAcao,
    favoritos,
    buscaResultados,
    notificacoesItens,
    // A tela hospedada em outro sistema (o acompanhamento do candidato, no
    // Portal) diz em `inicioProjeto` de quem é a marca: sem isso o logotipo
    // levava o aluno à fila da coordenação (08/10/2026, ADR-070).
    inicio: porProjeto[tela.inicioProjeto ?? projeto.id] ?? null,
    // Sem tela de entrada no conjunto (o preview do catálogo, por exemplo) o
    // item continua sendo um botão — link para lugar nenhum seria pior.
    saida: destinos.entrada ?? null,
    // A marquinha do módulo e o lockup (ADR-033): o projeto declara o ícone e
    // a categoria; só o que declara lockup (o Portal) abre a faixa com a
    // universidade.
    moduloIcone: projeto.icone ?? null,
    moduloCategoria: projeto.categoria ?? null,
    // O id do projeto vai no shell (data-projeto): é por ele que a folha dá
    // a um sistema a cor de faixa que ele declara em `cor` (a isenção, em
    // #22588D), sem tirá-lo da família da sua categoria.
    projetoId: projeto.id ?? null,
    logo: projeto.lockup === true,
    perfil: porNav.perfil ?? null,
    // Aberto na seção da tela de onde a pessoa veio; no próprio manual, ativo.
    manual: manualHref,
    manualAtivo: template.id === 'manual',
    // A "Central de ajuda" do pé da lateral era item sem destino — morto ao
    // lado de um manual que agora existe. Ela passa a ser o manual, com o
    // mesmo nome do menu da conta: dois nomes para o mesmo lugar ensinam que
    // são dois lugares.
    ...(base.navRodape
      ? {
          navRodape: base.navRodape.map((i) =>
            i.rotulo === 'Central de ajuda' && !i.href && manualHref
              ? { ...i, rotulo: 'Manual de uso', icone: 'bookOpen', href: manualHref, ativo: template.id === 'manual' }
              : i,
          ),
        }
      : {}),
    ...tela,
    notificacoesItens,
    nav: tela.semNav ? [] : nav,
    navId: `nav-${template.id ?? 'app'}`,
    idConteudo: `conteudo-${template.id ?? 'app'}`,
  };
}

/**
 * Atalho de teclado da busca da faixa, para as páginas autônomas de tela.
 *
 * Existe porque o contrato do app-shell diz, com todas as letras, que atalho
 * escrito e não implementado é promessa falsa — e a tecla desenhada ao lado do
 * campo é justamente uma promessa. Aqui ela é cumprida.
 *
 * A tecla e a BARRA, nua. Era Ctrl+K, que e o atalho de paleta de comando —
 * e a paleta ja existe no catalogo como componente proprio, com esse mesmo
 * atalho. Duas coisas diferentes na mesma tecla ensinam a errar. A barra e o
 * que "buscar" significa em quase todo sistema com busca global, e nao exige
 * a mao sair da posicao de digitar.
 *
 * O preco dela e a guarda de contexto abaixo: atalho de uma tecla so precisa
 * saber quando NAO disparar.
 */
export const atalhoBuscaScript = `
document.addEventListener('keydown', function (e) {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
  // A TECLA NUA SO VALE FORA DE CAMPO DE TEXTO. Sem esta guarda, digitar uma
  // barra numa data ou numa observacao roubava o foco para a busca e comia o
  // caractere — o defeito classico do atalho de uma tecla so.
  var de = e.target;
  if (de && (de.isContentEditable || /^(input|textarea|select)$/i.test(de.tagName))) return;
  var campo = document.querySelector('[data-busca]');
  if (!campo) return;
  e.preventDefault();
  // Campo fora da faixa (abaixo de nav-fixa): a barra faz o que a lupa faz.
  if (!campo.offsetParent && window.ucamBuscaMostrar) { window.ucamBuscaMostrar(campo); return; }
  campo.focus();
  campo.select();
  // O foco ABRE o painel — o mesmo caminho do clique. Antes o atalho
  // entregava um cursor piscando num campo que não achava nada.
  if (window.ucamBuscaAbrir) window.ucamBuscaAbrir(campo);
});
`.trim();

/**
 * A BUSCA GLOBAL — filtrar enquanto se digita, e chegar pelo teclado.
 *
 * O painel já vem montado no HTML, com TODOS os resultados: o que o script
 * faz é esconder o que não casa. É a escolha certa para o tamanho do
 * problema — algumas dezenas de itens por sistema —, e ela dá de graça duas
 * coisas que uma lista montada em JS custaria: a busca funciona antes de o
 * script carregar (a lista está lá, em ordem, dentro de um listbox) e o
 * leitor de tela não recebe um painel que se reescreve inteiro a cada tecla.
 *
 * A COMPARAÇÃO É SEM ACENTO, dos dois lados. A chave de cada item foi
 * normalizada na geração; o termo digitado é normalizado aqui pela mesma
 * regra. Sem isso "Secretaria" não acha "Secretária" e o acento vira
 * requisito de digitação.
 *
 * O REALCE é feito por índice, não por regex: o termo do usuário pode conter
 * parênteses, ponto ou barra, e montar uma expressão com ele é o caminho
 * conhecido para a busca quebrar em cima de uma pontuação. Recorta-se o
 * rótulo em três pedaços e o do meio entra num <mark>.
 *
 * As setas percorrem SÓ o que está visível, e o corrente é apontado por
 * aria-activedescendant — o foco nunca sai do campo, que é o que permite
 * continuar digitando no meio da navegação.
 *
 * Delegação no documento pela razão de sempre: a documentação monta preview
 * depois do carregamento.
 */
export const buscaGlobalScript = `
(function () {
  var SEM_ACENTO = /[\\u0300-\\u036f]/g;
  function limpa(t) {
    return String(t == null ? '' : t).normalize('NFD').replace(SEM_ACENTO, '').toLowerCase().trim();
  }

  function caixaDe(el) { return el && el.closest ? el.closest('[data-busca-caixa]') : null; }
  function painelDe(caixa) { return caixa ? caixa.querySelector('.ucam-busca') : null; }
  function campoDe(caixa) { return caixa ? caixa.querySelector('[data-busca]') : null; }

  function abrir(campo) {
    var caixa = caixaDe(campo);
    var painel = painelDe(caixa);
    if (!painel || !painel.hidden) return;
    painel.hidden = false;
    campo.setAttribute('aria-expanded', 'true');
    filtrar(caixa);
  }

  // A LUPA (abaixo de nav-fixa): a caixa deita sobre a faixa com
  // data-aberta, e o foco vai ao campo — que abre o painel pelo caminho de
  // sempre. A lupa da mesma faixa é quem abriu e quem recebe o foco na volta.
  function lupaDe(caixa) {
    var faixa = caixa && caixa.closest('.ucam-appbar, .ucam-topbar__identidade');
    return faixa ? faixa.querySelector('[data-busca-abrir]') : null;
  }
  function mostrar(caixa) {
    var campo = campoDe(caixa);
    if (!campo) return;
    caixa.setAttribute('data-aberta', '');
    var lupa = lupaDe(caixa);
    if (lupa) lupa.setAttribute('aria-expanded', 'true');
    campo.focus();
    abrir(campo);
  }
  function recolher(caixa, devolveFoco) {
    if (!caixa || !caixa.hasAttribute('data-aberta')) return;
    caixa.removeAttribute('data-aberta');
    var lupa = lupaDe(caixa);
    if (lupa) {
      lupa.setAttribute('aria-expanded', 'false');
      if (devolveFoco) lupa.focus();
    }
  }
  window.ucamBuscaMostrar = function (campo) {
    var caixa = caixaDe(campo);
    if (caixa) mostrar(caixa);
  };

  function fechar(caixa) {
    var painel = painelDe(caixa);
    var campo = campoDe(caixa);
    recolher(caixa, false);
    if (!painel || painel.hidden) return;
    painel.hidden = true;
    if (campo) {
      campo.setAttribute('aria-expanded', 'false');
      campo.removeAttribute('aria-activedescendant');
    }
    marcar(caixa, null);
  }

  // O item corrente. Sem foco de verdade: quem tem o foco é o campo, e o
  // listbox aponta o corrente por id. Trocar o foco a cada seta faria a
  // digitação parar no meio da navegacao.
  function marcar(caixa, alvo) {
    var todos = caixa.querySelectorAll('.ucam-busca__item');
    for (var i = 0; i < todos.length; i++) {
      var e = todos[i] === alvo;
      todos[i].setAttribute('aria-selected', e ? 'true' : 'false');
      todos[i].classList.toggle('ucam-busca__item--corrente', e);
    }
    var campo = campoDe(caixa);
    if (!campo) return;
    if (alvo) {
      campo.setAttribute('aria-activedescendant', alvo.id);
      if (alvo.scrollIntoView) alvo.scrollIntoView({ block: 'nearest' });
    } else {
      campo.removeAttribute('aria-activedescendant');
    }
  }

  function visiveis(caixa) {
    return [].slice.call(caixa.querySelectorAll('.ucam-busca__item')).filter(function (i) {
      return !i.hidden;
    });
  }

  // O REALCE. Recorta por índice — ver o cabeçalho.
  function realca(item, termo) {
    // RÓTULO E APOIO. Metade dos casamentos acontece no apoio — o número do
    // protocolo casa no rótulo, o nome do requerente casa no apoio —, e uma
    // linha que entra na lista sem nenhuma marca visível não diz por que
    // entrou.
    var alvos = item.querySelectorAll('[data-realcavel]');
    for (var a = 0; a < alvos.length; a++) {
      var alvo = alvos[a];
      var texto = alvo.getAttribute('data-texto');
      if (texto == null) { texto = alvo.textContent; alvo.setAttribute('data-texto', texto); }
      var i = termo ? limpa(texto).indexOf(termo) : -1;
      if (i < 0) { alvo.textContent = texto; continue; }
      alvo.textContent = '';
      alvo.appendChild(document.createTextNode(texto.slice(0, i)));
      var m = document.createElement('mark');
      m.textContent = texto.slice(i, i + termo.length);
      alvo.appendChild(m);
      alvo.appendChild(document.createTextNode(texto.slice(i + termo.length)));
    }
  }

  function filtrar(caixa) {
    var campo = campoDe(caixa);
    var painel = painelDe(caixa);
    if (!campo || !painel) return;
    var termo = limpa(campo.value);
    var escopoBotao = painel.querySelector('.ucam-busca__escopo[aria-pressed="true"]');
    var escopo = escopoBotao ? escopoBotao.getAttribute('data-escopo') : '';
    var itens = painel.querySelectorAll('.ucam-busca__item');
    var porEscopo = {};
    var total = 0;

    for (var i = 0; i < itens.length; i++) {
      var it = itens[i];
      var g = it.getAttribute('data-escopo');
      // SEM TERMO, a lista não é a lista inteira: é o que a aplicação marcou
      // como recente mais os destinos do menu. Despejar todo o índice numa
      // caixa que acabou de abrir é ruído, não ajuda.
      var casa = termo
        ? it.getAttribute('data-chave').indexOf(termo) >= 0
        : it.hasAttribute('data-recente') || g === 'ir';
      if (casa) { porEscopo[g] = (porEscopo[g] || 0) + 1; }
      var mostra = casa && (!escopo || escopo === g);
      it.hidden = !mostra;
      if (mostra) { total++; realca(it, termo); }
    }

    // Grupo sem item visível não deixa o título órfão.
    var grupos = painel.querySelectorAll('.ucam-busca__grupo');
    for (var j = 0; j < grupos.length; j++) {
      grupos[j].hidden = !grupos[j].querySelector('.ucam-busca__item:not([hidden])');
    }

    // Os escopos: contagem do termo corrente, e desabilitado quando zera.
    // Desabilitar em vez de esconder — chip que some a cada tecla faz a
    // fileira dançar debaixo do ponteiro.
    var chips = painel.querySelectorAll('.ucam-busca__escopo');
    var soma = 0;
    for (var k in porEscopo) soma += porEscopo[k];
    for (var c = 0; c < chips.length; c++) {
      var id = chips[c].getAttribute('data-escopo');
      var n = id ? (porEscopo[id] || 0) : soma;
      var selo = chips[c].querySelector('[data-n]');
      if (selo) selo.textContent = n ? String(n) : '';
      chips[c].disabled = !n && !!id;
    }

    var vazio = painel.querySelector('.ucam-busca__vazio');
    if (vazio) {
      vazio.hidden = total > 0;
      var eco = vazio.querySelector('[data-termo]');
      if (eco) eco.textContent = campo.value.trim();
    }
    var conta = painel.querySelector('[data-contagem]');
    if (conta) conta.textContent = total ? total + (total === 1 ? ' resultado' : ' resultados') : '';

    var primeiro = visiveis(caixa)[0];
    marcar(caixa, primeiro || null);
  }

  window.ucamBuscaAbrir = abrir;

  document.addEventListener('focusin', function (e) {
    var campo = e.target.closest && e.target.closest('[data-busca]');
    if (campo) { abrir(campo); return; }
    // Foco que sai da caixa fecha o painel — inclusive o Tab que sai do
    // último resultado. O clique num item não passa por aqui: ele navega.
    var abertos = document.querySelectorAll('[data-busca-caixa] .ucam-busca:not([hidden])');
    for (var i = 0; i < abertos.length; i++) {
      var caixa = caixaDe(abertos[i]);
      if (caixa && !caixa.contains(e.target)) fechar(caixa);
    }
  });

  document.addEventListener('click', function (e) {
    var lupa = e.target.closest && e.target.closest('[data-busca-abrir]');
    if (lupa) {
      var faixaL = lupa.closest('.ucam-appbar, .ucam-topbar__identidade');
      var caixaL = faixaL && faixaL.querySelector('[data-busca-caixa]');
      if (caixaL) mostrar(caixaL);
      return;
    }
    var campo = e.target.closest && e.target.closest('[data-busca]');
    if (campo) { abrir(campo); return; }

    var chip = e.target.closest && e.target.closest('.ucam-busca__escopo');
    if (chip) {
      var cx = caixaDe(chip);
      var irmaos = cx.querySelectorAll('.ucam-busca__escopo');
      for (var i = 0; i < irmaos.length; i++) {
        irmaos[i].setAttribute('aria-pressed', String(irmaos[i] === chip));
      }
      filtrar(cx);
      var cp = campoDe(cx);
      if (cp) cp.focus();
      return;
    }

    // Dentro da própria caixa (o X de limpar, a lupa desenhada) não é "fora".
    if (e.target.closest && e.target.closest('.ucam-busca, [data-busca-caixa]')) return;
    var todas = document.querySelectorAll('[data-busca-caixa]');
    for (var t = 0; t < todas.length; t++) fechar(todas[t]);
  });

  document.addEventListener('input', function (e) {
    var campo = e.target.closest && e.target.closest('[data-busca]');
    if (!campo) return;
    var caixa = caixaDe(campo);
    abrir(campo);
    filtrar(caixa);
  });

  document.addEventListener('keydown', function (e) {
    var campo = e.target.closest && e.target.closest('[data-busca]');
    if (!campo) return;
    var caixa = caixaDe(campo);
    var painel = painelDe(caixa);
    if (!painel) return;

    if (e.key === 'Escape') {
      // Esc com painel aberto FECHA o painel. Só depois de fechado ele
      // devolve o campo — dois papéis na mesma tecla, na ordem em que a
      // pessoa desfaz o que fez.
      // Deitada sobre a faixa (lupa), o Esc fecha tudo e devolve a lupa.
      if (caixa.hasAttribute('data-aberta')) { e.preventDefault(); fechar(caixa); recolher(caixa, true); var lp = lupaDe(caixa); if (lp) lp.focus(); return; }
      if (!painel.hidden) { e.preventDefault(); fechar(caixa); }
      else { campo.value = ''; }
      return;
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (painel.hidden) abrir(campo);
      var lista = visiveis(caixa);
      if (!lista.length) return;
      e.preventDefault();
      var atual = painel.querySelector('.ucam-busca__item--corrente');
      var i = lista.indexOf(atual);
      var passo = e.key === 'ArrowDown' ? 1 : -1;
      // Circular: a última seta para baixo volta ao topo. Numa lista de
      // resultados, parar na última linha é obrigar a subir tudo de volta.
      var prox = lista[(i + passo + lista.length) % lista.length] || lista[0];
      marcar(caixa, prox);
      return;
    }

    if (e.key === 'Enter') {
      var alvo = painel.querySelector('.ucam-busca__item--corrente');
      if (alvo && !painel.hidden) { e.preventDefault(); alvo.click(); }
    }
  });
})();
`.trim();

/**
 * A NAVEGAÇÃO SOBREPOSTA — abrir, fechar, Esc, retenção de foco.
 *
 * A folha entrega os dois estados: `[data-nav="open"]` desliza o painel e
 * acende o escurecimento. O comentário dela diz, desde sempre, "a aplicação
 * alterna data-nav". Só que estas telas SÃO a aplicação de referência, e
 * ninguém alternava nada — o botão de menu da faixa estava no HTML e não fazia
 * coisa alguma. Abaixo de 64rem, que são duas das quatro larguras que a
 * moldura de dispositivo da documentação oferece, a navegação de todo sistema
 * do parque ficava inalcançável.
 *
 * Retenção de foco de verdade, e não só `focus()` no primeiro item: painel
 * sobreposto COM escurecimento é modal, e Tab que escapa para o conteúdo
 * escurecido atrás é a falha clássica da gaveta implementada pela metade — a
 * mesma que o contrato do app-shell aponta no drawer do Protocolo.
 *
 * Delegação no documento pela razão já registrada no script do menu da conta:
 * a documentação monta preview depois do carregamento.
 */
export const navScript = `
(function () {
  var FOCAVEIS = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
  var gatilhoAtual = null;

  function shellDe(el) { return el && el.closest('.ucam-shell'); }

  function gatilhos(shell) {
    return Array.prototype.slice.call(
      shell.querySelectorAll('.ucam-appbar__menu,.ucam-rail__menu,.ucam-mobilebar__menu')
    );
  }

  function visivel(el) { return !!(el.offsetWidth || el.offsetHeight); }

  // O que fica ATRÁS do escurecimento sai da árvore enquanto a gaveta está
  // aberta. A armadilha de Tab não alcança o leitor de tela no celular, que
  // navega por gesto e nunca aperta Tab. A faixa fica de fora: é nela que mora
  // o gatilho, e ele faz parte do ciclo.
  function fundo(shell) {
    return Array.prototype.filter.call(shell.children, function (el) {
      return el.matches('.ucam-main,.ucam-shell__footer');
    });
  }

  function fechar(shell, devolverFoco) {
    if (!shell || shell.dataset.nav !== 'open') return;
    fundo(shell).forEach(function (el) { el.inert = false; });
    shell.dataset.nav = 'closed';
    gatilhos(shell).forEach(function (g) { g.setAttribute('aria-expanded', 'false'); });
    if (devolverFoco && gatilhoAtual) gatilhoAtual.focus();
    gatilhoAtual = null;
  }

  function abrir(shell, gatilho) {
    shell.dataset.nav = 'open';
    if (!window.matchMedia('(min-width: 64rem)').matches) fundo(shell).forEach(function (el) { el.inert = true; });
    gatilhos(shell).forEach(function (g) { g.setAttribute('aria-expanded', 'true'); });
    gatilhoAtual = gatilho;
    var nav = shell.querySelector('.ucam-nav');
    if (!nav) return;
    // O FECHAR da gaveta, quando existe e está visível: quem abre pelo
    // teclado encontra a saída antes de andar pelo menu. Caía na ação
    // primária ("Novo requerimento"), que é o primeiro focável — e a primeira
    // coisa que a gaveta oferecia era criar um registro, não navegar.
    // Sem ele, o primeiro focável DO PAINEL, e não o painel: pousar num <nav>
    // sem tabindex não move o foco, e o teclado ficaria no gatilho atrás do
    // escurecimento.
    var fecharBtn = nav.querySelector('.ucam-nav__fechar');
    var primeiro = (fecharBtn && visivel(fecharBtn)) ? fecharBtn : nav.querySelector(FOCAVEIS);
    if (primeiro) primeiro.focus();
  }

  document.addEventListener('click', function (e) {
    var gatilho = e.target.closest && e.target.closest('.ucam-appbar__menu,.ucam-rail__menu,.ucam-mobilebar__menu');
    if (gatilho) {
      e.preventDefault();
      var shell = shellDe(gatilho);
      if (!shell) return;
      if (shell.dataset.nav === 'open') fechar(shell, true);
      else abrir(shell, gatilho);
      return;
    }
    var scrim = e.target.closest && e.target.closest('.ucam-nav-scrim');
    if (scrim) return fechar(shellDe(scrim), true);
    var fecharGaveta = e.target.closest && e.target.closest('.ucam-nav__fechar');
    if (fecharGaveta) return fechar(shellDe(fecharGaveta), true);
    // Link do menu também fecha: no modo sobreposto o painel cobre a página,
    // e navegar sem fechar deixaria a pessoa olhando o menu de novo em vez do
    // conteúdo que ela pediu.
    var link = e.target.closest && e.target.closest('.ucam-nav a[href]');
    if (link) fechar(shellDe(link), false);
  });

  document.addEventListener('keydown', function (e) {
    var shell = document.querySelector('.ucam-shell[data-nav="open"]');
    if (!shell) return;
    if (e.key === 'Escape') { e.preventDefault(); return fechar(shell, true); }
    if (e.key !== 'Tab') return;

    var nav = shell.querySelector('.ucam-nav');
    if (!nav) return;
    // O ciclo inclui os gatilhos visíveis junto com o painel: fechar o menu é
    // a saída natural, e tirá-la do ciclo obrigaria a usar Esc para uma ação
    // que tem botão desenhado na tela.
    var lista = Array.prototype.slice
      .call(nav.querySelectorAll(FOCAVEIS))
      .concat(gatilhos(shell))
      .filter(visivel);
    if (!lista.length) return;
    var primeiro = lista[0];
    var ultimo = lista[lista.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
  });

  // Passar de sobreposto para coluna da grade com o painel aberto deixaria o
  // escurecimento pendurado sobre uma navegação que ali já não é modal.
  var largo = window.matchMedia('(min-width: 64rem)');
  if (largo.addEventListener) {
    largo.addEventListener('change', function (m) {
      if (m.matches) fechar(document.querySelector('.ucam-shell[data-nav="open"]'), false);
    });
  }
})();
`.trim();

/**
 * O menu da conta e os ramos da navegação, para as páginas de tela.
 *
 * A folha entrega a APARÊNCIA dos dois estados — \`hidden\` fecha, \`aria-expanded\`
 * gira o chevron. O que ela não entrega, porque é comportamento, está aqui:
 * abrir, fechar com Esc, fechar ao clicar fora, devolver o foco ao gatilho e
 * manter \`aria-expanded\` em dia. É a mesma divisão que o listbox do Select já
 * faz, e pelo mesmo motivo: um app AngularJS tem ng-click; o que ele não tinha
 * era com o que pintar o menu.
 *
 * DELEGAÇÃO NO DOCUMENTO, e não um ouvinte por gatilho — a mesma escolha do
 * listbox e pela mesma razão: o site monta os previews com innerHTML depois do
 * carregamento, e um querySelectorAll rodado uma vez na inicialização não
 * enxerga nada que chegue depois dele.
 *
 * As setas existem porque \`role="menu"\` as promete. Quem abre um menu pelo
 * teclado espera Cima e Baixo; um menu que só responde a Tab é menu no nome e
 * lista de links no comportamento.
 */
/**
 * Os controles de ESTADO das telas: estrela de favorito, segmented e seção
 * recolhível.
 *
 * Os três carregavam o atributo certo — aria-pressed, aria-expanded — e
 * nenhum mudava ao clique. A sonda de 10/09/2026 contou 70 controles mortos
 * de 72 na grade do Portal, e 3 estrelas mortas na navegação de TODA tela do
 * Protocolo: a promessa estava na marcação e não na tela, que é exatamente o
 * defeito que o contrato do menu registrou no chip de campus.
 *
 * A estrela é o caso com mais regra, todas do contrato icon-button:
 *   - aria-pressed alterna e o RÓTULO acompanha o próximo verbo — "Fixar X
 *     nos Y" vira "Remover X dos Y" e volta. O ícone muda de forma sozinho:
 *     a folha lê o aria-pressed.
 *   - o estado tem ECO em outro lugar da tela, senão é adivinhação: fixar um
 *     módulo o põe na seção Favoritos do Portal; fixar um registro o põe no grupo
 *     Favoritos da navegação; desfixar em qualquer um dos dois lados desfaz
 *     o outro.
 * O alvo é lido do próprio rótulo, que já o nomeia: não há segundo atributo
 * para dessincronizar.
 */
/**
 * O ECO FALADO, e ele é de MAIS DE UM SCRIPT.
 *
 * Estava dentro do estadoScript. Quando as preferências da gaveta — que vivem
 * no filtroScript, outro IIFE — passaram a confirmar o que salvaram, a chamada
 * lançou ReferenceError e o handler morreu em silêncio: o navegador não
 * reclama de erro em ouvinte de evento onde ninguém está olhando.
 *
 * Duas cópias resolveriam e divergiriam no primeiro ajuste, que é o defeito
 * que tools/lib/wcag.mjs existe para evitar. Uma fonte, interpolada em cada
 * script que precisa — cada um a recebe dentro do próprio IIFE, então não há
 * colisão de nome.
 */
const FN_ANUNCIA = `
  /**
   * O ECO FALADO. Uma frase curta, no passado, dizendo o que a tela acabou de
   * fazer — a mesma coisa que o selo trocado e a linha nova dizem a quem vê.
   *
   * Esvazia antes de escrever: repetir a MESMA frase sem limpar não produz
   * anúncio nenhum, e arquivar duas naturezas seguidas é o caso comum.
   *
   * A região é procurada a partir do gatilho porque a página do site mostra
   * vários shells de uma vez; o primeiro do documento seria o shell errado.
   */
  function anuncia(texto, de, tom) {
    if (!texto) return;
    var raiz = (de && de.closest && de.closest('.ucam-shell')) || document;
    var regiao = raiz.querySelector('[data-anuncio]') || document.querySelector('[data-anuncio]');
    if (!regiao) return;
    regiao.textContent = '';
    setTimeout(function () { regiao.textContent = texto; }, 60);
    // TOAST (ADR-052): a mesma frase, visível, quando quem disparou é uma
    // ação de sistema (data-fluxo="c"). Ordenar, abrir menu e trocar de etapa
    // também falam por aqui, e não viram toast.
    // Em lote (várias decisões marcadas de uma vez) só o resumo final vira toast.
    // DECIDIR UMA LINHA NÃO VIRA TOAST (28/09/2026): a linha muda na frente
    // de quem clicou e a região viva fala; nove decisões eram nove toasts
    // empilhados por cima das linhas seguintes. [data-sem-toast] é a mesma
    // saída para outro controle que já se mostra onde foi tocado.
    // O TOM vem de quem anuncia: recusa sai como erro, não com o visto.
    if (window.ucamToast && !window.ucamEmLote && de && de.closest && de.closest('[data-fluxo="c"]') &&
      !de.closest('[data-acao="decidir"], [data-sem-toast]')) window.ucamToast(texto, tom);
  }

/* A ALTURA DA TESTEIRA DO ARRANJO TOPO (24/10/2026), para a barra do título
 * grudar logo abaixo dela e não por cima (ver .ucam-shell--topo .ucam-viewbar
 * no CSS). Medida, e não fixa: muda com a escala da tela e com a janela. */
(function () {
  var t = document.querySelector('.ucam-shell--topo > .ucam-topbar');
  if (!t) return;
  var mede = function () { t.parentElement.style.setProperty('--ucam-topbar-altura', t.getBoundingClientRect().height + 'px'); };
  mede();
  if (window.ResizeObserver) new ResizeObserver(mede).observe(t);
})();
`;

export const estadoScript = `
(function () {
  /* A PILHA DO LOGIN RESPONDE AO PONTEIRO (29/10/2026). A geometria é a de
   * tools/cena-pilha.mjs, embutida aqui pelo texto: o build gravou o repouso
   * com a mesma função, então os caminhos do SVG estão na ordem do quadro.
   * O ponteiro escolhe pelo repouso (geo.alvo), nunca pelo que está na tela;
   * o escolhido desliza e os de cima sobem, 700ms na curva (.32, .72, 0, 1),
   * 45ms de atraso por cartão de distância. Um quadro por vez e só enquanto
   * algo anda; nada em toque, nada para quem pediu menos movimento. */
  var painel = document.querySelector('.ucam-login__institucional');
  var svg = painel && painel.querySelector('.ucam-login__cena-svg');
  var pilha = svg && svg.querySelector('.pilha');
  if (!pilha || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var geo = (${geometria.toString()})();
  var paths = pilha.querySelectorAll('path');
  var ease = (function (x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return function (t) {
      var u = t;
      for (var i = 0; i < 8; i++) {
        var x = ((ax * u + bx) * u + cx) * u - t, d = (3 * ax * u + 2 * bx) * u + cx;
        if (Math.abs(x) < 1e-5 || !d) break;
        u = Math.min(1, Math.max(0, u - x / d));
      }
      return ((ay * u + by) * u + cy) * u;
    };
  })(0.32, 0.72, 0, 1);
  var tw = function (v) { return { de: v, para: v, t0: 0 }; };
  var val = function (t, agora) { var p = Math.min(1, Math.max(0, (agora - t.t0) / 700)); return t.de + (t.para - t.de) * ease(p); };
  var leva = function (t, para, agora, atraso) { if (t.para === para) return; t.de = val(t, agora); t.para = para; t.t0 = agora + atraso; };
  var sai = geo.REST.map(tw), sobe = geo.REST.map(function () { return tw(0); });
  var act = -1, quadro = 0;
  function desenha(agora) {
    quadro = 0;
    var s = sai.map(function (t) { return val(t, agora); }), l = sobe.map(function (t) { return val(t, agora); });
    geo.quadro(s, l, act).forEach(function (q, i) {
      var p = paths[i];
      if (!p) return;
      if (p.getAttribute('d') !== q[0]) p.setAttribute('d', q[0]);
      if (p.getAttribute('class') !== q[1]) p.setAttribute('class', q[1]);
    });
    var anda = sai.concat(sobe).some(function (t) { return agora < t.t0 + 700; });
    if (anda) quadro = requestAnimationFrame(desenha);
  }
  function escolhe(a) {
    if (a === act) return;
    var agora = performance.now(), de = a >= 0 ? a : act;
    act = a;
    for (var i = 0; i < geo.N; i++) {
      var atraso = Math.abs(i - de) * 45;
      leva(sai[i], a < 0 ? geo.REST[i] : i === a ? geo.OUT : 0, agora, atraso);
      leva(sobe[i], a >= 0 && i > a ? geo.LIFT : 0, agora, atraso);
    }
    if (!quadro) quadro = requestAnimationFrame(desenha);
  }
  painel.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var m = svg.getScreenCTM();
    if (!m) return;
    var p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    p = p.matrixTransform(m.inverse());
    escolhe(geo.alvo(p.x, p.y));
  });
  painel.addEventListener('pointerleave', function () { escolhe(-1); });
})();
(function () {
  /* REFERÊNCIA OU APLICAÇÃO (ADR-057, 03/10/2026). Este mesmo script sai em
   * dist/css/ucam-comportamento.js para a aplicação do Trilho A. A diferença
   * entre os dois lugares é UMA: a tela de referência carrega data-referencia
   * no <html>, e só nela os tratadores de agir() que fingem o servidor
   * (arquivar, bloquear, finalizar análise…) rodam. Na aplicação o clique em
   * [data-acao] dispara o evento ucam:acao e para — o serviço é de quem a
   * escreve. As ações que são só interface (UI abaixo) rodam nos dois. */
  var REF = document.documentElement.hasAttribute('data-referencia');
  var UI = {
    'imprimir': 1, 'marcar-lidas': 1, 'anexar': 1, 'remover-anexo': 1,
    'etapa-continuar': 1, 'etapa-voltar': 1, 'etapa-inicio': 1,
    'filtros': 1, 'limpar-busca': 1, 'limpar-filtros': 1, 'remover-filtro': 1,
    'limpar-selecao': 1, 'limpar-campos': 1, 'descartar-form': 1, 'copiar': 1, 'copiar-tabela': 1
  };
  var RE = /^(Fixar|Remover) (.+) (nos|dos) (.+)$/;

  function alvoDe(botao) {
    var m = RE.exec(botao.getAttribute('aria-label') || '');
    return m ? { alvo: m[2], onde: m[4] } : null;
  }

  // Um botão, um estado: o atributo e o rótulo saem juntos.
  function marcar(botao, fixado) {
    var a = alvoDe(botao);
    botao.setAttribute('aria-pressed', String(fixado));
    if (a) botao.setAttribute('aria-label', (fixado ? 'Remover ' : 'Fixar ') + a.alvo + (fixado ? ' dos ' : ' nos ') + a.onde);
  }

  function estrelas(alvo) {
    return Array.prototype.filter.call(document.querySelectorAll('button[aria-pressed]'), function (b) {
      var a = alvoDe(b);
      return a && a.alvo === alvo;
    });
  }

  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

  // O ESTADO SALVO DE UM FORMULÁRIO (descartar-form / salvar). Campo nativo
  // guarda o salvo em defaultValue/defaultChecked; a lista estilizada que
  // substitui o <select> (select-listbox) não tem default — a foto dela é
  // tirada na carga, no gatilho (data-inicial) e em cada opção.
  function formFoto(g) {
    if (!g.hasAttribute('data-inicial')) g.setAttribute('data-inicial', g.innerHTML);
    var l = document.getElementById(g.getAttribute('aria-controls') || '');
    if (l) Array.prototype.forEach.call(l.querySelectorAll('[role="option"]'), function (o) {
      if (!o.hasAttribute('data-inicial-sel')) o.setAttribute('data-inicial-sel', o.getAttribute('aria-selected') === 'true' ? '1' : '0');
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-listbox]'), formFoto);
  function formVolta(escopo) {
    var n = 0;
    Array.prototype.forEach.call(escopo.querySelectorAll('input, textarea'), function (c) {
      if (c.type === 'checkbox' || c.type === 'radio') { if (c.checked !== c.defaultChecked) { c.checked = c.defaultChecked; n++; } }
      else if (c.type !== 'hidden' && c.value !== c.defaultValue) { c.value = c.defaultValue; n++; }
    });
    Array.prototype.forEach.call(escopo.querySelectorAll('[data-listbox][data-inicial]'), function (g) {
      if (g.innerHTML === g.getAttribute('data-inicial')) return;
      g.innerHTML = g.getAttribute('data-inicial');
      var l = document.getElementById(g.getAttribute('aria-controls') || '');
      if (l) Array.prototype.forEach.call(l.querySelectorAll('[role="option"]'), function (o) { o.setAttribute('aria-selected', o.getAttribute('data-inicial-sel') === '1' ? 'true' : 'false'); });
      n++;
    });
    return n;
  }
  /* LANÇAMENTO EM GRADE (ADR-096). A contagem do título ([data-grade-conta])
   * conta os campos preenchidos da tabela da seção, e o rodapé
   * ([data-grade-rascunho]) diz o estado: nada mexido, quantas notas mudaram
   * sem gravar, ou a hora da gravação. "Mudou" é o valor contra o
   * defaultValue, a mesma linha de base que o Descartar e o Salvar usam. */
  function grade(gravouAgora) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-grade-conta]'), function (c) {
      var sec = c.closest('section');
      var cx = sec ? sec.querySelectorAll('table input.ucam-input') : [];
      var cheios = Array.prototype.filter.call(cx, function (i) { return i.value.trim(); }).length;
      c.textContent = cheios + ' de ' + cx.length + ' ' + c.getAttribute('data-grade-conta');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-grade-rascunho]'), function (r) {
      var sec = r.closest('section');
      var mexidas = sec ? Array.prototype.filter.call(sec.querySelectorAll('table input.ucam-input'), function (i) { return i.value !== i.defaultValue; }).length : 0;
      if (mexidas) r.textContent = (mexidas === 1 ? '1 nota mudou' : mexidas + ' notas mudaram') + ' e ainda não ' + (mexidas === 1 ? 'foi gravada' : 'foram gravadas') + '. Salvar notas grava para a turma.';
      else if (gravouAgora) r.textContent = 'Gravado às ' + hora() + '.';
      else if (!r.hasAttribute('data-gravado')) r.textContent = 'Nada mexido desde a última gravação.';
      if (gravouAgora) r.setAttribute('data-gravado', '');
    });
  }
  document.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('section') && e.target.closest('section').querySelector('[data-grade-conta], [data-grade-rascunho]')) grade(false);
  });

  function formGrava(escopo) {
    if (!escopo) return;
    Array.prototype.forEach.call(escopo.querySelectorAll('input, textarea'), function (c) {
      if (c.type === 'checkbox' || c.type === 'radio') c.defaultChecked = c.checked;
      else if (c.type !== 'hidden' && c.type !== 'file') c.defaultValue = c.value;
    });
    Array.prototype.forEach.call(escopo.querySelectorAll('[data-listbox]'), function (g) {
      g.removeAttribute('data-inicial');
      var l = document.getElementById(g.getAttribute('aria-controls') || '');
      if (l) Array.prototype.forEach.call(l.querySelectorAll('[role="option"]'), function (o) { o.removeAttribute('data-inicial-sel'); });
      formFoto(g);
    });
  }

  // O BOTÃO DOS FILTROS DIZ O QUE FAZ (revisão de 28/09/2026). "Filtros 2"
  // prometia um painel de escolha e só escondia a fileira de chips: o verbo
  // passa a ser o que o toque faz — Ocultar / Mostrar — e o aria-controls da
  // marcação aponta a fileira. O número continua sendo quantos há.
  function verboFiltros(botao, aberto) {
    Array.prototype.forEach.call(botao.childNodes, function (n) {
      if (n.nodeType === 3 && /filtros/i.test(n.textContent)) n.textContent = ' ' + (aberto ? 'Ocultar filtros' : 'Mostrar filtros') + ' ';
    });
  }

  // --- menu da coluna da tabela -----------------------------------------------
  // Contrato data-table.json, parte column-menu. Tudo aqui trabalha pela
  // COLUNA ORIGINAL (data-col), carimbada na primeira vez que a tabela e
  // tocada: fixar move celulas de lugar, e o indice na fileira deixa de dizer
  // de que coluna uma celula e.
  // AS FOLHAS DO CABEÇALHO, na ordem das células do corpo. Com cabeçalho de
  // um andar são os th da fileira; com grupos (Recebido, À parte) a folha é o
  // th que desce os dois andares (rowspan) ou cada filho do grupo no segundo
  // andar. É por elas que o menu ordena uma tabela agrupada (28/10/2026).
  function colunasFolhas(tabela) {
    var cab = tabela.tHead;
    if (!cab || !cab.rows.length) return [];
    if (cab.rows.length === 1) return Array.prototype.slice.call(cab.rows[0].children);
    var baixo = Array.prototype.slice.call(cab.rows[1].children);
    var folhas = [];
    Array.prototype.forEach.call(cab.rows[0].children, function (th) {
      if (Number(th.getAttribute('rowspan') || 1) > 1) { folhas.push(th); return; }
      var k = Number(th.getAttribute('colspan') || 1);
      while (k-- > 0 && baixo.length) folhas.push(baixo.shift());
    });
    return folhas;
  }

  function colunasCarimbar(tabela) {
    if (tabela.hasAttribute('data-colunas')) return;
    tabela.setAttribute('data-colunas', '');
    var folhas = colunasFolhas(tabela);
    var n = folhas.length;
    folhas.forEach(function (th, k) { th.setAttribute('data-col', String(k)); });
    var fileiras = [];
    Array.prototype.forEach.call(tabela.tBodies, function (tb) { fileiras = fileiras.concat(Array.prototype.slice.call(tb.rows)); });
    if (tabela.tFoot) fileiras = fileiras.concat(Array.prototype.slice.call(tabela.tFoot.rows));
    fileiras.forEach(function (tr) {
      // Fileira de estado (vazio, erro) tem uma celula com colspan: fica fora.
      if (tr.children.length !== n) return;
      Array.prototype.forEach.call(tr.children, function (c, k) { c.setAttribute('data-col', String(k)); });
    });
  }

  function colunaCelulas(tabela, th) {
    return tabela.querySelectorAll('[data-col="' + th.getAttribute('data-col') + '"]');
  }

  function colunaMarcar(th, acao, sim) {
    var it = th.querySelector('[data-coluna="' + acao + '"]');
    if (it) it.setAttribute('aria-checked', String(sim));
  }

  // O texto que ORDENA: data em dd/mm/aaaa vira aaaammdd, e travessao ou
  // celula vazia valem como ausente — que vai para o FIM nas duas direcoes
  // (contrato data-table: sort).
  //
  // A CÉLULA PODE DIZER O PRÓPRIO VALOR: data-valor, ou um time[datetime]
  // dentro dela. É o caminho de "hoje, 08h12", "ontem" e do nome do mês, que
  // pelo texto ordenariam em ordem alfabética.
  function colunaValor(td) {
    if (td && td.hasAttribute('data-valor')) return td.getAttribute('data-valor');
    var tm = td && td.querySelector('time[datetime]');
    if (tm) return tm.getAttribute('datetime');
    // Célula de pessoa: ordena pelo NOME, não pelo texto inteiro — que começa
    // pelas iniciais do avatar ("JCJoão Cutrim").
    var nome = td && td.querySelector('.td--pessoa__nome');
    var v = (nome || td) ? (nome || td).textContent.replace(/\\s+/g, ' ').trim() : '';
    if (v === '\\u2014' || v === '\\u2013' || v === '-') return '';
    var d = /^(\\d{2})\\/(\\d{2})\\/(\\d{4})/.exec(v);
    return d ? d[3] + d[2] + d[1] + v.slice(10) : v;
  }

  // NÚMERO COM SINAL, MOEDA E PORCENTAGEM comparados como número: pelo texto,
  // "+ R$ 1.240,00" vinha antes de "+ R$ 90,00" e a saída (com o menos
  // tipográfico) ia para o fim sem ordem nenhuma. NaN quando não é número.
  function colunaNumero(v) {
    var s = String(v).replace(/R\\$|%|\\s/g, '').replace('\\u2212', '-');
    if (!/^[+-]?[\\d.]+(,\\d+)?$/.test(s)) return NaN;
    return Number(s.replace(/\\./g, '').replace(',', '.'));
  }

  function colunaOrdenar(tabela, th, dir) {
    var tb = tabela.tBodies[0];
    if (!tb) return;
    // A LINHA DE DETALHE (expansível) viaja com a linha-mãe: ordena-se só a
    // mãe, e o detalhe que vinha logo abaixo dela volta logo abaixo dela.
    var linhas = Array.prototype.filter.call(tb.rows, function (tr) { return !tr.classList.contains('ucam-table__detalhe'); });
    var detalhes = linhas.map(function (tr) {
      var d = [];
      for (var x = tr.nextElementSibling; x && x.classList.contains('ucam-table__detalhe'); x = x.nextElementSibling) d.push(x);
      return d;
    });
    linhas.forEach(function (tr, k) { tr.__detalhes = detalhes[k]; if (!tr.hasAttribute('data-ordem')) tr.setAttribute('data-ordem', String(k)); });
    var col = th.getAttribute('data-col');
    var cmp = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
    function cel(tr) { return tr.querySelector('[data-col="' + col + '"]'); }
    linhas.sort(function (a, b) {
      if (!dir) return Number(a.getAttribute('data-ordem')) - Number(b.getAttribute('data-ordem'));
      var va = colunaValor(cel(a));
      var vb = colunaValor(cel(b));
      if (!va && vb) return 1;
      if (va && !vb) return -1;
      var na = colunaNumero(va);
      var nb = colunaNumero(vb);
      var r = !isNaN(na) && !isNaN(nb) ? na - nb : cmp.compare(va, vb);
      return dir === 'desc' ? -r : r;
    });
    linhas.forEach(function (tr) { tb.appendChild(tr); (tr.__detalhes || []).forEach(function (d) { tb.appendChild(d); }); });
    // Quem pagina é o filtroScript; daqui sai só o aviso de que a fila mudou de
    // ordem. Sem ele a página 1 seguiria mostrando as linhas que já estavam
    // visíveis, agora espalhadas pela ordem nova.
    tabela.dispatchEvent(new CustomEvent('ucam:lista', { bubbles: true }));
    // UMA coluna governa a ordem: as outras ordenaveis voltam a none, e o
    // aria-sort que o leitor anuncia e o mesmo atributo que pinta a seta.
    colunasFolhas(tabela).forEach(function (o) {
      if (!o.hasAttribute('aria-sort')) return;
      var d = o === th ? dir : null;
      o.setAttribute('aria-sort', d === 'asc' ? 'ascending' : d === 'desc' ? 'descending' : 'none');
      var uso = o.querySelector('.ucam-table__coluna > svg use');
      if (uso) uso.setAttribute('href', d === 'asc' ? '#i-chevronUp' : d === 'desc' ? '#i-chevronDown' : '#i-chevronsUpDown');
      colunaMarcar(o, 'asc', d === 'asc');
      colunaMarcar(o, 'desc', d === 'desc');
      var limpar = o.querySelector('[data-coluna="limpar"]');
      if (limpar) limpar.hidden = !d;
    });
    // O "Ordenar por" do modo empilhado diz a mesma ordem que o cabeçalho.
    var ordSel = tabela.closest('.ucam-table-wrap');
    ordSel = ordSel && ordSel.querySelector('.ucam-table__ordenar [data-listbox], .ucam-table__ordenar select');
    if (ordSel && ordSel.tagName === 'SELECT') ordSel.value = dir ? col + '|' + dir : '';
    else if (ordSel && window.ucamListboxValor) window.ucamListboxValor(ordSel, dir ? col + '|' + dir : '');
  }

  // ORDENAR NO TELEFONE (data-table.json, responsividade.ordenacao). Empilhada, a
  // tabela esconde o thead — e com ele todo gatilho de ordenação: a 390px
  // nenhuma das dez tabelas ordenáveis ordenava (revisão de 28/09/2026). O
  // controle nasce dentro do invólucro, é pintado só quando o contêiner
  // empilha (a folha decide) e usa a MESMA colunaOrdenar: o aria-sort e a seta
  // do cabeçalho continuam dizendo a ordem para o leitor de tela e para a
  // largura de mesa.
  // O MENU DA COLUNA É PADRÃO (28/10/2026: "coloque funções nos headers de
  // tabela também, isso é padrão"). Até aqui só 41 das 153 tabelas das telas
  // traziam o menu escrito na marcação. Toda coluna de dado ganha o mesmo
  // gatilho e o mesmo menu do contrato (data-table, column-menu): ordenar,
  // fixar e ocultar. A tabela de cabeçalho agrupado ganha só a ordenação,
  // porque fixar ou ocultar uma folha desmancharia o colspan do grupo. Fica
  // de fora o que não é coluna de dado (seleção, ações, cabeçalho vazio ou
  // com controle) e a tabela que declara data-sem-menu: a grade de horário e
  // a tabela equivalente do gráfico, que já é a forma acessível dele.
  // O BOTÃO "ABRIR TUDO" no cabeçalho da coluna de expansão. Nasce aqui, para
  // toda tabela com linhas que abrem, e diz o próprio estado: expandido quando
  // todas as linhas visíveis estão abertas.
  function expansorTodos(tabela) {
    if (!tabela) return;
    var b = tabela.querySelector('thead [data-expansor-todos]');
    if (!b) return;
    var filhos = Array.prototype.filter.call(tabela.querySelectorAll('tbody .ucam-table__expansor[aria-controls]'), function (x) { return !x.closest('tr[hidden]'); });
    var todasAbertas = filhos.length > 0 && filhos.every(function (x) { return x.getAttribute('aria-expanded') === 'true'; });
    b.setAttribute('aria-expanded', String(todasAbertas));
    b.setAttribute('aria-label', todasAbertas ? 'Fechar todas as linhas' : 'Abrir todas as linhas');
    b.setAttribute('title', todasAbertas ? 'Fechar todas' : 'Abrir todas');
  }
  function expansorTodosMontar() {
    Array.prototype.forEach.call(document.querySelectorAll('table.ucam-table thead th.th--expansor'), function (th) {
      if (th.querySelector('[data-expansor-todos]')) return;
      var tabela = th.closest('table');
      if (!tabela.querySelector('tbody .ucam-table__expansor[aria-controls]')) return;
      th.innerHTML = '<button type="button" class="ucam-btn ucam-btn--icon ucam-btn--ghost ucam-btn--sm ucam-table__expansor" data-expansor-todos aria-expanded="false" aria-label="Abrir todas as linhas" title="Abrir todas"><svg class="ic" aria-hidden="true"><use href="#i-chevronRight"/></svg></button>';
      expansorTodos(tabela);
    });
  }

  var colMenuN = 0;
  function colunasMenuMontar() {
    Array.prototype.forEach.call(document.querySelectorAll('table.ucam-table'), function (tabela) {
      if (tabela.closest('[data-sem-menu], .ucam-grafico__tabela')) return;
      // Tabela agrupada por dia (trilha, ADR-096): a ordem é o tempo, e
      // ordenar só reordenaria o primeiro grupo. Sem menu, sem "Ordenar por".
      if (tabela.querySelector('tbody > tr.ucam-table__grupo')) return;
      if (!tabela.tHead || !tabela.tBodies[0] || tabela.tBodies[0].rows.length < 2) return;
      var agrupada = tabela.tHead.rows.length > 1;
      colunasFolhas(tabela).forEach(function (th, k) {
        if (th.querySelector('.ucam-table__coluna, input, button, select, a')) return;
        if (th.classList.contains('th--selecao') || th.classList.contains('th--acoes') || th.classList.contains('td--acoes')) return;
        if (!(th.textContent || '').trim()) return;
        var id = 'ucam-col-' + (++colMenuN);
        var it = function (acao, icone, rotulo, papel, extra) {
          return '<button type="button" class="ucam-menu__item" role="' + papel + '"' + (papel === 'menuitemradio' ? ' aria-checked="false"' : '') +
            ' tabindex="-1" data-coluna="' + acao + '"' + (extra || '') + '><svg class="ic" aria-hidden="true"><use href="#i-' + icone + '"/></svg>' + rotulo + '</button>';
        };
        var menu = it('asc', 'arrowUpNarrowWide', 'Crescente', 'menuitemradio') +
          it('desc', 'arrowDownWideNarrow', 'Decrescente', 'menuitemradio') +
          it('limpar', 'x', 'Remover ordenação', 'menuitem', ' hidden');
        if (!agrupada) {
          menu += '<div class="ucam-menu__sep" role="separator"></div>' +
            it('fixar-inicio', 'pin', 'Fixar à esquerda', 'menuitemradio') +
            it('fixar-fim', 'pin', 'Fixar à direita', 'menuitemradio') +
            '<div class="ucam-menu__sep" role="separator"></div>' +
            it('ocultar', 'eyeOff', 'Ocultar coluna', 'menuitem', k === 0 ? ' aria-disabled="true"' : '');
        }
        var gat = document.createElement('button');
        gat.type = 'button';
        gat.className = 'ucam-table__coluna';
        gat.id = id + '-gatilho';
        gat.setAttribute('data-menu', '');
        gat.setAttribute('aria-haspopup', 'menu');
        gat.setAttribute('aria-expanded', 'false');
        gat.setAttribute('aria-controls', id + '-menu');
        while (th.firstChild) gat.appendChild(th.firstChild);
        gat.insertAdjacentHTML('beforeend', ' <svg class="ic" aria-hidden="true"><use href="#i-chevronsUpDown"/></svg>');
        var caixa = document.createElement('div');
        caixa.className = 'ucam-menu ucam-menu--coluna';
        caixa.id = id + '-menu';
        caixa.setAttribute('role', 'menu');
        caixa.setAttribute('aria-labelledby', gat.id);
        caixa.hidden = true;
        caixa.innerHTML = menu;
        th.appendChild(gat);
        th.appendChild(caixa);
        if (!th.hasAttribute('aria-sort')) th.setAttribute('aria-sort', 'none');
      });
    });
  }

  var ordenarN = 0;
  function ordenarMontar() {
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-table-wrap > .ucam-table'), function (tabela) {
      var wrap = tabela.parentElement;
      if (wrap.querySelector('.ucam-table__ordenar') || !tabela.tHead) return;
      // Uma linha só não tem o que ordenar.
      if (!tabela.tBodies[0] || tabela.tBodies[0].rows.length < 2) return;
      var ths = colunasFolhas(tabela).filter(function (th) {
        return th.hasAttribute('aria-sort') && th.querySelector('.ucam-table__coluna');
      });
      if (!ths.length) return;
      colunasCarimbar(tabela);
      var id = 'ucam-ordenar-' + (++ordenarN);
      var caixa = document.createElement('div');
      caixa.className = 'ucam-table__ordenar';
      var rot = document.createElement('label');
      rot.className = 'ucam-table__ordenar-rotulo';
      rot.setAttribute('for', id);
      rot.textContent = 'Ordenar por';
      var sel = document.createElement('select');
      sel.className = 'ucam-select';
      sel.id = id;
      sel.setAttribute('data-sem-toast', '');
      var padrao = document.createElement('option');
      padrao.value = '';
      padrao.textContent = 'Ordem original';
      sel.appendChild(padrao);
      var atual = '';
      ths.forEach(function (th) {
        var nome = th.querySelector('.ucam-table__coluna').cloneNode(true);
        Array.prototype.forEach.call(nome.querySelectorAll('.ucam-sr-only, svg'), function (n) { n.remove(); });
        var texto = nome.textContent.split(String.fromCharCode(10)).join(' ').trim();
        [['asc', 'crescente'], ['desc', 'decrescente']].forEach(function (d) {
          var op = document.createElement('option');
          op.value = th.getAttribute('data-col') + '|' + d[0];
          op.textContent = texto + ', ' + d[1];
          sel.appendChild(op);
        });
        var s = th.getAttribute('aria-sort');
        if (s === 'ascending') atual = th.getAttribute('data-col') + '|asc';
        if (s === 'descending') atual = th.getAttribute('data-col') + '|desc';
      });
      sel.value = atual;
      caixa.appendChild(rot);
      caixa.appendChild(sel);
      wrap.insertBefore(caixa, tabela);
    });
  }
  function colunasMontar() { expansorTodosMontar(); colunasMenuMontar(); ordenarMontar(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', colunasMontar); else colunasMontar();
  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('.ucam-table__ordenar select, .ucam-table__ordenar [data-listbox]');
    if (!sel) return;
    var tabela = sel.closest('.ucam-table-wrap').querySelector('.ucam-table');
    // Convertido em listbox, o valor vem de data-valor e o rótulo do gatilho.
    var valorOrd = sel.tagName === 'SELECT' ? sel.value : (sel.getAttribute('data-valor') || '');
    var textoOrd = sel.tagName === 'SELECT' ? sel.options[sel.selectedIndex].textContent : sel.textContent.trim();
    var partes = valorOrd.split('|');
    var ths = colunasFolhas(tabela);
    var th = null;
    for (var i = 0; i < ths.length; i++) if (ths[i].getAttribute('data-col') === (partes[0] || '')) th = ths[i];
    if (!th) th = Array.prototype.filter.call(ths, function (x) { return x.getAttribute('aria-sort') && x.getAttribute('aria-sort') !== 'none'; })[0];
    if (!th) return;
    colunaOrdenar(tabela, th, partes[1] || null);
    anuncia(valorOrd ? 'Ordenado por ' + textoOrd + '.' : 'Ordem original.', sel);
  });

  // Reordena as colunas e escreve o sticky. Peso: selecao 0, fixa no inicio
  // 1, o resto 2 na ordem original, fixa no fim 3, acoes 4.
  function colunasArranjar(tabela) {
    var cab = tabela.tHead && tabela.tHead.rows[0];
    if (!cab) return;
    var ths = Array.prototype.slice.call(cab.children);
    function peso(th) {
      if (th.classList.contains('th--selecao')) return 0;
      var f = th.getAttribute('data-fixa');
      if (f === 'inicio') return 1;
      if (f === 'fim') return 3;
      if (th.classList.contains('th--acoes')) return 4;
      return 2;
    }
    var ordem = ths.slice().sort(function (a, b) {
      return peso(a) - peso(b) || Number(a.getAttribute('data-col')) - Number(b.getAttribute('data-col'));
    });
    var temInicio = ths.some(function (th) { return th.getAttribute('data-fixa') === 'inicio'; });
    var temFim = ths.some(function (th) { return th.getAttribute('data-fixa') === 'fim'; });
    var chaves = ordem.map(function (th) { return th.getAttribute('data-col'); });
    Array.prototype.forEach.call(tabela.rows, function (tr) {
      if (tr.children.length !== ths.length) return;
      var por = {};
      Array.prototype.forEach.call(tr.children, function (c) { por[c.getAttribute('data-col')] = c; });
      chaves.forEach(function (k) { if (por[k]) tr.appendChild(por[k]); });
    });
    // O bloco fixo de cada lado: a selecao gruda junto com a fixa do inicio,
    // e as acoes junto com a do fim.
    var lados = ordem.map(function (th) {
      var p = peso(th);
      return p <= 1 && temInicio ? 'inicio' : p >= 3 && temFim ? 'fim' : null;
    });
    var ultimaInicio = lados.lastIndexOf('inicio');
    var primeiraFim = lados.indexOf('fim');
    var x = 0;
    var desloc = {};
    ordem.forEach(function (th, i) {
      if (lados[i] === 'inicio') { desloc[i] = x; x += th.getBoundingClientRect().width; }
    });
    x = 0;
    for (var i = ordem.length - 1; i >= 0; i--) {
      if (lados[i] === 'fim') { desloc[i] = x; x += ordem[i].getBoundingClientRect().width; }
    }
    ordem.forEach(function (th, i) {
      Array.prototype.forEach.call(colunaCelulas(tabela, th), function (c) {
        c.classList.toggle('ucam-col--fixa-inicio', lados[i] === 'inicio');
        c.classList.toggle('ucam-col--fixa-fim', lados[i] === 'fim');
        c.classList.toggle('ucam-col--borda-inicio', i === ultimaInicio);
        c.classList.toggle('ucam-col--borda-fim', i === primeiraFim);
        if (lados[i]) c.style.setProperty('--ucam-col-x', desloc[i] + 'px');
        else c.style.removeProperty('--ucam-col-x');
      });
    });
  }

  function colunaFixar(tabela, th, lado) {
    // Uma fixa por lado: fixar outra do mesmo lado solta a anterior.
    Array.prototype.forEach.call(th.parentElement.children, function (o) {
      if (lado && o !== th && o.getAttribute('data-fixa') === lado) {
        o.removeAttribute('data-fixa');
        colunaMarcar(o, 'fixar-inicio', false);
        colunaMarcar(o, 'fixar-fim', false);
      }
    });
    if (lado) th.setAttribute('data-fixa', lado); else th.removeAttribute('data-fixa');
    colunaMarcar(th, 'fixar-inicio', lado === 'inicio');
    colunaMarcar(th, 'fixar-fim', lado === 'fim');
    colunasArranjar(tabela);
  }

  function colunaBarraOcultas(tabela) {
    var alvo = tabela.closest('.ucam-table-wrap') || tabela;
    var n = tabela.tHead.querySelectorAll('th[hidden]').length;
    var barra = alvo.previousElementSibling;
    if (!barra || !barra.classList.contains('ucam-table__ocultas')) {
      if (!n) return null;
      barra = document.createElement('div');
      barra.className = 'ucam-table__ocultas';
      alvo.parentNode.insertBefore(barra, alvo);
    }
    if (!n) { barra.remove(); return null; }
    barra.innerHTML = '<span role="status"></span><button type="button" class="ucam-btn ucam-btn--ghost ucam-btn--sm" data-coluna-reexibir>Mostrar</button>';
    barra.querySelector('span').textContent = plural(n, 'coluna oculta', 'colunas ocultas');
    return barra.querySelector('button');
  }

  // Devolve o elemento que deve receber o foco, quando nao for o gatilho.
  function colunaAgir(tabela, th, acao, marcado) {
    colunasCarimbar(tabela);
    if (acao === 'asc' || acao === 'desc') { colunaOrdenar(tabela, th, marcado ? null : acao); return null; }
    if (acao === 'limpar') { colunaOrdenar(tabela, th, null); return null; }
    if (acao === 'fixar-inicio' || acao === 'fixar-fim') {
      colunaFixar(tabela, th, marcado ? null : acao === 'fixar-inicio' ? 'inicio' : 'fim');
      return null;
    }
    if (acao === 'ocultar') {
      if (th.getAttribute('data-fixa')) colunaFixar(tabela, th, null);
      Array.prototype.forEach.call(colunaCelulas(tabela, th), function (c) { c.hidden = true; });
      colunasArranjar(tabela);
      return colunaBarraOcultas(tabela);
    }
    return null;
  }

  /* O X DO ALERTA. O contrato do alert tem a prop dismissible e a folha desenha o
   * botão; no Trilho A nada o dispensava. Não é ação de tela — é comportamento
   * do componente —, então quem identifica é a CLASSE, e vale em qualquer tela
   * sem precisar de data-acao repetido em cada aviso.
   *
   * O foco não pode sumir com o elemento: ele vai para o título da região, que
   * recebe tabindex -1 só para poder recebê-lo — a mesma saída que o diálogo
   * usa quando a linha que o abriu deixou de existir. */
  document.addEventListener('click', function (e) {
    var x = e.target.closest && e.target.closest('.ucam-alert__fechar');
    if (!x) return;
    var alerta = x.closest('.ucam-alert');
    if (!alerta) return;
    var tinhaFoco = alerta.contains(document.activeElement);
    var regiao = alerta.closest('section, .ucam-corpo, main') || document.body;
    alerta.remove();
    if (tinhaFoco) {
      var titulo = regiao.querySelector('.ucam-viewbar__titulo, .ucam-section__title, h1, h2, h3');
      if (titulo) { titulo.setAttribute('tabindex', '-1'); titulo.focus(); }
    }
  });

  // --- ações da tela (data-acao) ---------------------------------------------
  var NL = String.fromCharCode(10);

  function eco(el) {
    if (!el) return;
    el.removeAttribute('data-eco');
    void el.offsetWidth;
    el.setAttribute('data-eco', 'true');
    setTimeout(function () { el.removeAttribute('data-eco'); }, 1700);
  }

${FN_ANUNCIA}

  /**
   * O AVISO DA AÇÃO: um .ucam-alert de verdade na região, e só quando a
   * confirmação carrega informação que a pessoa vai precisar DEPOIS (contrato
   * alert.json). Não flutua, não some sozinho e não é toast — toast está fora
   * do catálogo por decisão, e a razão é esta: mensagem que some não pode
   * carregar informação necessária.
   *
   * Um por região: o segundo substitui o primeiro, porque dois alertas
   * empilhados não são lidos. Vai DEPOIS do cabeçalho da seção — o aviso é do
   * conteúdo, não do título.
   *
   * Sem role=status: quem fala é a região de anúncio, que já existe e já
   * recebeu a mesma frase. Dois anúncios da mesma coisa é pior que um.
   */
  function avisa(texto, de, tom) {
    var regiao =
      (de.closest && de.closest('section')) ||
      (de.closest('.ucam-shell') || document).querySelector('.ucam-corpo') ||
      document.querySelector('main');
    if (!regiao) return;
    var anterior = regiao.querySelector('[data-aviso-da-acao]');
    if (anterior) anterior.remove();
    var icone = tom === 'warning' ? 'triangleAlert' : tom === 'info' ? 'info' : 'circleCheck';
    var el = document.createElement('div');
    el.className = 'ucam-alert ucam-alert--' + (tom || 'success');
    el.setAttribute('data-aviso-da-acao', '');
    el.innerHTML =
      '<svg class="ic" aria-hidden="true"><use href="#i-' + icone + '"/></svg>' +
      '<div class="ucam-alert__corpo"></div>' +
      '<button class="ucam-alert__fechar" type="button" aria-label="Fechar aviso">' +
      '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button>';
    el.querySelector('.ucam-alert__corpo').textContent = texto;
    var cabeca = regiao.querySelector(':scope > .ucam-section__cabeca, :scope > .ucam-cluster');
    if (cabeca) cabeca.insertAdjacentElement('afterend', el);
    else regiao.insertBefore(el, regiao.firstChild);
    return eco(el);
  }

  /**
   * O erro PERTENCE AO CAMPO (contrato field.json): aria-invalid no controle,
   * a frase em .ucam-field__error com role=alert, e o id dela na FRENTE do
   * aria-describedby — o apoio continua descrito, depois do erro.
   *
   * Antes daqui, a resposta vazia só chamava focus() no campo: o envio era
   * recusado em silêncio, que é o defeito que o design system combate no
   * legado. Nada dizia por que não foi.
   */
  /* O ERRO MORA COM A DICA (30/11/2026). Na grade de formulário o campo é
   * subgrade de TRÊS faixas da grade-mãe (rótulo, controle, dica), e subgrade
   * não cria faixa: o erro, quarto filho, caía na mesma faixa da dica e era
   * pintado por cima dela ("Preencha este campo" sobre "Procura pelo nome na
   * base da unidade escolhida", Integrante do setor). Com dica, os dois
   * entram num bloco só (.ucam-field__apoio), que ocupa a terceira faixa:
   * a dica fica, porque costuma dizer COMO preencher, e o erro vem logo
   * abaixo. Sem dica, o erro é a terceira faixa sozinho, como sempre foi. */
  function poeErro(casca, caixa) {
    var apoio = casca.querySelector(':scope > .ucam-field__apoio');
    var dica = !apoio && casca.querySelector(':scope > .ucam-field__hint');
    if (dica) {
      apoio = document.createElement('div');
      apoio.className = 'ucam-field__apoio';
      casca.insertBefore(apoio, dica);
      apoio.appendChild(dica);
    }
    (apoio || casca).appendChild(caixa);
  }

  function erroDeCampo(campo, frase) {
    if (!campo.id) campo.id = 'campo-' + Math.random().toString(36).slice(2, 8);
    var id = campo.id + '-erro';
    var caixa = document.getElementById(id);
    if (!caixa) {
      caixa = document.createElement('p');
      caixa.className = 'ucam-field__error';
      caixa.id = id;
      caixa.setAttribute('role', 'alert');
      caixa.setAttribute('data-erro-do-script', '');
      var casca = campo.closest('.ucam-field') || campo.parentElement;
      poeErro(casca, caixa);
    }
    // role=alert anuncia sozinho ao entrar; não passa pela região viva, para
    // a mesma frase não ser dita duas vezes.
    caixa.textContent = frase;
    campo.setAttribute('aria-invalid', 'true');
    var resto = (campo.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== id; });
    campo.setAttribute('aria-describedby', [id].concat(resto).join(' '));
    campo.focus();
  }

  // Os outros scripts da tela não enxergam esta função (cada um é uma
  // clausura): o diálogo de escolha precisa dela para recusar antes de abrir.
  window.ucamErroDeCampo = erroDeCampo;
  window.ucamPoeErro = poeErro;

  /** Tira o erro que ESTE script pôs — nunca um que a tela declarou. */
  function semErroDeCampo(campo) {
    var id = campo.id + '-erro';
    var caixa = document.getElementById(id);
    if (!caixa || !caixa.hasAttribute('data-erro-do-script')) return;
    caixa.remove();
    campo.removeAttribute('aria-invalid');
    var resto = (campo.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== id; });
    if (resto.length) campo.setAttribute('aria-describedby', resto.join(' '));
    else campo.removeAttribute('aria-describedby');
  }

  // Digitou, o erro sai: o campo deixa de estar errado no instante em que
  // deixa de estar vazio, e manter a mensagem seria mentir sobre o estado.
  document.addEventListener('input', function (e) {
    var alvo = e.target;
    if (!alvo || !alvo.getAttribute || alvo.getAttribute('aria-invalid') !== 'true') return;
    semErroDeCampo(alvo);
    resumoSemCampo(alvo);
    // A recusa de acesso vale pelos DOIS campos: basta mexer em um para a
    // mensagem deixar de valer, e deixá-la na tela seria dizer que o novo
    // valor também está errado antes de tentar.
    var form = alvo.closest('form');
    var recusa = form && form.querySelector('[data-alerta-acesso]');
    if (!recusa) return;
    recusa.remove();
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid="true"]'), function (c) {
      c.removeAttribute('aria-invalid');
    });
  });

  // Troca o rótulo de vez, mantendo o ícone: só o último nó de texto muda.
  function trocaRotulo(botao, texto) {
    var nos = Array.prototype.filter.call(botao.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    if (nos.length) nos[nos.length - 1].textContent = ' ' + texto;
    else botao.appendChild(document.createTextNode(texto));
  }

  /* A PROVA (06/10/2026). Responder é um radio, e radio não passa por agir():
   * o despacho de ações cancela o padrão do clique, e a alternativa não ficaria
   * marcada. Por isso a resposta é ouvida no change. O que a tela mostra é a
   * regra do vestibular: a resposta grava na hora, a bolha da questão atual
   * fica cheia, a contagem anda e o aviso de salvamento diz "Salvo". */
  function provaSalvou(raiz, quando) {
    var s = raiz.querySelector('.ucam-salvamento');
    if (!s) return;
    s.setAttribute('data-estado', 'salvo');
    var t = s.querySelector('[data-salvamento-texto]');
    if (t) t.textContent = 'Salvo' + (quando ? ' ' + quando : '');
  }
  document.addEventListener('change', function (e) {
    var radio = e.target.closest && e.target.closest('[data-prova] .ucam-choice-card input[type="radio"]');
    if (!radio) return;
    var prova = radio.closest('[data-prova]');
    var atual = prova.querySelector('.ucam-mapa__item[aria-current="true"]');
    if (atual && atual.getAttribute('data-estado') !== 'respondida') {
      atual.setAttribute('data-estado', 'respondida');
      atual.setAttribute('aria-label', (atual.getAttribute('aria-label') || '').replace('em branco', 'respondida'));
      var conta = prova.querySelector('[data-campo="respondidas"]');
      if (conta) conta.textContent = String(prova.querySelectorAll('button.ucam-mapa__item[data-estado="respondida"]').length);
    }
    provaSalvou(prova, 'agora');
  });
  document.addEventListener('input', function (e) {
    var area = e.target.closest && e.target.closest('[data-redacao]');
    if (!area) return;
    var raiz = area.closest('[data-prova]') || document;
    var n = (area.value.match(/\\S/g) || []).length;
    var min = Number(area.getAttribute('data-minimo') || 300);
    var contador = raiz.querySelector('[data-campo="caracteres"]');
    if (contador) contador.textContent = n.toLocaleString('pt-BR');
    var falta = raiz.querySelector('[data-campo="falta"]');
    if (falta) falta.textContent = n >= min ? 'Mínimo atingido. Você pode continuar escrevendo.' : 'Faltam ' + (min - n) + ' caracteres para o mínimo.';
    var entregar = raiz.querySelector('[data-exige-minimo]');
    if (entregar) { if (n >= min) entregar.removeAttribute('aria-disabled'); else entregar.setAttribute('aria-disabled', 'true'); }
    var bolha = raiz.querySelector('.ucam-mapa__item--largo');
    if (bolha) { if (n >= min) bolha.setAttribute('data-estado', 'respondida'); else bolha.removeAttribute('data-estado'); }
  });

  function rotuloTemporario(botao, texto) {
    if (botao.hasAttribute('data-rotulo-original')) return;
    botao.setAttribute('data-rotulo-original', botao.innerHTML);
    botao.textContent = texto;
    setTimeout(function () {
      botao.innerHTML = botao.getAttribute('data-rotulo-original');
      botao.removeAttribute('data-rotulo-original');
    }, 2000);
  }

  /**
   * A RECUSA DE ACESSO, no topo do formulário e ancorada a ele.
   *
   * Um alerta por região (contrato alert): o anterior sai antes de o novo
   * entrar. role=alert anuncia sozinho ao ser inserido — por isso a região
   * viva da tela fica de fora, para a mesma frase não sair duas vezes.
   *
   * Os dois campos ficam aria-invalid sem mensagem própria: a mensagem é uma
   * só e está no alerta. Marcar cada campo com "incorreto" diria que o
   * sistema sabe qual dos dois errou, e ele não sabe.
   */
  function acessoNegado(form, cpf, senha) {
    var velho = form.querySelector('[data-alerta-acesso]');
    if (velho) velho.remove();

    var alerta = document.createElement('div');
    alerta.className = 'ucam-alert ucam-alert--danger';
    alerta.setAttribute('role', 'alert');
    alerta.setAttribute('data-alerta-acesso', '');
    alerta.innerHTML =
      '<svg class="ic" aria-hidden="true"><use href="#i-circleAlert"/></svg>' +
      '<div class="ucam-alert__corpo"></div>';
    alerta.querySelector('.ucam-alert__corpo').textContent =
      'CPF ou senha incorretos. Confira os dois e tente de novo. Se esqueceu a senha, use "Esqueci minha senha" logo acima do campo.';
    form.insertBefore(alerta, form.firstElementChild);

    cpf.setAttribute('aria-invalid', 'true');
    senha.setAttribute('aria-invalid', 'true');
    // O foco volta ao primeiro campo, não ao alerta: quem vai corrigir precisa
    // digitar, e o role=alert já levou a mensagem a quem ouve.
    cpf.focus();
  }

  function hora() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  // O selo de SITUAÇÃO do registro: o primeiro selo, subindo a partir do
  // botão, cujo texto é uma situação — não o de prioridade nem o de modalidade.
  var SITUACOES = ['Em análise', 'Encaminhado', 'Concluído', 'Deferido', 'Indeferido', 'Aguardando', 'Aberto'];
  function seloSituacao(de) {
    for (var a = de; a && a !== document.body; a = a.parentElement) {
      var achado = Array.prototype.filter.call(a.querySelectorAll('.ucam-badge'), function (b) {
        return SITUACOES.some(function (s) { return b.textContent.trim() === s; });
      })[0];
      if (achado) return achado;
    }
    return null;
  }

  function mudarSelo(selo, texto, tom) {
    if (!selo) return;
    selo.className = 'ucam-badge ucam-badge--' + tom;
    selo.innerHTML = '<span class="ucam-badge__ponto" aria-hidden="true"></span>' + texto;
    eco(selo);
  }

  function evento(texto, icone) {
    var tl = document.querySelector('.ucam-timeline');
    if (!tl) return;
    var li = document.createElement('li');
    li.className = 'ucam-timeline__item';
    li.setAttribute('data-tipo', 'evento');
    li.innerHTML =
      '<span class="ucam-timeline__trilho" aria-hidden="true"><span class="ucam-timeline__no"><svg class="ic" aria-hidden="true"><use href="#i-' + icone + '"/></svg></span><span class="ucam-timeline__linha"></span></span>' +
      '<div class="ucam-timeline__conteudo"><p class="ucam-timeline__cabecalho"><span class="ucam-timeline__autor">Você</span><time class="ucam-timeline__tempo">agora</time></p><p class="ucam-timeline__corpo"></p></div>';
    li.querySelector('.ucam-timeline__corpo').textContent = texto;
    // Com corte por fase, o primeiro filho é o rótulo da fase atual: o item
    // novo entra logo abaixo dele, e não acima, fora da fase.
    var topo = tl.firstElementChild;
    if (topo && topo.classList.contains('ucam-timeline__grupo')) topo = topo.nextElementSibling;
    tl.insertBefore(li, topo);
    eco(li);
    return li;
  }

  // sep = ';' dá CSV com aspas (o Excel em pt-BR abre em colunas); sep = TAB
  // dá o que se cola numa planilha ou num e-mail (copiar-tabela). A linha de
  // detalhe aberta (tabela dentro da linha) fica de fora: ela é outra tabela.
  function csvDe(tabela, sep) {
    sep = sep || ';';
    var q = sep === ';'
      ? function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }
      : function (s) { return String(s); };
    return Array.prototype.filter.call(tabela.rows, function (tr) {
      return !tr.hidden && !tr.querySelector('table');
    }).map(function (tr) {
      return Array.prototype.filter.call(tr.cells, function (c) {
        return !c.hidden && !c.classList.contains('th--selecao') && !c.classList.contains('td--selecao') && !c.classList.contains('th--acoes') && !c.classList.contains('td--acoes');
      }).map(function (c) {
        var clone = c.cloneNode(true);
        Array.prototype.forEach.call(clone.querySelectorAll('.ucam-menu, .ucam-sr-only'), function (n) { n.remove(); });
        return q(clone.textContent.replace(/[ \\t\\r\\n]+/g, ' ').trim());
      }).join(sep);
    }).join(NL);
  }

  // O TILE DO ANEXO a partir de um File. O tamanho sai em pt-BR com uma casa
  // e piso de 1 KB, como pede o contrato: ninguém precisa saber de 312 bytes.
  function tamanhoBr(b) {
    if (b < 1024 * 1024) return Math.max(1, Math.round(b / 1024)) + ' KB';
    return (b / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';
  }

  /**
   * A REGRA do campo, lida do gatilho: data-accept e data-max-size. Fica no
   * markup, e não numa constante daqui, porque é a tela que declara o que
   * aceita — e é a mesma declaração que gera a frase de apoio.
   */
  function regraDoAnexo(botao) {
    var campo = botao.closest('fieldset, .ucam-field, .ucam-compositor') || botao.parentElement;
    var g = campo.querySelector('[data-accept], [data-max-size]') || botao;
    var aceita = (g.getAttribute('data-accept') || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean);
    var teto = Number(g.getAttribute('data-max-size') || 0) || null;
    return { aceita: aceita, teto: teto };
  }

  /* O ENVIO QUE EXIGE ARQUIVO. No diálogo de enviar documento, o primário
   * ([data-exige-anexo]) só vale com um arquivo aceito na lista do próprio
   * diálogo; sem ele, fica aria-disabled e o motivoScript diz por quê. Nada
   * sai no ato da escolha: escolher é escolher, enviar é o botão. */
  function exigeAnexo(dlg) {
    if (!dlg) return;
    // Todos os que exigem arquivo: o Enviar e o Verificar com IA (29/09/2026).
    var tem = !!dlg.querySelector('.ucam-anexos .ucam-anexo:not(.ucam-anexo--recusado)');
    Array.prototype.forEach.call(dlg.querySelectorAll('[data-exige-anexo]'), function (b) {
      if (tem) b.removeAttribute('aria-disabled');
      else b.setAttribute('aria-disabled', 'true');
    });
    // Arquivo trocado invalida a verificação feita no anterior.
    var ver = dlg.querySelector('[data-ia-resultado]');
    if (ver) { ver.hidden = true; ver.textContent = ''; }
  }

  function nomesDosFormatos(aceita) {
    var nomes = aceita.map(function (r) { return r.replace(/^\\./, '').toUpperCase(); });
    if (nomes.length < 2) return nomes[0] || '';
    return nomes.slice(0, -1).join(', ') + ' nem ' + nomes[nomes.length - 1];
  }

  /**
   * Por que o arquivo não entrou — ou null. O motivo é texto com o NÚMERO que
   * a pessoa precisa: "tem 14,2 MB — o limite é 10 MB", nunca "arquivo
   * inválido" (contrato file-field, conteudo.recusa).
   */
  function recusaDe(f, regra) {
    if (regra.teto && f.size > regra.teto) {
      return 'tem ' + tamanhoBr(f.size) + ' — o limite é ' + tamanhoBr(regra.teto).replace(',0 ', ' ');
    }
    if (!regra.aceita.length) return null;
    var nome = f.name.toLowerCase();
    var tipo = (f.type || '').toLowerCase();
    var serve = regra.aceita.some(function (r) {
      if (r.charAt(0) === '.') return nome.slice(-r.length) === r;
      if (r.slice(-2) === '/*') return tipo.indexOf(r.slice(0, -1)) === 0;
      return tipo === r;
    });
    return serve ? null : 'não é ' + nomesDosFormatos(regra.aceita);
  }

  function anexoTile(f, recusa) {
    var ext = (f.name.split('.').pop() || '').toUpperCase();
    var figura = recusa ? 'circleAlert' : /^(JPE?G|PNG|GIF|WEBP)$/.test(ext) ? 'image' : /^(PDF|DOCX?|ODT|TXT|RTF)$/.test(ext) ? 'fileText' : 'file';
    var li = document.createElement('li');
    li.className = recusa ? 'ucam-anexo ucam-anexo--recusado' : 'ucam-anexo';
    li.innerHTML =
      '<span class="ucam-anexo__figura" aria-hidden="true"><svg class="ic" aria-hidden="true"><use href="#i-' + figura + '"/></svg></span>' +
      '<span class="ucam-anexo__corpo"><span class="ucam-anexo__nome"></span><span class="ucam-anexo__apoio"></span></span>' +
      '<button class="ucam-btn ucam-btn--icon ucam-btn--ghost ucam-btn--sm ucam-anexo__acao" type="button" data-acao="remover-anexo"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button>';
    // Nome por textContent: o nome do arquivo é dado de quem anexou, e um
    // arquivo chamado <img onerror=...>.pdf não pode virar marcação.
    var nome = li.querySelector('.ucam-anexo__nome');
    nome.textContent = f.name;
    nome.title = f.name;
    // Recusado, o apoio é só o motivo: repetir formato e tamanho ao lado de
    // "tem 14,2 MB" seria dizer o mesmo número duas vezes.
    // Dois fatos, formato e tamanho; "anexado" o tile com o X já diz (anexo.json, conteudo.apoio).
    li.querySelector('.ucam-anexo__apoio').textContent = recusa || ((ext ? ext + ' · ' : '') + tamanhoBr(f.size));
    li.querySelector('.ucam-anexo__acao').setAttribute('aria-label', 'Remover anexo ' + f.name);
    return li;
  }

  function baixar(nome, conteudo) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([String.fromCharCode(0xFEFF) + conteudo], { type: 'text/csv;charset=utf-8' }));
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  function limparCampos(de) {
    var raiz = de.closest('form, .ucam-section, .ucam-card, .ucam-aside') || document;
    // Sobe até achar campos: o botão pode estar num rodapé de ações sem nenhum.
    while (raiz !== document && !raiz.querySelector('input, textarea, [data-listbox]')) {
      raiz = raiz.parentElement.closest('form, .ucam-section, .ucam-card, .ucam-corpo') || document;
    }
    Array.prototype.forEach.call(raiz.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea'), function (i) { i.value = ''; });
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-listbox]'), function (g) {
      var lb = document.getElementById(g.getAttribute('aria-controls'));
      var primeira = lb && lb.querySelector('.ucam-option');
      if (!primeira) return;
      lb.querySelectorAll('.ucam-option').forEach(function (o) { o.setAttribute('aria-selected', 'false'); });
      primeira.setAttribute('aria-selected', 'true');
      g.textContent = primeira.textContent;
    });
    var primeiro = raiz.querySelector('input:not([type=checkbox]):not([type=radio]), textarea, [data-listbox]');
    if (primeiro) primeiro.focus();
  }

  /* RESUMO DOS ERROS NO TOPO (30/11/2026, variante Seções da ADR-096). O
   * Salvar conferia só o campo do nome: um formulário de cinco seções com o
   * e-mail vazio na primeira seguia em frente. Agora todo obrigatório
   * visível é conferido. Um erro só: o foco vai ao campo, como sempre. Dois
   * ou mais: cada campo ganha o seu erro e, acima da primeira seção, um
   * resumo diz quantos faltam com um link para cada um. O foco vai ao
   * resumo, que se anuncia pelo título; os erros dos campos perdem o
   * role=alert para não falarem todos juntos (ficam no aria-describedby).
   * Ao corrigir, o item sai do resumo; sem itens, o resumo sai. */
  function faltando(raiz, extra) {
    var lista = Array.prototype.filter.call(raiz.querySelectorAll(
      'input[aria-required="true"], input[required], select[aria-required="true"], select[required], textarea[aria-required="true"], textarea[required]'
    ), function (c) {
      return c.type !== 'checkbox' && c.type !== 'radio' && c.type !== 'hidden' && !c.disabled && c.getClientRects().length > 0;
    });
    if (extra && 'value' in extra && extra.tagName !== 'BUTTON' && lista.indexOf(extra) < 0) lista.push(extra);
    return lista.filter(function (c) { return !String(c.value).trim(); }).sort(function (a, b) {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  }

  function rotuloDoCampo(c) {
    var l = c.id && document.querySelector('label[for="' + c.id + '"]');
    return l ? l.textContent.replace(/\\*/g, '').replace(/\\s+/g, ' ').trim() : (c.getAttribute('aria-label') || 'Campo');
  }

  function tituloDoResumo(n) {
    return n === 1 ? 'Falta 1 campo para salvar.' : 'Faltam ' + n + ' campos para salvar.';
  }

  function recusaEnvio(raiz, faltam) {
    var velho = document.querySelector('[data-resumo-erros]');
    if (velho) velho.remove();
    faltam.forEach(function (c) { erroDeCampo(c, 'Preencha este campo para salvar.'); });
    if (faltam.length === 1) return faltam[0].focus();
    faltam.forEach(function (c) {
      var e = document.getElementById(c.id + '-erro');
      if (e) e.removeAttribute('role');
    });
    var caixa = document.createElement('div');
    caixa.className = 'ucam-alert ucam-alert--danger ucam-resumo-erros';
    caixa.setAttribute('data-resumo-erros', '');
    caixa.setAttribute('role', 'group');
    caixa.setAttribute('aria-labelledby', 'resumo-erros-titulo');
    caixa.tabIndex = -1;
    caixa.innerHTML =
      '<svg class="ic" aria-hidden="true"><use href="#i-circleAlert"/></svg>' +
      '<div class="ucam-alert__corpo"><p class="ucam-alert__titulo" id="resumo-erros-titulo"></p><ul class="ucam-resumo-erros__lista"></ul></div>';
    caixa.querySelector('.ucam-alert__titulo').textContent = tituloDoResumo(faltam.length);
    var ul = caixa.querySelector('ul');
    faltam.forEach(function (c) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'ucam-link';
      a.href = '#' + c.id;
      a.textContent = rotuloDoCampo(c);
      li.appendChild(a);
      ul.appendChild(li);
    });
    caixa.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var alvo = document.getElementById(a.getAttribute('href').slice(1));
      if (!alvo) return;
      e.preventDefault();
      alvo.scrollIntoView({ block: 'center' });
      alvo.focus({ preventScroll: true });
    });
    var secao = raiz.querySelector('.ucam-section');
    if (secao) secao.parentNode.insertBefore(caixa, secao);
    else raiz.insertBefore(caixa, raiz.firstChild);
    caixa.focus();
  }

  function resumoSemCampo(campo) {
    var caixa = document.querySelector('[data-resumo-erros]');
    if (!caixa || !campo.id) return;
    var a = caixa.querySelector('a[href="#' + campo.id + '"]');
    if (a) a.closest('li').remove();
    var n = caixa.querySelectorAll('li').length;
    if (!n) return caixa.remove();
    caixa.querySelector('.ucam-alert__titulo').textContent = tituloDoResumo(n);
  }

  /* Leva ao registro criado (ver criadoScript): o nome vem de um campo ou,
   * quando é um dado já escolhido (a requerente, num cartão), do texto dele. */
  function vaiParaCriado(botao) {
    var campoNome = document.querySelector(botao.getAttribute('data-criado-nome') || '#__nenhum');
    var valorDe = function (c) { return !c ? '' : c.tagName === 'SELECT' ? ((c.options[c.selectedIndex] || {}).text || '') : ('value' in c && c.tagName !== 'BUTTON') ? c.value : c.textContent; };
    var nome = valorDe(campoNome).replace(/\\s+/g, ' ').trim();
    var raizForm = botao.closest('form') || botao.closest('.ucam-main') || document;
    // Todos os obrigatórios, não só o nome (variante Seções, ADR-096).
    var faltam = faltando(raizForm, campoNome);
    if (faltam.length) return recusaEnvio(raizForm, faltam);
    var campos = {};
    Array.prototype.forEach.call(raizForm.querySelectorAll('input[id], select[id], textarea[id], button[data-listbox][id]'), function (c) {
      if (c.type === 'checkbox' || c.type === 'radio' || c.type === 'hidden') return;
      var rot = raizForm.querySelector('label[for="' + c.id + '"]');
      if (!rot) return;
      var nomeRot = rot.textContent.replace(/\\*/g, '').replace(/\\s+/g, ' ').trim();
      var valor = valorDe(c).replace(/\\s+/g, ' ').trim();
      if (nomeRot && valor) campos[nomeRot] = valor;
    });
    var q = new URLSearchParams(location.search);
    q.set('criado', nome);
    var campoApoio = document.querySelector(botao.getAttribute('data-criado-apoio') || '#__nenhum');
    var apoio = valorDe(campoApoio).replace(/\\s+/g, ' ').trim();
    if (apoio) q.set('apoio', apoio);
    ['situacao', 'tom', 'alvo', 'msg'].forEach(function (k) {
      var v = botao.getAttribute('data-criado-' + k);
      if (v) q.set(k, v);
    });
    q.set('campos', JSON.stringify(campos));
    location.href = botao.getAttribute('data-destino') + '?' + q.toString();
  }

  /* Tira o item aberto da fila em que está e o põe em outra: data-aba muda,
   * o item some da aba atual, as contagens das duas abas e a da navegação
   * acompanham, e os marcadores viram o selo da nova situação. */
  function tiraDaFila(botao, destinoAba, rotulo, tom) {
    var inbox = botao.closest('.ucam-inbox');
    var li = inbox && inbox.querySelector('.ucam-list-item[aria-current="true"]');
    if (!li) return;
    var origem = li.getAttribute('data-aba');
    if (origem === destinoAba) return;
    // Continua ABERTO (aria-current): o detalhe dele vai junto para a aba nova.
    li.setAttribute('data-aba', destinoAba);
    li.hidden = true;
    Array.prototype.forEach.call(li.querySelectorAll('.ucam-list-item__indicador, .ucam-list-item__indicador + .ucam-sr-only'), function (n) { n.remove(); });
    var marc = li.querySelector('.ucam-list-item__marcadores');
    if (marc) marc.innerHTML = '<span class="ucam-badge ucam-badge--' + tom + '"><span class="ucam-badge__ponto" aria-hidden="true"></span>' + rotulo + '</span>';
    var conta = function (aba, d) {
      var tab = document.querySelector('.ucam-tabs__tab[data-valor="' + aba + '"]');
      var c = tab && tab.querySelector('.ucam-tabs__contagem');
      if (!c) return;
      var n = Math.max(0, (parseInt(c.textContent, 10) || 0) + d);
      c.textContent = String(n);
      var sr = tab.querySelector('.ucam-sr-only');
      if (sr) sr.textContent = ', ' + n + (n === 1 ? ' item' : ' itens');
    };
    conta(origem, -1);
    conta(destinoAba, +1);
    // O recorte das abas é pelo data-aba de cada peça (abasScript). O vazio da
    // aba de destino deixa de valer — ela tem item —; o detalhe aberto passa
    // a pertencer a ela; e o "nenhum requerimento aberto" passa à de origem.
    var tokensDe = function (el) { return (el.getAttribute('data-aba') || '').split(' ').filter(Boolean); };
    Array.prototype.forEach.call(inbox.querySelectorAll('.ucam-empty[data-aba]'), function (vazio) {
      var t = tokensDe(vazio).filter(function (x) { return x !== destinoAba; });
      if (t.length) vazio.setAttribute('data-aba', t.join(' ')); else vazio.remove();
    });
    var detalhe = botao.closest('.ucam-inbox__detalhe');
    if (detalhe) {
      detalhe.setAttribute('data-aba', destinoAba);
      Array.prototype.forEach.call(inbox.querySelectorAll('.ucam-inbox__detalhe[data-aba]'), function (d) {
        if (d === detalhe) return;
        var t = tokensDe(d).filter(function (x) { return x !== destinoAba; });
        if (t.indexOf(origem) < 0) t.push(origem);
        d.setAttribute('data-aba', t.join(' '));
      });
    }
    if (origem === 'aguardam') {
      var navC = document.querySelector('.ucam-nav__item[aria-current="page"] .ucam-nav__count');
      if (navC) navC.textContent = String(Math.max(0, (parseInt(navC.textContent, 10) || 0) - 1));
    }
  }

  function andarEtapa(botao, destino) {
    var passos = Array.prototype.slice.call(document.querySelectorAll('.ucam-stepper__passo'));
    if (!passos.length) return;
    var atual = passos.findIndex(function (p) { return p.classList.contains('ucam-stepper__passo--current'); });
    var j = destino === 'inicio' ? 0 : destino === 'voltar' ? Math.max(0, atual - 1) : Math.min(passos.length - 1, atual + 1);
    passos.forEach(function (p, k) {
      p.classList.toggle('ucam-stepper__passo--done', k < j);
      p.classList.toggle('ucam-stepper__passo--current', k === j);
      if (k === j) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current');
      var marcador = p.querySelector('.ucam-stepper__marcador');
      if (marcador) marcador.innerHTML = k < j ? '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>' : String(k + 1);
      var sr = p.querySelector('.ucam-sr-only');
      if (sr) sr.textContent = ', etapa ' + (k + 1) + ' de ' + passos.length + ', ' + (k < j ? 'concluída' : k === j ? 'atual' : 'pendente');
    });
    /* Na PRIMEIRA etapa não há para onde voltar, e um botão que não volta é
     * o controle morto que este design system combate. Ele fica no lugar —
     * some e volta seria a barra de ações pulando a cada etapa —, mas diz que
     * não age. */
    var voltar = document.querySelector('[data-acao="etapa-voltar"]');
    if (voltar) {
      if (j === 0) { voltar.setAttribute('aria-disabled', 'true'); voltar.setAttribute('title', 'Você está na primeira etapa'); }
      else { voltar.removeAttribute('aria-disabled'); voltar.removeAttribute('title'); }
    }

    var avancar = document.querySelector('[data-acao="etapa-continuar"], [data-acao="enviar"]');
    if (avancar) {
      var ultima = j === passos.length - 1;
      avancar.setAttribute('data-acao', ultima ? 'enviar' : 'etapa-continuar');
      avancar.innerHTML = (ultima ? 'Enviar requerimento' : 'Continuar para revisão') + ' <svg class="ic" aria-hidden="true"><use href="#i-' + (ultima ? 'send' : 'arrowRight') + '"/></svg>';
    }
    var aviso = document.querySelector('.ucam-alert__corpo');
    if (aviso) {
      aviso.textContent = j === passos.length - 1
        ? 'Revise os dados ao lado. Enviar cria o protocolo e avisa o setor responsável; depois disso o requerimento não pode ser editado.'
        : j === 0
          ? 'Etapa 1: confirme quem é o requerente. Trocar abre a busca por matrícula ou nome.'
          : 'Nada é enviado nesta etapa: a revisão vem a seguir. Depois de enviado, o requerimento não pode ser editado.';
    }
    // O nome da etapa sai do próprio passo, sem o sufixo sr-only que ele
    // carrega para o leitor de tela — senão a frase sairia "Requerente, etapa
    // 1 de 3, atual, etapa 1 de 3".
    var srAtual = passos[j].querySelector('.ucam-sr-only');
    var nomeEtapa = passos[j].textContent.replace(srAtual ? srAtual.textContent : '', '').replace(/^\\s*\\d+\\s*/, '').trim();
    anuncia('Etapa ' + (j + 1) + ' de ' + passos.length + ': ' + nomeEtapa + '.', botao);
    eco(passos[j]);
  }

  /* ISENÇÃO DE DISCIPLINAS (spec docs/superpowers/specs/2026-09-24-isencao-design.md).
   * Os totais da tabela de decisões ([data-decisoes]) e o registro na
   * atividade ([data-atividade]) são o que os tratadores abaixo compartilham. */
  function totaisIsencao(de) {
    var tabela = document.querySelector('[data-decisoes]');
    // Dois estados que a palavra "pendente" juntava: SEM DECISÃO é trabalho
    // da coordenação e barra o fechamento; AGUARDANDO DOCUMENTO depende do
    // candidato, não barra nada e troca a ação principal por "Enviar pedido".
    var t = { total: 0, isentas: 0, nao: 0, documento: 0, pendentes: 0, semDecisao: [], aguardam: [] };
    if (!tabela) return t;
    Array.prototype.forEach.call(tabela.querySelectorAll('tr[data-disciplina]'), function (tr) {
      t.total++;
      var v = tr.getAttribute('data-decidida');
      var nome = tr.getAttribute('data-disciplina');
      if (v === 'isentar') t.isentas++; else if (v === 'nao') t.nao++;
      else if (v === 'documento') { t.documento++; t.aguardam.push(nome); }
      else { t.pendentes++; t.semDecisao.push(nome); }
    });
    // Uma frase, não "A · B · C · D" (29/10/2026): o total, dois-pontos e só
    // as partes que existem — "0 isentas" ao lado da barra não diz nada.
    var partesTot = [
      t.isentas ? t.isentas + (t.isentas === 1 ? ' isenta' : ' isentas') : '',
      t.nao ? t.nao + (t.nao === 1 ? ' não isenta' : ' não isentas') : '',
      t.documento ? t.documento + ' aguardando documento' : '',
      t.pendentes ? t.pendentes + ' sem decisão' : '',
    ].filter(Boolean);
    var linhaTot = t.total + ' disciplinas: ' + partesTot.join(', ');
    // O resumo do rodapé da tabela e o eco dele no fecho do telefone
    // (.ucam-viewbar__resumo, aria-hidden: quem ouve já tem o de cima).
    Array.prototype.forEach.call(document.querySelectorAll('[data-totais], [data-totais-eco]'), function (alvo) { alvo.textContent = linhaTot; });
    // A META DO CABEÇALHO (08/10/2026, ADR-070): ao lado do selo, só o que a
    // situação deixa pendente — "8 sem decisão" —, e não curso · período · id,
    // que a ficha logo abaixo já diz. É o número que se lê de relance.
    var ecoPend = document.querySelector('[data-pendentes-eco]');
    if (ecoPend) ecoPend.textContent = t.pendentes ? t.pendentes + ' sem decisão' : t.documento ? t.documento + ' aguardando documento' : 'Todas decididas';
    // A meta é o botão que leva à próxima sem decisão; sem nenhuma, volta a
    // ser só o número (sem seta, sem alvo).
    paraIrFalta(!t.pendentes);
    // A BARRA das decisões, acima da tabela (06/10/2026): cada segmento e cada
    // número da legenda seguem a mesma conta do rodapé.
    var barraTot = document.querySelector('[data-totais-barra]');
    if (barraTot && t.total) {
      [['isentas', t.isentas], ['nao', t.nao], ['documento', t.documento], ['pendentes', t.pendentes]].forEach(function (par) {
        var seg = barraTot.querySelector('[data-parte="' + par[0] + '"]');
        if (seg) seg.style.setProperty('--ucam-progress-valor', (par[1] / t.total * 100).toFixed(1) + '%');
        var num = document.querySelector('[data-parte-n="' + par[0] + '"]');
        if (num) num.textContent = String(par[1]);
      });
      barraTot.setAttribute('aria-label', 'Decisões de ' + linhaTot);
    }
    var fim = document.querySelector('[data-acao="finalizar-analise"]');
    if (fim) {
      fim.setAttribute('data-pendentes', String(t.pendentes));
      fim.setAttribute('data-documento', String(t.documento));
      if (fim.getAttribute('aria-disabled') !== 'true') fim.textContent = t.documento ? 'Enviar pedido ao candidato' : 'Finalizar análise';
    }
    atualizaAplicar(tabela);
    return t;
  }
  /* A IA DIZ QUANTO VAI AJUDAR (28/09/2026: "clico em aplicar sugestões e
   * não parece acontecer nada"). O botão conta as disciplinas sem decisão
   * com sugestão firme — "Aplicar 7 sugestões" — e a conta acompanha cada
   * decisão; sem nenhuma, ele fica indisponível e diz por quê. */
  function firmesPendentes(tabela) {
    return Array.prototype.filter.call(tabela.querySelectorAll('tr[data-disciplina]'), function (tr) {
      var sug = tr.getAttribute('data-sugestao');
      return !tr.getAttribute('data-decidida') && (sug === 'isentar' || sug === 'nao');
    });
  }
  function atualizaAplicar(tabela) {
    var n = firmesPendentes(tabela).length;
    Array.prototype.forEach.call(document.querySelectorAll('[data-acao="aplicar-sugestoes"]'), function (b) {
      var rot = b.querySelector('[data-aplicar-rotulo]');
      if (n) {
        b.removeAttribute('aria-disabled'); b.removeAttribute('title');
        if (rot) rot.textContent = n === 1 ? 'Aplicar 1 sugestão' : 'Aplicar ' + n + ' sugestões';
      } else {
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('title', 'Nenhuma disciplina sem decisão com sugestão firme');
        if (rot) rot.textContent = 'Sugestões aplicadas';
      }
    });
  }
  // A nota embaixo do seletor: "Pela sugestão" quando foi o Aplicar que marcou.
  // A divergência não tem frase: a opção sugerida leva a marca (sparkles) e
  // se vê que a escolhida é outra.
  function notaDecisao(tr) {
    var grupo = tr.querySelector('[data-decisao]');
    if (!grupo) return;
    var v = tr.getAttribute('data-decidida'), sug = tr.getAttribute('data-sugestao');
    var texto = '';
    if (v && tr.hasAttribute('data-pela-sugestao')) texto = 'Pela sugestão';
    var nota = tr.querySelector('[data-nota-decisao]');
    if (!texto) { if (nota) nota.remove(); return; }
    if (!nota) {
      nota = document.createElement('span');
      nota.className = 'td--apoio';
      nota.setAttribute('data-nota-decisao', '');
      grupo.insertAdjacentElement('afterend', nota);
    }
    nota.textContent = texto;
  }
  /* QUAL FALTA, NA PRÓPRIA LINHA (28/09/2026). O aviso de "Falta 1 decisão"
   * nomeava a disciplina, mas a tabela não mostrava onde ela estava: com nove
   * linhas, a pessoa fechava o diálogo e procurava o nome no olho. Agora a
   * linha sem decisão recebe o erro como qualquer campo obrigatório (contrato
   * field.json): a frase em .ucam-field__error embaixo do seletor, aria-invalid
   * e o id dela na frente do aria-describedby. Decidir a linha apaga a marca.
   * Quem MARCA é marcaFalta, no confirmaScript (é lá que o aviso nasce);
   * quem apaga é esta, aqui junto do decidir. Scripts separados não se veem. */
  function limpaFalta(tr) {
    if (!tr.hasAttribute('data-falta')) return;
    tr.removeAttribute('data-falta');
    var grupo = tr.querySelector('[data-decisao]');
    if (!grupo) return;
    var id = grupo.id + '-erro', p = document.getElementById(id);
    if (p) p.remove();
    grupo.removeAttribute('aria-invalid');
    var resto = (grupo.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== id; });
    if (resto.length) grupo.setAttribute('aria-describedby', resto.join(' ')); else grupo.removeAttribute('aria-describedby');
  }
  function escapaHtml(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function registraAtividade(de, titulo, corpo, icone, tom) {
    var lista = document.querySelector('ol[data-atividade]');
    if (!lista) return;
    // O que a pessoa digitou (a observação) entra como texto: escapado.
    titulo = escapaHtml(titulo); corpo = corpo ? escapaHtml(corpo) : corpo;
    var li = document.createElement('li');
    li.className = 'ucam-timeline__item';
    li.setAttribute('data-tipo', 'evento');
    li.innerHTML = '<span class="ucam-timeline__trilho" aria-hidden="true"><span class="ucam-timeline__no ucam-timeline__no--' + tom + '"><svg class="ic" aria-hidden="true"><use href="#i-' + icone + '"/></svg></span><span class="ucam-timeline__linha"></span></span>' +
      '<div class="ucam-timeline__conteudo"><p class="ucam-timeline__cabecalho"><span class="ucam-timeline__autor">Você</span><span class="ucam-timeline__papel">Coordenação</span><time class="ucam-timeline__tempo">agora, ' + hora() + '</time></p>' +
      '<p class="ucam-timeline__corpo">' + titulo + '</p>' + (corpo ? '<p class="ucam-timeline__corpo ucam-timeline__corpo--mensagem">' + corpo + '</p>' : '') + '</div>';
    lista.insertBefore(li, lista.firstElementChild);
    // A lista pode morar num diálogo fechado (análise da isenção, 11/10/2026):
    // quem diz que entrou um registro é a contagem do gatilho, no cabeçalho.
    var conta = document.querySelector('[data-atividade-conta]');
    if (conta) {
      var total = lista.children.length;
      conta.textContent = total;
      var gatilho = conta.closest('button');
      if (gatilho) gatilho.setAttribute('aria-label', 'Atividade da solicitação, ' + total + ' registros');
    }
    eco(li);
  }
  // Prazo de envio do documento pedido pela coordenação: 15 dias corridos.
  // O número é decisão da secretaria (spec da isenção, decisão 11).
  function prazoIsencao() {
    var d = new Date(Date.now() + 15 * 864e5);
    return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
  }
  function juntaNomes(l) {
    return l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  }
  // Cada decisão vira selo fixo: o desenho da consulta de uma análise fechada.
  function fixaDecisoes() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-decisao]'), function (g) {
      var marcado = g.querySelector('button[aria-pressed="true"]');
      var v = marcado ? marcado.getAttribute('data-valor') : '';
      var tr = g.closest('tr');
      if (tr) tr.removeAttribute('data-falta');
      var erro = g.id && document.getElementById(g.id + '-erro');
      if (erro) erro.remove();
      var fixo = document.createElement('span');
      fixo.className = 'ucam-badge ucam-badge--' + (v === 'isentar' ? 'success' : v === 'nao' ? 'danger' : v === 'documento' ? 'warning' : 'neutral');
      fixo.innerHTML = '<span class="ucam-badge__ponto" aria-hidden="true"></span>';
      fixo.appendChild(document.createTextNode(v === 'isentar' ? 'Isenta' : v === 'nao' ? 'Não isenta' : v === 'documento' ? 'Aguardando documento' : 'Sem decisão'));
      g.replaceWith(fixo);
    });
  }
  // A DICA DA SEÇÃO ACOMPANHA O ESTADO: a frase que explicava o que fazer
  // ("aplique as sugestões… Finalizar envia") continuava lá depois do pedido
  // enviado, numa tela que já não deixava fazer nada. Quem tem outra frase
  // para o estado novo a traz em data-dica-<estado>.
  function trocaDicas(estado) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-dica-' + estado + ']'), function (p) {
      p.textContent = p.getAttribute('data-dica-' + estado);
    });
  }
  /* ONDE FALTA (14/10/2026: "quando falta uma decisão, mostre aonde está").
   * O "8 sem decisão" do cabeçalho dizia QUANTAS e não QUAIS: com 9 linhas e
   * o filtro de período, achar a que faltava era rolar e ler o seletor de
   * cada uma. A meta virou botão (data-acao="ir-falta"): cada clique leva à
   * PRÓXIMA sem decisão, na ordem da tabela, e volta à primeira no fim. Se o
   * filtro de período esconde a linha, ele volta a "Todos" — levar a uma
   * linha escondida era o defeito do "Ir para a primeira" do aviso, que agora
   * usa esta mesma função (window.ucamIrFalta). A linha pisca (eco) e o foco
   * vai para o seletor dela, que é onde a decisão se toma. */
  var ultimaFalta = null;
  function paraIrFalta(vazio) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-acao="ir-falta"]'), function (b) {
      if (vazio) { b.setAttribute('data-vazio', ''); b.setAttribute('aria-disabled', 'true'); }
      else { b.removeAttribute('data-vazio'); b.removeAttribute('aria-disabled'); }
      var dica = b.querySelector('.ucam-sr-only');
      if (dica) dica.hidden = !!vazio;
    });
  }
  function irFalta(de, primeira) {
    var tabela = document.querySelector('[data-decisoes]');
    if (!tabela) return null;
    var faltam = Array.prototype.filter.call(tabela.querySelectorAll('tr[data-disciplina]'), function (tr) {
      return !tr.getAttribute('data-decidida') && tr.querySelector('[data-decisao]');
    });
    if (!faltam.length) { ultimaFalta = null; return null; }
    var alvo = faltam[0];
    if (!primeira && ultimaFalta && ultimaFalta.isConnected) {
      alvo = faltam.filter(function (tr) {
        return ultimaFalta.compareDocumentPosition(tr) & Node.DOCUMENT_POSITION_FOLLOWING;
      })[0] || faltam[0];
    }
    ultimaFalta = alvo;
    var botaoF = alvo.querySelector('[data-decisao] button');
    function mostra() {
      alvo.scrollIntoView({ block: 'center' });
      if (botaoF) botaoF.focus({ preventScroll: true });
      eco(alvo);
      anuncia(alvo.getAttribute('data-disciplina') + ': sem decisão (' + (faltam.indexOf(alvo) + 1) + ' de ' + faltam.length + ').', de || botaoF);
    }
    // O filtro aplica num setTimeout 0 depois do clique (filtroScript): o
    // foco espera a linha voltar, senão cai num botão escondido e some.
    var todos = alvo.hidden && tabela.id ? document.querySelectorAll('[data-filtra][aria-controls="' + tabela.id + '"] button[data-valor=""][aria-pressed="false"]') : [];
    if (todos.length) {
      Array.prototype.forEach.call(todos, function (b) { b.click(); });
      setTimeout(mostra, 0);
    } else mostra();
    return alvo;
  }
  window.ucamIrFalta = irFalta;
  function seloIsencao(el, tom, texto) {
    if (!el) return;
    el.className = 'ucam-badge ucam-badge--' + tom;
    el.innerHTML = '<span class="ucam-badge__ponto" aria-hidden="true"></span>' + texto;
  }

  function agir(botao, qual) {
    if (qual === 'imprimir') return window.print();
    if (qual === 'ir-falta') {
      if (!irFalta(botao)) anuncia('Todas as disciplinas têm decisão.', botao);
      return;
    }

    /* NOTIFICAÇÕES LIDAS. O selo some, o nome acessível do sino passa a dizer
     * "nenhuma não lida", o título do painel perde a contagem — e o próprio
     * item se esconde, porque oferecer "marcar todas" sem nada para marcar é a
     * mesma promessa vazia que o sino sem lista era. O foco volta ao sino: o
     * item que some estava com ele, e foco perdido cai no começo do documento.
     */
    if (qual === 'marcar-lidas') {
      var caixa = botao.closest('.ucam-appbar__notificacoes') || document;
      var sino = caixa.querySelector('.ucam-appbar__lancador');
      var selo = caixa.querySelector('.ucam-appbar__selo');
      var leitura = sino && sino.querySelector('.ucam-sr-only');
      var quantas = leitura ? leitura.textContent.replace(/[^0-9]/g, '') : '';
      if (selo) selo.remove();
      if (leitura) leitura.textContent = ', nenhuma não lida';
      var tituloPainel = caixa.querySelector('[data-notificacoes-titulo]');
      if (tituloPainel) tituloPainel.textContent = 'Notificações';
      botao.hidden = true;
      if (sino) sino.focus();
      anuncia(
        quantas ? quantas + ' notificações marcadas como lidas.' : 'Notificações marcadas como lidas.',
        botao,
      );
      return;
    }

    // COPIAR A TABELA (19/11/2026, Inadimplência: "será q eu n quero
    // exportar ou imprimir, ou copiar essas infos?"): as linhas à vista, com
    // TAB entre as colunas, prontas para colar numa planilha ou num e-mail.
    if (qual === 'copiar-tabela') {
      var tb = (botao.closest('section') || document).querySelector('table.ucam-table');
      if (!tb) return;
      var texto = csvDe(tb, String.fromCharCode(9));
      var n = Math.max(0, texto.split(NL).length - 1);
      var pronto = function () { rotuloTemporario(botao, 'Copiado'); anuncia(n + (n === 1 ? ' linha copiada' : ' linhas copiadas') + ', com o cabeçalho. Cole numa planilha.', botao); };
      if (navigator.clipboard) navigator.clipboard.writeText(texto).then(pronto, pronto);
      else pronto();
      return;
    }

    if (qual === 'exportar') {
      // A tabela da SEÇÃO do botão, quando ele mora numa; senão a da tela.
      var tabela = (botao.closest('section') || botao.closest('.ucam-corpo, .ucam-main') || document).querySelector('table.ucam-table') || document.querySelector('table.ucam-table');
      if (!tabela) return;
      var titulo = (document.querySelector('.ucam-viewbar__titulo, h1') || {}).textContent || 'tabela';
      baixar(titulo.trim().toLowerCase().replace(/[^a-z0-9à-ú]+/gi, '-') + '.csv', csvDe(tabela));
      anuncia('Tabela exportada em CSV.', botao);
      return rotuloTemporario(botao, 'Exportado');
    }

    // ANEXAR monta a grade do Anexo (spec/components/anexo.json), e não mais
    // uma frase "Anexado: a.pdf, b.pdf". A frase dizia o nome e parava ali:
    // sem tamanho, sem formato, sem como tirar o arquivo errado.
    if (qual === 'anexar') {
      var entrada = document.createElement('input');
      entrada.type = 'file';
      // O SELETOR JÁ FILTRA o que a regra aceita (data-accept): no telefone
      // o seletor mostrava a galeria inteira para um campo que só leva PDF.
      // A validação depois da escolha continua — accept é sugestão ao
      // sistema, não garantia. data-unico: um arquivo por vez, e a nova
      // escolha substitui a anterior (o documento pedido é um só).
      var regraE = regraDoAnexo(botao);
      if (regraE.aceita.length) entrada.accept = regraE.aceita.map(function (x) { return x === '.pdf' ? '.pdf,application/pdf' : x; }).join(',');
      var unico = botao.hasAttribute('data-unico');
      entrada.multiple = !unico;
      entrada.addEventListener('change', function () {
        if (!entrada.files.length) return;
        // .ucam-compositor vem PRIMEIRO: dentro dele o ancestral mais próximo
        // seria a barra de ações, e a grade de anexos nasceria dentro da caixa
        // de escrever. Anexo é vizinho da caixa, não conteúdo dela.
        var lugar = botao.closest('.ucam-compositor, .ucam-cluster, .ucam-field, fieldset, .ucam-form-actions') || botao.parentElement;
        var grade = (botao.closest('fieldset') || lugar.parentElement).querySelector('ul.ucam-anexos[data-anexos]');
        if (!grade) {
          grade = document.createElement('ul');
          grade.className = 'ucam-anexos';
          grade.setAttribute('data-anexos', '');
          grade.setAttribute('aria-label', 'Arquivos anexados');
          lugar.insertAdjacentElement('afterend', grade);
        }
        // VALIDA antes de montar. O arquivo recusado entra na lista e FICA:
        // recusado que some do campo é o comportamento do parque hoje, e é a
        // razão de a pessoa tentar o mesmo arquivo três vezes.
        var regra = regraDoAnexo(botao);
        var entraram = 0;
        var recusas = [];
        if (unico) grade.textContent = '';
        Array.prototype.forEach.call(entrada.files, function (f) {
          var recusa = recusaDe(f, regra);
          if (recusa) recusas.push(f.name + ' ' + recusa + '.');
          else entraram++;
          grade.appendChild(anexoTile(f, recusa));
        });
        eco(grade.lastElementChild);
        var dito = [];
        // Um arquivo só: o anúncio diz o NOME. "Arquivo anexado" não distingue o
        // que entrou do que foi recusado, e quem ouve confere pelo nome (isenção,
        // acompanhamento do candidato, 25/09/2026). Vários: a contagem.
        var aceitos = Array.prototype.filter.call(entrada.files, function (f) { return !recusaDe(f, regra); });
        if (entraram === 1) dito.push('Anexado ' + aceitos[0].name + '.');
        else if (entraram) dito.push(entraram + ' arquivos anexados.');
        // Recusa é erro (tudo recusado) ou atenção (parte entrou): o toast
        // sai no tom, e não com o visto de sucesso.
        anuncia(dito.concat(recusas).join(' '), botao, recusas.length ? (entraram ? 'warning' : 'danger') : undefined);
        exigeAnexo(botao.closest('dialog'));
        // O foco vai para a primeira linha recusada: a recusa veio de escolha
        // por teclado, e quem escolheu precisa chegar ao motivo.
        if (recusas.length) {
          var primeira = grade.querySelector('.ucam-anexo--recusado');
          if (primeira) { primeira.setAttribute('tabindex', '-1'); primeira.focus(); }
        }
      });
      return entrada.click();
    }

    // Tirar da tela devolve o foco ao anexo seguinte, ou ao gatilho quando a
    // grade esvazia — nunca ao topo da página (contrato file-field, teclado).
    if (qual === 'remover-anexo') {
      var li = botao.closest('.ucam-anexo');
      var ul = li && li.parentElement;
      if (!li) return;
      var vizinho = li.nextElementSibling || li.previousElementSibling;
      var nomeAnexo = (li.querySelector('.ucam-anexo__nome') || {}).textContent || 'arquivo';
      var dlgR = ul && ul.closest('dialog');
      li.remove();
      exigeAnexo(dlgR);
      anuncia('Anexo ' + nomeAnexo.trim() + ' removido.', botao);
      if (vizinho) return vizinho.querySelector('button, a').focus();
      var dono = ul.closest('fieldset') || ul.parentElement;
      ul.remove();
      var gatilho = dono.querySelector('[data-acao="anexar"]');
      if (gatilho) gatilho.focus();
      return;
    }

    // Protótipo não tem arquivo para entregar: o tile responde, e é só.
    if (qual === 'baixar-anexo') {
      var tile = botao.closest('.ucam-anexo');
      var nomeArquivo = (tile && tile.querySelector('.ucam-anexo__nome') || botao).textContent.trim();
      anuncia('Baixando ' + nomeArquivo + '.', botao);
      return eco(tile);
    }

    if (qual === 'filtros') {
      var fileira = document.querySelector('.ucam-viewbar__fileira--filtros');
      if (!fileira) return;
      fileira.hidden = !fileira.hidden;
      botao.setAttribute('aria-expanded', String(!fileira.hidden));
      verboFiltros(botao, !fileira.hidden);
      return;
    }

    if (qual === 'remover-filtro' || qual === 'limpar-filtros') {
      var fila = document.querySelector('.ucam-viewbar__fileira--filtros');
      if (!fila) return;
      var chips = qual === 'remover-filtro' ? [botao.closest('.ucam-chip')] : Array.prototype.slice.call(fila.querySelectorAll('.ucam-chip'));
      chips.forEach(function (c) { if (c) c.remove(); });
      var n = fila.querySelectorAll('.ucam-chip').length;
      var cont = document.querySelector('[data-filtros-contagem]');
      if (cont) {
        var num = cont.querySelector('.ucam-viewbar__contagem');
        var sr = cont.querySelector('.ucam-sr-only');
        if (num) { num.textContent = String(n); num.hidden = n === 0; }
        if (sr) sr.textContent = n ? ', ' + n + (n === 1 ? ' aplicado' : ' aplicados') : ', nenhum aplicado';
      }
      anuncia(n ? n + (n === 1 ? ' filtro aplicado.' : ' filtros aplicados.') : 'Nenhum filtro aplicado.', botao);
      if (!n) {
        fila.hidden = true;
        if (cont) { cont.setAttribute('aria-expanded', 'false'); verboFiltros(cont, false); cont.focus(); }
      } else {
        var proximo = fila.querySelector('.ucam-chip button');
        if (proximo) proximo.focus();
      }
      return;
    }

    if ((qual === 'salvar' || qual === 'enviar') && botao.hasAttribute('data-criado-nome')) return vaiParaCriado(botao);
    if (qual === 'salvar' && botao.hasAttribute('data-destino')) return vaiParaCriado(botao);

    /* A FILA ANDA (25/09/2026: "ao finalizar uma ação, mude o estado das
     * coisas"). Concluir e encaminhar mudavam só o selo do detalhe: o item
     * seguia em "Aguardam você", a contagem ficava em 9 e "Concluídos" e
     * "Encaminhados" não recebiam nada. */
    if (qual === 'concluir' || qual === 'encaminhar' || qual === 'devolver') {
      var concluindo = qual === 'concluir';
      // DEVOLVER (14/10/2026, reescrita v3): "Responder" do Protocolo não fala
      // com o aluno; devolve o pedido ao setor que o encaminhou. Anda como o
      // encaminhar, com o verbo certo.
      var devolvendo = qual === 'devolver';
      // O DESTINO é escolhido no diálogo (data-abre-dialogo → data-escolha,
      // dialogoScript): "encaminhado ao setor responsável" mandava o pedido
      // para o setor onde ele já estava (revisão de 28/09/2026).
      var destino = botao.getAttribute('data-escolha');
      var paraOnde = destino ? ' a ' + destino : ' ao setor responsável';
      /* CONCLUIR É DEFERIR OU INDEFERIR (06/10/2026). No Protocolo real o
       * requerimento não fecha como "Concluído": fecha com um parecer, e o
       * texto do parecer é obrigatório. O resultado vem do diálogo (o mesmo
       * data-escolha do encaminhar) e o texto é o da resposta ao requerente,
       * que o diálogo já exigiu antes de abrir (data-exige-texto). */
      var parecer = concluindo ? (destino === 'Indeferido' ? 'Indeferido' : 'Deferido') : '';
      var tomParecer = parecer === 'Indeferido' ? 'danger' : 'success';
      var campoParecer = concluindo && document.querySelector(botao.getAttribute('data-exige-texto') || '#__nenhum');
      var textoParecer = campoParecer ? campoParecer.value.trim() : '';
      if (campoParecer) campoParecer.value = '';
      // Encaminhar não é situação no Protocolo (13/10/2026, reescrita v3: só
      // solicitado, em análise, deferido e indeferido): o selo fica como está.
      if (concluindo) mudarSelo(seloSituacao(botao), parecer, tomParecer);
      evento(concluindo ? 'Concluiu o requerimento como ' + parecer.toLowerCase() + (textoParecer ? ': ' + textoParecer : '') : devolvendo ? 'Respondeu e devolveu o requerimento' + paraOnde : 'Encaminhou o requerimento' + paraOnde, concluindo ? 'check' : devolvendo ? 'messageSquare' : 'send');
      tiraDaFila(botao, concluindo ? 'concluidos' : 'encaminhados', concluindo ? parecer : 'Em análise', concluindo ? tomParecer : 'info');
      anuncia(concluindo ? 'Requerimento ' + parecer.toLowerCase() + '. Ele saiu da Caixa de entrada e está em Concluídos.' : (devolvendo ? 'Resposta enviada e requerimento devolvido' : 'Requerimento encaminhado') + paraOnde + '. Ele saiu da Caixa de entrada e está em Encaminhados.', botao);
      if (concluindo) {
        // CONCLUÍDO PODE SER REABERTO (06/10/2026). Quem vê o requerimento em
        // Concluídos pode reabri-lo; na reescrita v3 (13/10/2026) sem
        // confirmação. O botão não morre: vira o verbo do próximo clique.
        botao.setAttribute('data-dialogo-concluir', botao.getAttribute('data-abre-dialogo') || '');
        botao.removeAttribute('data-abre-dialogo');
        botao.removeAttribute('data-escolha');
        botao.setAttribute('data-acao', 'reabrir-requerimento');
        botao.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-refreshCw"/></svg> Reabrir';
        return;
      }
      return rotuloTemporario(botao, devolvendo ? 'Respondido' : 'Encaminhado');
    }

    if (qual === 'reabrir-requerimento') {
      mudarSelo(seloSituacao(botao), 'Em análise', 'info');
      evento('Reabriu o requerimento', 'refreshCw');
      tiraDaFila(botao, 'aguardam', 'Em análise', 'info');
      var dialogoConcluir = botao.getAttribute('data-dialogo-concluir');
      if (dialogoConcluir) botao.setAttribute('data-abre-dialogo', dialogoConcluir);
      botao.removeAttribute('data-dialogo-concluir');
      botao.removeAttribute('data-confirmar');
      botao.setAttribute('data-acao', 'concluir');
      botao.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg> Concluir';
      anuncia('Requerimento reaberto. Ele voltou para a Caixa de entrada, em análise.', botao);
      return;
    }

    if (qual === 'responder') {
      var campo = (botao.closest('form') || document).querySelector('textarea');
      if (!campo) return;
      if (!campo.value.trim()) return erroDeCampo(campo, botao.getAttribute('data-exige-msg') || 'Escreva a resposta antes de enviar. Ela vai por e-mail e pelo portal, e não pode ser apagada depois.');
      semErroDeCampo(campo);
      /* OS DOIS LADOS DA CONVERSA (03/12/2026). O mesmo envio serve ao
       * atendente e ao aluno ("Meu requerimento"): as frases vêm do botão
       * (data-evento, data-toast) e o padrão é o do atendente. Os anexos
       * escolhidos ao lado da caixa vão DENTRO do item enviado — é a mensagem
       * que carrega os arquivos, e a caixa volta vazia para a próxima. */
      // data-evento="" vale: o aluno é o autor ("Você") e o item é a própria mensagem.
      var prefixo = botao.hasAttribute('data-evento') ? botao.getAttribute('data-evento') : 'Respondeu ao requerente: ';
      var itemNovo = evento(prefixo + campo.value.trim(), 'send');
      var gradeEnvio = (botao.closest('form') || document).querySelector('ul.ucam-anexos[data-anexos]');
      if (gradeEnvio) {
        Array.prototype.forEach.call(gradeEnvio.querySelectorAll('.ucam-anexo--recusado'), function (n) { n.remove(); });
        Array.prototype.forEach.call(gradeEnvio.querySelectorAll('[data-acao="remover-anexo"]'), function (n) { n.remove(); });
        gradeEnvio.removeAttribute('data-anexos');
        if (itemNovo && gradeEnvio.children.length) itemNovo.querySelector('.ucam-timeline__conteudo').appendChild(gradeEnvio);
        else gradeEnvio.remove();
      }
      // A situação anda junto (data-selo-novo="Texto|tom") e o pedido
      // respondido sai da tela ([data-some-ao-responder]).
      var seloNovo = (botao.getAttribute('data-selo-novo') || '').split('|');
      if (seloNovo[0]) mudarSelo(document.querySelector('[data-selo-situacao]'), seloNovo[0], seloNovo[1] || 'info');
      var metaNova = botao.getAttribute('data-meta-novo');
      var meta = metaNova && document.querySelector('[data-meta-estado]');
      if (meta) meta.textContent = metaNova;
      Array.prototype.forEach.call(document.querySelectorAll('[data-some-ao-responder]'), function (n) { n.hidden = true; });
      campo.value = '';
      anuncia(botao.getAttribute('data-toast') || 'Resposta enviada ao requerente. Ela entrou na atividade.', botao);
      return rotuloTemporario(botao, 'Resposta enviada');
    }

    // BLOQUEAR E DESBLOQUEAR o acesso de uma pessoa. O botão é o mesmo, e o
    // rótulo é o verbo do PRÓXIMO clique — a regra da estrela, do contrato
    // icon-button. O selo da linha é o eco: sem ele, a única prova de que o
    // bloqueio aconteceu seria o botão ter mudado de nome.
    if (qual === 'bloquear' || qual === 'desbloquear') {
      // Na página da pessoa o botão mora no menu da barra de visão, e não
      // numa linha: o selo é o do cabeçalho e o nome é o título.
      var linha = botao.closest('tr') || botao.closest('.ucam-viewbar');
      var bloquear = qual === 'bloquear';
      var quem = (botao.getAttribute('aria-label') || '').replace(/^(Bloquear o acesso de|Desbloquear)\\s*/, '');
      var tituloPessoa = !quem && linha && linha.querySelector('.ucam-viewbar__titulo');
      if (tituloPessoa) quem = tituloPessoa.textContent.trim();
      var seloConta = linha && Array.prototype.filter.call(linha.querySelectorAll('.ucam-badge'), function (b) {
        return /Ativo|Bloqueado|Aguardando/.test(b.textContent);
      })[0];
      if (seloConta) {
        // O MOTIVO vai DENTRO do selo, numa linha (13/10/2026): "Bloqueado"
        // sozinho manda perguntar por quê, e o apoio embaixo do selo é o
        // arranjo de duas linhas que a listagem deixou de ter. Só na célula:
        // na barra de visão o selo diz a situação e mais nada.
        var celulaConta = seloConta.closest('td, th');
        mudarSelo(seloConta, bloquear ? 'Bloqueado' : 'Ativo', bloquear ? 'danger' : 'success');
        var apoio = celulaConta && celulaConta.querySelector('.ucam-card__apoio');
        if (apoio) apoio.remove();
      }
      botao.setAttribute('data-acao', bloquear ? 'desbloquear' : 'bloquear');
      // Item de menu tem rótulo visível: troca o texto, e não o nome acessível.
      var rotuloItem = botao.classList.contains('ucam-menu__item') && botao.querySelector('span');
      if (rotuloItem) rotuloItem.textContent = bloquear ? 'Desbloquear acesso' : 'Bloquear acesso';
      else botao.setAttribute('aria-label', (bloquear ? 'Desbloquear ' : 'Bloquear o acesso de ') + quem);
      var usoConta = botao.querySelector('use');
      if (usoConta) usoConta.setAttribute('href', bloquear ? '#i-refreshCw' : '#i-lock');
      evento((bloquear ? 'Bloqueou ' : 'Desbloqueou ') + quem, bloquear ? 'lock' : 'refreshCw');
      anuncia('Acesso de ' + quem + (bloquear ? ' bloqueado.' : ' desbloqueado.'), botao);
      return eco((linha && linha.matches('tr') ? linha : seloConta) || botao);
    }

    // SAIR DO GRUPO tira a linha, e com ela o botão que foi clicado. Quem
    // devolve o foco é o confirmaScript, pela regra do contrato dialog: some o
    // gatilho, o foco vai para o cabeçalho da região.
    if (qual === 'sair-grupo') {
      var linhaGrupo = botao.closest('tr');
      if (!linhaGrupo) return;
      var tabelaGrupo = linhaGrupo.closest('table');
      var grupo = (botao.getAttribute('aria-label') || '').replace(/^.*\\bdo grupo\\s*/, '');
      linhaGrupo.remove();
      // Em Grupo × Usuários a contagem de integrantes do cabeçalho anda junto.
      var contaGrupo = tabelaGrupo && tabelaGrupo.hasAttribute('data-integrantes') && document.querySelector('[data-campo="integrantes"]');
      if (contaGrupo) contaGrupo.textContent = String(Math.max(0, parseInt(contaGrupo.textContent, 10) - 1));
      var resumo = tabelaGrupo && tabelaGrupo.closest('section') && tabelaGrupo.closest('section').querySelector('.ucam-section__hint');
      if (resumo) resumo.textContent = 'Saiu de ' + grupo + ' agora. Os menus que vinham só desse grupo deixam de valer no próximo acesso.';
      evento('Tirou do grupo ' + grupo, 'users');
      anuncia('Saiu do grupo ' + grupo + '. Os menus que vinham só desse grupo deixam de valer no próximo acesso.', tabelaGrupo);
      return eco(tabelaGrupo || document.body);
    }

    // ADICIONAR A GRUPO. O nome do grupo vem do diálogo de escolha, em
    // data-escolha (ver dialogoScript). A linha nasce igual às que já estão
    // lá — inclusive com o botão de sair, que é o desfazer desta ação.
    if (qual === 'adicionar-grupo') {
      var grupoNovo = botao.getAttribute('data-escolha');
      var secaoGrupos = botao.closest('section');
      var tabelaGrupos = secaoGrupos && secaoGrupos.querySelector('table');
      if (!grupoNovo || !tabelaGrupos) return;
      var jaTem = Array.prototype.some.call(tabelaGrupos.tBodies[0].rows, function (tr) {
        return tr.cells[0].textContent.indexOf(grupoNovo) === 0;
      });
      if (jaTem) return rotuloTemporario(botao, 'Já está no grupo');
      var pessoa = (document.querySelector('.ucam-page-header__titulo, .ucam-viewbar__titulo') || {}).textContent || 'a pessoa';
      var tr2 = document.createElement('tr');
      tr2.innerHTML =
        '<td><a class="ucam-card__titulo ucam-link" href="gerencial-grupo-menu.html" data-fluxo="a"></a>' +
        '<span class="ucam-card__apoio">Adicionado agora · os menus valem no próximo acesso</span></td>' +
        '<td class="td--num">—</td><td class="td--num">—</td>' +
        '<td style="white-space:nowrap">hoje</td>' +
        '<td class="td--acoes"><button class="ucam-btn ucam-btn--icon ucam-btn--ghost" type="button" data-fluxo="c" data-acao="sair-grupo" data-confirmar>' +
        '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button></td>';
      tr2.querySelector('a').textContent = grupoNovo;
      tr2.querySelector('button').setAttribute('aria-label', 'Tirar ' + pessoa.trim() + ' do grupo ' + grupoNovo);
      tabelaGrupos.tBodies[0].appendChild(tr2);
      evento('Adicionou ao grupo ' + grupoNovo, 'users');
      return eco(tr2);
    }

    // ADICIONAR INTEGRANTE a um grupo (06/10/2026, Grupo × Usuários). É o
    // adicionar-grupo visto do outro lado: a pessoa vem do diálogo de escolha
    // (data-escolha) e a linha nasce no topo, igual às que já estão lá, com o
    // botão de tirar, que é o desfazer. A contagem do cabeçalho anda junto.
    // ADICIONAR LINHA A PARTIR DE UM DIÁLOGO (06/10/2026). No Protocolo real
    // a natureza não tem prazo nem nível: quem tem é o TIPO de natureza, uma
    // lista dentro do cadastro dela. Cada campo do diálogo diz em que parte
    // da linha entra (data-para → data-c), e o que mostrar quando vem vazio.
    /* A LINHA QUE O DIÁLOGO ESCREVE, para criar e para editar (ADR-096,
     * variante Cadastro de apoio). Cada campo diz em que parte da linha entra
     * (data-para → data-c). Data em <time> leva o datetime junto, e a célula
     * com data-dia-de="data" recebe o dia da semana calculado: o dia é
     * derivado, ninguém digita. Devolve o nome, que é a chave da linha. */
    function linhaDoDialogo(dlg, tr, limpa) {
      var nome = '';
      Array.prototype.forEach.call(dlg.querySelectorAll('[data-para]'), function (campo) {
        var alvoLinha = tr.querySelector('[data-c="' + campo.getAttribute('data-para') + '"]');
        if (!alvoLinha) return;
        var caixas = campo.querySelectorAll('input[type="checkbox"]');
        var selLinha = campo.querySelector('select');
        var gatLinha = campo.querySelector('[data-listbox]');
        var txtLinha = campo.querySelector('input:not([type="checkbox"]), textarea');
        var v = '';
        if (caixas.length) {
          v = Array.prototype.filter.call(caixas, function (c) { return c.checked; }).map(function (c) {
            return c.closest('label').textContent.trim();
          }).join(', ');
        } else if (selLinha) v = selLinha.options[selLinha.selectedIndex].text;
        else if (gatLinha) v = gatLinha.textContent.trim();
        else if (txtLinha) { v = txtLinha.value.trim(); if (limpa && txtLinha.type !== 'number') txtLinha.value = ''; }
        if (campo.getAttribute('data-para') === 'nome') nome = v;
        if (!v) v = campo.getAttribute('data-vazio') || '—';
        else v = (campo.getAttribute('data-prefixo') || '') + v + (v === '1' && campo.hasAttribute('data-sufixo-um') ? campo.getAttribute('data-sufixo-um') : campo.getAttribute('data-sufixo') || '');
        alvoLinha.textContent = v;
        var partes = v.split('/');
        if (alvoLinha.tagName === 'TIME' && partes.length === 3) {
          alvoLinha.setAttribute('datetime', partes[2] + '-' + partes[1] + '-' + partes[0]);
        }
      });
      Array.prototype.forEach.call(tr.querySelectorAll('[data-dia-de]'), function (cel) {
        var fonte = tr.querySelector('[data-c="' + cel.getAttribute('data-dia-de') + '"]');
        var p = fonte ? fonte.textContent.trim().split('/') : [];
        var d = p.length === 3 ? new Date(+p[2], +p[1] - 1, +p[0]) : null;
        if (d && !isNaN(d)) cel.textContent = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'][d.getDay()];
      });
      return nome;
    }

    /* EDITAR A LINHA NO DIÁLOGO: o dialogoScript abriu o diálogo preenchido
     * com o que a linha mostra; confirmado, a linha muda no lugar. */
    if (qual === 'editar-linha') {
      var dlgEd = document.getElementById(botao.getAttribute('data-abre-dialogo') || '');
      var trEd = botao.closest('tr');
      if (!dlgEd || !trEd) return;
      var antesEd = (trEd.querySelector('[data-c="nome"]') || botao).textContent.trim();
      var nomeEd = linhaDoDialogo(dlgEd, trEd, false);
      if (!nomeEd) return;
      Array.prototype.forEach.call(trEd.querySelectorAll('[data-rotulo-linha]'), function (b) {
        b.setAttribute('aria-label', b.getAttribute('data-rotulo-linha').replace('{nome}', nomeEd));
      });
      anuncia((nomeEd === antesEd ? nomeEd : antesEd + ' agora é ' + nomeEd) + '. Alterações salvas.', botao);
      return eco(trEd);
    }

    if (qual === 'adicionar-linha') {
      var tabLinha = document.querySelector(botao.getAttribute('data-tabela') || '#__nenhum');
      var dlgLinha = document.getElementById(botao.getAttribute('data-abre-dialogo') || '');
      if (!tabLinha || !dlgLinha || !tabLinha.tBodies[0].rows.length) return;
      var trLinha = tabLinha.tBodies[0].rows[0].cloneNode(true);
      trLinha.removeAttribute('data-eco');
      // A molde pode estar escondida pelo recorte; a linha nova nasce à vista.
      trLinha.hidden = false;
      trLinha.removeAttribute('data-filtrado-fora');
      var nomeLinha = linhaDoDialogo(dlgLinha, trLinha, true);
      if (!nomeLinha) return rotuloTemporario(botao, 'Faltou o nome');
      var repetida = Array.prototype.some.call(tabLinha.tBodies[0].rows, function (tr) {
        var n = tr.querySelector('[data-c="nome"]');
        return n && n.textContent.trim() === nomeLinha;
      });
      if (repetida && botao.hasAttribute('data-linha-unica')) return rotuloTemporario(botao, botao.getAttribute('data-linha-unica'));
      Array.prototype.forEach.call(trLinha.querySelectorAll('[data-rotulo-linha]'), function (b) {
        b.setAttribute('aria-label', b.getAttribute('data-rotulo-linha').replace('{nome}', nomeLinha));
      });
      // NA ORDEM DA LISTA (data-linha-ordem="data"): o feriado de abril não
      // pode nascer depois do de janeiro do ano seguinte. Compara o datetime.
      var ordem = botao.getAttribute('data-linha-ordem');
      var chaveOrdem = function (tr) { var c = tr.querySelector('[data-c="' + ordem + '"]'); return c ? c.getAttribute('datetime') || c.textContent.trim() : ''; };
      var depois = ordem && Array.prototype.filter.call(tabLinha.tBodies[0].rows, function (tr) { return chaveOrdem(tr) > chaveOrdem(trLinha); })[0];
      tabLinha.tBodies[0].insertBefore(trLinha, depois || null);
      var contaLinha = document.querySelector('[data-campo="linhas"]');
      if (contaLinha) contaLinha.textContent = String(tabLinha.tBodies[0].rows.length);
      anuncia((botao.getAttribute('data-linha-msg') || '{nome} entrou na lista.').replace('{nome}', nomeLinha), botao);
      return eco(trLinha);
    }

    // REVOGAR UM MENU DIRETO (06/10/2026): a linha sai, a contagem anda e a
    // dica da seção diz o que aconteceu. O desfazer é conceder de novo.
    // IR PARA UMA QUESTÃO pelo mapa: o anel muda de bolha, o cabeçalho diz o
    // número e a contagem "questão N de T" acompanha.
    if (qual === 'ir-questao') {
      var provaQ = botao.closest('[data-prova]') || document;
      Array.prototype.forEach.call(provaQ.querySelectorAll('.ucam-mapa__item[aria-current]'), function (b) { b.removeAttribute('aria-current'); });
      botao.setAttribute('aria-current', 'true');
      var numQ = botao.getAttribute('data-numero') || botao.textContent.trim();
      Array.prototype.forEach.call(provaQ.querySelectorAll('[data-campo="questao"]'), function (c) { c.textContent = numQ; });
      var revQ = provaQ.querySelector('[data-acao="alternar"][data-alvo-atual]');
      if (revQ) {
        var marcadaQ = botao.hasAttribute('data-revisar');
        revQ.setAttribute('aria-pressed', String(marcadaQ));
        revQ.lastChild.textContent = ' ' + revQ.getAttribute(marcadaQ ? 'data-rotulo-ligado' : 'data-rotulo-desligado');
      }
      return anuncia('Questão ' + numQ + '.', botao);
    }
    // BOTÃO DE ALTERNÂNCIA: liga e desliga, e o rótulo diz o estado. Com
    // data-alvo-atual, a marca vai para a bolha da questão atual do mapa.
    if (qual === 'alternar') {
      var ligado = botao.getAttribute('aria-pressed') !== 'true';
      botao.setAttribute('aria-pressed', String(ligado));
      botao.lastChild.textContent = ' ' + botao.getAttribute(ligado ? 'data-rotulo-ligado' : 'data-rotulo-desligado');
      var provaA = botao.closest('[data-prova]');
      var bolhaA = provaA && botao.hasAttribute('data-alvo-atual') && provaA.querySelector('.ucam-mapa__item[aria-current="true"]');
      if (bolhaA) { if (ligado) bolhaA.setAttribute('data-revisar', ''); else bolhaA.removeAttribute('data-revisar'); }
      return anuncia(botao.getAttribute(ligado ? 'data-aviso-ligado' : 'data-aviso-desligado') || '', botao);
    }

    if (qual === 'revogar-menu') {
      var trRev = botao.closest('tr');
      var tabRev = trRev && trRev.closest('table');
      if (!tabRev) return;
      var nomeRev = ((trRev.querySelector('[data-c="nome"]') || {}).textContent || 'O menu').trim();
      trRev.remove();
      var contaRev = document.querySelector('[data-campo="linhas"]');
      if (contaRev) contaRev.textContent = String(tabRev.tBodies[0].rows.length);
      var dicaRev = tabRev.closest('section') && tabRev.closest('section').querySelector('.ucam-section__hint');
      if (dicaRev) dicaRev.textContent = nomeRev + ' foi revogado agora. Se o menu também vier de um grupo, a pessoa continua com ele.';
      evento('Revogou o acesso direto a ' + nomeRev, 'lock');
      anuncia('Acesso direto a ' + nomeRev + ' revogado.', tabRev);
      return eco(tabRev);
    }

    if (qual === 'adicionar-integrante') {
      var pessoaNova = botao.getAttribute('data-escolha');
      var tabelaInt = document.querySelector('[data-integrantes]');
      if (!pessoaNova || !tabelaInt || !tabelaInt.tBodies[0].rows.length) return;
      var corpoInt = tabelaInt.tBodies[0];
      var jaEsta = Array.prototype.some.call(corpoInt.rows, function (tr) {
        var n = tr.querySelector('.td--pessoa__nome');
        return n && n.textContent.trim() === pessoaNova;
      });
      if (jaEsta) return rotuloTemporario(botao, 'Já está no grupo');
      var grupoInt = ((document.querySelector('.ucam-viewbar__titulo') || {}).textContent || 'o grupo').trim();
      var trInt = corpoInt.rows[0].cloneNode(true);
      trInt.removeAttribute('data-eco');
      var partesInt = pessoaNova.split(' ');
      trInt.querySelector('.td--pessoa__nome').textContent = pessoaNova;
      var avInt = trInt.querySelector('.ucam-avatar');
      if (avInt) avInt.textContent = (partesInt[0][0] + partesInt[partesInt.length - 1][0]).toUpperCase();
      var apoioInt = trInt.querySelector('.td--apoio');
      if (apoioInt) apoioInt.textContent = 'adicionado agora · os menus valem no próximo acesso';
      if (trInt.cells[1]) trInt.cells[1].textContent = '—';
      if (trInt.cells[2]) trInt.cells[2].textContent = 'hoje';
      var tirarInt = trInt.querySelector('[data-acao="sair-grupo"]');
      if (tirarInt) tirarInt.setAttribute('aria-label', 'Tirar ' + pessoaNova + ' do grupo ' + grupoInt);
      corpoInt.insertBefore(trInt, corpoInt.firstChild);
      var contaInt = document.querySelector('[data-campo="integrantes"]');
      if (contaInt) contaInt.textContent = String(parseInt(contaInt.textContent, 10) + 1);
      anuncia(pessoaNova + ' entrou em ' + grupoInt + '. Os menus do grupo valem no próximo acesso.', botao);
      return eco(trInt);
    }

    // COPIAR PERMISSÕES de outro grupo. No protótipo, copiar é marcar o que
    // falta: o que interessa provar é que a tela responde, que a contagem
    // anda junto e que o Descartar devolve tudo. Cada caixa emite o seu
    // change, e quem recalcula segue sendo o filtroScript — um dono só.
    if (qual === 'copiar-permissoes') {
      var de = botao.getAttribute('data-escolha');
      if (!de) return;
      var mudou = 0;
      Array.prototype.forEach.call(document.querySelectorAll('tbody .td--selecao input[type="checkbox"]'), function (c) {
        if (c.checked) return;
        c.checked = true;
        c.dispatchEvent(new Event('change', { bubbles: true }));
        mudou++;
      });
      return rotuloTemporario(botao, mudou ? 'Copiado de ' + de : 'Nada a copiar');
    }

    // As duas ações do cartão de segurança. Não há tela para elas neste
    // conjunto, e não é disso que se trata: o que a tela precisa provar é que
    // a ação ACONTECEU e deixou rastro no histórico.
    if (qual === 'redefinir-senha') {
      evento('Enviou o e-mail de redefinição de senha', 'mail');
      anuncia('E-mail de redefinição enviado. O link vale por uma hora.', botao);
      // O prazo do link não está em lugar nenhum da tela: a linha do histórico
      // registra que o e-mail saiu, não que ele expira em uma hora.
      avisa(
        'E-mail de redefinição enviado. O link vale por uma hora; a senha atual continua valendo até ela ser trocada.',
        botao,
        'success',
      );
      return rotuloTemporario(botao, 'E-mail enviado');
    }

    if (qual === 'reemitir-cartao') {
      var serie = document.querySelector('[data-cartao-serie]');
      if (serie) serie.textContent = serie.textContent.replace(/(\\d+)$/, function (n) {
        return String(Number(n) + 1).padStart(n.length, '0');
      });
      evento('Reemitiu o cartão de segurança', 'refreshCw');
      anuncia('Cartão reemitido. O cartão anterior deixou de valer.', botao);
      // A série nova aparece na tela; o que some sem deixar rastro é a notícia
      // de que o cartão na mão de alguém parou de funcionar agora. Tom de
      // atenção, e não de sucesso: o que a frase carrega é uma consequência.
      avisa(
        'Cartão reemitido' +
          (serie ? ' na série ' + serie.textContent.trim() : '') +
          '. O cartão anterior deixou de valer agora — quem estiver com ele na mão não entra.',
        botao,
        'warning',
      );
      return rotuloTemporario(botao, 'Cartão reemitido');
    }

    /* O LOTE age sobre as linhas MARCADAS E VISÍVEIS: com um filtro de pé, o
     * que não está na tela não está no lote — a barra fala do que se vê.
     *
     * Arquivar em lote clica o botão de arquivar de cada linha em vez de
     * repetir o efeito aqui: se a regra de arquivar mudar, muda num lugar só.
     * Linha já arquivada fica de fora, senão o botão dela (que agora diz
     * "Reativar") desfaria o que o lote acabou de fazer. */
    /* Cada ação em lote diz qual BOTÃO DA LINHA ela dispara. Nada de efeito
     * repetido aqui: se a regra de bloquear mudar, muda no lugar em que ela
     * mora, e o lote continua certo. */
    /* LOTE QUE MUDA A SITUAÇÃO (06/10/2026). Baixar, enviar, matricular,
     * sincronizar: o financeiro novo e a secretaria virtual são feitos de
     * "marcar linhas e mandar". O que muda de uma tela para a outra é a
     * palavra, e ela vem da marcação: o selo novo, o tom, a frase do aviso e,
     * quando há pré-requisito, qual situação a linha precisa ter
     * (data-lote-so). Linha marcada que não cumpre fica como está e é contada
     * no aviso, para ninguém achar que foi. */
    if (qual === 'lote-marcar') {
      var barraM = botao.closest('.ucam-lote');
      var tabM = (barraM && barraM.parentElement.querySelector('table')) || document.querySelector('table[data-lote-alvo]') || document.querySelector('table');
      if (!tabM) return;
      var marcM = Array.prototype.filter.call(
        tabM.querySelectorAll('tbody .td--selecao input'),
        function (c) { return c.checked && !c.closest('[hidden]'); },
      );
      if (!marcM.length) return rotuloTemporario(botao, 'Marque ao menos uma linha');
      var soM = botao.getAttribute('data-lote-so');
      var feitasM = 0, foraM = 0;
      marcM.forEach(function (c) {
        var trM = c.closest('tr');
        var tokM = (trM.getAttribute('data-situacao') || '').split(' ');
        if (soM && !soM.split(' ').some(function (x) { return tokM.indexOf(x) >= 0; })) { foraM++; return; }
        mudarSelo(trM.querySelector('[data-selo]'), botao.getAttribute('data-lote-selo'), botao.getAttribute('data-lote-tom') || 'success');
        if (botao.hasAttribute('data-lote-situacao')) trM.setAttribute('data-situacao', botao.getAttribute('data-lote-situacao'));
        feitasM++;
      });
      marcM.forEach(function (c) { c.checked = false; });
      marcM[0].dispatchEvent(new Event('change', { bubbles: true }));
      var fraseM = feitasM + ' ' + (feitasM === 1 ? botao.getAttribute('data-lote-um') : botao.getAttribute('data-lote-varios'));
      if (foraM) fraseM += ' ' + foraM + (foraM === 1 ? ' ficou de fora: ' : ' ficaram de fora: ') + (botao.getAttribute('data-lote-fora') || 'não cumprem a condição.');
      return anuncia(fraseM, botao);
    }

    /* EDIÇÃO EM LOTE (06/10/2026): um valor aplicado a todas as linhas
     * marcadas. Cada campo do bloco diz em que parte da linha entra
     * (data-lote-campo → data-c). Campo vazio é erro do campo, não do lote. */
    if (qual === 'lote-preencher') {
      var blocoP = botao.closest('[data-lote-edicao]') || document.querySelector('[data-lote-edicao]');
      var tabP = document.querySelector(botao.getAttribute('data-tabela') || 'table');
      if (!blocoP || !tabP) return;
      var camposP = Array.prototype.slice.call(blocoP.querySelectorAll('[data-lote-campo]'));
      var vazioP = camposP.filter(function (c) { return !c.value.trim(); })[0];
      if (vazioP) { erroDeCampo(vazioP, 'Preencha a data para aplicar às linhas marcadas.'); return; }
      var marcP = Array.prototype.filter.call(tabP.querySelectorAll('tbody .td--selecao input'), function (c) { return c.checked && !c.closest('[hidden]'); });
      if (!marcP.length) return rotuloTemporario(botao, 'Marque ao menos uma linha');
      marcP.forEach(function (c) {
        var trP = c.closest('tr');
        camposP.forEach(function (campoP) {
          var alvoP = trP.querySelector('[data-c="' + campoP.getAttribute('data-lote-campo') + '"]');
          if (alvoP) alvoP.textContent = campoP.value.trim();
        });
        mudarSelo(trP.querySelector('[data-selo]'), botao.getAttribute('data-lote-selo') || 'Alterado agora', 'info');
        trP.setAttribute('data-situacao', 'alterado');
      });
      marcP.forEach(function (c) { c.checked = false; });
      marcP[0].dispatchEvent(new Event('change', { bubbles: true }));
      return anuncia(marcP.length + (marcP.length === 1 ? ' ' + botao.getAttribute('data-lote-um') : ' ' + botao.getAttribute('data-lote-varios')), botao);
    }

    /* ATRIBUIÇÃO EM LOTE (06/10/2026): N de uma lista em M da outra, com
     * capacidade. A alocação de alunos da secretaria virtual não dizia se deu
     * certo; aqui o aluno alocado sai da lista, as vagas baixam e o aviso
     * conta. Disciplina sem vaga para todos os marcados recusa e diz qual. */
    if (qual === 'alocar') {
      var blocoA = botao.closest('[data-alocacao]') || document;
      var deA = Array.prototype.filter.call(blocoA.querySelectorAll('[data-alocar="de"] input'), function (c) { return c.checked; });
      var paraA = Array.prototype.filter.call(blocoA.querySelectorAll('[data-alocar="para"] input'), function (c) { return c.checked; });
      if (!deA.length || !paraA.length) return rotuloTemporario(botao, !deA.length ? 'Marque ao menos um aluno' : 'Marque ao menos uma disciplina');
      var semVaga = paraA.filter(function (c) { return Number(c.getAttribute('data-vagas')) < deA.length; })[0];
      if (semVaga) {
        anuncia(semVaga.getAttribute('data-nome') + ' tem ' + semVaga.getAttribute('data-vagas') + ' vagas e você marcou ' + deA.length + ' alunos. Desmarque alunos ou a disciplina.', botao, 'danger');
        return rotuloTemporario(botao, 'Faltam vagas');
      }
      paraA.forEach(function (c) {
        var restam = Number(c.getAttribute('data-vagas')) - deA.length;
        c.setAttribute('data-vagas', String(restam));
        var v = c.closest('label').querySelector('[data-vagas-texto]');
        if (v) v.textContent = restam;
        /* A barra de ocupação acompanha o número (02/12/2026): sobe a
         * proporção, os atributos que o leitor de tela lê, e o tom passa
         * a âmbar com 5 vagas ou menos e a vermelho quando zera. */
        var barraA = c.closest('li') && c.closest('li').querySelector('[data-ocupacao]');
        if (barraA) {
          var maxA = Number(barraA.getAttribute('aria-valuemax')) || 1;
          var ocupA = maxA - restam;
          barraA.setAttribute('aria-valuenow', String(ocupA));
          barraA.setAttribute('aria-valuetext', ocupA + ' de ' + maxA + ' vagas ocupadas');
          var fillA = barraA.querySelector('.ucam-progress__fill');
          if (fillA) {
            fillA.style.setProperty('--ucam-progress-valor', Math.round(ocupA / maxA * 100) + '%');
            fillA.classList.toggle('ucam-progress__fill--danger', restam <= 0);
            fillA.classList.toggle('ucam-progress__fill--warning', restam > 0 && restam <= 5);
          }
        }
        c.checked = false;
      });
      deA.forEach(function (c) { c.closest('li').remove(); });
      var contaA = blocoA.querySelector('[data-campo="sem-disciplina"]');
      if (contaA) contaA.textContent = String(blocoA.querySelectorAll('[data-alocar="de"] li').length);
      return anuncia(deA.length + (deA.length === 1 ? ' aluno alocado em ' : ' alunos alocados em ') + paraA.length + (paraA.length === 1 ? ' disciplina.' : ' disciplinas.'), botao);
    }

    var LOTE = {
      'arquivar-lote': { verbo: 'arquivar', um: 'registro arquivado.', varios: 'registros arquivados.' },
      'bloquear-lote': { verbo: 'bloquear', um: 'conta bloqueada.', varios: 'contas bloqueadas.' },
    };
    if (LOTE[qual] || qual === 'limpar-selecao') {
      var barra = botao.closest('.ucam-lote');
      var tab = barra && (barra.parentElement.querySelector('table') || document.querySelector('table'));
      if (!tab) return;
      var marcadas = Array.prototype.filter.call(
        tab.querySelectorAll('tbody .td--selecao input[type="checkbox"]'),
        function (c) { return c.checked && !c.closest('[hidden]'); },
      );
      var emLote = LOTE[qual];
      if (emLote) {
        var feitas = 0;
        marcadas.forEach(function (c) {
          var linha = c.closest('tr');
          var acao = linha && linha.querySelector('[data-acao="' + emLote.verbo + '"]');
          if (!acao) return;
          // A confirmação foi dada UMA vez, na barra: a linha não pergunta de
          // novo. data-confirmado é a mesma marca que o confirmaScript usa
          // para deixar o segundo clique passar.
          acao.setAttribute('data-confirmado', '');
          acao.click();
          acao.removeAttribute('data-confirmado');
          feitas++;
        });
        anuncia(feitas + ' ' + (feitas === 1 ? emLote.um : emLote.varios), botao);
      }
      marcadas.forEach(function (c) { c.checked = false; });
      if (!emLote && marcadas.length) {
        anuncia('Seleção limpa: ' + marcadas.length + (marcadas.length === 1 ? ' registro desmarcado.' : ' registros desmarcados.'), botao);
      }
      // O mesmo change que a tabela já escuta: a cabeça, a contagem da seção e
      // a própria barra se atualizam por onde sempre se atualizaram.
      if (marcadas.length) marcadas[0].dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    if (qual === 'arquivar' || qual === 'reativar') {
      var tr = botao.closest('tr');
      if (!tr) return;
      var arquivar = qual === 'arquivar';
      var selo = Array.prototype.filter.call(tr.querySelectorAll('.ucam-badge'), function (b) { return b.textContent.trim() === 'Arquivada'; })[0];
      if (arquivar && !selo) {
        var titulo2 = tr.querySelector('.ucam-card__titulo') || tr.cells[1];
        if (titulo2) titulo2.insertAdjacentHTML('beforeend', ' <span class="ucam-badge ucam-badge--neutral">Arquivada</span>');
      }
      if (!arquivar && selo) selo.remove();
      botao.setAttribute('data-acao', arquivar ? 'reativar' : 'arquivar');
      var nome = (botao.getAttribute('aria-label') || '').replace(/^(Arquivar|Reativar) /, '');
      botao.setAttribute('aria-label', (arquivar ? 'Reativar ' : 'Arquivar ') + nome);
      var uso = botao.querySelector('use');
      if (uso) uso.setAttribute('href', arquivar ? '#i-refreshCw' : '#i-archive');
      anuncia((arquivar ? 'Arquivou ' : 'Reativou ') + nome + '.', botao);
      return eco(tr);
    }

    /*
     * INATIVAR E REATIVAR um registro de cadastro (06/10/2026, Gerencial v3).
     *
     * No sistema o verbo é "Excluir", e o que o servidor faz é inativar: o
     * registro continua lá e pode voltar. A tela diz o que acontece (ADR-029).
     * A linha troca de situação — é o data-situacao que o filtro lê —, o selo
     * e o botão trocam juntos. O rótulo do selo vem do botão, porque o gênero
     * é do cadastro (unidade Ativa, grupo Ativo).
     */
    if (qual === 'inativar' || qual === 'reativar-registro') {
      var linhaReg = botao.closest('tr');
      if (!linhaReg) return;
      var inativa = qual === 'inativar';
      var seloReg = linhaReg.querySelector('.ucam-badge');
      var rotuloReg = botao.getAttribute(inativa ? 'data-rotulo-inativo' : 'data-rotulo-ativo') || (inativa ? 'Inativo' : 'Ativo');
      if (seloReg) {
        seloReg.className = 'ucam-badge ucam-badge--' + (inativa ? 'neutral' : 'success');
        seloReg.innerHTML = '<span class="ucam-badge__ponto" aria-hidden="true"></span>' + rotuloReg;
      }
      linhaReg.setAttribute('data-situacao', inativa ? 'inativo' : 'ativo');
      botao.setAttribute('data-acao', inativa ? 'reativar-registro' : 'inativar');
      if (inativa) botao.removeAttribute('data-confirmar'); else botao.setAttribute('data-confirmar', '');
      var nomeReg = (botao.getAttribute('aria-label') || '').replace(/^(Inativar|Reativar) /, '');
      botao.setAttribute('aria-label', (inativa ? 'Reativar ' : 'Inativar ') + nomeReg);
      var usoReg = botao.querySelector('use');
      if (usoReg) usoReg.setAttribute('href', inativa ? '#i-refreshCw' : '#i-archive');
      anuncia((inativa ? 'Inativou ' : 'Reativou ') + nomeReg + '.', botao);
      return eco(linhaReg);
    }

    /*
     * MARCAR UMA LINHA (13/10/2026, Secretaria v3: aprovar um inscrito).
     *
     * O passo que vale para uma pessoa por vez e não tem volta pela tela. A
     * linha troca de situação e de selo, o apoio que dizia o que faltava some,
     * e o botão sai com ele: o passo foi dado. Selo, situação e aviso vêm da
     * marcação (data-linha-selo, -tom, -situacao, -msg com {nome}).
     */
    if (qual === 'linha-marcar') {
      var linhaM = botao.closest('tr');
      if (!linhaM) return;
      var seloM = linhaM.querySelector('.ucam-badge');
      if (seloM) {
        seloM.className = 'ucam-badge ucam-badge--' + (botao.getAttribute('data-linha-tom') || 'success');
        seloM.innerHTML = '<span class="ucam-badge__ponto" aria-hidden="true"></span>' + (botao.getAttribute('data-linha-selo') || '');
      }
      var apoioM = linhaM.querySelector('.td--apoio');
      if (apoioM) apoioM.remove();
      if (botao.hasAttribute('data-linha-situacao')) linhaM.setAttribute('data-situacao', botao.getAttribute('data-linha-situacao'));
      var nomeM = linhaM.querySelector('.td--pessoa__nome');
      var msgM = (botao.getAttribute('data-linha-msg') || '').replace('{nome}', nomeM ? nomeM.textContent.trim() : '');
      var celulaM = botao.closest('td');
      botao.remove();
      anuncia(msgM, (nomeM && nomeM.closest('a')) || celulaM);
      return eco(linhaM);
    }

    if (qual === 'etapa-inicio') return andarEtapa(botao, 'inicio');
    if (qual === 'etapa-voltar') return andarEtapa(botao, 'voltar');
    if (qual === 'etapa-continuar') return andarEtapa(botao, 'continuar');
    if (qual === 'enviar') {
      var destino = botao.getAttribute('data-destino');
      if (destino) location.href = destino + location.search;
      return;
    }

    /*
     * ENTRAR — e, principalmente, NÃO entrar.
     *
     * Esta é a tela mais acessada da universidade e era a única do conjunto
     * que precisava do caminho do erro: no legado a recusa é texto vermelho
     * solto, sem ícone e sem foco, legível só para quem enxerga a cor — o
     * caso que o contrato do Alert cita ao explicar por que o tom nunca é o
     * único portador do significado.
     *
     * A primeira tentativa FALHA de propósito. Sem isso a tela de exemplo
     * conheceria só o caminho feliz, que é exatamente o buraco encontrado nas
     * 20 telas: nenhum estado de erro em lugar nenhum. A segunda entra.
     *
     * Campo vazio é erro DO CAMPO (a casca sabe qual falta); credencial
     * recusada é erro do SISTEMA, e aí o lugar é o alerta — o servidor não
     * diz qual dos dois está errado, e fingir que diz ensinaria a enumerar
     * CPF.
     */
    if (qual === 'entrar') {
      var formAcesso = botao.closest('form');
      if (!formAcesso) return;
      var cpf = formAcesso.querySelector('input[autocomplete="username"], input[type="text"]');
      var senha = formAcesso.querySelector('input[type="password"]');
      if (!cpf || !senha) return;

      var vazio = !cpf.value.trim() ? cpf : !senha.value.trim() ? senha : null;
      if (vazio) return erroDeCampo(vazio, vazio === cpf ? 'Digite seu CPF para entrar.' : 'Digite sua senha para entrar.');

      if (!botao.hasAttribute('data-tentou')) {
        botao.setAttribute('data-tentou', '');
        return acessoNegado(formAcesso, cpf, senha);
      }
      var destinoAcesso = botao.getAttribute('data-destino') || formAcesso.getAttribute('action');
      // A consulta vai junto, como no 'enviar': entrar no escuro não pode
      // devolver a tela seguinte no claro.
      if (destinoAcesso) location.href = destinoAcesso + location.search;
      return;
    }

    /*
     * RECUPERAR A SENHA, em três telas (06/10/2026): CPF, código, senha nova.
     *
     * Cada passo só anda com o campo dele preenchido, e a recusa é erro DO
     * CAMPO. O CPF que não existe não é dito aqui: o passo seguinte abre do
     * mesmo jeito, pela mesma razão do 'entrar' — responder "CPF não
     * encontrado" ensinaria a enumerar cadastro.
     */
    if (qual === 'recuperar-continuar' || qual === 'confirmar-codigo') {
      var formPasso = botao.closest('form');
      var campoPasso = formPasso && formPasso.querySelector('input');
      if (!campoPasso) return;
      var digitos = campoPasso.value.replace(/[^0-9]/g, '');
      if (qual === 'recuperar-continuar' && !digitos) return erroDeCampo(campoPasso, 'Digite seu CPF para continuar.');
      if (qual === 'confirmar-codigo' && digitos.length !== 6) return erroDeCampo(campoPasso, 'Digite os 6 dígitos do código que chegou no e-mail.');
      var destinoPasso = botao.getAttribute('data-destino') || formPasso.getAttribute('action');
      if (destinoPasso) location.href = destinoPasso + location.search;
      return;
    }

    if (qual === 'reenviar-codigo') {
      // O reenvio tem espera: o botão fica indisponível e diz por quê, em vez
      // de aceitar o clique e recusar depois.
      botao.setAttribute('aria-disabled', 'true');
      botao.setAttribute('data-motivo', 'Um código acabou de ser enviado. Você pode pedir outro em 1 minuto.');
      anuncia('Código reenviado para o e-mail do seu cadastro. Ele vale por 20 minutos.', botao);
      return rotuloTemporario(botao, 'Código reenviado');
    }

    if (qual === 'definir-senha') {
      var formSenha = botao.closest('form');
      if (!formSenha) return;
      var senhas = formSenha.querySelectorAll('input[autocomplete="new-password"]');
      if (!senhas.length) return;
      if (!senhas[0].value) return erroDeCampo(senhas[0], 'Digite a nova senha.');
      // Variante Acesso (ADR-096): um campo só, conferido pelo Mostrar senha.
      // Tela antiga com confirmação ainda compara.
      if (senhas[1] && senhas[1].value !== senhas[0].value) return erroDeCampo(senhas[1], 'As duas senhas precisam ser iguais.');
      var salva = document.querySelector('[data-senha-salva]');
      if (!salva) return;
      formSenha.hidden = true;
      salva.hidden = false;
      salva.focus();
      anuncia('Senha atualizada. Você já pode entrar com a senha nova.', botao);
      return;
    }

    if (qual === 'limpar-busca') {
      // O botão mora DENTRO do estado vazio, e o estado vazio sabe de quem é:
      // é o campo cujo aria-controls aponta para ele. Antes daqui a busca era
      // "a primeira da .ucam-main", o que valia enquanto houvesse uma só por
      // tela — o Grupo × Menu tem duas (filtrar menu, filtrar grupo) e limpar
      // pelo vazio da segunda esvaziava a primeira, que nem estava preenchida.
      var caixa = botao.closest('.ucam-empty');
      var busca = caixa && caixa.id
        ? document.querySelector('[data-filtra][aria-controls="' + caixa.id + '"]')
        : null;
      if (!busca) busca = document.querySelector('.ucam-main input[type=search], .ucam-main .ucam-input-group__controle');
      if (!busca) return;
      busca.value = '';
      busca.dispatchEvent(new Event('input', { bubbles: true }));
      // E os OUTROS filtros do mesmo corpo (select de coluna, segmented de dado):
      // o vazio nasce da combinação, e "limpar" que deixa a situação em
      // "Aguardando envio" devolve 3 linhas em vez de 8 — medido na fila da
      // isenção em 24/09/2026. Limpar é voltar ao todo.
      var escopo = busca.closest('.ucam-corpo, .ucam-main') || document;
      Array.prototype.forEach.call(escopo.querySelectorAll('select[data-filtra^="coluna:"]'), function (sel) {
        if (sel.value === '') return;
        sel.value = '';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      var shellB = busca.closest('.ucam-shell') || document;
      Array.prototype.forEach.call(shellB.querySelectorAll('[data-filtra^="dado:"] button[data-valor=""]'), function (todos) {
        if (todos.getAttribute('aria-pressed') !== 'true') todos.click();
      });
      return busca.focus();
    }

    if (qual === 'limpar-campos') return limparCampos(botao);

    if (qual === 'calcular') {
      var secoes = document.querySelectorAll('.ucam-section');
      var resultado = Array.prototype.filter.call(secoes, function (s) {
        var h = s.querySelector('.ucam-section__title');
        return h && h.textContent.trim() === 'Resultado';
      })[0];
      // No cálculo em lote não há seção de resultado: a tabela é o resultado.
      if (!resultado) {
        anuncia('Cálculo refeito com os filtros escolhidos. A tabela mostra o resultado.', botao);
        return rotuloTemporario(botao, 'Calculado agora');
      }
      resultado.scrollIntoView({ block: 'start', behavior: 'smooth' });
      // A rolagem é o eco de quem vê. Para quem não vê, o resultado só existe
      // se alguém disser que ele chegou — e o foco vai junto, porque foi ele
      // que a pessoa pediu.
      var tituloResultado = resultado.querySelector('.ucam-section__title');
      if (tituloResultado) {
        tituloResultado.setAttribute('tabindex', '-1');
        tituloResultado.focus();
      }
      // O resultado diz que ACABOU de ser calculado: a data antiga ficava, e
      // nada na tela mudava com o clique (sonda de estado, 25/09/2026).
      Array.prototype.forEach.call(resultado.querySelectorAll('p, span'), function (n) {
        if (n.children.length === 0 && /^Calculado em /.test(n.textContent.trim())) n.textContent = 'Calculado agora, às ' + hora() + '.';
      });
      anuncia('Resultado calculado às ' + hora() + ', logo abaixo do formulário.', botao);
      // O eco vai na LINHA que mudou, não na seção: a seção inteira piscava
      // num bloco verde do tamanho da tabela (19/11/2026, "pq esse focus fica
      // assim?").
      var mudou = Array.prototype.filter.call(resultado.querySelectorAll('p, span'), function (n) {
        return n.children.length === 0 && /^Calculado agora/.test(n.textContent.trim());
      })[0];
      return eco(mudou || tituloResultado || resultado);
    }

    if (qual === 'copiar') {
      var codigo = (botao.closest('.ucam-section, .ucam-card') || document).querySelector('.ucam-codigo');
      if (!codigo) return;
      var feito = function () { rotuloTemporario(botao, 'Copiado'); eco(codigo); anuncia('Linha digitável copiada.', botao); };
      if (navigator.clipboard) navigator.clipboard.writeText(codigo.textContent.trim()).then(feito, feito);
      else feito();
      return;
    }

    /* COPIAR O ENDEREÇO DA FICHA (30/11/2026, variante Ficha da ADR-096).
     * Quem valida um diploma quer mandar a prova adiante: o link é o que
     * se manda. data-copiar-valor troca o endereço da página, quando o
     * endereço público é outro. */
    if (qual === 'copiar-link') {
      var endereco = botao.getAttribute('data-copiar-valor') || location.href;
      var copiou = function () { rotuloTemporario(botao, 'Link copiado'); anuncia('Link copiado. Quem abrir vê esta mesma validação.', botao); };
      if (navigator.clipboard) navigator.clipboard.writeText(endereco).then(copiou, copiou);
      else copiou();
      return;
    }

    if (qual === 'email') {
      var linha =(botao.closest('.ucam-section, .ucam-card') || document).querySelector('.ucam-codigo');
      location.href = 'mailto:?subject=' + encodeURIComponent('Boleto da mensalidade') + '&body=' + encodeURIComponent('Linha digitável: ' + (linha ? linha.textContent.trim() : ''));
      return;
    }

    /* CRIAR LEVA AO QUE FOI CRIADO (25/09/2026: "ao criar um novo usuário
     * não acontece nada; deveria jogar para uma tela aonde tem o novo
     * usuário"). O botão que declara data-destino leva à lista em que o
     * registro vive, com o nome digitado e os campos cujo rótulo bate com o
     * cabeçalho de uma coluna; a lista o insere no topo (criadoScript). Nome
     * vazio para no próprio campo, com a mensagem de erro dele. */

    /* DESCARTAR VOLTA O FORMULÁRIO, NÃO SAI DA TELA (revisão de 28/09/2026).
     * Nos parâmetros dos setores "Descartar" era link para a listagem: tirava
     * a pessoa da tela para desfazer duas mudanças. O estado salvo é o da
     * marcação — defaultValue, defaultChecked e, na lista estilizada, a foto
     * data-inicial tirada na carga —, e Salvar o atualiza (logo abaixo). */
    if (qual === 'descartar-form') {
      var escopoD = botao.closest('aside, form, .ucam-card') || document;
      var voltaram = formVolta(escopoD);
      grade(false);
      anuncia(voltaram ? plural(voltaram, 'campo voltou', 'campos voltaram') + ' ao que está salvo.' : 'Nada a descartar: os campos estão como foram salvos.', botao);
      return;
    }

    if (qual === 'salvar') {
      formGrava(botao.closest('aside, form, .ucam-card'));
      // A grade de lançamento mora fora do botão (ele está na barra do título):
      // grava a seção dela e o rodapé diz a hora.
      var gradeS = document.querySelector('[data-grade-rascunho]');
      if (gradeS && !botao.closest('aside, form, .ucam-card')) { formGrava(gradeS.closest('section')); grade(true); }
      var gavetaS = botao.closest('.ucam-drawer');
      if (gavetaS && gavetaS.querySelector('[data-grava]')) return;
      eco(document.querySelector('tr[aria-selected="true"]'));
      anuncia('Salvo.', botao);
      return rotuloTemporario(botao, 'Salvo');
    }

    if (qual === 'fechar-caixa') {
      var fechando = !botao.hasAttribute('data-fechado');
      var registrar = document.querySelector('[data-acao="registrar-lancamento"]');
      var aviso = document.querySelector('.ucam-alert__corpo');
      if (fechando) {
        botao.setAttribute('data-fechado', '');
        botao.lastChild.textContent = ' Reabrir caixa';
        if (registrar) { registrar.setAttribute('aria-disabled', 'true'); registrar.setAttribute('title', 'O caixa está fechado'); }
        if (aviso) { aviso.setAttribute('data-texto-original', aviso.textContent); aviso.textContent = 'Caixa fechado às ' + hora() + ' por você. Novos lançamentos ficam para a próxima abertura.'; }
      } else {
        botao.removeAttribute('data-fechado');
        botao.lastChild.textContent = ' Fechar caixa';
        if (registrar) { registrar.removeAttribute('aria-disabled'); registrar.removeAttribute('title'); }
        if (aviso && aviso.hasAttribute('data-texto-original')) aviso.textContent = aviso.getAttribute('data-texto-original');
      }
      if (aviso) eco(aviso.closest('.ucam-alert'));
      anuncia(fechando ? 'Caixa fechado às ' + hora() + '. Novos lançamentos ficam para a próxima abertura.' : 'Caixa reaberto. Lançamentos liberados.', botao);
      return;
    }

    /* REGISTRAR É UMA LINHA QUE SE PREENCHE (revisão de 28/09/2026). A linha
     * nova dizia "Novo / Lançamento em edição / — / —" e não tinha campo
     * nenhum: o toast prometia edição que não existia, e no telefone as
     * células vinham sem rótulo. Agora cada célula é um campo com nome
     * acessível e data-label (o cartão empilhado mostra o rótulo), e a última
     * leva Lançar e Cancelar. Uma linha em edição por vez. */
    if (qual === 'registrar-lancamento') {
      var corpo = (botao.closest('.ucam-corpo, .ucam-main') || document).querySelector('table.ucam-table tbody');
      if (!corpo) return;
      var aberta = corpo.querySelector('tr[data-lancamento-novo]');
      if (aberta) { aberta.querySelector('input').focus(); return; }
      var tabelaL = corpo.closest('table');
      var modelo = corpo.rows[0];
      var nova = document.createElement('tr');
      nova.setAttribute('data-lancamento-novo', '');
      var cabL = tabelaL.tHead ? tabelaL.tHead.rows[0].cells : [];
      var campos = [
        null,
        '<input class="ucam-input" type="text" data-mascara="molde" data-molde="REC 0000" aria-label="Documento do lançamento" placeholder="REC 0000">',
        '<input class="ucam-input" type="text" aria-label="Histórico do lançamento" placeholder="Pagador ou motivo">',
        '<select class="ucam-select" aria-label="Forma de pagamento"><option>Dinheiro</option><option>PIX</option><option>Cartão</option><option>Transferência</option></select>',
        '<span class="ucam-cluster"><input class="ucam-input" type="text" inputmode="decimal" data-mascara="moeda" aria-label="Valor do lançamento, em reais" placeholder="0,00" style="inline-size:7rem"><button class="ucam-btn ucam-btn--primary ucam-btn--sm" type="button" data-fluxo="c" data-acao="lancar-lancamento">Lançar</button><button class="ucam-btn ucam-btn--ghost ucam-btn--sm" type="button" data-fluxo="c" data-acao="cancelar-lancamento">Cancelar</button></span>',
      ];
      var colunas = modelo ? modelo.cells.length : 5;
      for (var i = 0; i < colunas; i++) {
        var td = document.createElement('td');
        if (modelo) td.className = modelo.cells[i].className.replace('td--num', '');
        var th = cabL[i];
        if (th) td.setAttribute('data-label', ((th.querySelector('.ucam-table__coluna') || th).textContent || '').trim());
        if (i === 0) td.textContent = hora(); else td.innerHTML = campos[i] || '';
        nova.appendChild(td);
      }
      corpo.insertBefore(nova, corpo.firstElementChild);
      nova.querySelector('input').focus();
      anuncia('Linha nova no topo da tabela: preencha documento, histórico, forma e valor e toque em Lançar.', botao);
      return eco(nova);
    }

    if (qual === 'lancar-lancamento' || qual === 'cancelar-lancamento') {
      var trL = botao.closest('tr[data-lancamento-novo]');
      if (!trL) return;
      var registrarL = document.querySelector('[data-acao="registrar-lancamento"]');
      if (qual === 'cancelar-lancamento') {
        trL.remove();
        anuncia('Lançamento descartado.', registrarL || botao);
        if (registrarL) registrarL.focus();
        return;
      }
      var entradas = trL.querySelectorAll('input');
      var faltou = null;
      Array.prototype.forEach.call(entradas, function (inp) {
        if (!inp.value.trim()) { if (!faltou) faltou = inp; erroDeCampo(inp, 'Preencha ' + inp.getAttribute('aria-label').replace(/ do lançamento.*$/, '').toLowerCase() + '.'); }
        else semErroDeCampo(inp);
      });
      if (faltou) { faltou.focus(); return; }
      var formaL = trL.querySelector('select, [data-listbox]');
      var valorL = entradas[2].value.trim();
      var textos = [null, entradas[0].value.trim(), entradas[1].value.trim(), (formaL.tagName === 'SELECT' ? formaL.options[formaL.selectedIndex].text : formaL.textContent.trim()), '+ R$ ' + valorL];
      Array.prototype.forEach.call(trL.cells, function (c, k) { if (k) c.textContent = textos[k]; });
      var modeloL = trL.parentNode.rows[1];
      if (modeloL && modeloL.cells[4]) trL.cells[4].className = modeloL.cells[4].className;
      trL.removeAttribute('data-lancamento-novo');
      anuncia('Lançamento ' + textos[1] + ' de R$ ' + valorL + ' registrado às ' + trL.cells[0].textContent + '.', botao);
      if (registrarL) registrarL.focus();
      return eco(trL);
    }

    /* --- ISENÇÃO DE DISCIPLINAS -------------------------------------------- */
    if (qual === 'decidir') {
      var linhaD = botao.closest('tr');
      var grupo = botao.closest('[data-decisao]');
      if (!linhaD || !grupo) return;
      // Sem decisão é nenhuma posição marcada; clicar de novo na marcada desfaz.
      var valor = botao.getAttribute('aria-pressed') === 'true' ? '' : (botao.getAttribute('data-valor') || '');
      Array.prototype.forEach.call(grupo.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', valor && b === botao ? 'true' : 'false'); });
      seloIsencao(linhaD.querySelector('[data-situacao-disciplina]'),
        valor === 'isentar' ? 'success' : valor === 'nao' ? 'danger' : valor === 'documento' ? 'warning' : 'neutral',
        valor === 'isentar' ? 'Isenta' : valor === 'nao' ? 'Não isenta' : valor === 'documento' ? 'Aguardando documento' : 'Sem decisão');
      linhaD.setAttribute('data-decidida', valor);
      // OS CAMPOS DA DECISÃO (06/10/2026). Isentar pede a disciplina de
      // origem, a instituição e a carga cursada; pedir documento pede o texto
      // do pedido. Só aparece o bloco da decisão marcada — o da outra some
      // com o que tinha, porque decisão desfeita não deixa dado para trás.
      Array.prototype.forEach.call(linhaD.querySelectorAll('[data-campos]'), function (bloco) {
        bloco.hidden = bloco.getAttribute('data-campos') !== valor;
      });
      if (!window.ucamEmLote) linhaD.removeAttribute('data-pela-sugestao');
      notaDecisao(linhaD);
      if (valor) limpaFalta(linhaD);
      var nomeD = linhaD.getAttribute('data-disciplina');
      totaisIsencao(botao);
      anuncia((nomeD || 'Disciplina') + ': ' + (valor === 'isentar' ? 'isenta.' : valor === 'nao' ? 'não isenta.' : valor === 'documento' ? 'documento a pedir ao candidato.' : 'sem decisão.'), botao);
      return;
    }

    if (qual === 'aplicar-sugestoes') {
      /* APLICAR SE VÊ (28/09/2026). Antes preenchia a linha fora da vista e
       * dizia "Aplicadas" por um instante. Agora cada linha preenchida pisca
       * e fica marcada "Pela sugestão"; um aviso acima da tabela diz o que foi
       * preenchido, o que ficou com a coordenação (as de revisar, com o
       * motivo) e oferece Desfazer; a atividade registra quem aplicou. A
       * máquina continua sem decidir sozinha: só preenche o vazio, e tudo é
       * reversível (ADR-049). */
      var tabelaS = document.querySelector('[data-decisoes]');
      if (!tabelaS || botao.getAttribute('aria-disabled') === 'true') return;
      var feitas = firmesPendentes(tabelaS);
      if (!feitas.length) { anuncia('Nenhuma disciplina sem decisão com sugestão firme.', botao); return; }
      var isentasA = 0, naoA = 0;
      window.ucamEmLote = true;
      feitas.forEach(function (tr) {
        var sug = tr.getAttribute('data-sugestao');
        var alvoB = tr.querySelector('[data-decisao] button[data-valor="' + sug + '"]');
        if (!alvoB) return;
        tr.setAttribute('data-pela-sugestao', '');
        agir(alvoB, 'decidir');
        if (sug === 'isentar') isentasA++; else naoA++;
        eco(tr.querySelector('[data-decisao]'));
      });
      window.ucamEmLote = false;
      var comVoce = Array.prototype.filter.call(tabelaS.querySelectorAll('tr[data-disciplina]'), function (tr) { return !tr.getAttribute('data-decidida'); })
        .map(function (tr) {
          var m = tr.querySelector('td:nth-child(2) .td--apoio');
          return tr.getAttribute('data-disciplina') + (m ? ' (' + m.textContent.trim().toLowerCase() + ')' : '');
        });
      var nA = isentasA + naoA;
      var textoA = nA + (nA === 1 ? ' decisão preenchida' : ' decisões preenchidas') + ' pela sugestão: ' +
        isentasA + (isentasA === 1 ? ' isenta' : ' isentas') + ' e ' + naoA + (naoA === 1 ? ' não isenta' : ' não isentas') +
        '. Estão marcadas "Pela sugestão"; confira e mude o que discordar.' +
        (comVoce.length ? ' Ficam com você: ' + juntaNomes(comVoce) + '.' : '');
      avisa(textoA, tabelaS, 'info');
      var avisoA = (tabelaS.closest('section') || document).querySelector('[data-aviso-da-acao]');
      if (avisoA) {
        var acoesA = document.createElement('div');
        acoesA.className = 'ucam-cluster';
        acoesA.style.marginBlockStart = 'var(--ucam-space-stack-sm)';
        acoesA.innerHTML = '<button class="ucam-btn ucam-btn--ghost ucam-btn--sm" type="button" data-fluxo="c" data-acao="desfazer-sugestoes">Desfazer</button>';
        avisoA.querySelector('.ucam-alert__corpo').appendChild(acoesA);
        avisoA.scrollIntoView({ block: 'nearest' });
      }
      registraAtividade(botao, 'Sugestão aplicada a ' + nA + (nA === 1 ? ' disciplina' : ' disciplinas'),
        isentasA + ' isentar e ' + naoA + ' não isentar, a conferir antes de finalizar.', 'listChecks', 'info');
      anuncia(textoA, botao);
      return;
    }

    if (qual === 'desfazer-sugestoes') {
      var tabelaU = document.querySelector('[data-decisoes]');
      if (!tabelaU) return;
      var desfeitas = 0;
      window.ucamEmLote = true;
      Array.prototype.forEach.call(tabelaU.querySelectorAll('tr[data-pela-sugestao]'), function (tr) {
        var marcado = tr.querySelector('[data-decisao] button[aria-pressed="true"]');
        tr.removeAttribute('data-pela-sugestao');
        if (marcado) { agir(marcado, 'decidir'); desfeitas++; }
      });
      window.ucamEmLote = false;
      var avisoU = botao.closest('[data-aviso-da-acao]');
      var alvoU = document.querySelector('[data-acao="aplicar-sugestoes"]');
      var textoU = desfeitas + (desfeitas === 1 ? ' disciplina voltou' : ' disciplinas voltaram') + ' a sem decisão. O que você decidiu à mão não mudou.';
      anuncia(textoU, botao);
      if (window.ucamToast) window.ucamToast(textoU);
      if (avisoU) avisoU.remove();
      if (alvoU) alvoU.focus();
      return;
    }

    /* AÇÕES DE IA (29/09/2026: "coloque ações de IA com botões aonde achar
     * válido e que será útil"). Três regras valem para as três (ADR-049): a
     * IA RASCUNHA ou EXPLICA, nunca decide nem envia; o que ela escreve vem
     * rotulado como dela; e desfazer é um clique. No protótipo o texto sai
     * das próprias linhas da tela; na aplicação, do serviço que compara
     * ementas. */
    if (qual === 'ia-rascunhar-observacao') {
      var campoIA = document.querySelector('textarea[data-observacao]');
      if (!campoIA) return;
      var linhasIA = Array.prototype.slice.call(document.querySelectorAll('[data-decisoes] tr[data-disciplina]'));
      var pedidas = linhasIA.filter(function (tr) { return tr.getAttribute('data-decidida') === 'documento'; }).map(function (tr) { return tr.getAttribute('data-disciplina'); });
      if (!pedidas.length) {
        anuncia('Nenhuma disciplina com documento pedido: marque "Pedir documento" onde faltar ementa, e a IA rascunha o pedido.', botao);
        if (window.ucamToast) window.ucamToast('Nenhuma disciplina com documento pedido.');
        return;
      }
      var nomesIA = pedidas.length > 2 ? pedidas.slice(0, 2).join(', ') + ' e mais ' + (pedidas.length - 2) : juntaNomes(pedidas);
      var textoIA = 'Envie a ementa completa de ' + nomesIA + ', com o conteúdo programático e a carga horária, em PDF.';
      if (textoIA.length > 150) textoIA = 'Envie as ementas completas das disciplinas pedidas, com o conteúdo programático e a carga horária, em PDF.';
      campoIA.setAttribute('data-ia-anterior', campoIA.value);
      campoIA.value = textoIA;
      campoIA.dispatchEvent(new Event('input', { bubbles: true }));
      var notaIA = document.getElementById(campoIA.id + '-ia');
      if (!notaIA) {
        notaIA = document.createElement('p');
        notaIA.id = campoIA.id + '-ia';
        notaIA.className = 'ucam-ia-nota ucam-ia-nota--caixa';
        campoIA.closest('.ucam-field').appendChild(notaIA);
      }
      notaIA.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-sparkles"/></svg> Rascunho da IA a partir das disciplinas com documento pedido. Revise antes de enviar. <button type="button" class="ucam-btn ucam-btn--ghost ucam-btn--sm" data-fluxo="c" data-acao="ia-desfazer-observacao">Desfazer</button>';
      campoIA.focus();
      anuncia('Rascunho da IA no campo de observação. Revise antes de enviar.', botao);
      return;
    }
    if (qual === 'ia-desfazer-observacao') {
      var campoD = document.querySelector('textarea[data-observacao]');
      if (!campoD) return;
      campoD.value = campoD.getAttribute('data-ia-anterior') || '';
      campoD.dispatchEvent(new Event('input', { bubbles: true }));
      var notaD = document.getElementById(campoD.id + '-ia');
      if (notaD) notaD.remove();
      campoD.focus();
      anuncia('Rascunho da IA desfeito.', campoD);
      return;
    }
    if (qual === 'ia-explicar') {
      var alvoE = document.getElementById(botao.getAttribute('aria-controls'));
      if (!alvoE) return;
      var abre = botao.getAttribute('aria-expanded') !== 'true';
      alvoE.hidden = !abre;
      botao.setAttribute('aria-expanded', String(abre));
      var rotE = botao.querySelector('[data-rotulo]');
      if (rotE) rotE.textContent = abre ? 'Ocultar' : 'Por que revisar?';
      // Anuncia a partir do detalhe: o texto já está na linha, não vira toast.
      if (abre) anuncia(alvoE.textContent.trim(), alvoE);
      return;
    }
    if (qual === 'ia-verificar-documento') {
      var dlgV = botao.closest('dialog');
      var caixaV = dlgV && dlgV.querySelector('[data-ia-resultado]');
      var arqV = dlgV && dlgV.querySelector('.ucam-anexos .ucam-anexo:not(.ucam-anexo--recusado) .ucam-anexo__nome');
      if (!caixaV || !arqV) return;
      caixaV.hidden = false;
      caixaV.className = 'ucam-ia-nota ucam-ia-nota--caixa';
      caixaV.setAttribute('aria-busy', 'true');
      caixaV.innerHTML = '<svg class="ic ucam-spinner" aria-hidden="true"><use href="#i-loaderCircle"/></svg> Verificando ' + escapaHtml(arqV.textContent.trim()) + '…';
      botao.setAttribute('aria-disabled', 'true');
      botao.setAttribute('data-motivo', 'A verificação está em andamento.');
      setTimeout(function () {
        caixaV.removeAttribute('aria-busy');
        caixaV.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-sparkles"/></svg> <span><strong>Parece ser o documento pedido.</strong> O PDF menciona Direito Civil I e a carga de 80h. Quem decide é a coordenação, ao receber.</span>';
        botao.removeAttribute('aria-disabled');
        botao.removeAttribute('data-motivo');
        anuncia('Verificação da IA: parece ser o documento pedido. O PDF menciona Direito Civil I e a carga de 80h.', caixaV);
      }, 1400);
      return;
    }

    if (qual === 'salvar-rascunho') {
      var rasc = document.querySelector('[data-rascunho]');
      if (rasc) { rasc.hidden = false; rasc.textContent = 'Rascunho salvo às ' + hora() + '.'; }
      anuncia('Rascunho salvo às ' + hora() + '. A análise continua aberta.', botao);
      return rotuloTemporario(botao, 'Salvo');
    }

    if (qual === 'finalizar-analise') {
      var tot = totaisIsencao(botao);
      var seloS = document.querySelector('[data-selo-situacao]');
      // Com documento pedido a análise NÃO fecha: a solicitação inteira espera
      // o candidato, com prazo, e as decisões tomadas ficam como estão.
      if (tot.documento) {
        var obsP = document.querySelector('textarea[data-observacao]');
        seloIsencao(seloS, 'espera', 'Aguardando candidato');
        registraAtividade(botao, 'Documento pedido ao candidato, prazo até ' + prazoIsencao(),
          (obsP && obsP.value.trim()) || ('Falta documento para ' + juntaNomes(tot.aguardam) + '.'), 'send', 'warning');
        /* O PEDIDO MUDA A TELA (28/09/2026: "o botão retorna pro mesmo
         * jeito"). Antes o primário dizia "Pedido enviado" por um instante e
         * voltava a ser "Enviar pedido ao candidato", como se nada tivesse
         * saído. Agora a tela assume a espera: cada decisão vira selo fixo (a
         * pedida, "Aguardando documento"), as ações de trabalho saem e um
         * aviso fica com o prazo e o que foi pedido. */
        fixaDecisoes();
        ['salvar-rascunho', 'finalizar-analise', 'aplicar-sugestoes', 'enviar-observacao'].forEach(function (a) {
          Array.prototype.forEach.call(document.querySelectorAll('[data-acao="' + a + '"]'), function (b) { b.hidden = true; });
        });
        if (obsP) obsP.readOnly = true;
        var textoP = 'Pedido enviado ao candidato às ' + hora() + '. A solicitação espera até ' + prazoIsencao() + ' o documento de ' + juntaNomes(tot.aguardam) +
          '; as ' + (tot.isentas + tot.nao) + ' decisões tomadas ficam salvas. Quando o documento chegar, a análise volta à fila.';
        avisa(textoP, document.querySelector('[data-decisoes]') || seloS || botao, 'warning');
        trocaDicas('pedido');
        var ecoPed = document.querySelector('[data-pendentes-eco]');
        if (ecoPed) ecoPed.textContent = 'Espera o documento até ' + prazoIsencao();
        paraIrFalta(true);
        var tituloP = document.querySelector('.ucam-viewbar__titulo');
        if (tituloP) { tituloP.setAttribute('tabindex', '-1'); tituloP.focus(); }
        anuncia(textoP, botao);
        return eco(seloS);
      }
      seloIsencao(seloS, 'success', 'Concluída');
      Array.prototype.forEach.call(document.querySelectorAll('[data-acao="salvar-rascunho"], [data-acao="finalizar-analise"], [data-acao="aplicar-sugestoes"], [data-acao="enviar-observacao"], [data-decisao] button'), function (b) {
        b.setAttribute('aria-disabled', 'true'); b.setAttribute('title', 'Análise concluída');
      });
      /* A TELA MUDA COM A ANÁLISE (25/09/2026: "ao finalizar análise o aluno
       * continua igual, os componentes também, reaja com o estado"). Cada
       * decisão vira selo fixo — o mesmo desenho da consulta de uma análise
       * concluída —, os botões de trabalho saem, e um aviso fica com o
       * resumo, porque o número de isentas é o que se consulta depois. */
      fixaDecisoes();
      ['salvar-rascunho', 'finalizar-analise', 'aplicar-sugestoes'].forEach(function (a) {
        Array.prototype.forEach.call(document.querySelectorAll('[data-acao="' + a + '"]'), function (b) { b.hidden = true; });
      });
      var textoFim = 'Análise concluída às ' + hora() + ': ' + tot.isentas + (tot.isentas === 1 ? ' isenta' : ' isentas') + ' e ' + tot.nao + (tot.nao === 1 ? ' não isenta' : ' não isentas') + '. O candidato recebeu o resultado por e-mail.';
      avisa(textoFim, document.querySelector('[data-decisoes]') || seloS || botao, 'success');
      trocaDicas('concluida');
      var ecoFim = document.querySelector('[data-pendentes-eco]');
      if (ecoFim) ecoFim.textContent = tot.isentas + ' de ' + tot.total + ' isentas';
      paraIrFalta(true);
      var tituloTela = document.querySelector('.ucam-viewbar__titulo');
      if (tituloTela) { tituloTela.setAttribute('tabindex', '-1'); tituloTela.focus(); }
      anuncia(textoFim, botao);
      return eco(seloS);
    }

    if (qual === 'enviar-observacao') {
      var campoO = document.querySelector('textarea[data-observacao]');
      if (!campoO || !campoO.value.trim()) { anuncia('Escreva a observação antes de enviar.', botao); if (campoO) campoO.focus(); return; }
      seloIsencao(document.querySelector('[data-selo-situacao]'), 'espera', 'Aguardando candidato');
      registraAtividade(botao, 'Observação enviada ao candidato', campoO.value.trim(), 'send', 'warning');
      anuncia('Observação enviada. A situação passou a Aguardando candidato.', botao);
      // No diálogo (análise da isenção) o envio FECHA: o rótulo temporário
      // ficaria atrás do pano de fundo, e quem confirma é o aviso.
      var dlgO = botao.closest('dialog');
      if (dlgO) {
        dlgO.close();
        if (window.ucamToast) window.ucamToast('Observação enviada ao candidato.');
        return;
      }
      return rotuloTemporario(botao, 'Enviada');
    }

    if (qual === 'notificar-candidato') {
      // Sem canal no texto: por onde o aviso sai é regra em aberto (e-mail,
      // Portal, SMS). O cartão de documentos passa a dizer o aviso de agora.
      /* O SEGUNDO AVISO SE DIZ SEGUNDO (28/09/2026). O botão virava
       * "Notificado" e continuava ativo: cada toque mandava outro aviso sem
       * dizer, e a atividade ganhava duas linhas iguais. Agora o rótulo passa
       * a "Notificar de novo" e a atividade conta: "2º aviso…". */
      var nAviso = (Number(botao.getAttribute('data-avisos')) || 0) + 1;
      botao.setAttribute('data-avisos', String(nAviso));
      var ordem = nAviso > 1 ? nAviso + 'º aviso' : 'Aviso';
      registraAtividade(botao, ordem + ' de documentos enviado', 'Faltam o histórico escolar e as ementas.', 'send', 'info');
      var ultimoAviso = document.querySelector('#is-sem-docs .ucam-empty__description');
      if (ultimoAviso) ultimoAviso.textContent = ultimoAviso.textContent.split('.')[0] + '. Último aviso: hoje, às ' + hora() + '.';
      trocaRotulo(botao, 'Notificar de novo');
      anuncia(ordem + ' enviado às ' + hora() + '. Ele entrou na atividade.', botao);
      return eco(botao);
    }

    /* O DOCUMENTO PEDIDO, ENVIADO (acompanhamento do candidato, 28/09/2026).
     * O diálogo escolhe o arquivo e mostra o tile; o "Enviar" dele devolve o
     * clique a este botão (dialogoScript, data-confirmado). Aqui a tela muda
     * como a solicitação muda: o selo vai a Em análise, o aviso amarelo dá
     * lugar à confirmação com data e hora, a disciplina que esperava volta a
     * Em análise e o arquivo entra em Documentos enviados. Antes o arquivo
     * ficava "anexado" e nada mais mudava — a tela seguia pedindo o que já
     * tinha chegado. */
    if (qual === 'enviar-documento') {
      var dlgE = document.getElementById(botao.getAttribute('data-abre-dialogo'));
      var tileE = dlgE && dlgE.querySelector('.ucam-anexos .ucam-anexo:not(.ucam-anexo--recusado)');
      if (!tileE) return;
      var nomeE = (tileE.querySelector('.ucam-anexo__nome') || {}).textContent || 'documento';
      var apoioE = (tileE.querySelector('.ucam-anexo__apoio') || {}).textContent || '';
      var descE = dlgE.querySelector('input[type="text"]');
      // A descrição que a pessoa escreveu diz mais que o tamanho: toma o lugar dele, não se soma.
      var formatoE = descE && descE.value.trim() ? apoioE.split(' · ')[0] + ' · ' + descE.value.trim().toLowerCase() : apoioE;
      var hoje = new Date();
      var diaE = ('0' + hoje.getDate()).slice(-2) + '/' + ('0' + (hoje.getMonth() + 1)).slice(-2);
      var listaE = document.querySelector('ul[data-anexos][aria-label="Documentos enviados"]');
      if (listaE) {
        var idE = 'is-cx' + (listaE.children.length + 1);
        var liE = document.createElement('li');
        liE.className = 'ucam-anexo';
        liE.innerHTML = '<span class="ucam-anexo__figura" aria-hidden="true"><svg class="ic" aria-hidden="true"><use href="#i-fileText"/></svg></span>' +
          '<span class="ucam-anexo__corpo"><button class="ucam-anexo__nome" type="button" aria-describedby="' + idE + '" data-fluxo="c" data-acao="baixar-anexo"><span class="ucam-id"></span></button>' +
          '<span class="ucam-anexo__apoio" id="' + idE + '"></span></span>';
        liE.querySelector('.ucam-id').textContent = nomeE.trim();
        liE.querySelector('.ucam-anexo__nome').title = nomeE.trim();
        liE.querySelector('.ucam-anexo__apoio').textContent = formatoE;
        liE.querySelector('.ucam-anexo__nome').title = nomeE.trim() + ' — enviado em ' + diaE;
        listaE.appendChild(liE);
        eco(liE);
      }
      // O diálogo volta vazio para a próxima vez.
      Array.prototype.forEach.call(dlgE.querySelectorAll('.ucam-anexos'), function (u) { u.remove(); });
      exigeAnexo(dlgE);
      seloIsencao(document.querySelector('[data-selo-situacao]'), 'info', 'Em análise');
      Array.prototype.forEach.call(document.querySelectorAll('[data-aguarda-documento]'), function (td) {
        td.innerHTML = '<span class="ucam-badge ucam-badge--info"><span class="ucam-badge__ponto" aria-hidden="true"></span>Em análise</span>';
        td.removeAttribute('data-aguarda-documento');
      });
      trocaDicas('enviado');
      var metaEnv = document.querySelector('[data-meta-estado]');
      if (metaEnv) metaEnv.textContent = 'Documento enviado · em análise';
      // As ETAPAS do cartão do aluno andam: Documentos fecha, a Análise vira a atual.
      Array.prototype.forEach.call(document.querySelectorAll('[data-etapa-enviado]'), function (li) {
        var est = li.getAttribute('data-etapa-enviado');
        li.className = 'ucam-stepper__passo ucam-stepper__passo--' + est;
        if (est === 'current') li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
        var marc = li.querySelector('.ucam-stepper__marcador');
        if (marc && est === 'done') marc.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>';
        var sr = li.querySelector('.ucam-sr-only');
        if (sr) sr.textContent = sr.textContent.replace(/, (atual|pendente)$/, est === 'done' ? ', concluída' : ', atual');
      });
      // A barra de andamento do candidato acompanha: o que aguardava
      // documento volta a "em análise".
      Array.prototype.forEach.call(document.querySelectorAll('[data-valor-enviado]'), function (seg) {
        seg.style.setProperty('--ucam-progress-valor', seg.getAttribute('data-valor-enviado'));
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-rotulo-enviado]'), function (b) {
        b.setAttribute('aria-label', b.getAttribute('data-rotulo-enviado'));
      });
      var alertaE = botao.closest('.ucam-alert');
      var textoE = 'Documento enviado em ' + diaE + ' às ' + hora() + '. A coordenação volta a analisar sua solicitação.';
      if (alertaE) {
        alertaE.className = 'ucam-alert ucam-alert--success';
        alertaE.setAttribute('tabindex', '-1');
        alertaE.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-circleCheck"/></svg><div class="ucam-alert__corpo"><strong></strong> <span></span></div>';
        alertaE.querySelector('strong').textContent = 'Documento enviado em ' + diaE + ' às ' + hora() + '.';
        alertaE.querySelector('.ucam-alert__corpo span').textContent = nomeE.trim() + ' chegou. A coordenação volta a analisar sua solicitação.';
        alertaE.focus();
        eco(alertaE);
      }
      // Anuncia a partir do alerta: o botão saiu da página junto com o aviso.
      anuncia(textoE, alertaE || document.querySelector('[data-selo-situacao]'));
      if (window.ucamToast) window.ucamToast(textoE);
      return;
    }

    if (qual === 'tentar-analise') {
      /* O PEDIDO CONTINUA VISÍVEL (28/09/2026). O botão "Falhou" É o selo
       * (.ucam-badge--acao): a versão anterior trocava a classe dele e em
       * seguida o escondia, e a célula ficava vazia — a pessoa pedia de novo
       * e a tabela deixava de dizer qualquer coisa. Agora o botão dá lugar a
       * um selo "Em processamento" que gira (ucam-spinner; parado com
       * movimento reduzido), e o resultado chega na MESMA célula: vira
       * "Disponível" e é anunciado com o nome do candidato. */
      var linhaT = botao.closest('tr');
      var nomeT = linhaT && linhaT.querySelector('.td--pessoa__nome');
      nomeT = nomeT ? nomeT.textContent.trim() : '';
      var seloT = document.createElement('span');
      seloT.className = 'ucam-badge ucam-badge--neutral';
      seloT.tabIndex = -1;
      seloT.innerHTML = '<svg class="ic ucam-spinner" aria-hidden="true"><use href="#i-loaderCircle"/></svg>Em processamento';
      var celulaT = botao.parentElement;
      if (celulaT) celulaT.setAttribute('aria-busy', 'true');
      // Anuncia ANTES de trocar: é o botão (data-fluxo=c) que leva ao toast.
      anuncia('Análise automatizada pedida de novo' + (nomeT ? ' para ' + nomeT : '') + '. Em processamento.', botao);
      botao.replaceWith(seloT);
      seloT.focus({ preventScroll: true });
      eco(seloT);
      setTimeout(function () {
        // Neutro: sugestão pronta é o caminho normal; cor só na falha (ADR-050).
        seloT.className = 'ucam-badge ucam-badge--neutral';
        seloT.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-circleCheck"/></svg>Disponível';
        if (celulaT) celulaT.removeAttribute('aria-busy');
        var prontaT = 'Sugestão disponível' + (nomeT ? ' para ' + nomeT : '') + '.';
        anuncia(prontaT, seloT);
        if (window.ucamToast) window.ucamToast(prontaT);
        eco(seloT);
      }, 4000);
      return;
    }

    if (qual === 'reabrir-analise') {
      var seloR = document.querySelector('[data-selo-situacao]');
      seloIsencao(seloR, 'info', 'Aguardando análise');
      Array.prototype.forEach.call(document.querySelectorAll('[aria-disabled="true"][title="Análise concluída"]'), function (b) {
        b.removeAttribute('aria-disabled'); b.removeAttribute('title');
      });
      registraAtividade(botao, 'Análise reaberta', 'A solicitação voltou à fila; as decisões se alteram na análise.', 'refreshCw', 'warning');
      // Na consulta não há decisão a destravar: Reabrir não se repete, e
      // quem quer mudar uma decisão vai à análise pelo link que a tela traz.
      botao.setAttribute('aria-disabled', 'true');
      botao.setAttribute('title', 'Análise já reaberta');
      var irAnalise = document.querySelector('[data-reaberta]');
      if (irAnalise) irAnalise.hidden = false;
      // O PARECER REABERTO NÃO SE BAIXA (28/09/2026): ele deixou de valer no
      // ato de reabrir, e baixar o antigo entregaria uma decisão desfeita.
      // Fica indisponível com o motivo (motivoScript); a dica da seção diz
      // o estado novo em vez de "só para consulta".
      Array.prototype.forEach.call(document.querySelectorAll('[data-acao="baixar-parecer"], [data-acao="imprimir"][data-parecer]'), function (b) {
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('data-motivo', 'A análise foi reaberta: este parecer deixou de valer. O novo sai quando ela for finalizada de novo.');
      });
      trocaDicas('reaberta');
      anuncia('Análise reaberta. A situação voltou a Aguardando análise; Abrir análise leva às decisões.', botao);
      if (irAnalise) irAnalise.focus();
      return eco(seloR);
    }

    if (qual === 'baixar-parecer') {
      anuncia('Baixando o parecer em PDF.', botao);
      return rotuloTemporario(botao, 'Baixando…');
    }
  }

  // --- eco na grade do Portal: a seção Favoritos (id grupo-frequentes) --------
  function ecoFrequentes(botao, alvo, fixado) {
    var secao = document.getElementById('grupo-frequentes');
    if (!secao) return;
    var grade = secao.querySelector('.ucam-grid');
    if (!grade) return;
    var dentro = Array.prototype.filter.call(grade.querySelectorAll('.ucam-card'), function (c) {
      var b = c.querySelector('button[aria-pressed]');
      var a = b && alvoDe(b);
      return a && a.alvo === alvo;
    });
    if (fixado && !dentro.length) {
      var card = botao.closest('.ucam-card');
      if (card) {
        var copia = card.cloneNode(true);
        // Em Favoritos o cartão leva a UNIDADE como apoio: o mesmo sistema
        // existe em até quatro delas, e o nome sozinho não diz qual. O rótulo
        // já a traz entre parênteses — "Protocolo (Rio)".
        var unidade = /\\(([^)]+)\\)$/.exec(alvo);
        var texto = copia.querySelector('.ucam-card__cabecalho-texto');
        if (unidade && texto) {
          var apoio = texto.querySelector('.ucam-card__apoio');
          var legado = apoio && /Legado/.test(apoio.textContent);
          if (apoio) apoio.remove();
          apoio = document.createElement('span');
          apoio.className = 'ucam-card__apoio';
          apoio.textContent = unidade[1] + (legado ? ' · legado' : '');
          texto.appendChild(apoio);
        }
        grade.appendChild(copia);
        eco(copia);
      }
    }
    if (!fixado) dentro.forEach(function (c) { c.remove(); });
    var n = grade.querySelectorAll('.ucam-card').length;
    var contagem = secao.querySelector('.ucam-section__contagem');
    if (contagem) contagem.textContent = plural(n, 'fixado', 'fixados');
    // Grupo vazio não fica: um título "Favoritos" sobre nada é a
    // mesma coisa que o grupo Favoritos da navegação não emite.
    secao.hidden = n === 0;
  }

  // --- eco na navegação: o grupo Favoritos -----------------------------------
  function grupoFavoritos(criar) {
    var lista = document.querySelector('.ucam-nav__fixados');
    if (lista || !criar) return lista;
    var nav = document.querySelector('.ucam-nav__scroll') || document.querySelector('.ucam-nav');
    if (!nav) return null;
    var id = 'nav-favoritos-' + Date.now();
    var grupo = document.createElement('div');
    grupo.className = 'ucam-nav__group';
    grupo.innerHTML =
      '<button class="ucam-nav__group-title ucam-nav__group-title--recolhivel" type="button" aria-expanded="true" aria-controls="' + id + '" data-ramo>' +
      '<span>Favoritos</span><svg class="ic ucam-nav__chevron" aria-hidden="true"><use href="#i-chevronDown"/></svg></button>' +
      '<div class="ucam-nav__fixados" id="' + id + '"></div>';
    var primeiro = nav.querySelector('.ucam-nav__group');
    nav.insertBefore(grupo, primeiro || null);
    return grupo.querySelector('.ucam-nav__fixados');
  }

  function itemFavorito(alvo) {
    return Array.prototype.filter.call(document.querySelectorAll('.ucam-nav__fixado'), function (f) {
      var b = f.querySelector('.ucam-nav__desfixar');
      var a = b && alvoDe(b);
      return a && a.alvo === alvo;
    })[0] || null;
  }

  function ecoNavegacao(alvo, fixado) {
    var atual = itemFavorito(alvo);
    if (!fixado) {
      if (!atual) return;
      var lista = atual.parentElement;
      atual.remove();
      if (lista && !lista.children.length) {
        var grupo = lista.closest('.ucam-nav__group');
        if (grupo) grupo.remove();
      }
      return;
    }
    if (atual) return;
    var fixados = grupoFavoritos(true);
    if (!fixados) return;
    var el = document.createElement('div');
    el.className = 'ucam-nav__fixado';
    el.innerHTML =
      '<a class="ucam-nav__item" href="' + (location.hash || '#') + '" aria-current="page"><span></span></a>' +
      '<button class="ucam-btn ucam-btn--ghost ucam-btn--icon ucam-btn--sm ucam-nav__desfixar" type="button" aria-pressed="true"><svg class="ic" aria-hidden="true"><use href="#i-star"/></svg></button>';
    el.querySelector('span').textContent = alvo;
    el.querySelector('button').setAttribute('aria-label', 'Remover ' + alvo + ' dos favoritos');
    fixados.appendChild(el);
  }

  // CTRL + ENTER ENVIA — o atalho que a dica do compositor promete. Estava
  // escrito na tela desde o primeiro desenho e não existia em lugar nenhum:
  // promessa em texto é promessa igual, e um atalho anunciado que não responde
  // ensina a não ler a dica. Dispara o mesmo botão do clique, para não haver
  // dois caminhos de envio que possam divergir.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return;
    var campo = e.target;
    if (!campo.closest || !campo.closest('.ucam-compositor__campo')) return;
    var enviar = (campo.closest('form') || document).querySelector('[data-acao="responder"]');
    if (!enviar) return;
    e.preventDefault();
    enviar.click();
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;

    // AÇÕES DA TELA (ADR-033). Todo botão de tela de referência declara em
    // data-fluxo o que faz: (a) é link, (b) não tem tela neste conjunto e fica
    // aria-disabled, (c) age aqui — e o eco é o próprio controle ou o registro,
    // porque toast está fora do catálogo. Os tratadores são a versão mínima que
    // faz a tela se comportar como o sistema; a aplicação troca cada um pela
    // chamada ao serviço.
    var acao = t.closest('[data-acao]');
    if (acao) {
      if (acao.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
      var qual = acao.getAttribute('data-acao');
      // A aplicação escuta aqui. preventDefault() no evento ucam:acao diz
      // "já cuidei" e nada mais corre — nem o padrão do clique.
      var evento = new CustomEvent('ucam:acao', { bubbles: true, cancelable: true, detail: { acao: qual, controle: acao } });
      if (!acao.dispatchEvent(evento)) { e.preventDefault(); return; }
      if (!REF && !UI[qual]) return; // ação de sistema fora da referência: o clique segue o seu curso
      e.preventDefault();
      agir(acao, qual);
      return;
    }

    // ESTRELA: qualquer interruptor cujo ícone é a estrela do sprite.
    var estrela = t.closest('button[aria-pressed]');
    if (estrela && estrela.querySelector('use[href="#i-star"]')) {
      var a = alvoDe(estrela);
      if (!a) return;
      var fixado = estrela.getAttribute('aria-pressed') !== 'true';
      estrelas(a.alvo).forEach(function (b) { marcar(b, fixado); });
      // data-fixou dispara o retorno de movimento só no controle clicado.
      if (fixado) estrela.setAttribute('data-fixou', '');
      else estrela.removeAttribute('data-fixou');
      if (estrela.closest('.ucam-card')) ecoFrequentes(estrela, a.alvo, fixado);
      else ecoNavegacao(a.alvo, fixado);
      // Desfixar pela navegação também solta a estrela do registro aberto,
      // se for o mesmo: estrelas(alvo) já cobriu, porque o rótulo é o mesmo.
      return;
    }

    // MOSTRAR SENHA: a ação do grupo de campo (input-group). O eco do estado
    // é o próprio campo — o tipo troca entre password e text —, o rótulo diz
    // o próximo verbo e o ícone acompanha (eye / eyeOff).
    var olho = t.closest('button[data-mostrar-senha][aria-pressed]');
    if (olho) {
      var campoSenha = document.getElementById(olho.getAttribute('aria-controls') || '');
      var mostrar = olho.getAttribute('aria-pressed') !== 'true';
      olho.setAttribute('aria-pressed', String(mostrar));
      olho.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
      var usoOlho = olho.querySelector('use');
      if (usoOlho) usoOlho.setAttribute('href', mostrar ? '#i-eyeOff' : '#i-eye');
      if (campoSenha) campoSenha.type = mostrar ? 'text' : 'password';
      return;
    }

    // VER O NÚMERO MASCARADO (23/11/2026). O olho ao lado do dado troca entre
    // a forma curta e a inteira, só naquela linha. O texto do nome diz o
    // próximo verbo, como no Mostrar senha.
    var revela = t.closest('button[data-revelar][aria-pressed]');
    if (revela) {
      var dadoR = revela.parentNode.querySelector('[data-revelar-valor]');
      var verR = revela.getAttribute('aria-pressed') !== 'true';
      if (!dadoR) return;
      if (verR) dadoR.setAttribute('data-revelar-oculto', dadoR.textContent);
      dadoR.textContent = verR ? dadoR.getAttribute('data-revelar-valor') : dadoR.getAttribute('data-revelar-oculto');
      revela.setAttribute('aria-pressed', String(verR));
      revela.setAttribute('aria-label', revela.getAttribute('aria-label').replace(verR ? 'Mostrar' : 'Ocultar', verR ? 'Ocultar' : 'Mostrar'));
      var usoR = revela.querySelector('use');
      if (usoR) usoR.setAttribute('href', verR ? '#i-eyeOff' : '#i-eye');
      return;
    }

    // LINHA QUE ABRE UMA SUBTABELA (06/10/2026). O botão da primeira célula
    // mostra e esconde a linha de detalhe que ele controla; o chevron gira
    // pela folha (aria-expanded) e o verbo do nome acessível troca junto. A
    // linha mãe leva data-aberta, que é por onde a folha e uma eventual
    // impressão sabem o que está aberto.
    // ABRIR E FECHAR TUDO (28/10/2026: "permita poder abrir e fechar tudo").
    // O chevron do cabeçalho da coluna de expansão governa a tabela inteira:
    // se alguma linha está fechada, abre todas; se todas estão abertas, fecha
    // todas. Cada linha passa pelo mesmo caminho do clique dela, então o nome
    // acessível e o data-aberta da linha-mãe trocam igual.
    var todos = t.closest('[data-expansor-todos]');
    if (todos) {
      var tabTodos = todos.closest('table');
      var filhos = tabTodos ? tabTodos.querySelectorAll('tbody .ucam-table__expansor[aria-controls]') : [];
      var abrirTodos = Array.prototype.some.call(filhos, function (b) { return b.getAttribute('aria-expanded') !== 'true' && !b.closest('tr[hidden]'); });
      Array.prototype.forEach.call(filhos, function (b) {
        if ((b.getAttribute('aria-expanded') === 'true') !== abrirTodos && !b.closest('tr[hidden]')) b.click();
      });
      expansorTodos(tabTodos);
      anuncia(abrirTodos ? 'Todas as linhas abertas.' : 'Todas as linhas fechadas.', todos);
      return;
    }

    var expansor = t.closest('.ucam-table__expansor[aria-controls]');
    if (expansor) {
      var detalhe = document.getElementById(expansor.getAttribute('aria-controls'));
      if (!detalhe) return;
      var abrir = expansor.getAttribute('aria-expanded') !== 'true';
      expansor.setAttribute('aria-expanded', String(abrir));
      detalhe.hidden = !abrir;
      var nomeExp = expansor.getAttribute('aria-label') || '';
      if (nomeExp) expansor.setAttribute('aria-label', nomeExp.replace(/^(Mostrar|Ocultar) /, abrir ? 'Ocultar ' : 'Mostrar '));
      var maeExp = expansor.closest('tr');
      if (maeExp) { if (abrir) maeExp.setAttribute('data-aberta', ''); else maeExp.removeAttribute('data-aberta'); }
      expansorTodos(expansor.closest('table'));
      return;
    }

    // MENU DA COLUNA: as opções do menu que o cabeçalho abre. Depois da
    // ação o menu fecha e o foco volta ao gatilho — menos ao ocultar, em que
    // o gatilho some junto com a coluna e o foco vai para o "Mostrar".
    var acaoCol = t.closest('.ucam-menu--coluna [data-coluna]');
    if (acaoCol) {
      if (acaoCol.getAttribute('aria-disabled') === 'true') return;
      var menuCol = acaoCol.closest('.ucam-menu--coluna');
      var thCol = menuCol.closest('th');
      var tabCol = thCol && thCol.closest('table');
      var gatCol = document.getElementById(menuCol.getAttribute('aria-labelledby') || '');
      menuCol.hidden = true;
      if (gatCol) gatCol.setAttribute('aria-expanded', 'false');
      if (!tabCol) return;
      var foco = colunaAgir(tabCol, thCol, acaoCol.getAttribute('data-coluna'), acaoCol.getAttribute('aria-checked') === 'true');
      (foco || gatCol || thCol).focus();
      return;
    }

    var reexibir = t.closest('[data-coluna-reexibir]');
    if (reexibir) {
      var barraOc = reexibir.closest('.ucam-table__ocultas');
      var alvoOc = barraOc && barraOc.nextElementSibling;
      var tabOc = alvoOc && (alvoOc.tagName === 'TABLE' ? alvoOc : alvoOc.querySelector('table'));
      if (!tabOc) return;
      var primeiro = null;
      Array.prototype.forEach.call(tabOc.querySelectorAll('[data-col][hidden]'), function (c) {
        c.hidden = false;
        if (!primeiro && c.tagName === 'TH') primeiro = c;
      });
      barraOc.remove();
      colunasArranjar(tabOc);
      var gatPrim = primeiro && primeiro.querySelector('.ucam-table__coluna');
      if (gatPrim) gatPrim.focus();
      return;
    }

    // PASSO NUMÉRICO: os botões − e + do campo de número (input-group
    // --numero). Quem soma é o próprio campo, por stepUp/stepDown: min, max e
    // step declarados no <input> valem igual para o botão e para a seta do
    // teclado, e não há segunda regra de limite para divergir. Os dois
    // eventos saem porque é o que a digitação dispararia — quem escuta o campo
    // não precisa saber que o valor veio de um botão.
    var passo = t.closest('button[data-passo]');
    if (passo) {
      var campoNum = document.getElementById(passo.getAttribute('aria-controls') || '');
      if (!campoNum || campoNum.disabled || campoNum.readOnly) return;
      if (Number(passo.getAttribute('data-passo')) > 0) campoNum.stepUp(); else campoNum.stepDown();
      campoNum.dispatchEvent(new Event('input', { bubbles: true }));
      campoNum.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    // ALTERNÂNCIA (toggle-group.json, ADR-074): cada botão liga e desliga
    // sozinho — vários podem estar ligados. O change sai no GRUPO, para quem
    // filtra ouvir um lugar só.
    // Dentro de <ucam-toggle-group> quem alterna é o Angular, não este script.
    var alterna = t.closest('.ucam-toggle-group > button[aria-pressed]');
    if (alterna && !alterna.closest('ucam-toggle-group')) {
      if (alterna.disabled || alterna.getAttribute('aria-disabled') === 'true') return;
      alterna.setAttribute('aria-pressed', alterna.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      alterna.parentElement.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    // SEGMENTED: um escolhido por grupo, e o seletor é o aria-pressed.
    var segmento = t.closest('.ucam-segmented > button[aria-pressed]');
    if (segmento) {
      Array.prototype.forEach.call(segmento.parentElement.children, function (b) {
        if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(b === segmento));
      });
      // VISTA: o segmento que carrega data-vista troca o arranjo das grades
      // da tela — "lista" põe .ucam-grid--lista em toda .ucam-grid do main,
      // "grade" tira. O cartão não muda; só o lugar das coisas dentro dele.
      var vista = segmento.getAttribute('data-vista');
      if (vista) {
        var raiz = segmento.closest('.ucam-main') || segmento.closest('.ucam-shell') || document;
        Array.prototype.forEach.call(raiz.querySelectorAll('.ucam-grid'), function (g) {
          g.classList.toggle('ucam-grid--lista', vista === 'lista');
        });
      }
      return;
    }

    // SEÇÃO RECOLHÍVEL: o estado mora no aria-expanded do gatilho e no hidden
    // da região, e a contagem fica visível com a seção fechada (section-bar).
    var gatilho = t.closest('.ucam-section__gatilho[aria-controls]');
    if (gatilho) {
      var regiao = document.getElementById(gatilho.getAttribute('aria-controls'));
      var aberto = gatilho.getAttribute('aria-expanded') === 'true';
      gatilho.setAttribute('aria-expanded', String(!aberto));
      if (regiao) regiao.hidden = aberto;
      atualizaRecolherTodas();
      return;
    }

    // RECOLHER TODAS: interruptor sem aria-expanded, porque atua sobre várias
    // regiões; o que ele anuncia é o próximo verbo.
    var todas = t.closest('[data-recolher-todas]');
    if (todas) {
      var gatilhos = document.querySelectorAll('.ucam-section__gatilho[aria-controls]');
      var algumAberto = Array.prototype.some.call(gatilhos, function (g) { return g.getAttribute('aria-expanded') === 'true'; });
      Array.prototype.forEach.call(gatilhos, function (g) {
        g.setAttribute('aria-expanded', String(!algumAberto));
        var r = document.getElementById(g.getAttribute('aria-controls'));
        if (r) r.hidden = algumAberto;
      });
      atualizaRecolherTodas();
    }
  });

  function atualizaRecolherTodas() {
    var todas = document.querySelector('[data-recolher-todas]');
    if (!todas) return;
    var gatilhos = document.querySelectorAll('.ucam-section__gatilho[aria-controls]');
    var algumAberto = Array.prototype.some.call(gatilhos, function (g) { return g.getAttribute('aria-expanded') === 'true'; });
    todas.textContent = algumAberto ? 'Recolher todas' : 'Expandir todas';
  }
})();
`.trim();

/**
 * "Mostrar todos os N valores" da lista de descrição em layout painel
 * (description-list.json, prop visibleCount).
 *
 * O estado mora em dois lugares que precisam concordar: o aria-expanded do
 * botão e o hidden de cada par além do corte (data-alem). O rótulo troca
 * entre os dois spans do botão — data-fechado e data-aberto — em vez de ser
 * reescrito, para o número continuar no HTML e não numa string do script.
 */
/**
 * A META QUE QUEBROU (28/09/2026). O ponto médio separa a meta do título na
 * MESMA linha; quando a fileira quebra e a meta abre a linha de baixo, o
 * ponto lê como marcador de lista ("· Abra uma solicitação…", fila a 768px).
 * A folha não sabe se um item de flex quebrou: aqui se mede — a meta começa
 * abaixo do fim do vizinho visível anterior — e se marca data-quebrada.
 */
export const viewbarScript = `
(function () {
  function mede() {
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-viewbar__meta'), function (m) {
      var ant = m.previousElementSibling;
      while (ant && (ant.hidden || !ant.getClientRects().length)) ant = ant.previousElementSibling;
      var quebrou = !!ant && m.getClientRects().length > 0 &&
        m.getBoundingClientRect().top >= ant.getBoundingClientRect().bottom - 1;
      if (quebrou) m.setAttribute('data-quebrada', ''); else m.removeAttribute('data-quebrada');
    });
    // O NOME DO SISTEMA NA FAIXA inteiro ou nenhum: a 375px, com a lupa, ele
    // cortava em "Isen…". Não cabendo, sai da vista (continua sendo o nome
    // acessível do link) e a marquinha fica sozinha — o nome está no
    // cabeçalho da gaveta, a um toque.
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-appbar__system'), function (s) {
      s.removeAttribute('data-cortado');
      if (s.scrollWidth > s.clientWidth + 1) s.setAttribute('data-cortado', '');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mede); else mede();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mede);
  var t = null;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(mede, 80); });
})();
`.trim();

export const descricaoScript = `
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-mostrar-todos]');
    if (!b) return;
    var lista = document.getElementById(b.getAttribute('aria-controls'));
    if (!lista) return;
    var aberto = b.getAttribute('aria-expanded') === 'true';
    Array.prototype.forEach.call(lista.querySelectorAll('[data-alem]'), function (par) {
      par.hidden = aberto;
    });
    b.setAttribute('aria-expanded', String(!aberto));
    var fechado = b.querySelector('[data-fechado]');
    var abertoEl = b.querySelector('[data-aberto]');
    if (fechado) fechado.hidden = !aberto;
    if (abertoEl) abertoEl.hidden = aberto;
  });
})();
`;

/**
 * O filtro da linha do tempo por natureza (ADR-036). O controle é um
 * .ucam-segmented com data-timeline-filtro e aria-controls apontando o <ol>;
 * cada botão traz data-valor (todos, mensagem, evento) e cada item, data-tipo.
 *
 * Depois de filtrar, dois acertos que o CSS sozinho não faz: a fase que ficou
 * sem nenhum item visível some junto (um rótulo sem nada embaixo diz que a
 * fase está vazia, e não está), e data-fim vai para o último item visível,
 * para o fio não descer até o nada.
 */
export const linhaDoTempoScript = `
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-timeline-filtro] button[data-valor]');
    if (!b) return;
    var grupo = b.closest('[data-timeline-filtro]');
    var tl = document.getElementById(grupo.getAttribute('aria-controls'));
    if (!tl) return;
    var valor = b.getAttribute('data-valor');
    Array.prototype.forEach.call(grupo.querySelectorAll('button[data-valor]'), function (x) {
      x.setAttribute('aria-pressed', String(x === b));
    });
    var fase = null, faseTemItem = false, ultimo = null;
    function fecharFase() { if (fase) fase.hidden = !faseTemItem; }
    Array.prototype.forEach.call(tl.children, function (li) {
      if (li.classList.contains('ucam-timeline__grupo')) {
        fecharFase();
        fase = li;
        faseTemItem = false;
        return;
      }
      li.removeAttribute('data-fim');
      var ve = valor === 'todos' || li.getAttribute('data-tipo') === valor;
      li.hidden = !ve;
      if (ve) { faseTemItem = true; ultimo = li; }
    });
    fecharFase();
    if (ultimo && ultimo !== tl.lastElementChild) ultimo.setAttribute('data-fim', '');
  });
})();
`;

/**
 * AS ABAS — a tira de recortes que existia na marcação e em lugar nenhum.
 *
 * A caixa de entrada nasceu com role=tablist, quatro role=tab, aria-selected e
 * o roving tabindex escrito à mão. Clicar não trocava recorte nenhum: a tira
 * prometia quatro filas e entregava sempre a mesma, e a seta do teclado — que
 * é quem anda entre abas — não andava. O Trilho B (UcamTabs) faz isto desde o
 * primeiro dia; aqui é a mesma máquina, delegada no documento.
 *
 * DOIS ARRANJOS, um script:
 *   - uma aba por painel: cada aria-controls aponta um id diferente, e só o
 *     painel da aba escolhida fica visível;
 *   - um painel para todas as abas (o caso da caixa de entrada): dentro dele,
 *     o que traz data-aba pertence ao recorte que o token nomeia, e o resto é
 *     moldura — o rodapé de atalhos, o painel de leitura — que fica de pé em
 *     qualquer recorte. Lista que perde todos os itens some junto: um <ul>
 *     vazio com a moldura em volta parece defeito, não recorte vazio.
 *
 * O contrato (tabs.json) pede ativação AUTOMÁTICA por padrão, que é a seta já
 * selecionando, e manual quando a troca dispara consulta — `data-ativacao="manual"`
 * na tira. E pede uma parada de tabulação só: Tab entra e sai da tira, a seta
 * anda dentro.
 */
export const abasScript = `
(function () {
  function abas(tira) {
    return Array.prototype.filter.call(tira.querySelectorAll('[role="tab"]'), function (a) {
      return a.closest('[role="tablist"]') === tira;
    });
  }

  function painelDe(aba) {
    return document.getElementById(aba.getAttribute('aria-controls') || '');
  }

  function paineisDe(tira) {
    var vistos = [];
    abas(tira).forEach(function (a) {
      var p = painelDe(a);
      if (p && vistos.indexOf(p) < 0) vistos.push(p);
    });
    return vistos;
  }

  function tokens(el) {
    return (el.getAttribute('data-aba') || '').split(' ').filter(Boolean);
  }

  /* O recorte DENTRO de um painel só. Quem não traz data-aba é moldura e não
   * se mexe; quem traz aparece no recorte que o token nomeia. */
  function recortar(painel, valor) {
    Array.prototype.forEach.call(painel.querySelectorAll('[data-aba]'), function (el) {
      var dentro = !valor || tokens(el).indexOf(valor) >= 0;
      el.hidden = !dentro;
      // O filtro da tela (filtroScript) não pode devolver à vista o que o
      // recorte tirou: a marca diz de quem é o hidden.
      if (dentro) el.removeAttribute('data-fora-do-recorte');
      else el.setAttribute('data-fora-do-recorte', '');
    });
    Array.prototype.forEach.call(painel.querySelectorAll('.ucam-list, .ucam-grid, table'), function (lista) {
      var itens = lista.tagName === 'TABLE'
        ? (lista.tBodies[0] ? Array.prototype.slice.call(lista.tBodies[0].rows) : [])
        : Array.prototype.filter.call(lista.children, function (n) { return n.nodeType === 1; });
      if (!itens.length || !itens.some(function (i) { return i.hasAttribute('data-aba'); })) return;
      lista.hidden = !itens.some(function (i) { return !i.hidden; });
    });
  }

  function selecionar(tira, aba) {
    var lista = abas(tira);
    lista.forEach(function (x) {
      var sim = x === aba;
      x.setAttribute('aria-selected', String(sim));
      x.tabIndex = sim ? 0 : -1;
    });
    var paineis = paineisDe(tira);
    if (paineis.length > 1) {
      var meu = painelDe(aba);
      paineis.forEach(function (p) { p.hidden = p !== meu; });
      if (meu) meu.setAttribute('aria-labelledby', aba.id);
    } else if (paineis.length === 1) {
      recortar(paineis[0], aba.getAttribute('data-valor'));
      // O filtro da tela (filtroScript) reaplica o que estiver escolhido no
      // recorte novo: sem isso, trocar de aba devolvia à vista o que o filtro
      // tinha tirado (14/10/2026, caixa do Protocolo com o recorte de período).
      document.dispatchEvent(new CustomEvent('ucam-recorte'));
      // O painel é um só e passa a ser rotulado pela aba da vez: aria-labelledby
      // preso na primeira aba faz o leitor anunciar a fila errada.
      paineis[0].setAttribute('aria-labelledby', aba.id);
    }
  }

  function manual(tira) {
    return tira.getAttribute('data-ativacao') === 'manual';
  }

  // Só a tira do componente: ver o cabeçalho deste bloco.
  function tiraDe(aba) {
    var tira = aba.closest('[role="tablist"]');
    return tira && tira.classList.contains('ucam-tabs') ? tira : null;
  }

  document.addEventListener('click', function (e) {
    var aba = e.target.closest && e.target.closest('[role="tab"]');
    if (!aba || aba.getAttribute('aria-disabled') === 'true') return;
    var tira = tiraDe(aba);
    if (!tira) return;
    selecionar(tira, aba);
  });

  document.addEventListener('keydown', function (e) {
    var aba = e.target.closest && e.target.closest('[role="tab"]');
    if (!aba) return;
    var tira = tiraDe(aba);
    if (!tira) return;
    var lista = abas(tira);
    var i = lista.indexOf(aba);
    var destino = i;
    if (e.key === 'ArrowRight') destino = (i + 1) % lista.length;
    else if (e.key === 'ArrowLeft') destino = (i - 1 + lista.length) % lista.length;
    else if (e.key === 'Home') destino = 0;
    else if (e.key === 'End') destino = lista.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selecionar(tira, aba);
      return;
    } else return;
    e.preventDefault();
    // O foco vai ANTES da seleção: no modo manual a seleção não acontece, e o
    // foco tem de ir de qualquer forma.
    lista[destino].tabIndex = 0;
    lista[destino].focus();
    if (!manual(tira)) selecionar(tira, lista[destino]);
  });

  // Na carga, o recorte escrito na marcação passa a valer de verdade: sem isto
  // a tela nasce com a aba certa acesa e os itens de todas as filas à vista.
  Array.prototype.forEach.call(document.querySelectorAll('.ucam-tabs[role="tablist"]'), function (tira) {
    var atual = abas(tira).filter(function (a) { return a.getAttribute('aria-selected') === 'true'; })[0];
    if (atual) selecionar(tira, atual);
  });
})();

/* CONTROLE QUE É DE UMA ABA SÓ (leva 4, 23/10/2026). Na tela Acesso o filtro
 * de menu, o "Copiar de outro grupo" e o recorte Concedidos ficam no cabeçalho
 * e só têm sentido na aba Menus. data-so-com="<id do painel>" os esconde
 * enquanto aquele painel está escondido, para a aba Integrantes não oferecer
 * filtro que não filtra nada. */
(function () {
  function sincroniza() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-so-com]'), function (el) {
      var p = document.getElementById(el.getAttribute('data-so-com'));
      if (p) el.hidden = p.hidden;
    });
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[role="tab"]')) setTimeout(sincroniza, 0);
  });
  document.addEventListener('keyup', function (e) {
    if (e.target.closest && e.target.closest('[role="tab"]')) setTimeout(sincroniza, 0);
  });
  sincroniza();
})();

/* BUSCA NO CATÁLOGO (leva 4, 24/10/2026). Em [data-catalogo], o campo
 * [data-busca-catalogo] esconde os itens de lista que não contêm o termo,
 * sem acento e sem caixa, e o cartão de assunto que ficar sem nenhum. É o que
 * permite à lateral de Relatórios ficar só com os recentes: procurar um
 * relatório entre 21 é trabalho do catálogo, não de 15 itens de menu. */
(function () {
  var norm = function (x) { return x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  document.addEventListener('input', function (e) {
    var campo = e.target.closest && e.target.closest('[data-busca-catalogo]');
    if (!campo) return;
    var raiz = document.querySelector('[data-catalogo]');
    if (!raiz) return;
    var termo = norm(campo.value.trim()), achados = 0;
    Array.prototype.forEach.call(raiz.querySelectorAll('.ucam-card'), function (cartao) {
      var itens = cartao.querySelectorAll('.ucam-list-item'), vistos = 0;
      Array.prototype.forEach.call(itens, function (li) {
        var ok = !termo || norm(li.textContent).indexOf(termo) >= 0;
        li.hidden = !ok; if (ok) vistos++;
      });
      if (itens.length) cartao.hidden = vistos === 0;
      achados += vistos;
    });
    var vazio = document.querySelector('[data-catalogo-vazio]');
    if (vazio) vazio.hidden = achados > 0;
    var eco = document.querySelector('[data-catalogo-eco]');
    if (eco) eco.textContent = termo ? achados + (achados === 1 ? ' relatório encontrado' : ' relatórios encontrados') : '';
  });
})();
`;

/**
 * A LISTA QUE ESCOLHE — Grupo × Menu do Gerencial.
 *
 * A coluna dos oito grupos era decoração: a seleção estava cravada em
 * "Secretaria Acadêmica", os itens não tinham controle nenhum e clicar em
 * outro grupo não fazia nada. A barra de 4px do item escolhido, de 19/09,
 * piorou o silêncio: ela PROMETE que a lista escolhe.
 *
 * Cada item carrega os dados do grupo em data-dados — quantos menus por
 * aplicação e, linha a linha das duas tabelas abertas, se é concedido e
 * desde quando. Trocar de grupo reescreve: o título e a contagem do cabeçalho, a contagem
 * das seis seções, as caixas e as datas das duas tabelas, os rótulos que
 * nomeiam o grupo, o selo de não salvo e o rodapé de alterações.
 *
 * O que NÃO faz: salvar. É tela de referência; o que ela precisa provar é
 * que a escolha governa o painel.
 */
export const grupoMenuScript = `
(function () {
  var TOTAL_MENUS = 142;

  function conta(c, t) { return c === 0 ? 'nenhum de ' + t : c + ' de ' + t + ' concedidos'; }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }

  /** As caixas do cabeçalho em três estados, como no marcar todos. */
  function sincronizaCabeca(tabela) {
    var topo = tabela.querySelector('thead .th--selecao input[type="checkbox"]');
    if (!topo) return;
    var cx = Array.prototype.filter.call(tabela.querySelectorAll('tbody .td--selecao input[type="checkbox"]'), function (c) {
      return !c.closest('[hidden]') && !c.disabled;
    });
    var m = cx.filter(function (c) { return c.checked; }).length;
    topo.checked = m > 0 && m === cx.length;
    topo.indeterminate = m > 0 && m < cx.length;
    if (topo.indeterminate) topo.setAttribute('data-indeterminate', 'true');
    else topo.removeAttribute('data-indeterminate');
  }

  function aplica(dados) {
    var meta = document.querySelector('[data-campo="meta"]');
    if (meta) meta.textContent = dados.menus + ' de ' + TOTAL_MENUS + ' menus';
    // O título é o grupo: é de quem são as permissões na tela.
    var titulo = document.querySelector('[data-campo="grupo-titulo"]');
    if (titulo) titulo.textContent = dados.nome;

    var naoSalvos = 0;

    Array.prototype.forEach.call(document.querySelectorAll('.ucam-section[data-app]'), function (secao) {
      var app = secao.getAttribute('data-app');
      var alvo = secao.querySelector('.ucam-section__contagem');
      if (alvo) {
        // O total da aplicação está escrito na própria contagem — "22 de 44
        // concedidos" ou "nenhum de 30" —, então ele não precisa ser repetido
        // nos dados de cada grupo, onde sairia oito vezes igual.
        // \\d, e não \d: dentro do template literal deste módulo o \d cru sai
        // como d, e o regex emitido vira /de (d+)/ — casa com nada, e a
        // contagem da seção fica parada enquanto o resto da tela troca.
        var m = alvo.textContent.match(/de (\\d+)/);
        if (m) alvo.textContent = conta(dados.apps[app] || 0, Number(m[1]));
      }

      var tabela = secao.querySelector('table');
      if (!tabela || !dados.linhas[app]) return;
      var linhas = dados.linhas[app];
      Array.prototype.forEach.call(tabela.querySelectorAll('tbody tr'), function (tr, i) {
        var d = linhas[i];
        var novo = d === 'agora';
        if (novo) naoSalvos++;
        var cx = tr.querySelector('.td--selecao input[type="checkbox"]');
        if (cx) {
          // Salvo é o defaultChecked (filtroScript, "alterações não salvas"):
          // concedido "agora" ainda não foi salvo. O default primeiro — ele
          // arrasta o checked enquanto a caixa não foi tocada.
          cx.defaultChecked = !!d && !novo;
          cx.checked = !!d;
          cx.setAttribute('aria-label', (cx.getAttribute('aria-label') || '').replace(/ ao grupo .*$/, ' ao grupo ' + dados.nome));
        }
        var titulo = tr.querySelector('.ucam-card__titulo');
        var selo = titulo && titulo.querySelector('.ucam-badge');
        if (titulo && novo && !selo) {
          titulo.insertAdjacentHTML('beforeend', ' <span class="ucam-badge ucam-badge--info"><span class="ucam-badge__ponto" aria-hidden="true"></span>Não salvo</span>');
        } else if (selo && !novo) selo.remove();
        var data = tr.querySelector('td:last-child');
        if (data) data.textContent = d ? d : '—';
      });
      sincronizaCabeca(tabela);

      var hint = secao.querySelector('[data-campo="nao-salvos"]');
      if (hint) {
        var n = linhas.filter(function (d) { return d === 'agora'; }).length;
        hint.hidden = n === 0;
        hint.textContent = n === 0 ? '' : plural(n, 'alteração entrou', 'alterações entraram') + ' agora e ainda ' + (n === 1 ? 'não foi salva' : 'não foram salvas') + '.';
      }
    });

    Array.prototype.forEach.call(document.querySelectorAll('caption [data-campo="grupo"]'), function (el) {
      el.textContent = dados.nome;
    });

    var rodape = document.querySelector('[data-campo="alteracoes"]');
    if (rodape) rodape.textContent = naoSalvos === 0 ? 'Nenhuma alteração' : plural(naoSalvos, 'alteração não salva', 'alterações não salvas');
  }

  document.addEventListener('click', function (e) {
    var alvo = e.target.closest && e.target.closest('[data-grupo][data-dados]');
    if (!alvo) return;
    var lista = alvo.closest('.ucam-list');
    Array.prototype.forEach.call(lista.querySelectorAll('[data-grupo]'), function (b) {
      var escolhido = b === alvo;
      b.setAttribute('aria-pressed', String(escolhido));
      var item = b.closest('.ucam-list-item');
      if (escolhido) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    var dados;
    try { dados = JSON.parse(alvo.getAttribute('data-dados')); } catch (err) { return; }
    aplica(dados);
  });
})();
`.trim();

/**
 * FILTRAR E MARCAR TUDO — a camada que faltava nas tabelas das telas.
 *
 * Dois defeitos relatados em 19/09/2026, e a mesma causa nos dois: a marcação
 * carregava a promessa e não havia comportamento nenhum atrás dela.
 *
 * 1. "MARCAR TODOS" não marcava nada, e piscava. O estado misto do cabeçalho
 *    é `data-indeterminate` no Trilho A porque `indeterminate` só existe como
 *    PROPRIEDADE, e tela autônoma é HTML e mais nada. Só que o atributo ficava
 *    lá para sempre: ao clicar, a caixa ficava marcada COM o atributo do misto
 *    ainda posto, e a folha desenhava o traço por baixo do tique — o pisca que
 *    o usuário viu. Aqui o atributo passa a ser escrito pelo script, junto com
 *    a propriedade, que é o que leitor de tela anuncia como "misto".
 *
 * 2. OS FILTROS não filtravam. Campo de busca, segmented e select existiam em
 *    oito telas e nenhum mexia uma linha.
 *
 * A convenção é uma só, e cabe em três atributos:
 *   data-filtra="texto"            no campo de busca;
 *   data-filtra="coluna:Situação"  no grupo de botões ou no select;
 *   data-filtra="marcados"         para "concedidos / não concedidos";
 *   data-filtra-alvo="<id>"        quando o alvo não é o vizinho óbvio.
 * Os controles que apontam para o MESMO alvo se somam: quem digita "matrícula"
 * e escolhe "não concedidos" vê a interseção, não o último clique.
 */
export const filtroScript = `
(function () {
${FN_ANUNCIA}
  function crua(t) {
    return (t || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/\\s+/g, ' ').trim();
  }

  // Um controle pode reger VÁRIOS alvos: a barra de visão fica acima de todas
  // as seções, e "não concedidos" tem de valer para as duas tabelas da tela,
  // não só para a primeira. Dentro de uma seção, o alvo é o vizinho.
  function alvosDe(ctl) {
    var id = ctl.getAttribute('data-filtra-alvo');
    if (id) {
      var um = document.getElementById(id);
      return um ? [um] : [];
    }
    var daBarra = !!ctl.closest('.ucam-viewbar');
    var raiz = daBarra ? (document.querySelector('.ucam-corpo, main') || document) : (ctl.closest('section') || document);
    var achados = Array.prototype.slice.call(raiz.querySelectorAll('table, .ucam-list, .ucam-grid'));
    if (!daBarra) return achados;
    // ALVO COM DONO não entra na varredura implícita. Em Grupo e menu, o
    // campo "Filtrar menu" mora na barra de visão e varre o corpo inteiro —
    // e o corpo inclui a lista de GRUPOS, que tem o seu próprio campo ao
    // lado. Digitar um menu esvaziava a lista de grupos.
    var donos = Array.prototype.map.call(document.querySelectorAll('[data-filtra-alvo]'), function (o) {
      return o.getAttribute('data-filtra-alvo');
    });
    return achados.filter(function (a) { return !a.id || donos.indexOf(a.id) < 0; });
  }

  function itens(alvo) {
    if (!alvo) return [];
    // TODOS os corpos: a trilha (ADR-096) põe um <tbody> por dia. A linha que
    // abre o dia (.ucam-table__grupo) não é registro: não filtra, não conta.
    if (alvo.tagName === 'TABLE') {
      var rows = [];
      Array.prototype.forEach.call(alvo.tBodies, function (tb) {
        Array.prototype.forEach.call(tb.rows, function (tr) { if (!tr.classList.contains('ucam-table__grupo')) rows.push(tr); });
      });
      return rows;
    }
    return Array.prototype.filter.call(alvo.children, function (n) { return n.nodeType === 1; });
  }

  // O dia que o filtro esvaziou sai com o seu cabeçalho: "Ontem" sozinho diz
  // que ontem não houve nada, e houve, só não passa no filtro.
  function gruposVazios(alvo) {
    if (alvo.tagName !== 'TABLE') return;
    Array.prototype.forEach.call(alvo.tBodies, function (tb) {
      var cab = tb.querySelector('tr.ucam-table__grupo');
      if (!cab) return;
      cab.hidden = !Array.prototype.some.call(tb.rows, function (tr) { return tr !== cab && !tr.hidden; });
    });
  }

  // A coluna é achada pelo TEXTO do cabeçalho, não pelo índice: mexer na ordem
  // das colunas não pode quebrar o filtro em silêncio.
  function indiceDaColuna(alvo, nome) {
    if (!alvo || alvo.tagName !== 'TABLE') return -1;
    var ths = alvo.querySelectorAll('thead th');
    for (var i = 0; i < ths.length; i++) {
      if (crua(ths[i].textContent).indexOf(crua(nome)) === 0) return i;
    }
    return -1;
  }

  function passa(ctl, item, alvo) {
    var regra = ctl.getAttribute('data-filtra') || '';
    if (regra === 'texto') {
      var termo = crua(ctl.value);
      return !termo || crua(item.textContent).indexOf(termo) >= 0;
    }
    // O SELECT MÚLTIPLO (ADR-078) filtra pela UNIÃO: a linha passa se casar
    // com qualquer um dos marcados; nenhum marcado é filtro nenhum.
    if (ctl.hasAttribute('data-valores')) {
      var lista = ctl.getAttribute('data-valores').split('|').filter(Boolean);
      if (!lista.length) return true;
      return lista.some(function (v) {
        var copia = { getAttribute: function (k) { return k === 'data-filtra' ? regra : k === 'data-valor' ? v : null; }, hasAttribute: function (k) { return k === 'data-valor'; }, tagName: 'X' };
        return passa(copia, item, alvo);
      });
    }
    var escolhido = ctl.tagName === 'SELECT' || ctl.hasAttribute('data-valor')
      ? (ctl.hasAttribute('data-valor') ? ctl.getAttribute('data-valor') : ctl.value)
      : (function () {
          var b = ctl.querySelector('[aria-pressed="true"]');
          return b ? b.getAttribute('data-valor') : null;
        })();
    if (!escolhido) return true;
    if (regra === 'marcados') {
      var cx = item.querySelector('input[type="checkbox"]');
      if (!cx) return true;
      return escolhido === 'sim' ? cx.checked : !cx.checked;
    }
    // DADO, não texto: a modalidade de um setor não está escrita em coluna
    // nenhuma — "Todas as unidades" atende EAD e presencial, e "Campos, Rio"
    // só presencial. Procurar a palavra no texto da linha acerta por acaso e
    // erra em silêncio; o token no data-<chave> diz o fato.
    if (regra.indexOf('dado:') === 0) {
      var chave = regra.slice(5);
      var dono = item.hasAttribute('data-' + chave) ? item : item.querySelector('[data-' + chave + ']');
      if (!dono) return true;
      return (dono.getAttribute('data-' + chave) || '').split(' ').indexOf(escolhido) >= 0;
    }
    if (regra.indexOf('coluna:') === 0) {
      var i = indiceDaColuna(alvo, regra.slice(7));
      var celula = i >= 0 && item.cells ? item.cells[i] : item;
      return crua(celula.textContent).indexOf(crua(escolhido)) >= 0;
    }
    return true;
  }

  function aplicar(alvo) {
    if (!alvo) return { vistos: 0, total: 0 };
    var ctls = Array.prototype.filter.call(document.querySelectorAll('[data-filtra]'), function (c) {
      return alvosDe(c).indexOf(alvo) >= 0;
    });
    // Item que a ABA tirou do recorte não é item desta fila: não volta à
    // vista por filtro nenhum, e não entra na conta de "x de y".
    var lista = itens(alvo).filter(function (i) { return !i.hasAttribute('data-fora-do-recorte'); });
    var vistos = 0;
    lista.forEach(function (item) {
      var ok = ctls.every(function (c) { return passa(c, item, alvo); });
      item.hidden = !ok;
      // A marca diz QUEM o filtro recusou. A paginação precisa da distinção:
      // hidden sozinho não separa "o filtro tirou" de "está na página 2", e as
      // duas coisas escrevem no mesmo atributo.
      if (ok) item.removeAttribute('data-filtrado-fora');
      else item.setAttribute('data-filtrado-fora', '');
      if (ok) vistos++;
    });
    gruposVazios(alvo);
    // Seção que ficou sem nenhum item sai junto: um título de grupo sozinho
    // diz que o grupo está vazio, e ele não está — está filtrado.
    // Uma seção que HOSPEDA o próprio filtro não pode se esconder: sumiria
    // levando junto o campo em que a pessoa está digitando, e o foco cairia no
    // body no meio da digitação. O painel gerencial era o caso — "Filtrar
    // setor" mora dentro de "Carga por setor", e um termo sem resultado
    // apagava a seção inteira, campo inclusive. Quando a seção fica, quem diz
    // que não há resultado é o .ucam-empty apontado por aria-controls.
    var secao = alvo.closest('section');
    var donaDoFiltro = secao && secao.querySelector('[data-filtra]');
    if (secao && !donaDoFiltro && secao.querySelectorAll('table, .ucam-list, .ucam-grid').length === 1) secao.hidden = vistos === 0;
    var contagem = (secao || document).querySelector('[data-filtra-contagem]');
    if (contagem) contagem.textContent = vistos + ' de ' + lista.length;
    // Conjunto novo, página 1: a página 3 do conjunto velho não quer dizer
    // nada depois que o filtro mudou quantas linhas existem.
    paginarAlvo(alvo, 1);
    return { vistos: vistos, total: lista.length };
  }

  /**
   * O ECO do filtro, e ele não é enfeite: filtro que esconde sem dizer quanto
   * escondeu deixa quem procura achando que o registro não existe.
   *
   * Sai da marcação que a tela já tinha: aria-controls aponta o .ucam-empty a
   * mostrar quando nada sobra, e aria-describedby aponta a região de status
   * que anuncia a contagem para quem ouve. As duas estavam escritas na grade
   * do Portal desde o primeiro desenho, sem nada atrás.
   */
  document.addEventListener('ucam-recorte', function () {
    Array.prototype.forEach.call(document.querySelectorAll('[data-filtra]'), function (ctl) { aplicarTudo(ctl); });
  });

  function aplicarTudo(ctl) {
    var vistos = 0, total = 0;
    alvosDe(ctl).forEach(function (a) {
      var r = aplicar(a);
      vistos += r.vistos;
      total += r.total;
    });
    var vazio = document.getElementById(ctl.getAttribute('aria-controls') || '')
      || (ctl.closest('section, .ucam-corpo, main') || document).querySelector('[data-filtra-vazio]');
    if (vazio && (vazio.classList.contains('ucam-empty') || vazio.hasAttribute('data-filtra-vazio'))) {
      vazio.hidden = vistos > 0;
    }
    var status = document.getElementById(ctl.getAttribute('aria-describedby') || '');
    if (status && status.getAttribute('role') === 'status') {
      // "na tela" é verdade sem paginação; com ela a tela mostra uma página,
      // e quem diz o que está visível é o intervalo do componente.
      var paginada = alvosDe(ctl).some(function (a) { return !!navDaTabela(a); });
      status.textContent = vistos === total ? ''
        : vistos + ' de ' + total + (paginada ? ' no resultado' : ' na tela');
    }
  }

  /* O TERMO PESQUISADO APARECE MARCADO (12/10/2026: "sinalizar a palavra chave
   * pesquisada"). O filtro escondia o que não casava e deixava quem ficou
   * igual a antes: com "psico" digitado, nada na linha de Psicologia dizia
   * por que ela ficou. O trecho que casou entra num <mark> — o mesmo realce
   * da paleta de comando —, comparado sem acento nem caixa, como o filtro.
   * A marca é só pintura: o textContent da célula não muda, e ordenar,
   * paginar e ecoar continuam lendo o mesmo texto. Menos de duas letras não
   * marca nada: uma letra acenderia a tabela inteira. */
  function marcarTermo(ctl) {
    var termo = crua(ctl.value);
    alvosDe(ctl).forEach(function (alvo) {
      Array.prototype.forEach.call(alvo.querySelectorAll('mark[data-achado]'), function (m) {
        var p = m.parentNode;
        p.replaceChild(document.createTextNode(m.textContent), m);
        p.normalize();
      });
      if (termo.length < 2) return;
      itens(alvo).forEach(function (item) {
        if (item.hidden) return;
        var w = document.createTreeWalker(item, NodeFilter.SHOW_TEXT, null);
        var nos = [], n;
        while ((n = w.nextNode())) {
          if (n.parentNode.closest('[hidden], .ucam-sr-only, .ucam-menu, select, textarea, script, style')) continue;
          nos.push(n);
        }
        nos.forEach(function (no) {
          var t = no.nodeValue, plano = '';
          for (var i = 0; i < t.length; i++) {
            var d = t.charAt(i).toLowerCase().normalize('NFD');
            plano += d.length ? d.charAt(0) : t.charAt(i);
          }
          var em = plano.indexOf(termo);
          if (em < 0) return;
          var meio = no.splitText(em);
          meio.splitText(termo.length);
          var m = document.createElement('mark');
          m.setAttribute('data-achado', '');
          meio.parentNode.replaceChild(m, meio);
          m.appendChild(meio);
        });
      });
    });
  }

  document.addEventListener('input', function (e) {
    var c = e.target.closest && e.target.closest('[data-filtra="texto"]');
    if (c) { aplicarTudo(c); marcarTermo(c); }
  });

  /* Nas telas o <select> nativo não existe (ADR-011): o que sobra é o gatilho
   * do listbox, que escreve a escolha em data-valor e dispara o mesmo change.
   * Por isso a escuta é pelo ATRIBUTO e não pela tag — escrita só para
   * <select>, ela nunca pegava o filtro de nenhuma tela autônoma. */
  document.addEventListener('change', function (e) {
    var s = e.target.closest && e.target.closest('[data-filtra]:not([data-filtra="texto"])');
    if (s && s.tagName !== 'DIV') aplicarTudo(s);
  });

  // O segmented já alterna o aria-pressed no estadoScript; aqui só reagimos ao
  // resultado, depois dele — daí o clique em vez do change.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-filtra] button[data-valor]');
    if (!b) return;
    var grupo = b.closest('[data-filtra]');
    setTimeout(function () { aplicarTudo(grupo); }, 0);
  });

  /* ---------------------------------------------- ordenar ---------------- */

  /* ORDENAR uma lista, que é coisa diferente de filtrar: nada sai da tela,
   * muda a ordem em que chega ao olho. "Mais recentes | Mais urgentes" da
   * caixa de entrada é o caso — e era, até aqui, um par de botões que só
   * trocava de cor.
   *
   * O grupo traz data-ordena e aponta o alvo por aria-controls; cada botão
   * traz a CHAVE em data-valor e a direção em data-dir. O item traz
   * data-<chave> — menos para 'tempo', que já está escrito no <time datetime>
   * da própria linha e não precisa ser repetido num atributo que pode
   * discordar dele.
   */
  function listaDe(alvo) {
    if (!alvo) return null;
    if (alvo.tagName === 'TABLE') return alvo.tBodies[0] || null;
    if (alvo.classList.contains('ucam-list') || alvo.classList.contains('ucam-grid')) return alvo;
    return alvo.querySelector('.ucam-list, .ucam-grid, tbody');
  }

  function chaveDe(item, chave) {
    if (item.hasAttribute('data-' + chave)) return item.getAttribute('data-' + chave);
    if (chave === 'tempo') {
      var t = item.querySelector('time[datetime]');
      return t ? t.getAttribute('datetime') : '';
    }
    return '';
  }

  function ordenar(alvo, chave, dir) {
    var lista = listaDe(alvo);
    if (!lista) return;
    var itens = Array.prototype.filter.call(lista.children, function (n) { return n.nodeType === 1; });
    itens.forEach(function (n, k) { if (!n.hasAttribute('data-ordem')) n.setAttribute('data-ordem', String(k)); });
    var num = itens.every(function (n) {
      var v = chaveDe(n, chave);
      return v === '' || !isNaN(Number(v));
    });
    var cmp = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
    itens.sort(function (a, b) {
      var va = chaveDe(a, chave);
      var vb = chaveDe(b, chave);
      // AUSENTE VAI PARA O FIM nas duas direções, como na ordenação de coluna.
      // Metade da fila não tem prazo apertado: se o vazio contasse como zero,
      // "mais urgentes" começaria por quem não tem urgência nenhuma.
      if (va === '' && vb !== '') return 1;
      if (vb === '' && va !== '') return -1;
      var r = num ? Number(va) - Number(vb) : cmp.compare(va, vb);
      // Empate desfeito pela ordem original: lista que se reembaralha a cada
      // clique faz quem lê perder o lugar sem nada ter mudado.
      if (!r) return Number(a.getAttribute('data-ordem')) - Number(b.getAttribute('data-ordem'));
      return dir === 'desc' ? -r : r;
    });
    itens.forEach(function (n) { lista.appendChild(n); });
    // Ordem nova, página 1: as linhas visíveis são as primeiras da fila, e não
    // as mesmas de antes espalhadas pela ordem nova.
    if (alvo && alvo.tagName === 'TABLE') paginarAlvo(alvo, 1);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ordena] button[data-valor]');
    if (!b) return;
    var grupo = b.closest('[data-ordena]');
    ordenar(
      document.getElementById(grupo.getAttribute('aria-controls') || '') || grupo.closest('section, .ucam-corpo, main'),
      b.getAttribute('data-valor'),
      b.getAttribute('data-dir') || 'asc',
    );
  });

  /* ---------------------------------------------- cenário ---------------- */

  /* O RECORTE QUE RECONSULTA. Escolher uma natureza no Analytics não esconde
   * linhas: troca todos os números da tela, porque cada recorte é outra
   * consulta. Numa tela estática isso não tem como ser calculado, então os
   * números de cada recorte vêm escritos na marcação, um atributo por recorte
   * (data-cenario-<chave>), e o script só troca o texto.
   *
   * É o mesmo contrato que o app cumpre com uma requisição — e é por isso que
   * o recorte vale para os números do período e não para os painéis que
   * declaram outro escopo ("situação de agora, em todas as naturezas").
   */
  function cenario(alvo, chave) {
    if (!alvo) return;
    Array.prototype.forEach.call(alvo.querySelectorAll('*'), function (el) {
      var tem = false;
      for (var k in el.dataset) { if (k.indexOf('cenario') === 0) { tem = true; break; } }
      if (!tem) return;
      // O texto de origem é o recorte cheio: guardado na primeira troca, senão
      // volta como "—" quando alguém escolhe Todas de novo.
      if (!el.hasAttribute('data-cenario-todas')) el.setAttribute('data-cenario-todas', el.textContent);
      var valor = el.getAttribute('data-cenario-' + (chave || 'todas'));
      el.textContent = valor === null ? el.getAttribute('data-cenario-todas') : valor;
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cenario] button[data-valor]');
    if (!b) return;
    var grupo = b.closest('[data-cenario]');
    cenario(
      document.getElementById(grupo.getAttribute('aria-controls') || '') || grupo.closest('.ucam-corpo, main'),
      b.getAttribute('data-valor'),
    );
  });

  /* BUSCA NO MENU (01/12/2026: "kd", com "tranca" digitado e o menu
   * inteiro na tela). O campo existia em toda tela com navegação e nenhum
   * script o ouvia; a sonda de mortos clica, não digita, e não o via. Filtra
   * pelo nome sem acento nem caixa; o nome do grupo ou do ramo que bate
   * mostra tudo dele; o ramo com achado abre e volta como estava quando a
   * busca se apaga. Enter vai ao primeiro achado, Esc limpa. */
  function semAcento(t) { return (t || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase().trim(); }
  function filtraMenu(campo) {
    var nav = campo.closest('.ucam-nav');
    if (!nav) return;
    var q = semAcento(campo.value);
    var tem = function (el) { return !q || semAcento(el.textContent).indexOf(q) >= 0; };
    var achados = 0;
    Array.prototype.forEach.call(nav.querySelectorAll('.ucam-nav__group'), function (g) {
      var tituloG = g.querySelector('.ucam-nav__group-title');
      var grupoTodo = !!q && !!tituloG && tem(tituloG);
      var algum = false;
      Array.prototype.forEach.call(g.querySelectorAll(':scope > a.ucam-nav__item'), function (a) {
        var ok = grupoTodo || tem(a);
        a.hidden = !ok;
        if (ok) { algum = true; achados++; }
      });
      Array.prototype.forEach.call(g.querySelectorAll('.ucam-nav__branch'), function (b) {
        var ramo = b.querySelector('[data-ramo]');
        var sub = b.querySelector('.ucam-nav__sub');
        if (!ramo || !sub) return;
        var ramoTodo = grupoTodo || (!!q && tem(ramo));
        var vis = 0;
        Array.prototype.forEach.call(sub.querySelectorAll('a.ucam-nav__subitem'), function (a) {
          var ok = ramoTodo || tem(a);
          a.hidden = !ok;
          if (ok) vis++;
        });
        b.hidden = !!q && !vis;
        if (q) {
          if (!b.hasAttribute('data-ramo-antes')) b.setAttribute('data-ramo-antes', ramo.getAttribute('aria-expanded') || 'false');
          if (vis) { ramo.setAttribute('aria-expanded', 'true'); sub.hidden = false; }
        } else if (b.hasAttribute('data-ramo-antes')) {
          var antes = b.getAttribute('data-ramo-antes') === 'true';
          ramo.setAttribute('aria-expanded', String(antes));
          sub.hidden = !antes;
          b.removeAttribute('data-ramo-antes');
        }
        if (vis) { algum = true; achados += vis; }
      });
      g.hidden = !!q && !algum;
    });
    var aviso = nav.querySelector('.ucam-nav__vazio');
    if (!aviso) {
      aviso = document.createElement('p');
      aviso.className = 'ucam-nav__vazio';
      aviso.setAttribute('role', 'status');
      var rolo = nav.querySelector('.ucam-nav__scroll');
      if (rolo) rolo.insertBefore(aviso, rolo.firstChild);
    }
    aviso.textContent = q && !achados ? 'Nada no menu com “' + campo.value.trim() + '”.' : '';
    aviso.hidden = !(q && !achados);
  }
  document.addEventListener('input', function (e) {
    var campo = e.target.closest && e.target.closest('.ucam-nav__search input');
    if (campo) filtraMenu(campo);
  });
  document.addEventListener('keydown', function (e) {
    var campo = e.target.closest && e.target.closest('.ucam-nav__search input');
    if (!campo) return;
    if (e.key === 'Escape' && campo.value) { e.preventDefault(); campo.value = ''; filtraMenu(campo); }
    if (e.key === 'Enter') {
      var primeiro = Array.prototype.filter.call(campo.closest('.ucam-nav').querySelectorAll('.ucam-nav__scroll a.ucam-nav__item, .ucam-nav__scroll a.ucam-nav__subitem'), function (a) { return a.offsetParent; })[0];
      if (primeiro) { e.preventDefault(); primeiro.click(); }
    }
  });

  /* O RECORTE POR SELECT (01/12/2026, tela-modelo de Análise): o Polo da
   * Captação filtrava a tabela e deixava os indicadores dizendo "em 4 polos".
   * O select (que vira listbox) aponta o bloco que reconsulta por
   * data-recorta-numeros; o valor escolhido é a chave do cenário. O atributo
   * não é data-cenario porque o cenario() reescreveria o próprio botão. */
  document.addEventListener('change', function (e) {
    var g = e.target.closest && e.target.closest('[data-recorta-numeros]');
    if (!g) return;
    cenario(document.getElementById(g.getAttribute('data-recorta-numeros')), g.getAttribute('data-valor') || g.value || '');
  });

  /* ------------------------------------------- preferências da caixa ---- */
  /* O que a gaveta de preferências escolhe, a lista obedece na hora de
   * gravar: marcador escondido some da linha e a ordem passa pelo MESMO
   * controle da barra — a preferência clica nele em vez de ter um segundo
   * caminho de ordenação que pode divergir do primeiro. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-acao="salvar-preferencias"]');
    if (!b || !document.documentElement.hasAttribute('data-referencia')) return; // ADR-057: gravar é do servidor
    var painel = b.closest('.ucam-drawer') || document;
    Array.prototype.forEach.call(painel.querySelectorAll('[data-pref-mostra]'), function (cx) {
      var seletor = cx.getAttribute('data-pref-mostra');
      Array.prototype.forEach.call(document.querySelectorAll('.ucam-list ' + seletor), function (el) {
        el.hidden = !cx.checked;
      });
    });
    // A ORDEM PASSA PELO CONTROLE DA BARRA, não por um segundo caminho: a
    // preferência clica no botão que já existe, com a chave que ele declara.
    // Dois caminhos de ordenação divergem no dia em que um deles mudar.
    var escolha = painel.querySelector('[data-pref-ordem] [aria-pressed="true"]');
    if (escolha) {
      var chave = escolha.getAttribute('data-valor');
      var barra = document.querySelector('.ucam-viewbar [data-ordena]');
      var alvo = barra && barra.querySelector('[data-valor="' + chave + '"]');
      if (alvo && alvo.getAttribute('aria-pressed') !== 'true') alvo.click();
    }
    anuncia('Preferências salvas. Valem só para você, neste navegador.', b);
  });

  /* ---------------------------------------------- marcar todos ---------- */

  function cabeca(tabela) {
    return tabela.querySelector('thead .th--selecao input[type="checkbox"]');
  }
  function caixas(tabela) {
    return Array.prototype.map.call(tabela.querySelectorAll('tbody .td--selecao'), function (td) {
      return td.querySelector('input[type="checkbox"]');
    }).filter(Boolean);
  }

  /* As linhas que o cabeçalho REALMENTE governa: as visíveis e habilitadas.
   *
   * A conta antes era sobre todas as caixas do corpo, e o marcar todos só
   * mexe nestas — então numa tabela com uma linha desabilitada (a natureza do
   * sistema, em Naturezas) o cabeçalho marcava 11 de 12 e voltava para o
   * estado misto no mesmo quadro: o navegador pintava o ✓ do clique e o
   * script o trocava pelo traço. Era o "flicker ao marcar todos". E como ele
   * nunca chegava a marcado, o clique seguinte marcava tudo outra vez em vez
   * de limpar — o controle ficava preso num sentido só. Medido em
   * 19/09/2026 com scratchpad/prova-cabeca.mjs. */
  function elegiveis(tabela) {
    return caixas(tabela).filter(function (c) { return !c.closest('[hidden]') && !c.disabled; });
  }

  /** Os três estados do cabeçalho, escritos na PROPRIEDADE e no atributo. */
  function sincroniza(tabela) {
    var topo = cabeca(tabela);
    if (!topo) return;
    var cx = elegiveis(tabela);
    var marcadas = cx.filter(function (c) { return c.checked; }).length;
    topo.checked = marcadas > 0 && marcadas === cx.length;
    topo.indeterminate = marcadas > 0 && marcadas < cx.length;
    if (topo.indeterminate) topo.setAttribute('data-indeterminate', 'true');
    else topo.removeAttribute('data-indeterminate');
    // SEM LINHA, SEM "SELECIONAR TODAS" (17/11/2026, sonda mortos na
    // Sincronização com a Principia): com o filtro zerando a lista, a caixa
    // do cabeçalho seguia habilitada e marcava nada. Desabilita enquanto não
    // há linha elegível; volta quando o filtro devolve linhas.
    if (!cx.length) { if (!topo.disabled) { topo.disabled = true; topo.setAttribute('data-sem-linhas', ''); } }
    else if (topo.hasAttribute('data-sem-linhas')) { topo.disabled = false; topo.removeAttribute('data-sem-linhas'); }
  }

  // O filtro esconde linhas por [hidden]: a cabeça se recalcula quando isso muda.
  if (window.MutationObserver) {
    Array.prototype.forEach.call(document.querySelectorAll('table'), function (tabela) {
      if (!cabeca(tabela) || !tabela.tBodies.length) return;
      var agendado = false;
      new MutationObserver(function () {
        if (agendado) return;
        agendado = true;
        setTimeout(function () { agendado = false; sincroniza(tabela); }, 0);
      }).observe(tabela.tBodies[0], { attributes: true, attributeFilter: ['hidden'], subtree: true, childList: true });
    });
  }

  // O eco da concessão: "22 de 44 concedidos" anda com o que se marca. O total
  // NÃO é o número de linhas — a tela mostra seis dos quarenta e quatro menus —,
  // então o que se mexe é a diferença, nunca a conta inteira.
  function ecoDaContagem(secao, delta) {
    var alvo = secao && secao.querySelector('.ucam-section__contagem');
    if (!alvo || !delta) return;
    var m = alvo.textContent.match(/^(\\d+) de (\\d+)(.*)$/);
    if (!m) return;
    var n = Math.min(Math.max(Number(m[1]) + delta, 0), Number(m[2]));
    alvo.textContent = n + ' de ' + m[2] + m[3];
  }

  document.addEventListener('change', function (e) {
    var cx = e.target;
    if (!cx.closest || cx.type !== 'checkbox') return;
    var tabela = cx.closest('table');
    if (!tabela || !cabeca(tabela)) return;
    var secao = tabela.closest('section');
    if (cx.closest('thead')) {
      // O mesmo conjunto que a sincronização conta — visíveis e habilitadas.
      var alvo = elegiveis(tabela);
      var antes = alvo.filter(function (c) { return c.checked; }).length;
      alvo.forEach(function (c) { c.checked = cx.checked; });
      var depois = alvo.filter(function (c) { return c.checked; }).length;
      ecoDaContagem(secao, depois - antes);
    } else {
      ecoDaContagem(secao, cx.checked ? 1 : -1);
    }
    sincroniza(tabela);
    lote(tabela);
    contaAlteracoes();
    var ligado = document.querySelector('[data-filtra="marcados"]');
    if (ligado) aplicarTudo(ligado);
  });

  /* ------------------------------------------ alterações não salvas ----- */
  /* O ESTADO SALVO É O QUE ESTÁ NO HTML. defaultChecked guarda o atributo
   * checked da marcação — isto é, o que veio do servidor —, enquanto checked
   * guarda o que a pessoa fez. A diferença entre os dois É a lista de
   * alterações pendentes, sem precisar de nenhum registro paralelo, e é ela
   * que "Descartar" desfaz. */
  function mexidas() {
    return Array.prototype.filter.call(document.querySelectorAll('tbody .td--selecao input[type="checkbox"]'), function (c) {
      return c.checked !== c.defaultChecked;
    });
  }

  function contaAlteracoes() {
    var eco = document.querySelector('[data-campo="alteracoes"]');
    if (!eco) return;
    var n = mexidas().length;
    eco.textContent = n === 0 ? 'Nenhuma alteração' : n === 1 ? '1 alteração não salva' : n + ' alterações não salvas';
  }

  // A LINHA QUE CHEGA "NÃO SALVO" JÁ É ALTERAÇÃO PENDENTE. A Grupo × Menu
  // abria com três menus marcados e o selo "Não salvo", e a barra dizia
  // "Nenhuma alteração" (revisão de 28/09/2026): o selo morava no HTML e o
  // estado salvo também — defaultChecked. Na carga, a caixa dessas linhas
  // passa a ter "desmarcado" como estado salvo; a contagem, o Descartar e o
  // Salvar leem todos a mesma diferença.
  function temSeloPendente(tr) {
    return Array.prototype.some.call(tr.querySelectorAll('.ucam-badge'), function (b) { return (b.textContent || '').trim() === 'Não salvo'; });
  }
  function limpaSelos(soDesmarcadas) {
    Array.prototype.forEach.call(document.querySelectorAll('tbody tr'), function (tr) {
      var c = tr.querySelector('.td--selecao input[type="checkbox"]');
      if (!c || (soDesmarcadas && c.checked)) return;
      Array.prototype.forEach.call(tr.querySelectorAll('.ucam-badge'), function (b) { if ((b.textContent || '').trim() === 'Não salvo') b.remove(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-campo="nao-salvos"]'), function (h) {
      var sec = h.closest('.ucam-section') || document;
      if (!Array.prototype.some.call(sec.querySelectorAll('tbody tr'), temSeloPendente)) { h.hidden = true; h.textContent = ''; }
    });
  }
  if (document.querySelector('[data-campo="alteracoes"]')) {
    Array.prototype.forEach.call(document.querySelectorAll('tbody tr'), function (tr) {
      var c = tr.querySelector('.td--selecao input[type="checkbox"]');
      if (c && c.checked && temSeloPendente(tr)) { c.defaultChecked = false; c.checked = true; }
    });
    contaAlteracoes();
    // Salvar grava: o que está marcado passa a ser o estado salvo.
    document.addEventListener('click', function (e) {
      if (!(e.target.closest && e.target.closest('[data-acao="salvar"]'))) return;
      if (!document.documentElement.hasAttribute('data-referencia')) return; // ADR-057: gravar é do servidor
      Array.prototype.forEach.call(document.querySelectorAll('tbody .td--selecao input[type="checkbox"]'), function (c) { c.defaultChecked = c.checked; c.checked = c.defaultChecked; });
      limpaSelos(false);
      contaAlteracoes();
    });
  }

  // O texto da contagem de cada seção como ele veio: é para cá que o
  // Descartar volta, e recalculá-lo das linhas mentiria (a tela mostra seis
  // dos quarenta e quatro menus).
  var contagensIniciais = [];
  Array.prototype.forEach.call(document.querySelectorAll('.ucam-section__contagem'), function (c) {
    contagensIniciais.push([c, c.textContent]);
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-acao="descartar-marcas"]');
    if (!b) return;
    mexidas().forEach(function (c) { c.checked = c.defaultChecked; });
    limpaSelos(true);
    contagensIniciais.forEach(function (par) { par[0].textContent = par[1]; });
    Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
      if (cabeca(t)) sincroniza(t);
    });
    contaAlteracoes();
    var ligado2 = document.querySelector('[data-filtra="marcados"]');
    if (ligado2) aplicarTudo(ligado2);
  });

  /* A BARRA DE LOTE só existe enquanto há seleção — é o que "barra que paira"
   * quer dizer. Ela ficava de pé com a tabela inteira desmarcada, oferecendo
   * arquivar nada, e o número dentro dela era texto fixo: marcar a quarta
   * linha continuava dizendo três.
   *
   * O substantivo ("naturezas") sai do próprio texto na primeira leitura e
   * fica guardado na barra: ele é da TELA, não do script, e a barra precisa
   * dele de volta quando a seleção renasce. */
  function lote(tabela) {
    var barra = (tabela.closest('section, .ucam-corpo, main') || document).querySelector('.ucam-lote');
    if (!barra) return;
    var n = elegiveis(tabela).filter(function (c) { return c.checked; }).length;
    var alvo = barra.querySelector('.ucam-lote__contagem');
    if (alvo) {
      if (!barra.hasAttribute('data-lote-nome')) {
        var m = alvo.textContent.trim().match(/^[0-9]+ (.*?) (selecionad[oa])s?$/);
        barra.setAttribute('data-lote-nome', m ? m[1] : 'itens');
        // O PARTICÍPIO também sai do texto da tela: "usuários selecionados" e
        // "naturezas selecionadas". Fixá-lo no feminino, como estava, fazia a
        // tabela de contas dizer "1 usuário selecionada".
        if (!barra.hasAttribute('data-lote-participio')) {
          barra.setAttribute('data-lote-participio', m ? m[2] : 'selecionada');
        }
      }
      // O singular vem declarado (data-lote-singular) ou, na falta, do plural
      // sem o s final — que resolve "naturezas" e "menus" e não resolve
      // "opções", e é por isso que o atributo existe.
      var plural = barra.getAttribute('data-lote-nome');
      var nome = n === 1
        ? barra.getAttribute('data-lote-singular') || plural.replace(/s$/, '')
        : plural;
      var participio = barra.getAttribute('data-lote-participio') || 'selecionada';
      alvo.textContent = n + ' ' + nome + ' ' + participio + (n === 1 ? '' : 's');
      /* A SOMA DO QUE ESTÁ MARCADO (ADR-096, variante Operação em lote).
       * Cada linha diz quanto pesa (data-lote-qtd, data-lote-valor) e a barra
       * diz o nome da quantidade (data-lote-soma="mensalidades"). O total
       * selecionado morava em caixa alta no rodapé da tabela e saía de vista
       * quando ela rolava; na barra ele anda com a seleção, e é o mesmo número
       * que a confirmação vai repetir. */
      var somaNome = barra.getAttribute('data-lote-soma');
      if (somaNome && n) {
        var qtd = 0, valor = 0, temValor = false;
        elegiveis(tabela).forEach(function (c) {
          if (!c.checked) return;
          var tr = c.closest('tr');
          qtd += parseInt(tr.getAttribute('data-lote-qtd') || '0', 10);
          if (tr.hasAttribute('data-lote-valor')) { temValor = true; valor += parseFloat(tr.getAttribute('data-lote-valor')); }
        });
        alvo.textContent += ' · ' + qtd.toLocaleString('pt-BR') + ' ' + somaNome +
          (temValor ? ' · ' + valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '');
      }
    }
    barra.hidden = n === 0;
    primario(tabela, barra, n);
  }

  /* O PRIMÁRIO DA TELA DE LOTE (leva 4, 23/10/2026; ADR-081).
   *
   * Em tela cuja tarefa É a ação em lote (Cálculo acadêmico), a ação mora no
   * cabeçalho em repouso, desabilitada com o motivo, e não só na barra que
   * nasce com a seleção. O legado já fazia assim: "Enviar Cálculo" com
   * [disabled] até haver curso marcado (extensao-frontend, calculo-curso).
   * Com seleção, o rótulo diz quanto vai ser feito; o clique dispara a mesma
   * ação da barra da aba visível, com a mesma confirmação. */
  function primario(tabela, barra, n) {
    var prim = document.querySelector('[data-lote-primario]');
    if (!prim || tabela.closest('[hidden]')) return;
    var rot = prim.querySelector('[data-lote-primario-rotulo]') || prim;
    if (!prim.hasAttribute('data-rotulo')) prim.setAttribute('data-rotulo', rot.textContent.trim());
    var base = prim.getAttribute('data-rotulo');
    var plural = barra.getAttribute('data-lote-nome') || 'itens';
    var nome = n === 1 ? barra.getAttribute('data-lote-singular') || plural.replace(/s$/, '') : plural;
    if (n) { prim.removeAttribute('aria-disabled'); rot.textContent = base + ' ' + n + ' ' + nome; }
    else { prim.setAttribute('aria-disabled', 'true'); rot.textContent = base; }
  }
  document.addEventListener('click', function (e) {
    var prim = e.target.closest('[data-lote-primario]');
    if (prim && prim.getAttribute('aria-disabled') !== 'true') {
      var barras = Array.prototype.filter.call(document.querySelectorAll('.ucam-lote'), function (b) { return !b.hidden && !b.closest('[hidden]'); });
      var acao = barras[0] && barras[0].querySelector('.ucam-lote__acao');
      if (acao) acao.click();
      return;
    }
    // Trocou de aba: o primário passa a falar da tabela que ficou visível.
    if (e.target.closest('[role="tab"]')) setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) { if (!t.closest('[hidden]')) lote(t); });
    }, 0);
  });

  // Na carga, a propriedade passa a valer o que o atributo dizia: sem isto o
  // cabeçalho nasce visualmente misto e ARIA vazio, dizendo duas coisas.
  /* ------------------------------------------------ paginação ----------- */

  /* A PÁGINA é a última palavra sobre o que se vê, e vem depois do filtro:
   * quem filtra decide QUAIS linhas existem para esta consulta, quem pagina
   * decide QUANTAS delas cabem de uma vez. Por isso paginar() roda no fim de
   * aplicar(), no fim de ordenar(), e também quando o menu de coluna reordena
   * a tabela — esse mora no estadoScript e avisa por 'ucam:lista'.
   *
   * A nav se declara com data-paginacao="<tamanho da página>". Sem o atributo
   * nada acontece: paginação é contrato da TELA (a de Naturezas tem só o
   * intervalo, porque doze de doze cabem numa página), e ligar todas as navs
   * do documento faria a demonstração do componente paginar uma tabela de
   * exemplo que não tem as linhas prometidas.
   *
   * Três regras do contrato (pagination.json → limites, acessibilidade) que é
   * fácil perder:
   *   · com UMA página não se desenha controle nenhum, só o intervalo;
   *   · com ZERO resultados não se desenha nada — o vazio é do EmptyState;
   *   · trocar de página ANUNCIA o novo intervalo e leva o foco para ele, não
   *     para o topo da tela.
   */
  function tabelaDaNav(nav) {
    var id = nav.getAttribute('aria-controls');
    if (id) {
      var apontada = document.getElementById(id);
      if (apontada) return apontada.tagName === 'TABLE' ? apontada : apontada.querySelector('table');
    }
    // A tabela é a que vem ANTES: a paginação fica no pé dela.
    var ir = nav.previousElementSibling;
    while (ir) {
      var achada = ir.tagName === 'TABLE' ? ir : ir.querySelector && ir.querySelector('table');
      if (achada) return achada;
      ir = ir.previousElementSibling;
    }
    return (nav.closest('section, .ucam-card, .ucam-corpo, main') || document).querySelector('table');
  }

  function navDaTabela(tabela) {
    if (!tabela || tabela.tagName !== 'TABLE') return null;
    var raiz = tabela.closest('section, .ucam-card, .ucam-corpo, main') || document;
    var navs = raiz.querySelectorAll('.ucam-pagination[data-paginacao]');
    for (var i = 0; i < navs.length; i++) {
      // Com duas tabelas na mesma seção, a primeira nav não governa a segunda.
      if (tabelaDaNav(navs[i]) === tabela) return navs[i];
    }
    return null;
  }

  /* As linhas que esta consulta TEM: o que a aba tirou do recorte e o que o
   * filtro recusou não são linhas desta fila, e não entram na conta de
   * páginas nem no intervalo. */
  function linhasDaPagina(tabela) {
    var tb = tabela && tabela.tBodies[0];
    if (!tb) return [];
    return Array.prototype.filter.call(tb.rows, function (tr) {
      return !tr.hasAttribute('data-fora-do-recorte') && !tr.hasAttribute('data-filtrado-fora');
    });
  }

  /* O INTERVALO, que é a parte obrigatória do componente — a paginação pode
   * perder os botões (uma página só) e nunca perde esta frase.
   *
   * O substantivo e o total do conjunto saem do texto que a tela escreveu, na
   * primeira leitura, e ficam guardados na nav: o script não sabe dizer
   * "usuários", e o total do conjunto não pode sumir quando o filtro encolhe
   * a lista. Mesmo arranjo do data-lote-nome da barra de lote.
   *
   * O particípio é declarado (data-paginacao-participio) porque nenhuma regra
   * de flexão tira "filtradas" de "naturezas" — é o mesmo motivo do
   * data-lote-singular. */
  function intervalo(nav, de, ate, quantas) {
    var faixa = nav.querySelector('.ucam-pagination__range');
    if (!faixa) return;
    if (!nav.hasAttribute('data-paginacao-nome')) {
      // As duas formas que a marcação pode trazer: "11–20 de 340 x" ou "8 x".
      var m = faixa.textContent.trim().match(/^(?:[0-9]+\\s*[\\u2013-]\\s*[0-9]+ de )?([0-9.]+) ([^·]+)$/);
      nav.setAttribute('data-paginacao-nome', m ? m[2].trim() : 'itens');
      nav.setAttribute('data-paginacao-total', m ? m[1].replace(/\\./g, '') : String(quantas));
    }
    var nome = nav.getAttribute('data-paginacao-nome');
    var total = Number(nav.getAttribute('data-paginacao-total')) || quantas;
    /* CABENDO NUMA PÁGINA, SÓ A CONTAGEM (08/10/2026, ADR-070). "1–8 de 8"
     * é um intervalo que vai do primeiro ao último — não é intervalo, é o
     * total dito com três números. Fica "8 solicitações"; com mais páginas a
     * faixa volta a dizer de onde a onde. */
    var faixaTexto = (de === 1 && ate === quantas)
      ? quantas + ' ' + nome
      : de + '\\u2013' + ate + ' de ' + quantas + ' ' + nome;
    // "11–20 de 12 requerimentos filtrados (340 no total)": o contrato manda
    // dizer as duas contas, senão o filtro parece ter apagado o conjunto.
    if (quantas < total) {
      faixaTexto += ' ' + (nav.getAttribute('data-paginacao-participio') || 'filtrados') +
        ' (' + total + ' no total)';
    }
    faixa.textContent = faixaTexto;
  }

  /* A JANELA de números: três seguidos em volta da atual, mais as duas pontas,
   * e elipse em cada buraco. Na página 1 de 32 dá "1 2 3 … 32", que é o
   * desenho que as telas já traziam escrito à mão. */
  function janela(atual, paginas) {
    if (paginas <= 5) {
      var todas = [];
      for (var i = 1; i <= paginas; i++) todas.push(i);
      return todas;
    }
    var ini = Math.min(Math.max(1, atual - 1), paginas - 2);
    var lista = [1];
    for (var k = ini; k <= Math.min(paginas, ini + 2); k++) if (lista.indexOf(k) < 0) lista.push(k);
    if (lista.indexOf(paginas) < 0) lista.push(paginas);
    lista.sort(function (a, b) { return a - b; });
    var comBuracos = [];
    lista.forEach(function (n, i) {
      if (i && n - lista[i - 1] > 1) comBuracos.push(null);
      comBuracos.push(n);
    });
    return comBuracos;
  }

  function botaoDePagina(n, paginas, atual) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ucam-pagination__page';
    // "Página 3 de 14", nunca o dígito sozinho: é requisito do contrato.
    b.setAttribute('aria-label', 'P\\u00e1gina ' + n + ' de ' + paginas);
    if (n === atual) b.setAttribute('aria-current', 'page');
    b.textContent = String(n);
    return b;
  }

  function elipse() {
    var s = document.createElement('span');
    s.className = 'ucam-pagination__elipse';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = '\\u2026';
    return s;
  }

  /* Os controles. As PONTAS (.ucam-pagination__salto) são da marcação e ficam
   * onde estão — elas trazem ícone e palavra, e reconstruí-las aqui duplicaria
   * o desenho. O que se refaz é só a fileira de números e as elipses, que são
   * consequência de quantas páginas existem agora. */
  function controles(nav, atual, paginas) {
    Array.prototype.forEach.call(
      nav.querySelectorAll('.ucam-pagination__page:not(.ucam-pagination__salto), .ucam-pagination__elipse'),
      function (n) { n.remove(); },
    );
    var pontas = Array.prototype.filter.call(nav.children, function (n) {
      return n.classList.contains('ucam-pagination__salto');
    });
    var proxima = pontas.filter(function (b) { return /pr\\u00f3xima|\\u00faltima/i.test(b.getAttribute('aria-label') || ''); })[0];
    // Uma página só: nenhum controle, apenas o intervalo.
    pontas.forEach(function (b) { b.hidden = paginas <= 1; });
    if (paginas <= 1) return;
    janela(atual, paginas).forEach(function (n) {
      var el = n === null ? elipse() : botaoDePagina(n, paginas, atual);
      nav.insertBefore(el, proxima || null);
    });
    pontas.forEach(function (b) {
      var rot = (b.getAttribute('aria-label') || '').toLowerCase();
      var noComeco = rot.indexOf('anterior') >= 0 || rot.indexOf('primeira') >= 0;
      var morta = noComeco ? atual === 1 : atual === paginas;
      // aria-disabled, não disabled: a ponta continua focável para não sumir
      // da ordem de tabulação no meio da fileira.
      if (morta) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
    });
  }

  function paginar(nav, pedida) {
    var tabela = tabelaDaNav(nav);
    if (!tabela) return;
    var lista = linhasDaPagina(tabela);
    var tam = Number(nav.getAttribute('data-paginacao')) || 10;
    var paginas = Math.max(1, Math.ceil(lista.length / tam));
    var atual = Math.min(Math.max(1, pedida || Number(nav.getAttribute('data-pagina')) || 1), paginas);
    nav.setAttribute('data-pagina', String(atual));
    var de = (atual - 1) * tam;
    var ate = Math.min(de + tam, lista.length);
    lista.forEach(function (tr, i) { tr.hidden = i < de || i >= ate; });
    intervalo(nav, lista.length ? de + 1 : 0, ate, lista.length);
    controles(nav, atual, paginas);
    // Zero resultado: nada de paginação. Quem fala é o EmptyState.
    nav.hidden = lista.length === 0;
    // A cabeça de seleção e a barra de lote falam da PÁGINA — é a mesma regra
    // do filtro: o que não está na tela não está no lote.
    if (cabeca(tabela)) { sincroniza(tabela); lote(tabela); }
  }

  function paginarAlvo(alvo, pedida) {
    var nav = navDaTabela(alvo);
    if (nav) paginar(nav, pedida);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ucam-pagination[data-paginacao] .ucam-pagination__page');
    if (!b || b.getAttribute('aria-disabled') === 'true' || b.getAttribute('aria-current') === 'page') return;
    var nav = b.closest('.ucam-pagination');
    var atual = Number(nav.getAttribute('data-pagina')) || 1;
    var rot = (b.getAttribute('aria-label') || '').toLowerCase();
    var num = /^p\\u00e1gina ([0-9]+) de/.exec(rot);
    var destino = num ? Number(num[1])
      : rot.indexOf('primeira') >= 0 ? 1
      : rot.indexOf('\\u00faltima') >= 0 ? 1e9
      : rot.indexOf('anterior') >= 0 ? atual - 1
      : atual + 1;
    paginar(nav, destino);
    // O foco vai para o RESUMO, não para o topo: quem trocou de página quer
    // saber o que está vendo agora, e o intervalo é quem diz.
    var faixa = nav.querySelector('.ucam-pagination__range');
    if (faixa) {
      if (!faixa.hasAttribute('tabindex')) faixa.setAttribute('tabindex', '-1');
      faixa.focus();
    }
  });

  // Reordenar por menu de coluna mora no estadoScript; ele avisa por evento,
  // e a fila volta para a primeira página — a ordem mudou, a página 3 da
  // ordem velha não quer dizer nada.
  document.addEventListener('ucam:lista', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('table') : null;
    if (t) paginarAlvo(t, 1);
  });

  Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
    if (cabeca(t)) { sincroniza(t); lote(t); }
  });

  // A PRIMEIRA PÁGINA. A marcação já nasce com as linhas seguintes hidden —
  // sem JavaScript a tela mostra a página 1, e não as trinta linhas de uma vez
  // —, e é aqui que os controles ganham estado.
  Array.prototype.forEach.call(document.querySelectorAll('.ucam-pagination[data-paginacao]'), function (nav) {
    paginar(nav, Number(nav.getAttribute('data-pagina')) || 1);
  });

  // LINK COM RECORTE: href fica na convenção #/templates/<projeto>/<tela>
  // (a que o site religa e o validador cobra) e o filtro vai em data-filtro;
  // no clique ele entra na query do destino já religado.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-filtro]');
    if (!a || a.href.indexOf(a.getAttribute('data-filtro')) >= 0) return;
    a.href = a.href.split('?')[0] + '?' + a.getAttribute('data-filtro');
  }, true);

  // O RECORTE QUE VEM NA URL (favorito com filtro): ?situacao=analise escolhe
  // o segmento de data-filtra="dado:situacao"; ?Curso=Direito escolhe a
  // opção do select de data-filtra="coluna:Curso". Pelo mesmo caminho do
  // clique e do change, para chip, contagem e eco saírem iguais.
  try {
    new URLSearchParams(location.search).forEach(function (v, k) {
      var seg = document.querySelector('[data-filtra="dado:' + k + '"]');
      var b = seg && seg.querySelector('button[data-valor="' + v + '"]');
      if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
      // O select da marcação vira listbox ([data-listbox]) ao carregar: escolhe
      // a opção dele pelo clique, como a pessoa faria.
      var lb = document.querySelector('[data-listbox][data-filtra="coluna:' + k + '"]');
      var lista = lb && document.getElementById(lb.getAttribute('aria-controls'));
      var opL = lista && Array.prototype.find.call(lista.querySelectorAll('[role="option"]'), function (o) { return o.getAttribute('data-valor') === v || o.textContent.trim() === v; });
      if (opL) { lb.click(); opL.click(); }
      var sel = document.querySelector('select[data-filtra="coluna:' + k + '"]');
      if (sel) {
        var op = Array.prototype.find.call(sel.options, function (o) { return o.value === v || o.text === v; });
        if (op) { sel.value = op.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      }
    });
  } catch (x) {}
})();
`;

/**
 * A CONFIRMAÇÃO das ações que mexem no acesso de alguém.
 *
 * Catorze botões das telas do Gerencial estavam aria-disabled com o mesmo
 * motivo no título: "a confirmação não está desenhada neste conjunto". O que
 * faltava não era a ação — bloquear uma conta é trocar um selo e um verbo —,
 * era o passo do meio. Sem ele a tela tinha duas escolhas ruins: destravar o
 * botão e destruir ao primeiro clique, ou deixá-lo morto.
 *
 * O diálogo é o <dialog> NATIVO com showModal: ele já retém o foco e deixa o
 * resto da página inerte, e o contrato proíbe reimplementar isso à mão. Duas
 * regras do contrato dialog que o código abaixo cumpre e que são fáceis de
 * perder: o foco de abertura NUNCA pousa na ação destrutiva (pousa em
 * Cancelar), e ao fechar ele volta para quem abriu — ou, se a linha sumiu com
 * o clique, para o cabeçalho da região, que é o que sobrou para se agarrar.
 *
 * A interceptação é na fase de CAPTURA: o clique original é engolido antes de
 * chegar ao estadoScript, e depois do "sim" o mesmo botão é clicado de novo,
 * agora com data-confirmado. Assim o efeito mora num lugar só — se o bloqueio
 * mudar, muda no estadoScript, e a confirmação não fica sabendo.
 */
export const confirmaScript = `
(function () {
  var TEXTOS = {
    'bloquear': {
      corpo: 'A pessoa perde o acesso ao SIGU no próximo clique dela. Os grupos e o histórico continuam como estão, e o acesso pode ser devolvido depois.',
      rotulo: 'Bloquear acesso',
      tom: 'danger',
    },
    'inativar': {
      corpo: 'O registro sai das listas de escolha e continua no cadastro, com o histórico. Dá para reativar depois.',
      rotulo: 'Inativar',
      tom: 'danger',
    },
    'desbloquear': {
      corpo: 'A pessoa volta a entrar com a senha que já tinha. Se o bloqueio foi por tentativas de senha, a contagem zera.',
      rotulo: 'Desbloquear',
      tom: 'primary',
    },
    'bloquear-lote': {
      corpo: 'As contas marcadas perdem o acesso ao SIGU no próximo clique de cada pessoa. Os grupos e o histórico continuam como estão, e o acesso pode ser devolvido depois. Quem já está bloqueado fica de fora.',
      rotulo: 'Bloquear acesso',
      tom: 'danger',
    },
    'revogar-menu': {
      corpo: 'A pessoa deixa de ver este menu no próximo acesso, a não ser que ele também venha de um grupo. O acesso por grupo não muda.',
      rotulo: 'Revogar',
      tom: 'danger',
    },
    'sair-grupo': {
      corpo: 'Os menus que vinham só deste grupo deixam de valer no próximo acesso. Os menus concedidos direto à pessoa continuam.',
      rotulo: 'Tirar do grupo',
      tom: 'danger',
    },
    'redefinir-senha': {
      corpo: 'A pessoa recebe um e-mail com um link de uma hora para escolher outra senha. A senha atual continua valendo até ela trocar.',
      rotulo: 'Enviar e-mail',
      tom: 'primary',
    },
    'descartar-marcas': {
      corpo: 'As caixas voltam ao que está salvo. O que você marcou e desmarcou desde a última gravação se perde, e não há como recuperar.',
      rotulo: 'Descartar alterações',
      tom: 'danger',
    },
    'reemitir-cartao': {
      corpo: 'O cartão atual deixa de valer imediatamente e uma série nova é emitida. Quem estiver com o cartão antigo na mão não entra.',
      rotulo: 'Reemitir cartão',
      tom: 'danger',
    },
    'finalizar-analise': {
      corpo: 'A análise fecha com as decisões como estão e o candidato recebe o resultado. Depois de concluída, só reabrindo dá para mudar.',
      rotulo: 'Finalizar análise',
      tom: 'primary',
    },
    'reabrir-requerimento': {
      titulo: 'Reabrir o requerimento?',
      corpo: 'O requerimento volta para a Caixa de entrada, em análise, e o requerente vê a mudança no portal. O parecer anterior continua na linha do tempo.',
      rotulo: 'Reabrir',
      tom: 'primary',
    },
    'reabrir-analise': {
      corpo: 'A solicitação volta a Aguardando análise e as decisões podem ser alteradas na análise.',
      rotulo: 'Reabrir análise',
      tom: 'danger',
    },
    // Só com a resposta vazia (data-confirmar="se-vazio:#campo"): concluir
    // calado fechava o pedido sem uma palavra ao aluno (revisão de 28/09/2026).
    'concluir': {
      titulo: 'Concluir sem resposta ao aluno?',
      corpo: 'O requerimento fecha sem mensagem nenhuma ao requerente: ele só vê a situação mudar para Concluído. Para explicar a decisão, escreva a resposta antes de concluir.',
      rotulo: 'Concluir sem resposta',
      tom: 'primary',
    },
  };

  var caixa = null;

  /* Par de limpaFalta (estadoScript): ver o comentário de lá. */
  function marcaFalta(tr) {
    var grupo = tr.querySelector('[data-decisao]');
    if (!grupo) return;
    tr.setAttribute('data-falta', '');
    if (!grupo.id) grupo.id = 'decisao-' + Math.random().toString(36).slice(2, 8);
    var id = grupo.id + '-erro';
    if (!document.getElementById(id)) {
      var p = document.createElement('p');
      p.className = 'ucam-field__error';
      p.style.margin = '0.25rem 0 0';
      p.id = id;
      /* A FRASE DIZ O QUE FALTA E O QUE A IA ACHOU (28/09/2026: "seja mais
       * claro aqui"). "Escolha uma decisão." não dizia qual das três nem
       * por que a linha ficou sem: agora cita a sugestão daquela disciplina,
       * e na de revisar, o motivo que a máquina deu. */
      var sugF = tr.getAttribute('data-sugestao');
      var motivoF = tr.querySelector('td:nth-child(2) .td--apoio');
      motivoF = motivoF ? motivoF.textContent.trim().toLowerCase() : '';
      p.textContent = sugF === 'revisar'
        ? 'Falta a sua decisão. A IA pediu revisão' + (motivoF ? ' (' + motivoF + ')' : '') + ': isente, não isente ou peça documento.'
        : sugF === 'isentar' || sugF === 'nao'
          ? 'Falta a sua decisão. A IA sugere ' + (sugF === 'isentar' ? 'isentar' : 'não isentar') + ' (a opção marcada com o brilho); confirme ou escolha outra.'
          : 'Falta a sua decisão: isente, não isente ou peça documento.';
      grupo.insertAdjacentElement('afterend', p);
    }
    grupo.setAttribute('aria-invalid', 'true');
    var resto = (grupo.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== id; });
    grupo.setAttribute('aria-describedby', [id].concat(resto).join(' '));
  }
  function monta() {
    if (caixa) return caixa;
    caixa = document.createElement('dialog');
    caixa.className = 'ucam-dialog';
    caixa.innerHTML =
      '<form method="dialog" class="ucam-dialog__form">' +
        '<div class="ucam-dialog__header"><h2 class="ucam-dialog__title"></h2></div>' +
        '<div class="ucam-dialog__body"><p class="ucam-dialog__texto"></p></div>' +
        '<div class="ucam-dialog__footer">' +
          '<button class="ucam-btn ucam-btn--secondary" type="submit" value="nao" data-cancelar>Cancelar</button>' +
          '<button class="ucam-btn ucam-btn--primary" type="submit" value="sim" data-confirmar-ok></button>' +
        '</div>' +
      '</form>';
    // DENTRO do .ucam, não no body: os tokens e a fonte do sistema são
    // escopados nele, e um diálogo pendurado no body sai em Times, com as
    // medidas do navegador. O <dialog> modal desenha na top layer de qualquer
    // jeito, então aninhar não muda o empilhamento — muda só a herança.
    // E dentro do .ucam-shell quando há um: a subpaleta do app (ADR-037) mora
    // no [data-sistema] dele, e fora dele o primário da confirmação saía na
    // cor da marca enquanto o do cabeçalho saía na do app.
    (document.querySelector('.ucam-shell[data-sistema]') || document.querySelector('.ucam') || document.body).appendChild(caixa);
    return caixa;
  }

  // O foco de saída: quem abriu, se ainda existe; senão o título da região,
  // que recebe tabindex -1 só para poder recebê-lo.
  function devolveFoco(gatilho, ancora) {
    if (gatilho && gatilho.isConnected) return gatilho.focus();
    var titulo = ancora && (ancora.querySelector('.ucam-section__title, h2, h3'));
    if (!titulo) return;
    titulo.setAttribute('tabindex', '-1');
    titulo.focus();
  }

  document.addEventListener('click', function (e) {
    var botao = e.target.closest && e.target.closest('[data-confirmar]');
    if (!botao || botao.hasAttribute('data-confirmado')) return;
    // CONFIRMAÇÃO CONDICIONAL: data-confirmar="se-vazio:<seletor>" só
    // pergunta quando aquele campo está vazio (Concluir sem resposta).
    var condicao = botao.getAttribute('data-confirmar') || '';
    if (condicao.indexOf('se-vazio:') === 0) {
      var campoCond = document.querySelector(condicao.slice(9));
      if (campoCond && campoCond.value.trim()) return;
    }
    e.preventDefault();
    e.stopPropagation();

    var acao = botao.getAttribute('data-acao');
    // O texto mora aqui, por ação. A ação em lote genérica (lote-marcar) traz
    // o seu na marcação, porque o que ela faz muda de tela para tela.
    var texto = TEXTOS[acao] || (botao.hasAttribute('data-confirmar-corpo') ? {
      corpo: botao.getAttribute('data-confirmar-corpo'),
      rotulo: botao.getAttribute('data-confirmar-rotulo') || 'Confirmar',
      tom: botao.getAttribute('data-confirmar-tom') || 'primary',
    } : null);
    if (!texto) return;

    // OS CAMPOS DA DECISÃO SÃO COBRADOS AO FECHAR (isenção, 06/10/2026).
    // Isentar sem a disciplina de origem, ou pedir documento sem dizer qual,
    // não fecha: o erro vai para o primeiro campo vazio, com o nome da
    // disciplina, e nenhum diálogo abre. Salvar rascunho não passa por aqui.
    if (acao === 'finalizar-analise' && window.ucamErroDeCampo) {
      var faltaCampo = Array.prototype.filter.call(
        document.querySelectorAll('[data-decisoes] [data-campos]:not([hidden]) [aria-required="true"]'),
        function (c) { return !c.value.trim(); },
      )[0];
      if (faltaCampo) {
        var linhaFalta = faltaCampo.closest('tr');
        var discFalta = linhaFalta ? linhaFalta.getAttribute('data-disciplina') : '';
        window.ucamErroDeCampo(faltaCampo, faltaCampo.tagName === 'TEXTAREA'
          ? 'Diga o que o candidato deve enviar' + (discFalta ? ' para ' + discFalta : '') + '.'
          : 'Preencha este campo' + (discFalta ? ' de ' + discFalta : '') + ' para fechar a análise: ele vai para o histórico do aluno.');
        faltaCampo.scrollIntoView({ block: 'center' });
        return;
      }
    }

    // ITEM DE MENU: esta captura para a propagação, então o menu não fecharia
    // sozinho e ficaria aberto atrás do diálogo. Ele fecha aqui, e o foco de
    // volta vai para o gatilho — o item some com o menu.
    var menuDoItem = botao.closest('[role="menu"]');
    var gatilhoMenu = menuDoItem && menuDoItem.id && document.querySelector('[aria-controls="' + menuDoItem.id + '"]');
    if (gatilhoMenu) { gatilhoMenu.setAttribute('aria-expanded', 'false'); menuDoItem.hidden = true; }
    var retorno = gatilhoMenu || botao;

    // BARREIRA DAS SEM DECISÃO (isenção): o diálogo é aviso, não confirmação —
    // nomeia quais faltam, e a saída leva à primeira delas. Nunca sugere "não
    // isentar" para fechar: falta de documento é "Pedir documento", que não
    // indefere nada e faz a solicitação esperar o candidato.
    var pend = parseInt(botao.getAttribute('data-pendentes') || '0', 10);
    if (pend > 0) {
      var faltam = Array.prototype.filter.call(document.querySelectorAll('[data-decisoes] tr[data-disciplina]'), function (tr) { return !tr.getAttribute('data-decidida'); });
      var nomes = faltam.map(function (tr) { return tr.getAttribute('data-disciplina'); });
      var lista = nomes.length < 2 ? nomes[0] : nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
      faltam.forEach(marcaFalta);
      var da = monta();
      da.querySelector('.ucam-dialog__title').textContent = (pend === 1 ? 'Falta 1 decisão' : 'Faltam ' + pend + ' decisões');
      da.querySelector('.ucam-dialog__texto').textContent = lista + (pend === 1 ? ' ainda não tem decisão, e está marcada na tabela. ' : ' ainda não têm decisão, e estão marcadas na tabela. ') +
        'Se falta documento para decidir, marque "Pedir documento": a solicitação espera o candidato, sem indeferir nada.';
      var okA = da.querySelector('[data-confirmar-ok]'); okA.hidden = true;
      var canc = da.querySelector('[data-cancelar]'); canc.textContent = 'Ir para a primeira';
      da.onclose = function () {
        da.onclose = null; okA.hidden = false; canc.textContent = 'Cancelar';
        // window.ucamIrFalta (estadoScript) também tira o filtro de período
        // que escondia a linha; o caminho de baixo fica para tela sem ele.
        if (window.ucamIrFalta && window.ucamIrFalta(null, true)) return;
        var alvoF = faltam[0] && faltam[0].querySelector('[data-decisao] button');
        if (alvoF) { alvoF.scrollIntoView({ block: 'center' }); alvoF.focus(); }
        else devolveFoco(retorno, botao.closest('section') || botao.closest('main'));
      };
      da.showModal(); canc.focus();
      return;
    }

    /* O PEDIDO DIZ O QUE FALTA (28/09/2026). Pedir documento sem dizer qual
     * mandava ao candidato um "falta documento" que ele não sabe cumprir. Com
     * disciplina em "Pedir documento", a observação é obrigatória: vazia, o
     * campo recebe o erro (contrato field.json: frase, aria-invalid, id na
     * frente do aria-describedby) e o foco, e nenhum diálogo abre. */
    if (acao === 'finalizar-analise') {
      var pedidas = Array.prototype.filter.call(document.querySelectorAll('[data-decisoes] tr[data-disciplina]'), function (tr) { return tr.getAttribute('data-decidida') === 'documento'; })
        .map(function (tr) { return tr.getAttribute('data-disciplina'); });
      var obsV = document.querySelector('textarea[data-observacao]');
      if (pedidas.length && obsV && !obsV.value.trim()) {
        var idE = obsV.id + '-erro';
        var erroV = document.getElementById(idE);
        if (!erroV) {
          erroV = document.createElement('span');
          erroV.className = 'ucam-field__error';
          erroV.id = idE;
          var cascaV = obsV.closest('.ucam-field');
          if (cascaV && window.ucamPoeErro) window.ucamPoeErro(cascaV, erroV); else obsV.insertAdjacentElement('afterend', erroV);
        }
        erroV.textContent = 'Diga ao candidato qual documento falta para ' + (pedidas.length < 2 ? pedidas[0] : pedidas.slice(0, -1).join(', ') + ' e ' + pedidas[pedidas.length - 1]) + '.';
        obsV.setAttribute('aria-invalid', 'true');
        var restoV = (obsV.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== idE; });
        obsV.setAttribute('aria-describedby', [idE].concat(restoV).join(' '));
        obsV.scrollIntoView({ block: 'center' });
        obsV.focus();
        obsV.addEventListener('input', function limpa() {
          if (!obsV.value.trim()) return;
          obsV.removeEventListener('input', limpa);
          var e2 = document.getElementById(idE); if (e2) e2.remove();
          obsV.removeAttribute('aria-invalid');
          obsV.setAttribute('aria-describedby', restoV.join(' '));
        });
        return;
      }
    }

    /* A PRÉVIA DO LOTE (ADR-096, variante Operação em lote). Antes de aplicar
     * a muitos, a confirmação diz o efeito com os números das linhas
     * marcadas: quantas entram e quanto pesam, quantas ficam de fora e por
     * quê (o selo de cada uma), e quem é avisado. "Salvar mensalidades?" sem
     * número pedia à pessoa que lembrasse do que marcou três telas acima. */
    var previa = null;
    if (botao.hasAttribute('data-lote-previa')) {
      var barraP = botao.closest('.ucam-lote');
      var tabP = barraP && barraP.parentElement.querySelector('table');
      var marcP = tabP ? Array.prototype.filter.call(tabP.querySelectorAll('tbody .td--selecao input'), function (c) { return c.checked && !c.closest('[hidden]'); }) : [];
      if (marcP.length) {
        var soP = botao.getAttribute('data-lote-so');
        var entram = [], fora = [];
        marcP.forEach(function (c) {
          var tr = c.closest('tr');
          var tok = (tr.getAttribute('data-situacao') || '').split(' ');
          (soP && !soP.split(' ').some(function (x) { return tok.indexOf(x) >= 0; }) ? fora : entram).push(tr);
        });
        var plural = barraP.getAttribute('data-lote-nome') || 'itens';
        var singular = barraP.getAttribute('data-lote-singular') || plural.replace(/s$/, '');
        var conta = function (k) { return k + ' ' + (k === 1 ? singular : plural); };
        var nomeDe = function (tr) {
          var cel = tr.querySelector('th[scope="row"]');
          return cel ? (cel.firstChild && cel.firstChild.nodeType === 3 ? cel.firstChild.textContent : cel.textContent).trim() : '';
        };
        var lista = function (xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1]; };
        var pares = [];
        if (entram.length) {
          var qtdP = 0, valP = 0, temV = false;
          entram.forEach(function (tr) {
            qtdP += parseInt(tr.getAttribute('data-lote-qtd') || '0', 10);
            if (tr.hasAttribute('data-lote-valor')) { temV = true; valP += parseFloat(tr.getAttribute('data-lote-valor')); }
          });
          var somaP = barraP.getAttribute('data-lote-soma');
          pares.push(['Entram', conta(entram.length) + (somaP && qtdP ? ' · ' + qtdP.toLocaleString('pt-BR') + ' ' + somaP : '')]);
          if (temV) pares.push(['Valor', valP.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })]);
        }
        if (fora.length) {
          pares.push(['Ficam de fora', conta(fora.length) + ': ' + lista(fora.map(function (tr) {
            var selo = tr.querySelector('[data-selo]');
            return nomeDe(tr) + (selo ? ' (' + selo.textContent.trim().toLowerCase() + ')' : '');
          })), 'warning']);
        }
        if (entram.length && botao.hasAttribute('data-lote-avisa')) pares.push(['Quem é avisado', botao.getAttribute('data-lote-avisa')]);
        previa = { entram: entram.length, pares: pares, titulo: (botao.getAttribute('data-confirmar-titulo') || '').replace('{n}', entram.length).replace('{nome}', entram.length === 1 ? singular : plural) };
      }
    }

    var d = monta();
    d.querySelector('.ucam-dialog__title').textContent = (previa && previa.titulo) || texto.titulo || (botao.getAttribute('aria-label') || botao.textContent.trim()) + '?';
    d.querySelector('.ucam-dialog__texto').textContent = texto.corpo;
    var dlVelha = d.querySelector('.ucam-dialog__previa');
    if (dlVelha) dlVelha.remove();
    if (previa) {
      var dl = document.createElement('dl');
      dl.className = 'ucam-descricao ucam-descricao--1 ucam-dialog__previa';
      previa.pares.forEach(function (p) {
        var par = document.createElement('div'); par.className = 'ucam-descricao__par';
        var dt = document.createElement('dt'); dt.className = 'ucam-descricao__rotulo'; dt.textContent = p[0];
        var dd = document.createElement('dd'); dd.className = 'ucam-descricao__valor' + (p[2] ? ' ucam-descricao__valor--' + p[2] : ''); dd.textContent = p[1];
        par.appendChild(dt); par.appendChild(dd); dl.appendChild(par);
      });
      d.querySelector('.ucam-dialog__body').insertBefore(dl, d.querySelector('.ucam-dialog__texto'));
      // Nada do que foi marcado entra: o diálogo vira aviso, sem o botão de
      // aplicar, como a barreira das sem decisão da isenção.
      if (!previa.entram) {
        d.querySelector('.ucam-dialog__title').textContent = 'Nenhum dos marcados entra';
        d.querySelector('.ucam-dialog__texto').textContent = 'Nada foi aplicado. Marque na lista os que podem entrar.';
        var okN = d.querySelector('[data-confirmar-ok]'); okN.hidden = true;
        var canN = d.querySelector('[data-cancelar]'); canN.textContent = 'Voltar';
        d.onclose = function () { d.onclose = null; okN.hidden = false; canN.textContent = 'Cancelar'; devolveFoco(retorno, botao.closest('section') || botao.closest('main')); };
        d.showModal(); canN.focus();
        return;
      }
    }
    var rotuloOk = texto.rotulo;
    // Finalizar nomeia os números: o resumo da tabela ([data-totais]) abre o corpo.
    // Com documento pedido, o mesmo botão é "Enviar pedido ao candidato" e diz o que acontece.
    if (acao === 'finalizar-analise') {
      var totais = document.querySelector('[data-totais]');
      var aguardam = Array.prototype.filter.call(document.querySelectorAll('[data-decisoes] tr[data-disciplina]'), function (tr) { return tr.getAttribute('data-decidida') === 'documento'; })
        .map(function (tr) { return tr.getAttribute('data-disciplina'); });
      if (aguardam.length) {
        rotuloOk = 'Enviar pedido';
        d.querySelector('.ucam-dialog__texto').textContent = (aguardam.length < 2 ? aguardam[0] + ' aguarda' : aguardam.slice(0, -1).join(', ') + ' e ' + aguardam[aguardam.length - 1] + ' aguardam') +
          ' documento. A análise não fecha: a solicitação vai para Aguardando candidato, com 15 dias para o envio, e as decisões tomadas ficam salvas. Quando o documento chegar, ela volta à fila.';
      } else if (totais) d.querySelector('.ucam-dialog__texto').textContent = totais.textContent.trim() + '. ' + texto.corpo;
    }
    var ok = d.querySelector('[data-confirmar-ok]');
    ok.textContent = rotuloOk;
    // O tom destrutivo é data-tone, não modificador: ver a nota do .ucam-btn.
    if (texto.tom === 'danger') ok.setAttribute('data-tone', 'danger');
    else ok.removeAttribute('data-tone');
    var ancora = botao.closest('section') || botao.closest('main');

    d.onclose = function () {
      var sim = d.returnValue === 'sim';
      d.onclose = null;
      if (sim) {
        botao.setAttribute('data-confirmado', '');
        botao.click();
        botao.removeAttribute('data-confirmado');
      }
      devolveFoco(retorno, ancora);
    };

    d.showModal();
    // NUNCA a ação destrutiva: o foco pousa em Cancelar (contrato dialog).
    d.querySelector('[data-cancelar]').focus();
  }, true);
})();
`;

/**
 * O DIÁLOGO QUE PERGUNTA QUAL, irmão do confirmaScript.
 *
 * Confirmar é sim ou não, e o diálogo pode ser montado pelo script. Escolher
 * qual grupo é outra coisa: tem um controle dentro, e controle mora na
 * marcação da tela — é lá que se escreve a etiqueta, a lista e a dica. Por
 * isso aqui o <dialog> vem do HTML e o script só o abre, lê a escolha e
 * devolve o clique ao botão, com data-confirmado e data-escolha.
 *
 * O efeito continua no estadoScript, como no confirmaScript: quem sabe mexer
 * na tela é ele, e um só lugar decide o que "adicionar a grupo" faz.
 */
export const dialogoScript = `
(function () {
  document.addEventListener('click', function (e) {
    var botao = e.target.closest && e.target.closest('[data-abre-dialogo]');
    if (!botao || botao.hasAttribute('data-confirmado')) return;
    var d = document.getElementById(botao.getAttribute('data-abre-dialogo'));
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();

    // O TEXTO VEM ANTES DA ESCOLHA (06/10/2026): quando a ação exige um
    // campo da página preenchido (o parecer, ao concluir), a recusa é erro
    // desse campo e o diálogo nem abre. Abrir, escolher e só então ouvir
    // "falta o texto" faria a pessoa refazer a escolha.
    var exige = botao.getAttribute('data-exige-texto');
    var campoExigido = exige && document.querySelector(exige);
    if (campoExigido && !campoExigido.value.trim() && window.ucamErroDeCampo) {
      window.ucamErroDeCampo(campoExigido, botao.getAttribute('data-exige-msg') || 'Preencha este campo antes de continuar.');
      return;
    }

    // EDITAR A LINHA (ADR-096): o diálogo abre com o que a linha mostra, campo
    // a campo pelo mesmo data-para → data-c com que o adicionar escreve.
    if (botao.getAttribute('data-acao') === 'editar-linha') {
      var trE = botao.closest('tr');
      Array.prototype.forEach.call(d.querySelectorAll('[data-para]'), function (campo) {
        var cel = trE && trE.querySelector('[data-c="' + campo.getAttribute('data-para') + '"]');
        var ent = campo.querySelector('input:not([type="checkbox"]), textarea');
        if (cel && ent) ent.value = cel.textContent.trim();
      });
    }

    d.returnValue = '';
    d.onclose = function () {
      d.onclose = null;
      if (d.returnValue === 'ok') {
        // Dois formatos: o <select> da marcação crua e o gatilho de listbox
        // que o listboxSelects põe no lugar dele nas telas. O rótulo do
        // gatilho É a escolha — é o que a pessoa lê antes de confirmar.
        var sel = d.querySelector('select');
        var gatilho = d.querySelector('[data-listbox]');
        var valor = sel ? sel.options[sel.selectedIndex].text : gatilho ? gatilho.textContent.trim() : '';
        if (valor) botao.setAttribute('data-escolha', valor);
        botao.setAttribute('data-confirmado', '');
        botao.click();
        botao.removeAttribute('data-confirmado');
      }
      // O foco volta a quem abriu, como no confirmaScript.
      if (botao.isConnected) botao.focus();
    };

    d.showModal();
    // Aqui o foco PODE pousar no controle: ele não decide nada sozinho, e
    // quem abriu um diálogo de escolha veio justamente escolher.
    var primeiro = d.querySelector('select, [data-listbox], input, textarea');
    if (primeiro) primeiro.focus();
  }, true);

  /* CLICAR NO FUNDO FECHA (08/10/2026: "clicar fora no modal faz fechar").
   * O contrato (dismissible, padrão true) promete Esc, fundo e ×; o <dialog>
   * nativo entrega só o Esc. O ::backdrop não recebe evento próprio: o clique
   * nele chega ao próprio <dialog>, e o que distingue fundo de conteúdo é o
   * retângulo — ponto fora da caixa, foi no fundo. Mesma conta do
   * aoClicarNoFundo do Trilho B. Vale para TODO .ucam-dialog da página, o do
   * HTML e o que o confirmaScript monta, e respeita as duas exceções do
   * contrato: aria-busy (operação em curso) e data-dismissible="false"
   * (perda de dado, com saída rotulada na tela). Fechar pelo fundo é desistir:
   * returnValue fica vazio e o onclose de quem abriu não confirma nada. */
  document.addEventListener('click', function (e) {
    var d = e.target;
    if (!d || d.tagName !== 'DIALOG' || !d.open || !d.classList.contains('ucam-dialog')) return;
    if (d.getAttribute('aria-busy') === 'true' || d.getAttribute('data-dismissible') === 'false') return;
    var r = d.getBoundingClientRect();
    var dentro = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!dentro) d.close();
  });
})();
`;

/**
 * A GAVETA: painel que entra pela borda para uma tarefa curta sem tirar a
 * pessoa da lista que ela estava lendo (contrato drawer.json).
 *
 * O que o contrato exige e o que o código faz:
 *   - foco entra no primeiro interativo do CORPO, nunca no fechar, que é a
 *     saída;
 *   - foco preso enquanto aberta: quem prende é o `inert` no resto da página,
 *     não um laço de Tab escrito à mão — o navegador já sabe fazer isso, e
 *     `inert` cobre até documento de iframe aninhado;
 *   - Esc fecha e o foco volta a quem abriu;
 *   - a rolagem do documento trava; a única área que rola é o corpo;
 *   - clicar no scrim fecha, porque a gaveta é dispensável por natureza.
 *
 * Não empilha: gaveta aberta não abre outra (limite do contrato).
 */
export const gavetaScript = `
(function () {
${FN_ANUNCIA}
  var aberta = null;
  var gatilho = null;

  /**
   * O que fica inerte: os IRMÃOS da gaveta em cada nível, subindo até o body.
   *
   * A primeira versão marcava os filhos do body e pronto — e a gaveta vive
   * dentro do .ucam, não no body. Resultado: o ancestral dela virava inerte e
   * a gaveta inteira ia junto, sem foco possível. Medido em 20/09/2026: o
   * foco de abertura caía no pular-para-o-conteúdo.
   */
  function irmaos(painel) {
    var fora = [];
    for (var n = painel; n && n !== document.body; n = n.parentElement) {
      Array.prototype.forEach.call(n.parentElement ? n.parentElement.children : [], function (irmao) {
        if (irmao !== n && !irmao.classList.contains('ucam-drawer-scrim')) fora.push(irmao);
      });
    }
    return fora;
  }

  /**
   * GAVETA COM SALVAR: grava na linha, e fechar sem salvar desfaz (28/09/2026).
   *
   * Em Cursos, "Salvar" só anunciava "Salvo." — a linha continuava dizendo
   * "Ligada" depois de a pessoa desligar a análise, e Cancelar deixava a caixa
   * desmarcada para a próxima abertura. Agora, numa gaveta que tem
   * data-acao="salvar": abrir fotografa os controles; Salvar escreve cada
   * controle com data-grava="x" na célula data-celula="x" da linha de quem
   * abriu (e no data-x da própria <tr>, que é por onde o filtro recorta);
   * qualquer outra saída — Cancelar, X, Esc, fundo — devolve a fotografia.
   *
   * O valor de uma caixa de marcação vem de data-grava-sim / data-grava-nao;
   * o de um select, da opção escolhida. Se a página tem
   * <template data-modelo="x:valor">, a célula recebe esse desenho (o selo);
   * senão, o texto vai para [data-celula-texto] e o avatar da célula ganha as
   * iniciais do nome.
   */
  var foto = null;

  // Nas telas o <select> vira gatilho + listbox (select-listbox.mjs): o
  // estado dele é o texto do gatilho, o data-valor e a opção aria-selected.
  function controles(painel) {
    return Array.prototype.slice.call(painel.querySelectorAll('input, select, textarea, [data-listbox]'));
  }

  function listaDe(c) {
    return document.getElementById(c.getAttribute('aria-controls') || '');
  }

  function fotografar(painel) {
    if (!painel.querySelector('[data-acao="salvar"]')) { foto = null; return; }
    foto = controles(painel).map(function (c) {
      if (c.hasAttribute('data-listbox')) {
        var lb = listaDe(c);
        var sel = lb && lb.querySelector('[aria-selected="true"]');
        return { c: c, texto: c.textContent, valor: c.getAttribute('data-valor'), opcao: sel };
      }
      return { c: c, checked: c.checked, value: c.value };
    });
  }

  function desfazer() {
    if (!foto) return;
    foto.forEach(function (f) {
      if (f.c.hasAttribute('data-listbox')) {
        f.c.textContent = f.texto;
        if (f.valor === null) f.c.removeAttribute('data-valor'); else f.c.setAttribute('data-valor', f.valor);
        var lb = listaDe(f.c);
        if (lb) Array.prototype.forEach.call(lb.querySelectorAll('[role="option"]'), function (o) {
          o.setAttribute('aria-selected', o === f.opcao ? 'true' : 'false');
        });
      } else if (f.c.type === 'checkbox' || f.c.type === 'radio') f.c.checked = f.checked;
      else f.c.value = f.value;
    });
    foto = null;
  }

  function iniciais(nome) {
    var partes = nome.split(' ').filter(function (p) { return p.length > 2 && p.charAt(0) === p.charAt(0).toUpperCase(); });
    if (!partes.length) return '';
    return (partes[0].charAt(0) + (partes.length > 1 ? partes[partes.length - 1].charAt(0) : '')).toUpperCase();
  }

  function gravar(painel, linha) {
    foto = null;
    if (!linha) return;
    Array.prototype.forEach.call(painel.querySelectorAll('[data-grava]'), function (c) {
      var campo = c.getAttribute('data-grava');
      var valor = c.type === 'checkbox'
        ? c.getAttribute(c.checked ? 'data-grava-sim' : 'data-grava-nao')
        : c.hasAttribute('data-listbox') ? c.textContent.trim()
        : (c.tagName === 'SELECT' && c.selectedIndex >= 0 ? c.options[c.selectedIndex].text : c.value);
      if (valor == null) return;
      if (linha.hasAttribute('data-' + campo)) linha.setAttribute('data-' + campo, valor);
      var celula = linha.querySelector('[data-celula="' + campo + '"]');
      if (!celula) return;
      var modelo = document.querySelector('template[data-modelo="' + campo + ':' + valor + '"]');
      if (modelo) return celula.replaceChildren(modelo.content.cloneNode(true));
      var texto = celula.querySelector('[data-celula-texto]') || celula;
      texto.textContent = valor;
      var avatar = celula.querySelector('.ucam-avatar');
      if (avatar) avatar.textContent = iniciais(valor);
    });
    linha.removeAttribute('data-eco');
    void linha.offsetWidth;
    linha.setAttribute('data-eco', 'true');
    setTimeout(function () { linha.removeAttribute('data-eco'); }, 1700);
    /* O RESUMO ACOMPANHA (28/09/2026). "5 cursos · análise automatizada
     * ligada em 2" ficava no número velho depois de salvar. O resumo que
     * declara data-resumo-conta="campo:valor" e data-resumo-modelo (com {n} e
     * {total}) é recontado pelas linhas da mesma tabela. */
    var tabela = linha.closest('table');
    Array.prototype.forEach.call(document.querySelectorAll('[data-resumo-conta]'), function (r) {
      if (!tabela) return;
      var p = r.getAttribute('data-resumo-conta').split(':');
      var linhas = tabela.tBodies[0] ? Array.prototype.slice.call(tabela.tBodies[0].rows).filter(function (tr) { return tr.hasAttribute('data-' + p[0]); }) : [];
      var n = linhas.filter(function (tr) { return tr.getAttribute('data-' + p[0]) === p[1]; }).length;
      r.textContent = r.getAttribute('data-resumo-modelo').replace('{n}', n).replace('{total}', linhas.length);
    });
    // E a frase diz O QUE mudou, com o nome do registro: "Salvo." sozinho
    // não confirma que a coordenação de Direito passou a Sílvia Moura.
    var nome = linha.querySelector('.td--pessoa__nome');
    var partes = [];
    Array.prototype.forEach.call(painel.querySelectorAll('[data-grava]'), function (c) {
      var rot = c.getAttribute('data-grava-rotulo');
      if (!rot) return;
      var v = c.type === 'checkbox' ? c.getAttribute(c.checked ? 'data-grava-sim' : 'data-grava-nao')
        : c.hasAttribute('data-listbox') ? c.textContent.trim()
        : (c.tagName === 'SELECT' && c.selectedIndex >= 0 ? c.options[c.selectedIndex].text : c.value);
      partes.push(rot + ' ' + v);
    });
    var frase = 'Salvo' + (nome ? ' em ' + nome.textContent.trim() : '') + (partes.length ? ': ' + partes.join(', ') : '') + '.';
    anuncia(frase, painel);
    if (window.ucamToast) window.ucamToast(frase);
  }

  function abrir(painel, quem) {
    if (aberta) return;
    aberta = painel;
    gatilho = quem;
    fotografar(painel);
    painel.hidden = false;
    var scrim = painel.previousElementSibling;
    if (scrim && scrim.classList.contains('ucam-drawer-scrim')) scrim.hidden = false;
    irmaos(painel).forEach(function (n) { n.setAttribute('inert', ''); });
    document.documentElement.style.overflow = 'hidden';
    var corpo = painel.querySelector('.ucam-drawer__body');
    // a[href], e não [href]: o <use href="#i-…"> de todo ícone casava com
    // [href] e ganhava o foco — que não pega em SVG, e ficava no body. Na
    // gaveta da matriz (só leitura, ícones no corpo) o foco nunca entrava.
    // Sem interativo no corpo, quem recebe o foco é o próprio painel.
    // Só o que se vê, e não o copiar: ele some sob toque (display: none,
    // o foco não pega) e, no mouse, abrir a gaveta no botão de copiar o
    // código da matriz é pousar num acessório.
    var primeiro = corpo && Array.prototype.find.call(
      corpo.querySelectorAll('button:not(.ucam-copiar), a[href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"]):not(svg *)'),
      function (el) { return el.getClientRects().length > 0; });
    // DEPOIS de quem fechou o menu. A gaveta costuma ser aberta por um item de
    // menu, e o script do menu devolve o foco ao gatilho dele ao fechar — se a
    // gaveta focar antes, o menu rouba o foco em seguida e a pessoa continua
    // atrás da sobreposição. Medido em 20/09/2026: o foco caía no pular-para-o-
    // conteúdo, fora da gaveta.
    setTimeout(function () { (primeiro || painel).focus(); }, 0);
  }

  function fechar() {
    if (!aberta) return;
    var painel = aberta;
    aberta = null;
    desfazer();
    painel.hidden = true;
    var scrim = painel.previousElementSibling;
    if (scrim && scrim.classList.contains('ucam-drawer-scrim')) scrim.hidden = true;
    irmaos(painel).forEach(function (n) { n.removeAttribute('inert'); });
    document.documentElement.style.overflow = '';
    // O foco volta a quem abriu, se ele ainda estiver ALCANÇÁVEL. Item de menu
    // não está: o menu fechou junto com a abertura da gaveta, e focar um nó
    // escondido joga o foco no começo do documento. Nesse caso a saída é o
    // gatilho do próprio menu, que continua na tela e é de onde a pessoa veio.
    var volta = gatilho;
    if (volta && (!volta.isConnected || volta.offsetParent === null)) {
      var menu = volta.closest('.ucam-menu');
      volta = menu ? document.getElementById(menu.getAttribute('aria-labelledby') || '') : null;
    }
    if (volta) volta.focus();
    gatilho = null;
  }

  document.addEventListener('click', function (e) {
    var abre = e.target.closest && e.target.closest('[data-abre-gaveta]');
    if (abre) {
      var painel = document.getElementById(abre.getAttribute('data-abre-gaveta'));
      if (!painel) return;
      e.preventDefault();
      return abrir(painel, abre);
    }
    if (!aberta) return;
    // Salvar que NÃO fecha: o que está nos controles passa a ser o salvo.
    // ADR-057: gravar na linha é o protótipo fingindo o servidor; na
    // aplicação a gaveta só abre, prende o foco e fecha.
    var REF = document.documentElement.hasAttribute('data-referencia');
    if (e.target.closest('[data-acao="salvar"]:not([data-fecha-gaveta])') && aberta.contains(e.target)) {
      if (REF) gravar(aberta, gatilho && gatilho.closest('tr'));
      return fotografar(aberta);
    }
    if (e.target.closest('[data-fecha-gaveta]')) {
      if (REF && e.target.closest('[data-acao="salvar"]')) gravar(aberta, gatilho && gatilho.closest('tr'));
      return fechar();
    }
    if (e.target.classList && e.target.classList.contains('ucam-drawer-scrim')) return fechar();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && aberta) {
      e.preventDefault();
      fechar();
    }
  });
})();
`;

/**
 * A CAIXA DE ENTRADA NO CELULAR: um painel de cada vez.
 *
 * Abaixo de controle-deitado a lista e o detalhe não cabem lado a lado, e
 * empilhá-los com a lista presa a 24rem cortava o quarto item numa rolagem
 * interna dentro de outra rolagem (visto a 375px em 24/09/2026). Aqui a lista
 * ocupa a página inteira e escolher um item TROCA o painel: o detalhe entra no
 * lugar dela com "Voltar à lista" no alto, e voltar devolve o foco ao item
 * escolhido. É o padrão de mestre-detalhe de todo telefone.
 *
 * O item é <button class="ucam-list-item__alvo"> como o contrato do ListItem
 * manda quando escolher governa um painel: aria-pressed no controle,
 * aria-current no <li>, que é por onde a folha pinta. Em largura cheia o
 * clique só move a escolha; o painel continua ao lado.
 */
/**
 * O FOCO QUE ROLA ATÉ O CONTROLE (25/09/2026). Segmented, abas e a área de
 * chips rolam na horizontal em tela estreita, e o foco que caía num segmento
 * fora da vista não o trazia: medido a 375px em Usuários, "Aguardando acesso"
 * focado a 246–387px num rolo que termina em 355 — o anel cortado pela borda
 * e o rótulo pela metade. Ao receber foco, o controle rola o próprio trilho
 * até caber inteiro, com uma folga para o esmaecimento da ponta não comer o
 * anel. Só o eixo horizontal, e só dentro do trilho: a página não se mexe.
 */
export const roloScript = `
(function () {
  var FOLGA = 24;
  document.addEventListener('focusin', function (e) {
    var alvo = e.target;
    if (!alvo || !alvo.closest) return;
    var trilho = alvo.closest('.ucam-segmented, .ucam-tabs, .ucam-viewbar__chips, .ucam-topnav__scroll');
    if (!trilho || trilho === alvo || trilho.scrollWidth <= trilho.clientWidth) return;
    var t = trilho.getBoundingClientRect();
    var a = alvo.getBoundingClientRect();
    if (a.left < t.left + FOLGA) trilho.scrollLeft -= (t.left + FOLGA) - a.left;
    else if (a.right > t.right - FOLGA) trilho.scrollLeft += a.right - (t.right - FOLGA);
  });
})();
`.trim();

/**
 * O TOAST (ADR-052, 25/09/2026: "coloque toast pra todas as ações de
 * sistema"). Até aqui ele estava fora do catálogo por decisão — "mensagem
 * que some não pode carregar informação necessária" — e a decisão nova
 * guarda essa razão: o toast CONFIRMA, não informa. Quando a confirmação
 * carrega algo que a pessoa vai precisar depois (o número do protocolo), o
 * alerta ancorado continua saindo junto.
 *
 * Não é região viva: quem fala é a região de anúncio do shell, que já disse
 * a mesma frase. Some em 5s, mas PARA enquanto o ponteiro ou o foco estão
 * nele (2.2.1); tem fechar; no máximo três, o mais antigo sai primeiro.
 */
export const toastScript = `
(function () {
  var VIDA = 5000;
  var MAX = 3;
  var ICONE = { success: 'circleCheck', info: 'info', warning: 'triangleAlert', danger: 'circleAlert' };
  var regiao = null;

  function pilha() {
    if (regiao && regiao.isConnected) return regiao;
    regiao = document.createElement('div');
    regiao.className = 'ucam-toasts';
    (document.querySelector('.ucam') || document.body).appendChild(regiao);
    return regiao;
  }

  function sai(el) {
    if (!el || el.hasAttribute('data-saindo')) return;
    el.setAttribute('data-saindo', '');
    clearTimeout(el._t);
    setTimeout(function () { el.remove(); }, 160);
  }

  function arma(el) {
    clearTimeout(el._t);
    el._t = setTimeout(function () { sai(el); }, VIDA);
  }

  window.ucamToast = function (texto, tom) {
    if (!texto) return;
    tom = ICONE[tom] ? tom : 'success';
    var p = pilha();
    // Quantos cabem: a folha diz (--ucam-toasts-max, 1 no telefone). O que
    // sai é o mais antigo, e sai NA HORA — o "saindo" com animação continuava
    // ocupando a pilha e o novo nascia em cima dele.
    var max = parseInt(getComputedStyle(p).getPropertyValue('--ucam-toasts-max'), 10) || MAX;
    var vivos = function () { return p.querySelectorAll('.ucam-toast:not([data-saindo])'); };
    // O MESMO AVISO NÃO EMPILHA (19/11/2026: três "Resultado calculado às
    // 17:57" um sobre o outro, de três cliques). O que já está na tela com o
    // mesmo texto e tom renasce no lugar, com a vida reiniciada.
    var igual = Array.prototype.filter.call(vivos(), function (t) {
      return t.classList.contains('ucam-toast--' + tom) && t.querySelector('.ucam-toast__texto').textContent === texto;
    })[0];
    if (igual) { p.appendChild(igual); arma(igual); return igual; }
    while (vivos().length >= max) { var velho = vivos()[0]; clearTimeout(velho._t); velho.remove(); }
    var el = document.createElement('div');
    el.className = 'ucam-toast ucam-toast--' + tom;
    el.innerHTML =
      '<svg class="ic" aria-hidden="true"><use href="#i-' + ICONE[tom] + '"/></svg>' +
      '<span class="ucam-toast__texto"></span>' +
      '<button class="ucam-toast__fechar" type="button" aria-label="' + (tom === 'danger' || tom === 'warning' ? 'Fechar aviso' : 'Fechar confirmação') + '">' +
      '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button>';
    el.querySelector('.ucam-toast__texto').textContent = texto;
    el.querySelector('.ucam-toast__fechar').addEventListener('click', function () { sai(el); });
    ['mouseenter', 'focusin'].forEach(function (ev) { el.addEventListener(ev, function () { clearTimeout(el._t); }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { el.addEventListener(ev, function () { if (!el.matches(':hover, :focus-within')) arma(el); }); });
    p.appendChild(el);
    arma(el);
    return el;
  };
  // DECLARATIVO (ADR-074): um botão com data-toast confirma sem script da
  // tela — data-toast-tom escolhe o tom. É o que a demo do catálogo usa, e o
  // que uma tela legada usa quando a ação não passa pelo data-fluxo.
  //
  // Dois furos fechados em 17/11/2026 (sonda mudas, protocolo/analise-requerimento):
  // (1) o toast é só visual — a pilha não é região viva —, então a frase vai
  // também para o [data-anuncio] da tela, como faz o anuncia() do caminho
  // data-fluxo; (2) o botão que exige um campo (data-exige-texto) confirmava
  // com o campo vazio — "Pedido enviado ao aluno" sem o texto que o aluno lê.
  // Agora o campo vazio recebe o erro e nada é confirmado.
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-toast]');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    var exige = b.getAttribute('data-exige-texto');
    var campo = exige && document.querySelector(exige);
    if (campo && !campo.value.trim()) {
      if (window.ucamErroDeCampo) window.ucamErroDeCampo(campo, b.getAttribute('data-exige-msg') || 'Preencha este campo antes de continuar.');
      else campo.focus();
      return;
    }
    var texto = b.getAttribute('data-toast');
    window.ucamToast(texto, b.getAttribute('data-toast-tom'));
    var viva = (b.closest('.ucam-shell') || document).querySelector('[data-anuncio]') || document.querySelector('[data-anuncio]');
    if (viva) { viva.textContent = ''; setTimeout(function () { viva.textContent = texto; }, 60); }
  });
})();
`.trim();

/**
 * COPIAR NO HOVER (ADR-052, 25/09/2026: "torne padrão os id's ou nomes, ou
 * coisas que precisam ser copiadas ter um botão de copy no hover"). Entra em:
 * todo .ucam-id (matrícula, protocolo, inscrição, documento — ADR-047), todo
 * e-mail impresso numa célula de apoio ou num valor de descrição, o nome do
 * registro no título das telas de detalhe, e o que pedir data-copiar. Fica de
 * fora o que está dentro de link ou botão (controle dentro de controle) e o
 * que vem mascarado — "•••.214.387-••" copiado não serve para nada.
 *
 * O botão é IRMÃO do texto, não filho: dentro do título ele entraria no nome
 * do cabeçalho. Some e aparece por opacidade, e nunca some do teclado.
 */
/**
 * A GRADE DO CALENDÁRIO, UMA SÓ (ADR-074). O popover do campo de data
 * (dataScript) e o calendário solto e a agenda (calendarioScript) desenham o
 * mês por esta função: duas grades teriam dois teclados, dois desenhos de
 * hoje e dois nomes de dia — e o primeiro defeito corrigido numa delas não
 * chegaria à outra.
 *
 * desenharGrade(cal, o) escreve o nome do mês e o tbody. o = { foco: Date,
 * escolhido, de, ate, min, max: ISO ou '', eventos: { iso: [{ titulo, tom }] } }.
 */
const FN_CALENDARIO = `
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var SEMANA = [['D', 'domingo'], ['S', 'segunda'], ['T', 'terça'], ['Q', 'quarta'], ['Q', 'quinta'], ['S', 'sexta'], ['S', 'sábado']];
  function doisD(n) { return (n < 10 ? '0' : '') + n; }
  function isoDe(d) { return d.getFullYear() + '-' + doisD(d.getMonth() + 1) + '-' + doisD(d.getDate()); }
  function deIso(i) { return new Date(i + 'T00:00:00'); }
  function hoje() { var h = new Date(); return new Date(h.getFullYear(), h.getMonth(), h.getDate()); }
  function tabelaCal() {
    var th = SEMANA.map(function (s) { return '<th scope="col" abbr="' + s[1] + '">' + s[0] + '</th>'; }).join('');
    return '<table class="ucam-calendario__grade"><thead><tr>' + th + '</tr></thead><tbody></tbody></table>';
  }
  /* A CHAVE de cada tipo, e o que ela cobre. Dia aaaa-mm-dd, mês aaaa-mm,
   * semestre aaaa.1 (jan–jun) ou aaaa.2 (jul–dez) — a notação que as telas já
   * usam —, ano aaaa. Dentro de um mesmo tipo, comparar as chaves como texto
   * é comparar as datas: é o que o período e o min/max usam. */
  function chaveDe(d, nivel) {
    if (nivel === 'mes') return isoDe(d).slice(0, 7);
    if (nivel === 'semestre') return d.getFullYear() + '.' + (d.getMonth() < 6 ? 1 : 2);
    if (nivel === 'ano') return String(d.getFullYear());
    return isoDe(d);
  }
  function cobre(chave, nivel) {
    if (nivel === 'mes') { var p = chave.split('-'); return [chave + '-01', isoDe(new Date(+p[0], +p[1], 0))]; }
    if (nivel === 'semestre') { var a = chave.slice(0, 4); return chave.slice(5) === '1' ? [a + '-01-01', a + '-06-30'] : [a + '-07-01', a + '-12-31']; }
    if (nivel === 'ano') return [chave + '-01-01', chave + '-12-31'];
    return [chave, chave];
  }
  function inicioDe(chave, nivel) { return deIso(cobre(chave, nivel)[0]); }
  /* A GRADE DE DIAS. desenharGrade(cal, o) escreve o tbody: o = { foco: Date,
   * escolhido, de, ate, min, max: ISO ou '', eventos: { iso: [{ titulo, tom }] } }. */
  function desenharGrade(cal, o) {
    var ano = o.foco.getFullYear(), mes = o.foco.getMonth(), hj = isoDe(hoje()), fi = isoDe(o.foco);
    var de = o.de || '', ate = o.ate || '';
    var corpo = cal.querySelector('tbody');
    corpo.innerHTML = '';
    var primeiro = new Date(ano, mes, 1), dias = new Date(ano, mes + 1, 0).getDate();
    var tr = document.createElement('tr');
    for (var v = 0; v < primeiro.getDay(); v++) tr.appendChild(document.createElement('td'));
    for (var dia = 1; dia <= dias; dia++) {
      var d = new Date(ano, mes, dia), i = isoDe(d);
      var td = document.createElement('td');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ucam-calendario__dia';
      b.textContent = String(dia);
      b.setAttribute('data-dia', i);
      b.tabIndex = i === fi ? 0 : -1;
      var nome = dia + ' de ' + MESES[mes] + ' de ' + ano + ', ' + SEMANA[d.getDay()][1];
      if (i === o.escolhido || (de && i === de) || (ate && i === ate)) {
        b.setAttribute('aria-pressed', 'true');
        if (de && ate) b.setAttribute('data-ponta', '');
      } else if (de && ate && i > de && i < ate) {
        b.setAttribute('data-intervalo', '');
        nome += ', no período';
      }
      if (i === hj) b.setAttribute('aria-current', 'date');
      if ((o.min && i < o.min) || (o.max && i > o.max)) b.setAttribute('aria-disabled', 'true');
      var ev = o.eventos && o.eventos[i];
      td.appendChild(b);
      if (ev && ev.length) {
        nome += ', ' + ev.length + (ev.length > 1 ? ' eventos: ' : ' evento: ') + ev.map(function (x) { return x.titulo; }).join(', ');
        var ul = document.createElement('ul');
        ul.className = 'ucam-calendario__eventos';
        ul.setAttribute('aria-hidden', 'true');
        ev.slice(0, ev.length > 2 ? 1 : 2).forEach(function (x) {
          var li = document.createElement('li');
          li.className = 'ucam-calendario__evento';
          if (x.tom) li.setAttribute('data-tom', x.tom);
          var s = document.createElement('span');
          s.textContent = x.titulo;
          li.appendChild(s);
          ul.appendChild(li);
        });
        if (ev.length > 2) {
          var mais = document.createElement('li');
          mais.className = 'ucam-calendario__evento ucam-calendario__evento--mais';
          mais.textContent = '+' + (ev.length - 1);
          ul.appendChild(mais);
        }
        td.appendChild(ul);
      }
      b.setAttribute('aria-label', nome);
      tr.appendChild(td);
      if (d.getDay() === 6 || dia === dias) { corpo.appendChild(tr); tr = document.createElement('tr'); }
    }
  }
  function passoCal(foco, dias, meses) {
    var d = new Date(foco.getFullYear(), foco.getMonth() + (meses || 0), foco.getDate() + (dias || 0));
    if (meses && d.getDate() !== foco.getDate()) d = new Date(foco.getFullYear(), foco.getMonth() + meses + 1, 0);
    return d;
  }
  var TECLAS_CAL = { ArrowLeft: [-1], ArrowRight: [1], ArrowUp: [-7], ArrowDown: [7], PageUp: [0, -1], PageDown: [0, 1] };
  var NIVEL_DA = { day: 'dia', month: 'mes', semester: 'semestre', year: 'ano' };

  /* O MOTOR (20/10/2026: "que possa selecionar o ano, que possa ter
   * SEMESTRES também", "tipos de calendar"). Um calendário é uma PRECISÃO —
   * dia, mês, semestre ou ano — e um NÍVEL visível. O título é botão e sobe:
   * dias → meses → anos; escolher num nível acima da precisão desce. Data de
   * nascimento de 1974 são três cliques: título, título, 1974.
   *
   * Calendario(miolo, o) desenha dentro de miolo. o = { precisao, selecao
   * ('single' | 'range' | 'none'), valor, de, ate, min, max (ISO), eventos,
   * comHoje, aoEscolher(chave), aoMes(aaaa-mm), aoDia(iso) }. O dono chama
   * clique(alvo) e tecla(evento) e decide o resto: o popover do campo fecha,
   * o calendário solto grava no alvo. */
  function Calendario(miolo, o) {
    var precisao = NIVEL_DA[o.precisao] || 'dia';
    var s = { nivel: precisao, foco: null };
    var ini = o.valor || o.de;
    s.foco = ini ? inicioDe(ini, precisao) : hoje();
    if (!ini && o.min && isoDe(s.foco) < o.min) s.foco = deIso(o.min);
    if (!ini && o.max && isoDe(s.foco) > o.max) s.foco = deIso(o.max);
    if (precisao === 'dia' && ini) s.foco = deIso(ini.slice(0, 10));

    function fora(chave, nivel) {
      var c = cobre(chave, nivel);
      return (o.min && c[1] < o.min) || (o.max && c[0] > o.max);
    }
    function marcado(chave, nivel) {
      if (nivel !== precisao) return { prensado: false, miolo: false };
      var de = o.de || '', ate = o.ate || '';
      var p = chave === o.valor || (de && chave === de) || (ate && chave === ate);
      return { prensado: !!p, ponta: !!(p && de && ate), miolo: !p && de && ate && chave > de && chave < ate };
    }
    function botaoPasso(dir) {
      var n = s.nivel;
      var rot = n === 'dia' ? (dir < 0 ? 'Mês anterior' : 'Próximo mês') : n === 'ano' ? (dir < 0 ? 'Anos anteriores' : 'Próximos anos') : (dir < 0 ? 'Ano anterior' : 'Próximo ano');
      return '<button type="button" class="ucam-btn ucam-btn--icon ucam-btn--ghost ucam-btn--sm" data-cal-mes="' + dir + '" aria-label="' + rot + '"><svg class="ic" aria-hidden="true"><use href="#i-chevron' + (dir < 0 ? 'Left' : 'Right') + '"/></svg></button>';
    }
    function desenhar() {
      var n = s.nivel, f = s.foco, ano = f.getFullYear(), b0 = ano - (ano % 12);
      var titulo = n === 'dia' ? MESES[f.getMonth()] + ' de ' + ano : n === 'ano' ? b0 + ' – ' + (b0 + 11) : String(ano);
      var sobe = n === 'dia' ? 'mes' : n === 'ano' ? '' : 'ano';
      var meio = '<span class="ucam-calendario__mes" aria-live="polite">' + titulo + '</span>';
      if (sobe) {
        meio = '<button type="button" class="ucam-calendario__titulo" data-cal-nivel="' + sobe + '" aria-label="' + titulo + ', escolher ' + (sobe === 'mes' ? 'o mês e o ano' : 'o ano') + '">' + meio +
          '<svg class="ic" aria-hidden="true"><use href="#i-chevronDown"/></svg></button>';
      }
      var corpo = n === 'dia' ? tabelaCal() :
        '<div class="ucam-calendario__opcoes ucam-calendario__opcoes--' + (n === 'mes' ? 'meses' : n === 'ano' ? 'anos' : 'semestres') + '" role="group" aria-label="' + (n === 'mes' ? 'Meses de ' + ano : n === 'ano' ? 'Anos de ' + b0 + ' a ' + (b0 + 11) : 'Semestres de ' + ano) + '"></div>';
      var pe = n === 'dia' && o.comHoje ? '<div class="ucam-calendario__pe"><button type="button" class="ucam-btn ucam-btn--ghost ucam-btn--sm" data-cal-hoje>Hoje</button></div>' : '';
      miolo.setAttribute('data-nivel', n);
      miolo.innerHTML = '<div class="ucam-calendario__cabeca">' + botaoPasso(-1) + meio + botaoPasso(1) + '</div>' + corpo + pe;
      if (n === 'dia') {
        desenharGrade(miolo, { foco: f, escolhido: precisao === 'dia' ? o.valor : '', de: precisao === 'dia' ? o.de : '', ate: precisao === 'dia' ? o.ate : '', min: o.min, max: o.max, eventos: o.eventos });
        return;
      }
      var itens = [];
      if (n === 'mes') for (var m = 0; m < 12; m++) itens.push({ chave: ano + '-' + doisD(m + 1), texto: MESES_CURTOS[m], rotulo: MESES[m] + ' de ' + ano });
      if (n === 'semestre') {
        itens.push({ chave: ano + '.1', texto: '1º semestre', sub: ano + '.1 · jan – jun', rotulo: '1º semestre de ' + ano + ', janeiro a junho' });
        itens.push({ chave: ano + '.2', texto: '2º semestre', sub: ano + '.2 · jul – dez', rotulo: '2º semestre de ' + ano + ', julho a dezembro' });
      }
      if (n === 'ano') for (var a = b0; a < b0 + 12; a++) itens.push({ chave: String(a), texto: String(a), rotulo: String(a) });
      var focoChave = chaveDe(f, n), hojeChave = chaveDe(hoje(), n);
      var caixa = miolo.querySelector('.ucam-calendario__opcoes');
      itens.forEach(function (it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ucam-calendario__opcao';
        b.setAttribute('data-chave', it.chave);
        b.tabIndex = it.chave === focoChave ? 0 : -1;
        var mk = marcado(it.chave, n), nome = it.rotulo;
        if (mk.prensado) b.setAttribute('aria-pressed', 'true');
        if (mk.ponta) b.setAttribute('data-ponta', '');
        if (mk.miolo) { b.setAttribute('data-intervalo', ''); nome += ', no período'; }
        if (it.chave === hojeChave) b.setAttribute('aria-current', 'date');
        if (fora(it.chave, n)) b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-label', nome);
        var t = document.createElement('span');
        t.className = 'ucam-calendario__opcao-texto';
        t.textContent = it.texto;
        b.appendChild(t);
        if (it.sub) {
          var sb = document.createElement('span');
          sb.className = 'ucam-calendario__opcao-sub';
          sb.textContent = it.sub;
          b.appendChild(sb);
        }
        caixa.appendChild(b);
      });
    }
    function focar() {
      var b = miolo.querySelector('[data-dia][tabindex="0"], [data-chave][tabindex="0"]');
      if (b) b.focus();
    }
    function mudaMes(antes) {
      if (s.nivel === 'dia' && o.aoMes && isoDe(s.foco).slice(0, 7) !== antes) o.aoMes(isoDe(s.foco).slice(0, 7));
    }
    function anda(novo, redesenha) {
      var antes = isoDe(s.foco).slice(0, 7);
      s.foco = novo;
      if (redesenha) desenhar();
      else Array.prototype.forEach.call(miolo.querySelectorAll('[data-dia], [data-chave]'), function (b) {
        b.tabIndex = (b.getAttribute('data-dia') || b.getAttribute('data-chave')) === chaveDe(novo, s.nivel) ? 0 : -1;
      });
      mudaMes(antes);
      focar();
    }
    function escolhe(chave) {
      if (o.selecao === 'none') { if (o.aoDia) o.aoDia(chave); return; }
      if (o.selecao === 'range') {
        if (!o.de || o.ate) { o.de = chave; o.ate = ''; }
        else if (chave < o.de) { o.de = chave; }
        else { o.ate = chave; }
      } else {
        o.valor = chave;
      }
      s.foco = inicioDe(chave, precisao);
      if (precisao === 'dia') s.foco = deIso(chave);
      if (o.aoEscolher) o.aoEscolher(chave);
    }
    function opcao(chave) {
      var n = s.nivel;
      if (n === precisao) return escolhe(chave);
      // Num nível acima da precisão, escolher DESCE: ano → mês (ou semestre), mês → dias.
      if (n === 'ano') { s.foco = new Date(+chave, s.foco.getMonth(), 1); s.nivel = precisao === 'semestre' ? 'semestre' : 'mes'; }
      else if (n === 'mes') { var p = chave.split('-'); s.foco = new Date(+p[0], +p[1] - 1, 1); s.nivel = 'dia'; }
      var antes = '';
      desenhar();
      mudaMes(antes);
      focar();
    }
    function clique(t) {
      var p = t.closest('[data-cal-mes]');
      if (p && miolo.contains(p)) {
        var dir = Number(p.getAttribute('data-cal-mes')), f = s.foco, n = s.nivel;
        var novo = n === 'dia' ? new Date(f.getFullYear(), f.getMonth() + dir, 1) : n === 'ano' ? new Date(f.getFullYear() + 12 * dir, f.getMonth(), 1) : new Date(f.getFullYear() + dir, f.getMonth(), 1);
        var antes = isoDe(f).slice(0, 7);
        s.foco = novo;
        desenhar();
        mudaMes(antes);
        return true;
      }
      var nv = t.closest('[data-cal-nivel]');
      if (nv && miolo.contains(nv)) { s.nivel = nv.getAttribute('data-cal-nivel'); desenhar(); focar(); return true; }
      if (t.closest('[data-cal-hoje]')) { escolhe(isoDe(hoje())); return true; }
      var d = t.closest('[data-dia]');
      if (d && miolo.contains(d)) { if (d.getAttribute('aria-disabled') !== 'true') escolhe(d.getAttribute('data-dia')); return true; }
      var op = t.closest('[data-chave]');
      if (op && miolo.contains(op)) { if (op.getAttribute('aria-disabled') !== 'true') opcao(op.getAttribute('data-chave')); return true; }
      return false;
    }
    function tecla(e) {
      var t = e.target, n = s.nivel, f = s.foco;
      if (!t.hasAttribute || !(t.hasAttribute('data-dia') || t.hasAttribute('data-chave'))) return false;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (t.getAttribute('aria-disabled') !== 'true') {
          if (t.hasAttribute('data-dia')) escolhe(t.getAttribute('data-dia')); else opcao(t.getAttribute('data-chave'));
        }
        return true;
      }
      var novo = null;
      if (n === 'dia') {
        var mapa = TECLAS_CAL[e.key];
        if (mapa) novo = passoCal(f, mapa[0], mapa[1]);
        else if (e.key === 'Home') novo = passoCal(f, -f.getDay());
        else if (e.key === 'End') novo = passoCal(f, 6 - f.getDay());
        if (!novo) return false;
        e.preventDefault();
        anda(novo, novo.getMonth() !== f.getMonth() || novo.getFullYear() !== f.getFullYear());
        return true;
      }
      // Grades de mês, semestre e ano: setas andam uma opção (cima e baixo, uma
      // fileira); PageUp/PageDown, uma página.
      var cols = n === 'semestre' ? 2 : 3, passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
      var pagina = { PageUp: -1, PageDown: 1 }[e.key];
      if (passo === undefined && pagina === undefined) return false;
      e.preventDefault();
      if (n === 'mes') novo = new Date(f.getFullYear(), f.getMonth() + (passo !== undefined ? passo : 12 * pagina), 1);
      else if (n === 'semestre') novo = new Date(f.getFullYear(), f.getMonth() + 6 * (passo !== undefined ? passo : 2 * pagina), 1);
      else novo = new Date(f.getFullYear() + (passo !== undefined ? passo : 12 * pagina), f.getMonth(), 1);
      var pag = function (d) { return n === 'ano' ? d.getFullYear() - (d.getFullYear() % 12) : d.getFullYear(); };
      anda(novo, pag(novo) !== pag(f));
      return true;
    }
    return { desenhar: desenhar, clique: clique, tecla: tecla, focar: focar, estado: s, opcoes: o };
  }
`;

/**
 * O CALENDÁRIO SOLTO E A AGENDA (calendar.json, ADR-074). Cada
 * [data-calendario] é montado quando aparece na página — inclusive o que
 * chega depois, por innerHTML, como as demos do catálogo.
 *
 *   data-calendario="single"  escolhe um dia; grava o ISO no input #data-alvo
 *   data-calendario="range"   dois toques: início e fim; #data-alvo e #data-alvo-ate
 *   data-calendario="agenda"  lê os eventos da ol.ucam-calendario__lista (a
 *                             fonte, que funciona sem script), monta o mês por
 *                             cima e mostra na lista só os do mês visível
 *
 * Escolher dispara input e change no alvo e ucam:calendario no calendário;
 * na agenda, ativar um dia marca os eventos dele na lista
 * (ucam:calendario-dia) e trocar de mês sai como ucam:calendario-mes.
 */
export const calendarioScript = `
(function () {
${FN_CALENDARIO}
  function avisaAlvo(id, valor) {
    var a = id && document.getElementById(id);
    if (!a) return;
    a.value = valor || '';
    a.dispatchEvent(new Event('input', { bubbles: true }));
    a.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function eventosDe(el) {
    var mapa = {}, lista = el.querySelector('.ucam-calendario__lista');
    if (!lista) return mapa;
    Array.prototype.forEach.call(lista.querySelectorAll('li[data-data]'), function (li) {
      var t = li.cloneNode(true), tempo = t.querySelector('time');
      if (tempo) tempo.remove();
      var i = li.getAttribute('data-data');
      (mapa[i] = mapa[i] || []).push({ titulo: t.textContent.trim(), tom: li.getAttribute('data-tom') || '' });
    });
    return mapa;
  }
  function filtraLista(el, mes) {
    var lista = el.querySelector('.ucam-calendario__lista');
    if (!lista) return;
    var algum = false, nome = MESES[+mes.slice(5, 7) - 1];
    Array.prototype.forEach.call(lista.querySelectorAll('li[data-data]'), function (li) {
      var dentro = li.getAttribute('data-data').slice(0, 7) === mes;
      li.hidden = !dentro;
      if (dentro) algum = true; else li.removeAttribute('data-destaque');
    });
    var vazio = lista.querySelector('li[data-vazio]');
    if (!algum) {
      if (!vazio) { vazio = document.createElement('li'); vazio.setAttribute('data-vazio', ''); lista.appendChild(vazio); }
      vazio.textContent = 'Nenhum evento em ' + nome + '.';
    } else if (vazio) vazio.remove();
  }
  function monta(el) {
    if (el._cal) return;
    var modo = el.getAttribute('data-calendario') || 'single';
    var agenda = modo === 'agenda';
    var mes = el.getAttribute('data-mes');
    var caixa = document.createElement('div');
    caixa.setAttribute('data-cal-grade', '');
    var lista = el.querySelector('.ucam-calendario__lista');
    if (lista) el.insertBefore(caixa, lista); else el.appendChild(caixa);
    var o = {
      precisao: agenda ? 'day' : el.getAttribute('data-precisao') || 'day',
      selecao: agenda ? 'none' : modo === 'range' ? 'range' : 'single',
      valor: modo === 'single' ? el.getAttribute('data-valor') || '' : '',
      de: modo === 'range' ? el.getAttribute('data-valor') || '' : '',
      ate: modo === 'range' ? el.getAttribute('data-ate') || '' : '',
      min: el.getAttribute('data-min') || '',
      max: el.getAttribute('data-max') || '',
      eventos: agenda ? eventosDe(el) : null,
      comHoje: modo === 'single' && (el.getAttribute('data-precisao') || 'day') === 'day',
    };
    if (agenda && mes && !o.valor) o.valor = '';
    var cal = Calendario(caixa, o);
    if (agenda && mes) cal.estado.foco = deIso(mes + '-01');
    o.aoEscolher = function (chave) {
      if (o.selecao === 'range') {
        el.setAttribute('data-valor', o.de);
        if (o.ate) el.setAttribute('data-ate', o.ate); else el.removeAttribute('data-ate');
        avisaAlvo(el.getAttribute('data-alvo'), o.de);
        avisaAlvo(el.getAttribute('data-alvo-ate'), o.ate);
      } else {
        el.setAttribute('data-valor', chave);
        avisaAlvo(el.getAttribute('data-alvo'), chave);
      }
      cal.desenhar();
      cal.focar();
      el.dispatchEvent(new CustomEvent('ucam:calendario', { bubbles: true, detail: { valor: o.valor, de: o.de, ate: o.ate } }));
    };
    o.aoMes = function (m) {
      if (agenda) filtraLista(el, m);
      el.dispatchEvent(new CustomEvent('ucam:calendario-mes', { bubbles: true, detail: { mes: m } }));
    };
    o.aoDia = function (i) {
      Array.prototype.forEach.call(caixa.querySelectorAll('.ucam-calendario__dia[aria-pressed]'), function (b) { b.removeAttribute('aria-pressed'); });
      var b = caixa.querySelector('[data-dia="' + i + '"]');
      if (b) b.setAttribute('aria-pressed', 'true');
      var primeiro = null;
      Array.prototype.forEach.call(el.querySelectorAll('.ucam-calendario__lista li[data-data]'), function (li) {
        if (li.getAttribute('data-data') === i) { li.setAttribute('data-destaque', ''); primeiro = primeiro || li; } else li.removeAttribute('data-destaque');
      });
      if (primeiro && primeiro.scrollIntoView) primeiro.scrollIntoView({ block: 'nearest' });
      el.dispatchEvent(new CustomEvent('ucam:calendario-dia', { bubbles: true, detail: { dia: i } }));
    };
    el._cal = cal;
    cal.desenhar();
    if (agenda) filtraLista(el, isoDe(cal.estado.foco).slice(0, 7));
  }
  function montaTodos(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    if (raiz.matches && raiz.matches('[data-calendario]')) monta(raiz);
    Array.prototype.forEach.call(raiz.querySelectorAll('[data-calendario]'), monta);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-calendario]');
    if (el && el._cal) el._cal.clique(e.target);
  });
  document.addEventListener('keydown', function (e) {
    var el = e.target.closest && e.target.closest('[data-calendario]');
    if (el && el._cal) el._cal.tecla(e);
  });
  montaTodos(document);
  new MutationObserver(function (lista) {
    lista.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) montaTodos(n); }); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
`.trim();

/**
 * O INTERVALO DE DATAS (date-range-field.json, ADR-074). Dentro de
 * [data-intervalo], o primeiro input[data-data] é o começo e o segundo o
 * fim. Ao mudar qualquer um: o fim ganha data-min igual ao começo (o
 * calendário dele bloqueia os dias de antes) e, se ele já estiver antes, o
 * erro sai no fim, dito com a data. O id do erro é PRÓPRIO, e não o "-erro"
 * do campo: o dataScript limpa o dele quando a data é real, e com o mesmo id
 * a regra de ordem nasceria e morreria no mesmo toque (a lição de
 * 28/09/2026 no periodoScript).
 */
export const intervaloScript = `
(function () {
  function iso(v) { var p = String(v || '').split('/'); return p.length === 3 && p[2].length === 4 ? p[2] + '-' + p[1] + '-' + p[0] : ''; }
  function erroFim(c, frase) {
    var id = c.id + '-intervalo-erro', e = document.getElementById(id);
    var resto = (c.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
    if (!frase) {
      if (e) e.remove();
      var outro = resto.some(function (x) { var el = document.getElementById(x); return el && el.classList.contains('ucam-field__error'); });
      if (!outro) c.removeAttribute('aria-invalid');
      c.setAttribute('aria-describedby', resto.join(' '));
      return;
    }
    if (!e) {
      e = document.createElement('span');
      e.className = 'ucam-field__error';
      e.id = id;
      (window.ucamPoeErro ? window.ucamPoeErro(c.closest('.ucam-field'), e) : c.closest('.ucam-field').appendChild(e));
    }
    e.textContent = frase;
    c.setAttribute('aria-invalid', 'true');
    c.setAttribute('aria-describedby', [id].concat(resto).join(' '));
  }
  function confere(grupo) {
    var campos = grupo.querySelectorAll('input[data-data]');
    if (campos.length < 2) return;
    var de = campos[0], ate = campos[1], i = iso(de.value), f = iso(ate.value);
    var minimo = grupo.getAttribute('data-min') || '';
    if (i) ate.setAttribute('data-min', i > minimo ? i : minimo); else if (minimo) ate.setAttribute('data-min', minimo); else ate.removeAttribute('data-min');
    if (i && f && f < i) erroFim(ate, 'A data final precisa ser igual ou posterior a ' + de.value + '.');
    else erroFim(ate, '');
    grupo.dispatchEvent(new CustomEvent('ucam:intervalo', { bubbles: true, detail: { de: i, ate: f } }));
  }
  document.addEventListener('change', function (e) {
    var g = e.target.closest && e.target.closest('[data-intervalo]');
    if (g && e.target.matches('input[data-data]')) confere(g);
  });
})();
`.trim();

/**
 * O POPOVER (popover.json, ADR-074). O atributo popover nativo faz o
 * trabalho pesado — camada de cima, Esc, clique fora, um aberto por vez.
 * Falta a ele o que este script dá: a POSIÇÃO junto do gatilho (virando para
 * cima quando não cabe embaixo), o aria-expanded do gatilho em dia, o foco
 * no primeiro controle de dentro ao abrir e de volta no gatilho ao fechar.
 * O evento toggle não borbulha: a escuta é na captura.
 */
export const popoverScript = `
(function () {
  function gatilhoDe(p) { return p.id ? document.querySelector('[popovertarget="' + p.id + '"]') : null; }
  function posiciona(p) {
    var g = gatilhoDe(p);
    if (!g) return;
    var r = g.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var x = p.getAttribute('data-posicao') === 'bottom-end' ? r.right - w : r.left;
    var y = r.bottom + 4;
    if (y + h > innerHeight - 8 && r.top - h - 4 > 8) y = r.top - h - 4;
    x = Math.max(8, Math.min(x, innerWidth - w - 8));
    p.style.left = x + 'px';
    p.style.top = y + 'px';
  }
  document.addEventListener('toggle', function (e) {
    var p = e.target;
    // O <ucam-popover> do Trilho B se posiciona sozinho.
    if (!p.classList || !p.classList.contains('ucam-popover') || p.closest('ucam-popover')) return;
    var g = gatilhoDe(p), aberto = e.newState === 'open';
    if (g) g.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    if (aberto) {
      posiciona(p);
      var primeiro = p.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
      if (primeiro) primeiro.focus();
    } else if (g && (p.contains(document.activeElement) || document.activeElement === document.body)) {
      g.focus();
    }
  }, true);
  document.addEventListener('click', function (e) {
    var f = e.target.closest && e.target.closest('[data-popover-fechar]');
    var p = f && f.closest('.ucam-popover');
    if (p && p.hidePopover) p.hidePopover();
  });
  addEventListener('scroll', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-popover:popover-open'), posiciona);
  }, true);
  addEventListener('resize', function () {
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-popover:popover-open'), function (p) { p.hidePopover(); });
  });
})();
`.trim();

/**
 * O SLIDER (slider.json, ADR-074). O input range já tem teclado e papel;
 * o que falta é o número sempre à vista: o output ao lado, o trilho pintado
 * até o valor (--ucam-slider-pct, que o Firefox não precisa e o Chrome sim)
 * e o aria-valuetext com a unidade ("7,5 pontos"). Montado ao aparecer.
 */
export const sliderScript = `
(function () {
  function texto(c) {
    var n = Number(c.value), u = c.getAttribute('data-unidade') || '';
    return n.toLocaleString('pt-BR') + (u ? (u === '%' ? '%' : ' ' + u) : '');
  }
  /* Dentro de <ucam-slider> quem manda é o Angular (Trilho B usa as mesmas
   * classes): mexer ali regravava o número sem a unidade (20/10/2026). */
  function atualiza(c) {
    var raiz = c.closest('.ucam-slider');
    if (!raiz || c.closest('ucam-slider')) return;
    var min = Number(c.min || 0), max = Number(c.max || 100), v = Number(c.value);
    raiz.style.setProperty('--ucam-slider-pct', (max > min ? (v - min) / (max - min) * 100 : 0) + '%');
    var t = texto(c), out = raiz.querySelector('.ucam-slider__valor');
    if (out) out.textContent = t;
    c.setAttribute('aria-valuetext', t);
  }
  function montaTodos(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    Array.prototype.forEach.call(raiz.querySelectorAll('.ucam-slider__controle'), atualiza);
  }
  document.addEventListener('input', function (e) {
    if (e.target.matches && e.target.matches('.ucam-slider__controle')) atualiza(e.target);
  });
  montaTodos(document);
  new MutationObserver(function (lista) {
    lista.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) montaTodos(n); }); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
`.trim();

/**
 * AS MÁSCARAS DO CAMPO (06/11/2026: "crie máscaras"). O campo de valor da
 * demo do InputGroup aceitava "980,0012123" e "432234564657": o R$ do adorno
 * prometia dinheiro e o campo guardava qualquer sequência. Aqui o campo com
 * data-mascara põe a pontuação enquanto se digita, e o que a pessoa digita é
 * só dígito:
 *
 *   moeda     1.250,00        os dígitos entram pelos centavos, como no caixa
 *   cpf       000.000.000-00  com dígito verificador conferido ao sair
 *   cnpj      00.000.000/0000-00
 *   telefone  (00) 0000-0000 ou (00) 00000-0000, pelo número de dígitos
 *   cep       00000-000
 *   digitos   só algarismos, até o maxlength (ano, carga, código numérico)
 *   nota      0,0 a 10,0, com uma casa (75 vira 7,5)
 *   molde     o formato de data-molde: 0 é dígito, o resto é literal
 *
 * O teclado é o numérico (inputmode), e o maxlength é o da máscara. Ao sair,
 * valor INCOMPLETO ou CPF/CNPJ que não fecha o dígito vira erro do campo
 * (field.json), com a frase que diz o formato. Moeda não tem erro de formato:
 * qualquer sequência de dígitos é um valor; se zero vale ou não é regra da
 * tela, não da máscara.
 *
 * Também liga o [data-limpar] da ação do InputGroup, que era desenho sem
 * comportamento: limpa o campo do grupo, avisa quem filtra (input e change) e
 * devolve o foco ao campo.
 *
 * O Trilho B tem a mesma regra em ui/.../input-group/ucam-mascara.ts.
 */
export const mascaraScript = `
(function () {
  var REGRAS = {
    moeda: { modo: 'decimal', max: 13 },
    cpf: { modo: 'numeric', max: 11, molde: '000.000.000-00', frase: 'CPF inválido. Confira os 11 dígitos.' },
    cnpj: { modo: 'numeric', max: 14, molde: '00.000.000/0000-00', frase: 'CNPJ inválido. Confira os 14 dígitos.' },
    telefone: { modo: 'tel', max: 11, frase: 'Telefone incompleto. Use DDD e número.' },
    cep: { modo: 'numeric', max: 8, molde: '00000-000', frase: 'CEP incompleto. São 8 dígitos.' },
    digitos: { modo: 'numeric', max: 20 },
    nota: { modo: 'decimal', max: 3, frase: 'Nota vai de 0,0 a 10,0.' },
    molde: { modo: 'numeric', max: 0 }
  };
  /* digitos respeita o maxlength do campo; molde vem de data-molde, onde 0 é
   * dígito e o resto é literal ("REC 0000", "000.0000.0000"). */
  function regraDe(t, c) {
    var r = REGRAS[t];
    if (t === 'digitos') return { modo: r.modo, max: c.maxLength > 0 ? c.maxLength : r.max };
    if (t !== 'molde') return r;
    var m = c.getAttribute('data-molde') || '';
    return { modo: r.modo, max: m.replace(/[^0]/g, '').length, molde: m, frase: 'Incompleto. Use o formato ' + m + '.' };
  }
  function digitos(v, max) { return String(v).replace(/\\D/g, '').slice(0, max); }
  /* Nota de 0 a 10 com uma casa. Sem vírgula, 75 vira 7,5 e 100 vira 10,0;
   * 10 fica 10 enquanto se digita, porque pode ser o começo de 10,0. */
  function nota(v) {
    var s = String(v).replace(/\\./g, ',').replace(/[^\\d,]/g, ''), i = s.indexOf(',');
    if (i >= 0) return (s.slice(0, i).slice(0, 2) || '0') + ',' + s.slice(i + 1).replace(/,/g, '').slice(0, 1);
    s = s.slice(0, 3);
    if (s.length < 2 || s === '10') return s;
    return s.length === 2 ? s[0] + ',' + s[1] : s.slice(0, 2) + ',' + s[2];
  }
  function notaFechada(v) {
    if (!v) return '';
    var s = nota(v);
    return s.indexOf(',') < 0 ? s + ',0' : /,$/.test(s) ? s + '0' : s;
  }
  /* O cursor fica depois do mesmo dígito: corrigir o meio de um CPF não pode
   * jogar quem digita para o fim do campo. */
  function poeCursor(c, m) {
    var fim = c.selectionStart === c.value.length;
    var n = String(c.value.slice(0, c.selectionStart)).replace(/\\D/g, '').length;
    c.value = m;
    var p = 0;
    if (fim) p = m.length;
    else {
      while (p < m.length && n > 0) { if (/\\d/.test(m[p])) n--; p++; }
      if (p === 0) while (p < m.length && !/\\d/.test(m[p])) p++;
    }
    c.setSelectionRange(p, p);
  }
  function molda(d, molde) {
    var s = '', i = 0;
    for (var k = 0; k < molde.length && i < d.length; k++) s += molde[k] === '0' ? d[i++] : molde[k];
    return s;
  }
  function moeda(d) {
    if (!d) return '';
    d = d.replace(/^0+/, '');
    if (!d) return '0,00';
    while (d.length < 3) d = '0' + d;
    var inteiro = d.slice(0, -2).replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
    return inteiro + ',' + d.slice(-2);
  }
  function telefone(d) {
    return molda(d, d.length > 10 ? '(00) 00000-0000' : '(00) 0000-0000');
  }
  function formata(tipo, v, c) {
    if (tipo === 'nota') return nota(v);
    var r = regraDe(tipo, c), d = digitos(v, r.max);
    if (tipo === 'moeda') return moeda(d);
    if (tipo === 'telefone') return telefone(d);
    if (tipo === 'digitos') return d;
    return molda(d, r.molde);
  }
  function dv(d, pesos) {
    var s = 0;
    for (var i = 0; i < pesos.length; i++) s += Number(d[i]) * pesos[i];
    var r = s % 11;
    return r < 2 ? 0 : 11 - r;
  }
  function valido(tipo, v, c) {
    var d = digitos(v, 99);
    if (tipo === 'nota') return Number(notaFechada(v).replace(',', '.')) <= 10;
    if (tipo === 'molde') return d.length === regraDe(tipo, c).max;
    if (tipo === 'cpf') {
      if (d.length !== 11 || /^(\\d)\\1+$/.test(d)) return false;
      return dv(d, [10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[9]) && dv(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[10]);
    }
    if (tipo === 'cnpj') {
      if (d.length !== 14 || /^(\\d)\\1+$/.test(d)) return false;
      return dv(d, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[12]) && dv(d, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[13]);
    }
    if (tipo === 'telefone') return d.length === 10 || d.length === 11;
    if (tipo === 'cep') return d.length === 8;
    return true;
  }
  function erro(campo, frase) {
    var id = campo.id + '-mascara-erro', e = document.getElementById(id);
    var resto = (campo.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== id; });
    if (!frase) {
      if (e) e.remove();
      var outro = resto.some(function (x) { var el = document.getElementById(x); return el && el.classList.contains('ucam-field__error'); });
      if (!outro) {
        campo.removeAttribute('aria-invalid');
        if (campo.hasAttribute('data-mascara-dica')) { campo.removeAttribute('title'); campo.removeAttribute('data-mascara-dica'); }
        var g = campo.closest('.ucam-input-group');
        if (g) g.removeAttribute('data-invalid');
      }
      if (resto.length) campo.setAttribute('aria-describedby', resto.join(' ')); else campo.removeAttribute('aria-describedby');
      return;
    }
    var field = campo.closest('.ucam-field');
    /* Campo em célula de tabela não tem .ucam-field onde pendurar a frase:
     * marca inválido e a frase vai no title e no nome acessível da descrição. */
    if (!field || !campo.id) {
      campo.setAttribute('aria-invalid', 'true');
      campo.setAttribute('title', frase);
      campo.setAttribute('data-mascara-dica', '');
      return;
    }
    if (!e) {
      e = document.createElement('span');
      e.className = 'ucam-field__error';
      e.id = id;
      (window.ucamPoeErro ? window.ucamPoeErro(field, e) : field.appendChild(e));
    }
    e.textContent = frase;
    campo.setAttribute('aria-invalid', 'true');
    var grupo = campo.closest('.ucam-input-group');
    if (grupo) grupo.setAttribute('data-invalid', '');
    campo.setAttribute('aria-describedby', [id].concat(resto).join(' '));
  }
  /* Campo com a diretiva ucamMascara (Trilho B) é dela: formatar aqui também
   * brigaria com o ngModel. */
  function tipoDe(c) {
    var t = c.matches && c.matches('input[data-mascara]:not([ucammascara])') && c.getAttribute('data-mascara');
    return t && REGRAS[t] ? t : null;
  }
  function monta(c) {
    var t = tipoDe(c);
    if (!t) return;
    var r = regraDe(t, c);
    if (!c.hasAttribute('inputmode')) c.setAttribute('inputmode', r.modo);
    if (!c.hasAttribute('autocomplete')) c.setAttribute('autocomplete', 'off');
    var m = c.value ? formata(t, c.value, c) : '';
    if (m !== c.value) c.value = m;
  }
  function montaTodos(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    if (raiz.matches && raiz.matches('input[data-mascara]')) monta(raiz);
    Array.prototype.forEach.call(raiz.querySelectorAll('input[data-mascara]'), monta);
  }
  document.addEventListener('input', function (e) {
    var c = e.target, t = tipoDe(c);
    if (!t || e.isTrusted === false) return;
    var m = formata(t, c.value, c);
    if (m !== c.value) poeCursor(c, m);
    if (c.getAttribute('aria-invalid') === 'true' && valido(t, m, c)) erro(c, '');
  });
  document.addEventListener('focusout', function (e) {
    var c = e.target, t = tipoDe(c);
    if (!t || t === 'moeda' || t === 'digitos') return;
    if (!c.value) return erro(c, '');
    if (t === 'nota') c.value = notaFechada(c.value);
    erro(c, valido(t, c.value, c) ? '' : regraDe(t, c).frase);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-limpar]');
    if (!b) return;
    var grupo = b.closest('.ucam-input-group');
    var campo = grupo && grupo.querySelector('input, textarea');
    if (!campo) return;
    campo.value = '';
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
    if (tipoDe(campo)) erro(campo, '');
    campo.focus();
  });
  montaTodos(document);
  new MutationObserver(function (lista) {
    lista.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) montaTodos(n); }); });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
`.trim();


/**
 * A DATA NO TRILHO A (28/09/2026: "datepicker não funciona?"). O contrato
 * date-field.json pedia máscara, calendário e validação, e o Trilho A só dava
 * a largura: o campo era texto cru e aceitava 31/02. Aqui vai o mesmo desenho
 * do Trilho B: o campo de texto continua sendo O campo (digitar é o caminho
 * rápido), a máscara põe as barras, e o CLIQUE no campo abre o calendário do
 * DS (desde 28/09/2026 — o nativo do showPicker() não recebia estilo). Ao sair, data que não existe vira erro do
 * campo (field.json), com a frase que o contrato manda. Escolher ou digitar
 * dispara input e change no campo, para quem filtra ouvir.
 */
export const dataScript = `
(function () {
  function digitos(v) { return String(v).replace(/\\D/g, '').slice(0, 8); }
  function mascara(d) { return d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; }
  /* O MÊS (20/11/2026: "tudo de data tem que abrir o datepicker"). Campo com
   * data-data="mes" é mm/aaaa: máscara de 6 dígitos, valor aaaa-mm, e o
   * calendário abre na grade de meses (precisao month do mesmo motor).
   * Competência, referência e período por mês eram campos de texto soltos. */
  function ehMes(c) { return !!c && c.getAttribute('data-data') === 'mes'; }
  function mascaraMes(d) { d = d.slice(0, 6); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; }
  function isoMes(v) { var d = String(v).replace(/[^0-9]/g, ''); return d.length === 6 && +d.slice(0, 2) >= 1 && +d.slice(0, 2) <= 12 ? d.slice(2) + '-' + d.slice(0, 2) : ''; }
  function iso(v) { var d = digitos(v); return d.length === 8 ? d.slice(4) + '-' + d.slice(2, 4) + '-' + d.slice(0, 2) : ''; }
  function real(i) { if (!i) return false; var t = new Date(i + 'T00:00:00'); return !isNaN(t) && t.toISOString().slice(0, 10) === i; }
  function erro(campo, frase) {
    var id = campo.id + '-erro', e = document.getElementById(id);
    var resto = (campo.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== id; });
    if (!frase) {
      if (e) e.remove();
      // Só o erro de FORMATO sai: se outro erro do campo continua de pé (o
      // "-periodo-erro" do periodoScript, que diz Até antes de De), o campo
      // segue inválido.
      var outro = resto.some(function (x) { var el = document.getElementById(x); return el && el.classList.contains('ucam-field__error'); });
      if (!outro) campo.removeAttribute('aria-invalid');
      campo.setAttribute('aria-describedby', resto.join(' '));
      return;
    }
    if (!e) {
      e = document.createElement('span');
      e.className = 'ucam-field__error';
      e.id = id;
      (window.ucamPoeErro ? window.ucamPoeErro(campo.closest('.ucam-field'), e) : campo.closest('.ucam-field').appendChild(e));
    }
    e.textContent = frase;
    campo.setAttribute('aria-invalid', 'true');
    campo.setAttribute('aria-describedby', [id].concat(resto).join(' '));
  }
  function avisa(campo) {
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
  }
  document.addEventListener('input', function (e) {
    var c = e.target;
    if (!c.matches || !c.matches('input[data-data]') || e.isTrusted === false) return;
    var d = digitos(c.value), m = ehMes(c) ? mascaraMes(d) : mascara(d);
    if (m !== c.value) { c.value = m; c.setSelectionRange(m.length, m.length); }
    if (c.getAttribute('aria-invalid') === 'true' && (ehMes(c) ? isoMes(m) : real(iso(m)))) erro(c, '');
  });
  document.addEventListener('focusout', function (e) {
    var c = e.target;
    if (!c.matches || !c.matches('input[data-data]')) return;
    if (!c.value) return erro(c, '');
    if (ehMes(c)) return erro(c, isoMes(c.value) ? '' : 'Mês inválido. Use mm/aaaa.');
    erro(c, real(iso(c.value)) ? '' : 'Data inválida. Use dd/mm/aaaa.');
  });
  /* O CALENDÁRIO DO DS (28/09/2026: "o datepicker está sem estilo", "ao
   * clicar no form deveria abrir o calendário, e não ter um ícone separado",
   * "o ícone deveria estar dentro do form, no início"). O seletor nativo do
   * showPicker() é do sistema operacional: não recebe estilo nenhum, e cada
   * navegador desenha um. Aqui o calendário é um popover do sistema, aberto
   * pelo CLIQUE no campo (e por Alt+seta para baixo no teclado). Digitar
   * continua sendo o caminho rápido: o foco pelo Tab não abre nada.
   *
   * role=dialog não modal, grade de dias com UM dia focável por vez (roving
   * tabindex): setas andam um dia ou uma semana, PageUp/PageDown um mês,
   * Home/End o começo e o fim da semana, Enter/Espaço escolhe, Esc fecha e
   * devolve o foco ao campo. O mês visível é anunciado (aria-live). */
  /* A grade é o motor do calendário solto (FN_CALENDARIO, ADR-074/077): o
   * título sobe para meses e anos, e quem nasceu em 1974 chega lá em três
   * cliques em vez de seiscentos. */
${FN_CALENDARIO}
  var cal = null, dono = null, motor = null;
  function textoDe(d) { return doisD(d.getDate()) + '/' + doisD(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function textoMes(d) { return doisD(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function rotuloDe(campo) {
    var l = campo.id && document.querySelector('label[for="' + campo.id + '"]');
    return l ? l.textContent.trim() : 'data';
  }
  function fecharCal(devolve) {
    if (!cal) return;
    cal.remove();
    if (dono) {
      dono.setAttribute('aria-expanded', 'false');
      if (devolve) dono.focus();
    }
    cal = null; dono = null; motor = null;
  }
  /* MIN, MAX E PERÍODO (ADR-074). data-min e data-max (ISO) no campo
   * bloqueiam os dias de fora; dentro de um [data-intervalo], o calendário de
   * qualquer ponta marca o período inteiro, com as duas pontas escolhidas. */
  function valorDe(c) { if (ehMes(c)) return isoMes(c.value); return c && real(iso(c.value)) ? iso(c.value) : ''; }
  function posicionar() {
    cal.classList.remove('ucam-calendario--acima');
    var c = dono.getBoundingClientRect(), a = cal.getBoundingClientRect().height;
    var topo = topoLivre(dono, c);
    var embaixo = innerHeight - c.bottom - 8, emCima = c.top - topo - 8;
    if (a <= embaixo) return;
    if (a <= emCima) { cal.classList.add('ucam-calendario--acima'); return; }
    /* Não cabe em nenhum lado (23/11/2026). Os contêineres da tela recortam e
     * não rolam até ele, então vai para a camada superior, preso entre o fim
     * do cabeçalho fixo e o pé da janela. Rolar a tela fecha. */
    if (!cal.showPopover) return;
    var livre = innerHeight - topo - 16, w = cal.getBoundingClientRect().width;
    cal.setAttribute('popover', 'manual');
    cal.showPopover();
    cal.style.cssText += ';position:fixed;margin:0;inset:auto;overflow:auto;max-block-size:' + livre + 'px;inline-size:' + w + 'px;'
      + 'left:' + Math.max(8, Math.min(c.left, innerWidth - w - 8)) + 'px;'
      + 'top:' + Math.max(topo + 8, Math.min(c.bottom + 4, innerHeight - Math.min(a, livre) - 8)) + 'px';
  }
  addEventListener('scroll', function (e) {
    if (cal && cal.hasAttribute('popover') && !cal.contains(e.target)) fecharCal(false);
  }, true);
  /* Onde acaba o que está grudado no topo acima do campo (faixa, barra do título). */
  function topoLivre(campo, c) {
    var topo = 0, x = c.left + 8;
    for (var y = 0; y < c.top; y += 12) {
      document.elementsFromPoint(x, y).forEach(function (el) {
        for (var n = el; n && n !== document.body; n = n.parentElement) {
          if (n.contains(campo)) continue;
          var p = getComputedStyle(n).position;
          if (p === 'sticky' || p === 'fixed') topo = Math.max(topo, Math.min(n.getBoundingClientRect().bottom, c.top));
        }
      });
    }
    return topo;
  }
  function abrirCal(campo) {
    if (cal && dono === campo) return;
    fecharCal(false);
    dono = campo;
    cal = document.createElement('div');
    cal.className = 'ucam-calendario';
    cal.id = campo.id + '-calendario';
    cal.setAttribute('role', 'dialog');
    cal.setAttribute('aria-label', 'Escolher ' + rotuloDe(campo) + ' no calendário');
    var o = { precisao: ehMes(campo) ? 'month' : 'day', selecao: 'single', valor: valorDe(campo), min: campo.getAttribute('data-min') || '', max: campo.getAttribute('data-max') || '', comHoje: true };
    var grupo = campo.closest('[data-intervalo]');
    if (grupo) {
      var pontas = grupo.querySelectorAll('input[data-data]');
      o.de = valorDe(pontas[0]);
      o.ate = valorDe(pontas[1]);
    }
    o.aoEscolher = function (chave) { escolher(deIso(chave.length === 7 ? chave + '-01' : chave)); };
    campo.closest('.ucam-date-field').appendChild(cal);
    motor = Calendario(cal, o);
    motor.desenhar();
    campo.setAttribute('aria-expanded', 'true');
    campo.setAttribute('aria-controls', cal.id);
    posicionar();
  }
  function escolher(d) {
    var campo = dono;
    campo.value = ehMes(campo) ? textoMes(d) : textoDe(d);
    erro(campo, '');
    fecharCal(true);
    avisa(campo);
  }
  // Abre no CLIQUE (ponteiro), não no foco: quem chega pelo Tab vai digitar.
  document.addEventListener('click', function (e) {
    var t = e.target;
    var campo = t.closest && t.closest('.ucam-date-field') && t.closest('.ucam-date-field').querySelector('input[data-data]');
    if (campo && (t === campo || t.closest('.ucam-date-field__icone'))) { abrirCal(campo); if (t !== campo) campo.focus(); return; }
    if (!cal) return;
    if (!cal.contains(t)) return fecharCal(false);
    motor.clique(t);
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t.matches && t.matches('input[data-data]')) {
      if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); abrirCal(t); motor.focar(); }
      else if (e.key === 'Escape' && cal && dono === t) { e.preventDefault(); fecharCal(true); }
      else if (e.key === 'ArrowDown' && cal && dono === t) { e.preventDefault(); motor.focar(); }
      return;
    }
    if (!cal || !cal.contains(t)) return;
    if (e.key === 'Escape') { e.preventDefault(); return fecharCal(true); }
    motor.tecla(e);
  });
  // Foco que sai do campo e do calendário fecha o popover (Tab para frente).
  // O foco que cai no <body> enquanto a grade se redesenha (o botão clicado
  // some) não é saída.
  document.addEventListener('focusin', function (e) {
    if (!cal) return;
    if (e.target === dono || cal.contains(e.target) || e.target === document.body) return;
    fecharCal(false);
  });
  addEventListener('resize', function () { fecharCal(false); });
})();
`;

/**
 * O PERÍODO QUE MUDA A TELA (28/09/2026: "faça os itens serem clicáveis
 * funcionando"). As datas De/Até do Analytics abriam o calendário e não
 * mudavam nada. Com data-periodo="de|ate" e data-periodo-alvo=<tabela>, a
 * tabela mensal (th[data-valor]=aaaamm) esconde os meses fora do intervalo,
 * os indicadores com data-soma="<tabela>:<coluna>" viram a soma das linhas
 * que ficaram, e o selo data-periodo-rotulo diz o recorte. Início depois do
 * fim é erro do campo final. Recalcula também depois do recorte por natureza
 * (data-cenario), que troca os números das células. E data-recorte num link
 * aplica o recorte da natureza sem sair da tela.
 */
export const periodoScript = `
(function () {
${FN_ANUNCIA}
  var MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function am(v) { var m = /^(\\d{2})\\/(\\d{2})\\/(\\d{4})$/.exec(v || ''); return m ? m[3] + m[2] : ''; }
  function num(t) { return Number(String(t).replace(/\\./g, '').replace(',', '.').replace(/[^\\d.-]/g, '')) || 0; }
  function fmt(n) { return n.toLocaleString('pt-BR'); }
  function campos(alvo) {
    return {
      de: document.querySelector('[data-periodo="de"][data-periodo-alvo="' + alvo + '"]'),
      ate: document.querySelector('[data-periodo="ate"][data-periodo-alvo="' + alvo + '"]'),
    };
  }
  // Id PRÓPRIO, não o "-erro" do campo de data: o dataScript valida o
  // formato na saída do campo e limpa o "-erro" quando a data é real — e a
  // saída vem logo depois do change. Com o mesmo id, "Até antes de De" nascia
  // e morria no mesmo toque: 01/06 a 01/01 passava calado (28/09/2026).
  function erroAte(c, frase) {
    var id = c.id + '-periodo-erro', e = document.getElementById(id);
    var resto = (c.getAttribute('aria-describedby') || '').split(/\\s+/).filter(function (x) { return x && x !== id; });
    if (!frase) { if (e) e.remove(); c.removeAttribute('aria-invalid'); c.setAttribute('aria-describedby', resto.join(' ')); return; }
    if (!e) { e = document.createElement('span'); e.className = 'ucam-field__error'; e.id = id; (window.ucamPoeErro ? window.ucamPoeErro(c.closest('.ucam-field'), e) : c.closest('.ucam-field').appendChild(e)); }
    e.textContent = frase;
    c.setAttribute('aria-invalid', 'true');
    c.setAttribute('aria-describedby', [id].concat(resto).join(' '));
  }
  function aplica(alvo, falar) {
    var t = document.getElementById(alvo);
    var c = campos(alvo);
    if (!t || !c.de || !c.ate) return;
    var de = am(c.de.value), ate = am(c.ate.value);
    if (!de || !ate) return;
    if (de > ate) {
      erroAte(c.ate, 'A data final precisa ser depois de ' + c.de.value + '.');
      if (falar) anuncia('A data final precisa ser depois de ' + c.de.value + '. A tabela continua no período anterior.', c.ate);
      return;
    }
    if (document.getElementById(c.ate.id + '-periodo-erro')) erroAte(c.ate, '');
    var vis = [];
    Array.prototype.forEach.call(t.tBodies[0].rows, function (tr) {
      var k = tr.querySelector('th[data-valor]');
      if (!k) return;
      var v = k.getAttribute('data-valor');
      tr.hidden = v < de || v > ate;
      if (!tr.hidden) vis.push(tr);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-soma^="' + alvo + ':"]'), function (el) {
      var col = Number(el.getAttribute('data-soma').split(':')[1]);
      var soma = vis.reduce(function (s, tr) { var td = tr.querySelectorAll('td')[col]; return s + (td ? num(td.textContent) : 0); }, 0);
      el.textContent = fmt(soma);
    });
    // A COMPARAÇÃO É DO PERÍODO INTEIRO. "4% abaixo do anterior" foi medido
    // contra o período padrão; recortado, o número mudava e a frase ficava,
    // comparando o que não foi comparado. Recortado, ela diz só o recorte, sem
    // seta; de volta ao período inteiro, volta a frase (a do cenário atual).
    var total = Array.prototype.filter.call(t.tBodies[0].rows, function (tr) { return tr.querySelector('th[data-valor]'); }).length;
    var recortado = vis.length < total;
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-stat'), function (st) {
      if (!st.querySelector('[data-soma^="' + alvo + ':"]') && !(st.parentElement && st.parentElement.querySelector('[data-soma^="' + alvo + ':"]'))) return;
      var d = st.querySelector('.ucam-stat__delta');
      var s = d && d.querySelector('span');
      if (!s) return;
      var ic = d.querySelector('svg');
      if (recortado) {
        if (!d.hasAttribute('data-neutro') || s.textContent !== 'no período escolhido') s.setAttribute('data-texto-cheio', s.textContent);
        d.setAttribute('data-neutro', '');
        s.textContent = 'no período escolhido';
        if (ic) ic.style.display = 'none';
      } else if (d.hasAttribute('data-neutro')) {
        d.removeAttribute('data-neutro');
        s.textContent = s.getAttribute('data-texto-cheio') || s.textContent;
        if (ic) ic.style.display = '';
      }
    });
    var rot = document.querySelector('[data-periodo-rotulo="' + alvo + '"]');
    var nome = function (v) { return MESES[Number(v.slice(4)) - 1]; };
    var texto = vis.length ? nome(vis[0].querySelector('th').getAttribute('data-valor')) + ' a ' + nome(vis[vis.length - 1].querySelector('th').getAttribute('data-valor')) + ' · ' + vis[vis.length - 1].querySelector('th').getAttribute('data-valor').slice(0, 4) : 'Nenhum mês';
    texto = texto.charAt(0).toUpperCase() + texto.slice(1);
    if (rot) rot.textContent = texto;
    if (falar) anuncia('Período de ' + c.de.value + ' a ' + c.ate.value + ': ' + vis.length + (vis.length === 1 ? ' mês' : ' meses') + ' na tabela, totais recalculados.', c.de);
  }
  document.addEventListener('change', function (e) {
    var c = e.target;
    if (!c.matches || !c.matches('[data-periodo]')) return;
    aplica(c.getAttribute('data-periodo-alvo'), true);
  });
  // O recorte por natureza reescreve as células e os totais: refaz a conta
  // depois dele (o estadoScript age no mesmo clique, antes deste setTimeout).
  document.addEventListener('click', function (e) {
    var r = e.target.closest && e.target.closest('[data-recorte]');
    if (r) {
      e.preventDefault();
      // 27/11/2026 (ADR-096): a faixa de atenção da fila de trabalho leva ao
      // recorte da barra (.ucam-segmented[data-filtra]), não só ao de natureza.
      var v = r.getAttribute('data-recorte');
      var b = document.querySelector('[data-cenario] button[data-valor="' + v + '"]') ||
        document.querySelector('.ucam-segmented[data-filtra] button[data-valor="' + v + '"]');
      if (b) { b.click(); b.focus(); }
      return;
    }
    if (!(e.target.closest && e.target.closest('[data-cenario] button'))) return;
    setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll('[data-periodo="de"]'), function (c) { aplica(c.getAttribute('data-periodo-alvo'), false); });
    }, 0);
  });
})();
`;

/**
 * O DIA QUE MUDA A TELA (19/11/2026: "fazer com que o filtro de datepicker
 * funcione", Movimento de caixa). O par do periodoScript para UM dia: um
 * campo com data-dia (o .ucam-date-field de sempre, que já abre o
 * calendário e dispara change) reescreve todo texto marcado com
 * data-dia-texto="Caixa de {d}" e diz a troca a quem não vê. Elementos com
 * data-dia-hoje só aparecem no dia inicial (o aviso "caixa aberto às 08h02"
 * não vale para um dia passado). Data inválida não muda nada: o dataScript
 * já põe o erro no campo.
 */
export const diaScript = `
(function () {
${FN_ANUNCIA}
  var VALIDA = /^(\\d{2})\\/(\\d{2})\\/(\\d{4})$/;
  function aplica(c) {
    var v = c.value;
    if (!VALIDA.test(v)) return;
    var inicial = c.getAttribute('data-dia-inicial') || c.defaultValue;
    Array.prototype.forEach.call(document.querySelectorAll('[data-dia-texto]'), function (el) {
      el.textContent = el.getAttribute('data-dia-texto').replace('{d}', v);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-dia-hoje]'), function (el) {
      el.hidden = v !== inicial;
    });
    anuncia('Mostrando o movimento de ' + v + '.', c);
  }
  document.addEventListener('change', function (e) {
    var c = e.target;
    if (c.matches && c.matches('input[data-dia]')) aplica(c);
  });
})();
`;

/**
 * O QUE NÃO SE PODE FAZER DIZ POR QUÊ (28/09/2026: "em um usuário que não se
 * pode selecionar para isentar, tinha que ter um feedback mais claro ao
 * clicar"). aria-disabled mantém o controle focável justamente para ele poder
 * explicar — e até aqui o clique caía no vazio: o motivo morava num title que
 * só aparece com o ponteiro parado, nunca no toque e nunca no teclado.
 *
 * Clique (ou Enter/Espaço) em [aria-disabled="true"] abre um balão
 * (.ucam-tooltip, contrato tooltip.json) colado no controle com o motivo, e a
 * mesma frase vai para a região de anúncio. O texto vem de data-motivo, depois
 * do title; paginação e "Ocultar coluna" têm frase própria. Sem motivo
 * nenhum, nada acontece — melhor calado que inventado. Some com Esc, rolagem,
 * clique fora ou em 5s. Roda na CAPTURA e para a propagação: nenhum outro
 * tratador age sobre controle bloqueado.
 */
export const motivoScript = `
(function () {
${FN_ANUNCIA}
  var balao = null, timer = null, dono = null;
  function fecha() {
    if (!balao) return;
    balao.remove(); balao = null; clearTimeout(timer);
    if (dono) { dono.removeAttribute('aria-describedby-motivo'); dono = null; }
  }
  function motivoDe(el) {
    var m = el.getAttribute('data-motivo') || el.getAttribute('title');
    if (m) return m;
    var r = el.getAttribute('aria-label') || '';
    if (/anterior/i.test(r)) return 'Você já está na primeira página.';
    if (/pr[oó]xima/i.test(r)) return 'Esta é a última página.';
    if (el.getAttribute('data-coluna') === 'ocultar') return 'A primeira coluna identifica a linha e não se oculta.';
    return '';
  }
  function mostra(el) {
    var texto = motivoDe(el);
    if (!texto) return;
    fecha();
    dono = el;
    balao = document.createElement('div');
    balao.className = 'ucam-tooltip ucam-motivo';
    balao.setAttribute('role', 'status');
    balao.textContent = texto;
    // Dentro do escopo .ucam: pendurado no body o balão perdia a fonte e os
    // tokens (saía em serifa).
    // Dentro de diálogo modal, no diálogo: fora dele o balão ficava atrás da
    // camada do topo e do escurecimento, invisível.
    (el.closest('dialog[open]') || el.closest('.ucam-shell') || el.closest('.ucam') || document.body).appendChild(balao);
    var r = el.getBoundingClientRect(), b = balao.getBoundingClientRect();
    var x = Math.min(Math.max(8, r.left + r.width / 2 - b.width / 2), innerWidth - b.width - 8);
    var y = r.bottom + 6;
    if (y + b.height > innerHeight - 8) y = r.top - b.height - 6;
    balao.style.left = x + 'px';
    balao.style.top = y + 'px';
    // Anuncia a partir do BALÃO, não do controle: vindo de data-fluxo=c a
    // frase virava toast com ícone de sucesso — e nada foi feito.
    anuncia(texto, balao);
    timer = setTimeout(fecha, 5000);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[aria-disabled="true"]');
    if (!el) { fecha(); return; }
    e.preventDefault();
    e.stopPropagation();
    mostra(el);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') return fecha();
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target.closest && e.target.closest('[aria-disabled="true"]');
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    mostra(el);
  }, true);
  addEventListener('scroll', fecha, true);
  addEventListener('resize', fecha);
})();
`;

export const copiarScript = `
(function () {
  var EMAIL = /^[^\\s@]+@[^\\s@]+\\.[a-z]{2,}$/i;
  // O título da tela ficou de fora: o botão cobria o selo de situação ao
  // lado dele, e o identificador que se copia já vem na meta com o seu.
  var SELETOR = '.ucam-id, [data-copiar], .td--apoio, .ucam-descricao__valor';

  function texto(el) {
    return (el.getAttribute('data-copiar') || el.textContent || '').replace(/\\s+/g, ' ').trim();
  }

  function serve(el) {
    if (el.closest('a, button, label, .ucam-menu, .ucam-copiar')) return false;
    if (el.querySelector('a, button, input, .ucam-id')) return false;
    var t = texto(el);
    if (!t || t.indexOf('•') >= 0) return false;
    if (el.matches('.td--apoio, .ucam-descricao__valor') && !el.hasAttribute('data-copiar')) return EMAIL.test(t);
    return true;
  }

  function copia(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (ok, erro) {
      var a = document.createElement('textarea');
      a.value = t;
      a.setAttribute('readonly', '');
      a.style.position = 'fixed';
      a.style.opacity = '0';
      document.body.appendChild(a);
      a.select();
      try { document.execCommand('copy') ? ok() : erro(); } catch (e) { erro(e); }
      a.remove();
    });
  }

  function arma() {
    Array.prototype.forEach.call(document.querySelectorAll(SELETOR), function (el) {
      if (el.nextElementSibling && el.nextElementSibling.classList.contains('ucam-copiar')) return;
      if (el.querySelector(':scope > .ucam-copiar')) return;
      if (!serve(el)) return;
      var t = texto(el);
      var b = document.createElement('button');
      b.className = 'ucam-copiar';
      b.type = 'button';
      b.setAttribute('aria-label', 'Copiar ' + t);
      b.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-copy"/></svg>';
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        copia(t).then(function () {
          b.setAttribute('data-copiado', '');
          b.querySelector('use').setAttribute('href', '#i-check');
          var regiao = document.querySelector('[data-anuncio]');
          if (regiao) { regiao.textContent = ''; setTimeout(function () { regiao.textContent = 'Copiado: ' + t; }, 60); }
          if (window.ucamToast) window.ucamToast('Copiado: ' + t);
          setTimeout(function () {
            b.removeAttribute('data-copiado');
            b.querySelector('use').setAttribute('href', '#i-copy');
          }, 1500);
        });
      });
      // O botão entra DENTRO do dado, como último filho: ele é absoluto, e
      // absoluto sem deslocamento fica logo depois do texto — desde que o pai
      // seja texto corrido. Como irmão, num contêiner flexível, ele ia para o
      // começo da caixa, por cima do nome.
      el.appendChild(b);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arma); else arma();
})();
`.trim();

/**
 * O REGISTRO CRIADO CHEGA À LISTA (25/09/2026). A tela de destino de um
 * "Criar" lê ?criado=, clona a primeira linha da tabela (ou o primeiro item
 * da lista indicada em ?alvo=), põe o nome, as iniciais e o apoio, preenche
 * as colunas cujo cabeçalho bate com o rótulo de um campo do formulário
 * (?campos=), troca os selos pela situação de quem acabou de nascer, e o
 * insere no topo com realce. A contagem da tela sobe um, o toast confirma e
 * os parâmetros saem do endereço — recarregar não cria de novo.
 */
/* A PERGUNTA VAI E VOLTA (01/12/2026, variante Pergunta e resposta da
 * ADR-096). O resultado mostrava sempre os mesmos chips, fosse qual fosse o
 * filtro, e "Alterar filtros" voltava à tela de filtros zerada: a pessoa
 * refazia a pergunta inteira para mudar um campo.
 *
 * Na tela de filtros, o primário com data-leva-filtros leva, na URL, os
 * chips (rótulo: valor) e os valores de cada campo pelo id. O rótulo do chip
 * é data-chip do campo ou o rótulo dele; dois campos com o mesmo data-chip
 * viram um chip só, "de a até". "Todos"/"Todas" e vazio não viram chip.
 * No resultado, .ucam-viewbar__chips é refeito e o link data-volta-filtros
 * leva os valores de volta; a tela de filtros os repõe ao abrir. */
export const filtrosLevaScript = `
(function () {
  function rotulo(c) {
    if (c.getAttribute('data-chip')) return c.getAttribute('data-chip');
    var l = c.id && document.querySelector('label[for="' + c.id + '"]');
    return l ? l.textContent.replace(/\\*/g, '').replace(/\\s+/g, ' ').trim() : '';
  }
  function texto(c) {
    if (c.hasAttribute('data-listbox')) return c.getAttribute('data-vazio') === 'true' ? '' : c.textContent.trim();
    if (c.tagName === 'SELECT') return c.value === '' ? '' : (c.options[c.selectedIndex] || {}).text || '';
    return c.value.trim();
  }
  function campos(raiz) {
    return Array.prototype.filter.call(raiz.querySelectorAll('button[data-listbox][id], select[id], input[id], textarea[id]'), function (c) {
      if (c.hasAttribute('data-listbox')) return true;
      return c.type !== 'hidden' && c.type !== 'checkbox' && c.type !== 'radio' && c.type !== 'button' && c.type !== 'submit';
    });
  }
  function raizDosFiltros() {
    return document.querySelector('.ucam-corpo form') || document.querySelector('.ucam-corpo') || document;
  }
  function comQuery(href, q) {
    var i = href.indexOf('#') === 0 ? -1 : href.indexOf('?');
    var base = i < 0 ? href : href.slice(0, i);
    return base + (base.indexOf('#') === 0 ? (base.indexOf('?') < 0 ? '?' : '&') : '?') + q.toString();
  }

  /* LEMBRAR A ESCOLHA (01/12/2026, vindo do Relatórios Acadêmicos, onde a
   * Secretaria conferia o mesmo aluno várias vezes e redigitava o nome a
   * cada volta). O campo com data-lembrar guarda o valor na sessão do
   * navegador ao gerar o relatório e o repõe quando a tela de filtros abre
   * de novo, venha de onde vier (menu, catálogo). Só em campo que não
   * depende de outro: repor um filho de cascata sem o pai deixa a tela
   * incoerente. Digitar no campo esquece; o botão com data-esquece-lembrados
   * (troca de base, de unidade) apaga todas as lembranças, porque o valor é
   * de uma base só. A URL (?f=, vinda do Alterar filtros) vence a lembrança. */
  var LEMBRA = 'ucam-lembrar:';
  function chaveLembra(c) { return LEMBRA + location.pathname + '#' + c.id; }
  function valorDe(c) {
    if (c.hasAttribute('data-listbox')) return Array.prototype.indexOf.call(document.querySelectorAll('#' + c.id + '-lb [role=option]'), document.querySelector('#' + c.id + '-lb [aria-selected=true]'));
    return c.tagName === 'SELECT' ? c.selectedIndex : c.value;
  }
  function poe(c, v) {
    if (c.hasAttribute('data-listbox')) {
      var ops = document.querySelectorAll('#' + c.id + '-lb [role=option]');
      if (!ops[v]) return;
      Array.prototype.forEach.call(ops, function (o, i) { o.setAttribute('aria-selected', i === v ? 'true' : 'false'); });
      c.textContent = ops[v].textContent;
      if (ops[v].hasAttribute('data-valor')) c.setAttribute('data-valor', ops[v].getAttribute('data-valor'));
      c.removeAttribute('data-vazio');
    } else if (c.tagName === 'SELECT') c.selectedIndex = v;
    else if (c.type === 'checkbox') c.checked = !!v;
    else c.value = v;
  }
  function esquece(c) { try { sessionStorage.removeItem(chaveLembra(c)); } catch (err) {} }
  document.addEventListener('input', function (e) {
    var c = e.target.closest && e.target.closest('[data-lembrar][id]');
    if (c && e.isTrusted) esquece(c);
  });

  document.addEventListener('click', function (e) {
    var tudo = e.target.closest && e.target.closest('[data-esquece-lembrados]');
    if (tudo) {
      try {
        for (var i = sessionStorage.length - 1; i >= 0; i--) {
          var k = sessionStorage.key(i);
          if (k && k.indexOf(LEMBRA) === 0) sessionStorage.removeItem(k);
        }
      } catch (err) {}
    }
    var limpa = e.target.closest && e.target.closest('[data-acao="limpar-campos"]');
    if (limpa) Array.prototype.forEach.call(document.querySelectorAll('[data-lembrar][id]'), esquece);
    var ida = e.target.closest && e.target.closest('a[data-leva-filtros]');
    if (ida) {
      Array.prototype.forEach.call(raizDosFiltros().querySelectorAll('[data-lembrar][id]'), function (c) {
        try { sessionStorage.setItem(chaveLembra(c), JSON.stringify(valorDe(c))); } catch (err) {}
      });
      var ordem = [], chips = {}, valores = {};
      campos(raizDosFiltros()).forEach(function (c) {
        var v = texto(c);
        valores[c.id] = c.hasAttribute('data-listbox')
          ? Array.prototype.indexOf.call(document.querySelectorAll('#' + c.id + '-lb [role=option]'), document.querySelector('#' + c.id + '-lb [aria-selected=true]'))
          : c.tagName === 'SELECT' ? c.selectedIndex : c.value;
        if (!v || /^tod[oa]s$/i.test(v)) return;
        var r = rotulo(c);
        if (!r) return;
        if (!(r in chips)) { ordem.push(r); chips[r] = []; }
        chips[r].push(v);
      });
      /* GRUPO DE CAIXAS (03/12/2026, Tipo de curso do SigFin): o chip diz o
       * que foi marcado, com o nome do grupo pela legenda; tudo marcado é
       * "todos" e não vira chip. A volta marca de novo cada caixa pelo id. */
      Array.prototype.forEach.call(raizDosFiltros().querySelectorAll('fieldset'), function (fs) {
        var caixas = fs.querySelectorAll('input[type=checkbox][id]');
        if (!caixas.length) return;
        var marcadas = [];
        Array.prototype.forEach.call(caixas, function (c) {
          valores[c.id] = c.checked;
          if (!c.checked) return;
          var l = document.querySelector('label[for="' + c.id + '"]');
          var tt = l && (l.querySelector('.ucam-choice-card__titulo, .ucam-check__label') || l);
          if (tt) marcadas.push(tt.textContent.replace(/\\s+/g, ' ').trim());
        });
        if (!marcadas.length || marcadas.length === caixas.length) return;
        var lg = fs.querySelector('legend');
        var r = fs.getAttribute('data-chip') || (lg && lg.firstChild ? lg.firstChild.textContent.replace(/\\*/g, '').trim() : '');
        if (!r) return;
        ordem.push(r);
        chips[r] = [marcadas.join(', ')];
      });
      var q = new URLSearchParams();
      q.set('chips', JSON.stringify(ordem.map(function (r) { return r + ': ' + chips[r].join(' a '); })));
      q.set('f', JSON.stringify(valores));
      e.preventDefault();
      location.href = comQuery(ida.getAttribute('href'), q);
      return;
    }
    var volta = e.target.closest && e.target.closest('a[data-volta-filtros]');
    if (volta) {
      var f = new URLSearchParams(location.search).get('f');
      if (!f) return;
      var q2 = new URLSearchParams();
      q2.set('f', f);
      e.preventDefault();
      location.href = comQuery(volta.getAttribute('href'), q2);
    }
  }, true);

  function roda() {
    var q = new URLSearchParams(location.search);
    var chips = q.get('chips');
    var caixa = document.querySelector('.ucam-viewbar__chips');
    if (chips && caixa) {
      try {
        var lista = JSON.parse(chips);
        caixa.textContent = '';
        lista.forEach(function (t) {
          var s = document.createElement('span');
          s.className = 'ucam-chip';
          s.textContent = t;
          caixa.appendChild(s);
        });
      } catch (err) {}
    }
    if (!document.querySelector('a[data-leva-filtros]')) return;
    var f = q.get('f');
    if (!f) {
      Array.prototype.forEach.call(document.querySelectorAll('[data-lembrar][id]'), function (c) {
        var guardado = null;
        try { guardado = sessionStorage.getItem(chaveLembra(c)); } catch (err) {}
        if (guardado === null) return;
        try { poe(c, JSON.parse(guardado)); } catch (err) {}
      });
      return;
    }
    var valores = {};
    try { valores = JSON.parse(f); } catch (err) { return; }
    Object.keys(valores).forEach(function (id) {
      var c = document.getElementById(id);
      if (c) poe(c, valores[id]);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', roda);
  else roda();
})();
`;

/* PAGINAR SEM PARTIR O GRUPO (01/12/2026, vindo do Relatórios Acadêmicos,
 * paginacao-grupos.js). Relatório agrupado (uma seção e uma tabela por
 * curso, turma, período) não pagina por LIMIT/OFFSET: a página cortaria um
 * grupo no meio. O contêiner com data-pagina-grupos="N" junta grupo a grupo
 * até N linhas por página e nunca divide um; grupo maior que N ocupa uma
 * página sozinho. Até N linhas no total, nada muda. Sem script, todos os
 * grupos aparecem; no papel também (a folha de impressão mostra o
 * relatório inteiro e esconde a paginação). */
export const gruposPaginaScript = `
(function () {
  function ic(nome) { return '<svg class="ic" aria-hidden="true"><use href="#i-' + nome + '"/></svg>'; }
  function monta(caixa) {
    var limite = parseInt(caixa.getAttribute('data-pagina-grupos'), 10) || 100;
    var grupos = Array.prototype.filter.call(caixa.children, function (g) { return g.querySelector('tbody tr'); });
    var paginas = [[]], linhas = [0], total = 0;
    grupos.forEach(function (g) {
      var n = g.querySelectorAll('tbody tr').length;
      total += n;
      var k = paginas.length - 1;
      if (linhas[k] > 0 && linhas[k] + n > limite) { paginas.push([]); linhas.push(0); k++; }
      paginas[k].push(g);
      linhas[k] += n;
    });
    if (paginas.length < 2) return;
    var nav = document.createElement('nav');
    nav.className = 'ucam-pagination ucam-pagination--grupos';
    nav.setAttribute('aria-label', 'Páginas do relatório');
    var eco = document.createElement('p');
    eco.className = 'ucam-pagination__range';
    eco.setAttribute('role', 'status');
    nav.appendChild(eco);
    var ant = document.createElement('button');
    ant.type = 'button';
    ant.className = 'ucam-pagination__page ucam-pagination__salto';
    ant.setAttribute('aria-label', 'Página anterior');
    ant.innerHTML = ic('chevronLeft') + ' Anterior';
    nav.appendChild(ant);
    var nums = paginas.map(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ucam-pagination__page';
      b.textContent = String(i + 1);
      b.setAttribute('aria-label', 'Página ' + (i + 1) + ' de ' + paginas.length);
      b.addEventListener('click', function () { vai(i, true); });
      nav.appendChild(b);
      return b;
    });
    var prox = document.createElement('button');
    prox.type = 'button';
    prox.className = 'ucam-pagination__page ucam-pagination__salto';
    prox.setAttribute('aria-label', 'Próxima página');
    prox.innerHTML = 'Próxima ' + ic('chevronRight');
    nav.appendChild(prox);
    var ultimo = grupos[grupos.length - 1];
    ultimo.parentNode.insertBefore(nav, ultimo.nextSibling);
    var atual = 0;
    function vai(i, foca) {
      if (i < 0 || i >= paginas.length) return;
      atual = i;
      paginas.forEach(function (p, j) {
        p.forEach(function (g) { if (j === i) g.removeAttribute('data-pagina-fora'); else g.setAttribute('data-pagina-fora', ''); });
      });
      nums.forEach(function (b, j) { if (j === i) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      ant.setAttribute('aria-disabled', String(i === 0));
      prox.setAttribute('aria-disabled', String(i === paginas.length - 1));
      var antes = 0;
      for (var j = 0; j < i; j++) antes += linhas[j];
      eco.textContent = (antes + 1) + '–' + (antes + linhas[i]) + ' de ' + total + ' linhas';
      if (foca) {
        var t = paginas[i][0].querySelector('h2, h3, h4') || paginas[i][0];
        if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
        t.focus({ preventScroll: true });
        // A barra de visão gruda no topo: o título iria parar embaixo dela.
        var barra = document.querySelector('.ucam-viewbar');
        var topo = barra && getComputedStyle(barra).position === 'sticky' ? barra.getBoundingClientRect().bottom : 0;
        var rolo = paginas[i][0].parentElement;
        while (rolo && rolo !== document.body) {
          var oy = getComputedStyle(rolo).overflowY;
          if ((oy === 'auto' || oy === 'scroll') && rolo.scrollHeight > rolo.clientHeight) break;
          rolo = rolo.parentElement;
        }
        if (!rolo || rolo === document.body) rolo = document.scrollingElement;
        rolo.scrollBy({ top: paginas[i][0].getBoundingClientRect().top - topo - 16, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }
    ant.addEventListener('click', function () { if (ant.getAttribute('aria-disabled') !== 'true') vai(atual - 1, true); });
    prox.addEventListener('click', function () { if (prox.getAttribute('aria-disabled') !== 'true') vai(atual + 1, true); });
    vai(0, false);
  }
  function roda() { Array.prototype.forEach.call(document.querySelectorAll('[data-pagina-grupos]'), monta); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', roda);
  else roda();
})();
`;

export const criadoScript = `
(function () {
  function roda() {
    var q = new URLSearchParams(location.search);
    var nome = q.get('criado');
    if (!nome) return;
    var campos = {};
    try { campos = JSON.parse(q.get('campos') || '{}'); } catch (e) {}
    var main = document.querySelector('.ucam-main') || document;
    var alvo = q.get('alvo');
    var SITUACAO = q.get('situacao');
    var TOM = q.get('tom');
    var MSG = q.get('msg');
    var APOIO = q.get('apoio');
    var cont = alvo ? main.querySelector(alvo) : (main.querySelector('.ucam-table tbody') || main.querySelector('.ucam-list'));
    var modelo = cont && Array.prototype.filter.call(cont.children, function (r) { return !r.hidden && r.matches('tr, li'); })[0];
    ['criado', 'apoio', 'situacao', 'tom', 'alvo', 'msg', 'campos'].forEach(function (k) { q.delete(k); });
    var resto = q.toString();
    history.replaceState(null, '', location.pathname + (resto ? '?' + resto : '') + location.hash);
    if (!modelo) return;

    var novo = modelo.cloneNode(true);
    var nomeEl = novo.querySelector('.td--pessoa__nome, .ucam-list-item__titulo, .ucam-card__titulo');
    var antigo = nomeEl ? nomeEl.textContent.trim() : '';
    // Nem estado nem DADO do modelo: data-urgencia, data-situacao e afins são
    // do registro clonado, e o novo não herda (a fila o ordenaria como urgente).
    ['aria-selected', 'aria-current', 'data-eco', 'hidden'].forEach(function (a) { novo.removeAttribute(a); });
    Array.prototype.slice.call(novo.attributes).forEach(function (at) {
      if (/^data-/.test(at.name) && at.name !== 'data-aba' && at.name !== 'data-label') novo.removeAttribute(at.name);
    });
    Array.prototype.forEach.call(novo.querySelectorAll('.ucam-copiar'), function (b) { b.remove(); });
    Array.prototype.forEach.call(novo.querySelectorAll('input[type=checkbox]'), function (c) { c.checked = false; });
    if (nomeEl) nomeEl.textContent = nome;
    var partes = nome.split(/\\s+/).filter(Boolean);
    var av = novo.querySelector('.ucam-avatar');
    if (av && partes.length) av.textContent = (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
    var apoioEl = novo.querySelector('.td--pessoa__texto .td--apoio, .ucam-card__apoio, .ucam-list-item__apoio');
    if (apoioEl) { if (APOIO) apoioEl.textContent = APOIO; else apoioEl.remove(); }

    function selo() {
      if (!SITUACAO) return null;
      var b = document.createElement('span');
      b.className = 'ucam-badge ucam-badge--' + (TOM || 'neutral');
      b.innerHTML = '<span class="ucam-badge__ponto" aria-hidden="true"></span>';
      b.appendChild(document.createTextNode(SITUACAO));
      return b;
    }

    if (novo.tagName === 'TR') {
      var tabela = cont.closest('table');
      var ths = Array.prototype.map.call(tabela.querySelectorAll('thead th'), function (h) {
        var c = h.cloneNode(true);
        Array.prototype.forEach.call(c.querySelectorAll('.ucam-sr-only, .ucam-menu, svg'), function (n) { n.remove(); });
        return c.textContent.replace(/\\s+/g, ' ').trim();
      });
      Array.prototype.forEach.call(novo.children, function (td, i) {
        if (td.classList.contains('td--selecao') || td.classList.contains('td--acoes')) return;
        if (nomeEl && td.contains(nomeEl)) return;
        var rot = ths[i];
        if (rot && campos[rot] !== undefined) { td.textContent = campos[rot]; return; }
        if (td.querySelector('.ucam-badge')) {
          td.textContent = '';
          var s = selo();
          if (s) td.appendChild(s); else td.textContent = '—';
          return;
        }
        td.textContent = '—';
      });
    } else {
      var marc = novo.querySelector('.ucam-list-item__marcadores');
      if (marc) { marc.textContent = ''; var s2 = selo(); if (s2) marc.appendChild(s2); }
    }
    if (novo.tagName === 'LI') {
      var tempo = novo.querySelector('.ucam-list-item__tempo');
      if (tempo) { tempo.textContent = 'agora'; tempo.removeAttribute('datetime'); }
      var alvoNovo = novo.querySelector('.ucam-list-item__alvo');
      if (alvoNovo) alvoNovo.setAttribute('aria-pressed', 'false');
      // Novo é não lido: a marca à esquerda e o texto para o leitor de tela.
      if (!novo.querySelector('.ucam-list-item__indicador')) {
        (alvoNovo || novo).insertAdjacentHTML('beforeend', '<span class="ucam-list-item__indicador" aria-hidden="true"></span><span class="ucam-sr-only">não lido</span>');
      }
      var aba = novo.getAttribute('data-aba');
      var tab = aba && document.querySelector('.ucam-tabs__tab[data-valor="' + aba + '"]');
      var ct = tab && tab.querySelector('.ucam-tabs__contagem');
      if (ct) {
        var nT = (parseInt(ct.textContent, 10) || 0) + 1;
        ct.textContent = String(nT);
        var srT = tab.querySelector('.ucam-sr-only');
        if (srT) srT.textContent = ', ' + nT + ' itens';
      }
      var navN = document.querySelector('.ucam-nav__item[aria-current="page"] .ucam-nav__count');
      if (navN && aba === 'aguardam') navN.textContent = String((parseInt(navN.textContent, 10) || 0) + 1);
    }
    if (antigo) Array.prototype.forEach.call(novo.querySelectorAll('[aria-label]'), function (n) {
      n.setAttribute('aria-label', n.getAttribute('aria-label').split(antigo).join(nome));
    });
    cont.insertBefore(novo, cont.firstChild);
    novo.setAttribute('data-eco', 'true');
    setTimeout(function () { novo.removeAttribute('data-eco'); }, 1700);
    var meta = document.querySelector('.ucam-viewbar__meta');
    if (meta) meta.textContent = meta.textContent.replace(/^(\\d+)/, function (n) { return String(+n + 1); });
    novo.scrollIntoView({ block: 'center' });
    var msg = (MSG || '{nome} criado.').split('{nome}').join(nome);
    var reg = document.querySelector('[data-anuncio]');
    if (reg) { reg.textContent = ''; setTimeout(function () { reg.textContent = msg; }, 60); }
    if (window.ucamToast) window.ucamToast(msg);
    window.dispatchEvent(new Event('resize'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', roda); else roda();
})();
`.trim();

export const inboxScript = `
(function () {
  var ESTREITO = window.matchMedia('(max-width: 39.999rem)');

  function escolhe(alvo) {
    var lista = alvo.closest('.ucam-list');
    Array.prototype.forEach.call(lista.querySelectorAll('.ucam-list-item__alvo'), function (b) {
      var esc = b === alvo;
      b.setAttribute('aria-pressed', String(esc));
      var li = b.closest('.ucam-list-item');
      if (esc) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
    });
  }

  function garanteVoltar(inbox) {
    Array.prototype.forEach.call(inbox.querySelectorAll('.ucam-inbox__detalhe'), function (d) {
      if (d.querySelector('.ucam-inbox__voltar')) return;
      d.insertAdjacentHTML('afterbegin',
        '<p class="ucam-inbox__voltar-linha"><button class="ucam-btn ucam-btn--ghost ucam-btn--sm ucam-inbox__voltar" type="button">' +
        '<svg class="ic" aria-hidden="true"><use href="#i-arrowLeft"/></svg> Voltar à lista</button></p>');
    });
  }

  /** O que fica grudado no alto e cobriria o começo do detalhe. */
  function topoGrudado() {
    var soma = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-appbar, .ucam-mobilebar, .ucam-viewbar'), function (el) {
      if (getComputedStyle(el).position === 'sticky') soma += el.getBoundingClientRect().height;
    });
    return soma;
  }

  function abre(inbox) {
    garanteVoltar(inbox);
    inbox.setAttribute('data-painel', 'detalhe');
    var y = inbox.getBoundingClientRect().top + window.scrollY - topoGrudado();
    window.scrollTo({ top: Math.max(0, y) });
    var detalhe = inbox.querySelector('.ucam-inbox__detalhe:not([hidden])');
    var voltar = detalhe && detalhe.querySelector('.ucam-inbox__voltar');
    if (voltar) voltar.focus({ preventScroll: true });
  }

  function fecha(inbox) {
    inbox.removeAttribute('data-painel');
    var atual = inbox.querySelector('.ucam-list-item__alvo[aria-pressed="true"]');
    if (atual) atual.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var alvo = e.target.closest('.ucam-inbox .ucam-list-item__alvo');
    if (alvo) {
      escolhe(alvo);
      if (ESTREITO.matches) abre(alvo.closest('.ucam-inbox'));
      return;
    }
    var voltar = e.target.closest('.ucam-inbox__voltar');
    if (voltar) fecha(voltar.closest('.ucam-inbox'));
  });

  // J E K ANDAM NA FILA (13/10/2026). Quem tria quarenta requerimentos por
  // dia não volta ao ponteiro a cada um: J vai ao próximo item visível, K ao
  // anterior, e o item escolhido recebe o foco. Não vale dentro de campo de
  // texto (a letra é digitada), nem com Ctrl, Alt ou Meta (atalho de outro
  // dono), nem com diálogo aberto. No fim e no começo da lista, para.
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    var k = e.key && e.key.toLowerCase();
    if (k !== 'j' && k !== 'k') return;
    var inbox = document.querySelector('.ucam-inbox');
    if (!inbox) return;
    // SÓ COM O FOCO NA FILA OU EM LUGAR NENHUM (revisão de 13/10/2026). Atalho
    // de uma tecla valendo na página inteira trocava o item por baixo de um
    // select aberto na faixa, de um menu de ações e de um diálogo cujo foco
    // tinha caído no corpo (WCAG 2.1.4). Vale com o foco dentro da fila ou no
    // corpo da página, e nunca com diálogo, gaveta de navegação, menu ou
    // lista de opções abertos.
    var t = e.target;
    var noCorpo = !t || t === document.body || t === document.documentElement;
    if (!noCorpo && !(t.closest && t.closest('.ucam-inbox'))) return;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable], [role="dialog"], [role="menu"], [role="listbox"], [data-listbox]')) return;
    if (document.querySelector('dialog[open], .ucam-shell[data-nav="open"]')) return;
    var alvos = Array.prototype.filter.call(inbox.querySelectorAll('.ucam-list-item__alvo'), function (b) {
      return b.offsetParent !== null;
    });
    if (!alvos.length) return;
    var i = -1;
    alvos.forEach(function (b, n) { if (b.getAttribute('aria-pressed') === 'true') i = n; });
    var prox = i < 0 ? 0 : i + (k === 'j' ? 1 : -1);
    if (prox < 0 || prox >= alvos.length) return;
    e.preventDefault();
    alvos[prox].click();
    alvos[prox].focus({ preventScroll: true });
    if (alvos[prox].scrollIntoView) alvos[prox].scrollIntoView({ block: 'nearest' });
  });

  // Alargou a janela com o detalhe aberto: os dois painéis voltam a conviver.
  var aoMudar = function (m) {
    if (m.matches) return;
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-inbox[data-painel]'), function (i) { i.removeAttribute('data-painel'); });
  };
  if (ESTREITO.addEventListener) ESTREITO.addEventListener('change', aoMudar); else ESTREITO.addListener(aoMudar);
})();
`.trim();

/**
 * A TABELA QUE MEDE (25/09/2026). Três coisas que a folha não sabe sozinha:
 *
 * 1. Quanto há grudado acima dela. O cabeçalho da tabela gruda ABAIXO da
 *    faixa e da barra de visão, e a barra tem de duas a quatro fileiras —
 *    a soma vai em --ucam-tabela-topo no invólucro.
 * 2. Se a tabela cabe. Cabendo, o invólucro deixa de rolar (data-rola="nao")
 *    e o cabeçalho gruda na página; não cabendo, rola, e a primeira coluna
 *    de dado (e a de seleção, quando há) fica fixa à esquerda com as classes
 *    de .ucam-col--fixa-inicio.
 * 3. O rótulo de cada célula, para o modo empilhado: data-label vem do texto
 *    do th da mesma coluna, sem o que é só para leitor de tela.
 */
export const tabelaScript = `
(function () {
  function rotulo(th) {
    var c = th.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('.ucam-sr-only, svg, .ucam-menu, [hidden]'), function (n) { n.remove(); });
    return (c.textContent || '').replace(/\\s+/g, ' ').trim();
  }

  // O th de cada COLUNA, honrando colspan e rowspan. No cabeçalho em dois
  // andares (.ucam-table__grupos) a lista plana de th dava "Dia, Recebido,
  // À parte, Itaú…" e a terceira célula de dado recebia o nome do grupo.
  // A coluna sob um grupo leva o nome dele antes do seu: "Recebido (R$) · Itaú".
  function colunas(tabela) {
    // tHead.rows, e não querySelectorAll: a linha que abre subtabela
    // (.ucam-table__detalhe) traz um thead próprio, e a busca descendente
    // faria da última fileira DELE a fileira de colunas desta tabela.
    var linhas = tabela.tHead ? tabela.tHead.rows : [];
    var ocupa = [];
    Array.prototype.forEach.call(linhas, function (tr, r) {
      ocupa[r] = ocupa[r] || [];
      var c = 0;
      Array.prototype.forEach.call(tr.children, function (th) {
        while (ocupa[r][c]) c++;
        var cs = th.colSpan || 1, rs = th.rowSpan || 1;
        for (var i = 0; i < rs; i++) {
          ocupa[r + i] = ocupa[r + i] || [];
          for (var j = 0; j < cs; j++) ocupa[r + i][c + j] = th;
        }
        c += cs;
      });
    });
    var ultima = ocupa[linhas.length - 1] || [];
    return ultima.map(function (th, c) {
      var nome = rotulo(th);
      var acima = ocupa[0][c];
      if (acima && acima !== th && (acima.colSpan || 1) > 1) nome = rotulo(acima) + ' · ' + nome;
      return nome;
    });
  }

  function rotula(tabela) {
    var nomes = colunas(tabela);
    // tBodies, não querySelectorAll: a subtabela da linha de detalhe rotula
    // as próprias células, com os próprios nomes.
    Array.prototype.forEach.call(tabela.tBodies, function (tb) { Array.prototype.forEach.call(tb.rows, function (tr) {
      // A linha que abre o dia (trilha) cobre a tabela: não é célula de coluna.
      if (tr.classList.contains('ucam-table__grupo')) return;
      Array.prototype.forEach.call(tr.children, function (td, i) {
        if (nomes[i] && !td.hasAttribute('data-label')) td.setAttribute('data-label', nomes[i]);
      });
    }); });
    /* A LINHA DE TOTAIS também (11/12/2026, varredura de celular): sem
     * rótulo, o tfoot não tinha como virar cartão e passava da tela — o
     * total do dia nos Recebimentos ficava 444px para fora. O "Total" ocupa
     * várias colunas (colspan), então a coluna conta pelo colspan. */
    if (tabela.tFoot) Array.prototype.forEach.call(tabela.tFoot.rows, function (tr) {
      var col = 0;
      Array.prototype.forEach.call(tr.children, function (td) {
        if (nomes[col] && !td.hasAttribute('data-label') && td.tagName === 'TD') td.setAttribute('data-label', nomes[col]);
        col += td.colSpan || 1;
      });
    });
  }

  // O contêiner de rolagem mais próximo — é contra ele que o sticky mede.
  // clip não conta: recorta sem rolar.
  function rolo(el) {
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var o = getComputedStyle(p);
      if (/(auto|scroll|hidden)/.test(o.overflowY + ' ' + o.overflowX)) return p;
    }
    return null;
  }

  // Só entra na soma o que gruda no MESMO rolo da tabela: com o painel
  // rolando por dentro, a faixa fica fora dele e não empurra nada. E com o
  // invólucro rolando, ele é o rolo — o topo é zero (ver a folha).
  function topoGrudado(wrap) {
    var soma = 0;
    if (wrap.getAttribute('data-rola') !== 'sim') {
      var meu = rolo(wrap);
      Array.prototype.forEach.call(document.querySelectorAll('.ucam-appbar, .ucam-mobilebar, .ucam-viewbar'), function (el) {
        if (getComputedStyle(el).position === 'sticky' && rolo(el) === meu) soma += el.getBoundingClientRect().height;
      });
    }
    wrap.style.setProperty('--ucam-tabela-topo', soma + 'px');
  }

  function fixa(tabela, liga) {
    // rows, não querySelectorAll('tr'): só as fileiras DESTA tabela — a
    // subtabela da linha de detalhe não fixa coluna nenhuma.
    var linhas = tabela.rows;
    // Fileiras em que a primeira coluna já está ocupada por uma célula de
    // rowspan da fileira de cima: no cabeçalho em dois andares "Dia" cobre as
    // duas, e "Itaú" — primeira célula da segunda fileira — NÃO é a primeira
    // coluna. Fixá-lo o punha grudado em x=0 por cima de "Dia", com borda
    // própria: fio dobrado e rótulo sobreposto (Recebimentos, 08/10/2026).
    var cobertas = 0;
    Array.prototype.forEach.call(linhas, function (tr) {
      if (cobertas > 0) { cobertas--; return; }
      var celulas = tr.children;
      var sel = celulas[0] && (celulas[0].classList.contains('td--selecao') || celulas[0].classList.contains('th--selecao')) ? celulas[0] : null;
      var primeira = sel ? celulas[1] : celulas[0];
      if (sel) {
        sel.classList.toggle('ucam-col--fixa-inicio', liga);
        if (liga) sel.style.setProperty('--ucam-col-x', '0px'); else sel.style.removeProperty('--ucam-col-x');
      }
      if (primeira) {
        primeira.classList.toggle('ucam-col--fixa-inicio', liga);
        primeira.classList.toggle('ucam-col--borda-inicio', liga);
        if (liga) primeira.style.setProperty('--ucam-col-x', (sel ? sel.getBoundingClientRect().width : 0) + 'px');
        else primeira.style.removeProperty('--ucam-col-x');
      }
      var cobre = primeira || sel;
      cobertas = cobre ? (cobre.rowSpan || 1) - 1 : 0;
    });
  }

  function mede(wrap) {
    var tabela = wrap.querySelector('.ucam-table');
    if (!tabela) return;
    // Mede com o rolo LIGADO, senão a tabela que não cabe alarga o invólucro
    // e passa a caber. O modo empilhado não rola nem fixa nada.
    wrap.removeAttribute('data-rola');
    tabela.removeAttribute('data-apertada');
    var empilhada = getComputedStyle(tabela).display === 'block';
    var cabe = empilhada || wrap.scrollWidth <= wrap.clientWidth + 1;
    // Antes de rolar, o arranjo apertado: o apoio desce em todas as linhas.
    if (!cabe) {
      tabela.setAttribute('data-apertada', '');
      cabe = wrap.scrollWidth <= wrap.clientWidth + 1;
    }
    wrap.setAttribute('data-rola', cabe ? 'nao' : 'sim');
    fixa(tabela, !cabe && !empilhada);
    topoGrudado(wrap);
  }

  // A barra compacta em cima da tabela: o rótulo vai para o leitor de tela
  // e o campo herda o texto dele como placeholder, quando não tem um.
  function rotulosDaBarra() {
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-toolbar--compacta .ucam-field > .ucam-field__label'), function (label) {
      if (label.querySelector('.ucam-sr-only')) return;
      // Data fica com o rótulo À VISTA: o campo nasce preenchido, então não
      // há placeholder para dizer o que ele é — e De/Até empilhados no
      // telefone eram duas datas sem nome (Analytics, 28/09/2026).
      if (label.closest('.ucam-field--data')) return;
      var texto = (label.textContent || '').trim();
      var span = document.createElement('span');
      span.className = 'ucam-sr-only';
      span.textContent = texto;
      label.textContent = '';
      label.appendChild(span);
      var id = label.getAttribute('for');
      var campo = id && document.getElementById(id);
      if (campo && campo.tagName === 'INPUT' && !campo.getAttribute('placeholder')) campo.setAttribute('placeholder', texto);
    });
  }

  function tudo() {
    rotulosDaBarra();
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-table-wrap'), function (wrap) {
      var tabela = wrap.querySelector('.ucam-table');
      if (tabela) rotula(tabela);
      mede(wrap);
    });
  }

  /* A LINHA CLICÁVEL: o clique em qualquer ponto da linha que não seja um
   * controle segue o link da primeira célula de dado. Ctrl/Cmd/Shift ou o
   * botão do meio abrem em outra aba, como no próprio link. Texto
   * selecionado não navega: quem arrasta para copiar um CPF não quer sair
   * da tela. */
  var CONTROLE = 'a, button, input, select, textarea, label, summary, [role="button"], [role="menuitem"], .ucam-menu';
  function linkDaLinha(tr) {
    var celulas = Array.prototype.filter.call(tr.children, function (c) {
      return !c.classList.contains('td--selecao') && !c.classList.contains('th--selecao');
    });
    // O nome pode ser BOTÃO quando a linha abre uma gaveta na própria tela
    // (data-table.json, rowClickable): aí não há endereço para outra aba.
    // O TÍTULO DA LINHA primeiro, em qualquer coluna (28/10/2026): no
    // cadastro de bancos e de bolsas a primeira coluna é o código e o nome que
    // abre o registro vem na segunda. Sem título, o primeiro link da primeira.
    var titulo = tr.querySelector('a.td--pessoa__nome[href], button.td--pessoa__nome');
    if (titulo && !titulo.closest('.td--acoes, .ucam-menu')) return titulo;
    return celulas.length ? celulas[0].querySelector('a[href], button.td--pessoa__nome') : null;
  }
  function segueLinha(e) {
    if (!e.target.closest) return;
    var tr = e.target.closest('.ucam-table--linha-clicavel tbody tr');
    if (!tr || e.target.closest(CONTROLE)) return;
    var sel = window.getSelection && String(window.getSelection());
    if (sel) return;
    var link = linkDaLinha(tr);
    if (!link) return;
    if (link.tagName === 'BUTTON') { if (e.button === 0) link.click(); return; }
    if (e.button === 1 || e.ctrlKey || e.metaKey || e.shiftKey) {
      e.preventDefault();
      window.open(link.href, '_blank', 'noopener');
      return;
    }
    if (e.button === 0) link.click();
  }
  document.addEventListener('click', segueLinha);
  document.addEventListener('auxclick', segueLinha);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tudo); else tudo();
  // MEDE DE NOVO QUANDO A FONTE CHEGA. A primeira medida sai com a fonte de
  // reserva, mais estreita: a 768px os cursos cabiam nela (711px), a fonte
  // de verdade levava a tabela a 719, e o invólucro já marcado "não rola"
  // recortava 8px da última coluna sem barra nenhuma (28/09/2026).
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tudo);
  window.addEventListener('load', tudo);
  var agendado = null;
  window.addEventListener('resize', function () {
    clearTimeout(agendado);
    agendado = setTimeout(tudo, 80);
  });
  // Ocultar ou fixar coluna pelo menu muda a largura: mede de novo.
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.ucam-menu--coluna, .ucam-table__ocultas')) setTimeout(tudo, 0);
  });
})();
`.trim();

export const menuContaScript = `
(function () {
  // Um seletor para os TRÊS gatilhos de popover do shell: a conta, o lançador
  // de sistemas e o ramo da fileira de seções. Eram todos data-conta
  // quando a conta era o único popover que existia; o comportamento sempre foi
  // genérico — abrir, fechar com Esc, clicar fora, devolver o foco — e só o
  // nome do atributo dizia o contrário.
  var GATILHO = '[data-conta],[data-menu]';

  function menuDe(gatilho) {
    return document.getElementById(gatilho.getAttribute('aria-controls'));
  }

  function itens(menu) {
    // menuitemradio entra junto: o item que ESCOLHE (trocar de campus) anda
    // pelas mesmas setas do item que EXECUTA. Sem ele no seletor, o menu de
    // campus abria e o teclado nao alcancava opcao nenhuma.
    // Item escondido fica FORA: o "Remover ordenacao" do menu da coluna so
    // existe com a coluna ordenada, e focar um item com hidden falha em
    // silencio — a seta parava nele e o foco nao andava.
    return Array.prototype.slice.call(menu.querySelectorAll('[role="menuitem"],[role="menuitemradio"]'))
      .filter(function (el) { return !el.hidden; });
  }

  // O MENU DA COLUNA e fixo (ver .ucam-menu--coluna no build-css): o topo e a
  // esquerda saem do retangulo do gatilho, com a borda da janela como teto —
  // e abre para CIMA quando embaixo nao cabe, que e o caso da tabela colada
  // no pe da tela.
  // O MENU QUE CABE NA JANELA. O painel absoluto alinha pelo lado que o
  // markup escolheu (align do menu.json: fim por padrão). Quando esse lado o
  // joga para fora — o "⋮" no começo da linha num telefone abria em x=−58 —,
  // vira para o outro lado; se ainda assim não couber, desliza pelo que falta.
  // O deslize vai em "translate" e não em "transform", que é do surgimento.
  // Painel fixo (a lista do sino no telefone) já está preso à janela.
  // Fixo também é o MENU DA LINHA (.ucam-menu--fixo, 17/11/2026): o "⋮" da
  // coluna de ações mora no mesmo .ucam-table-wrap que rola e no cartão com
  // overflow clip, e o painel absoluto da última linha saía cortado com um
  // item só à vista. Alinha pelo FIM do gatilho, como o absoluto alinharia.
  function fixo(menu) {
    return menu.classList.contains('ucam-menu--coluna') || menu.classList.contains('ucam-menu--fixo');
  }

  function caber(menu) {
    if (fixo(menu)) return;
    if (!menu.hasAttribute('data-alinha')) menu.setAttribute('data-alinha', menu.classList.contains('ucam-menu--inicio') ? 'inicio' : 'fim');
    var inicio = menu.getAttribute('data-alinha') === 'inicio';
    menu.classList.toggle('ucam-menu--inicio', inicio);
    menu.style.translate = '';
    if (getComputedStyle(menu).position !== 'absolute') return;
    var larg = document.documentElement.clientWidth;
    // Mede SEM o surgimento: a animação começa em escala menor, e o retângulo
    // medido no meio dela subestimava o quanto o painel passava da borda.
    menu.style.animation = 'none';
    var r = menu.getBoundingClientRect();
    if (!inicio && r.left < 8) { menu.classList.add('ucam-menu--inicio'); r = menu.getBoundingClientRect(); }
    else if (inicio && r.right > larg - 8) { menu.classList.remove('ucam-menu--inicio'); r = menu.getBoundingClientRect(); }
    var dx = r.left < 8 ? 8 - r.left : (r.right > larg - 8 ? Math.max(larg - 8 - r.right, 8 - r.left) : 0);
    if (dx) menu.style.translate = Math.round(dx) + 'px 0';
    menu.style.animation = '';
  }

  function posicionar(gatilho, menu) {
    caber(menu);
    if (!fixo(menu)) return;
    var r = gatilho.getBoundingClientRect();
    var larg = menu.offsetWidth;
    var alt = menu.offsetHeight;
    var y = r.bottom + 4;
    if (y + alt > window.innerHeight - 8 && r.top - 4 - alt > 8) y = r.top - 4 - alt;
    var x0 = menu.classList.contains('ucam-menu--fixo') ? r.right - larg : r.left;
    var x = Math.max(8, Math.min(x0, window.innerWidth - larg - 8));
    menu.style.insetBlockStart = y + 'px';
    menu.style.insetInlineStart = x + 'px';
  }

  function fechar(gatilho, devolverFoco) {
    var menu = menuDe(gatilho);
    gatilho.setAttribute('aria-expanded', 'false');
    if (menu) menu.hidden = true;
    if (devolverFoco) gatilho.focus();
  }

  function abrir(gatilho) {
    var menu = menuDe(gatilho);
    gatilho.setAttribute('aria-expanded', 'true');
    if (!menu) return;
    menu.hidden = false;
    posicionar(gatilho, menu);
    var lista = itens(menu);
    // preventScroll: focar o primeiro item rola o contêiner quando o menu
    // nasce fora da área rolável (a tabela dentro do .ucam-table-wrap), e a
    // rolagem fecha o menu da coluna no mesmo clique que o abriu — medido no
    // catálogo do site em 13/09/2026. O menu fixo já está na janela; não há
    // o que rolar.
    if (lista.length) lista[0].focus({ preventScroll: true });
  }

  // Menu fixo nao acompanha a rolagem: fecha. Captura, porque quem rola
  // costuma ser o .ucam-table-wrap ou o main, e scroll nao borbulha.
  function fecharColunas() {
    Array.prototype.forEach.call(document.querySelectorAll(GATILHO + '[aria-expanded="true"]'), function (g) {
      var m = menuDe(g);
      if (m && fixo(m)) fechar(g, false);
    });
  }
  document.addEventListener('scroll', function (e) {
    if (e.target && e.target.closest && e.target.closest('.ucam-menu--coluna, .ucam-menu--fixo')) return;
    fecharColunas();
  }, true);
  window.addEventListener('resize', fecharColunas);

  function abertos(exceto) {
    return Array.prototype.slice
      .call(document.querySelectorAll(GATILHO + '[aria-expanded="true"]'))
      .filter(function (g) { return g !== exceto; });
  }

  document.addEventListener('click', function (e) {
    var gatilho = e.target.closest && e.target.closest(GATILHO);
    var ramo = e.target.closest && e.target.closest('[data-ramo]');

    // Um menu aberto por vez. Dois popovers abertos na mesma tela e o clique
    // fora deixa de ter significado unico.
    abertos(gatilho).forEach(function (g) {
      if (!e.target.closest('#' + g.getAttribute('aria-controls'))) fechar(g, false);
    });

    if (gatilho) {
      if (gatilho.getAttribute('aria-expanded') === 'true') fechar(gatilho, false);
      else abrir(gatilho);
      return;
    }

    // Os ramos do menu lateral. O estado mora no aria-expanded do botao e no
    // hidden da lista — sem classe de estado paralela, que e como um menu
    // acaba com o chevron apontando para um lado e a lista aberta para o
    // outro.
    if (ramo) {
      var sub = document.getElementById(ramo.getAttribute('aria-controls'));
      var aberto = ramo.getAttribute('aria-expanded') === 'true';
      ramo.setAttribute('aria-expanded', String(!aberto));
      if (sub) sub.hidden = aberto;
    }

    // RECOLHER a navegacao do modulo.
    //
    // O estado mora em DOIS lugares que precisam concordar: a classe no shell,
    // que governa a largura da coluna, e o aria-expanded do proprio botao, que
    // e o que o leitor de tela anuncia. Escrever so um dos dois foi como o
    // parque chegou a chevrons apontando para o lado errado.
    //
    // A escolha PERSISTE em localStorage: recolher a navegacao e uma preferencia
    // de quem trabalha na tela o dia inteiro, e refaze-la a cada carga anularia
    // o ganho. A gravacao vai em try porque em modo privado o acesso lanca.
    var recolher = e.target.closest && e.target.closest('[data-recolher]');
    if (recolher) {
      var shell = recolher.closest('.ucam-shell');
      if (!shell) return;
      var vaiRecolher = recolher.getAttribute('aria-expanded') === 'true';
      shell.classList.toggle('ucam-shell--nav-recolhida', vaiRecolher);
      recolher.setAttribute('aria-expanded', String(!vaiRecolher));
      try { localStorage.setItem('ucam-nav-recolhida', vaiRecolher ? '1' : '0'); } catch (err) {}
    }

    // O TEMA. As tres escolhas GRAVAM o data-theme: light, dark ou system.
    // Sem o atributo a tela e clara (ADR-065) — o claro e o padrao, e "como o
    // dispositivo" e uma escolha como as outras, que a folha de tokens le em
    // :root[data-theme="system"] dentro do prefers-color-scheme. O menu fica
    // aberto — quem escolhe ve a tela mudar atras dele e pode voltar atras
    // sem reabrir.
    var tema = e.target.closest && e.target.closest('[data-tema]');
    if (tema) {
      var v = tema.getAttribute('data-tema');
      document.documentElement.setAttribute('data-theme', v);
      try { localStorage.setItem('ucam-theme', v); } catch (err) {}
      marcarTema(v);
    }
  });

  function marcarTema(v) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tema]'), function (it) {
      it.setAttribute('aria-checked', String(it.getAttribute('data-tema') === v));
    });
  }
  // O que o head aplicou antes da pintura vira a marca do menu.
  marcarTema(document.documentElement.getAttribute('data-theme') || 'light');

  // Restaura a preferencia antes da primeira pintura que o usuario percebe.
  // Se falhar, a navegacao abre — o padrao aberto e o que ensina onde estao os
  // destinos a quem chega pela primeira vez.
  try {
    if (localStorage.getItem('ucam-nav-recolhida') === '1') {
      var alvo = document.querySelector('[data-recolher]');
      var raiz = alvo && alvo.closest('.ucam-shell');
      if (raiz) {
        raiz.classList.add('ucam-shell--nav-recolhida');
        alvo.setAttribute('aria-expanded', 'false');
      }
    }
  } catch (err) {}

  document.addEventListener('keydown', function (e) {
    var gatilho = e.target.closest && e.target.closest(GATILHO);

    // Baixo abre JA no primeiro item — o atalho que todo menu de aplicacao tem.
    if (gatilho && e.key === 'ArrowDown') {
      e.preventDefault();
      abrir(gatilho);
      return;
    }

    var menu = e.target.closest && e.target.closest('[role="menu"]');
    if (!menu) return;
    var dono = document.querySelector('[data-conta][aria-controls="' + menu.id + '"],[data-menu][aria-controls="' + menu.id + '"]');
    if (!dono) return;

    var lista = itens(menu);
    var i = lista.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); fechar(dono, true); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || (menu.classList.contains('ucam-menu--apps') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))) {
      // No painel de apps (grade de 3) as setas andam na grade.
      var grade = menu.classList.contains('ucam-menu--apps');
      var passo = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : (e.key === 'ArrowDown' ? 1 : -1) * (grade ? 3 : 1);
      e.preventDefault();
      lista[(i + passo + lista.length * 3) % lista.length].focus();
    }
    else if (e.key === 'Tab') fechar(dono, false);
  });
})();
`.trim();

/**
 * A COR DO AVATAR em tempo de execução (ADR-062). A conta é a de
 * lib/avatar-cor.mjs — a mistura dos códigos das iniciais, de 1 a 8 —, e
 * existe aqui porque as linhas de tabela e de lista são montadas por script:
 * o avatar que nasce depois do carregamento não passou pelo gerador. Fica de
 * fora o que já tem cor por outro motivo: o --marca, o de foto e o da conta,
 * sobre a faixa.
 */
export const avatarScript = `
(function () {
  function pinta(el) {
    if (el.hasAttribute('data-cor') || el.classList.contains('ucam-avatar--marca')) return;
    if (el.querySelector('img') || el.closest('.ucam-appbar, .ucam-mobilebar, .ucam-nav__conta')) return;
    var t = (el.textContent || '').trim().toUpperCase();
    if (!t || t.length > 4) return;
    var h = 0;
    for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 2654435761) >>> 0;
    el.setAttribute('data-cor', String(((h >>> 16) % 8) + 1));
  }
  function todos(raiz) {
    Array.prototype.forEach.call(raiz.querySelectorAll('.ucam-avatar'), pinta);
  }
  todos(document);
  if (!('MutationObserver' in window)) return;
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      Array.prototype.forEach.call(m.addedNodes, function (n) {
        if (n.nodeType !== 1) return;
        if (n.classList.contains('ucam-avatar')) pinta(n);
        todos(n);
      });
    });
  }).observe(document.body, { childList: true, subtree: true });
})();
`;

/**
 * O CONTADOR do textarea (contrato textarea, parte contador): 'n de m
 * caracteres' num <span data-contador> que está no aria-describedby do campo.
 * Quem ouve recebe o limite antes de escrever; quem vê, o restante a cada tecla.
 */
export const contadorScript = `
(function () {
  document.addEventListener('input', function (e) {
    var campo = e.target;
    if (!campo.matches || !campo.matches('textarea[maxlength][aria-describedby]')) return;
    var ids = campo.getAttribute('aria-describedby').split(' ');
    var alvo = null;
    for (var i = 0; i < ids.length && !alvo; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.hasAttribute('data-contador')) alvo = el;
    }
    if (!alvo) return;
    alvo.textContent = campo.value.length + ' de ' + campo.getAttribute('maxlength') + ' caracteres';
  });
})();
`;

/**
 * RECOLHER SEM PULAR (14/10/2026: "quando se collapsa algo, ele não dê um
 * flickering na tela e pule pra outro lugar; deixe sempre o collapse abrir e
 * fechar sem se mover").
 *
 * O que fazia pular, medido por CDP: com a página rolada até o fim, fechar uma
 * seção encolhe o documento, o navegador puxa a rolagem para caber, e o gatilho
 * que a pessoa acabou de clicar sai do lugar (grade do Portal a 1280: de 286px
 * para 680px; a 390, mais de 1.400px). Também uma seção que fecha ACIMA do
 * gatilho, e a contagem que muda de largura, empurravam o botão 16px.
 *
 * A regra é uma só: o gatilho fica onde estava. Antes do clique mede-se a
 * posição dele na tela; depois que o comportamento da peça abriu ou fechou, e
 * ANTES do próximo quadro (requestAnimationFrame), a rolagem é corrigida pela
 * diferença. Quando o conteúdo ficou curto demais para a rolagem ficar onde
 * estava, a folga que falta entra como padding no fim do rolo, e vai embora
 * sozinha à medida que a pessoa rola de volta para cima. Escuta na fase de
 * captura: corre antes de qualquer outro script, e não depende da ordem deles.
 */
export const semPularScript = `
(function () {
  var GATILHOS = [
    '.ucam-section__gatilho[aria-controls]',
    '[data-recolher-todas]',
    '[data-ramo]',
    '.ucam-table__expansor[aria-controls]',
    '[data-mostrar-todos]',
    '[data-recolhe]',
    'summary',
  ].join(', ');

  function rolo(el) {
    for (var a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      var oy = getComputedStyle(a).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && a.scrollHeight > a.clientHeight) return a;
    }
    return document.scrollingElement || document.documentElement;
  }

  var folgas = [];
  function folgaDe(r) {
    for (var i = 0; i < folgas.length; i++) if (folgas[i].r === r) return folgas[i];
    return null;
  }
  function alvoDaFolga(r) { return r === document.scrollingElement ? document.documentElement : r; }
  function poeFolga(r, px) {
    var f = folgaDe(r);
    var el = alvoDaFolga(r);
    if (!f) {
      f = { r: r, el: el, original: el.style.paddingBottom, base: parseFloat(getComputedStyle(el).paddingBottom) || 0, px: 0 };
      folgas.push(f);
    }
    f.px = Math.max(0, px);
    if (f.px <= 0.5) {
      el.style.paddingBottom = f.original;
      folgas.splice(folgas.indexOf(f), 1);
    } else {
      el.style.paddingBottom = (f.base + f.px) + 'px';
    }
  }
  // A folga só existe para a rolagem não ser puxada; quem rola para cima não
  // precisa mais dela, e ela encolhe junto até sumir.
  function apara(r) {
    var f = folgaDe(r);
    if (!f) return;
    var fundo = r.scrollTop + r.clientHeight;
    var semFolga = r.scrollHeight - f.px;
    poeFolga(r, Math.min(f.px, fundo - semFolga));
  }
  document.addEventListener('scroll', function (e) {
    var r = e.target === document ? (document.scrollingElement || document.documentElement) : e.target;
    if (folgas.length) apara(r);
  }, true);

  document.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest(GATILHOS);
    if (!g || g.getClientRects().length === 0) return;
    var r = rolo(g);
    var antes = g.getBoundingClientRect().top;
    requestAnimationFrame(function () {
      if (!g.isConnected || g.getClientRects().length === 0) return;
      var delta = g.getBoundingClientRect().top - antes;
      if (Math.abs(delta) < 0.5) return;
      var quer = r.scrollTop + delta;
      var max = r.scrollHeight - r.clientHeight;
      if (quer > max) poeFolga(r, (folgaDe(r) ? folgaDe(r).px : 0) + (quer - max));
      r.scrollTop = quer;
      // A folga pode engolir uma margem que vazava pelo fim (a do body, 40px
      // nas telas): o que ainda faltar entra numa segunda medida.
      var falta = quer - r.scrollTop;
      if (falta > 0.5) { poeFolga(r, (folgaDe(r) ? folgaDe(r).px : 0) + falta); r.scrollTop = quer; }
    });
  }, true);
})();
`.trim();

/* A ESPERA DE UMA REGIÃO QUE JÁ ESTÁ NA TELA (01/12/2026; skeleton.json e
 * spinner.json, "o que está esperando?"). Filtro, página, ordenação e
 * Atualizar trocam um conteúdo que a pessoa está lendo: esqueleto faria a tela
 * piscar. O conteúdo antigo fica, e
 *   - aria-busy entra NA HORA na região (e no botão que disparou, que vira
 *     aria-disabled: o clique duplo é barrado antes de qualquer desenho);
 *   - o Spinner só aparece se a espera passar de 300ms, ao lado do título da
 *     região, e uma vez visível fica pelo menos 500ms — piscar incomoda mais
 *     do que esperar.
 *
 *   window.ucamEspera(regiao, trabalho, { gatilho, titulo }) → Promise
 *
 * trabalho é uma Promise ou uma função que devolve uma. O título é, nesta
 * ordem: opcoes.titulo, o primeiro título de cartão/seção/h2/h3 dentro da
 * região, o h1 da barra da tela. Sem título, o giro vai no próprio gatilho.
 * Quem anuncia o RESULTADO ("12 requerimentos") é quem chamou — o giro é
 * decorativo, e "Carregando" não é dito. */
export const esperaScript = `
(function () {
  var ATRASO = 300, MINIMO = 500;
  var NS = 'http://www.w3.org/2000/svg';

  function titulo(regiao, opcoes) {
    if (opcoes.titulo) return opcoes.titulo;
    var dentro = regiao.querySelector('.ucam-card__title, .ucam-section-bar__titulo, h2, h3');
    if (dentro) return dentro;
    var tela = regiao.closest('.ucam-content, .ucam-main') || document;
    return tela.querySelector('.ucam-viewbar__titulo');
  }
  window.ucamGiro = function () {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'ic ucam-spinner ucam-espera');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#i-loaderCircle');
    s.appendChild(u);
    return s;
  };

  window.ucamEspera = function (regiao, trabalho, opcoes) {
    opcoes = opcoes || {};
    if (regiao._ucamEspera) return regiao._ucamEspera;
    var gatilho = opcoes.gatilho || null;
    regiao.setAttribute('aria-busy', 'true');
    if (gatilho) { gatilho.setAttribute('aria-busy', 'true'); gatilho.setAttribute('aria-disabled', 'true'); }
    var giro = null, desde = 0;
    var relogio = setTimeout(function () {
      var t = titulo(regiao, opcoes);
      giro = window.ucamGiro();
      if (t) t.after(giro); else if (gatilho) gatilho.prepend(giro);
      desde = Date.now();
    }, ATRASO);
    function fim() {
      clearTimeout(relogio);
      var resta = giro ? Math.max(0, MINIMO - (Date.now() - desde)) : 0;
      return new Promise(function (ok) {
        setTimeout(function () {
          if (giro) giro.remove();
          regiao.removeAttribute('aria-busy');
          if (gatilho) { gatilho.removeAttribute('aria-busy'); gatilho.removeAttribute('aria-disabled'); }
          regiao._ucamEspera = null;
          ok();
        }, resta);
      });
    }
    var p;
    try { p = Promise.resolve(typeof trabalho === 'function' ? trabalho() : trabalho); }
    catch (e) { p = Promise.reject(e); }
    regiao._ucamEspera = p.then(
      function (v) { return fim().then(function () { return v; }); },
      function (e) { return fim().then(function () { throw e; }); }
    );
    return regiao._ucamEspera;
  };
})();
`.trim();

/* OS TRÊS ESTADOS DA LISTAGEM (leva 3 da equalização, item 4, 22/10/2026).
 * Das 86 telas, nenhuma mostrava carregando nem erro, e só o vazio de filtro
 * existia (escondido, data-filtra-vazio). Em vez de uma tela por estado, toda
 * tabela de listagem responde a ?estado=:
 *   carregando — o cabeçalho real fica; o corpo vira cinco linhas de skeleton
 *                na altura da linha de verdade, e a tabela fica aria-busy;
 *   vazio      — "Nenhum setor ainda", com o substantivo tirado do vazio de
 *                filtro da mesma tela, e a ação de criar da barra copiada;
 *   erro       — "Não foi possível carregar a lista" e Tentar de novo.
 * Só a tela de referência: na aplicação quem decide o estado é o dado. */
export const estadosDaListaScript = `
(function () {
  // ATUALIZAR (01/12/2026). O botão da barra trocava a lista em silêncio e só
  // dizia "atualizada" no toast. Agora é o caso de região que já está na tela:
  // as linhas ficam, a região entra em aria-busy e o giro aparece ao lado do
  // título se a resposta demorar (window.ucamEspera). A espera de 900ms é a
  // do fixture; no app é a requisição.
  Array.prototype.forEach.call(document.querySelectorAll('.ucam-viewbar__acoes [data-toast]'), function (b) {
    if (!/#i-refreshCw/.test(b.innerHTML) || !window.ucamEspera) return;
    var texto = b.getAttribute('data-toast');
    b.removeAttribute('data-toast');
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-disabled') === 'true') return;
      var tela = b.closest('.ucam-content, .ucam-main') || document;
      var regiao = tela.querySelector('.ucam-corpo') || tela;
      window.ucamEspera(regiao, new Promise(function (ok) { setTimeout(ok, 900); }), { gatilho: b }).then(function () {
        var agora = new Date();
        var hora = agora.getHours() + ':' + String(agora.getMinutes()).padStart(2, '0');
        var frase = texto.replace(/\\d{1,2}:\\d{2}/, hora);
        if (window.ucamToast) window.ucamToast(frase, b.getAttribute('data-toast-tom'));
        var viva = (b.closest('.ucam-shell') || document).querySelector('[data-anuncio]');
        if (viva) { viva.textContent = ''; setTimeout(function () { viva.textContent = frase; }, 60); }
      });
    });
  });

  var estado = new URLSearchParams(location.search).get('estado');
  // ?estado=atualizando: o retrato do meio da espera, parado. Linhas antigas
  // no lugar, aria-busy na tabela e o giro ao lado do título — nunca esqueleto.
  if (estado === 'atualizando') {
    Array.prototype.forEach.call(document.querySelectorAll('.ucam-table-wrap'), function (wrap) {
      var tabela = wrap.querySelector('table.ucam-table');
      if (!tabela || wrap.closest('[hidden], .ucam-table__detalhe')) return;
      tabela.setAttribute('aria-busy', 'true');
    });
    var h1 = document.querySelector('.ucam-viewbar__titulo');
    if (h1 && window.ucamGiro) h1.after(window.ucamGiro());
    return;
  }
  if (['carregando', 'vazio', 'erro'].indexOf(estado) < 0) return;
  var NS = 'http://www.w3.org/2000/svg';

  function icone(nome) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'ic');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#i-' + nome);
    s.appendChild(u);
    return s;
  }
  function p(classe, texto) {
    var el = document.createElement('p');
    el.className = classe;
    el.textContent = texto;
    return el;
  }
  // "Nenhum setor encontrado" vira "Nenhum setor ainda"; "Nenhuma natureza
  // encontrada", "Nenhuma natureza ainda". Sem vazio de filtro, o genérico.
  function titulo(escopo) {
    var t = escopo.querySelector('[data-filtra-vazio] .ucam-empty__title')
      || document.querySelector('[data-filtra-vazio] .ucam-empty__title');
    var m = t && /^(Nenhum[a]?\\s+[^\\s]+(?:\\s+de\\s+[^\\s]+)?)\\s/.exec(t.textContent.trim());
    return m ? m[1] + ' ainda' : 'Nenhum registro ainda';
  }
  function criar(escopo) {
    var b = escopo.querySelector('.ucam-viewbar__acoes .ucam-btn--primary')
      || document.querySelector('.ucam-viewbar__acoes .ucam-btn--primary');
    return b && /#i-plus/.test(b.innerHTML) ? b : null;
  }
  // "1–12 de 12" sob uma lista que não chegou contradiz o estado.
  function escondePaginacao(wrap) {
    Array.prototype.forEach.call(wrap.parentElement.children, function (irmao) {
      if (irmao.classList.contains('ucam-pagination')) irmao.hidden = true;
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('.ucam-table-wrap'), function (wrap) {
    var tabela = wrap.querySelector('table.ucam-table');
    if (!tabela || !tabela.tBodies.length || wrap.closest('[hidden], .ucam-table__detalhe')) return;
    var corpo = tabela.tBodies[0];
    var escopo = wrap.closest('section, .ucam-corpo, main') || document;

    if (estado === 'carregando') {
      var primeira = corpo.rows[0];
      var colunas = primeira ? primeira.cells.length : (tabela.tHead ? tabela.tHead.rows[tabela.tHead.rows.length - 1].cells.length : 1);
      var falso = document.createElement('tbody');
      falso.className = 'ucam-table__carregando';
      falso.setAttribute('aria-hidden', 'true');
      for (var r = 0; r < 5; r++) {
        var tr = document.createElement('tr');
        for (var c = 0; c < colunas; c++) {
          var td = document.createElement('td');
          var cel = primeira && primeira.cells[c];
          if (cel && /td--selecao|td--acoes/.test(cel.className)) td.className = cel.className.match(/td--selecao|td--acoes/)[0];
          else { var s = document.createElement('span'); s.className = 'ucam-skeleton'; td.appendChild(s); }
          tr.appendChild(td);
        }
        falso.appendChild(tr);
      }
      corpo.hidden = true;
      tabela.insertBefore(falso, corpo);
      escondePaginacao(wrap);
      tabela.setAttribute('aria-busy', 'true');
      var aviso = p('ucam-sr-only', 'Carregando a lista.');
      aviso.setAttribute('role', 'status');
      wrap.appendChild(aviso);
      return;
    }

    var caixa = document.createElement('div');
    caixa.className = 'ucam-empty';
    if (estado === 'vazio') {
      // No app a lista passa de "Carregando" para vazia: sem status, quem não
      // vê ouve o carregando e nunca o fim (WCAG 4.1.3; achado da sonda
      // estados, 17/11/2026). O erro já sai como alert.
      caixa.setAttribute('role', 'status');
      caixa.appendChild(icone('inbox'));
      caixa.appendChild(p('ucam-empty__title', titulo(escopo)));
      var acao = criar(escopo);
      caixa.appendChild(p('ucam-empty__description', acao
        ? 'Use ' + acao.textContent.trim() + ' para cadastrar o primeiro.'
        : 'Os registros aparecem aqui assim que chegarem.'));
      // Secundário: o primário da barra continua sendo o único da tela (ADR-023).
      if (acao) {
        var copia = acao.cloneNode(true);
        copia.className = copia.className.replace('ucam-btn--primary', 'ucam-btn--secondary');
        caixa.appendChild(copia);
      }
    } else {
      caixa.setAttribute('role', 'alert');
      caixa.appendChild(icone('circleAlert'));
      caixa.appendChild(p('ucam-empty__title', 'Não foi possível carregar a lista'));
      caixa.appendChild(p('ucam-empty__description', 'A conexão com o servidor falhou. O que já estava salvo não se perdeu.'));
      var deNovo = document.createElement('button');
      deNovo.type = 'button';
      deNovo.className = 'ucam-btn ucam-btn--secondary';
      deNovo.appendChild(icone('refreshCw'));
      deNovo.appendChild(document.createTextNode(' Tentar de novo'));
      deNovo.addEventListener('click', function () {
        var u = new URL(location.href);
        u.searchParams.delete('estado');
        location.href = u.href;
      });
      caixa.appendChild(deNovo);
    }
    tabela.hidden = true;
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-filtra-vazio]'), function (v) { v.hidden = true; });
    escondePaginacao(wrap);
    wrap.appendChild(caixa);
  });
})();
`.trim();

/* AVISO ANTES DE A SESSÃO TERMINAR (fluxo 9 da leva 3, 22/10/2026; WCAG 2.2.1).
 * Nenhum sistema avisa hoje: a pessoa cai em portal/sessao-encerrada e perde o
 * que não salvou. Dois minutos antes do fim, um alertdialog em qualquer tela:
 * "Sua sessão vai terminar", contagem, primário Continuar conectado e fantasma
 * Sair agora. Continuar devolve o foco a onde estava. A contagem é dita ao
 * abrir e de novo aos 30 s, nunca a cada segundo. Se o tempo acaba com o
 * diálogo aberto, a tela vai para a sessão encerrada; com formulário em
 * edição, o aviso de lá oferece o rascunho de volta (?rascunho=).
 *
 * Só a tela de referência, por ?sessao=expirando: se a sessão pode ser
 * renovada sem senha, e por quanto tempo, é regra aberta (portal/sessao-encerrada). */
export const sessaoScript = `
(function () {
  var q = new URLSearchParams(location.search);
  var NS = 'http://www.w3.org/2000/svg';
  function icone(nome) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#i-' + nome);
    s.appendChild(u); return s;
  }

  // A volta do rascunho, do lado da sessão encerrada.
  var rascunho = q.get('rascunho');
  if (rascunho && document.querySelector('.ucam-login')) {
    var miolo = document.querySelector('.ucam-login__miolo');
    var entrar = miolo && miolo.querySelector('.ucam-btn--primary');
    if (entrar) {
      var aviso = document.createElement('div');
      aviso.className = 'ucam-alert ucam-alert--info';
      aviso.setAttribute('role', 'status');
      aviso.appendChild(icone('info'));
      var corpo = document.createElement('div');
      corpo.className = 'ucam-alert__corpo';
      var t = document.createElement('strong');
      t.textContent = 'Guardamos o que você estava preenchendo em ' + rascunho + '.';
      corpo.appendChild(t);
      corpo.appendChild(document.createTextNode(' Ao entrar de novo, ele volta para o formulário. Senha e arquivos anexados não são guardados.'));
      aviso.appendChild(corpo);
      entrar.parentNode.insertBefore(aviso, entrar);
    }
    return;
  }

  if (q.get('sessao') !== 'expirando') return;
  var TOTAL = 120;
  var resta = TOTAL;
  var volta = document.activeElement;

  var dlg = document.createElement('dialog');
  dlg.className = 'ucam-dialog';
  dlg.setAttribute('role', 'alertdialog');
  dlg.setAttribute('aria-labelledby', 'sessao-t');
  dlg.setAttribute('aria-describedby', 'sessao-d');
  dlg.innerHTML =
    '<div class="ucam-dialog__form"><div class="ucam-dialog__header"><h2 class="ucam-dialog__title" id="sessao-t">Sua sessão vai terminar</h2></div>' +
    '<div class="ucam-dialog__body"><p id="sessao-d">Por segurança, a sessão termina depois de 20 minutos sem uso. Termina em <strong data-relogio aria-hidden="true">2:00</strong><span class="ucam-sr-only">2 minutos</span>. O que você não salvou se perde.</p>' +
    '<p class="ucam-sr-only" role="status" data-anuncio></p></div>' +
    '<div class="ucam-dialog__footer"><button class="ucam-btn ucam-btn--ghost" type="button" data-sair>Sair agora</button>' +
    '<button class="ucam-btn ucam-btn--primary" type="button" data-continuar>Continuar conectado</button></div></div>';
  (document.querySelector('.ucam') || document.body).appendChild(dlg);

  var relogio = dlg.querySelector('[data-relogio]');
  var anuncio = dlg.querySelector('[data-anuncio]');
  function encerra(u) { clearInterval(tic); location.href = u; }
  function paraEncerrada() {
    // O formulário em edição vira rascunho; o nome vem do título da tela.
    var form = document.querySelector('.ucam-corpo form, form.ucam-form, .ucam-form-grid');
    var titulo = document.querySelector('.ucam-viewbar__titulo, h1, h2');
    var alvo = 'portal-sessao-encerrada.html';
    if (form && titulo) alvo += '?rascunho=' + encodeURIComponent(titulo.textContent.trim());
    encerra(alvo);
  }
  var tic = setInterval(function () {
    resta--;
    relogio.textContent = Math.floor(resta / 60) + ':' + (resta % 60 < 10 ? '0' : '') + (resta % 60);
    if (resta === 30) anuncio.textContent = 'Faltam 30 segundos para a sessão terminar.';
    if (resta <= 0) paraEncerrada();
  }, 1000);

  dlg.querySelector('[data-continuar]').addEventListener('click', function () {
    clearInterval(tic);
    dlg.close();
    dlg.remove();
    if (volta && volta.focus && volta !== document.body) volta.focus();
    if (window.ucamToast) window.ucamToast('Sessão renovada por mais 20 minutos.');
  });
  dlg.querySelector('[data-sair]').addEventListener('click', function () { encerra('portal-login.html'); });
  // Esc não é Continuar nem Sair: o aviso fica até a pessoa escolher.
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); });
  dlg.showModal();
  dlg.querySelector('[data-continuar]').focus();
})();
`.trim();

/* O FOCO NÃO FICA ENCOBERTO (WCAG 2.4.11; sonda foco, 17/11/2026).
 *
 * O navegador rola até o controle que recebeu foco, mas não sabe das barras
 * grudadas: no Vestibular, percorrer o mapa de questões com Tab deixava o
 * botão focado inteiro DEBAIXO da barra da prova (botão em 156–193px, barra
 * cobrindo 84–200), e numa ficha a área de texto ia parar sob o rodapé fixo.
 * A cada foco, mede o que cobre o controle — elemento fixed ou sticky que não
 * o contém — e rola o rolo dele o bastante para deixá-lo à vista, com 8px de
 * folga. Em cima e embaixo; nada a fazer quando nada cobre.
 *
 * Não usa scroll-padding fixo porque a altura das barras muda com a escala,
 * com a janela e com a quebra da meta (ver viewbarScript), e cada arranjo rola
 * um rolo diferente (documento no topo, painel no lateral). */
export const focoVisivelScript = `
(function () {
  var FOLGA = 8;
  function grudado(el) {
    var p = getComputedStyle(el).position;
    return p === 'fixed' || p === 'sticky';
  }
  function rolo(el) {
    for (var a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      var o = getComputedStyle(a).overflowY;
      if ((o === 'auto' || o === 'scroll') && a.scrollHeight > a.clientHeight) return a;
    }
    return null;
  }
  function quemCobre(el, x, y) {
    var h = document.elementFromPoint(x, y);
    if (!h || el === h || el.contains(h) || h.contains(el)) return null;
    for (var a = h; a && a !== document.body; a = a.parentElement) {
      if (a.contains(el)) return null;
      if (grudado(a)) return a;
    }
    return null;
  }
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!el || !el.getBoundingClientRect || el.closest('dialog, .ucam-drawer, [role=menu], [role=listbox], .ucam-busca')) return;
    // Depois do rolo do próprio navegador.
    requestAnimationFrame(function () {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return;
      var x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
      var delta = 0;
      var cima = quemCobre(el, x, Math.max(r.top + 1, 0));
      if (cima) delta = r.top - cima.getBoundingClientRect().bottom - FOLGA;
      else {
        var baixo = quemCobre(el, x, Math.min(r.bottom - 1, innerHeight - 1));
        if (baixo) delta = r.bottom - baixo.getBoundingClientRect().top + FOLGA;
      }
      if (!delta) return;
      var c = rolo(el);
      if (c) c.scrollTop += delta; else window.scrollBy(0, delta);
    });
  });
})();
`.trim();
