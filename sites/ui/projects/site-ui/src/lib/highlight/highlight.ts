import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

interface Parte {
  texto: string;
  marca: boolean;
}

/** Sem acento e em minúscula, letra por letra, guardando de onde veio cada uma. */
function dobrado(texto: string): { dobrado: string; origem: number[] } {
  let saida = '';
  const origem: number[] = [];
  for (let i = 0; i < texto.length; i++) {
    const d = texto[i].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    for (const c of d) {
      saida += c;
      origem.push(i);
    }
  }
  return { dobrado: saida, origem };
}

/** Os pedaços do texto, marcados onde alguma palavra do termo casou. Palavra de uma letra não marca. */
export function partesDoRealce(texto: string, termo: string | null | undefined): Parte[] {
  const palavras = [...new Set(dobrado(termo ?? '').dobrado.split(/\s+/).filter((p) => p.length > 1))];
  if (!texto || !palavras.length) return texto ? [{ texto, marca: false }] : [];
  const { dobrado: d, origem } = dobrado(texto);
  const marcado = new Array<boolean>(texto.length).fill(false);
  for (const p of palavras) {
    for (let i = d.indexOf(p); i >= 0; i = d.indexOf(p, i + 1)) {
      for (let k = origem[i]; k <= origem[i + p.length - 1]; k++) marcado[k] = true;
    }
  }
  const partes: Parte[] = [];
  for (let i = 0; i < texto.length; i++) {
    const ultima = partes.at(-1);
    if (ultima && ultima.marca === marcado[i]) ultima.texto += texto[i];
    else partes.push({ texto: texto[i], marca: marcado[i] });
  }
  return partes;
}

/**
 * O termo buscado, marcado no texto. Contrato: sites/spec/components/highlight.json.
 *
 *   <span ucamSiteHighlight [text]="item.titulo" [term]="termo()"></span>
 *
 * Sem diferença de maiúscula nem de acento: "regiao" marca "Região". O que
 * sai marcado é o texto original, com o acento que tinha.
 */
@Component({
  selector: 'span[ucamSiteHighlight]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ucam-site-highlight' },
  template: `@for (p of partes(); track $index) {@if (p.marca) {<mark class="ucam-site-highlight__marca">{{ p.texto }}</mark>} @else {<ng-container>{{ p.texto }}</ng-container>}}`,
})
export class UcamSiteHighlight {
  readonly text = input.required<string>();
  readonly term = input<string | null | undefined>(null);

  protected readonly partes = computed(() => partesDoRealce(this.text() ?? '', this.term()));
}
