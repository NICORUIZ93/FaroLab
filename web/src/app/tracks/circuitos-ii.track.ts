import { CourseModule, createModule } from '../course-module.model';

const m = createModule;

export const CIRCUITOS_II_MODULES: CourseModule[] = [
  m(0, 'Orientación y Puerta de Entrada', 'Orientación', 'Fundamentos', '0,5 h', '#0284c7',
    'Puente de corriente continua a alterna y prueba diagnóstica de 10 preguntas sobre fasores, complejos y trigonometría.',
    ['De la corriente continua a la alterna', 'Prueba de entrada: 10 preguntas'],
    ['Completa las 10 preguntas diagnósticas en papel antes de abrir las soluciones'],
    ['¿Qué diferencia clave separa el análisis de DC del régimen sinusoidal permanente en AC?'],
    ['Cuaderno', 'Calculadora científica', 'Python 3'],
    'Diagnóstico inicial de entrada completado.'
  ),
  m(1, 'Senoides y fasores', 'Senoides y fasores', 'Aplicación', '2,5 h', '#0284c7',
    'De la fórmula de Euler al dominio fasorial y deducción de las impedancias de R, L y C.',
    ['Por qué funcionan los fasores: Euler y Re{V e^(jωt)}', 'Impedancias de R, L y C deducidas', 'Práctica de fasores, impedancias y conversiones AC'],
    ['Convierte senoides entre dominio del tiempo y forma fasorial polar/rectangular', 'Calcula impedancias equivalentes y verifica magnitud y fase'],
    ['¿Por qué multiplicar por jω equivale a derivar una senoide en régimen permanente?'],
    ['Cuaderno', 'Calculadora científica', 'Python 3'],
    'Ejercicios de fasores e impedancias verificados.'
  ),
  m(2, 'Análisis de circuitos AC en estado estacionario', 'Análisis de circuitos AC', 'Aplicación', '2,5 h', '#0284c7',
    'Aplicación de nodos, mallas, divisores, impedancias equivalentes y Thévenin con números complejos.',
    ['Nodos, mallas y Thévenin con fasores', 'Impedancia equivalente y divisores con fasores', 'Práctica de nodos, mallas y Thévenin en régimen AC'],
    ['Resuelve circuitos AC por nodos, mallas y Thévenin en forma compleja'],
    ['¿Cuándo puedes aplicar superposición directamente en fasores y cuándo debes sumar en el tiempo?'],
    ['Cuaderno', 'Calculadora científica', 'Python 3'],
    'Circuitos AC resueltos por nodos, mallas y Thévenin.'
  ),
  m(3, 'Potencia en AC: media, eficaz, compleja y factor de potencia', 'Potencia en AC', 'Aplicación', '2,5 h', '#0284c7',
    'Potencia instantánea, media (activa), reactiva, aparente, compleja, corrección de factor de potencia y máxima transferencia AC.',
    ['Potencia instantánea, media y triángulo de potencias deducidos', 'Corrección del factor de potencia y máxima transferencia AC', 'Práctica de potencia compleja y corrección del factor de potencia'],
    ['Calcula P, Q, S y factor de potencia de cargas RLC', 'Dimensiona el capacitor para mejorar el factor de potencia'],
    ['¿Por qué un capacitor en paralelo reduce la corriente total sin cambiar la potencia activa P?'],
    ['Cuaderno', 'Calculadora científica', 'Python 3'],
    'Cálculos de potencia AC y corrección de FP verificados.'
  ),
  m(4, 'Circuitos trifásicos balanceados', 'Circuitos trifásicos', 'Integración', '2,5 h', '#0284c7',
    'Conexión estrella (Y), deducción de √3∠30°, equivalente monofásico por fase y potencia trifásica total.',
    ['Conexión estrella (Y) y deducción de √3∠30°', 'Resolver por fase y potencia trifásica', 'Cargas trifásicas desbalanceadas', 'Inductancia mutua y el transformador ideal', 'Práctica de sistemas trifásicos estrella, delta y transformadores'],
    ['Convierte entre voltajes/corrientes de fase y de línea en sistemas balanceados', 'Calcula P, Q y S trifásicos mediante equivalente por fase'],
    ['¿Por qué en una conexión estrella balanceada la corriente de neutro es cero?'],
    ['Cuaderno', 'Calculadora científica', 'Python 3'],
    'Análisis de sistemas trifásicos balanceados verificado.'
  ),
  m(5, 'Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos', 'Resonancia y filtros', 'Integración', '2,5 h', '#0284c7',
    'Función de transferencia H(jω), trazado de Bode, resonancia RLC, factor de calidad Q y ancho de banda.',
    ['Función de transferencia H(jω) y diagramas de Bode', 'Resonancia RLC, factor de calidad Q y ancho de banda', 'Cuadripolos: parámetros Z, Y y H', 'Series de Fourier en circuitos', 'Práctica de filtros pasivos, Bode y resonancia RLC'],
    ['Halla frecuencias de corte, pendientes en dB/década, ω₀, Q y ancho de banda'],
    ['¿Qué ocurre con la impedancia total de un circuito RLC serie exactamente en resonancia?'],
    ['Cuaderno', 'Calculadora científica', 'Python 3'],
    'Diagramas de Bode y cálculos de resonancia verificados.'
  ),
  m(6, 'Taller integrador de Circuitos AC y Potencia', 'Taller AC', 'Experto', '2,5 h', '#0284c7',
    'Integración de fasores, potencia compleja y corrección del factor de potencia en un caso industrial.',
    ['Corrección del factor de potencia e integración AC', 'Comprobar la respuesta en frecuencia con ngspice'],
    ['Dimensiona el banco de capacitores para llevar el FP de 0,72 a 0,95 y compara la corriente'],
    ['¿Qué ahorro porcentual de corriente se obtiene al elevar el factor de potencia de 0,72 a 0,95?'],
    ['Cuaderno', 'Calculadora científica', 'Python 3'],
    'Taller integrador de corrección de FP resuelto y verificado.'
  ),
];
