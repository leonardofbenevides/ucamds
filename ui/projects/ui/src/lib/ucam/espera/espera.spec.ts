import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { UcamDataTable, type UcamColumnDef } from '../data-table/ucam-data-table';
import { UcamPageHeader } from '../page-header/ucam-page-header';

/* "O que está esperando?" (01/12/2026; skeleton.json e spinner.json).
   Primeira carga: esqueleto no lugar das linhas. Atualização: as linhas
   ficam e o título gira. E nada aparece antes de 300ms. */

const dorme = (ms: number) => new Promise((r) => setTimeout(r, ms));

const COLUNAS: UcamColumnDef[] = [
  { key: 'nome', header: 'Nome' },
  { key: 'curso', header: 'Curso' },
];

@Component({
  imports: [UcamDataTable, UcamPageHeader],
  template: `
    <ucam-page-header variante="barra" title="Alunos" [busy]="busy()" />
    <ucam-data-table caption="Alunos" itemLabel="alunos" [columns]="colunas" [rows]="linhas()" [state]="estado()" />
  `,
})
class Host {
  readonly colunas = COLUNAS;
  readonly linhas = signal<Record<string, unknown>[]>([]);
  readonly estado = signal<'idle' | 'loading'>('idle');
  readonly busy = signal(false);
}

async function montar() {
  await TestBed.configureTestingModule({ imports: [Host] }).compileComponents();
  const f = TestBed.createComponent(Host);
  await f.whenStable();
  return f;
}

describe('Espera — esqueleto na primeira carga, giro na atualização', () => {
  it('primeira carga: nada antes de 300ms, depois cinco linhas de esqueleto', async () => {
    const f = await montar();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.estado.set('loading');
    await f.whenStable();
    expect(el.querySelector('.ucam-table__carregando')).toBeNull();
    expect(el.querySelector('.ucam-table-wrap')?.getAttribute('aria-busy')).toBe('true');
    await dorme(350);
    f.detectChanges();
    const esqueleto = el.querySelector('.ucam-table__carregando');
    expect(esqueleto?.getAttribute('aria-hidden')).toBe('true');
    expect(esqueleto?.querySelectorAll('tr').length).toBe(5);
    expect(esqueleto?.querySelectorAll('ucam-skeleton').length).toBe(10);
  });

  it('atualização: as linhas ficam, sem esqueleto e sem frase "Carregando" visível', async () => {
    const f = await montar();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.linhas.set([{ nome: 'Ana', curso: 'Direito' }]);
    f.componentInstance.estado.set('loading');
    await f.whenStable();
    await dorme(350);
    f.detectChanges();
    expect(el.querySelector('.ucam-table__carregando')).toBeNull();
    expect(el.querySelector('tbody tr')?.textContent).toContain('Ana');
    expect(el.querySelector('.ucam-table__estado')).toBeNull();
    // A região viva guarda a contagem: não repete "Carregando" a cada filtro.
    expect(el.querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe('1 alunos');
  });

  it('o giro do título só aparece depois de 300ms e fica ao menos 500ms', async () => {
    const f = await montar();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.busy.set(true);
    await f.whenStable();
    expect(el.querySelector('ucam-spinner.ucam-espera')).toBeNull();
    await dorme(350);
    f.detectChanges();
    expect(el.querySelector('ucam-spinner.ucam-espera')).not.toBeNull();
    f.componentInstance.busy.set(false);
    f.detectChanges();
    await dorme(100);
    f.detectChanges();
    expect(el.querySelector('ucam-spinner.ucam-espera')).not.toBeNull();
    await dorme(500);
    f.detectChanges();
    expect(el.querySelector('ucam-spinner.ucam-espera')).toBeNull();
  });

  it('espera curta (menos de 300ms) não desenha nada', async () => {
    const f = await montar();
    const el = f.nativeElement as HTMLElement;
    f.componentInstance.busy.set(true);
    await f.whenStable();
    await dorme(100);
    f.componentInstance.busy.set(false);
    f.detectChanges();
    await dorme(400);
    f.detectChanges();
    expect(el.querySelector('ucam-spinner.ucam-espera')).toBeNull();
  });
});
