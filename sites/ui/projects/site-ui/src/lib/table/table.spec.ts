import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteTable, type UcamSiteTableColumn, type UcamSiteTableRow } from './table';

const COLUNAS: UcamSiteTableColumn[] = [
  { key: 'd', label: 'Data', kind: 'date' },
  { key: 't', label: 'O quê', kind: 'title' },
  { key: 's', label: 'Situação', kind: 'status' },
  { key: 'm', label: 'Material', kind: 'action', labelHidden: true },
];
const LINHAS: UcamSiteTableRow[] = [
  { cells: { d: '27 nov 2026', t: 'Lançamento', s: { label: 'Inscrições abertas', status: 'open' }, m: { label: 'Boletim', href: 'https://exemplo.org/b.pdf' } } },
  { closed: true, cells: { d: '10 out 2026', t: 'Reunião', s: 'Realizado', m: { label: 'Ata', href: '/ata' } } },
];

@Component({
  imports: [UcamSiteTable],
  template: `<table ucamSiteTable data-peca class="minha" [caption]="$any(e()['caption'] ?? 'Agenda')" [captionHidden]="$any(e()['captionHidden'])" [columns]="$any(e()['columns'] ?? colunas)" [rows]="$any(e()['rows'] ?? linhas)"></table>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
  readonly colunas = COLUNAS;
  readonly linhas = LINHAS;
}

describe('table[ucamSiteTable]', () => {
  blocosComuns('table', Hospede);

  it('legenda, cabeçalho com scope e a coluna do link só para o leitor de tela', () => {
    const { el } = monta(Hospede);
    expect(el.querySelector('caption')!.textContent).toBe('Agenda');
    const ths = [...el.querySelectorAll('th')];
    expect(ths.every((t) => t.getAttribute('scope') === 'col')).toBe(true);
    expect(ths[3].querySelector('.ucam-site-sr-only')!.textContent).toBe('Material');
    expect(monta(Hospede, { captionHidden: true }).el.querySelector('caption')!.classList.contains('ucam-site-sr-only')).toBe(true);
  });

  it('cada célula leva o rótulo da coluna e a classe do tipo', () => {
    const tds = [...monta(Hospede).el.querySelectorAll('tbody tr:first-child td')];
    expect(tds.map((t) => t.getAttribute('data-label'))).toEqual(['Data', 'O quê', 'Situação', 'Material']);
    expect(tds.map((t) => t.getAttribute('class'))).toEqual(['ucam-site-table__data', 'ucam-site-table__titulo', null, 'ucam-site-table__acao']);
  });

  it('situação é ponto e palavra; aberta e atenção levam data-situacao, o resto não', () => {
    const sits = [...monta(Hospede).el.querySelectorAll('.ucam-site-table__situacao')];
    expect(sits.map((s) => [s.textContent, s.getAttribute('data-situacao')])).toEqual([
      ['Inscrições abertas', 'open'],
      ['Realizado', null],
    ]);
  });

  it('"aberta", o nome da 0.30, ainda vale e vira "open", o do vocabulário', () => {
    const rows = [{ cells: { s: { label: 'Inscrições abertas', status: 'aberta' } } }];
    const { el } = monta(Hospede, { columns: [{ key: 's', label: 'Situação', kind: 'status' }], rows });
    expect(el.querySelector('.ucam-site-table__situacao')!.getAttribute('data-situacao')).toBe('open');
  });

  it('link para fora abre em nova aba e avisa; o de dentro, não', () => {
    const [fora, dentro] = [...monta(Hospede).el.querySelectorAll('td a')];
    expect(fora.getAttribute('target')).toBe('_blank');
    expect(fora.textContent).toBe('Boletim (abre em nova aba)');
    expect(dentro.hasAttribute('target')).toBe(false);
  });

  it('o que passou leva a marca de encerrada', () => {
    const trs = [...monta(Hospede).el.querySelectorAll('tbody tr')];
    expect(trs.map((t) => t.classList.contains('ucam-site-table__encerrada'))).toEqual([false, true]);
  });

  it('coluna sem rótulo não entra; tipo fora da lista vira texto', () => {
    const { el } = monta(Hospede, { columns: [{ key: 'x', label: ' ' }, { key: 't', label: 'O quê', kind: 'enorme' }] });
    expect(el.querySelectorAll('th').length).toBe(1);
    expect(el.querySelector('td')!.hasAttribute('class')).toBe(false);
  });
});
