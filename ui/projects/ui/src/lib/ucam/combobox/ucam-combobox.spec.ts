import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UcamCombobox, UcamComboboxOption } from './ucam-combobox';

const CHAVE = 'ucam-lembrar:aluno-horario';

@Component({
  imports: [UcamCombobox],
  template: `
    <ucam-combobox label="Aluno" lembrar="aluno-horario" [options]="opcoes()" [(value)]="aluno" />
    <ucam-combobox label="Turma" lembrar="turma" dependsOn="período" [options]="opcoes()" [(value)]="turma" />
  `,
})
class Host {
  // A busca é no servidor: a lista nasce vazia, como no Relatórios.
  readonly opcoes = signal<UcamComboboxOption[]>([]);
  aluno = '';
  turma = '';
}

describe('UcamCombobox — lembrar a escolha', () => {
  beforeEach(() => sessionStorage.clear());

  it('repõe a escolha guardada quando o campo nasce vazio, mesmo sem a opção na lista', async () => {
    sessionStorage.setItem(CHAVE, JSON.stringify({ value: '20399870', label: '20399870 · Juliana Castro Nogueira' }));
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.aluno).toBe('20399870');
  });

  it('ignora a lembrança em campo dependente', async () => {
    sessionStorage.setItem('ucam-lembrar:turma', JSON.stringify({ value: 'T01', label: 'T01' }));
    await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
    const f = TestBed.createComponent(Host);
    await f.whenStable();
    expect(f.componentInstance.turma).toBe('');
  });

  it('esquecerTudo apaga só as chaves lembradas', () => {
    sessionStorage.setItem(CHAVE, '{"value":"1","label":"x"}');
    sessionStorage.setItem('outra-coisa', '1');
    UcamCombobox.esquecerTudo();
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
    expect(sessionStorage.getItem('outra-coisa')).toBe('1');
  });
});
