# Módulo 5: Circuitos de segundo orden RLC

**Vienes de:** [Módulo 4](/curso/electronica-i/4) — ya dominas transitorios RC y RL de primer orden.

**Sigues con:** [Módulo 6: Semiconductores y diodos](/curso/electronica-i/6).
**Necesitas:** EDO de segundo orden ([Cálculo, capítulo 7](/curso/calculo/7)) y complejos ([Matemáticas Base, capítulo 5](/curso/matematicas-base/5)).
**Al terminar podrás:**
- Plantear la EDO de un circuito RLC serie y paralelo usando Kirchhoff.
- **Deducir de dónde salen** \(\alpha = \frac{R}{2L}\) (serie), \(\alpha = \frac{1}{2RC}\) (paralelo) y \(\omega_0 = \frac{1}{\sqrt{LC}}\).
- Resolver respuestas naturales y al escalón en los tres regímenes de amortiguamiento.

### Antes de empezar: el problema en palabras y los símbolos

Con una bobina **y** un capacitor hay dos depósitos de energía que se la pasan uno al otro, como un columpio que cambia altura por velocidad. La resistencia es la fricción: decide si el columpio se mece muchas veces o se detiene sin rebotar.

| Símbolo | Qué es |
|---|---|
| \(\alpha\) | Qué tan rápido se apaga |
| \(\omega_0\) | A qué ritmo se pasarían la energía si no hubiera resistencia |
| \(\omega_d\) | El ritmo real, un poco más lento |
| Subamortiguado | \(\alpha<\omega_0\): rebota |

### Tema 1: RLC serie sin fuente: EDO y deducción de α y ω₀ · Integración · 40 min

#### Explicación

**Problema de apertura**
Al juntar una resistencia, una bobina y un capacitor en un mismo lazo aparecen oscilaciones. ¿De dónde salen exactamente \(\alpha = \frac{R}{2L}\) y \(\omega_0 = \frac{1}{\sqrt{LC}}\)?

**De dónde salen \(\alpha = \dfrac{R}{2L}\) y \(\omega_0 = \dfrac{1}{\sqrt{LC}}\)**
Considera un resistor \(R\), un inductor \(L\) y un capacitor \(C\) en una sola malla cerrada sin fuentes externas. Aplicando **LKV** alrededor de la malla:

![Circuito RLC serie sin fuente](/content/figures/circuitos/c13-rlc-serie.svg)

\[
R i + L \frac{di}{dt} + v_C = 0
\]

Como todos están en serie, \(i = C\frac{dv_C}{dt}\) y \(\frac{di}{dt} = C\frac{d^2 v_C}{dt^2}\). Sustituyendo y dividiendo todo entre \(LC\) resulta la EDO lineal homogénea de segundo orden:

\[
\frac{d^2 v_C}{dt^2} + \frac{R}{L}\frac{dv_C}{dt} + \frac{1}{LC} v_C = 0
\]

Como demostramos en [Cálculo, capítulo 7](/curso/calculo/7), proponemos \(v_C(t) = A e^{st}\) y obtenemos la **ecuación característica**:

\[
s^2 + \frac{R}{L} s + \frac{1}{LC} = 0
\]

Aplicamos la fórmula cuadrática ([Matemáticas Base, capítulo 5](/curso/matematicas-base/5)):

\[
\begin{aligned}
s_{1,2} &= \frac{-\frac{R}{L} \pm \sqrt{\left(\frac{R}{L}\right)^2 - \frac{4}{LC}}}{2} = -\frac{R}{2L} \pm \sqrt{\left(\frac{R}{2L}\right)^2 - \frac{1}{LC}}
\end{aligned}
\]

¡De aquí nacen exactamente las dos definiciones fundamentales! Llamamos **frecuencia neperiana (coeficiente de amortiguamiento)** a \(\alpha\) y **frecuencia natural no amortiguada** a \(\omega_0\):

\[
\boxed{\,\alpha_{\text{serie}} = \frac{R}{2L}, \qquad \omega_0 = \frac{1}{\sqrt{LC}}, \qquad s_{1,2} = -\alpha \pm \sqrt{\alpha^2 - \omega_0^2}\,}
\]

**Cómo hallar la segunda condición inicial \(\dfrac{dv_C}{dt}(0^+)\) o \(\dfrac{di_L}{dt}(0^+)\)**
En un circuito de 2.º orden tienes dos constantes por hallar (\(A_1, A_2\) o \(A, B\)), así que necesitas dos ecuaciones en \(t = 0^+\):
1. El valor inicial \(v_C(0^+) = v_C(0^-)\) (o \(i_L(0^+) = i_L(0^-)\)).
2. Su derivada inicial, que **siempre sale de las leyes de los elementos** evaluadas en \(t = 0^+\):

\[
\boxed{\,\frac{dv_C}{dt}(0^+) = \frac{i_C(0^+)}{C}, \qquad \frac{di_L}{dt}(0^+) = \frac{v_L(0^+)}{L}\,}
\]

#### Ejemplos

Para hallar \(i_C(0^+)\) o \(v_L(0^+)\), dibuja el circuito en \(t = 0^+\) reemplazando el capacitor por una fuente de voltaje fija \(v_C(0^+)\) y el inductor por una fuente de corriente fija \(i_L(0^+)\), y aplica LKC/LKV.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «RLC serie sin fuente: EDO y deducción de α y ω₀»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Sobreamortiguado, crítico, subamortiguado y RLC paralelo · Integración · 35 min

#### Explicación

1. **\(\alpha > \omega_0\) (Sobreamortiguado):** dos raíces reales negativas \(s_1, s_2\): \(v_C(t) = A_1 e^{s_1 t} + A_2 e^{s_2 t}\).
2. **\(\alpha = \omega_0\) (Críticamente amortiguado):** raíz repetida \(s = -\alpha\): \(v_C(t) = (A_1 + A_2 t)e^{-\alpha t}\).
3. **\(\alpha < \omega_0\) (Subamortiguado):** raíces complejas \(s = -\alpha \pm j\omega_d\) donde \(\omega_d = \sqrt{\omega_0^2 - \alpha^2}\). Por Euler ([Cálculo, capítulo 7](/curso/calculo/7)):
\[v_C(t) = e^{-\alpha t}\bigl(A\cos\omega_d t + B\operatorname{sen}\omega_d t\bigr)\]

![Tres regímenes de respuesta natural en un RLC](/content/figures/circuitos/c13-rlc-casos.svg)

#### Ejemplos

En un **RLC paralelo** (aplicando LKC en el nodo común y derivando respecto al tiempo) se obtiene \(s^2 + \frac{1}{RC}s + \frac{1}{LC} = 0\), de donde \(\boxed{\,\alpha_{\text{paralelo}} = \frac{1}{2RC}\,}\) y la misma \(\omega_0 = \frac{1}{\sqrt{LC}}\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Sobreamortiguado, crítico, subamortiguado y RLC paralelo»:** revisa signos, unidades y cada paso algebraico.

## Taller 5: El rebote en un cable largo

> **Qué vas a resolver:** conectas una placa de 5 V con un cable de 1 µH y 0.1 Ω a un capacitor de 10 µF. La tensión se pasa y puede dañar la entrada. Predices cuánto y lo arreglas.

### Paso 1. Los números

- \(\alpha = \frac{R}{2L} = \frac{0.1}{2\cdot10^{-6}} = 50\,000\ \text{s}^{-1}\)
- \(\omega_0 = \frac{1}{\sqrt{10^{-6}\cdot10^{-5}}} = 316\,228\) rad/s

\(\alpha<\omega_0\): rebota. \(\zeta = \frac{\alpha}{\omega_0} = 0.158\).

### Paso 2. ¿Cuánto se pasa?

\(e^{-\pi\cdot0.158/\sqrt{1-0.025}} = e^{-0.503} = 0.605\). Llega a \(5\cdot1.605 = 8.0\) V. Una entrada que aguanta 6 V se daña **con una fuente correcta de 5 V**.

### Paso 3. El arreglo

Para que no rebote, \(\alpha=\omega_0\): \(R = 2\sqrt{\frac LC} = 2\sqrt{0.1} = 0.632\ \Omega\). Un electrolítico corriente trae cerca de medio ohmio de resistencia propia: puesto en paralelo ayuda a frenar el rebote. Es la razón por la que se mezclan capacitores «buenos» y «malos».

### Paso 4. Compruébalo

`taller5.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

L, C, V = 1e-6, 10e-6, 5
t = np.linspace(0, 100e-6, 5000)
for R in (0.1, 0.3, 0.632):
    a, w0 = R / (2 * L), 1 / np.sqrt(L * C)
    v = V * step(lti([w0**2], [1, 2 * a, w0**2]), T=t)[1]
    print(f"R = {R:.3f}: zeta = {a / w0:.2f}   pico = {v.max():.2f} V")
    plt.plot(t * 1e6, v, label=f"R = {R} Ω")
plt.axhline(6, color="#dc2626", ls=":", label="máximo de la entrada")
plt.xlabel("tiempo (µs)")
plt.ylabel("tensión (V)")
plt.legend()
plt.savefig("m5-cable.png")
```

```bash
python3 taller5.py
```

```salida
R = 0.100: zeta = 0.16   pico = 8.02 V
R = 0.300: zeta = 0.47   pico = 5.92 V
R = 0.632: zeta = 1.00   pico = 5.00 V
```

![Con 0.1 Ω la tensión llega a 8 voltios; con 0.632 Ω sube sin pasarse](./figures/m5-cable.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\alpha = \frac{1}{2RC}\) | Es la del **paralelo** | En serie: \(\frac{R}{2L}\). |
| \(\omega_0 = 10^{11}\) | Faltó la raíz | \(\frac{1}{\sqrt{LC}}\). |
| Pico de 10 V | Supusiste \(R=0\) | Sin pérdidas llega al doble; con pérdidas, a menos. |

### Tema 3: Ejercicios propuestos · Integración · 60 min

#### Explicación

**Ejercicio 1 (Nivel 1 · Básico)**

![Cálculo de α y ω₀ en RLC serie](/content/figures/circuitos/electronica-i-m5-fig2-72.svg)

Un circuito RLC serie tiene \(R = 10\,\Omega\), \(L = 0.5\,\text{H}\) y \(C = 2\,\text{mF}\). Halla \(\alpha\), \(\omega_0\) y clasifica el amortiguamiento.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un circuito RLC serie, la ecuación característica es \(s^2 + \frac{R}{L}s + \frac{1}{LC} = 0\), de modo que \(\alpha = \frac{R}{2L}\) y \(\omega_0 = \frac{1}{\sqrt{LC}}\). El régimen depende de comparar \(\alpha\) con \(\omega_0\).
- **Paso 2 · Planteamiento y cálculo:** \[\alpha = \frac{R}{2L} = \frac{10}{2(0.5)} = \mathbf{10\,\text{Np/s}}, \qquad \omega_0 = \frac{1}{\sqrt{LC}} = \frac{1}{\sqrt{0.5(2\times 10^{-3})}} \approx \mathbf{31.62\,\text{rad/s}}\]
Como \(\alpha < \omega_0\), es **subamortiguado**.
- **Comprobación:** Verifica las unidades (\(\text{Np/s}\) y \(\text{rad/s}\)) y que \(\alpha^2 - \omega_0^2 = 100 - 1000 < 0\) produce raíces complejas conjugadas.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![RLC serie críticamente amortiguado](/content/figures/circuitos/electronica-i-m5-fig3-72.svg)

Para \(L = 1\,\text{H}\) y \(C = 0.04\,\text{F}\), ¿qué resistencia \(R\) produce amortiguamiento crítico?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** El amortiguamiento crítico en un RLC serie ocurre exactamente cuando el discriminante \(\alpha^2 - \omega_0^2 = 0\), es decir, \(\alpha = \omega_0\).
- **Paso 2 · Planteamiento y cálculo:** Exigimos \(\alpha = \omega_0\): \(\frac{R}{2L} = \frac{1}{\sqrt{LC}} \implies R = 2\sqrt{\frac{L}{C}} = 2\sqrt{25} = \mathbf{10\,\Omega}\).
- **Comprobación:** Con \(R = 10\,\Omega\), \(\alpha = 10/(2\cdot 1) = 5\,\text{Np/s}\) y \(\omega_0 = 1/\sqrt{1\cdot 0.04} = 5\,\text{rad/s}\): coinciden.

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Raíces en RLC paralelo](/content/figures/circuitos/electronica-i-m5-fig4-72.svg)

Un RLC paralelo tiene \(R = 250\,\Omega\), \(L = 10\,\text{mH}\) y \(C = 10\,\mu\text{F}\). Halla \(\alpha\) y \(\omega_0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un circuito RLC paralelo, la ecuación característica es \(s^2 + \frac{1}{RC}s + \frac{1}{LC} = 0\), por lo que \(\alpha_{\text{par}} = \frac{1}{2RC}\) y \(\omega_0 = \frac{1}{\sqrt{LC}}\).
- **Paso 2 · Planteamiento y cálculo:** \[\alpha = \frac{1}{2RC} = \mathbf{200\,\text{Np/s}}, \qquad \omega_0 = \frac{1}{\sqrt{10^{-2}\cdot 10^{-5}}} = \mathbf{3162.3\,\text{rad/s}}\]
Como \(\alpha < \omega_0\), es **subamortiguado**.
- **Comprobación:** Verifica que \(\alpha = 200 < \omega_0 \approx 3162.3\), por lo que el circuito oscila antes de extinguirse.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Respuesta natural RLC serie completo](/content/figures/circuitos/electronica-i-m5-fig5-72.svg)

En el RLC serie sin fuente (\(R = 6\,\Omega, L = 1\,\text{H}, C = 0.125\,\text{F}\)), \(v_C(0) = 10\,\text{V}\) e \(i(0) = 0\). Halla \(v_C(t)\) para \(t > 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un RLC serie sobreamortiguado (\(\alpha > \omega_0\)) sin fuente, \(v_C(t) = A_1 e^{s_1 t} + A_2 e^{s_2 t}\). Las constantes se determinan con \(v_C(0^+)\) y \(\frac{dv_C}{dt}(0^+) = \frac{i(0^+)}{C}\).
- **Paso 2 · Planteamiento y cálculo:** \(\alpha = 3, \omega_0^2 = 8 \implies s = -3 \pm \sqrt{9-8} = -2, -4\). De \(A_1 + A_2 = 10\) y \(-2A_1 - 4A_2 = 0\): \(A_1 = 20, A_2 = -10\). **Respuesta:** \(\mathbf{v_C(t) = 20e^{-2t} - 10e^{-4t}\,\text{V}}\).
- **Comprobación:** Evalúa \(v_C(0) = 20 - 10 = 10\,\text{V}\), \(v_C'(0) = -40 + 40 = 0\,\text{V/s}\) (\(i(0)=0\)) y \(v_C(\infty) = 0\,\text{V}\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Respuesta subamortiguada con Euler](/content/figures/circuitos/electronica-i-m5-fig6-72.svg)

En un RLC serie (\(R = 2\,\Omega, L = 1\,\text{H}, C = 0.2\,\text{F}\)) con \(v_C(0) = 4\,\text{V}\) e \(i(0) = 0\), halla \(v_C(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un RLC serie subamortiguado (\(\alpha < \omega_0\)) sin fuente, \(v_C(t) = e^{-\alpha t}(A\cos\omega_d t + B\operatorname{sen}\omega_d t)\) con \(\omega_d = \sqrt{\omega_0^2 - \alpha^2}\). Las constantes salen de \(v_C(0^+)\) y \(\frac{dv_C}{dt}(0^+) = \frac{i(0^+)}{C}\).
- **Paso 2 · Planteamiento y cálculo:** \(\alpha = 1, \omega_0^2 = 5, \omega_d = \sqrt{5-1} = 2\). \(A = 4, -A + 2B = 0 \implies B = 2\). **Respuesta:** \(\mathbf{v_C(t) = e^{-t}(4\cos 2t + 2\operatorname{sen} 2t)\,\text{V}}\).
- **Comprobación:** Evalúa \(v_C(0) = 4\,\text{V}\), \(v_C'(0) = -4 + 4 = 0\,\text{V/s}\) y \(v_C(\infty) = 0\,\text{V}\).

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Respuesta al escalón RLC serie](/content/figures/circuitos/electronica-i-m5-fig7-72.svg)

Al circuito del ejercicio 4 inicialmente en reposo (\(v_C(0)=0, i(0)=0\)) se le aplica un escalón \(V_s = 12\,\text{V}\) en \(t=0\). Halla \(v_C(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La respuesta completa al escalón en un RLC serie sobreamortiguado suma el valor final en DC estable (\(v_C(\infty) = V_s\)) más la respuesta transitoria \(A_1 e^{s_1 t} + A_2 e^{s_2 t}\), ajustada con \(v_C(0^+) = 0\) y \(\frac{dv_C}{dt}(0^+) = 0\).
- **Paso 2 · Planteamiento y cálculo:** \(v_C(\infty) = 12\). De \(12 + A_1 + A_2 = 0\) y \(-2A_1 - 4A_2 = 0\) resulta \(A_1 = -24, A_2 = 12\), luego \(v_C(t) = \mathbf{12 - 24e^{-2t} + 12e^{-4t}\,\text{V}}\).
- **Comprobación:** Evalúa \(v_C(0) = 12 - 24 + 12 = 0\,\text{V}\), \(v_C'(0) = 48 - 48 = 0\,\text{V/s}\) y \(v_C(\infty) = 12\,\text{V}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Hallar dv_C/dt(0+) desde LKC](/content/figures/circuitos/electronica-i-m5-fig8-72.svg)

En un RLC paralelo (\(R = 100\,\Omega, L = 0.25\,\text{H}, C = 100\,\mu\text{F}\)) con \(v(0^+) = 0\) e \(i_L(0^+) = 2\,\text{A}\), halla \(\frac{dv}{dt}(0^+)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un RLC paralelo, la derivada inicial del voltaje se obtiene aplicando LKC en \(t = 0^+\) (con \(i_R(0^+) = v(0^+)/R = 0\)) y usando \(\frac{dv}{dt}(0^+) = \frac{i_C(0^+)}{C}\).
- **Paso 2 · Planteamiento y cálculo:** Por LKC en \(0^+\): \(i_C(0^+) = -i_L(0^+) = -2\,\text{A} \implies \frac{dv}{dt}(0^+) = \frac{-2}{10^{-4}} = \mathbf{-20\,000\,\text{V/s}}\).
- **Comprobación:** Verifica que \(i_R(0^+) + i_L(0^+) + i_C(0^+) = 0 + 2 - 2 = 0\,\text{A}\) y las unidades \(\text{A/F} = \text{V/s}\).

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Oscilador sin pérdidas (R = 0)](/content/figures/circuitos/electronica-i-m5-fig9-72.svg)

Si en el ejercicio 1 hacemos \(R \to 0\), ¿cómo queda la respuesta natural?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Cuando \(R \to 0\) en un RLC serie, no hay disipación de energía (\(\alpha = \frac{R}{2L} = 0\)); la ecuación característica \(s^2 + \omega_0^2 = 0\) tiene raíces imaginarias puras \(s = \pm j\omega_0\), generando un oscilador armónico sin amortiguamiento.
- **Paso 2 · Planteamiento y cálculo:** \(\alpha = 0 \implies s = \pm j\omega_0\): oscilación sostenida sin amortiguamiento \(v_C(t) = V_0\cos(\omega_0 t)\) (con \(\omega_0 \approx 31.62\,\text{rad/s}\) si \(i(0)=0\)).
- **Comprobación:** Verifica que la energía total \(w_C(t) + w_L(t) = \frac{1}{2}CV_0^2\) permanece constante en todo \(t \ge 0\) porque \(R = 0\) no disipa calor.

</details>

**Práctica guiada (predice antes de desplegar)**
Predice si un RLC serie con \(R = 0\) se amortigua o oscila para siempre.

<details>
<summary>Comprobar predicción</summary>

Oscila sin amortiguarse (\(\alpha = 0\)).

</details>

**Detecta el error**

Un compañero usó \(\alpha = \frac{R}{2L}\) en un RLC **paralelo**. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Esa es la del RLC en serie. En paralelo es \(\alpha = \frac{1}{2RC}\). Se recuerda pensando en quién frena: en serie frena más una \(R\) **grande**; en paralelo frena más una \(R\) **pequeña**, porque deja pasar más corriente.

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(\alpha_{\text{serie}} = \frac{R}{2L},\; \alpha_{\text{par}} = \frac{1}{2RC}\) | Coeficiente de amortiguamiento | Tema 1–2 |
| \(\omega_0 = \frac{1}{\sqrt{LC}}\) | Frecuencia natural | Tema 1 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 8.

## Autoevaluación interactiva

```practica
id: e1m5-casos
pregunta: Un RLC con \(\alpha>\omega_0\) es…
opciones:
- [x] sobreamortiguado (no oscila)
- subamortiguado (oscila)
- crítico
- inestable
pista: Compara \(\alpha\) con \(\omega_0\).
solucion: \(\alpha>\omega_0\): raíces reales, sin oscilación.
paso: \(\alpha>\omega_0\): raíces reales, sin oscilación.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: e1m5-w0
pregunta: La frecuencia de resonancia de un RLC serie es…
opciones:
- [x] \(\omega_0=1/\sqrt{LC}\)
- \(\omega_0=R/L\)
- \(\omega_0=1/RC\)
- \(\omega_0=L/C\)
pista: Depende de L y C.
solucion: \(\omega_0=1/\sqrt{LC}\).
paso: \(\omega_0=1/\sqrt{LC}\).
paso: Verifica unidades y consistencia del resultado.
```
