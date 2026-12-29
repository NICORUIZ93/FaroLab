import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SIMULATOR_CATALOG, SimulatorArea } from '../animations/simulator-catalog';

const AREAS: Array<'Todos' | SimulatorArea> = [
  'Todos',
  'Electrónica y Circuitos',
  'Control y Señales',
  'Matemáticas y Física',
];

@Component({
  selector: 'app-simulators-page',
  imports: [RouterLink],
  templateUrl: './simulators-page.html',
  styleUrl: './simulators-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SimulatorsPageComponent {
  readonly areas = AREAS;
  readonly selectedArea = signal<'Todos' | SimulatorArea>('Todos');
  readonly query = signal('');

  readonly filtered = computed(() => {
    const area = this.selectedArea();
    const q = this.query()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .trim();

    return SIMULATOR_CATALOG.filter((item) => {
      if (area !== 'Todos' && item.area !== area) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.area} ${item.courseLabel} ${item.summary} ${item.keywords}`
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();
      return hay.includes(q);
    });
  });

  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
