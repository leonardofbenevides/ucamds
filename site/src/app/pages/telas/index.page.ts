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
 * passou a ter a mesma forma. Cada pasta abre /telas/<projeto>, onde ficam as
 * miniaturas e o mapa de fluxo do sistema.
 *
 * O cartão não carrega miniatura nem texto corrido: sem iframe aqui, a página
 * abre leve, e o que ele mostra é só o que decide qual abrir: o nome do
 * sistema e quantas telas há. A descrição mora em /telas/<projeto>.
 *
 * 01/12/2026 ("essa tela podia melhorar"): a ordem era a da spec, sem lógica
 * para quem procura, a família se repetia em todo cartão e o 13º sobrava
 * sozinho na última fileira. Agora a FAMÍLIA é o rótulo da seção, em cinza, e
 * os sistemas vêm em ordem alfabética dentro dela. As famílias maiores
 * primeiro; as de um sistema só dividem a fileira, para a página não virar uma
 * escada de cartões solitários.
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

    <div class="familias">
      <div class="familias__grade">
        @for (f of familias; track f.id) {
          <section class="familia" [style.--n]="f.sistemas.length" [attr.aria-labelledby]="'fam-' + f.id">
            <h2 class="familia__nome" [id]="'fam-' + f.id">{{ f.nome }}</h2>
            <ul class="familia__lista" role="list">
              @for (p of f.sistemas; track p.id) {
                <li>
                  <!-- Cartão plano: ícone do sistema no ladrilho da cor dele,
                       nome, quantas telas e a seta de destino. -->
                  <a class="cartao" [routerLink]="'/telas/' + p.id">
                    <span class="ucam-icon-tile cartao__ladrilho" [class]="'ucam-icon-tile--' + p.categoria" aria-hidden="true"
                      ><svg class="ic"><use [attr.href]="'#i-' + p.icone" /></svg
                    ></span>
                    <span class="cartao__texto">
                      <strong class="cartao__nome">{{ p.nome }}</strong>
                      <span class="cartao__conta">{{ p.templates.length }} {{ p.templates.length === 1 ? 'tela' : 'telas' }}</span>
                    </span>
                    <svg class="ic cartao__seta" aria-hidden="true"><use href="#i-chevronRight" /></svg>
                  </a>
                </li>
              }
            </ul>
          </section>
        }
      </div>
    </div>
  `,
  styles: `
    /* O contêiner pergunta a largura (ADR-028); a grade mora um nível abaixo,
       porque o contêiner não pode medir a si mesmo. */
    .familias {
      container-type: inline-size;
    }

    /* ESTREITO: cada família é um bloco, rótulo em cima e cartões embaixo. */
    .familias__grade {
      display: flex;
      flex-direction: column;
      gap: 1.75rem;
    }
    .familia {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      margin: 0;
    }
    /* Rótulo cinza, caixa baixa: hierarquia pela escala de cinza, a cor fica
       no ladrilho. */
    .familia__nome {
      margin: 0;
      font-size: 0.8125rem;
      font-weight: 500;
      line-height: 1.4;
      color: var(--ucam-color-text-secondary);
    }
    .familia__lista {
      display: grid;
      gap: var(--ucam-space-stack-md);
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .familia__lista > li {
      display: flex;
    }

    /* LARGO: três trilhas, e cada família ocupa quantas tem. A seção é
       subgrade nas duas direções: as colunas alinham com as da página, e o
       rótulo e os cartões de famílias vizinhas na mesma fileira caem na mesma
       altura. */
    @container (min-width: 52rem) {
      .familias__grade {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        column-gap: var(--ucam-space-stack-md);
        row-gap: 1.75rem;
      }
      .familia {
        display: grid;
        grid-column: span min(var(--n), 3);
        grid-row: span 2;
        grid-template-columns: subgrid;
        grid-template-rows: subgrid;
        row-gap: 0.5rem;
      }
      .familia__nome,
      .familia__lista {
        grid-column: 1 / -1;
      }
      .familia__lista {
        grid-template-columns: subgrid;
      }
    }

    /* O CARTÃO PLANO (ADR-019): filete, sem sombra, sem fundo cinza. O nome em
       text.primary e a contagem um degrau abaixo, em text.secondary; a seta
       diz em repouso que o cartão leva a algum lugar. */
    .cartao {
      display: flex;
      flex: 1;
      align-items: center;
      gap: var(--ucam-space-inline-md, 0.75rem);
      padding: 0.875rem 1rem;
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
    .cartao__ladrilho {
      flex: none;
    }
    .cartao__texto {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 0.125rem;
      min-inline-size: 0;
    }
    /* Duas linhas no máximo; o nome inteiro continua no texto e no destino. */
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
      .cartao__seta {
        transition: border-color 160ms ease, color 160ms ease, transform 160ms ease;
      }
      .cartao:hover .cartao__seta {
        transform: translateX(2px);
      }
    }
  `,
})
export default class TelasPage {
  protected readonly total = meta.telas;
  protected readonly projetos = meta.projetos;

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

  /** Famílias com mais sistemas primeiro; no empate, e dentro de cada uma, por nome. */
  protected readonly familias = TelasPage.agrupa();

  private static agrupa() {
    const porNome = (a: string, b: string) => a.localeCompare(b, 'pt-BR');
    const mapa = new Map<string, typeof telas>();
    for (const p of telas) mapa.set(p.categoria, [...(mapa.get(p.categoria) ?? []), p]);
    return [...mapa]
      .map(([id, sistemas]) => ({
        id,
        nome: TelasPage.FAMILIAS[id] ?? id,
        sistemas: [...sistemas].sort((a, b) => porNome(a.nome, b.nome)),
      }))
      .sort((a, b) => b.sistemas.length - a.sistemas.length || porNome(a.nome, b.nome));
  }
}
