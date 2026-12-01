import { Component, signal } from '@angular/core';
import { blocosComuns, monta } from '../../testing/peca';
import { type UcamSitePerson, UcamSitePeople } from './people';

const PESSOAS: UcamSitePerson[] = [
  { name: 'Maria  da Silva', lines: ['Doutora em Planejamento Regional', ' ', 'UCAM'], role: 'Coordenadora', href: 'http://lattes.cnpq.br/1', linkLabel: 'Currículo Lattes' },
  { name: 'João Santos', href: '/docentes/joao', linkLabel: 'Perfil', image: '/f/joao.jpg' },
  { name: 'Sem Link', href: '/x' },
  { name: '   ' },
];

@Component({
  imports: [UcamSitePeople],
  template: `<ul ucamSitePeople data-peca class="minha" [items]="$any(e()['items'] ?? pessoas)" [compact]="$any(e()['compact'])"></ul>`,
})
class Hospede {
  readonly e = signal<Record<string, unknown>>({});
  readonly pessoas = PESSOAS;
}

describe('ul[ucamSitePeople]', () => {
  blocosComuns('people', Hospede);

  it('um li por pessoa com nome; nome em branco não entra', () => {
    const itens = monta(Hospede).el.querySelectorAll('li.ucam-site-people__item');
    expect(itens.length).toBe(3);
    expect(itens[0].querySelector('.ucam-site-people__nome')!.textContent).toBe('Maria da Silva');
  });

  it('linhas vazias somem; o avatar leva iniciais ou a foto, decorativo', () => {
    const [maria, joao] = [...monta(Hospede).el.querySelectorAll('li')];
    expect(maria.querySelectorAll('.ucam-site-people__linha').length).toBe(2);
    const av = maria.querySelector('.ucam-site-avatar')!;
    expect(av.getAttribute('aria-hidden')).toBe('true');
    expect(av.textContent).toBe('MS');
    expect(joao.querySelector('.ucam-site-avatar img')!.getAttribute('alt')).toBe('');
  });

  it('link para fora abre em nova aba e diz de quem é; link interno não', () => {
    const [maria, joao, semLink] = [...monta(Hospede).el.querySelectorAll('li')];
    const a = maria.querySelector('a')!;
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(a.textContent).toBe('Currículo Lattes de Maria da Silva (abre em nova aba)');
    const b = joao.querySelector('a')!;
    expect(b.hasAttribute('target')).toBe(false);
    expect(b.textContent).toBe('Perfil de João Santos');
    expect(semLink.querySelector('a')).toBeNull();
    expect(semLink.querySelector('.ucam-site-people__rodape')).toBeNull();
  });

  it('o papel vai numa tag', () => {
    expect(monta(Hospede).el.querySelector('li .ucam-site-tag')!.textContent).toBe('Coordenadora');
  });

  it('a forma compacta não tem avatar', () => {
    expect(monta(Hospede, { compact: true }).el.querySelector('.ucam-site-avatar')).toBeNull();
  });
});
