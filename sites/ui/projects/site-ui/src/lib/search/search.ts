import { ChangeDetectionStrategy, Component, Injector, ViewEncapsulation, afterNextRender, computed, inject, input, output } from '@angular/core';
import { UcamSiteIcon } from '../icon/icon';

export interface UcamSiteAppliedFilter {
  id: string;
  /** O nome do filtro: Busca, Ano. */
  dimension: string;
  /** O valor em uso: o que se digitou, o ano escolhido. */
  label: string;
}

/**
 * A busca de uma lista do site. Contrato: sites/spec/components/search.json.
 *
 *   <form ucamSiteSearch label="Notícias" [applied]="aplicados()" [result]="contagem()" (remove)="tira($event)">
 *     <div ucamSiteField label="Buscar nas notícias"><input ucamSiteInput type="search" [value]="termo()" (input)="..."></div>
 *     <div ucamSiteField label="Ano"><select ucamSiteInput>...</select></div>
 *   </form>
 *
 * Os campos são do consumidor (projetados na faixa). A peça cuida do resto:
 * role=search com nome, Enter que não recarrega, a fileira dos aplicados que
 * o leitor de tela escuta e o foco depois do x — no filtro que sobrou, ou na
 * fileira quando era o último. Foco no body leva a pessoa ao alto da página.
 */
@Component({
  selector: 'form[ucamSiteSearch]',
  imports: [UcamSiteIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ucam-site-search', role: 'search', '[attr.aria-label]': 'rotulo()', '(submit)': '$event.preventDefault()' },
  template: `<div class="ucam-site-search__campos"><ng-content /></div><div class="ucam-site-search__aplicados" tabindex="-1" aria-live="polite" #fileira>@for (a of aplicados(); track a.id) {<button class="ucam-site-search__aplicado" type="button" (click)="tira(a.id, fileira)"><span class="ucam-site-sr-only">Tirar o filtro </span><span class="ucam-site-search__dimensao">{{ a.dimension }}:</span> {{ a.label }}<svg ucamSiteIcon="x"></svg></button>}<p class="ucam-site-search__resultado">@if (resultado(); as r) {<ng-container>{{ r }}</ng-container>}</p></div>`,
})
export class UcamSiteSearch {
  readonly label = input.required<string>();
  readonly applied = input<readonly UcamSiteAppliedFilter[], readonly UcamSiteAppliedFilter[] | null | undefined>([], { transform: (v) => v ?? [] });
  readonly result = input<string | null | undefined>(null);
  /** O id do filtro cujo x foi apertado: quem usa limpa o campo. */
  readonly remove = output<string>();

  private readonly injector = inject(Injector);

  protected readonly rotulo = computed(() => this.label()?.trim() || 'Busca');
  /** Filtro sem valor não entra: um x que não tira nada confunde. */
  protected readonly aplicados = computed(() =>
    this.applied()
      .map((a) => ({ id: a?.id ?? '', dimension: a?.dimension?.trim() ?? '', label: a?.label?.trim() ?? '' }))
      .filter((a) => a.id && a.dimension && a.label),
  );
  protected readonly resultado = computed(() => this.result()?.trim() || null);

  protected tira(id: string, fileira: HTMLElement): void {
    this.remove.emit(id);
    afterNextRender(() => (fileira.querySelector<HTMLElement>('.ucam-site-search__aplicado') ?? fileira).focus(), { injector: this.injector });
  }
}
