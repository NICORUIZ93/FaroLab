// Pruebas de las reglas de calidad: node --test scripts/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { revisarCapitulo, revisarFences, revisarLinealidadTemas, revisarPracticas } from './quality-rules.mjs';
import { extractTrackModuleTopics, normalizeTopicTitle } from './track-topic-parity.mjs';

const piloto = fs.readFileSync(new URL('../public/content/ecuaciones-diferenciales/modulo-2.md', import.meta.url), 'utf8');

test('el capítulo matemático migrado cumple el formato vigente', () => {
  assert.deepEqual(revisarCapitulo(piloto, { disciplina: 'matematicas' }), []);
});

test('en matemáticas los ejemplos pueden ser pasos, prácticas o tablas', () => {
  const sinEjemplos = piloto.replace(
    /(### Tema 6:[\s\S]*?#### Ejemplos)\n[\s\S]*?(?=\n#### Comprueba que funciona)/,
    '$1\n',
  );
  assert.ok(revisarCapitulo(sinEjemplos, { disciplina: 'matematicas' })
    .some(problema => problema.includes('«Practicar con ejercicios de Zill»: «Ejemplos» no tiene contenido')));
});

test('extrae temas del track con sintaxis TypeScript y normaliza tildes', () => {
  const topics = extractTrackModuleTopics(`
    const modules = [
      m(3, 'Pruebas', 'Pruebas', 'Aplicación', '2 h', '#000',
        'Descripción', ['Dónde estamos', 'El error más común: pruebas frágiles'], [], [], [], 'Meta')
    ];
  `);
  assert.deepEqual(topics.get(3), ['Dónde estamos', 'El error más común: pruebas frágiles']);
  assert.equal(normalizeTopicTitle('El error mas comun: pruebas fragiles'), normalizeTopicTitle(topics.get(3)[1]));
});

test('el validador ya no reconoce el formato heredado de seis temas', () => {
  assert.deepEqual(revisarCapitulo('### Tema 1: Para arrancar · Básico · 10 min\nTexto.'), []);
});

test('detecta párrafos largos y repetidos', () => {
  const largo = Array.from({ length: 100 }, (_, i) => `palabra${i}`).join(' ');
  const repetido = 'Este párrafo de ejemplo es bastante largo y aparece dos veces en el mismo capítulo.';
  const md = piloto.replace('### Tema 2:', `${largo}\n\n${repetido}\n\n${repetido}\n\n### Tema 2:`);
  const problemas = revisarCapitulo(md, { disciplina: 'matematicas' });
  assert.ok(problemas.some(p => p.startsWith('párrafo de 100 palabras')));
  assert.ok(problemas.some(p => p.startsWith('párrafo repetido')));
});

const tema = (extra = '') => `### Tema 1: Algo · Básico · 5 min

#### Explicación

Texto corto.${extra}

#### Ejemplos

\`\`\`animacion
ng-componente
\`\`\`

#### Comprueba que funciona

1. Guarda y abre la página. Debes ver: «Hola».

**Si no ves eso:** el archivo no está guardado → guárdalo.
`;

test('formato de temas: explicación, ejemplos y comprueba, sin preguntas', () => {
  assert.deepEqual(revisarCapitulo(tema()), []);
  const sinComprueba = tema().replace(/#### Comprueba[\s\S]*$/, '');
  assert.ok(revisarCapitulo(sinComprueba).some(p => p.includes('debe tener, en orden')));
  const sinEjemplos = tema().replace(/#### Ejemplos[\s\S]*$/, '');
  assert.ok(revisarCapitulo(sinEjemplos).some(p => p.includes('debe tener, en orden')));
  const conPreguntas = tema() + '\n#### Ejercicios\n\nTexto.\n';
  assert.ok(revisarCapitulo(conPreguntas).some(p => p.includes('debe tener, en orden')));
});

test('formato de temas: los enlaces externos solo van en «Para ir más allá»', () => {
  assert.ok(revisarCapitulo(tema(' Ver [la guía](https://angular.dev).')).some(p => p.startsWith('enlace externo')));
  assert.deepEqual(revisarCapitulo(tema('\n\n**Para ir más allá:** [la guía](https://angular.dev).')), []);
  // Dentro de un bloque de código es texto de ejemplo.
  assert.deepEqual(revisarCapitulo(tema('\n\n```text\n[la guía](https://angular.dev)\n```')), []);
});

test('en cursos de proyecto los diagramas Mermaid pueden acompañar los ejemplos', () => {
  const conDiagrama = tema().replace(
    /```animacion\nng-componente\n```/,
    '```mermaid\nflowchart LR\n  Pedido --> Entrega\n```',
  );
  assert.deepEqual(revisarCapitulo(conDiagrama, { disciplina: 'proyecto' }), []);
  const sinVisual = conDiagrama.replace(/```mermaid[\s\S]*?```/, '');
  assert.ok(revisarCapitulo(sinVisual, { disciplina: 'proyecto' })
    .some(problema => problema.includes('animación o un diagrama Mermaid')));
});

test('revisarFences detecta cierres extra y bloques sin cerrar respetando anidación', () => {
  assert.deepEqual(revisarFences('```bash\necho ok\n```\n'), []);
  assert.deepEqual(revisarFences('````markdown\n```mermaid\nflowchart LR\n  A --> B\n```\n````\n'), []);
  const extraClose = [
    '```salida',
    '"pedido normal"',
    '"pedido grande"',
    '```',
    '"pedido grande"',
    '```',
    '',
    '```json',
    '{}',
    '```',
  ].join('\n');
  const problemasExtra = revisarFences(extraClose);
  assert.ok(problemasExtra.some(p => p.includes('bloque de código desbalanceado') && p.includes('```json')));
  const sinCerrar = '```bash\necho hola\n';
  assert.ok(revisarFences(sinCerrar).some(p => p.includes('bloque de código sin cerrar')));
});

test('revisarPracticas valida formato compatible con practice-quiz.ts', () => {
  const valida = '```practica\nid: p1\npregunta: ¿2+2?\nopciones:\n- [x] 4\n- 5\nsolucion: Suma básica.\n```\n';
  assert.deepEqual(revisarPracticas(valida), []);
  const invalida = '```practica\nid: p2\npregunta: ¿2+2?\nopciones:\n- 4 *\n- 5\nexplicacion: Suma básica.\n```\n';
  const probs = revisarPracticas(invalida);
  assert.ok(probs.some(p => p.includes('explicacion:')));
  assert.ok(probs.some(p => p.includes('marcada con «*»')));
  assert.ok(probs.some(p => p.includes('sin ninguna respuesta marcada con [x]')));
  const partida = '```practica\nid: p3\npregunta: ¿Dónde?\nopciones:\n- [x] donde \\(\n- G\n- =1\\)\n```\n';
  assert.ok(revisarPracticas(partida).some(p => p.includes('LaTeX desbalanceados')));
});

test('revisarLinealidadTemas detecta retrocesos de nivel, numeración rota y referencias adelantadas', () => {
  const ok = '### Tema 1: A · Fundamentos · 15 min\n\n### Tema 2: B · Aplicación · 20 min\n';
  assert.deepEqual(revisarLinealidadTemas(ok), []);
  const roto = '### Tema 1: A · Integración · 15 min\n\nTexto (lo verás en el Tema 3).\n\n### Tema 1: B · Fundamentos · 10 min\n';
  const probs = revisarLinealidadTemas(roto);
  assert.ok(probs.some(p => p.includes('retroceso de nivel')));
  assert.ok(probs.some(p => p.includes('numeración de temas discontinua')));
  assert.ok(probs.some(p => p.includes('referencia adelantada')));
});
