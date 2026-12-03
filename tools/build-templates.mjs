// Gera uma página autônoma por template, em docs/t/.
//
// Serve a dois propósitos:
//   1. o "abrir em nova aba" da moldura de dispositivo — a tela em tamanho
//      real, sem o cromo da documentação;
//   2. mandar o link para alguém que não vai navegar no site inteiro.
//
// A tela é montada com o dist/css/ucam.css real, igual ao preview embutido.
//
//   node tools/build-templates.mjs

import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconCss } from './lib/icon-css.mjs';
// ADR-011: o <select> nativo saiu. Nas telas autônomas ele vira gatilho +
// listbox estilizado — ver o cabeçalho de lib/select-listbox.mjs.
import { listboxSelects, listboxScript } from './lib/select-listbox.mjs';
import { fontFaceCss } from './lib/fonts-css.mjs';
import { corDosAvatares } from './lib/avatar-cor.mjs';
// O shell vem de um lugar só. Ver o cabeçalho de lib/shell.mjs para o porquê.
import {
  renderShell,
  shellDaTela,
  indiceDeDestinos,
  atalhoBuscaScript,
  buscaGlobalScript,
  menuContaScript,
  estadoScript,
  descricaoScript,
  viewbarScript,
  linhaDoTempoScript,
  abasScript,
  filtroScript,
  grupoMenuScript,
  confirmaScript,
  dialogoScript,
  gavetaScript,
  inboxScript,
  tabelaScript,
  roloScript,
  toastScript,
  esperaScript,
  semPularScript,
  copiarScript,
  motivoScript,
  dataScript,
  intervaloScript,
  calendarioScript,
  popoverScript,
  sliderScript,
  mascaraScript,
  periodoScript,
  diaScript,
  criadoScript,
  filtrosLevaScript,
  estadosDaListaScript,
  gruposPaginaScript,
  sessaoScript,
  navScript,
  contadorScript,
  avatarScript,
  focoVisivelScript,
} from './lib/shell.mjs';
// A prova de mentira do Vestibular: fixture, fora de shell.mjs e do ucam-comportamento.js (ADR-057).
import { provaScript } from './lib/prova-referencia.mjs';
import { graficoScript } from './lib/grafico.mjs';
import { lerGuias } from './lib/guias.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Dois destinos, um gerador. docs/t/ é o "abrir em nova aba" do site
// estático; site/src/assets/t/ é o que o <iframe> do Analog carrega — a raiz
// pública do site é src/assets, então '../fonts' resolve nos dois lugares.
// O HTML é o mesmo nos dois, com UMA diferença: o link "Ver documentação" de
// volta para a página da tela. Os dois sites roteiam de formas diferentes —
// docs/ é uma SPA de hash, o site do Analog tem rota de verdade — e um href
// escrito para um dava 404 no outro. Cada destino traz a sua função.
const DESTINOS = [
  { dir: join(ROOT, 'docs', 't'), doc: (p, t) => `../index.html#/templates/${p.id}/${t.id}` },
  { dir: join(ROOT, 'site', 'src', 'assets', 't'), doc: (p, t) => `../telas/${p.id}/${t.id}` },
];

for (const f of ['dist/tokens/ucam-tokens.css', 'dist/css/ucam.css', 'dist/icons/sprite.svg']) {
  if (!existsSync(join(ROOT, f))) {
    console.error(`✗ ${f} não existe. Rode: pnpm run tokens && pnpm run icons && pnpm run css`);
    process.exit(1);
  }
}

const tokensCss = readFileSync(join(ROOT, 'dist/tokens/ucam-tokens.css'), 'utf8').replace(/@import[^;]+;/g, '');
const ucamCss = readFileSync(join(ROOT, 'dist/css/ucam.css'), 'utf8').replace(/@import[^;]+;/g, '');
const sprite = readFileSync(join(ROOT, 'dist/icons/sprite.svg'), 'utf8');
const projetos = JSON.parse(readFileSync(join(ROOT, 'spec/templates.json'), 'utf8')).projetos;

/* A BARRA DE ROLAGEM DO QUADRO (28/09/2026). No modo embutido a barra do
 * documento some (scrollbar-width:none) e esta toma o lugar dela: SOBREPOSTA,
 * como a do macOS, porque uma barra nativa `thin` ainda reserva ~11px de
 * calha no Chrome de desktop — a faixa da marca pararia antes da borda, ou a
 * tela saltaria 11px se a barra só existisse no hover. O polegar é o mesmo
 * do DS em .ucam-table-wrap: pílula, border-default em repouso, border-strong
 * sob o ponteiro. Aparece com o ponteiro no quadro ou enquanto rola (roda,
 * teclado), some sozinha 900ms depois. Arrastar o polegar e clicar na trilha
 * funcionam; aria-hidden porque a rolagem de verdade continua sendo a do
 * documento, que leitor de tela e teclado já alcançam. */
const barraDoQuadroScript = `(function(){
var h=document.documentElement;if(!h.classList.contains('embed'))return;
var se=document.scrollingElement,r=document.createElement('div'),p=document.createElement('div'),t;
r.className='embed-rolo';r.setAttribute('aria-hidden','true');p.className='embed-rolo__polegar';
r.appendChild(p);document.body.appendChild(r);
function mede(){var vh=innerHeight,sh=se.scrollHeight;r.hidden=sh<=vh+1;if(r.hidden)return;
var alt=Math.max(32,vh*vh/sh);p.style.height=alt+'px';p.style.transform='translateY('+(se.scrollTop/(sh-vh))*(vh-alt)+'px)';}
function vai(y){se.scrollTo({top:y,behavior:'instant'});}
addEventListener('scroll',function(){mede();r.classList.add('ativo');clearTimeout(t);
t=setTimeout(function(){r.classList.remove('ativo');},900);},{passive:true});
addEventListener('resize',mede);new ResizeObserver(mede).observe(document.body);
p.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();p.setPointerCapture(e.pointerId);
var y0=e.clientY,s0=se.scrollTop;r.classList.add('arrasto');
function mv(ev){var vh=innerHeight,sh=se.scrollHeight;vai(s0+(ev.clientY-y0)*(sh-vh)/(vh-p.offsetHeight));}
function up(){p.removeEventListener('pointermove',mv);r.classList.remove('arrasto');}
p.addEventListener('pointermove',mv);p.addEventListener('pointerup',up,{once:true});p.addEventListener('pointercancel',up,{once:true});});
r.addEventListener('pointerdown',function(e){if(e.target!==r)return;
var cima=e.clientY<p.getBoundingClientRect().top;vai(se.scrollTop+(cima?-1:1)*innerHeight*0.9);});
mede();})();`;

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* As duas chaves de consulta (?embed=1 e ?tema=) são estado da MOLDURA que
 * hospeda a tela, não da tela. Navegando de uma irmã para outra elas se
 * perderiam no primeiro clique: dentro do quadro da documentação, a segunda
 * tela reapareceria clara e com a barra de contexto que a primeira escondia —
 * um pisca de tema a cada item de menu. Repassar a consulta é o que torna a
 * navegação dentro da moldura indistinguível de navegar no sistema.
 *
 * Só irmãs: href relativo, terminando em .html, sem consulta própria. Link
 * externo ou âncora não herda nada. */
const propagaConsultaScript = `
(function () {
  var busca = location.search;
  if (!busca) return;
  // A âncora fica DEPOIS da consulta: "Manual de uso" leva a manual.html#tela-x,
  // e sem isto o manual abria fora do tema e da moldura de quem o chamou.
  var alvos = document.querySelectorAll('a[href*=".html"]');
  for (var i = 0; i < alvos.length; i++) {
    var h = alvos[i].getAttribute('href');
    if (!h || h.charAt(0) === '#' || h.indexOf('?') > -1 || /^[a-z]+:/i.test(h)) continue;
    var k = h.indexOf('#'), base = k < 0 ? h : h.slice(0, k);
    if (!/\\.html$/.test(base)) continue;
    alvos[i].setAttribute('href', base + busca + (k < 0 ? '' : h.slice(k)));
  }
})();
`.trim();

// O índice de destinos vem de lib/shell.mjs — ver o cabeçalho de
// indiceDeDestinos() para o porquê de ele não morar aqui.
const { de: destinosDe, religaPreview } = indiceDeDestinos(projetos);

/* UMA PASTA POR PROJETO (06/11/2026: "crie pastas pra organizar as telas e
 * não ficarem todas jogadas juntas").
 *
 * As telas saíam todas soltas em t/, como <projeto>-<tela>.html — 120 arquivos
 * num diretório só. Agora cada projeto tem a sua pasta: t/<projeto>/<tela>.html.
 *
 * O resto do gerador continua escrevendo como se as telas fossem irmãs no
 * mesmo diretório (ver indiceDeDestinos em lib/shell.mjs), e a mudança de
 * andar se resolve aqui, numa passada só sobre a página pronta:
 *  - todo caminho relativo que sobe ("../fonts", "../marca", "../telas",
 *    "../index.html") sobe um andar a mais;
 *  - o echarts fica em t/, ao lado das pastas, e é um só para todas;
 *  - o link para outra tela, que era o nome do arquivo irmão, vira
 *    ../<projeto>/<tela>.html — vale também para o link entre projetos.
 * Só o nome que é de tela de verdade é reescrito: a lista vem da spec. */
const PASTA_DA_TELA = new Map(
  projetos.flatMap((p) => [...p.templates.map((t) => [`${p.id}-${t.id}`, `${p.id}/${t.id}`]), [`${p.id}-manual`, `${p.id}/manual`]]),
);
const LINK_DE_TELA = new RegExp(
  `(?<![\\w/.-])(${[...PASTA_DA_TELA.keys()].sort((a, b) => b.length - a.length).join('|')})\\.html`,
  'g',
);
const aninha = (html) =>
  html
    .replace(/(["'(])\.\.\//g, '$1../../')
    .replace('<script src="echarts.min.js">', '<script src="../echarts.min.js">')
    .replace(LINK_DE_TELA, (_, nome) => `../${PASTA_DA_TELA.get(nome)}.html`);

// As páginas da versão solta saem do caminho: t/ é gerado (está no
// .gitignore), e um arquivo velho ao lado das pastas seria a tela de ontem
// respondendo no endereço antigo, sem ninguém saber.
for (const d of DESTINOS) {
  for (const dir of [d.dir, join(d.dir, 'fonte')]) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) if (f.endsWith('.html')) rmSync(join(dir, f));
  }
}

/* O TÍTULO DA TELA VIRA <h1> — aqui, e só aqui.
 *
 * O nível do cabeçalho não é propriedade do texto, é do DOCUMENTO que o
 * hospeda, e a mesma marcação de tela serve a dois documentos:
 *
 *   esta página autônoma  -> a tela É o documento. Sem <h1>, as doze telas
 *                            começavam em <h2> e a hierarquia pulava o nível
 *                            1 inteira. Quem navega por cabeçalho salta por H
 *                            atrás do título da página e não achava nada.
 *   o preview do site     -> a tela é um pedaço de uma página que já tem o
 *                            <h1> dela ("Telas de referência"). Um segundo
 *                            <h1> ali seria o defeito oposto.
 *
 * Por isso a spec guarda o nível SEGURO para embutir (h2) e quem sabe o
 * contexto promove. O gerador do site não promove nada — é a diferença entre
 * os dois destinos, e é deliberada.
 *
 * SOBE A ESCADA INTEIRA, um degrau. Não só o título: h2 vira h1, h3 vira h2,
 * h4 vira h3. Promover só o título abre um buraco no nível 2 — as seções da
 * tela são <h3>, e a leitura passaria de 1 direto para 3 em dez das doze
 * telas. Salto de nível é o mesmo defeito de hierarquia que a falta do <h1>,
 * um degrau adiante. Deslocar todos preserva o ANINHAMENTO, que é o que a
 * hierarquia de fato comunica: o que está dentro de quê.
 *
 * Sem casar classe: nas doze telas o primeiro <h2> é sempre o nome da tela, e
 * ele usa três marcações conforme o arranjo — `.ucam-viewbar__titulo` na
 * maioria, `.ucam-page-header__title` no login (que não tem barra) e
 * `.ucam-sr-only` na Caixa de entrada, cujo título é só para quem ouve, porque
 * a barra dela abre direto nas abas. Casar classe por classe já falhou aqui: a
 * Caixa de entrada mudou de marcação e ficou sem <h1>, sozinha entre as doze,
 * sem nada acusar. */
const promoveTitulo = (html = '') =>
  html.replace(/<(\/?)h([2-5])\b/g, (_, barra, nivel) => `<${barra}h${Number(nivel) - 1}`);

for (const { dir } of DESTINOS) if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

// A logo institucional vive ao lado das telas, um nível acima — o mesmo
// caminho relativo que as fontes usam. O @ucamds/css não embute asset nenhum: é
// a página hospedeira que aponta o arquivo, por --ucam-appbar-logo.
// Dois arquivos, não um: a moldura com rail usa o SÍMBOLO (o lockup
// horizontal não cabe em 72px), e a moldura com faixa usa o lockup. Uma tela
// que declarasse o rail sem o símbolo copiado ganharia uma máscara apontando
// para 404 — que não dá erro nenhum, só não pinta.
// E os RETRATOS de exemplo (06/10/2026): ilustrações, não fotos de ninguém — a
// ficha do aluno na isenção mostra onde a foto do cadastro entra.
// O ECharts ao lado das telas (leva 4, 23/10/2026): o mesmo motor que o
// Trilho B usa pelo z-chart, agora também nas páginas autônomas. Vai como
// arquivo e não embutido: 1 MB repetido em 114 páginas seria 114 MB.
for (const x of DESTINOS) copyFileSync(join(ROOT, 'ui/node_modules/echarts/dist/echarts.min.js'), join(x.dir, 'echarts.min.js'));

const MARCAS = ['ucam-logo-horizontal.svg', 'ucamds-simbolo-inverso.svg', 'retrato-1.svg', 'retrato-2.svg', 'retrato-3.svg'];
for (const d of DESTINOS.map((x) => join(x.dir, '..', 'marca'))) {
  if (!existsSync(d)) mkdirSync(d, { recursive: true });
  for (const m of MARCAS) copyFileSync(join(ROOT, 'site/src/assets/marca', m), join(d, m));
}

// A logo da faixa vai EMBUTIDA na página, como data URI (11/10/2026: "tá sem
// marca da Candido Mendes aqui"). Máscara que vem de outro arquivo passa por
// CORS, e em file:// toda origem é opaca: aberta do disco, a tela reservava a
// caixa da logo e não pintava nada — sem erro nenhum. A página já carrega a
// folha inteira por dentro; os 91 KB do lockup entram na mesma conta.
const LOGO_FAIXA = `url("data:image/svg+xml,${readFileSync(join(ROOT, 'site/src/assets/marca/ucam-logo-horizontal.svg'), 'utf8')
  .replace(/\s*\n\s*/g, ' ')
  .trim()
  .replace(/"/g, "'")
  .replace(/%/g, '%25')
  .replace(/#/g, '%23')
  .replace(/</g, '%3C')
  .replace(/>/g, '%3E')}")`;

/* O MANUAL DE USO DE CADA APLICAÇÃO (02/12/2026: "cada uma das aplicações
 * pode ter um manual de uso").
 *
 * O guia "Como usar" (spec/guias/) já existia para todas as telas, mas só a
 * página do sistema no SITE o mostrava: quem estava DENTRO da aplicação não
 * tinha por onde chegar a ele. Agora cada projeto ganha t/<projeto>/manual.html,
 * na mesma moldura das telas, e o menu da conta leva a ele em "Manual de uso" —
 * aberto na seção da tela de onde a pessoa veio (#tela-<id>).
 *
 * É uma página gerada, e não uma tela de templates.json: o texto vive no guia,
 * que tem portão próprio (check-guias), e escrevê-lo duas vezes seria ter dois
 * manuais que discordam. Por tarefa, como o guia: uma seção por tela, título à
 * esquerda e passos à direita (seção lateral, ADR-055). */
const guias = lerGuias(ROOT);
const manualDe = (proj) => {
  const g = guias[proj.id];
  if (!g) return null;
  const par = (rotulo, valor) =>
    `<div class='ucam-descricao__par'><dt class='ucam-descricao__rotulo'>${esc(rotulo)}</dt><dd class='ucam-descricao__valor'>${esc(valor)}</dd></div>`;
  const secoes = proj.templates
    .filter((t) => g.telas?.[t.id])
    .map((t) => {
      const gt = g.telas[t.id];
      const id = `tela-${t.id}`;
      const tarefas = gt.tarefas
        // Os passos na peça de etapas numeradas do DS (a mesma da Competência
        // do SigFin): o <ol> cru trazia a margem e o recuo do navegador.
        .map(
          (tf) =>
            `<div class='ucam-stack ucam-stack--sm'><h4 class='ucam-section__title'>${esc(tf.titulo)}</h4><ol class='ucam-list'>` +
            tf.passos
              .map(
                (p, i) =>
                  `<li class='ucam-list-item'><span class='ucam-list-item__numero' aria-hidden='true'>${i + 1}</span>` +
                  `<span class='ucam-list-item__corpo'><span class='ucam-list-item__linha'><span>${esc(p)}</span></span></span></li>`,
              )
              .join('') +
            '</ol></div>',
        )
        .join('');
      const termos = [par('Quem usa', gt.quem), ...(gt.termos ?? []).map((x) => par(x.termo, x.significa))].join('');
      const duvidas = gt.duvidas?.length
        ? `<div class='ucam-stack ucam-stack--sm'><h4 class='ucam-section__title'>Dúvidas comuns</h4><dl class='ucam-descricao ucam-descricao--1'>${gt.duvidas.map((x) => par(x.pergunta, x.resposta)).join('')}</dl></div>`
        : '';
      return (
        `<section class='ucam-section ucam-section--lateral' id='${id}' aria-labelledby='${id}-t'>` +
        `<div class='ucam-stack ucam-stack--sm'><h3 class='ucam-section__title' id='${id}-t'>${esc(t.nome)}</h3>` +
        `<p class='ucam-section__hint'>${esc(gt.objetivo)}</p>` +
        `<a class='ucam-link' href='#/templates/${proj.id}/${t.id}'>Abrir a tela</a></div>` +
        `<div class='ucam-card'><div class='ucam-stack'>${tarefas}` +
        `<dl class='ucam-descricao ucam-descricao--1'>${termos}</dl>${duvidas}</div></div>` +
        '</section>'
      );
    });
  return {
    id: 'manual',
    manual: true,
    nome: 'Manual de uso',
    descricao: `Manual de uso do ${proj.nome}: para que serve, quem usa e como fazer cada tarefa, tela por tela.`,
    shell: {},
    preview:
      "<div class='ucam-viewbar'><div class='ucam-viewbar__fileira'>" +
      `<h2 class='ucam-viewbar__titulo'>Manual de uso</h2><span class='ucam-viewbar__meta'>${secoes.length} ${secoes.length === 1 ? 'tela' : 'telas'}</span>` +
      '</div></div>' +
      "<div class='ucam-corpo'>" +
      "<section class='ucam-section ucam-section--lateral' aria-labelledby='manual-sistema'>" +
      `<div><h3 class='ucam-section__title' id='manual-sistema'>${esc(proj.nome)}</h3></div>` +
      `<div class='ucam-card'><dl class='ucam-descricao ucam-descricao--1'>${par('Para que serve', g.app.para_que)}${g.app.quem ? par('Quem usa', g.app.quem) : ''}</dl></div>` +
      '</section>' +
      secoes.join('') +
      '</div>',
  };
};

let n = 0;
for (const proj of projetos) {
  for (const t of [...proj.templates, manualDe(proj)].filter(Boolean)) {
    // data-referencia (ADR-057): é o que liga, nos scripts, os tratadores que
    // fingem o servidor. A aplicação carrega os mesmos scripts por
    // dist/css/ucam-comportamento.js, sem o atributo — e neles o clique em
    // [data-acao] vira o evento ucam:acao em vez de agir.
    const html = `<!doctype html>
<html lang="pt-BR" data-referencia${proj.escala === 'ampla' ? ' data-escala="ampla"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.nome)} — ${esc(proj.nome)} · UCAMDS</title>
<meta name="description" content="${esc(t.descricao)}">
<style>
${fontFaceCss('../fonts')}
  html,body{margin:0;padding:0}
  /* O documento é uma coluna: o shell ocupa o que sobra e a barra de contexto
     assenta embaixo dele, em fluxo normal.
     Isto substituiu uma barra "position: fixed" mais um
     "calc(100dvh - 2.75rem)" no shell. O número era chute — a barra mede 34px,
     não 44 — e a conta errada deixava a barra por cima do rodapé E 44px de
     rolagem morta. Em coluna flex não há número nenhum para acertar. */
  body{background:var(--ucam-color-surface-canvas);
    display:flex;flex-direction:column;min-block-size:100dvh}
  /* Faixa de contexto: deixa claro que é um template do design system, não o
     sistema em produção. Sem ela alguém confunde o protótipo com a tela real.
     Fica no fim do DOM e no rodapé da tela: se viesse antes, seria o primeiro
     elemento focável do documento, na frente do skip-link. */
  .ucamds-bar{display:flex;align-items:center;gap:.75rem;flex-wrap:wrap;
    /* 40px INTEIROS: 12px/1.4 dava 16,8 de linha, mais 16 de recuo, mais 1 de
       filete = 41,8px — e a fração empurrava a tela INTEIRA acima dela para
       y=x,1. Linha de 16, filete por sombra, e a barra fecha em 40. */
    block-size:2.5rem;padding:0 .9rem;font:500 12px/16px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
    background:var(--ucam-color-surface-default);color:var(--ucam-color-text-secondary);
    box-shadow:inset 0 1px 0 var(--ucam-color-border-subtle)}
  .ucamds-bar strong{color:var(--ucam-color-text-primary)}
  /* padding-block: o link da barra media 16,8px de alvo. Em elemento em linha
     o recuo cresce a caixa de acerto sem mexer na altura da faixa — mesmo
     recurso que o .ucam-link usa na folha. */
  .ucamds-bar a{color:var(--ucam-color-action-primary-default);text-decoration:none;padding-block:.25rem}
  .ucamds-bar a:hover{text-decoration:underline}
  .ucamds-bar .sep{opacity:.4}
  /* Modo embutido: esta mesma página é o preview dentro da moldura de
     dispositivo da documentação. Ali a barra de contexto é ruído — a página
     em volta já diz que é template do design system — e ainda roubaria altura
     da viewport que a moldura anuncia. Ver deviceFrame() em build-docs.mjs. */
  html.embed .ucamds-bar{display:none}
  /* No papel a barra de contexto caía no meio da folha, por cima das linhas:
     o body é uma coluna de 100dvh e ela assenta no fim da PRIMEIRA altura de
     tela, não no fim do documento (11/10/2026). */
  @media print{.ucamds-bar{display:none}body{display:block;min-block-size:0}}
/* Sem isto o <svg class='ic'> não tem tamanho e estica até o contêiner. */
${iconCss}
${tokensCss}
${ucamCss}
/* Depois do ucamCss, e não antes.
 *
 * O @ucamds/css declara o default de --ucam-appbar-logo no MESMO seletor
 * (.ucam-shell). Mesma especificidade: quem vence é quem vem por último. Com
 * esta regra antes da folha, a página apontava a logo e o default a
 * sobrescrevia em silêncio — a faixa reservava o espaço e não pintava nada.
 * É a mesma armadilha de cascata que já mordeu a cópia de tokens em ui/. */
  .ucam-shell{--ucam-appbar-logo:${LOGO_FAIXA};
    /* A ALTURA ÚTIL desta página não é a da janela: a faixa de contexto assenta
       ABAIXO do shell, em fluxo normal, e come 2.125rem. Quem lê --ucam-vh não é
       só o shell — é também o bloco de lista e detalhe, que promete que cada
       painel rola por dentro e a página não rola. Enquanto ele partia de 100dvh
       direto, a promessa era falsa por construção aqui, e as duas telas de
       triagem tentavam compensar aumentando o desconto no chute: a caixa de
       entrada rolava 139px e a de setores 87px, ambas com a barra escondida.
       Descontado uma vez, aqui, as duas fecham.
       No modo embutido a barra some (html.embed abaixo) e o desconto zera. */
    --ucam-vh:calc(100dvh - 2.125rem);
    /* O shell pede a altura útil; aqui ele é item de uma coluna flex que já tem
       essa altura, e repetir o mínimo empurraria a barra para fora da tela. */
    min-block-size:0;flex:1}
  html.embed .ucam-shell{--ucam-vh:100dvh}
  /* No quadro a barra NATIVA sai: o shell cresce com a tabela
     (min-block-size), e numa moldura de 44rem isso punha uma barra cinza
     de 15px atravessando a faixa da marca, sempre à mostra. No lugar dela
     entra a sobreposta de barraDoQuadroScript, que só aparece no hover ou
     rolando e não ocupa calha. */
  html.embed{scrollbar-width:none}
  html.embed::-webkit-scrollbar{display:none}
  .embed-rolo{position:fixed;inset-block:0;inset-inline-end:0;inline-size:.75rem;z-index:2147483000;
    opacity:0;pointer-events:none;transition:opacity 160ms ease}
  .embed-rolo[hidden]{display:none}
  html.embed:hover .embed-rolo,.embed-rolo.ativo,.embed-rolo.arrasto{opacity:1;pointer-events:auto}
  .embed-rolo__polegar{position:absolute;inset-block-start:0;inset-inline-end:3px;inline-size:6px;
    border-radius:var(--ucam-radius-pill);background:var(--ucam-color-border-default);
    transition:inline-size 120ms ease,background-color 120ms ease}
  .embed-rolo:hover .embed-rolo__polegar,.embed-rolo.arrasto .embed-rolo__polegar{
    inline-size:8px;background:var(--ucam-color-border-strong)}
  @media (prefers-reduced-motion:reduce){.embed-rolo,.embed-rolo__polegar{transition:none}}
  @media (forced-colors:active){html.embed{scrollbar-width:auto}.embed-rolo{display:none}}
  /* O escopo .ucam fica ENTRE o body e o shell — sem repassar o crescimento
     aqui, o flex:1 acima não alcança nada e o rodapé para no meio da tela. */
  body > .ucam{display:flex;flex-direction:column;flex:1;min-block-size:0}
</style>
<script>
/* Duas chaves de consulta, lidas antes da primeira pintura:
     ?tema=dark|light  — a moldura de dispositivo da documentação empurra o
                         tema da página hospedeira para cá. Sem isto o preview
                         ficaria claro dentro de uma documentação escura.
                         Vence a escolha guardada: a moldura mostra o tema da
                         documentação, não o de quem a abriu.
     ?embed=1          — esconde a barra de contexto (regra .embed acima).
     ?paleta=           — subpaleta do sistema (ADR-037), o PADRÃO de novo
                         desde a ADR-090: sem chave cada sistema tem a sua
                         cor; 'marca' põe tudo em bordô (o padrão da ADR-083);
                         'moldura' tinge só faixa e menu e mantém a ação em
                         bordô.
   Sem ?tema, vale o que a pessoa escolheu no menu da conta (localStorage
   ucam-theme, a mesma chave do site de documentação): light, dark ou system.
   Sem escolha, o <html> fica SEM data-theme e a tela é CLARA — o claro é o
   padrão desde 06/10/2026 (ADR-065). Entre 19/09 e essa data o padrão era
   "como o dispositivo"; agora ele é a escolha "system", gravada e aplicada
   como as outras duas.
   Fica no <head> de propósito: aplicado depois do <body> haveria um quadro
   pintado no tema errado. */
(function(){var p=new URLSearchParams(location.search),t=p.get('tema');
if(t!=='dark'&&t!=='light'&&t!=='system'){try{t=localStorage.getItem('ucam-theme');}catch(e){t=null;}}
if(t==='dark'||t==='light'||t==='system')document.documentElement.setAttribute('data-theme',t);
if(p.has('embed'))document.documentElement.classList.add('embed');
var pal=p.get('paleta');if(pal==='marca'||pal==='sistema'||pal==='moldura')document.documentElement.setAttribute('data-paleta',pal);})();
</script>
</head>
<body>
${sprite}
<div class="ucam">${listboxSelects(renderShell(shellDaTela(proj, t, destinosDe(proj)), promoveTitulo(corDosAvatares(religaPreview(t.preview)))))}</div>
<div class="ucamds-bar">
  <strong>UCAMDS</strong><span class="sep">·</span>
  <span>${esc(proj.nome)}</span><span class="sep">/</span>
  <span>${esc(t.nome)}</span>
  ${t.perfil ? `<span class="sep">·</span><span>Quem vê: ${esc(t.perfil)}</span>` : ""}
  <span style="margin-inline-start:auto">Template do design system, não o sistema em produção.</span>
  <a href="__DOC__">Ver documentação</a>
</div>
<script>${semPularScript}</script>
<script>${toastScript}</script>
<script>${esperaScript}</script>
<script>${propagaConsultaScript}</script>
<script>${listboxScript}</script>
<script>${navScript}</script>
<script>${buscaGlobalScript}</script>
<script>${atalhoBuscaScript}</script>
<script>${menuContaScript}</script>
<script>${estadoScript}</script>
<script>${focoVisivelScript}</script>
<script>${descricaoScript}</script>
<script>${viewbarScript}</script>
<script>${linhaDoTempoScript}</script>
<script>${abasScript}</script>
<script>${filtroScript}</script>
<script>${grupoMenuScript}</script>
<script>${confirmaScript}</script>
<script>${dialogoScript}</script>
<script>${contadorScript}</script>
<script>${gavetaScript}</script>
<script>${inboxScript}</script>
<script>${tabelaScript}</script>
<script>${avatarScript}</script>
${proj.id === 'vestibular' ? `<script>${provaScript}</script>` : ''}
<script>${roloScript}</script>
<script>${copiarScript}</script>
<script>${motivoScript}</script>
<script>${dataScript}</script>
<script>${intervaloScript}</script>
<script>${calendarioScript}</script>
<script>${popoverScript}</script>
<script>${sliderScript}</script>
<script>${mascaraScript}</script>
<script>${periodoScript}</script>
<script>${diaScript}</script>
<script>${criadoScript}</script>
<script>${filtrosLevaScript}</script>
<script>${estadosDaListaScript}</script>
<script>${sessaoScript}</script>
${t.preview.includes('data-pagina-grupos') ? `<script>${gruposPaginaScript}</script>` : ''}
<script>${barraDoQuadroScript}</script>
${t.preview.includes('data-grafico') ? `<script src="echarts.min.js"></script>
<script>${graficoScript}</script>` : ''}
</body>
</html>`;

    /* A MARCAÇÃO DA TELA, SOZINHA (03/10/2026).
     *
     * A pergunta que motivou isto: "o dev chega 100% igual ao exemplo?". No
     * Trilho A chega, desde que copie o HTML que o quadro renderiza — e esse
     * HTML não estava à mão de ninguém. A página do site só tinha "Abrir em
     * nova aba"; o fonte da página autônoma traz cinco mil linhas de CSS
     * embutido e vinte e oito scripts antes de qualquer marcação; e o
     * spec.data.json do site deixa o preview de fora de propósito, porque
     * 620 mil caracteres não cabem no bundle do cliente (ver build-index).
     *
     * Este arquivo é o pedaço copiável: o conteúdo da tela, EXATAMENTE como a
     * página autônoma o monta (título promovido, links religados, select
     * aposentado trocado pelo listbox), sem a moldura e sem os scripts. A
     * moldura é do app-shell e se copia no catálogo; os scripts são do
     * protótipo e não saem em pacote nenhum — a página da tela diz isso ao
     * lado do botão de copiar, para que a cópia não pareça mais pronta do
     * que é. */
    const marcacao = listboxSelects(promoveTitulo(corDosAvatares(religaPreview(t.preview))));

    for (const d of DESTINOS) {
      const pasta = join(d.dir, proj.id);
      if (!existsSync(pasta)) mkdirSync(pasta, { recursive: true });
      // O manual não tem página própria na documentação: o guia dele mora na
      // página do sistema, seção "Como usar".
      const doc = t.manual ? d.doc(proj, t).replace(/\/manual$/, '') : d.doc(proj, t);
      writeFileSync(join(pasta, `${t.id}.html`), aninha(html.replace('__DOC__', esc(doc))), 'utf8');
      if (t.manual) continue;
      // Em fonte/, e não ao lado: as sondas de scratchpad varrem as pastas de
      // t/ como "as telas", e um fragmento sem script passaria por tela morta.
      const pastaFonte = join(d.dir, 'fonte', proj.id);
      if (!existsSync(pastaFonte)) mkdirSync(pastaFonte, { recursive: true });
      writeFileSync(join(pastaFonte, `${t.id}.html`), marcacao.trim() + '\n', 'utf8');
    }
    n++;
  }
}

console.log('templates autônomos → docs/t/<projeto>/ e site/src/assets/t/<projeto>/');
console.log(`  ${n} telas · ${projetos.length} projetos`);
