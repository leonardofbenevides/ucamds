// As CAPAS dos cartões de /telas: uma foto da tela que melhor representa cada
// sistema, em site/src/assets/capas/<projeto>.webp.
//
// Por que foto versionada e não iframe: a página /telas abre os treze
// sistemas de uma vez, e iframe em fila já saiu dela uma vez por peso. E por
// que não no build: a Vercel não tem Chrome (as sondas pulam lá). Então a foto
// é tirada aqui, quando a tela muda, e entra no git:
//
//   pnpm run telas && pnpm run capas
//
// A capa é a PRIMEIRA tela do sistema na spec, salvo onde a primeira não diz
// o que o sistema é (CAPA abaixo). Viewport de 1280×800, foto em metade da
// escala: 640×400, ~20–40 KB em webp.

import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreNavegador } from './lib/cdp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAIDA = join(ROOT, 'site/src/assets/capas');

/** Onde a primeira tela não é a cara do sistema. */
const CAPA = {
  relatorios: 'resultado', // a primeira é o catálogo de relatórios, sem dado
  vestibular: 'questao', // a primeira é conferir dados, um formulário genérico
  extensao: 'lancamento-notas',
};

const spec = JSON.parse(readFileSync(join(ROOT, 'spec/templates.json'), 'utf8'));
const projetos = spec.projetos;

mkdirSync(SAIDA, { recursive: true });
const nav = await abreNavegador({ raiz: join(ROOT, 'docs') });
const p = await nav.pagina();
try {
  for (const proj of projetos) {
    const tela = CAPA[proj.id] ?? proj.templates[0].id;
    await p.vai(`${nav.base}/t/${proj.id}/${tela}.html`, { largura: 1280, altura: 800, espera: 900 });
    const r = await p.cmd('Page.captureScreenshot', {
      format: 'webp',
      quality: 82,
      clip: { x: 0, y: 0, width: 1280, height: 800, scale: 0.5 },
    });
    const buf = Buffer.from(r.data, 'base64');
    writeFileSync(join(SAIDA, `${proj.id}.webp`), buf);
    const erros = p.erros.length ? `  (${p.erros.length} erro(s): ${p.erros[0].texto})` : '';
    console.log(`  ${proj.id.padEnd(11)} ${tela.padEnd(22)} ${(buf.length / 1024).toFixed(0)} KB${erros}`);
  }
} finally {
  await nav.fecha();
}
console.log(`✓ ${projetos.length} capas em site/src/assets/capas/`);
