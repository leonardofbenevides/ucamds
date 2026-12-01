import { DestroyRef, effect, inject, signal, untracked, type Signal } from '@angular/core';

/**
 * Contrato: spec/components/spinner.json e skeleton.json, limites.
 *
 * O RELÓGIO DA ESPERA, o mesmo do window.ucamEspera do Trilho A. Abaixo de
 * ~300ms nenhum indicador aparece; uma vez visível, fica pelo menos ~500ms.
 * Piscar incomoda mais do que esperar.
 *
 * Só o DESENHO espera: o aria-busy e o bloqueio do clique duplo seguem o
 * estado real, na hora. Chamar em contexto de injeção (inicializador de campo):
 *
 *   protected readonly mostraGiro = esperaVisivel(() => this.salvando());
 */
export const ESPERA_ATRASO = 300;
export const ESPERA_MINIMO = 500;

export function esperaVisivel(
  ocupado: () => boolean,
  atraso = ESPERA_ATRASO,
  minimo = ESPERA_MINIMO,
): Signal<boolean> {
  const visivel = signal(false);
  let relogio: ReturnType<typeof setTimeout> | undefined;
  let desde = 0;

  effect(() => {
    const agora = ocupado();
    untracked(() => {
      clearTimeout(relogio);
      if (agora) {
        if (visivel()) return;
        relogio = setTimeout(() => {
          visivel.set(true);
          desde = Date.now();
        }, atraso);
      } else if (visivel()) {
        relogio = setTimeout(() => visivel.set(false), Math.max(0, minimo - (Date.now() - desde)));
      }
    });
  });
  inject(DestroyRef).onDestroy(() => clearTimeout(relogio));

  return visivel.asReadonly();
}
