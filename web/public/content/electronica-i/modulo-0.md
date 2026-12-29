# Módulo 0: Orientación y Puerta de Entrada (Electrónica I)

**Sigues con:** [Módulo 1: Amplificador operacional ideal](/curso/electronica-i/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**. Los talleres traen además un programa corto de **Python** para comprobar tu cuenta: es opcional. Para usarlo, instala una sola vez las librerías con `python3 -m pip install numpy scipy matplotlib sympy`.

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No cubre circuitos DC básicos (`circuitos-i`), diseño digital (`diseno-digital`) ni electrónica de potencia o analógica avanzada.

**Objetivo:** saber qué vas a construir en este curso y comprobar, con 10 preguntas, que tienes las bases para empezar.

**Siguiente paso:** [Módulo 1: Amplificador operacional ideal](/curso/electronica-i/1).

### Tema 1: De los circuitos a la electrónica · Fundamentos · 15 min

#### Explicación

![Progresión de Electrónica I: de resistencias lineales a op-amps, transitorios RC/RLC, diodos, BJT y MOSFET](/content/figures/eng-editorial/e1-m0-ruta-electronica.svg)

En Circuitos I todos los elementos eran **pasivos**: gastan o guardan energía, pero no agrandan una señal. La electrónica empieza cuando un componente controla la energía de otra fuente: un sensor entrega 10 mV y a la salida aparecen 5 V. Esa energía extra la pone la fuente de alimentación; el transistor solo abre y cierra la llave.

| Módulos | Qué aprendes | Para qué sirve |
|---|---|---|
| 1 | Amplificador operacional | Sumar, restar y amplificar señales de sensores |
| 2 a 5 | Capacitores, bobinas y transitorios | Entender tiempos: cuánto tarda en cargar o en oscilar |
| 6 | Diodos | Convertir alterna en continua y proteger circuitos |
| 7 a 9 | Transistores BJT y MOSFET | Amplificar y encender cargas desde un microcontrolador |
| 10 | Filtros, integradores y controladores | Construir un PI de verdad, antes de Control 1 |

#### Ejemplos

**Qué necesitas:** lápiz y calculadora. Si tienes protoboard, mejor: casi todos los circuitos se arman con componentes comunes.

#### Comprueba que funciona

```practica
id: ap-electronica-i-0-1
pregunta: Un LED cae 2 V y se alimenta con 5 V a través de una resistencia de 300 Ω. ¿Qué corriente circula?
respuesta: 10
unidad: mA
tolerancia: 1%
pista: Resta la caída del LED antes de usar la ley de Ohm.
solucion: \((5-2)/300=10\) mA.
paso: Resta la caída del LED antes de usar la ley de Ohm.
paso: \((5-2)/300=10\) mA.
```

### Tema 2: Prueba de entrada: 10 preguntas · Fundamentos · 40 min

#### Explicación

![Mapa de las 10 preguntas diagnósticas de Electrónica I agrupadas por habilidad base](/content/figures/eng-editorial/e1-m0-diagnostico-bloques.svg)

Resuelve cada una en papel **antes** de abrir la respuesta. Con 8 o más, empieza el módulo 1. Si fallas alguna, el enlace te lleva justo al tema que te falta: repásalo y vuelve.


#### Ejemplos
**Pregunta 1**
Una fuente de 10 V alimenta \(R_1 = 2\ \text{k}\Omega\) en serie con \(R_2 = 3\ \text{k}\Omega\). ¿Qué tensión hay en \(R_2\)?

<details>
<summary>Ver respuesta</summary>

\(10\cdot\frac{3}{2+3} = 6\ \text{V}\).

**Repaso #1 si fallaste:** [Circuitos I, módulo 1](/curso/circuitos-i/1).

</details>

**Pregunta 2**
Halla el equivalente de Thévenin visto desde \(R_2\) en ese circuito, si quitas \(R_2\).

<details>
<summary>Ver respuesta</summary>

Sin \(R_2\) no circula corriente: \(V_{th} = 10\ \text{V}\). Con la fuente apagada solo queda \(R_1\): \(R_{th} = 2\ \text{k}\Omega\).

**Repaso #2 si fallaste:** [Circuitos I, módulo 3](/curso/circuitos-i/3).

</details>

**Pregunta 3**
¿Cuánta corriente pasa por 470 Ω con 9,3 V?

<details>
<summary>Ver respuesta</summary>

\(\frac{9{,}3}{470} = 19{,}8\ \text{mA}\).

**Repaso #3 si fallaste:** [Circuitos I, módulo 1](/curso/circuitos-i/1).

</details>

**Pregunta 4**
¿Cuánto es 4,7 kΩ por 2 mA?

<details>
<summary>Ver respuesta</summary>

\(4700\cdot 0{,}002 = 9{,}4\ \text{V}\). Atajo: kΩ por mA da V directamente.

**Repaso #4 si fallaste:** [Matemáticas Base, módulo 1](/curso/matematicas-base/1).

</details>

**Pregunta 5**
Un capacitor lleva mucho tiempo a 5 V fijos. ¿Cuánta corriente pasa por él?

<details>
<summary>Ver respuesta</summary>

Cero: \(i = C\frac{dv}{dt}\) y la tensión no cambia. En continua es un circuito abierto.

**Repaso #5 si fallaste:** [Circuitos I, módulo 4](/curso/circuitos-i/4).

</details>

**Pregunta 6**
Una bobina lleva mucho tiempo con 2 A fijos. ¿Qué tensión tiene?

<details>
<summary>Ver respuesta</summary>

Cero: \(v = L\frac{di}{dt}\). En continua se comporta como un cable.

**Repaso #6 si fallaste:** [Circuitos I, módulo 4](/curso/circuitos-i/4).

</details>

**Pregunta 7**
Deriva \(v(t) = 12e^{-t/0{,}5}\).

<details>
<summary>Ver respuesta</summary>

\(-\frac{12}{0{,}5}e^{-t/0{,}5} = -24e^{-2t}\).

**Repaso #7 si fallaste:** [Cálculo, módulo 1](/curso/calculo/1).

</details>

**Pregunta 8**
Resuelve \(s^2+3s+2 = 0\).

<details>
<summary>Ver respuesta</summary>

\((s+1)(s+2) = 0\): \(s = -1\) y \(s = -2\).

**Repaso #8 si fallaste:** [Matemáticas Base, módulo 5](/curso/matematicas-base/5).

</details>

**Pregunta 9**
Despeja \(V_o\) de \(\frac{V_i - 0}{R_1} = \frac{0 - V_o}{R_f}\).

<details>
<summary>Ver respuesta</summary>

\(V_o = -\frac{R_f}{R_1}V_i\). Es la fórmula del primer circuito del módulo 1.

**Repaso #9 si fallaste:** [Matemáticas Base, módulo 3](/curso/matematicas-base/3).

</details>

**Pregunta 10**
¿Cuántos decibeles es una ganancia de tensión de 10?

<details>
<summary>Ver respuesta</summary>

\(20\log_{10}10 = 20\ \text{dB}\).

**Repaso #10 si fallaste:** [Matemáticas Base, módulo 6](/curso/matematicas-base/6).

</details>
## Autoevaluación del capítulo

```practica
id: el1m0-ohm
pregunta: Un LED con caída de 2 V se alimenta desde 5 V con una resistencia en serie de 150 Ω. ¿Qué corriente circula?
respuesta: 20
unidad: mA
tolerancia: 2%
pista: Primero resta la tensión del LED a la fuente y luego aplica I = V/R.
paso: La tensión en la resistencia es 5 V − 2 V = 3 V.
paso: I = 3 V / 150 Ω = 0,02 A = 20 mA.
```

```practica
id: el1m0-capacitancia
pregunta: En corriente continua (DC) en estado estacionario, ¿cómo se comporta un capacitor ideal?
opciones:
- Como un cortocircuito
- [x] Como un circuito abierto (i = 0)
- Como una fuente de corriente
- Como una resistencia de 1 Ω
pista: Usa i = C·dv/dt con voltaje constante.
paso: En DC estable la tensión no cambia, luego dv/dt = 0.
paso: Por tanto i = C·0 = 0 A: circuito abierto.
```
