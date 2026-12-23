/**
 * Código de verificación determinista del certificado.
 * Depende de curso + nombre + nº de capítulos + fecha de emisión, así que
 * una página de verificación puede recomputarlo y confirmar que el código
 * es consistente con esos datos (detecta alteraciones del nombre/curso/fecha).
 * No es un registro central: comprueba coherencia, no matrícula.
 */
export function certVerificationCode(
  trackId: string,
  name: string,
  moduleCount: number,
  issueDate: string,
): string {
  const seed = `${trackId}|${name.trim().toLowerCase()}|${moduleCount}|${issueDate}`;
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  const base = Math.abs(h).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  return `FARO-${trackId.slice(0, 3).toUpperCase()}-${base}`;
}
