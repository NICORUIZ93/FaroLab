# Módulo 1: Senoides y fasores

**Vienes de:** [Módulo 0: Orientación y puerta de entrada](/curso/circuitos-ii/0) — y las bases de [Circuitos I (DC)](/curso/circuitos-i/0).

**Sigues con:** [Módulo 2: Análisis de circuitos AC en estado estacionario](/curso/circuitos-ii/2).
**Necesitas:** Fórmula de Euler y números complejos ([Matemáticas Base, capítulo 7](/curso/matematicas-base/7)) y derivadas de senoides ([Cálculo, capítulo 1](/curso/calculo/1)).
**Al terminar podrás:**
- Justificar por qué la representación fasorial \(v(t) = \operatorname{Re}\{\mathbf{V} e^{j\omega t}\}\) convierte derivadas en multiplicaciones por \(j\omega\).
- Deducir las impedancias complejas \(Z_R = R\), \(Z_L = j\omega L\) y \(Z_C = \frac{1}{j\omega C} = -j\frac{1}{\omega C}\).

### Antes de empezar: el problema en palabras y los símbolos

La tensión de tu casa sube y baja 60 veces por segundo. Dibujar y sumar esas ondas es lento. Pero si todas tienen la misma frecuencia, de cada una solo importan **dos datos**: qué tan alta es y cuánto va adelantada. Un número complejo guarda justo dos datos: por eso sirve.

| Símbolo | Qué es |
|---|---|
| \(V_m\) | Altura máxima de la onda (pico) |
| \(\omega = 2\pi f\) | Velocidad de giro, en rad/s |
| \(\phi\) | Adelanto; positivo es que llega antes |
| \(\mathbf{V} = V_m\angle\phi\) | Fasor: la onda sin el tiempo |
| \(Z\) | Impedancia: cuánto se opone un elemento, y cuánto atrasa |

### Tema 1: Por qué funcionan los fasores: Euler y Re{V e^(jωt)} · Integración · 30 min

#### Explicación

![Fasor giratorio proyectado sobre una onda cosenoidal](/content/figures/eng-editorial/cii-fasores-euler.svg)

Observa cómo la rotación de una flecha fija en el plano complejo genera la onda en el tiempo.

**Problema de apertura**
Resolver ecuaciones diferenciales (EDO) cada vez que aplicas una senoide en AC es larguísimo. ¿Cómo usas la fórmula de Euler para convertir derivadas en multiplicaciones algebraicas?

En estado estacionario senoidal (cuando todas las fuentes tienen la misma frecuencia \(\omega\)), cada voltaje \(v(t) = V_m\cos(\omega t + \phi)\) es, por la fórmula de Euler, la parte real de una exponencial compleja:

\[
v(t) = \operatorname{Re}\!\left\{\underbrace{V_m e^{j\phi}}_{\mathbf{V}}\,e^{j\omega t}\right\}
\]

Al complejo \(\mathbf{V} = V_m \angle \phi\) (que guarda amplitud y fase, sin el tiempo) lo llamamos **fasor**. Su gran poder aparece al derivar respecto al tiempo:

\[
\frac{d}{dt}\bigl(\mathbf{V} e^{j\omega t}\bigr) = \boxed{\,j\omega\,\mathbf{V}\,e^{j\omega t}\,}
\]

#### Ejemplos

¡Derivar en el tiempo equivale simplemente a **multiplicar por \(j\omega\)** en el dominio fasorial!

```animacion
fasores-simulador
```

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-1-1
pregunta: Para \(v(t)=10\cos(100t)\), ¿cuál es la amplitud de \(dv/dt\)?
respuesta: 1000
unidad: V/s
tolerancia: 1%
pista: Derivar equivale a multiplicar el fasor por \(j\omega\).
solucion: \(\omega V_m=100\cdot10=1000\) V/s.
paso: Derivar equivale a multiplicar el fasor por \(j\omega\).
paso: \(\omega V_m=100\cdot10=1000\) V/s.
```

### Tema 2: Impedancias de R, L y C deducidas · Integración · 30 min

#### Explicación

Aplicando la regla \(\frac{d}{dt} \leftrightarrow j\omega\) a las leyes de cada elemento:
- **Resistor:** \(v = R i \implies \mathbf{V} = R\mathbf{I} \implies \boxed{\,Z_R = R\,}\).
- **Inductor:** \(v = L\frac{di}{dt} \implies \mathbf{V} = j\omega L\,\mathbf{I} \implies \boxed{\,Z_L = j\omega L\,}\) (el voltaje adelanta \(90^\circ\) a la corriente).
- **Capacitor:** \(i = C\frac{dv}{dt} \implies \mathbf{I} = j\omega C\,\mathbf{V} \implies \boxed{\,Z_C = \frac{1}{j\omega C} = -j\frac{1}{\omega C}\,}\) (la corriente adelanta \(90^\circ\)).

![Circuito RLC en dominio fasorial y diagrama de impedancia](/content/figures/circuitos/c14-fasor-rlc.svg)

#### Ejemplos

![Diagrama de impedancia Z = R + jX](/content/figures/circuitos/c14-diagrama-z.svg)

**Ejemplo resuelto.** Halla la impedancia de una bobina de 0,1 H y de un capacitor de 10 µF a 60 Hz.

1. Frecuencia angular: \(\omega = 2\pi\cdot 60 = 377\) rad/s.
2. Bobina: \(Z_L = j\omega L = j\,377\cdot 0{,}1 = j37{,}7\ \Omega\).
3. Capacitor: \(Z_C = -j\dfrac{1}{\omega C} = -j\dfrac{1}{377\cdot 10\times10^{-6}} = -j265{,}3\ \Omega\).

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-1-2
pregunta: ¿Cuál es el módulo de la impedancia de una bobina de 0,2 H a 50 Hz?
respuesta: 62,83
unidad: Ω
tolerancia: 1%
pista: Calcula \(\omega=2\pi f\) antes de usar \(\omega L\).
solucion: \(2\pi\cdot50\cdot0{,}2\approx62{,}83\ \Omega\).
paso: Calcula \(\omega=2\pi f\) antes de usar \(\omega L\).
paso: \(2\pi\cdot50\cdot0{,}2\approx62{,}83\ \Omega\).
```

### Tema 3: Práctica de fasores, impedancias y conversiones AC · Integración · 60 min

#### Explicación

> **Chequeo de continuidad en transitorios RC/RL:** la tensión en un condensador \(v_C(t)\) y la corriente en una bobina \(i_L(t)\) **no pueden saltar instantáneamente** (salvo impulsos ideales). Por eso siempre cumples tres fotos: \(t=0^-\) (régimen DC previo), \(t=0^+\) (reemplaza \(C\) por fuente \(v_C(0^-)\) y \(L\) por fuente \(i_L(0^-)\)) y \(t\to\infty\) (nuevo régimen DC).


#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Impedancia equivalente RLC serie](/content/figures/circuitos/circuitos-ii-m1-fig2-510.svg)

En el circuito de la figura (\(R=3\,\Omega, Z_L=j4\,\Omega, Z_C=-j2\,\Omega\), \(\mathbf{V}_s = 12\angle 0^\circ\,\text{V}\)), halla \(Z_{\text{eq}}\) y el fasor corriente \(\mathbf{I}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En régimen sinusoidal permanente, las impedancias en serie se suman como números complejos (\(Z_{\text{eq}} = Z_R + Z_L + Z_C\)) y la corriente fasorial se obtiene por Ley de Ohm compleja (\(\mathbf{I} = \mathbf{V}_s / Z_{\text{eq}}\)).
- **Paso 2 · Planteamiento y cálculo:** \[Z_{\text{eq}} = 3 + j4 - j2 = 3 + j2 = \sqrt{13}\angle 33.69^\circ\,\Omega, \qquad \mathbf{I} = \frac{12\angle 0^\circ}{3.606\angle 33.69^\circ} = \mathbf{3.328\angle -33.69^\circ\,\text{A}}\]
- **Comprobación:** Comprueba magnitud y fase en grados (\(\arctan(2/3) = 33.69^\circ\)) y coherencia de unidades (\(\Omega\), V, A).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![De dominio temporal a fasor](/content/figures/circuitos/circuitos-ii-m1-fig2-401.svg)

Convierte \(v(t) = 20\operatorname{sen}(100t + 30^\circ)\,\text{V}\) a fasor coseno y calcula \(Z_C\) para \(C = 50\,\mu\text{F}\) a \(\omega = 100\,\text{rad/s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por convención fasorial de referencia coseno, \(\operatorname{sen}(\alpha) = \cos(\alpha - 90^\circ)\). La impedancia capacitiva en el dominio fasorial es \(Z_C = \frac{1}{j\omega C} = -j\frac{1}{\omega C}\).
- **Paso 2 · Planteamiento y cálculo:** \(20\operatorname{sen}(\dots) = 20\cos(100t - 60^\circ) \implies \mathbf{V} = \mathbf{20\angle -60^\circ\,\text{V}}\). \(Z_C = -j\frac{1}{100(50\times 10^{-6})} = \mathbf{-j200\,\Omega}\).
- **Comprobación:** Verifica que el ángulo del capacitor sea \(-90^\circ\) y que el desfase entre seno y coseno sea exactamente \(-90^\circ\).

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Impedancia inductiva](/content/figures/circuitos/circuitos-ii-m1-fig3-510.svg)

Calcula \(Z_L\) de una bobina de \(L = 25\,\text{mH}\) a \(f = 60\,\text{Hz}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** La impedancia de un inductor ideal en régimen senoidal permanente es \(Z_L = j\omega L = j(2\pi f)L\), cuya fase es siempre \(+90^\circ\) (la tensión adelanta a la corriente).
- **Desarrollo paso a paso:** \(\omega = 2\pi(60) = 120\pi \approx 377\,\text{rad/s}\). \(Z_L = j(377)(0.025) \approx \mathbf{j9.425\,\Omega}\).
- **Comprobación:** Comprueba la magnitud, la fase (en grados o radianes) y las unidades (\(\Omega\) o \(\text{S}\)) de la impedancia o admitancia equivalente.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Paralelo de impedancias](/content/figures/circuitos/circuitos-ii-m1-fig3-401.svg)

Calcula la impedancia equivalente de \(R = 4\,\Omega\) en paralelo con \(Z_C = -j4\,\Omega\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Dos impedancias en paralelo se combinan con \(Z_{\text{eq}} = \frac{Z_1 Z_2}{Z_1 + Z_2}\), racionalizando el denominador complejo multiplicando por su conjugado.
- **Desarrollo paso a paso:** \[Z_{\text{eq}} = \frac{4(-j4)}{4 - j4} = \frac{-j16(4+j4)}{32} = \mathbf{2 - j2 = 2.828\angle -45^\circ\,\Omega}\]
- **Comprobación:** Comprueba la magnitud, la fase (en grados o radianes) y las unidades (\(\Omega\) o \(\text{S}\)) de la impedancia o admitancia equivalente.

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Divisor de voltaje en AC](/content/figures/circuitos/circuitos-ii-m1-fig4-510.svg)

Si \(\mathbf{V}_s = 10\angle 0^\circ\,\text{V}\) alimenta \(R = 10\,\Omega\) en serie con \(Z_C = -j10\,\Omega\), halla \(\mathbf{V}_C\) y \(v_C(t)\) (a \(\omega = 500\,\text{rad/s}\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En régimen sinusoidal permanente, un divisor de tensión con impedancias complejas cumple la misma regla que en DC: \(\mathbf{V}_C = \mathbf{V}_s \frac{Z_C}{R + Z_C}\), y luego se regresa al dominio del tiempo tomando \(\operatorname{Re}\{\mathbf{V}_C e^{j\omega t}\}\).
- **Paso 2 · Planteamiento y cálculo:** \[\mathbf{V}_C = 10\angle 0^\circ\frac{-j10}{10 - j10} = 10\frac{10\angle -90^\circ}{10\sqrt{2}\angle -45^\circ} = \mathbf{7.071\angle -45^\circ\,\text{V}}\]
En el tiempo: \(v_C(t) = \mathbf{7.071\cos(500t - 45^\circ)\,\text{V}}\).
- **Comprobación:** Comprueba magnitud (\(\lvert\mathbf{V}_R\rvert^2 + \lvert\mathbf{V}_C\rvert^2 = 50 + 50 = 100 = 10^2\)) y fase en grados.

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Resonancia serie en fasores](/content/figures/circuitos/circuitos-ii-m1-fig5-510.svg)

¿A qué frecuencia \(\omega_0\) se cancelan \(Z_L\) y \(Z_C\) en serie si \(L = 10\,\text{mH}\) y \(C = 10\,\mu\text{F}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En resonancia serie las reactancias inductiva y capacitiva se anulan (\(X_L + X_C = \omega_0 L - \frac{1}{\omega_0 C} = 0\)), fijando \(\omega_0 = \frac{1}{\sqrt{LC}}\).
- **Desarrollo paso a paso:** Cuando \(\omega_0 L = \frac{1}{\omega_0 C} \implies \omega_0 = \frac{1}{\sqrt{LC}} = \frac{1}{\sqrt{10^{-7}}} \approx \mathbf{3162.3\,\text{rad/s}}\).
- **Comprobación:** Comprueba la magnitud, la fase (en grados o radianes) y las unidades (\(\Omega\) o \(\text{S}\)) de la impedancia o admitancia equivalente.

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Admitancia equivalente](/content/figures/circuitos/circuitos-ii-m1-fig4-401.svg)

Calcula la admitancia \(Y = 1/Z\) de \(Z = 6 + j8\,\Omega\) y exprésala como conductancia + susceptancia \(G + jB\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** La admitancia es el inverso de la impedancia (\(Y = 1/Z = G + jB\)): se obtiene multiplicando numerador y denominador por el conjugado \(Z^*\), donde \(G = \frac{R}{|Z|^2}\) y \(B = -\frac{X}{|Z|^2}\).
- **Desarrollo paso a paso:** \[Y = \frac{1}{6 + j8} = \frac{6 - j8}{100} = \mathbf{0.06 - j0.08\,\text{S}}\]
- **Comprobación:** Comprueba la magnitud, la fase (en grados o radianes) y las unidades (\(\Omega\) o \(\text{S}\)) de la impedancia o admitancia equivalente.

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Respuesta estacionaria temporal](/content/figures/circuitos/circuitos-ii-m1-fig6-510.svg)

Una fuente \(i_s(t) = 5\cos(200t + 15^\circ)\,\text{A}\) entra a un paralelo de \(R = 10\,\Omega\) y \(Z_L = j10\,\Omega\). Halla \(v(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En régimen sinusoidal permanente, combinamos las impedancias en paralelo \(Z_{\text{eq}} = (R \parallel Z_L)\) y aplicamos la Ley de Ohm fasorial \(\mathbf{V} = \mathbf{I}_s Z_{\text{eq}}\) para regresar finalmente al dominio del tiempo.
- **Desarrollo paso a paso:** \(Z_{\text{eq}} = \frac{10(j10)}{10 + j10} = 5 + j5 = 7.071\angle 45^\circ\,\Omega\).
\(\mathbf{V} = (5\angle 15^\circ)(7.071\angle 45^\circ) = 35.36\angle 60^\circ\,\text{V}\). Luego \(v(t) = \mathbf{35.36\cos(200t + 60^\circ)\,\text{V}}\).
- **Comprobación:** Verifica que el voltaje adelante a la corriente en \(+45^\circ\) (red RL) y que las unidades sean consistentes (\(\Omega\), A, V).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice el ángulo de impedancia de un inductor puro \(Z_L = j\omega L\) frente a un capacitor \(Z_C = -j/(\omega C)\).

<details>
<summary>Comprobar predicción</summary>

\(+90^\circ\) (inductor) y \(-90^\circ\) (capacitor).

</details>

**Detecta el error**

Un alumno sumó \(R = 3\,\Omega\) y \(X_L = 4\,\Omega\) y dijo que \(Z = 7\,\Omega\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Las tensiones de la resistencia y la bobina no llegan al máximo a la vez: están a 90°. Se suman como los catetos de un triángulo: \(Z = 3+j4\), con módulo \(\sqrt{9+16} = 5\ \Omega\) y ángulo \(\arctan\frac43 = 53.13^\circ\).

</details>

## Taller 1: Sumar dos ondas sin dibujarlas

> **Qué vas a resolver:** la suma \(v = 30\cos(377t) + 40\cos(377t-90^\circ)\), y la corriente que produce en una bobina de 50 mH con 10 Ω en serie.

### Paso 1. Pasar a fasores y sumar

- \(30\angle0^\circ = 30\)
- \(40\angle{-90^\circ} = -40j\)

Suma: \(30-40j\). Magnitud \(\sqrt{900+1600} = 50\); ángulo \(\arctan\frac{-40}{30} = -53.13^\circ\).

\[
v(t) = 50\cos(377t-53.13^\circ)\ \text{V}
\]

Fíjate: 30 más 40 no dan 70, porque los picos no ocurren al mismo tiempo.

### Paso 2. La impedancia

\(Z = 10+j\,377\cdot0.05 = 10+18.85j = 21.34\angle62.05^\circ\ \Omega\).

### Paso 3. La corriente

Se dividen magnitudes y se restan ángulos:

\[
\mathbf{I} = \frac{50\angle{-53.13^\circ}}{21.34\angle62.05^\circ} = 2.343\angle{-115.18^\circ}\ \text{A}
\]

La corriente va 62° atrás de la tensión: la bobina la frena.

### Paso 4. Compruébalo contra la ecuación diferencial

`taller1.py`

```python
import cmath, math
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

w, R, L = 377, 10, 0.05
V = 30 + 40 * cmath.exp(-1j * math.pi / 2)
I = V / (R + 1j * w * L)
polar = lambda z: f"{abs(z):.3f} con ángulo {math.degrees(cmath.phase(z)):.2f} grados"
print("V =", polar(V))
print("I =", polar(I))

v = lambda t: 30 * np.cos(w * t) + 40 * np.cos(w * t - np.pi / 2)
t = np.linspace(0.1, 0.1 + 2 / 60, 1000)                 # ya pasó el arranque
i = solve_ivp(lambda s, y: (v(s) - R * y) / L, (0, t[-1]), [0], t_eval=t, rtol=1e-9, atol=1e-11).y[0]
print("pico de corriente resolviendo la ecuación diferencial:", round(i.max(), 3))
ms = (t - 0.1) * 1000
plt.plot(ms, v(t), label="tensión (V)")
plt.plot(ms, 10 * i, label="corriente × 10 (A)")
plt.xlabel("tiempo (ms)")
plt.legend(loc="upper right")
plt.savefig("m1-fasores.png")
```

```bash
python3 taller1.py
```

```salida
V = 50.000 con ángulo -53.13 grados
I = 2.343 con ángulo -115.18 grados
pico de corriente resolviendo la ecuación diferencial: 2.343
```

![La corriente tiene la misma forma que la tensión pero llega después](./figures/m1-fasores.png)

La ecuación diferencial da el mismo pico que el fasor. La diferencia es que el fasor lo dio en tres líneas.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| 70 V | Sumaste las alturas | Las ondas no llegan juntas: suma complejos. |
| \(Z = 28.85\) | Sumaste 10 y 18.85 como números reales | Son perpendiculares: \(\sqrt{10^2+18.85^2}\). |
| Ángulo de I: +8.9° | Sumaste los ángulos al dividir | Al dividir se **restan**. |

## Resumen de fórmulas

| Elemento | Impedancia | Dónde se dedujo |
|---|---|---|
| \(R, L, C\) | \(Z_R = R,\; Z_L = j\omega L,\; Z_C = \frac{1}{j\omega C}\) | Tema 2 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 9.

## Autoevaluación del capítulo

```practica
id: ac-vrms
pregunta: Si la tensión pico es \(V_m=170\ \text{V}\), ¿cuánto vale \(V_{rms}\)?
respuesta: 120.2
unidad: V
tolerancia: 1%
pista: \(V_{rms}=V_m/\sqrt2\).
solucion: \(170/\sqrt2=120{,}2\ \text{V}\) (la red de 120 V).
paso: \(170/\sqrt2=120{,}2\ \text{V}\) (la red de 120 V).
```

```practica
id: ac-zl
pregunta: Un inductor \(L=0{,}1\ \text{H}\) a \(\omega=377\ \text{rad/s}\). ¿Magnitud de su impedancia \(|Z_L|\)?
respuesta: 37.7
unidad: Ω
tolerancia: 1%
pista: \(Z_L=j\omega L\), magnitud \(\omega L\).
solucion: \(377\times0{,}1=37{,}7\ \Omega\).
paso: \(377\times0{,}1=37{,}7\ \Omega\).
```

```practica
id: ac-zc
pregunta: Un capacitor \(C=100\ \mu\text{F}\) a \(\omega=377\). ¿Magnitud \(|Z_C|\)?
respuesta: 26.5
unidad: Ω
tolerancia: 1%
pista: \(|Z_C|=1/(\omega C)\).
solucion: \(1/(377\cdot100\times10^{-6})=26{,}5\ \Omega\).
paso: \(1/(377\cdot100\times10^{-6})=26{,}5\ \Omega\).
```
