import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input, model, ViewEncapsulation } from '@angular/core';

import { UcamIcon } from '../icon/ucam-icon';
import { UcamIconButton } from '../icon-button/ucam-icon-button';
import { UcamBreadcrumb, type UcamCrumb } from '../breadcrumb/ucam-breadcrumb';
import { UcamSpinner } from '../spinner/ucam-spinner';
import { esperaVisivel } from '../espera/espera';

/**
 * Contrato: spec/components/page-header.json
 *
 * Implementação nossa. O Protocolo tem TRÊS posições para ação — texto cinza
 * no topo, botão acima da tabela, e rodapé do card. Este componente fixa uma:
 * ação da tela no cabeçalho, à direita do título.
 */

export type UcamPageHeaderVariante = 'pagina' | 'barra';

@Component({
  selector: 'ucam-page-header',
  exportAs: 'ucamPageHeader',
  imports: [NgTemplateOutlet, UcamIcon, UcamIconButton, UcamBreadcrumb, UcamSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': 'hospedeiro()' },
  template: `
    <!--
      TRILHA. Três defeitos corrigidos de uma vez, e nenhum era decoração:

      1. Todos os degraus tinham a MESMA tinta apagada, links e página atual.
         Nada dizia quais eram clicáveis nem onde a pessoa estava — a trilha
         desenhava a hierarquia e escondia justamente a sua função.
      2. O separador era chevronRight em size="sm", ou seja 16px ao lado de um
         texto de 12px: o símbolo entre as palavras era maior que as palavras.
         Passa a ser uma barra tipográfica, que escala com o tipo em vez de
         brigar com ele.
      3. mb-1 colava a trilha no título. Ela é uma faixa própria, acima do
         cabeçalho, e precisa do respiro que a separa dele.
    -->
    <!-- A trilha é o UcamBreadcrumb desde 19/10/2026 (ADR-074): o mesmo
         desenho, agora num componente que a tela usa também sem cabeçalho. -->
    <ng-template #trilha><ucam-breadcrumb [items]="breadcrumb() ?? []" /></ng-template>

    <!-- Um <ng-content> só: projeção não se repete entre ramos de @if, e as
         ações vivem na linha do título nas duas variantes. -->
    <ng-template #acoes><ng-content /></ng-template>

    @if (variante() === 'barra') {
      <!--
        BARRA DE VISÃO — as fileiras do .ucam-viewbar do Trilho A, com as
        mesmas medidas: trilha de 36px, título de 44px no papel de página
        (22px), e ferramentas e filtros aplicados que só existem quando a tela
        projeta algo neles. Entre as fileiras não há fio; o único é o que
        fecha a barra contra o conteúdo, e ele mora no hospedeiro.
      -->
      @if (breadcrumb()?.length) {
        <div class="flex items-center min-h-9 pt-1 px-[var(--ucam-space-inset-lg)] text-xs">
          <ng-container [ngTemplateOutlet]="trilha" />
        </div>
      }
      <div class="flex items-center gap-2 min-h-14 px-[var(--ucam-space-inset-lg)] max-lg:flex-wrap max-lg:pb-2">
        @if (backLink()) {
          <a
            [href]="backLink()"
            aria-label="Voltar ao nível anterior"
            class="inline-flex items-center justify-center size-8 -ms-2 shrink-0 rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ucam-icon name="arrowLeft" size="md" />
          </a>
        }
        <!-- A contagem vai DENTRO do h1: quem ouve recebe "Setores, 58" numa
             leitura só, em vez de uma frase de apoio que gastava uma linha. -->
        <h1
          class="flex items-baseline gap-2 min-w-0 m-0 text-[length:var(--ucam-typography-page-title-font-size)] leading-[var(--ucam-typography-page-title-line-height)] tracking-[var(--ucam-typography-page-title-letter-spacing)] [font-weight:var(--ucam-typography-page-title-font-weight)]"
        >
          <span class="truncate">{{ title() }}</span>
          @if (count() !== null) {
            <span class="sr-only">, </span>
            <span class="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">{{ count() }}</span>
          }
        </h1>
        <!-- O GIRO DA ATUALIZAÇÃO: o conteúdo da tela já está lá e vai ser
             trocado (filtro, página, Atualizar). Decorativo — o aria-busy é
             da região que atualiza. Contrato spinner.json, quando_usar. -->
        @if (mostraGiro()) {
          <ucam-spinner class="ucam-espera shrink-0 self-center text-muted-foreground" />
        }
        @if (favorite() !== null) {
          <ucam-icon-button
            class="ucam-viewbar__favorito"
            icon="star"
            size="sm"
            [pressed]="favorite()"
            [label]="favorite() ? 'Remover dos favoritos' : 'Adicionar aos favoritos'"
            (click)="favorite.set(!favorite())"
          />
        }
        <!-- A META do título (o .ucam-viewbar__meta do Trilho A): um fato curto
             que qualifica a tela — "12 naturezas cadastradas", "2 de 5 etapas
             concluídas". Separada por ponto médio, cede antes do título. Leva
             a classe do A para que, onde a folha dele convive com a lib, a
             quebra estreita (meta sob o título, sem o ponto) valha igual.
             Faltava: 80 telas de referência têm meta e o B não a desenhava
             (tela viva protocolo/natureza-form, 17/11/2026). -->
        @if (meta()) {
          <span
            class="ucam-viewbar__meta flex items-center gap-[var(--ucam-space-inline-sm)] min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[length:var(--ucam-typography-body-sm-font-size)] text-[color:var(--ucam-color-text-secondary)] before:content-['·'] before:text-[color:var(--ucam-color-border-strong)]"
            style="flex: 0 100 auto"
            >{{ meta() }}</span
          >
        }
        <div class="flex items-center gap-2 lg:ms-auto max-lg:flex-wrap max-lg:min-w-0 lg:shrink-0"><ng-container [ngTemplateOutlet]="acoes" /></div>
      </div>
      <!-- Ferramentas: abas de fila à esquerda, ordenação e filtros à direita. -->
      <div class="flex flex-wrap items-center gap-2 min-h-11 px-[var(--ucam-space-inset-lg)] max-lg:min-h-0 max-lg:pb-2 empty:hidden"><ng-content select="[ucamFerramentas]" /></div>
      <!-- Filtros aplicados: condicional no markup de quem chama, nunca
           escondida por CSS — sem chip, a fileira não existe. -->
      <div class="flex flex-wrap items-center gap-2 min-h-10 px-[var(--ucam-space-inset-lg)] border-t border-border empty:hidden"><ng-content select="[ucamFiltros]" /></div>
    } @else {
    @if (breadcrumb()?.length) {
      <div class="mb-2"><ng-container [ngTemplateOutlet]="trilha" /></div>
    }

    <div class="flex flex-wrap items-baseline justify-between gap-4 pb-4 mb-6 border-b border-border">
      <div class="flex flex-col gap-1">
        <div class="flex items-baseline gap-2">
          <!--
            backLink era input declarado no contrato e no componente, e não
            era renderizado por nenhum dos dois: API morta que a demo do site
            não exercitava. Fica ANTES do título, na mesma linha, porque a
            volta é sobre esta tela — no topo da faixa ela viraria um segundo
            degrau de trilha e diria duas vezes a mesma coisa.
          -->
          @if (backLink()) {
            <a
              [href]="backLink()"
              aria-label="Voltar ao nível anterior"
              class="inline-flex items-center justify-center size-8 -ms-2 shrink-0 self-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ucam-icon name="arrowLeft" size="md" />
            </a>
          }
          <h1 class="text-2xl font-semibold tracking-tight m-0">{{ title() }}</h1>
          @if (count() !== null) {
            <span class="text-sm text-muted-foreground tabular-nums">{{ count() }}</span>
          }
          @if (mostraGiro()) {
            <ucam-spinner class="ucam-espera shrink-0 self-center text-muted-foreground" />
          }
          <!--
            A ESTRELA do registro: interruptor de ícone colado ao título, e
            não no bloco de ações — favoritar não é ação sobre a tela, é
            atributo do registro. Só existe quando favorite não é null; numa
            listagem, favoritar seria favoritar a tela, e isso é assunto do
            grupo Favoritos do app-shell. O nome acessível diz o EFEITO do
            clique, e o estado vai em aria-pressed pelo icon-button.
          -->
          @if (favorite() !== null) {
            <ucam-icon-button
              class="ucam-page-header__favorito self-center"
              icon="star"
              size="sm"
              [pressed]="favorite()"
              [label]="favorite() ? 'Remover dos favoritos' : 'Adicionar aos favoritos'"
              (click)="favorite.set(!favorite())"
            />
          }
        </div>
        @if (description()) {
          <p class="text-sm text-muted-foreground m-0 max-w-[68ch]">{{ description() }}</p>
        }
      </div>
      <div class="flex items-center gap-2"><ng-container [ngTemplateOutlet]="acoes" /></div>
    </div>
    }
  `,
})
export class UcamPageHeader {
  /**
   * pagina é o cabeçalho alto, para tela que se lê como documento. barra é a
   * barra de visão da tela de trabalho — sempre grudada no alto do painel.
   */
  readonly variante = input<UcamPageHeaderVariante>('pagina');
  readonly title = input.required<string>();
  readonly count = input<number | null>(null);
  /** Só na barra: o fato curto ao lado do título ("12 naturezas cadastradas"). */
  readonly meta = input<string | null>(null);
  readonly description = input<string | null>(null);
  readonly breadcrumb = input<UcamCrumb[] | null>(null);
  readonly backLink = input<string | null>(null);
  readonly sticky = input(false, { transform: booleanAttribute });
  /**
   * O conteúdo da tela está sendo trocado (filtro, página, Atualizar). O giro
   * aparece ao lado do título depois de 300ms e fica ao menos 500ms. NÃO é
   * para a primeira carga — essa é esqueleto, no lugar do conteúdo.
   */
  readonly busy = input(false, { transform: booleanAttribute });
  protected readonly mostraGiro = esperaVisivel(() => this.busy());
  /**
   * null esconde a estrela: o registro não é favoritável. Two-way —
   * [(favorite)]; quem persiste é quem chama.
   */
  readonly favorite = model<boolean | null>(null);

  protected readonly hospedeiro = computed(() => {
    // Gruda abaixo do degrau que a moldura declara (--ucam-sticky-top no
    // <ucam-app-shell>); fora de uma moldura, em zero.
    if (this.variante() === 'barra') return 'block sticky top-[var(--ucam-sticky-top,0px)] z-10 bg-background border-b border-border';
    return this.sticky() ? 'block sticky top-[var(--ucam-sticky-top,0px)] z-10 bg-background' : 'block';
  });
}
