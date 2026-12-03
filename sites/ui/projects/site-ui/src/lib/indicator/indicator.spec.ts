import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteIndicator, posicoesDaRegua } from './indicator';

@Component({
  imports: [UcamSiteIndicator],
  template: `<div ucamSiteIndicator data-peca class="minha" [label]="$any(e()['label'] ?? 'População (2022)')" [value]="$any(e()['value'] ?? '85 mil hab.')" [note]="$any(e()['note'])" [scale]="$any(e()['scale'])"></div>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
}

const pos = (el: Element) => (el.getAttribute('style') ?? '').replace('--pos:', '');

describe('div[ucamSiteIndicator]', () => {
  blocosComuns('indicator', Hospede);

  it('sem escala: rótulo e valor, sem régua', () => {
    const { el } = monta(Hospede);
    expect(el.querySelector('.ucam-site-indicator__rotulo')!.textContent).toBe('População (2022)');
    expect(el.querySelector('.ucam-site-indicator__valor')!.textContent).toBe('85 mil hab.');
    expect(el.querySelector('.ucam-site-indicator__regua')).toBeNull();
    expect(el.querySelector('.ucam-site-indicator__nota')).toBeNull();
  });

  it('com escala: uma marquinha por par, o ponto deste e as pontas, tudo decorativo', () => {
    const { el } = monta(Hospede, { note: '2º de 5', scale: { values: [10, 35, 60, 85, 110], current: 85, min: '10 mil', max: '110 mil' } });
    const regua = el.querySelector('.ucam-site-indicator__regua')!;
    expect(regua.getAttribute('aria-hidden')).toBe('true');
    expect([...regua.querySelectorAll('.ucam-site-indicator__marca')].map(pos)).toEqual(['0%', '25%', '50%', '75%', '100%']);
    expect(pos(regua.querySelector('.ucam-site-indicator__ponto')!)).toBe('75%');
    expect(el.querySelector('.ucam-site-indicator__pontas')!.textContent).toBe('10 mil110 mil');
    expect(el.querySelector('.ucam-site-indicator__nota')!.textContent).toBe('2º de 5');
  });

  it('sem current, só as marquinhas; sem pontas, nada embaixo', () => {
    const { el } = monta(Hospede, { scale: { values: [1, 2, 3] } });
    expect(el.querySelectorAll('.ucam-site-indicator__marca').length).toBe(3);
    expect(el.querySelector('.ucam-site-indicator__ponto')).toBeNull();
    expect(el.querySelector('.ucam-site-indicator__pontas')).toBeNull();
  });

  it('menos de dois valores finitos não desenham régua', () => {
    expect(monta(Hospede, { scale: { values: [5, Number.NaN] } }).el.querySelector('.ucam-site-indicator__regua')).toBeNull();
  });

  it('escala logarítmica espalha o que vai de dezenas a milhares', () => {
    const p = posicoesDaRegua([10, 100, 1000], true);
    expect([p(10), p(100), p(1000)]).toEqual(['0%', '50%', '100%']);
    expect(posicoesDaRegua([10, 100, 1000])(100)).toBe('9.1%');
  });

  it('valores iguais não dividem por zero', () => {
    expect(posicoesDaRegua([3, 3])(3)).toBe('0%');
  });
});
