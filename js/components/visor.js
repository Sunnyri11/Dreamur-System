/**
 * Visor de imagen con las zonas sospechosas dibujadas encima (coordenadas normalizadas 0..1).
 * Opcional: vista de calor (mapa de calor de la IA) y tira de cortes cuando el estudio es un PDF, DICOM, NIfTI o ZIP.
 */
import { esc } from '../core/format.js';
import { icono } from '../core/icons.js';

const n2 = (n) => (n * 100).toFixed(2);

/**
 * @param {{src?:string|null, srcCalor?:string|null, zonas?:Array, cortes?:Array<{src:string, indice:number, principal?:boolean}>,
 *          nCortes?:number, escaneando?:boolean, invalida?:boolean, alt?:string, sinImagen?:string}} o
 * `srcCalor`: imagen con el mapa de calor (activa el interruptor «Vista de calor»).
 * `cortes`: miniaturas de los cortes analizados (la principal es la que tiene calor y zonas).
 * `sinImagen`: texto cuando no hay imagen que mostrar (p. ej. un PDF aún no analizado).
 * `escaneando` activa la línea de barrido mientras la IA trabaja; `invalida` pinta el marco en ámbar.
 */
export function visor({ src = null, srcCalor = null, zonas = [], cortes = [], nCortes = 1, escaneando = false, invalida = false,
  alt = 'Imagen del estudio', sinImagen = 'Estudio guardado. La imagen se verá cuando la IA lo analice.' } = {}) {
  const clases = ['visor', escaneando && 'escaneando', invalida && 'invalida', zonas.length && 'hallazgo'].filter(Boolean).join(' ');
  const marcas = zonas.map((z, i) => `
    <div class="zona ${z.y < 0.08 ? 'borde' : ''}" style="left:${n2(z.x)}%;top:${n2(z.y)}%;width:${n2(z.ancho)}%;height:${n2(z.alto)}%">
      <span>Zona ${i + 1}${z.puntaje != null ? ` · ${Math.round(z.puntaje * 100)}%` : ''}</span>
    </div>`).join('');

  const lienzo = src
    ? `<div class="lienzo"><img src="${esc(src)}" alt="${esc(alt)}" draggable="false"
         data-src-corte="${esc(src)}" ${srcCalor ? `data-src-calor="${esc(srcCalor)}"` : ''}><div class="zonas">${marcas}</div></div>`
    : `<div class="sin-imagen" role="img" aria-label="${esc(sinImagen)}">${icono('documento')}<p>${esc(sinImagen)}</p></div>`;

  const hayCortes = cortes.length > 1;
  const tira = hayCortes ? `
    <div class="cortes-tira" role="group" aria-label="Cortes analizados">
      <div class="dim" style="font-size:var(--t-xs)">Cortes analizados (${cortes.length}${nCortes > cortes.length ? ` de ${nCortes}` : ''}). El mapa de calor y las zonas son del corte principal.</div>
      <div class="tira">${cortes.map((c, i) => `
        <button type="button" class="mini ${c.principal ? 'principal' : ''}" data-mini="${esc(c.src)}" data-principal="${c.principal ? 1 : 0}"
          aria-label="Corte ${c.indice + 1}${c.principal ? ' (principal)' : ''}" title="Corte ${c.indice + 1}${c.principal ? ' · principal' : ''}">
          <img src="${esc(c.src)}" alt="" loading="lazy"><span>${c.indice + 1}</span></button>`).join('')}</div>
    </div>` : '';

  const barra = (src && (zonas.length || srcCalor)) ? `<div class="visor-barra">
      <div class="visor-controles">
        ${zonas.length ? `<label class="interruptor"><input type="checkbox" data-zonas checked> Mostrar zonas marcadas por la IA</label>` : ''}
        ${srcCalor ? `<label class="interruptor" title="Muestra en colores dónde se fijó la IA (rojo = más atención). No es una imagen infrarroja ni mide el tumor."><input type="checkbox" data-calor> Vista de calor</label>` : ''}
      </div>
      ${zonas.length ? `<span class="dim" style="font-size:var(--t-xs)">${zonas.length} zona${zonas.length === 1 ? '' : 's'} sospechosa${zonas.length === 1 ? '' : 's'}</span>` : ''}
    </div>` : '';

  return `
    <div class="${clases}" data-visor>${lienzo}</div>
    ${barra}${tira}`;
}

/** Conecta los interruptores del visor y la tira de cortes. Llamar después de insertar el visor en el DOM. */
export function activarVisor(raiz) {
  const img = raiz.querySelector('[data-visor] .lienzo > img');
  const zonasEl = raiz.querySelector('[data-visor] .zonas');
  const swZ = raiz.querySelector('[data-zonas]');
  const swC = raiz.querySelector('[data-calor]');
  let verMini = false;                         // true mientras se mira un corte que no es el principal

  const aplicar = () => {
    if (!img) return;
    const calor = !!swC?.checked && !verMini;
    // El mapa de calor ya trae dibujadas las zonas: se ocultan las cajas propias para no duplicarlas.
    if (zonasEl) zonasEl.hidden = verMini || calor || (swZ && !swZ.checked);
    if (!verMini) img.src = calor ? img.dataset.srcCalor : img.dataset.srcCorte;
    if (swC) swC.disabled = verMini;
    if (swZ) swZ.disabled = verMini || calor;
  };
  swZ?.addEventListener('change', aplicar);
  swC?.addEventListener('change', aplicar);

  raiz.querySelectorAll('[data-mini]').forEach((b) => b.addEventListener('click', () => {
    if (!img) return;
    raiz.querySelectorAll('[data-mini]').forEach((x) => x.classList.toggle('activa', x === b));
    verMini = b.dataset.principal !== '1';
    if (verMini) img.src = b.dataset.mini;
    aplicar();
  }));
  aplicar();
}
