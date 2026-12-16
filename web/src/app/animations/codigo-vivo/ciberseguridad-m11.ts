import { LiveCodeConfig } from './codigo-vivo-model';

export const CIBER11_HALLAZGO: LiveCodeConfig = {
  title: 'Anatomía de un hallazgo completo',
  steps: [
    {
      caption: 'Un validador comprueba que no falte ningún campo: el H-01 es publicable, el H-02 no tiene pasos, evidencia ni remediación.',
      files: [{ name: 'hallazgo.py', code: 'CAMPOS = ["id", "titulo", "activo", "cvss", "pasos", "evidencia", "remediacion"]\n\ndef faltantes(h):\n    return [c for c in CAMPOS if not h.get(c)]' }],
      active: 'hallazgo.py',
      output: { cmd: 'python3 hallazgo.py', lines: ['H-01 faltan: nada, publicable', "H-02 faltan: ['pasos', 'evidencia', 'remediacion']"] },
    },
    {
      caption: 'El mismo hallazgo con forma de informe: título con severidad, activo, pasos numerados, evidencia y remediación.',
      files: [{ name: 'formato.py', code: 'def a_markdown(h):\n    ...\n    for i, paso in enumerate(h["pasos"], 1):\n        lineas.append(f"{i}. {paso}")' }],
      active: 'formato.py',
      output: { cmd: 'python3 formato.py', lines: ['### H-01 · Inyección SQL en el login (CVSS 9.8)', '**Activo:** app-web (127.0.0.1:8085)', '1. enviar \' OR \'1\'=\'1 en el campo clave'] },
    },
  ],
};

export const CIBER11_RESUMEN: LiveCodeConfig = {
  title: 'Resumen ejecutivo sin jerga',
  steps: [
    {
      caption: 'Se cuenta por franja de severidad y se escribe la frase de riesgo: dos críticos piden acción inmediata.',
      files: [{ name: 'resumen.py', code: 'def franja(cvss):\n    if cvss >= 9.0: return "critica"\n    if cvss >= 7.0: return "alta"\n    if cvss >= 4.0: return "media"\n    return "baja"' }],
      active: 'resumen.py',
      output: { cmd: 'python3 resumen.py', lines: ['Hallazgos: 5 (2 críticos, 1 altos, 1 medios, 1 bajos)', 'Riesgo: 2 hallazgos críticos requieren acción en 24-48 horas.'] },
    },
    {
      caption: 'Con hallazgos pero ninguno crítico, la frase cambia a remediación programable: el mensaje se ajusta a la gravedad real.',
      files: [{ name: 'resumen.py', code: 'if conteo["critica"]:\n    print("... requieren acción en 24-48 horas.")\nelse:\n    print("... sin hallazgos críticos; remediación programable.")' }],
      active: 'resumen.py',
      output: { cmd: 'resumen con 5.0 y 3.0', lines: ['Hallazgos: 2 (0 críticos, 0 altos, 1 medios, 1 bajos)', 'Riesgo: sin hallazgos críticos; remediación programable.'] },
    },
  ],
};

export const CIBER11_RETEST: LiveCodeConfig = {
  title: 'Retest y tasa de cierre',
  steps: [
    {
      caption: 'El retest vuelve a probar cada hallazgo: tres de cuatro cerrados son 75% de cierre, y el H-03 es lo que resta.',
      files: [{ name: 'retest.py', code: 'cerrados = sum(1 for h in hallazgos if h["estado"] == "cerrado")\npct = round(100 * cerrados / total) if total else 0' }],
      active: 'retest.py',
      output: { cmd: 'python3 retest.py', lines: ['H-03: abierto', 'cierre: 3/4 (75%)'] },
    },
    {
      caption: 'Un hallazgo solo cierra si el retest no lo reproduce; si lo reproduce, vuelve a abierto y la métrica no sube.',
      files: [{ name: 'retest.py', code: 'r = [{"id":"H-03","estado":"abierto"}, {"id":"H-05","estado":"cerrado"}]' }],
      active: 'retest.py',
      output: { cmd: 'tasa_cierre(r)', lines: ['cierre: 1/2 (50%)'] },
    },
  ],
};
