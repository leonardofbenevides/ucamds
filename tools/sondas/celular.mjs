// No telefone, o conteúdo cabe no cartão — a 320 e a 390px, com toque?
//
// A `rolagem` pergunta se a PÁGINA rola de lado; esta pergunta o que a
// rolagem não vê: o que passa da borda de um ancestral que RECORTA
// (overflow hidden/clip) some sem rolagem nenhuma. Foi assim que o total
// dos Recebimentos ficou 444px fora do cartão, o CNPJ do Sicoob 29px e a hora
// da linha do tempo 12px (varredura de 02–03/12 e 11/12/2026). Ancestral que
// ROLA não conta: aba, chip e tabela larga ficam ao alcance do dedo.
//
// Mais três defeitos da tabela empilhada em cartão:
//   - célula espremida: menos de 40px de largura com texto dentro;
//   - cartão que abre com "—": a célula-título vazia vira o nome do cartão;
//   - lista sem nome: o select da barra compacta com o rótulo sumido.
//
// O toque é emulado por Emulation.setTouchEmulationEnabled (o `mobile: true`
// do vai()). setEmulatedMedia com pointer/hover NÃO muda o matchMedia neste
// Chrome — a primeira versão da sonda media a versão de mouse sem saber; por
// isso ela confere (hover: none) antes de medir.

export const nome = 'celular';
export const pergunta = 'a 320 e 390px com toque, algo passa da borda de quem recorta, espreme ou some?';

const LARGURAS = [
  { largura: 320, altura: 720, mobile: true },
  { largura: 390, altura: 844, mobile: true },
];

const MEDE = `(() => {
  if (!matchMedia('(hover: none)').matches) return ['toque não emulado'];
  const out = [];
  const raiz = document.querySelector('.ucam-corpo') || document.body;
  const nome = (e) => (typeof e.className === 'string' && e.className.trim() ? e.className.trim().split(/\\s+/)[0] : e.tagName.toLowerCase());
  const FORA = '.td--selecao, .td--acoes, .td--expansor';
  // 1. célula espremida no cartão
  raiz.querySelectorAll('.ucam-table tbody tr > :is(td, th)').forEach((c) => {
    const r = c.getBoundingClientRect();
    if (r.width > 0 && r.width < 40 && c.textContent.trim().length > 3 && !c.matches(FORA)) out.push('espremida: ' + (c.getAttribute('data-label') || nome(c)));
  });
  // 2. o que passa da borda de quem recorta sem rolar
  const corte = (e) => {
    for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
      const ox = getComputedStyle(a).overflowX;
      if (ox !== 'visible') return { a, rola: ox === 'auto' || ox === 'scroll' };
    }
    return null;
  };
  raiz.querySelectorAll('*').forEach((e) => {
    const r = e.getBoundingClientRect();
    if (!r.width || !e.offsetParent || e.closest('.ucam-sr-only, [hidden], [aria-hidden=true]')) return;
    const c = corte(e);
    if (!c || c.rola) return;
    const ar = c.a.getBoundingClientRect();
    if (r.right > ar.right + 2 && ar.width > 40) out.push('cortado: ' + nome(e) + ' em ' + nome(c.a));
  });
  // 2b. TEXTO solto que passa da borda (11/12/2026): "2026.0206 a 2026.0…"
  // nos Lotes do Diploma era texto direto da célula, sem elemento — a medida
  // por elemento não via. Reticências declaradas (text-overflow) são escolha.
  const tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let t = tw.nextNode(); t; t = tw.nextNode()) {
    const e = t.parentElement;
    if (!t.textContent.trim() || !e || !e.offsetParent || e.closest('.ucam-sr-only, [hidden], [aria-hidden=true]')) continue;
    const rg = document.createRange(); rg.selectNodeContents(t);
    const r = rg.getBoundingClientRect();
    if (!r.width) continue;
    let c = null;
    for (let a = e; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflowX !== 'visible') { c = { a, rola: s.overflowX === 'auto' || s.overflowX === 'scroll', reticencia: s.textOverflow === 'ellipsis' }; break; }
    }
    if (!c || c.rola || c.reticencia) continue;
    const ar = c.a.getBoundingClientRect();
    if (r.right > ar.right + 2 && ar.width > 40) out.push('texto cortado: "' + t.textContent.trim().slice(0, 24) + '" em ' + nome(c.a));
  }
  // 3. cartão que abre com travessão
  raiz.querySelectorAll('.ucam-table tbody tr').forEach((tr) => {
    const t = tr.querySelector(':scope > th[scope=row]') || tr.querySelector(':scope > :not(' + FORA + ')');
    if (t && /^[—–-]$/.test(t.innerText.trim())) out.push('cartão abre com "—": ' + (t.getAttribute('data-label') || ''));
  });
  // 4. select da barra compacta sem rótulo à vista
  raiz.querySelectorAll('.ucam-toolbar--compacta .ucam-field').forEach((f) => {
    const sel = f.querySelector('.ucam-select-trigger, select');
    const l = f.querySelector('.ucam-field__label');
    if (sel && l && l.getBoundingClientRect().height < 4) out.push('lista sem nome: ' + l.textContent.trim());
  });
  return [...new Set(out)];
})()`;

export async function roda(p, { url }) {
  const achados = [];
  const vistos = new Set();
  for (const v of LARGURAS) {
    await p.vai(url(), v);
    for (const chave of await p.ev(MEDE)) {
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      achados.push({ chave, detalhe: `a ${v.largura}px` });
    }
  }
  return achados;
}
