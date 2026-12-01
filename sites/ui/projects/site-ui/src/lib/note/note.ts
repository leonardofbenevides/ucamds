import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

/**
 * Nota à margem. Contrato: sites/spec/components/note.json.
 *
 *   <aside ucamSiteNote eyebrow="Na hora de enviar" text="Cada artigo é avaliado dentro de um grupo."
 *          href="/seminario#submissao" linkLabel="Como enviar um artigo"></aside>
 *
 * Um rótulo, uma frase e, se houver destino E texto, um link. Sem os dois o
 * link não sai: link sem nome não diz para onde vai.
 */
@Component({
  selector: 'aside[ucamSiteNote]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ucam-site-note' },
  template: `@if (rotulo(); as r) {<p class="ucam-site-note__rotulo">{{ r }}</p>}<p class="ucam-site-note__texto">{{ text() }}</p>@if (link(); as l) {<a class="ucam-site-note__link" [attr.href]="l.href">{{ l.texto }}</a>}`,
})
export class UcamSiteNote {
  /** O rótulo acima: o assunto da nota, em poucas palavras. */
  readonly eyebrow = input<string | null | undefined>(null);
  readonly text = input.required<string>();
  /** Para onde a nota leva, se levar. */
  readonly href = input<string | null | undefined>(null);
  /** O texto do link: o destino dito, nunca "saiba mais". */
  readonly linkLabel = input<string | null | undefined>(null);

  protected readonly rotulo = computed(() => this.eyebrow()?.trim() || null);
  protected readonly link = computed(() => {
    const href = this.href()?.trim();
    const texto = this.linkLabel()?.trim();
    return href && texto ? { href, texto } : null;
  });
}
