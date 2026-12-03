import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteLinkList } from './link-list';

@Component({
  imports: [UcamSiteLinkList],
  template: `<ul ucamSiteLinkList data-peca class="minha" [items]="$any(e()['items'] ?? itens)" [columns]="$any(e()['columns'])"></ul>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
  readonly itens = [
    { label: 'Edital 2025', href: '/processos/edital-2025', date: '2024-11-04', meta: 'Campos dos Goytacazes' },
    { label: 'Regulamento (PDF)', href: 'https://exemplo.edu.br/r.pdf', icon: 'download' },
  ];
}

describe('ul[ucamSiteLinkList]', () => {
  blocosComuns('link-list', Hospede);

  it('a data vem antes do título, em dd/mm/aaaa, com o datetime', () => {
    const { el } = monta(Hospede);
    const li = el.querySelector('li')!;
    expect(li.firstElementChild!.localName).toBe('time');
    expect(li.firstElementChild!.getAttribute('datetime')).toBe('2024-11-04');
    expect(li.firstElementChild!.textContent).toBe('04/11/2024');
    expect(li.querySelector('.ucam-site-link-list__meta')!.textContent).toBe('Campos dos Goytacazes');
  });

  it('link para fora abre em nova aba e diz isso; o de dentro, não', () => {
    const [dentro, fora] = [...monta(Hospede).el.querySelectorAll('a')];
    expect(dentro.hasAttribute('target')).toBe(false);
    expect(dentro.textContent).toBe('Edital 2025');
    expect(fora.getAttribute('target')).toBe('_blank');
    expect(fora.getAttribute('rel')).toBe('noopener noreferrer');
    expect(fora.textContent).toBe('Regulamento (PDF) (abre em nova aba)');
    expect(fora.querySelector('svg use')!.getAttribute('href')).toBe('#i-download');
  });

  it('sem data nem meta, nada vazio sai', () => {
    const li = monta(Hospede).el.querySelectorAll('li')[1];
    expect(li.querySelector('time')).toBeNull();
    expect(li.querySelector('.ucam-site-link-list__meta')).toBeNull();
  });

  it('data fora do formato não sai; item sem título ou sem destino não entra', () => {
    const { el } = monta(Hospede, {
      items: [
        { label: 'A', href: '/a', date: '04/11/2024' },
        { label: ' ', href: '/b' },
        { label: 'C', href: '' },
      ],
    });
    expect(el.querySelectorAll('li').length).toBe(1);
    expect(el.querySelector('time')).toBeNull();
  });
});
