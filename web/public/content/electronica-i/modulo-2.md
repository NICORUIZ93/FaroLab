# Módulo 2: Capacitores: campo eléctrico, i = C dv/dt y energía

**Vienes de:** [Circuitos, módulo 9](/curso/electronica-i/1) — ya dominas circuitos resistivos DC y op-amps ideales.

**Sigues con:** [Módulo 3: Magnetismo e inductores: Biot-Savart, Faraday y v = L di/dt](/curso/electronica-i/3).
**Necesitas:** Derivada e integral ([Cálculo, capítulo 3](/curso/calculo/3)).
**Al terminar podrás:**
- Deducir \(i_C = C\frac{dv_C}{dt}\) desde la carga \(q = C v\) y la energía \(w_C = \frac{1}{2}Cv^2\) integrando la potencia.
- Justificar por qué el voltaje de un capacitor es continuo y por qué en DC estable es un circuito abierto.
- Combinar capacitores en serie y en paralelo.

#### Marco teórico y modelo mental
Todo análisis de circuitos descansa sobre dos leyes físicas de conservación (**LKC** para carga en nodos y **LKV** para energía en lazos) unidas a las ecuaciones constitutivas de cada elemento (\(R, L, C\), diodos y transistores). En dominio temporal describen ecuaciones diferenciales; en régimen sinusoidal y Laplace se transforman en álgebra de impedancias. En este módulo aplicas exactamente ese principio al trabajar con **Capacitores: campo eléctrico, i = C dv/dt y energía**.

### Tema 1: De dónde sale C = εA/d e i = C dv/dt · Aplicación · 35 min

#### Problema de apertura
En un circuito DC estable de \(10\,\text{V}\), conectas un capacitor de \(100\,\mu\text{F}\). ¿Por qué al inicio circula corriente pero después cae a cero?

Un **capacitor** consta de dos placas conductoras paralelas de área \(A\) separadas por un aislante (dieléctrico) de espesor \(d\) y permitividad \(\varepsilon\). Al aplicar un voltaje \(v\), se acumula carga \(+q\) en una placa y \(-q\) en la otra, creando un campo eléctrico \(E = v/d\). Por la ley de Gauss, \(q = \varepsilon A E = \underbrace{\left(\frac{\varepsilon A}{d}\right)}_{C} v\):

\[
q(t) = C\,v_C(t)
\]

Derivando ambos lados respecto al tiempo \(t\) (como \(C\) es constante y \(i = dq/dt\)):

\[
\boxed{\,i_C(t) = C\,\frac{dv_C(t)}{dt}, \qquad v_C(t) = \frac{1}{C}\int_{t_0}^t i_C(\tau)\,d\tau + v_C(t_0)\,}
\]

![Circuito RC en corriente continua](/content/figures/circuitos/c10-capacitor.svg)

### Tema 2: Energía w = ½Cv² deducida y continuidad de v_C · Aplicación · 30 min

#### De dónde sale \(w_C = \frac{1}{2}C v^2\)
La energía almacenada es la integral de la potencia \(p(t) = v\,i = v\left(C\frac{dv}{dt}\right)\):

\[
\begin{aligned}
w_C(t) &= \int_{-\infty}^t v(\tau)\,C\frac{dv(\tau)}{d\tau}\,d\tau = C \int_0^{v(t)} v\,dv = \boxed{\,\frac{1}{2}C\,v^2(t)\,}
\end{aligned}
\]

**Consecuencias físicas directas de \(i_C = C\,dv_C/dt\):**
1. **En DC estable:** si \(v_C\) es constante, \(dv_C/dt = 0 \implies i_C = 0\): el capacitor se comporta como un **circuito abierto**.
2. **Continuidad del voltaje:** si \(v_C\) diera un salto instantáneo, \(dv_C/dt\) sería infinito y exigiría una corriente infinita (imposible en circuitos reales); por tanto \(\boxed{\,v_C(0^+) = v_C(0^-)\,}\).

### Tema 3: Capacitores en serie y en paralelo · Básico · 20 min

- **En paralelo** comparten voltaje \(v\): \(i = \sum C_k \frac{dv}{dt} \implies \boxed{\,C_{\text{eq}} = C_1 + C_2 + \dots\,}\) (suman, al revés que resistencias).
- **En serie** comparten corriente \(i\): \(v = \sum \frac{1}{C_k}\int i\,dt \implies \boxed{\,\frac{1}{C_{\text{eq}}} = \frac{1}{C_1} + \frac{1}{C_2} + \dots\,}\).

### Tema 4: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Corriente en un capacitor](/content/figures/circuitos/electronica-i-m2-fig2-727.svg)

El voltaje en un capacitor de \(C = 10\,\mu\text{F}\) sube linealmente de \(0\,\text{V}\) a \(5\,\text{V}\) en \(2\,\text{ms}\). Calcula la corriente \(i_C\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[i_C = C\frac{dv}{dt} = (10\times 10^{-6})\frac{5 - 0}{2\times 10^{-3}} = \mathbf{25\,\text{mA}}\]

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Energía almacenada](/content/figures/circuitos/electronica-i-m2-fig3-727.svg)

Un capacitor de \(C = 220\,\mu\text{F}\) se carga a \(V = 10\,\text{V}\). Calcula su carga \(q\) y energía almacenada \(w_C\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[q = CV = 220\,\mu\text{F}(10\,\text{V}) = \mathbf{2.2\,\text{mC}}, \qquad w_C = \frac{1}{2}CV^2 = \frac{1}{2}(220\times 10^{-6})(100) = \mathbf{11\,\text{mJ}}\]

</details>

#### Ejercicio 3 (Nivel 1 · Básico)

![Capacitores en paralelo y en serie](/content/figures/circuitos/ex10-3.svg)

Calcula \(C_{\text{eq}}\) de \(6\,\mu\text{F}\) en serie con \((4\,\mu\text{F} \parallel 8\,\mu\text{F})\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento:** Paralelo: \(4 + 8 = 12\,\mu\text{F}\).
- **Paso 3 · Despeje y cálculo:** Serie con \(6\,\mu\text{F}\): \(C_{\text{eq}} = \frac{6\cdot 12}{6+12} = \mathbf{4\,\mu\text{F}}\).

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Capacitor en DC estable](/content/figures/circuitos/electronica-i-m2-fig4-727.svg)

En el circuito DC de la figura en estado estable, halla \(v_C\) y la corriente \(I\) que entra al capacitor.

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** En DC estable \(dv_C/dt = 0 \implies i_C = \mathbf{0\,\text{A}}\) (circuito abierto), luego \(v_C = \mathbf{10\,\text{V}}\).

</details>

#### Ejercicio 5 (Nivel 2 · Intermedio)

![Voltaje desde corriente exponencial](/content/figures/circuitos/ex10-5.svg)

Un capacitor de \(C = 2\,\text{mF}\) descargado (\(v(0)=0\)) recibe \(i(t) = 10 e^{-5t}\,\text{mA}\). Halla \(v(t)\) para \(t \ge 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[v(t) = \frac{1}{2\times 10^{-3}}\int_0^t 10\times 10^{-3} e^{-5\tau}\,d\tau = 5\left[-\frac{1}{5}e^{-5\tau}\right]_0^t = \mathbf{1 - e^{-5t}\,\text{V}}\]

</details>

#### Ejercicio 6 (Nivel 2 · Intermedio)

![Capacitancia geométrica](/content/figures/circuitos/electronica-i-m2-fig5-727.svg)

Dos placas paralelas de área \(A = 0.02\,\text{m}^2\) separadas \(d = 0.5\,\text{mm}\) en aire (\(\varepsilon_0 = 8.854\times 10^{-12}\,\text{F/m}\)). Calcula \(C\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La capacitancia geométrica de placas paralelas depende exclusivamente de la permitividad del dieléctrico \(\varepsilon\), el área \(A\) y la separación \(d\) (\(C = \varepsilon A/d\)).
- **Paso 2 · Planteamiento y cálculo:** \[C = \varepsilon_0\frac{A}{d} = 8.854\times 10^{-12}\frac{0.02}{5\times 10^{-4}} \approx \mathbf{354.2\,\text{pF}}\]
- **Comprobación:** Verifica unidades SI (\(\text{F/m} \cdot \text{m}^2 / \text{m} = \text{F}\)) y orden de magnitud (picofaradios para áreas de centímetros cuadrados en aire).

</details>

#### Ejercicio 7 (Nivel 3 · Examen)

![Divisor capacitivo en DC](/content/figures/circuitos/ex10-7.svg)

Dos capacitores descargados \(C_1 = 3\,\mu\text{F}\) y \(C_2 = 6\,\mu\text{F}\) en serie se conectan a \(18\,\text{V}\). Halla el voltaje final en cada uno.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En capacitores en serie inicialmente descargados circula la misma corriente \(i(t)\), por lo que acumulan la misma carga \(q = C_{\text{eq}} V\) y el voltaje se reparte inversamente a la capacitancia (\(V_k = q/C_k\)).
- **Mapa de la pregunta — TE DAN:** Dos capacitores descargados \(C_1 = 3\,\mu\text{F}\) y \(C_2 = 6\,\mu\text{F}\) en serie se conectan a \(18\,\text{V}\). Halla el voltaje final en cada uno.
En serie comparten la misma carga \(q = C_{\text{eq}} V = (2\,\mu\text{F})(18\,\text{V}) = 36\,\mu\text{C}\). Luego \(V_1 = 36/3 = \mathbf{12\,\text{V}}\) y \(V_2 = 36/6 = \mathbf{6\,\text{V}}\).
- **Comprobación:** Verifica LKV (\(V_1 + V_2 = 12 + 6 = 18\,\text{V}\)) y que el capacitor más pequeño soporte la mayor fracción del voltaje.

</details>

#### Ejercicio 8 (Nivel 3 · Examen)

![Potencia instantánea en capacitor](/content/figures/circuitos/electronica-i-m2-fig6-727.svg)

Si \(v_C(t) = 10\operatorname{sen}(100t)\,\text{V}\) en \(C = 50\,\mu\text{F}\), halla \(i_C(t)\) y \(p_C(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Si \(v_C(t) = 10\operatorname{sen}(100t)\,\text{V}\) en \(C = 50\,\mu\text{F}\), halla \(i_C(t)\) y \(p_C(t)\).
\(i_C(t) = C v_C'(t) = 50\times 10^{-6} \cdot 1000\cos(100t) = \mathbf{50\cos(100t)\,\text{mA}}\).
\(p_C(t) = 0.5\operatorname{sen}(100t)\cos(100t) = \mathbf{0.25\operatorname{sen}(200t)\,\text{W}}\) (potencia media cero).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice si el voltaje de un capacitor puede saltar instantáneamente de \(0\,\text{V}\) a \(10\,\text{V}\).

<details>
<summary>Comprobar predicción</summary>

No: exigiría \(i_C = C\,dv/dt \to \infty\).

</details>

#### Detecta el error
Un compañero conectó en serie \(3\,\mu\text{F}\) y \(6\,\mu\text{F}\) sumándolos como \(9\,\mu\text{F}\). Corrige usando la regla de capacitores en serie.

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(i_C = C\,dv_C/dt\) | Ley constitutiva del capacitor | Tema 1 |
| \(w_C = \frac{1}{2}Cv_C^2\) | Energía electrostática | Tema 2 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 6.1–6.3.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: e1m2-i
pregunta: Un capacitor de \(2\ \mu\text{F}\) con \(dv/dt=1000\ \text{V/s}\). Corriente \(i=C\,dv/dt\)?
respuesta: 2
unidad: mA
pista: \(i=C\,dv/dt\).
solucion: \(2\times10^{-6}\cdot1000=2\ \text{mA}\).
```

```practica
id: e1m2-serie
pregunta: Capacitores de \(6\ \mu\text{F}\) y \(3\ \mu\text{F}\) en serie. ¿Equivalente?
respuesta: 2
unidad: µF
pista: En serie: producto sobre suma.
solucion: \(6\cdot3/(6+3)=2\ \mu\text{F}\).
```
