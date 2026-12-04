import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';

export type UcamSiteTableKind = 'text' | 'title' | 'date' | 'number' | 'status' | 'action';

export interface UcamSiteTableColumn {
  key: string;
  label: string;
  kind?: UcamSiteTableKind;
  /** O cabeçalho só para o leitor de tela: a coluna do link. */
  labelHidden?: boolean;
}

export type UcamSiteTableCell = string | number | { label: string; href?: string | null; status?: 'open' | 'atencao' | null } | null | undefined;

export interface UcamSiteTableRow {
  cells: Record<string, UcamSiteTableCell>;
  /** O que já passou: o título perde o peso. */
  closed?: boolean;
}

/** A cor da situação. "open" é o nome do vocabulário de estados; "aberta", o
 *  da 0.30, ainda é aceito e vira "open". */
function situacaoDe(s: unknown): string {
  if (s === 'open' || s === 'aberta') return 'open';
  return s === 'atencao' ? 'atencao' : '';
}

const KINDS: readonly UcamSiteTableKind[] = ['text', 'title', 'date', 'number', 'status', 'action'];
const CLASSE: Record<UcamSiteTableKind, string | null> = {
  text: null,
  title: 'ucam-site-table__titulo',
  date: 'ucam-site-table__data',
  number: 'ucam-site-table__numero',
  status: null,
  action: 'ucam-site-table__acao',
};

interface Celula {
  classe: string | null;
  rotulo: string;
  texto: string;
  href: string | null;
  fora: boolean;
  situacao: string | null;
  kind: UcamSiteTableKind;
}

/**
 * Tabela de site. Contrato: sites/spec/components/table.json.
 *
 *   <table ucamSiteTable caption="Agenda e editais" captionHidden
 *          [columns]="[{ key: 'd', label: 'Data', kind: 'date' }, { key: 't', label: 'O quê', kind: 'title' }]"
 *          [rows]="[{ cells: { d: '27 nov 2026', t: 'Lançamento do NIC' } }]"></table>
 *
 * Cada célula leva data-label com o nome da coluna: no celular o cabeçalho
 * sai da tela e a folha escreve o rótulo antes do dado. A situação é ponto e
 * palavra; o link da linha vai na coluna de ação.
 */
@Component({
  selector: 'table[ucamSiteTable]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ucam-site-table' },
  template: `<caption class="ucam-site-table__legenda" [class.ucam-site-sr-only]="captionHidden()">{{ caption() }}</caption><thead><tr>@for (c of colunas(); track c.key) {<th scope="col">@if (c.labelHidden) {<span class="ucam-site-sr-only">{{ c.label }}</span>} @else {<ng-container>{{ c.label }}</ng-container>}</th>}</tr></thead><tbody>@for (l of linhas(); track $index) {<tr [class.ucam-site-table__encerrada]="l.encerrada">@for (c of l.celulas; track $index) {<td [attr.class]="c.classe" [attr.data-label]="c.rotulo">@if (c.situacao !== null) {<span class="ucam-site-table__situacao" [attr.data-situacao]="c.situacao || null">{{ c.texto }}</span>} @else if (c.href) {@if (c.fora) {<a [attr.href]="c.href" target="_blank" rel="noopener noreferrer">{{ c.texto }}<span class="ucam-site-sr-only"> (abre em nova aba)</span></a>} @else {<a [attr.href]="c.href">{{ c.texto }}</a>}} @else {<ng-container>{{ c.texto }}</ng-container>}</td>}</tr>}</tbody>`,
})
export class UcamSiteTable {
  readonly caption = input.required<string>();
  readonly captionHidden = input(false, { transform: booleanAttribute });
  readonly columns = input<readonly UcamSiteTableColumn[], readonly UcamSiteTableColumn[] | null | undefined>([], { transform: (v) => v ?? [] });
  readonly rows = input<readonly UcamSiteTableRow[], readonly UcamSiteTableRow[] | null | undefined>([], { transform: (v) => v ?? [] });

  protected readonly colunas = computed(() =>
    this.columns()
      .filter((c) => c?.key && c.label?.trim())
      .map((c) => ({ key: c.key, label: c.label.trim(), kind: KINDS.includes(c.kind as UcamSiteTableKind) ? (c.kind as UcamSiteTableKind) : 'text', labelHidden: !!c.labelHidden })),
  );

  protected readonly linhas = computed(() =>
    this.rows().map((r) => ({
      encerrada: !!r?.closed,
      celulas: this.colunas().map<Celula>((c) => {
        const v = r?.cells?.[c.key];
        const obj = v !== null && typeof v === 'object' ? v : null;
        const texto = obj ? (obj.label ?? '').trim() : v === null || v === undefined ? '' : String(v).trim();
        const href = c.kind === 'action' || c.kind === 'title' ? obj?.href?.trim() || null : null;
        return {
          kind: c.kind,
          classe: CLASSE[c.kind],
          rotulo: c.label,
          texto,
          href,
          fora: !!href && /^https?:\/\//i.test(href),
          situacao: c.kind === 'status' && texto ? situacaoDe(obj?.status) : null,
        };
      }),
    })),
  );
}
