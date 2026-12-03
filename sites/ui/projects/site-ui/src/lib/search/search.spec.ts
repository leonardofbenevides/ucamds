import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { blocosComuns, monta } from '../../testing/peca';
import { UcamSiteField, UcamSiteInput } from '../input/input';
import { UcamSiteSearch, type UcamSiteAppliedFilter } from './search';

@Component({
  imports: [UcamSiteSearch, UcamSiteField, UcamSiteInput],
  template: `<form ucamSiteSearch data-peca class="minha" [label]="$any(e()['label'] ?? 'Notícias')" [applied]="aplicados()" [result]="$any(e()['result'])" (remove)="tira($event)">
    <div ucamSiteField label="Buscar"><input ucamSiteInput type="search"></div>
  </form>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
  readonly aplicados = signal<UcamSiteAppliedFilter[]>([]);
  readonly tirados: string[] = [];
  tira(id: string): void {
    this.tirados.push(id);
    this.aplicados.update((l) => l.filter((a) => a.id !== id));
  }
}

const DOIS: UcamSiteAppliedFilter[] = [
  { id: 'termo', dimension: 'Busca', label: 'cidade' },
  { id: 'ano', dimension: 'Ano', label: '2024' },
];

describe('form[ucamSiteSearch]', () => {
  blocosComuns('search', Hospede);

  it('é uma busca com nome, e os campos ficam na faixa', () => {
    const { el } = monta(Hospede);
    expect(el.getAttribute('role')).toBe('search');
    expect(el.getAttribute('aria-label')).toBe('Notícias');
    expect(el.querySelector('.ucam-site-search__campos > .ucam-site-input')).not.toBeNull();
  });

  it('sem filtro: a fileira existe, escuta, e está vazia', () => {
    const { el } = monta(Hospede);
    const fileira = el.querySelector('.ucam-site-search__aplicados')!;
    expect(fileira.getAttribute('aria-live')).toBe('polite');
    expect(fileira.querySelectorAll('button').length).toBe(0);
    expect(el.querySelector('.ucam-site-search__resultado')!.textContent).toBe('');
  });

  it('cada filtro aplicado é um botão que diz o que tira; vazio não entra', () => {
    const { f, el } = monta(Hospede, { result: '12 notícias encontradas' });
    f.componentInstance.aplicados.set([...DOIS, { id: 'x', dimension: 'Tipo', label: '  ' }]);
    f.detectChanges();
    const botoes = [...el.querySelectorAll<HTMLButtonElement>('.ucam-site-search__aplicado')];
    expect(botoes.map((b) => b.textContent)).toEqual(['Tirar o filtro Busca: cidade', 'Tirar o filtro Ano: 2024']);
    expect(botoes.every((b) => b.type === 'button')).toBe(true);
    expect(el.querySelector('.ucam-site-search__resultado')!.textContent).toBe('12 notícias encontradas');
  });

  it('o x avisa o id, e o foco vai ao filtro que sobrou e depois à fileira', async () => {
    const { f, el } = monta(Hospede);
    document.body.appendChild(f.nativeElement);
    f.componentInstance.aplicados.set(DOIS);
    f.detectChanges();
    el.querySelector<HTMLButtonElement>('.ucam-site-search__aplicado')!.click();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.tirados).toEqual(['termo']);
    expect(document.activeElement!.textContent).toBe('Tirar o filtro Ano: 2024');
    (document.activeElement as HTMLButtonElement).click();
    f.detectChanges();
    await f.whenStable();
    expect(document.activeElement).toBe(el.querySelector('.ucam-site-search__aplicados'));
    f.nativeElement.remove();
  });

  it('Enter no campo não envia o formulário', () => {
    const { el } = monta(Hospede);
    const evento = new Event('submit', { cancelable: true });
    el.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
  });

  it('sem nome, a busca se chama Busca', () => {
    const f = TestBed.createComponent(Hospede);
    f.componentInstance.e.set({ label: ' ' });
    f.detectChanges();
    expect(f.nativeElement.querySelector('form').getAttribute('aria-label')).toBe('Busca');
  });
});
