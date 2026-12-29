# Módulo 0: Orientación y Puerta de Entrada (Circuitos II AC)

**Sigues con:** [Módulo 1: Senoides y fasores](/curso/circuitos-ii/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**. Los talleres traen además un programa corto de **Python** para comprobar tu cuenta: es opcional. Para usarlo, instala una sola vez las librerías con `python3 -m pip install numpy scipy matplotlib sympy`.

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No re-enseña complejos (`matematicas-base` M7), análisis DC (`circuitos-i`) ni semiconductores (`electronica-i`).

**Objetivo:** saber qué cambia al pasar de continua a alterna y comprobar, con 10 preguntas, que tienes las bases para empezar.

**Siguiente paso:** [Módulo 1: Senoides y fasores](/curso/circuitos-ii/1).

### Tema 1: De la corriente continua a la alterna · Fundamentos · 15 min

#### Explicación

![Puente de Circuitos I (DC con resistencias reales) a Circuitos II (AC con fasores, impedancias complejas y potencia compleja)](/content/figures/eng-editorial/c2-m0-dc-a-ac.svg)

En Circuitos I las tensiones eran números fijos: 12 V. La red eléctrica de tu casa cambia de signo 120 veces por segundo, y un capacitor o una bobina responden **atrasados o adelantados** a ese vaivén. Resolverlo con derivadas en cada circuito sería agotador.

El truco de este curso es el **fasor**: un número complejo que guarda el tamaño y el adelanto de una onda. Con fasores, las leyes de Ohm y Kirchhoff vuelven a funcionar igual que en Circuitos I; solo que ahora se suma y se multiplica con números complejos.

| Módulos | Qué aprendes | Para qué sirve |
|---|---|---|
| 1 y 2 | Fasores, impedancia, nodos y mallas en alterna | Resolver cualquier circuito en alterna |
| 3 | Potencia activa, reactiva y factor de potencia | Entender por qué la empresa de energía cobra la reactiva |
| 4 | Trifásica | Motores e instalaciones industriales |
| 5 | Resonancia y filtros | Dejar pasar unas frecuencias y otras no |
| 6 | Taller integrador | Todo junto en un caso real |

#### Ejemplos

**Qué necesitas:** lápiz y una calculadora que pase de forma rectangular a polar.

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-0-1
pregunta: Una tensión senoidal tiene 170 V de pico. ¿Cuál es su valor eficaz?
respuesta: 120,2
unidad: V
tolerancia: 1%
pista: En una senoide se divide el pico entre \(\sqrt2\).
solucion: \(170/\sqrt2\approx120{,}2\) V.
paso: En una senoide se divide el pico entre \(\sqrt2\).
paso: \(170/\sqrt2\approx120{,}2\) V.
```

### Tema 2: Prueba de entrada: 10 preguntas · Fundamentos · 40 min

#### Explicación

![Bloques de la prueba diagnóstica de entrada de Circuitos II: frecuencia angular, números complejos, circuitos DC y derivadas](/content/figures/eng-editorial/c2-m0-diagnostico-ac.svg)

Resuelve cada una en papel **antes** de abrir la respuesta. Con 8 o más, empieza el módulo 1. Si fallas alguna, el enlace te lleva justo al tema que te falta: repásalo y vuelve.


#### Ejemplos
**Pregunta 1**
¿Cuántos radianes por segundo son 60 Hz?

<details>
<summary>Ver respuesta</summary>

\(\omega = 2\pi\cdot 60 \approx 377\ \text{rad/s}\).

**Repaso #1 si fallaste:** [Matemáticas Base, módulo 7](/curso/matematicas-base/7).

</details>

**Pregunta 2**
Escribe \(3 + 4j\) en forma polar.

<details>
<summary>Ver respuesta</summary>

Magnitud \(\sqrt{3^2+4^2} = 5\); ángulo \(\arctan\frac43 = 53{,}13^\circ\). Queda \(5\angle 53{,}13^\circ\).

**Repaso #2 si fallaste:** [Matemáticas Base, módulo 7](/curso/matematicas-base/7).

</details>

**Pregunta 3**
Escribe \(10\angle{-30^\circ}\) en forma rectangular.

<details>
<summary>Ver respuesta</summary>

\(10\cos(-30^\circ) + j\,10\operatorname{sen}(-30^\circ) = 8{,}66 - 5j\).

**Repaso #3 si fallaste:** [Matemáticas Base, módulo 7](/curso/matematicas-base/7).

</details>

**Pregunta 4**
Calcula \(\frac{1}{j}\).

<details>
<summary>Ver respuesta</summary>

Multiplica arriba y abajo por \(-j\): \(\frac{-j}{-j^2} = \frac{-j}{1} = -j\). La usarás en cada capacitor.

**Repaso #4 si fallaste:** [Matemáticas Base, módulo 5](/curso/matematicas-base/5).

</details>

**Pregunta 5**
Calcula \(\frac{10\angle 60^\circ}{5\angle 20^\circ}\).

<details>
<summary>Ver respuesta</summary>

Se dividen magnitudes y se restan ángulos: \(2\angle 40^\circ\).

**Repaso #5 si fallaste:** [Matemáticas Base, módulo 7](/curso/matematicas-base/7).

</details>

**Pregunta 6**
Una fuente de 12 V alimenta 4 Ω en serie con 8 Ω. ¿Qué tensión hay en los 8 Ω?

<details>
<summary>Ver respuesta</summary>

Divisor: \(12\cdot\frac{8}{12} = 8\ \text{V}\).

**Repaso #6 si fallaste:** [Circuitos I, módulo 1](/curso/circuitos-i/1).

</details>

**Pregunta 7**
¿Cuánto valen 6 Ω en paralelo con 3 Ω?

<details>
<summary>Ver respuesta</summary>

\(\frac{6\cdot3}{6+3} = 2\ \Omega\).

**Repaso #7 si fallaste:** [Circuitos I, módulo 1](/curso/circuitos-i/1).

</details>

**Pregunta 8**
¿Qué dice la ley de corrientes de Kirchhoff en un nodo?

<details>
<summary>Ver respuesta</summary>

La suma de las corrientes que entran es igual a la suma de las que salen: la carga no se acumula en el nodo.

**Repaso #8 si fallaste:** [Circuitos I, módulo 1](/curso/circuitos-i/1).

</details>

**Pregunta 9**
En un capacitor, ¿qué relación hay entre corriente y tensión?

<details>
<summary>Ver respuesta</summary>

\(i = C\frac{dv}{dt}\): hay corriente solo mientras la tensión cambia. En una bobina es al revés, \(v = L\frac{di}{dt}\).

**Repaso #9 si fallaste:** [Circuitos I, módulo 4](/curso/circuitos-i/4).

</details>

**Pregunta 10**
¿Cuál es la derivada de \(5\cos(377t)\)?

<details>
<summary>Ver respuesta</summary>

\(-5\cdot 377\operatorname{sen}(377t) = -1885\operatorname{sen}(377t)\). La derivada de una senoide es otra senoide de la misma frecuencia: por eso funcionan los fasores.

**Repaso #10 si fallaste:** [Cálculo, módulo 1](/curso/calculo/1).

</details>
## Autoevaluación del capítulo

```practica
id: c2m0-omega
pregunta: Una señal de red eléctrica tiene frecuencia f = 60 Hz. ¿Cuál es su frecuencia angular ω = 2πf aproximada?
respuesta: 377
unidad: rad/s
tolerancia: 1%
pista: Multiplica 2·π por 60.
paso: Sustituye f = 60 Hz en ω = 2πf.
paso: 2 × 3,1416 × 60 ≈ 377 rad/s.
```

```practica
id: c2m0-euler
pregunta: Según la fórmula de Euler, ¿a qué equivale e^(jπ/2)?
opciones:
- 1
- -1
- [x] j
- -j
pista: Evalúa cos(π/2) + j·sen(π/2).
paso: cos(π/2) = 0 y sen(π/2) = 1.
paso: Por tanto e^(jπ/2) = 0 + j(1) = j.
```
