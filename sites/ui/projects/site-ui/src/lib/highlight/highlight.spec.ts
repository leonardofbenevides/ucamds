import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteHighlight, partesDoRealce } from './highlight';

@Component({
  imports: [UcamSiteHighlight],
  template: `<span ucamSiteHighlight data-peca class="minha" [text]="$any(e()['text'] ?? 'Seminário de Região e cidade')" [term]="$any(e()['term'])"></span>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
}

const marcas = (el: HTMLElement) => [...el.querySelectorAll('mark')].map((m) => m.textContent);

describe('span[ucamSiteHighlight]', () => {
  blocosComuns('highlight', Hospede);

  it('sem termo, o texto puro', () => {
    const { el } = monta(Hospede);
    expect(el.textContent).toBe('Seminário de Região e cidade');
    expect(marcas(el)).toEqual([]);
  });

  it('sem acento nem maiúscula, e o que sai é o original', () => {
    const { el } = monta(Hospede, { term: 'REGIAO' });
    expect(marcas(el)).toEqual(['Região']);
    expect(el.textContent).toBe('Seminário de Região e cidade');
    expect(el.querySelector('mark')!.className).toBe('ucam-site-highlight__marca');
  });

  it('cada palavra marca onde casa; palavra de uma letra não marca', () => {
    expect(marcas(monta(Hospede, { term: 'cidade semin e' }).el)).toEqual(['Semin', 'cidade']);
  });

  it('trechos que se tocam viram uma marca só', () => {
    expect(partesDoRealce('abcdef', 'abc cde')).toEqual([
      { texto: 'abcde', marca: true },
      { texto: 'f', marca: false },
    ]);
  });

  it('letra que se decompõe em duas (ﬁ) não desloca a marca', () => {
    expect(partesDoRealce('ﬁm da região', 'regiao').filter((p) => p.marca).map((p) => p.texto)).toEqual(['região']);
  });

  it('texto vazio não desenha nada', () => {
    expect(partesDoRealce('', 'x')).toEqual([]);
  });
});
