import { LiveCodeConfig } from './codigo-vivo-model';

// Las salidas provienen de la ejecución real en laboratorio local aislado (127.0.0.1).

export const CIBER6_BURP: LiveCodeConfig = {
  title: 'Intercepción HTTP: lo que el navegador oculta, el proxy lo ve',
  steps: [
    {
      caption: 'Reenviar la petición con descuento=90 desde un proxy (Burp Repeater) rebaja el cobro en v1.',
      files: [{ name: 'burp_proxy_lab.py', code: 'repeater("/v1/comprar", {"producto": "curso", "descuento": 90})' }],
      active: 'burp_proxy_lab.py',
      output: { cmd: 'python3 burp_proxy_lab.py', lines: ['v1 manipulado: 200 {"total": 10}'] },
    },
    {
      caption: 'El endpoint endurecido v2 ignora o rechaza precios y descuentos enviados por el cliente.',
      files: [{ name: 'burp_proxy_lab.py', code: 'repeater("/v2/comprar", {"producto": "curso", "descuento": 90})' }],
      active: 'burp_proxy_lab.py',
      output: { cmd: 'python3 burp_proxy_lab.py', lines: ['v2 manipulado: 400 {"error": "descuento no aceptado desde cliente"}', 'v2 legitimo: 200 {"total": 100}'] },
    },
  ],
};

export const CIBER6_PHISHING: LiveCodeConfig = {
  title: 'Phishing defensivo: leer cabeceras antes de abrir un enlace',
  steps: [
    {
      caption: 'From y Return-Path no coinciden, SPF/DMARC fallan y el enlace apunta a otro dominio.',
      files: [{ name: 'analizar_correo.py', code: 'Authentication-Results: mx.local; spf=fail; dkim=none; dmarc=fail' }],
      active: 'analizar_correo.py',
      output: { cmd: 'python3 analizar_correo.py', lines: ['Caso 1: VEREDICTO: PHISHING (3 senales) -> From (banco-ejemplo.com) != Return-Path (promociones-externas.invalid); SPF/DMARC fallido; enlace externo: banco-ejemplo.com.acceso-rapido.invalid'] },
    },
    {
      caption: 'Un correo autenticado con SPF, DKIM y DMARC aprobados y enlace del mismo dominio pasa limpio.',
      files: [{ name: 'analizar_correo.py', code: 'Authentication-Results: mx.local; spf=pass; dkim=pass; dmarc=pass' }],
      active: 'analizar_correo.py',
      output: { cmd: 'python3 analizar_correo.py', lines: ['Caso 2: VEREDICTO: LIMPIO (0 senales)'] },
    },
  ],
};

export const CIBER9_METASPLOIT: LiveCodeConfig = {
  title: 'Verificación no destructiva (check) antes y después del parche',
  steps: [
    {
      caption: 'El comprobador lee el banner del servicio local y reporta Appears sin ejecutar explotación.',
      files: [{ name: 'msf_check_sim.py', code: 'check_no_destructivo(levantar("LabHTTP/2.4.49\\n"))' }],
      active: 'msf_check_sim.py',
      output: { cmd: 'python3 msf_check_sim.py', lines: ['Antes: LabHTTP/2.4.49 -> CheckCode::Appears (vulnerable, requiere parche)'] },
    },
    {
      caption: 'Tras actualizar a 2.4.62, el mismo comprobador confirma que el fallo quedó cerrado.',
      files: [{ name: 'msf_check_sim.py', code: 'check_no_destructivo(levantar("LabHTTP/2.4.62\\n"))' }],
      active: 'msf_check_sim.py',
      output: { cmd: 'python3 msf_check_sim.py', lines: ['Despues: LabHTTP/2.4.62 -> CheckCode::Safe (parcheado)'] },
    },
  ],
};

export const CIBER11_CERTIFICACIONES: LiveCodeConfig = {
  title: 'Elegir certificaciones por rol y práctica real',
  steps: [
    {
      caption: 'Cada especialidad combina base teórica con exámenes prácticos de laboratorio.',
      files: [{ name: 'ruta_certificaciones.py', code: 'recomendar("soc")' }],
      active: 'ruta_certificaciones.py',
      output: { cmd: 'python3 ruta_certificaciones.py', lines: ['Inicial: CompTIA Security+ (opcion multiple)', 'Intermedio: BTL1 / CySA+ (practico y analisis)', 'Avanzado: GCIH / CCD (respuesta a incidentes)'] },
    },
  ],
};

export const CIBER12_AD: LiveCodeConfig = {
  title: 'Active Directory: detectar cuentas SPN con RC4 y delegación abierta',
  steps: [
    {
      caption: 'Una cuenta de servicio con cifrado RC4 (0x17) y delegación sin restricción expone el dominio.',
      files: [{ name: 'auditar_ad.py', code: 'if c["spn"] and c["cifrado"] == "0x17": ...' }],
      active: 'auditar_ad.py',
      output: { cmd: 'python3 auditar_ad.py', lines: ["Antes: ['svc_backup: SPN con RC4 (0x17) expuesto a Kerberoasting', 'svc_backup: TRUSTED_FOR_DELEGATION activa']"] },
    },
    {
      caption: 'Al forzar AES (0x12) y retirar la delegación sin restricción, los hallazgos bajan a cero.',
      files: [{ name: 'auditar_ad.py', code: '{"usuario": "svc_backup", "cifrado": "0x12", "delegacion_sin_restriccion": False}' }],
      active: 'auditar_ad.py',
      output: { cmd: 'python3 auditar_ad.py', lines: ['Despues: [] -> hallazgos: 0'] },
    },
  ],
};

export const CIBER14_STRIDE: LiveCodeConfig = {
  title: 'STRIDE: detectar huecos de seguridad antes de programar',
  steps: [
    {
      caption: 'El auditor revisa las seis categorías de STRIDE y señala los controles ausentes.',
      files: [{ name: 'modelo_stride.py', code: 'evaluar({"cifrado_tls", "firma_integridad", "minimo_privilegio"})' }],
      active: 'modelo_stride.py',
      output: { cmd: 'python3 modelo_stride.py', lines: ['Inicial: 3/6 -> faltan: 3 (S (Suplantacion): falta mTLS; R (Repudio): falta registro_inmutable; D (Denegacion): falta rate_limit)'] },
    },
    {
      caption: 'Con todos los controles definidos, la matriz cubre las seis amenazas.',
      files: [{ name: 'modelo_stride.py', code: 'evaluar(set(REQUISITOS.values()))' }],
      active: 'modelo_stride.py',
      output: { cmd: 'python3 modelo_stride.py', lines: ['Endurecido: 6/6 -> faltan: 0'] },
    },
  ],
};

export const CIBER15_CSRF_SSRF: LiveCodeConfig = {
  title: 'Bloquear CSRF con token y SSRF rechazando redes internas',
  steps: [
    {
      caption: 'Sin token anti-CSRF la petición recibe 403; con token válido se autoriza.',
      files: [{ name: 'defensa_csrf_ssrf.py', code: 'validar_csrf(tok, "")\nvalidar_csrf(tok, tok)' }],
      active: 'defensa_csrf_ssrf.py',
      output: { cmd: 'python3 defensa_csrf_ssrf.py', lines: ['CSRF sin token: 403 CSRF bloqueado', 'CSRF valido: 200 accion autorizada'] },
    },
    {
      caption: 'El validador de URL bloquea metadatos de nube (169.254.169.254) y loopback IPv6 (::1).',
      files: [{ name: 'defensa_csrf_ssrf.py', code: 'validar_url_ssrf("http://169.254.169.254/latest/meta-data/")\nvalidar_url_ssrf("http://[::1]/admin")' }],
      active: 'defensa_csrf_ssrf.py',
      output: { cmd: 'python3 defensa_csrf_ssrf.py', lines: ['SSRF metadata: BLOQUEADO (169.254.169.254 red interna)', 'SSRF ipv6: BLOQUEADO (::1 red interna)', 'SSRF externo: PERMITIDO (api.ejemplo.com)'] },
    },
  ],
};

export const CIBER19_RANSOMWARE: LiveCodeConfig = {
  title: 'Entropía alta, archivo canario y restauración verificada con SHA-256',
  steps: [
    {
      caption: 'En reposo la entropía es baja (4.00) y el canario permanece intacto.',
      files: [{ name: 'detector_ransomware.py', code: 'if e > 7.2 or not canario_ok: return "ALERTA ..."' }],
      active: 'detector_ransomware.py',
      output: { cmd: 'python3 detector_ransomware.py', lines: ['Antes: NORMAL (entropia=4.00, canario_intacto=True)'] },
    },
    {
      caption: 'Un cifrado masivo eleva la entropía a 7.80 y altera el canario; se restaura desde respaldo inmutable.',
      files: [{ name: 'detector_ransomware.py', code: 'shutil.copy2(backup / "reporte.txt", base / "reporte.txt")' }],
      active: 'detector_ransomware.py',
      output: { cmd: 'python3 detector_ransomware.py', lines: ['Incidente: ALERTA (entropia=7.80, canario_intacto=False)', 'Restaurado SHA256 coincide: True'] },
    },
  ],
};

export const CIBER19_REVERSING: LiveCodeConfig = {
  title: 'Análisis estático de un binario sin ejecutarlo',
  steps: [
    {
      caption: 'strings y nm extraen indicadores de red y nombres de funciones de una muestra de laboratorio.',
      files: [{ name: 'muestra_lab.c', code: 'const char *INDICADOR = "http://c2.laboratorio.invalid/ping";\nint verificar_licencia(int clave) { return clave == 4242; }' }],
      active: 'muestra_lab.c',
      output: { cmd: 'strings muestra_lab | grep laboratorio.invalid && nm muestra_lab | grep verificar_licencia', lines: ['http://c2.laboratorio.invalid/ping', '_verificar_licencia'] },
    },
    {
      caption: 'Tras strip desaparece el símbolo en nm, pero la cadena sigue visible con strings.',
      files: [{ name: 'terminal.sh', code: 'strip muestra_strip && strings muestra_strip | grep laboratorio.invalid' }],
      active: 'terminal.sh',
      output: { cmd: 'nm muestra_strip | grep verificar_licencia || echo "simbolo oculto tras strip"', lines: ['simbolo oculto tras strip', 'http://c2.laboratorio.invalid/ping'] },
    },
  ],
};
