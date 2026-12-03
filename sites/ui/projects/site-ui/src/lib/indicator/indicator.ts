import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

export interface UcamSiteScale {
  /** Os valores do conjunto: um por par (os municípios da região). */
  values: readonly number[];
  /** O valor deste; nulo desenha só as marquinhas. */
  current?: number | null;
  /** Os textos das pontas: o menor e o maior, já formatados. */
  min?: string | null;
  max?: string | null;
  /** Para valores que vão de dezenas a milhões. */
  log?: boolean;
}

/** A posição de cada valor na régua, de 0 a 100, com uma casa. */
export function posicoesDaRegua(valores: readonly number[], log = false): (v: number) => string {
  const t = (v: number) => (log ? Math.log(Math.max(v, Number.MIN_VALUE)) : v);
  const ts = valores.map(t);
  const lo = Math.min(...ts);
  const hi = Math.max(...ts);
  return (v) => `${Math.round(Math.max(0, Math.min(100, ((t(v) - lo) / (hi - lo || 1)) * 100)) * 10) / 10}%`;
}

/**
 * Indicador com régua. Contrato: sites/spec/components/indicator.json.
 *
 *   <div ucamSiteIndicator label="População (2022)" value="75.000 hab." note="2º de 5"
 *        [scale]="{ values: [10, 30, 50, 85, 120], current: 85, min: '10', max: '120' }"></div>
 *
 * A régua é decorativa: a nota diz a posição em palavras. Valor que não é
 * número finito não entra; com menos de dois, não há régua.
 */
@Component({
  selector: 'div[ucamSiteIndicator]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ucam-site-indicator' },
  template: `<div class="ucam-site-indicator__cabeca"><p class="ucam-site-indicator__rotulo"><span>{{ label() }}</span>@if (nota(); as n) {<span class="ucam-site-indicator__nota">{{ n }}</span>}</p><p class="ucam-site-indicator__valor">{{ value() }}</p></div>@if (regua(); as r) {<div class="ucam-site-indicator__regua" aria-hidden="true">@for (m of r.marcas; track $index) {<i class="ucam-site-indicator__marca" [attr.style]="'--pos:' + m"></i>}@if (r.ponto) {<span class="ucam-site-indicator__ponto" [attr.style]="'--pos:' + r.ponto"></span>}</div>@if (r.pontas; as p) {<p class="ucam-site-indicator__pontas" aria-hidden="true"><span>{{ p[0] }}</span><span>{{ p[1] }}</span></p>}}`,
})
export class UcamSiteIndicator {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly note = input<string | null | undefined>(null);
  readonly scale = input<UcamSiteScale | null | undefined>(null);

  protected readonly nota = computed(() => this.note()?.trim() || null);
  protected readonly regua = computed(() => {
    const s = this.scale();
    const valores = (s?.values ?? []).filter((v) => Number.isFinite(v));
    if (valores.length < 2) return null;
    const pos = posicoesDaRegua(valores, !!s?.log);
    const atual = s?.current;
    const min = s?.min?.trim();
    const max = s?.max?.trim();
    return {
      marcas: valores.map(pos),
      ponto: typeof atual === 'number' && Number.isFinite(atual) ? pos(atual) : null,
      pontas: min && max ? ([min, max] as const) : null,
    };
  });
}
