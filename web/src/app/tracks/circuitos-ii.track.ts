import { CourseModule, createModule } from '../course-module.model';

const m = createModule;

export const CIRCUITOS_II_MODULES: CourseModule[] = [
  m(0, 'Orientación y Puerta de Entrada', 'Orientación', 'Fundamentos', '0,5 h', '#0284c7',
    'Diagnóstico inicial de fasores y trigonometría.',
    ['Orientación y Puerta de Entrada'],
    ['Resolver ejemplos y ejercicios paso a paso de Orientación'],
    ['¿Qué ley física sustenta Orientación?'],
    ['Cuaderno', 'Python 3'],
    'Ejercicios de Orientación verificados.'
  ),
  m(1, 'Senoides y fasores', 'Senoides y fasores', 'Aplicación', '2,5 h', '#0284c7',
    'Análisis AC y frecuencia: Senoides y fasores.',
    ['Senoides y fasores'],
    ['Resolver ejemplos y ejercicios paso a paso de Senoides y fasores'],
    ['¿Qué ley física sustenta Senoides y fasores?'],
    ['Cuaderno', 'Python 3'],
    'Ejercicios de Senoides y fasores verificados.'
  ),
  m(2, 'Análisis de circuitos AC en estado estacionario', 'Análisis de circuitos AC', 'Aplicación', '2,5 h', '#0284c7',
    'Análisis AC y frecuencia: Análisis de circuitos AC en estado estacionario.',
    ['Análisis de circuitos AC en estado estacionario'],
    ['Resolver ejemplos y ejercicios paso a paso de Análisis de circuitos AC'],
    ['¿Qué ley física sustenta Análisis de circuitos AC?'],
    ['Cuaderno', 'Python 3'],
    'Ejercicios de Análisis de circuitos AC verificados.'
  ),
  m(3, 'Potencia en AC: media, eficaz, compleja y factor de potencia', 'Potencia en AC', 'Aplicación', '2,5 h', '#0284c7',
    'Análisis AC y frecuencia: Potencia en AC: media, eficaz, compleja y factor de potencia.',
    ['Potencia en AC: media, eficaz, compleja y factor de potencia'],
    ['Resolver ejemplos y ejercicios paso a paso de Potencia en AC'],
    ['¿Qué ley física sustenta Potencia en AC?'],
    ['Cuaderno', 'Python 3'],
    'Ejercicios de Potencia en AC verificados.'
  ),
  m(4, 'Circuitos trifásicos balanceados', 'Circuitos trifásicos', 'Integración', '2,5 h', '#0284c7',
    'Análisis AC y frecuencia: Circuitos trifásicos balanceados.',
    ['Circuitos trifásicos balanceados'],
    ['Resolver ejemplos y ejercicios paso a paso de Circuitos trifásicos'],
    ['¿Qué ley física sustenta Circuitos trifásicos?'],
    ['Cuaderno', 'Python 3'],
    'Ejercicios de Circuitos trifásicos verificados.'
  ),
  m(5, 'Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos', 'Resonancia y filtros', 'Integración', '2,5 h', '#0284c7',
    'Análisis AC y frecuencia: Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos.',
    ['Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos'],
    ['Resolver ejemplos y ejercicios paso a paso de Resonancia y filtros'],
    ['¿Qué ley física sustenta Resonancia y filtros?'],
    ['Cuaderno', 'Python 3'],
    'Ejercicios de Resonancia y filtros verificados.'
  ),
  m(6, 'Taller integrador de Circuitos AC y Potencia', 'Taller AC', 'Experto', '2,5 h', '#0284c7',
    'Corrección del factor de potencia e integración AC.',
    ['Taller integrador de Circuitos AC y Potencia'],
    ['Resolver ejemplos y ejercicios paso a paso de Taller AC'],
    ['¿Qué ley física sustenta Taller AC?'],
    ['Cuaderno', 'Python 3'],
    'Ejercicios de Taller AC verificados.'
  ),
];
