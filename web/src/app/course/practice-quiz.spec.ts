import { checkNumericAnswer, checkTextAnswer, parseNumber, parsePracticeBlock, renderPracticeHtml } from './practice-quiz';

describe('practice-quiz', () => {
  const numeric = parsePracticeBlock(`id: ohm-1
pregunta: Una resistencia de 2 kΩ tiene 10 V. ¿Qué corriente circula?
respuesta: 5
unidad: mA
tolerancia: 2%
pista: Usa I = V/R.
solucion: 10/2000 = 5 mA.`)!;

  it('lee un bloque numérico', () => {
    expect(numeric.id).toBe('ohm-1');
    expect(numeric.answer).toBe(5);
    expect(numeric.unit).toBe('mA');
    expect(numeric.tolerance).toBeCloseTo(0.02);
  });

  it('acepta coma decimal, notación científica y separador de miles', () => {
    expect(parseNumber('0,005')).toBe(0.005);
    expect(parseNumber('5e-3')).toBe(0.005);
    expect(parseNumber('−2,5')).toBe(-2.5);
    expect(parseNumber('1.000,5')).toBe(1000.5);
    expect(parseNumber('1.732')).toBe(1.732);
    expect(parseNumber('0.707')).toBe(0.707);
    expect(parseNumber('1.000.000')).toBe(1000000);
    const raiz = parsePracticeBlock('id: r3\npregunta: raíz de 3\nrespuesta: 1.732')!;
    expect(checkNumericAnswer('1,732', raiz)).toBe('correct');
    expect(checkNumericAnswer('1.73', raiz)).toBe('correct');
    const ohm = parsePracticeBlock('id: k\npregunta: ohmios\nrespuesta: 4700')!;
    expect(checkNumericAnswer('4.700', ohm)).toBe('correct');
    expect(checkNumericAnswer('4.701.000', ohm)).toBe('wrong');
    expect(parseNumber('abc')).toBeNull();
  });

  it('califica con tolerancia y convierte prefijos SI', () => {
    expect(checkNumericAnswer('5', numeric)).toBe('correct');
    expect(checkNumericAnswer('5,05 mA', numeric)).toBe('correct');
    expect(checkNumericAnswer('0,005 A', numeric)).toBe('correct');
    expect(checkNumericAnswer('5000 µA', numeric)).toBe('correct');
    expect(checkNumericAnswer('6', numeric)).toBe('wrong');
    expect(checkNumericAnswer('5 V', numeric)).toBe('unit');
    expect(checkNumericAnswer('cinco', numeric)).toBe('invalid');
  });

  it('acepta fracciones y, con forma: fraccion, exige la fracción simplificada', () => {
    expect(parseNumber('-3/4')).toBe(-0.75);
    expect(parseNumber('1/0')).toBeNull();
    const plain = parsePracticeBlock('id: f0\npregunta: ¿?\nrespuesta: 5/6')!;
    expect(plain.answer).toBeCloseTo(5 / 6);
    expect(checkNumericAnswer('10/12', plain)).toBe('correct');
    const frac = parsePracticeBlock('id: f1\npregunta: ¿?\nrespuesta: -3/4\nforma: fraccion')!;
    expect(frac.fraction).toBe(true);
    expect(checkNumericAnswer('-3/4', frac)).toBe('correct');
    expect(checkNumericAnswer('−3/4', frac)).toBe('correct');
    expect(checkNumericAnswer('-6/8', frac)).toBe('simplify');
    expect(checkNumericAnswer('3/-4', frac)).toBe('simplify');
    expect(checkNumericAnswer('-0,75', frac)).toBe('fraction');
    expect(checkNumericAnswer('3/4', frac)).toBe('wrong');
    const whole = parsePracticeBlock('id: f2\npregunta: ¿?\nrespuesta: 2\nforma: fraccion')!;
    expect(checkNumericAnswer('2', whole)).toBe('correct');
    expect(checkNumericAnswer('4/2', whole)).toBe('simplify');
  });

  it('califica comandos: cualquiera de las opciones, sin importar espacios ni mayúsculas', () => {
    const cmd = parsePracticeBlock('id: c1\npregunta: ¿?\ntexto: npm start\ntexto: ng serve')!;
    expect(cmd.texts).toEqual(['npm start', 'ng serve']);
    expect(checkTextAnswer('  ng   serve ', cmd.texts!)).toBe('correct');
    expect(checkTextAnswer('NPM START', cmd.texts!)).toBe('correct');
    expect(checkTextAnswer('`ng serve`', cmd.texts!)).toBe('correct');
    expect(checkTextAnswer('ng build', cmd.texts!)).toBe('wrong');
    expect(checkTextAnswer('   ', cmd.texts!)).toBe('invalid');
    const pipe = parsePracticeBlock('id: c2\npregunta: ¿?\ntexto: {{ fecha | date }}')!;
    expect(checkTextAnswer('{{fecha|date}}', pipe.texts!)).toBe('correct');
    expect(checkTextAnswer('{{ fecha | time }}', pipe.texts!)).toBe('wrong');
    expect(checkTextAnswer('ngserve', ['ng serve'])).toBe('close');
    expect(checkTextAnswer('{{ fecha  |  date }}', pipe.texts!)).toBe('correct');
  });

  it('lee opción múltiple y exige una correcta', () => {
    const quiz = parsePracticeBlock(`pregunta: ¿Cómo están conectadas?
opciones:
- En serie
- [x] En paralelo`)!;
    expect(quiz.options?.map(o => o.correct)).toEqual([false, true]);
    expect(parsePracticeBlock(`pregunta: ¿Sin correcta?
opciones:
- A
- B`)).toBeNull();
  });

  it('genera HTML solo con clases y los datos en un span', () => {
    const html = renderPracticeHtml(numeric, md => md);
    expect(html).toContain('class="practica-card"');
    expect(html).toContain('practica-meta');
    expect(html).not.toMatch(/data-|\sid=/);
  });
});

describe('respuestas escritas como las escribe una persona', () => {
  const casos: [string, string[], string][] = [
    ['ng s', ['npm start', 'ng serve'], 'correct'],
    ['$ npm run start', ['npm start'], 'correct'],
    ['ng serve --open', ['ng serve'], 'correct'],
    ['npx ng serve', ['ng serve'], 'correct'],
    ['ng build', ['npm start', 'ng serve'], 'wrong'],
    ['docker run -d nginx', ['docker run'], 'correct'],
    ['docker container logs web', ['docker logs'], 'correct'],
    ['docker ps', ['docker run'], 'wrong'],
    ['component', ['@component'], 'correct'],
    ['@Component()', ['component'], 'correct'],
    ['El hook useState', ['usestate'], 'correct'],
    ['queryClient.invalidateQueries()', ['invalidatequeries'], 'correct'],
    ['dist/mi-app/browser', ['dist/<app>/browser', 'browser'], 'correct'],
    ['proyeccion', ['proyección'], 'correct'],
    ['namespace', ['namespaces'], 'correct'],
    ['usestat', ['usestate'], 'close'],
    ['swichMap', ['switchmap'], 'close'],
    ['CMD o ENTRYPOINT', ['cmd'], 'wrong'],
    ['no uses record', ['record'], 'wrong'],
    ['sí', ['no'], 'wrong'],
    ['set', ['$set'], 'wrong'],
    ['<->', ['<->'], 'correct'],
    ['**', ['**'], 'correct'],
  ];
  it.each(casos)('«%s» frente a %j da «%s»', (escrito, validas, esperado) => {
    expect(checkTextAnswer(escrito, validas)).toBe(esperado);
  });
});
