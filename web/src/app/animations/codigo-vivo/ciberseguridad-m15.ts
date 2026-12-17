import { LiveCodeConfig, LiveFile } from './codigo-vivo-model';

// Capítulo 15 de Ciberseguridad: respuesta a incidentes y preservación forense con hashes (Capstone Purple Team).
// Proyecto ~/labs/ciberseguridad/aurora-cyber del curso.

const f = (name: string, ...lines: string[]): LiveFile => ({ name, code: lines.join('\n') });

export const CIBER15_CAPSTONE: LiveCodeConfig = {
  title: 'Ciberseguridad: preservar evidencia forense con huellas SHA-256',
  steps: [
    {
      caption: 'Error forense grave: copiar evidencias sin huella. Si alguien las altera después, no puedes probar que siguen siendo las originales.',
      files: [f('terminal.sh', 'cp docs/informe-pentest.md evidencias/')],
      active: 'terminal.sh',
      output: { cmd: 'cp docs/informe-pentest.md evidencias/', lines: ['(copiada, pero sin forma de probar que no se tocó)'] },
    },
    {
      caption: 'El manifiesto calcula el SHA-256 de cada artefacto. Esa huella es la cadena de custodia: cualquier cambio futuro se detecta al instante.',
      files: [f('capstone_purple_team.py', 'import hashlib, os', 'artefactos = ["docs/reglas-de-combate.md", "docs/informe-pentest.md", "docs/sshd_config.demo", "logs/auth_sample.log"]', 'for ruta in artefactos:', '    if os.path.isfile(ruta):', '        d = hashlib.sha256(open(ruta, "rb").read()).hexdigest()', '        print(f"[PRESERVADO] {ruta:28s} | SHA-256: {d[:20]}...")')],
      active: 'capstone_purple_team.py',
      output: {
        cmd: 'python3 scripts/capstone_purple_team.py',
        lines: [
          '[PRESERVADO] docs/reglas-de-combate.md     | SHA-256: 3f2a1c9b7e4d6a0f5b82...',
          '[PRESERVADO] docs/informe-pentest.md       | SHA-256: a9c4e1f03b7d2856cf90...',
          '[PRESERVADO] docs/sshd_config.demo         | SHA-256: 7b1d9e4c2a6f8305b4e1...',
          '[PRESERVADO] logs/auth_sample.log          | SHA-256: c0ab52f7d913e8640a2c...',
        ],
      },
    },
  ],
};
