import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { classesDe } from '../nucleo/classes';

/** Uma pessoa da lista. Só `name` é obrigatório. */
export interface UcamSitePerson {
  name: string;
  /** As linhas que dizem quem é: titulação, instituição. Uma por linha. */
  lines?: readonly (string | null | undefined)[] | null;
  /** O papel, numa tag: Coordenadora, Colaborador. */
  role?: string | null;
  /** Um link sobre a pessoa: o currículo Lattes. */
  href?: string | null;
  /** O texto do link. Sem ele, o link não sai. */
  linkLabel?: string | null;
  /** A foto, decorativa (o nome está escrito ao lado). Sem ela, as iniciais. */
  image?: string | null;
}

interface Linha {
  nome: string;
  linhas: string[];
  papel: string | null;
  link: { href: string; texto: string; fora: boolean } | null;
  foto: string | null;
  iniciais: string;
}

/** A primeira LETRA do primeiro e do último nome, como no depoimento. */
function iniciaisDe(nome: string): string {
  const letras = nome
    .split(' ')
    .map((p) => /\p{L}/u.exec(p)?.[0])
    .filter((l): l is string => !!l);
  return (letras.length > 1 ? [letras[0], letras.at(-1)!] : letras).map((l) => l.toUpperCase()).join('');
}

/**
 * Lista de pessoas. Contrato: sites/spec/components/people.json.
 *
 *   <ul ucamSitePeople [items]="docentes"></ul>
 *   <ul ucamSitePeople compact [items]="comite"></ul>
 *
 * Link para fora do site (http…) abre em nova aba e diz isso ao leitor de
 * tela, junto com o nome da pessoa: doze "Currículo Lattes" iguais numa lista
 * de links não dizem de quem é cada um.
 */
@Component({
  selector: 'ul[ucamSitePeople]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': 'classes()' },
  template: `@for (p of pessoas(); track p.nome) {<li class="ucam-site-people__item">@if (!compact()) {<span class="ucam-site-avatar ucam-site-avatar--lg" aria-hidden="true">@if (p.foto; as src) {<img [attr.src]="src" alt="">} @else {<ng-container>{{ p.iniciais }}</ng-container>}</span>}<div class="ucam-site-people__dados"><p class="ucam-site-people__nome">{{ p.nome }}</p>@for (l of p.linhas; track $index) {<p class="ucam-site-people__linha">{{ l }}</p>}@if (p.papel || p.link) {<p class="ucam-site-people__rodape">@if (p.papel; as papel) {<span class="ucam-site-tag">{{ papel }}</span>}@if (p.link; as l) {@if (l.fora) {<a class="ucam-site-people__link" [attr.href]="l.href" target="_blank" rel="noopener noreferrer">{{ l.texto }}<span class="ucam-site-sr-only"> de {{ p.nome }} (abre em nova aba)</span></a>} @else {<a class="ucam-site-people__link" [attr.href]="l.href">{{ l.texto }}<span class="ucam-site-sr-only"> de {{ p.nome }}</span></a>}}</p>}</div></li>}`,
})
export class UcamSitePeople {
  readonly items = input<readonly UcamSitePerson[], readonly UcamSitePerson[] | null | undefined>([], { transform: (v) => v ?? [] });
  /** Sem avatar e com a linha apertada: um comitê, uma lista longa só de nomes. */
  readonly compact = input(false, { transform: booleanAttribute });

  protected readonly pessoas = computed<Linha[]>(() =>
    this.items()
      .map((p) => {
        const nome = p?.name?.trim().replace(/\s+/g, ' ') ?? '';
        const href = p.href?.trim();
        const texto = p.linkLabel?.trim();
        return {
          nome,
          linhas: (p.lines ?? []).map((l) => l?.trim() ?? '').filter(Boolean),
          papel: p.role?.trim() || null,
          link: href && texto ? { href, texto, fora: /^https?:\/\//i.test(href) } : null,
          foto: p.image?.trim() || null,
          iniciais: iniciaisDe(nome),
        };
      })
      .filter((p) => !!p.nome),
  );
  protected readonly classes = computed(() => classesDe('ucam-site-people', this.compact() && 'compacta'));
}
