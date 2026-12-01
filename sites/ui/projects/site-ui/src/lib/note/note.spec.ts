import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteNote } from './note';

@Component({
  imports: [UcamSiteNote],
  template: `<aside ucamSiteNote data-peca class="minha" [eyebrow]="$any(e()['eyebrow'] ?? 'Na hora de enviar')" [text]="$any(e()['text'] ?? 'Diga o grupo no e-mail.')" [href]="$any(e()['href'])" [linkLabel]="$any(e()['linkLabel'])"></aside>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
}

describe('aside[ucamSiteNote]', () => {
  blocosComuns('note', Hospede);

  it('rótulo e frase, nessa ordem', () => {
    const { el } = monta(Hospede);
    expect([...el.children].map((c) => c.className)).toEqual(['ucam-site-note__rotulo', 'ucam-site-note__texto']);
    expect(el.querySelector('.ucam-site-note__texto')!.textContent).toBe('Diga o grupo no e-mail.');
  });

  it('o link só sai com destino E texto', () => {
    expect(monta(Hospede, { href: '/x' }).el.querySelector('a')).toBeNull();
    expect(monta(Hospede, { linkLabel: 'Como enviar' }).el.querySelector('a')).toBeNull();
    const a = monta(Hospede, { href: '/x', linkLabel: 'Como enviar' }).el.querySelector('a')!;
    expect(a.className).toBe('ucam-site-note__link');
    expect(a.getAttribute('href')).toBe('/x');
    expect(a.textContent).toBe('Como enviar');
  });

  it('rótulo vazio não deixa parágrafo vazio', () => {
    expect(monta(Hospede, { eyebrow: '  ' }).el.querySelector('.ucam-site-note__rotulo')).toBeNull();
  });
});
