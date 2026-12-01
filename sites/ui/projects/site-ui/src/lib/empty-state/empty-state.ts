import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

/**
 * Estado vazio. Contrato: sites/spec/components/empty-state.json.
 *
 *   <div ucamSiteEmptyState heading="Conteúdo ainda não publicado" text="Falta: a lista de docentes.">
 *     <div class="ucam-site-fileira"><a ucamSiteButton variant="secondary" href="/contato">Fale com a secretaria</a></div>
 *   </div>
 *
 * O que for escrito dentro (uma ação) vai depois da frase.
 */
@Component({
  selector: 'div[ucamSiteEmptyState]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ucam-site-empty-state' },
  template: `<p class="ucam-site-empty-state__titulo">{{ heading() }}</p>@if (texto(); as t) {<p class="ucam-site-empty-state__texto">{{ t }}</p>}<ng-content />`,
})
export class UcamSiteEmptyState {
  /** O que não há, dito do lado de quem lê: "Nenhum docente publicado". */
  readonly heading = input.required<string>();
  /** O que falta ou quando vem. */
  readonly text = input<string | null | undefined>(null);

  protected readonly texto = computed(() => this.text()?.trim() || null);
}
