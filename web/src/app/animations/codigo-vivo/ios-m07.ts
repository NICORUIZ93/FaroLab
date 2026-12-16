import { LiveCodeConfig } from './codigo-vivo-model';

export const IOS07_PUBLICADORES: LiveCodeConfig = {
  title: 'Combine: publicador, suscriptor y cancelable',
  steps: [
    {
      caption: 'Un arreglo se vuelve publicador; sink recibe cada valor y después la finalización.',
      files: [{ name: 'main.swift', code: 'let pesos = [800, 1250, 300].publisher\nlet suscripcion = pesos.sink(\n    receiveCompletion: { print("terminó:", $0) },\n    receiveValue: { print("llegó un peso:", $0) }\n)' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['llegó un peso: 800', 'llegó un peso: 1250', 'llegó un peso: 300', 'terminó: finished'] },
    },
    {
      caption: 'Si el AnyCancellable no se guarda, la suscripción muere al instante y el valor no llega a nadie.',
      files: [{ name: 'main.swift', code: '@MainActor func suscribir() {\n    texto.sink { print("recibió:", $0) }   // se descarta\n}\nsuscribir()\ntexto.send("EN-4472")' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['se envió un valor'] },
    },
  ],
};

export const IOS07_OPERADORES: LiveCodeConfig = {
  title: 'Combine: debounce y switchToLatest',
  steps: [
    {
      caption: 'debounce espera una pausa: cuatro letras seguidas dan una sola consulta.',
      files: [{ name: 'main.swift', code: 'teclas\n    .debounce(for: .milliseconds(200), scheduler: RunLoop.main)\n    .sink { print("consulto:", $0) }' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['consulto: luis', 'consulto: marta'] },
    },
    {
      caption: 'switchToLatest suelta la búsqueda vieja; flatMap las deja convivir y llegan en desorden.',
      files: [{ name: 'main.swift', code: 'teclas.map(buscar).switchToLatest()   // solo «luis»\nteclas.flatMap(buscar)                // «luis» y luego «lu»' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['switchToLatest → resultados de «luis»', 'flatMap → resultados de «luis»', 'flatMap → resultados de «lu»'] },
    },
  ],
};

export const IOS07_MEMORIA: LiveCodeConfig = {
  title: 'Combine: referencias circulares y [weak self]',
  steps: [
    {
      caption: 'El sink captura self y self guarda el cancelable: nadie los suelta, no hay deinit.',
      files: [{ name: 'Modelo.swift', code: 'eventos\n    .sink { evento in\n        print("\\(self.id) recibió \\(evento)")\n    }\n    .store(in: &guardados)' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['pantalla-A recibió hola', 'fin del bloque: ¿se liberó pantalla-A?'] },
    },
    {
      caption: 'Con [weak self] el ciclo se rompe y el objeto se libera al salir del bloque.',
      files: [{ name: 'Modelo.swift', code: 'eventos\n    .sink { [weak self] evento in\n        guard let self else { return }\n        print("\\(self.id) recibió \\(evento)")\n    }\n    .store(in: &guardados)' }],
      active: 'Modelo.swift',
      output: { cmd: 'swift run -q', lines: ['pantalla-A recibió hola', 'pantalla-A se liberó', 'fin del bloque: ¿se liberó pantalla-A?'] },
    },
  ],
};

export const IOS07_PUENTES: LiveCodeConfig = {
  title: 'Combine y async/await: los dos puentes',
  steps: [
    {
      caption: 'De Combine a async: .values se recorre con for await y termina con la finalización.',
      files: [{ name: 'main.swift', code: 'for await estado in estados.values {\n    print("recibido con for await:", estado)\n}\nprint("el flujo terminó")' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['recibido con for await: recogido', 'recibido con for await: en ruta', 'recibido con for await: entregado', 'el flujo terminó'] },
    },
    {
      caption: 'De async a Combine: Future entrega un valor; receive(on:) lo devuelve al hilo principal.',
      files: [{ name: 'main.swift', code: 'estadoPublicado("EN-4472")\n    .receive(on: DispatchQueue.main)\n    .sink { print("el Future entregó:", $0) }' }],
      active: 'main.swift',
      output: { cmd: 'swift run -q', lines: ['el Future entregó: EN-4472: en ruta'] },
    },
  ],
};
