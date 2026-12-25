import { describe, expect, it } from 'vitest';
import { applyControl, changedLines, fillPreview, shownLines } from './codigo-vivo-model';
import * as CAP0 from './angular-ejemplos';
import * as CAP4 from './angular-cap4';
import * as CAP13 from './angular-cap13';
import * as CAP14 from './angular-cap14';
import * as CAPclean_code_18 from './clean-code-18';
import * as CAPsb00 from './spring-boot-00';
import * as CAPsb01 from './spring-boot-01';
import * as CAPsb02 from './spring-boot-02';
import * as CAPsb03 from './spring-boot-03';
import * as CAPsb04 from './spring-boot-04';
import * as CAPsb05 from './spring-boot-05';
import * as CAPsb06 from './spring-boot-06';
import * as CAPsb07 from './spring-boot-07';
import * as CAPsb08 from './spring-boot-08';
import * as CAPsb13 from './spring-boot-13';
import * as CAPsb14 from './spring-boot-14';
import * as CAPsb15 from './spring-boot-15';
import * as CAPsb16 from './spring-boot-16';
import * as CAPsb17 from './spring-boot-17';
import * as CAPsb18 from './spring-boot-18';
import * as CAPsb19rt from './spring-boot-19-realtime';
import * as CAPsb20prot from './spring-boot-20-protocolos';
import * as CAPms12 from './microservicios-12';
import * as CAPmsadr from './microservicios-adr';
import * as CAPms06 from './microservicios-06';
import * as CAPms05 from './microservicios-05';
import * as CAPms04 from './microservicios-04';
import * as CAPms03 from './microservicios-03';
import * as CAPms02 from './microservicios-02';
import * as CAPms01 from './microservicios-01';
import * as CAPms00 from './microservicios-00';
import * as CAPms07 from './microservicios-07';
import * as CAPms08 from './microservicios-08';
import * as CAPms10 from './microservicios-10';
import * as CAPms11 from './microservicios-11';
import * as CAPms13 from './microservicios-13';
import * as CAPms14 from './microservicios-14';
import * as CAPms15 from './microservicios-15';
import * as CAPj00 from './java-00';
import * as CAPj01 from './java-01';
import * as CAPj02 from './java-02';
import * as CAPj03 from './java-03';
import * as CAPj04 from './java-04';
import * as CAPj05 from './java-05';
import * as CAPj06 from './java-06';
import * as CAPj07 from './java-07';
import * as CAPj08 from './java-08';
import * as CAPj09 from './java-09';
import * as CAPj10 from './java-10';
import * as CAPj11 from './java-11';
import * as CAPj12 from './java-12';
import * as CAPj13 from './java-13';
import * as CAPj14 from './java-14';
import * as CAPj15 from './java-15';
import * as CAPsb23 from './spring-boot-23-openapi';
import * as CAPsb24 from './spring-boot-24-lombok';
import * as CAPsb25 from './spring-boot-25-mapstruct';
import * as CAPsb26 from './spring-boot-26-calidad';
import * as CAPfl00 from './flutter-00';
import * as CAPfl01 from './flutter-01';
import * as CAPfl02 from './flutter-02';
import * as CAPfl03 from './flutter-03';
import * as CAPfl04 from './flutter-04';
import * as CAPfl05 from './flutter-05';
import * as CAPfl06 from './flutter-06';
import * as CAPfl07 from './flutter-07';
import * as CAPfl08 from './flutter-08';
import * as CAPfl09 from './flutter-09';
import * as CAPfl10 from './flutter-10';
import * as CAPfl11 from './flutter-11';
import * as CAPfl12 from './flutter-12';
import * as CAPfl13 from './flutter-13';
import * as CAPfl14 from './flutter-14';
import * as CAPfl15 from './flutter-15';
import * as CAPfl16 from './flutter-16';
import * as CAPfl17 from './flutter-17';
import * as CAPfl18 from './flutter-18';
import * as CAPfl19 from './flutter-19';
import * as CAPfl20 from './flutter-20';
import * as CAPfl21 from './flutter-21';
import * as CAPfl22 from './flutter-22';
import * as CAPfl23 from './flutter-23';
import * as CAPfl from './farologistica';
import * as CAPsb12 from './spring-boot-12';
import * as CAPsb11 from './spring-boot-11';
import * as CAPsb10 from './spring-boot-10';
import * as CAPsb09 from './spring-boot-09';
import * as CAPclean_code_17 from './clean-code-17';
import * as CAPclean_code_16 from './clean-code-16';
import * as CAPclean_code_15 from './clean-code-15';
import * as CAPclean_code_14 from './clean-code-14';
import * as CAPclean_code_13 from './clean-code-13';
import * as CAPclean_code_12 from './clean-code-12';
import * as CAPclean_code_11 from './clean-code-11';
import * as CAPclean_code_10 from './clean-code-10';
import * as CAPclean_code_09 from './clean-code-09';
import * as CAPclean_code_08 from './clean-code-08';
import * as CAPclean_code_07 from './clean-code-07';
import * as CAPclean_code_06 from './clean-code-06';
import * as CAPclean_code_05 from './clean-code-05';
import * as CAPclean_code_04 from './clean-code-04';
import * as CAPclean_code_03 from './clean-code-03';
import * as CAPclean_code_02 from './clean-code-02';
import * as CAPclean_code_01 from './clean-code-01';
import * as CAPclean_code_00 from './clean-code-00';
import * as CAPa34 from './angular-a34';
import * as CAPa33 from './angular-a33';
import * as CAPa32 from './angular-a32';
import * as CAPa31 from './angular-a31';
import * as CAPa30 from './angular-a30';
import * as CAPa29 from './angular-a29';
import * as CAPa28 from './angular-a28';
import * as CAPa27 from './angular-a27';
import * as CAPa26 from './angular-a26';
import * as CAPa25 from './angular-a25';
import * as CAPa24 from './angular-a24';
import * as CAPa23 from './angular-a23';
import * as CAPa22 from './angular-a22';
import * as CAPa21 from './angular-a21';
import * as CAPa20 from './angular-a20';
import * as CAPa19 from './angular-a19';
import * as CAPa18 from './angular-a18';
import * as CAPa17 from './angular-a17';
import * as CAPa16 from './angular-a16';
import * as CAPa15 from './angular-a15';
import * as CAPa14 from './angular-a14';
import * as CAPa13 from './angular-a13';
import * as CAPa12 from './angular-a12';
import * as CAPa11 from './angular-a11';
import * as CAPa10 from './angular-a10';
import * as CAPa09 from './angular-a09';
import * as CAPa08 from './angular-a08';
import * as CAPa07 from './angular-a07';
import * as CAPa06 from './angular-a06';
import * as CAPa05 from './angular-a05';
import * as CAPa04 from './angular-a04';
import * as CAPfundamentos from './angular-fundamentos';
import * as CAPts from './angular-ts';
import * as CAPjs from './angular-js';
import { NG_COMPONER, NG_INTERPOLACION } from './angular-ejemplos';
import { LiveCodeConfig } from './codigo-vivo-model';

const ALL = [...Object.values(CAP0), ...Object.values(CAP4), ...Object.values(CAP13), ...Object.values(CAP14), ...Object.values(CAPjs), ...Object.values(CAPts), ...Object.values(CAPfundamentos), ...Object.values(CAPa04), ...Object.values(CAPa05), ...Object.values(CAPa06), ...Object.values(CAPa07), ...Object.values(CAPa08), ...Object.values(CAPa09), ...Object.values(CAPa10), ...Object.values(CAPa11), ...Object.values(CAPa12), ...Object.values(CAPa13), ...Object.values(CAPa14), ...Object.values(CAPa15), ...Object.values(CAPa16), ...Object.values(CAPa17), ...Object.values(CAPa18), ...Object.values(CAPa19), ...Object.values(CAPa20), ...Object.values(CAPa21), ...Object.values(CAPa22), ...Object.values(CAPa23), ...Object.values(CAPa24), ...Object.values(CAPa25), ...Object.values(CAPa26), ...Object.values(CAPa27), ...Object.values(CAPa28), ...Object.values(CAPa29), ...Object.values(CAPa30), ...Object.values(CAPa31), ...Object.values(CAPa32), ...Object.values(CAPa33), ...Object.values(CAPa34), ...Object.values(CAPclean_code_00), ...Object.values(CAPclean_code_01), ...Object.values(CAPclean_code_02), ...Object.values(CAPclean_code_03), ...Object.values(CAPclean_code_04), ...Object.values(CAPclean_code_05), ...Object.values(CAPclean_code_06), ...Object.values(CAPclean_code_07), ...Object.values(CAPclean_code_08), ...Object.values(CAPclean_code_09), ...Object.values(CAPclean_code_10), ...Object.values(CAPclean_code_11), ...Object.values(CAPclean_code_12), ...Object.values(CAPclean_code_13), ...Object.values(CAPclean_code_14), ...Object.values(CAPclean_code_15), ...Object.values(CAPclean_code_16), ...Object.values(CAPclean_code_17), ...Object.values(CAPsb00), ...Object.values(CAPsb01), ...Object.values(CAPsb02), ...Object.values(CAPsb03), ...Object.values(CAPsb04), ...Object.values(CAPsb05), ...Object.values(CAPsb06), ...Object.values(CAPsb07), ...Object.values(CAPsb08), ...Object.values(CAPsb13), ...Object.values(CAPsb14), ...Object.values(CAPsb15), ...Object.values(CAPsb16), ...Object.values(CAPsb17), ...Object.values(CAPsb18), ...Object.values(CAPsb19rt), ...Object.values(CAPsb20prot), ...Object.values(CAPms12), ...Object.values(CAPmsadr), ...Object.values(CAPms06), ...Object.values(CAPms05), ...Object.values(CAPms04), ...Object.values(CAPms03), ...Object.values(CAPms02), ...Object.values(CAPms01), ...Object.values(CAPms00), ...Object.values(CAPsb12), ...Object.values(CAPsb11), ...Object.values(CAPsb10), ...Object.values(CAPsb09), ...Object.values(CAPclean_code_18), ...Object.values(CAPfl), ...Object.values(CAPms07), ...Object.values(CAPms08), ...Object.values(CAPms10), ...Object.values(CAPms11), ...Object.values(CAPms13), ...Object.values(CAPms14), ...Object.values(CAPms15), ...Object.values(CAPj00), ...Object.values(CAPj01), ...Object.values(CAPj02), ...Object.values(CAPj03), ...Object.values(CAPj04), ...Object.values(CAPj05), ...Object.values(CAPj06), ...Object.values(CAPj07), ...Object.values(CAPj08), ...Object.values(CAPj09), ...Object.values(CAPj10), ...Object.values(CAPj11), ...Object.values(CAPj12), ...Object.values(CAPj13), ...Object.values(CAPj14), ...Object.values(CAPj15), ...Object.values(CAPsb23), ...Object.values(CAPsb24), ...Object.values(CAPsb25), ...Object.values(CAPsb26), ...Object.values(CAPfl00), ...Object.values(CAPfl01), ...Object.values(CAPfl02), ...Object.values(CAPfl03), ...Object.values(CAPfl04), ...Object.values(CAPfl05), ...Object.values(CAPfl06), ...Object.values(CAPfl07), ...Object.values(CAPfl08), ...Object.values(CAPfl09), ...Object.values(CAPfl10), ...Object.values(CAPfl11), ...Object.values(CAPfl12), ...Object.values(CAPfl13), ...Object.values(CAPfl14), ...Object.values(CAPfl15), ...Object.values(CAPfl16), ...Object.values(CAPfl17), ...Object.values(CAPfl18), ...Object.values(CAPfl19), ...Object.values(CAPfl20), ...Object.values(CAPfl21), ...Object.values(CAPfl22), ...Object.values(CAPfl23)] as LiveCodeConfig[];

describe('código vivo: modelo', () => {
  it('resalta solo las líneas nuevas respecto al paso anterior', () => {
    expect(changedLines(undefined, 'a\nb')).toEqual([]);
    expect(changedLines('a\nb', 'a\nx\nb')).toEqual([1]);
    expect(changedLines('a', 'a\na')).toEqual([1]);
    expect(changedLines('a', 'a\n\n')).toEqual([]);
  });

  it('escapa lo que escribe el estudiante antes de ponerlo en la página', () => {
    expect(fillPreview('<h1>%valor%</h1>', '<img src=x onerror=alert(1)>')).toBe('<div class="cv-h1">&lt;img src=x onerror=alert(1)&gt;</div>');
    expect(fillPreview('<p>%valor% y %valor%</p>', 'Ana')).toBe('<p>Ana y Ana</p>');
    expect(fillPreview('<p>%n% y %n*2%</p>', '', 3)).toBe('<p>3 y 6</p>');
    expect(fillPreview('<p>%n*10%</p>', '', 4)).toBe('<p>40</p>');
    expect(fillPreview('<p class="%n<2?rojo%">x</p>', '', 1)).toBe('<p class="rojo">x</p>');
    expect(fillPreview('<p class="%n<2?rojo%">x</p>', '', 2)).toBe('<p class="">x</p>');
    expect(fillPreview('<p class="%n===1?on%">x</p>', '', 1)).toBe('<p class="on">x</p>');
    expect(fillPreview('<p class="%n!==2?oculto%">x</p>', '', 2)).toBe('<p class="">x</p>');
    expect(fillPreview('<ul>%items:Tarea <b>%</ul>', '', 2)).toBe('<ul><li>Tarea &lt;b&gt; 1</li><li>Tarea &lt;b&gt; 2</li></ul>');
    expect(fillPreview('<ul>%items:Tarea%</ul>', '', 0)).toBe('<ul></ul>');
    expect(fillPreview('<p class="%vacio?x%">a</p>', '')).toBe('<p class="x">a</p>');
    expect(fillPreview('<p class="%lleno?x%">a</p>', '')).toBe('<p class="">a</p>');
    expect(fillPreview('<p class="%email-mal?x%">a</p>', 'ana@')).toBe('<p class="x">a</p>');
    expect(fillPreview('<p class="%email-mal?x%">a</p>', 'ana@correo.com')).toBe('<p class="">a</p>');
    expect(fillPreview('<p class="%email-mal?x%">a</p>', '')).toBe('<p class="">a</p>');
  });

  it('los botones de la página respetan el paso, el mínimo y el máximo', () => {
    expect(applyControl(16, { kind: 'boton', text: 'A+', op: 'sumar', paso: 4, max: 32 })).toBe(20);
    expect(applyControl(32, { kind: 'boton', text: 'A+', op: 'sumar', paso: 4, max: 32 })).toBe(32);
    expect(applyControl(0, { kind: 'boton', text: '-', op: 'restar' })).toBe(0);
    expect(applyControl(0, { kind: 'boton', text: 'x', op: 'alternar' })).toBe(1);
    expect(applyControl(1, { kind: 'boton', text: 'x', op: 'alternar' })).toBe(0);
    expect(applyControl(0, { kind: 'boton', text: 'Listo', op: 'poner', valor: 2 })).toBe(2);
  });

  it('marca la línea editable con lo que va antes y después del campo', () => {
    const steps = NG_INTERPOLACION.steps;
    const lines = shownLines(steps, steps.length - 1);
    const editable = lines.filter(l => l.edit);
    expect(editable).toHaveLength(1);
    expect(editable[0].edit).toEqual({ prefix: "  nombre = '", suffix: "';" });
    expect(editable[0].text).toBe("  nombre = 'Ana';");
  });

  it('en cada ejemplo el archivo activo existe y lo resaltado está dentro del archivo', () => {
    for (const config of ALL) {
      config.steps.forEach((step, i) => {
        const file = step.files.find(f => f.name === step.active);
        expect(file, `${config.title}, paso ${i + 1}`).toBeTruthy();
        const count = file!.code.split('\n').length;
        for (const n of step.highlight ?? []) expect(n).toBeLessThan(count);
        if (step.edit) {
          const line = step.files.find(f => f.name === step.edit!.file)!.code.split('\n')[step.edit.line];
          expect(line).toBe(`${step.edit.prefix}${step.edit.initial}${step.edit.suffix}`);
        }
      });
    }
  });

  it('compara con la última vez que apareció el archivo, aunque el paso anterior no lo mostrara', () => {
    const steps = NG_COMPONER.steps;
    const i = steps.findIndex(s => s.active === 'app.html');
    const changed = shownLines(steps, i).filter(l => l.changed).map(l => l.text);
    expect(changed).toEqual(['<app-saludo />']);
  });

  it('al importar Saludo se resalta exactamente la línea del import', () => {
    const steps = NG_COMPONER.steps;
    const i = steps.findIndex(s => s.caption.includes('primero se importa'));
    const changed = shownLines(steps, i).filter(l => l.changed).map(l => l.text);
    expect(changed).toEqual(["import { Saludo } from './saludo/saludo';"]);
  });
});
