// SONDA DOS SITES SEM RESET — a peça se desenha sozinha?
//
// A folha dos Sites vai para páginas que não têm o preflight do Tailwind (o
// NIC, um WordPress) e para páginas que têm (o saber-mais até a fase C, o
// site deste repositório). A peça tem de sair igual nas duas. Em 03/12/2026,
// 19 das 42 saíam diferentes: mídia em linha com o vão da linha de base,
// botão e campo na letra do navegador e com 1px de padding, link sublinhado
// em azul, e o título do carrossel que só ficava certo com o reset.
//
// Renderiza toda demo (principal e exemplos de sites/spec/demos.json) duas
// vezes, com e sem um reset igual ao do Tailwind (em @layer, como ele), e
// reprova qualquer diferença de caixa ou de estilo computado.
//
//   pnpm run sites && node tools/sonda-sites-reset.mjs

import { readFileSync, writeFileSync, cpSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abreNavegador, achaChrome } from './lib/cdp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SAIDA = join(ROOT, 'dist', 'sondas', 'sites-reset');

/* Mesmo acordo das sondas das telas: na Vercel não há navegador e o portão
 * roda no pnpm dist da máquina; fora dela, sem Chrome é falha. */
if (!achaChrome()) {
  if (process.env.VERCEL || process.env.SONDAS === 'pular') {
    console.log('· sonda dos Sites sem reset: pulada (sem navegador)');
    process.exit(0);
  }
  console.error('✗ sonda dos Sites sem reset: Chrome/Chromium não encontrado (CHROME=<caminho>, ou SONDAS=pular para um dist que não vai ao ar)');
  process.exit(1);
}
for (const f of ['dist/sites/css/ucam-site.css', 'dist/icons/sprite.svg']) {
  if (!existsSync(join(ROOT, f))) { console.error(`✗ falta ${f} — rode: pnpm run sites`); process.exit(2); }
}

mkdirSync(SAIDA, { recursive: true });
for (const d of ['css', 'tokens', 'fonts']) cpSync(join(ROOT, 'dist/sites', d), join(SAIDA, d), { recursive: true });
const sprite = readFileSync(join(ROOT, 'dist/icons/sprite.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');
const demos = JSON.parse(readFileSync(join(ROOT, 'sites/spec/demos.json'), 'utf8')).demos;

/** O preflight do Tailwind no que toca as peças. Em camada: perde de qualquer regra sem camada. */
const RESET = '@layer base{*,::before,::after{box-sizing:border-box;border:0 solid}img,svg,video,canvas,iframe{display:block;vertical-align:middle;max-inline-size:100%}img,video{block-size:auto}h1,h2,h3,h4,h5,h6,p,figure,blockquote,dl,dd,pre{margin:0}h1,h2,h3,h4,h5,h6{font-size:inherit;font-weight:inherit}ul,ol,menu{list-style:none;margin:0;padding:0}a{color:inherit;text-decoration:inherit}b,strong{font-weight:bolder}button,input,select,textarea{font:inherit;color:inherit;letter-spacing:inherit;margin:0;padding:0;background:transparent;border-radius:0}button{cursor:pointer}}';

const blocos = Object.entries(demos).flatMap(([id, d]) =>
  [d.principal, ...(d.exemplos ?? [])].filter((x) => x?.preview).map((x, i) => `<section data-demo="${id}#${i}" style="padding:24px;inline-size:1100px">${x.preview}</section>`));
const pagina = (comReset) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><link rel="stylesheet" href="css/ucam-site-fonts.css"><link rel="stylesheet" href="css/ucam-site.css">${comReset ? `<style>${RESET}</style>` : ''}<style>*{animation:none!important;transition:none!important}</style></head><body style="margin:0"><div hidden>${sprite}</div><div class="ucam-site">${blocos.join('\n')}</div></body></html>`;
writeFileSync(join(SAIDA, 'sem.html'), pagina(false));
writeFileSync(join(SAIDA, 'com.html'), pagina(true));

/* O que pinta. O strong fica de fora: o reset diz "bolder" e o navegador diz
 * "bold", e a peça que quer peso o declara. */
const PROPS = ['display', 'margin-top', 'margin-bottom', 'margin-left', 'margin-right', 'padding-top', 'padding-bottom', 'padding-left', 'padding-right', 'font-size', 'font-weight', 'line-height', 'font-family', 'letter-spacing', 'color', 'background-color', 'text-decoration-line', 'list-style-type', 'vertical-align', 'border-top-width', 'border-left-width', 'border-radius'];
const SIG = `(() => { const out = {}; for (const s of document.querySelectorAll('section[data-demo]')) { const topo = s.getBoundingClientRect().top; out[s.dataset.demo] = { h: Math.round(s.getBoundingClientRect().height), el: [...s.querySelectorAll('*')].map((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const st = {}; for (const p of ${JSON.stringify(PROPS)}) st[p] = cs.getPropertyValue(p); return { t: e.tagName.toLowerCase(), c: (e.getAttribute('class') || '').split(' ')[0], r: [r.x, r.y - topo, r.width, r.height].map(Math.round), st }; }) }; } return out; })()`;

const nav = await abreNavegador({ raiz: SAIDA });
const res = {};
try {
  const p = await nav.pagina();
  for (const v of ['sem', 'com']) {
    await p.vai(`${nav.base}/${v}.html`, { largura: 1200, altura: 900, espera: 1500 });
    res[v] = await p.ev(SIG);
  }
} finally {
  await nav.fecha();
}

const achados = {};
for (const [demo, A] of Object.entries(res.com)) {
  const B = res.sem[demo];
  const id = demo.split('#')[0];
  const anota = (x) => (achados[id] ??= new Set()).add(x);
  A.el.forEach((a, k) => {
    const b = B.el[k];
    if (!b || a.t === 'option') return; // a opção fechada não tem caixa na página
    for (const p of PROPS) {
      if (a.st[p] === b.st[p] || (p === 'font-weight' && /^(strong|b)$/.test(a.t))) continue;
      anota(`${a.t}.${a.c} ${p}: com reset ${a.st[p]}, sem ${b.st[p]}`);
    }
    if (a.r.some((v, i) => Math.abs(v - b.r[i]) > 1)) anota(`${a.t}.${a.c} caixa ${a.r} com reset, ${b.r} sem`);
  });
  if (Math.abs(A.h - B.h) > 1) anota(`altura da demo ${demo}: ${A.h}px com reset, ${B.h}px sem`);
}

const pecas = Object.keys(achados);
if (pecas.length) {
  console.error(`✗ sonda dos Sites sem reset: ${pecas.length} peça(s) saem diferentes sem o reset do site hospedeiro`);
  for (const id of pecas) { console.error(`  ${id}`); for (const x of [...achados[id]].slice(0, 6)) console.error(`    ${x}`); }
  console.error('  A peça declara o que precisa (margem, letra, alinhamento da mídia) na folha, sob .ucam-site; nunca reset global.');
  process.exit(1);
}
console.log(`✓ sonda dos Sites sem reset: ${Object.keys(demos).length} peças, ${blocos.length} demos, iguais com e sem reset`);
