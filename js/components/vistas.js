/** Reúne las imágenes de un estudio para el visor: imagen/corte principal, mapa de calor y miniaturas de los cortes. */
import { urlImagen, urlCalor, urlMiniatura } from '../core/api.js';

/**
 * @param {object} rx RadiografiaDto
 * @param {object|null} det DeteccionDto más reciente
 * @param {{src?: string|null}} o  `src`: imagen ya disponible en el navegador (evita descargarla otra vez)
 * @returns {Promise<{src:string|null, srcCalor:string|null, cortes:Array, nCortes:number}>}
 */
export async function cargarVistas(rx, det, { src = null } = {}) {
  const principal = src ?? (await urlImagen(rx.id).catch(() => null))?.url ?? null;
  const calor = det?.tieneCalor && det.imagenValida !== false ? await urlCalor(rx.id).catch(() => null) : null;

  let cortes = [];
  const indices = det?.cortesVista;
  if (det && Array.isArray(indices) && indices.length > 1) {
    const minis = await Promise.all(indices.map((_, i) => urlMiniatura(det.id, i).catch(() => null)));
    cortes = indices.map((indice, i) => (minis[i] ? { src: minis[i].url, indice, principal: indice === det.corteRepresentativo } : null)).filter(Boolean);
    if (!cortes.some((c) => c.principal) && cortes.length) cortes[0].principal = true;
  }
  return { src: principal, srcCalor: calor?.url ?? null, cortes, nCortes: det?.nCortes ?? 1 };
}

/** Texto cuando el estudio no es una imagen directa y todavía no hay vista previa. */
export function textoSinImagen(rx) {
  const f = rx?.archivo?.formato;
  const que = { pdf: 'El PDF', dicom: 'El archivo DICOM', nifti: 'El volumen NIfTI', zip: 'El ZIP' }[f] || 'El estudio';
  return `${que} está guardado. Pulsa «Analizar con la IA» para extraer los cortes y ver la imagen.`;
}
