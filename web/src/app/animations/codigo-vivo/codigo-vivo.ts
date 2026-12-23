import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { highlightCodeLine } from '../../course/code-highlight';
import { LiveCodeConfig, LiveControl, TERMINAL, applyControl, isConsoleLike, fillPreview, shownLines, tabs } from './codigo-vivo-model';
import { NG_COMPONENTE } from './angular-ejemplos';

/**
 * Código vivo: los archivos a la izquierda, la página a la derecha y un paso a la vez.
 * Lo que cambió se resalta; en los pasos «Tu turno» se escribe y la página cambia al instante.
 */
@Component({
  selector: 'app-codigo-vivo',
  templateUrl: './codigo-vivo.html',
  styleUrl: './codigo-vivo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'codigo-vivo' },
})
export class CodigoVivoComponent {
  readonly config = input<LiveCodeConfig>(NG_COMPONENTE);

  readonly index = signal(0);
  readonly value = signal('');
  readonly count = signal(0);
  readonly terminalName = TERMINAL;

  readonly steps = computed(() => this.config().steps);
  readonly step = computed(() => this.steps()[this.index()]);
  readonly total = computed(() => this.steps().length);
  readonly tabs = computed(() => tabs(this.step()));
  readonly lines = computed(() => shownLines(this.steps(), this.index()).map(line => ({
    ...line,
    html: isConsoleLike(this.step().active) ? '' : highlightCodeLine(line.text),
  })));
  /** Normaliza los emojis de marca (✔/✘) a glifos monocromos (✓/✗), coherentes con el resto. */
  clean(s: string): string {
    return (s ?? '').replace(/✔/g, '✓').replace(/✘/g, '✗');
  }

  /** Líneas de error en la terminal (JavaScript, TypeScript, Java y Gradle) se pintan en rojo. */
  isErrorLine(l: string): boolean {
    return /^(TypeError|ReferenceError|SyntaxError|Error|Exception in thread|Caused by:|FAILURE:|BUILD FAILED)/.test(l)
      || /error TS\d|: error:|FAILED$|\[ERROR\]|✘/.test(l);
  }

  readonly preview = computed(() => {
    const html = this.step().preview;
    if (html === undefined) return null;
    // %controles% marca dónde van los controles (por defecto, al final), como en el HTML real.
    const [before, after = ''] = fillPreview(html, this.value(), this.count()).split('%controles%');
    return { before, after };
  });
  readonly url = computed(() => `localhost:4200${this.step().urls?.[this.count()] ?? ''}`);
  readonly isTerminal = computed(() => isConsoleLike(this.step().active));

  constructor() {
    // Al llegar a un paso con campo editable se empieza con su valor inicial.
    effect(() => {
      const step = this.step();
      this.value.set(step.edit?.initial ?? '');
      this.count.set(step.start ?? 0);
    });
  }

  next(): void {
    this.index.update(i => Math.min(i + 1, this.total() - 1));
  }

  previous(): void {
    this.index.update(i => Math.max(i - 1, 0));
  }

  goTo(i: number): void {
    this.index.set(Math.min(Math.max(i, 0), this.total() - 1));
  }

  press(control: Extract<LiveControl, { kind: 'boton' }>): void {
    this.count.update(n => applyControl(n, control));
  }

  onInput(event: Event): void {
    this.value.set((event.target as HTMLInputElement).value);
  }

  onKey(event: KeyboardEvent): void {
    if ((event.target as HTMLElement).tagName === 'INPUT') return;
    if (event.key === 'ArrowRight') { event.preventDefault(); this.next(); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); this.previous(); }
  }
}
