import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

/**
 * O lugar de um texto que está chegando. Contrato: sites/spec/components/skeleton.json.
 *
 *   <div ucamSiteSkeleton [lines]="6" label="Carregando as produções."></div>
 *
 * aria-busy na raiz, o aviso só para o leitor de tela e as linhas
 * decorativas. De 1 a 8 linhas; fora disso, 3.
 */
@Component({
  selector: 'div[ucamSiteSkeleton]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ucam-site-skeleton', 'aria-busy': 'true' },
  template: `<p class="ucam-site-sr-only" role="status">{{ aviso() }}</p>@for (l of linhas(); track l) {<span class="ucam-site-skeleton__linha" aria-hidden="true"></span>}`,
})
export class UcamSiteSkeleton {
  readonly lines = input<number | string | null | undefined>(3);
  readonly label = input<string | null | undefined>('Carregando.');

  protected readonly linhas = computed(() => {
    const n = Number(this.lines());
    return Array.from({ length: Number.isInteger(n) && n >= 1 && n <= 8 ? n : 3 }, (_, i) => i);
  });
  protected readonly aviso = computed(() => this.label()?.trim() || 'Carregando.');
}
