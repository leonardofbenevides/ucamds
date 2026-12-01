import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

import { telas, meta } from '../../spec/spec';
import { PageHeaderComponent } from '../../docs/page-header.component';

/**
 * Telas inteiras, uma pasta por sistema.
 *
 * Esta página despejava os sistemas todos numa rolagem só: cada um com a
 * grade de miniaturas e o mapa de fluxo, dezenas de iframes em fila, e quem
 * procurava o Diploma rolava por Protocolo, SigFin e Isenção até achar. Os
 * arquivos já moram em pastas (docs/t/<projeto>/<tela>.html); a página
 * passou a ter a mesma forma. Cada cartão abre /telas/<projeto>, onde ficam
 * as miniaturas e o mapa de fluxo do sistema.
 *
 * 01/12/2026 ("não dava pra ser uns cards mais visuais?"): o cartão ganhou a
 * CAPA, uma foto da tela que melhor representa o sistema, sobre um fundo na
 * cor dele. Foto e não iframe: são treze de uma vez, e iframe em fila já saiu
 * daqui por peso. As fotos são tiradas por tools/capas-telas.mjs e versionadas
 * em site/src/assets/capas/ (a Vercel não tem Chrome para tirá-las no build).
 *
 * O agrupamento por família, tentado no mesmo dia, saiu: com cartões maiores
 * ele só fragmentava a página em seções de um cartão. A família volta para a
 * linha de baixo do cartão e a ordem é alfabética.
 */

@Component({
  selector: 'ucam-telas',
  imports: [RouterLink, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ucam-page-header
      secao="Telas"
      [titulo]="'Telas de referência'"
      [lede]="
        total +
        ' telas de ' +
        projetos +
        ' sistemas, montadas com os componentes e os blocos deste design system. São o alvo da migração, não o retrato do que está no ar hoje.'
      "
    />

    <ul class="sistemas" role="list">
      @for (p of lista; track p.id) {
        <li>
          <a class="cartao" [routerLink]="'/telas/' + p.id" [style.--cor]="'var(--ucam-color-categoria-' + p.categoria + ')'">
            <span class="cartao__capa" aria-hidden="true">
              <img [src]="'/capas/' + p.id + '.webp'" alt="" width="640" height="400" loading="lazy" decoding="async" />
            </span>
            <span class="cartao__rodape">
              <span class="cartao__texto">
                <strong class="cartao__nome">{{ p.nome }}</strong>
                <span class="cartao__conta"
                  >{{ familia(p.categoria) }} · {{ p.templates.length }} {{ p.templates.length === 1 ? 'tela' : 'telas' }}</span
                >
              </span>
              <svg class="ic cartao__seta" aria-hidden="true"><use href="#i-chevronRight" /></svg>
            </span>
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    .sistemas {
      display: grid;
      column-gap: var(--ucam-space-stack-md);
      row-gap: 1.5rem;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .sistemas > li {
      display: flex;
    }

    /* O CARTÃO PLANO (ADR-019): filete, sem sombra. A única cor é a da capa,
       o fundo tinto do sistema; o texto fica na escala de cinza. */
    .cartao {
      display: flex;
      flex: 1;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid var(--ucam-color-border-default);
      border-radius: var(--ucam-radius-lg, 0.75rem);
      background: var(--ucam-color-surface-default);
      color: var(--ucam-color-text-primary);
      text-decoration: none;
    }
    .cartao:hover {
      border-color: var(--ucam-color-border-strong);
    }
    .cartao:focus-visible {
      outline: var(--ucam-focus-ring-width) solid var(--ucam-color-border-focus);
      outline-offset: 2px;
    }

    /* A CAPA: a foto entra pelo canto de cima à esquerda e sai cortada pela
       direita e por baixo, como uma janela aberta sobre a cor do sistema. O
       corte diz "isto continua" sem precisar mostrar a tela inteira. */
    .cartao__capa {
      position: relative;
      display: block;
      aspect-ratio: 16 / 10;
      overflow: hidden;
      border-block-end: 1px solid var(--ucam-color-border-default);
      background: color-mix(in oklab, var(--cor) 14%, var(--ucam-color-surface-default));
    }
    .cartao__capa img {
      position: absolute;
      inset-block-start: 1.25rem;
      inset-inline-start: 1.25rem;
      inline-size: 125%;
      max-inline-size: none;
      block-size: auto;
      border: 1px solid color-mix(in oklab, var(--cor) 22%, var(--ucam-color-border-default));
      border-radius: 0.375rem 0 0 0;
      background: #fff;
    }

    .cartao__rodape {
      display: flex;
      flex: 1;
      align-items: center;
      gap: var(--ucam-space-inline-md, 0.75rem);
      padding: 0.875rem 1rem;
    }
    .cartao__texto {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 0.125rem;
      min-inline-size: 0;
    }
    /* Duas linhas no máximo; "Gestão de Relacionamento com o Cliente" cabe. */
    .cartao__nome {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      overflow: hidden;
      font-weight: 600;
      line-height: 1.3;
      text-wrap: balance;
    }
    .cartao__conta {
      font-size: 0.8125rem;
      color: var(--ucam-color-text-secondary);
    }
    .cartao__seta {
      flex: none;
      inline-size: 1rem;
      block-size: 1rem;
      color: var(--ucam-color-text-secondary);
    }
    .cartao:hover .cartao__seta {
      color: var(--ucam-color-text-primary);
    }
    @media (prefers-reduced-motion: no-preference) {
      .cartao,
      .cartao__seta,
      .cartao__capa img {
        transition: border-color 160ms ease, color 160ms ease, transform 200ms ease;
      }
      .cartao:hover .cartao__seta {
        transform: translateX(2px);
      }
      .cartao:hover .cartao__capa img {
        transform: translate(-4px, -4px);
      }
    }
  `,
})
export default class TelasPage {
  protected readonly total = meta.telas;
  protected readonly projetos = meta.projetos;
  protected readonly lista = [...telas].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  private static readonly FAMILIAS: Record<string, string> = {
    academico: 'Acadêmico',
    financeiro: 'Financeiro',
    atendimento: 'Atendimento',
    gestao: 'Gestão',
    pessoas: 'Pessoas',
    pesquisa: 'Pesquisa',
    comunicacao: 'Comunicação',
    acervo: 'Acervo',
  };
  protected familia(c: string): string {
    return TelasPage.FAMILIAS[c] ?? c;
  }
}
