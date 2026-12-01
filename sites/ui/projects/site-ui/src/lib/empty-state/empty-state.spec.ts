import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteEmptyState } from './empty-state';

@Component({
  imports: [UcamSiteEmptyState],
  template: `<div ucamSiteEmptyState data-peca class="minha" [heading]="$any(e()['heading'] ?? 'Nenhum docente publicado')" [text]="$any(e()['text'])"><div class="ucam-site-fileira"><a href="/contato">Fale com a secretaria</a></div></div>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
}

describe('div[ucamSiteEmptyState]', () => {
  blocosComuns('empty-state', Hospede);

  it('sem texto, só o título e a ação', () => {
    const { el } = monta(Hospede);
    expect(el.querySelector('.ucam-site-empty-state__titulo')!.textContent).toBe('Nenhum docente publicado');
    expect(el.querySelector('.ucam-site-empty-state__texto')).toBeNull();
  });

  it('a ação vai depois da frase', () => {
    const { el } = monta(Hospede, { text: 'Falta a lista do quadriênio.' });
    expect([...el.children].map((c) => c.className)).toEqual(['ucam-site-empty-state__titulo', 'ucam-site-empty-state__texto', 'ucam-site-fileira']);
  });

  it('o título não é cabeçalho: a seção que o hospeda já tem o dela', () => {
    expect(monta(Hospede).el.querySelector('h1, h2, h3, h4, h5, h6')).toBeNull();
  });
});
