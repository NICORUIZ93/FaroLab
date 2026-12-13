import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { OfflineLibraryService } from './offline-library.service';
import type { CourseModule } from './course-module.model';

describe('OfflineLibraryService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    TestBed.configureTestingModule({});
  });

  it('descarga lecciones y activos referenciados y persiste el estado guardado', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(input => {
      const url = String(input);
      if (url.endsWith('.md')) {
        return Promise.resolve(new Response('Ver ![fig](/content/figures/demo.svg)', { status: 200 }));
      }
      return Promise.resolve(new Response('<svg></svg>', { status: 200 }));
    });

    const service = TestBed.inject(OfflineLibraryService);
    const mod = { id: 0 } as CourseModule;
    await service.saveTrack('java', [mod]);

    expect(service.status('java').state).toBe('saved');
    expect(service.status('java').done).toBe(2);
    expect(JSON.parse(localStorage.getItem('farolab.offline-tracks') ?? '[]')).toEqual(['java']);
  });

  it('incluye figuras anatomy y variantes claras de figuras animadas', async () => {
    const requested: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(input => {
      const url = String(input);
      requested.push(url);
      if (url.endsWith('.md')) {
        return Promise.resolve(new Response(
          '![loop](/content/figures/animados/loop.svg)\n\n```anatomy\noutbox-transaccional\n```',
          { status: 200 },
        ));
      }
      return Promise.resolve(new Response('ok', { status: 200 }));
    });

    const service = TestBed.inject(OfflineLibraryService);
    await service.saveTrack('java', [{ id: 0 } as CourseModule]);

    expect(service.status('java').state).toBe('saved');
    expect(service.status('java').done).toBe(5);
    expect(requested.some(u => u.endsWith('/content/figures/animados/loop-light.svg'))).toBe(true);
    expect(requested.some(u => u.endsWith('/content/figures/outbox-transaccional/figure.html'))).toBe(true);
    expect(requested.some(u => u.endsWith('/content/figures/outbox-transaccional/figure-light.html'))).toBe(true);
  });

  it('restaura los cursos descargados con la clave anterior y la migra', () => {
    localStorage.setItem('imperial-book.offline-tracks', '["java"]');

    const service = TestBed.inject(OfflineLibraryService);

    expect(service.status('java').state).toBe('saved');
    expect(localStorage.getItem('farolab.offline-tracks')).toBe('["java"]');
  });

  it('marca error si falla la descarga de una lección', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('missing', { status: 404 }));
    const service = TestBed.inject(OfflineLibraryService);
    await service.saveTrack('java', [{ id: 0 } as CourseModule]);
    expect(service.status('java').state).toBe('error');
  });
});
