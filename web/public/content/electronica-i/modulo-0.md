# Módulo 0: Orientación y Puerta de Entrada (Electrónica I)

**Sigues con:** [Módulo 1: Amplificador operacional ideal](/curso/electronica-i/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**: aquí no se programa. La guía de arriba te servirá en los cursos que sí usan código.


> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No cubre circuitos DC básicos (`circuitos-i`), diseño digital (`diseno-digital`) ni electrónica de potencia o analógica avanzada.

**Objetivo:** Verificar los prerrequisitos de entrada antes de comenzar el Módulo 1.

#### Problema de apertura
¿Cuentas con el dominio algebraico, físico o matemático previo necesario para abordar **Orientación y Puerta de Entrada (Electrónica I)** sin atascarte en despejes o signos?

#### Marco teórico y modelo mental
El Módulo 0 sirve exclusivamente como orientación, mapa de ruta y puerta de entrada diagnóstica. El contenido técnico formal inicia en el Módulo 1.

### Tema 1: Puerta de entrada (Diagnóstico de 10 preguntas) · Básico · 30 min

#### Procedimiento y ejemplo resuelto paso a paso (Diagnóstico)

1) Divisor de tensión; 2) Thévenin equivalente; 3) derivada de `e^{-t/τ}`; 4) `i = C dv/dt` si `v` es constante; 5) `v = L di/dt` si `i` es constante; 6) raíz de `s^2 + 3s + 2 = 0`; 7) caída típica de diodo de silicio; 8) región activa vs saturación; 9) tierra virtual en op-amp; 10) ganancia en dB de 10.

<details>
<summary>Ver respuestas del diagnóstico inicial</summary>

1) `V·R2/(R1+R2)`, 2) `Vth` en serie con `Rth`, 3) `-(1/τ)e^{-t/τ}`, 4) `0 A`, 5) `0 V`, 6) `-1, -2`, 7) `0.7 V`, 8) amplificación lineal vs interruptor cerrado, 9) `v+ ≈ v-`, 10) `20 dB`.

</details>

#### Práctica guiada (predice antes de desplegar)
Identifica cuáles de las 10 preguntas fallaste o dudaste antes de abrir el desplegable.

<details>
<summary>Comprobar criterio de paso</summary>

Si acertaste al menos 8/10, avanza al Módulo 1; si no, repasa el prerrequisito indicado en el Contrato del curso.

</details>

#### Detecta el error
Un estudiante salta directamente a mallas o fasores sin dominar despejes 2×2 ni prefijos SI (m, µ, k, M) y pierde horas por errores de escala.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 1 · Base)
Completa y registra tus respuestas del diagnóstico inicial en tu bitácora.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** El análisis de electrónica analógica parte de leyes de circuitos DC (divisor de tensión, Thévenin), cálculo básico (derivada exponencial, raíces de 2.º orden) y relaciones constitutivas elementales (\(i=C\,dv/dt\), \(v=L\,di/dt\), \(v_+ \approx v_-\), \(V_D \approx 0.7\,\text{V}\)).
- **Paso 1 · Planteamiento y cálculo:** 1) `V·R2/(R1+R2)`, 2) `Vth` en serie con `Rth`, 3) `-(1/τ)e^{-t/τ}`, 4) `0 A`, 5) `0 V`, 6) `-1, -2`, 7) `0.7 V`, 8) amplificación lineal vs interruptor cerrado, 9) `v+ ≈ v-`, 10) `20 dB`.
- **Comprobación:** Compara tus 10 respuestas con la clave anterior; si tienes menos de 8 aciertos, repasa el prerrequisito (`circuitos-i`, `fisica-em` o `calculo`) antes de avanzar.

</details>

### Verificación autónoma y rutas de retorno
1. **Criterio 1:** ¿Aprobaste al menos 8/10 preguntas del diagnóstico? — Si fallas, vuelve al curso prerrequisito.
2. **Criterio 2:** ¿Tienes claro qué cubre y qué NO cubre este curso? — Si fallas, relee el *Contrato del curso*.
3. **Criterio 3:** ¿Tienes lista tu carpeta o cuaderno de laboratorio? — Si fallas, créala antes de pasar al Módulo 1.

#### Puente al siguiente módulo
Con el diagnóstico superado, inicia el Módulo 1.
