import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteSkeleton } from './skeleton';

@Component({
  imports: [UcamSiteSkeleton],
  template: `<div ucamSiteSkeleton data-peca class="minha" [lines]="$any(e()['lines'] ?? 3)" [label]="$any(e()['label'] ?? 'Carregando.')"></div>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
}

const linhas = (el: HTMLElement) => el.querySelectorAll('.ucam-site-skeleton__linha').length;

describe('div[ucamSiteSkeleton]', () => {
  blocosComuns('skeleton', Hospede);

  it('ocupado, com o aviso para o leitor de tela e as linhas escondidas dele', () => {
    const { el } = monta(Hospede, { label: 'Carregando as produções.' });
    expect(el.getAttribute('aria-busy')).toBe('true');
    const aviso = el.querySelector('[role="status"]')!;
    expect(aviso.className).toBe('ucam-site-sr-only');
    expect(aviso.textContent).toBe('Carregando as produções.');
    expect([...el.querySelectorAll('.ucam-site-skeleton__linha')].every((l) => l.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('de 1 a 8 linhas; fora disso, 3', () => {
    expect(linhas(monta(Hospede, { lines: 6 }).el)).toBe(6);
    expect(linhas(monta(Hospede, { lines: 1 }).el)).toBe(1);
    expect(linhas(monta(Hospede, { lines: 0 }).el)).toBe(3);
    expect(linhas(monta(Hospede, { lines: 40 }).el)).toBe(3);
  });

  it('aviso vazio diz Carregando.', () => {
    expect(monta(Hospede, { label: ' ' }).el.querySelector('[role="status"]')!.textContent).toBe('Carregando.');
  });
});
