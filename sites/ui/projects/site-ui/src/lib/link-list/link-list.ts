import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { UcamSiteIcon } from '../icon/icon';
import { classesDe } from '../nucleo/classes';

export interface UcamSiteLink {
  label: string;
  href: string;
  /** AAAA-MM-DD. */
  date?: string | null;
  /** O que se sabe do item: a unidade, o formato. */
  meta?: string | null;
  /** Um nome do sprite, depois do título: download para arquivo. */
  icon?: string | null;
}

interface Linha {
  titulo: string;
  href: string;
  fora: boolean;
  data: { iso: string; br: string } | null;
  meta: string | null;
  icone: string | null;
}

const DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Lista de links. Contrato: sites/spec/components/link-list.json.
 *
 *   <ul ucamSiteLinkList aria-label="Editais anteriores"
 *       [items]="[{ label: 'Edital 2025', href: '/processos/edital-2025', date: '2024-11-04', meta: 'Campos dos Goytacazes' }]"></ul>
 *
 * Uma linha por item, sobre fios; a data antes do título, em dd/mm/aaaa. Link
 * para fora do site abre em nova aba e diz isso ao leitor de tela. Item sem
 * título ou sem destino não entra.
 */
@Component({
  selector: 'ul[ucamSiteLinkList]',
  imports: [UcamSiteIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': 'classes()' },
  template: `@for (i of linhas(); track i.href + i.titulo) {<li class="ucam-site-link-list__item">@if (i.data; as d) {<time class="ucam-site-link-list__data" [attr.datetime]="d.iso">{{ d.br }}</time>}<div class="ucam-site-link-list__corpo"><p class="ucam-site-link-list__titulo">@if (i.fora) {<a class="ucam-site-link-list__link" [attr.href]="i.href" target="_blank" rel="noopener noreferrer">{{ i.titulo }}@if (i.icone; as n) {<svg [ucamSiteIcon]="n"></svg>}<span class="ucam-site-sr-only"> (abre em nova aba)</span></a>} @else {<a class="ucam-site-link-list__link" [attr.href]="i.href">{{ i.titulo }}@if (i.icone; as n) {<svg [ucamSiteIcon]="n"></svg>}</a>}</p>@if (i.meta; as m) {<p class="ucam-site-link-list__meta">{{ m }}</p>}</div></li>}`,
})
export class UcamSiteLinkList {
  readonly items = input<readonly UcamSiteLink[], readonly UcamSiteLink[] | null | undefined>([], { transform: (v) => v ?? [] });
  /** Em colunas que se repartem sozinhas: normas, regulamentos. */
  readonly columns = input(false, { transform: booleanAttribute });

  protected readonly linhas = computed<Linha[]>(() =>
    this.items()
      .map((i) => {
        const href = i?.href?.trim() ?? '';
        const m = DATA.exec(i?.date?.trim() ?? '');
        return {
          titulo: i?.label?.trim().replace(/\s+/g, ' ') ?? '',
          href,
          fora: /^https?:\/\//i.test(href),
          data: m ? { iso: m[0], br: `${m[3]}/${m[2]}/${m[1]}` } : null,
          meta: i?.meta?.trim() || null,
          icone: i?.icon?.trim() || null,
        };
      })
      .filter((i) => i.titulo && i.href),
  );
  protected readonly classes = computed(() => classesDe('ucam-site-link-list', this.columns() && 'colunas'));
}
