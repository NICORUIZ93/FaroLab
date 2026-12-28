# Módulo 0: Orientación y Puerta de Entrada (Control Digital y Moderno)

**Sigues con:** [Módulo 1: Muestreo, retención ZOH y función de transferencia discreta G(z)](/curso/control-2/1).

**Diagrama del tema:**

```mermaid
flowchart LR
  M1["M1 Muestreo y G(z)"] --> M2["M2 Estabilidad z y Jury"]
  M2 --> M3["M3 PID digital"]
  M3 --> M4["M4 Espacio de estados"]
  M4 --> M5["M5 Transicion e^(At)"]
  M5 --> M6["M6 Controlab. y Observab."]
  M6 --> M7["M7 Observadores"]
  M7 --> M8["M8 LQR"]
  M8 --> M9["M9 Kalman"]
  M9 --> M10["M10 Diofantica"]
  M10 --> M11["M11 Proyecto"]
```

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**. Los talleres traen además un programa corto de **Python** para comprobar tu cuenta: es opcional. Para usarlo, instala una sola vez las librerías con `python3 -m pip install numpy scipy matplotlib sympy`.

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No re-enseña álgebra matricial (`algebra-lineal`) ni Bode/Nyquist continuo (`control-1`).

**Objetivo:** saber qué vas a construir en este curso y comprobar, con 10 preguntas, que tienes las bases para empezar.

**Sigues con:** [Módulo 1: Muestreo, retención ZOH y G(z)](/curso/control-2/1).

### Tema 1: De Control 1 a un programa que controla · Fundamentos · 15 min

#### Explicación

En Control 1 diseñaste controladores en papel, con la variable \(s\) y señales continuas. Un equipo real los ejecuta en un microcontrolador: mide cada cierto tiempo, calcula y deja una orden fija hasta la próxima medición. Ese detalle cambia las reglas. Un lazo estable en papel puede oscilar si se mide demasiado lento.

El curso tiene dos partes y un proyecto. En casi todos los módulos usas el **mismo motor**, para que veas cómo cada herramienta resuelve algo que la anterior no podía.

| Módulos | Qué aprendes | Pregunta que responden |
|---|---|---|
| 1 a 3 | Control digital | ¿Cómo paso mi PID a un programa sin que se vuelva inestable? |
| 4 a 7 | Espacio de estados | ¿Y si controlo todo lo que pasa por dentro, aunque solo mida una cosa? |
| 8 a 10 | Control óptimo y polinomial | ¿Cuál es la mejor ganancia? ¿Y si el sensor tiene ruido? |
| 11 | Proyecto | ¿Funciona todo junto, con ruido, carga y límites? |

#### Ejemplos

**Qué necesitas:** lápiz, calculadora y Python con NumPy, SciPy y Matplotlib. Los programas solo comprueban lo que ya hiciste a mano. Instálalos con `python3 -m pip install numpy scipy matplotlib`.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «De Control 1 a un programa que controla»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Prueba de entrada: 10 preguntas · Fundamentos · 40 min

#### Explicación

Resuelve cada una en papel **antes** de abrir la respuesta. Con 8 o más, empieza el módulo 1. Si fallas alguna, el enlace te lleva justo al tema que te falta: repásalo y vuelve.

**Pregunta 1**
Un polo está en \(s = -3+4j\). ¿El sistema es estable? ¿Cuál es su frecuencia natural?

<details>
<summary>Ver respuesta</summary>

Estable: la parte real es negativa. \(\omega_n = \sqrt{3^2+4^2} = 5\ \text{rad/s}\).

**Si fallaste:** [Control 1, módulo 12](/curso/control-1/12).

</details>

**Pregunta 2**
¿Cuál es la función de transferencia de \(\dot y + 2y = u\)?

<details>
<summary>Ver respuesta</summary>

Con condiciones iniciales nulas, \((s+2)Y = U\), así que \(G(s) = \frac{1}{s+2}\).

**Si fallaste:** [Control 1, módulo 1](/curso/control-1/1).

</details>

**Pregunta 3**
Una planta \(\frac{1}{s+2}\) tiene control proporcional \(K = 3\). ¿Dónde queda el polo del lazo cerrado?

<details>
<summary>Ver respuesta</summary>

\(1 + \frac{3}{s+2} = 0 \Rightarrow s = -5\).

**Si fallaste:** [Control 1, módulo 2](/curso/control-1/2).

</details>

**Pregunta 4**
Separa \(\frac{1}{s(s+2)}\) en fracciones parciales.

<details>
<summary>Ver respuesta</summary>

\(\frac{0{,}5}{s} - \frac{0{,}5}{s+2}\).

**Si fallaste:** [Cálculo, módulo 4](/curso/calculo/4).

</details>

**Pregunta 5**
¿Qué función del tiempo tiene transformada \(\frac{1}{s+2}\)?

<details>
<summary>Ver respuesta</summary>

\(e^{-2t}\) para \(t \ge 0\).

**Si fallaste:** [Señales y Sistemas, módulo 5](/curso/senales-sistemas/5).

</details>

**Pregunta 6**
¿Qué hace la acción integral de un PID y qué riesgo tiene?

<details>
<summary>Ver respuesta</summary>

Elimina el error que queda en reposo. A cambio, retrasa el lazo y puede acumular de más si el actuador llega a su límite.

**Si fallaste:** [Control 1, módulo 14](/curso/control-1/14).

</details>

**Pregunta 7**
Calcula \(\begin{pmatrix}0&1\\-6&-5\end{pmatrix}\begin{pmatrix}0\\1\end{pmatrix}\).

<details>
<summary>Ver respuesta</summary>

\(\begin{pmatrix}1\\-5\end{pmatrix}\): multiplicar por \((0,1)\) toma la segunda columna.

**Si fallaste:** [Álgebra Lineal, módulo 1](/curso/algebra-lineal/1).

</details>

**Pregunta 8**
¿Cuáles son los autovalores de \(\begin{pmatrix}0&1\\-6&-5\end{pmatrix}\)?

<details>
<summary>Ver respuesta</summary>

\(\lambda^2 + 5\lambda + 6 = 0 \Rightarrow \lambda = -2\) y \(\lambda = -3\).

**Si fallaste:** [Álgebra Lineal, módulo 5](/curso/algebra-lineal/5).

</details>

**Pregunta 9**
¿Cuánto mide el complejo \(0{,}6 + 0{,}8j\)? ¿Está dentro del círculo de radio 1?

<details>
<summary>Ver respuesta</summary>

\(\sqrt{0{,}36+0{,}64} = 1\): está justo **sobre** el borde, ni dentro ni fuera.

**Si fallaste:** [Matemáticas Base, módulo 7](/curso/matematicas-base/7).

</details>

**Pregunta 10**
Una señal tiene 10 Hz. ¿Con cuántas muestras por segundo, como mínimo, hay que medirla?

<details>
<summary>Ver respuesta</summary>

Más de 20. Con 20 o menos, se confunde con una señal más lenta.

**Si fallaste:** [Señales y Sistemas, módulo 11](/curso/senales-sistemas/11).

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Prueba de entrada: 10 preguntas»:** revisa signos, unidades y cada paso algebraico.
