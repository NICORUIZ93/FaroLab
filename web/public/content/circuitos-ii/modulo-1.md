# Módulo 1: Senoides y fasores

**Vienes de:** [Circuitos, módulo 13](/curso/electronica-i/5) — ya dominas respuestas transitorias en el tiempo.

**Sigues con:** [Módulo 2: Análisis de circuitos AC en estado estacionario](/curso/circuitos-ii/2).
**Necesitas:** Fórmula de Euler y números complejos ([Matemáticas Base, capítulo 7](/curso/matematicas-base/7)) y derivadas de senoides ([Cálculo, capítulo 1](/curso/calculo/1)).
**Al terminar podrás:**
- Justificar por qué la representación fasorial \(v(t) = \operatorname{Re}\{\mathbf{V} e^{j\omega t}\}\) convierte derivadas en multiplicaciones por \(j\omega\).
- Deducir las impedancias complejas \(Z_R = R\), \(Z_L = j\omega L\) y \(Z_C = \frac{1}{j\omega C} = -j\frac{1}{\omega C}\).

#### Marco teórico y modelo mental
Todo análisis de circuitos descansa sobre dos leyes físicas de conservación (**LKC** para carga en nodos y **LKV** para energía en lazos) unidas a las ecuaciones constitutivas de cada elemento (\(R, L, C\), diodos y transistores). En dominio temporal describen ecuaciones diferenciales; en régimen sinusoidal y Laplace se transforman en álgebra de impedancias. En este módulo aplicas exactamente ese principio al trabajar con **Senoides y fasores**.

### Tema 1: Por qué funcionan los fasores: Euler y Re{V e^(jωt)} · Integración · 30 min

#### Problema de apertura
Resolver EDO cada vez que aplicas una senoide en AC es larguísimo. ¿Cómo usas la fórmula de Euler para convertir derivadas en multiplicaciones algebraicas?

En estado estacionario senoidal (cuando todas las fuentes tienen la misma frecuencia \(\omega\)), cada voltaje \(v(t) = V_m\cos(\omega t + \phi)\) es, por la fórmula de Euler, la parte real de una exponencial compleja:

\[
v(t) = \operatorname{Re}\!\left\{\underbrace{V_m e^{j\phi}}_{\mathbf{V}}\,e^{j\omega t}\right\}
\]

Al complejo \(\mathbf{V} = V_m \angle \phi\) (que guarda amplitud y fase, sin el tiempo) lo llamamos **fasor**. Su gran poder aparece al derivar respecto al tiempo:

\[
\frac{d}{dt}\bigl(\mathbf{V} e^{j\omega t}\bigr) = \boxed{\,j\omega\,\mathbf{V}\,e^{j\omega t}\,}
\]

¡Derivar en el tiempo equivale simplemente a **multiplicar por \(j\omega\)** en el dominio fasorial!

### Tema 2: Impedancias de R, L y C deducidas · Integración · 30 min

Aplicando la regla \(\frac{d}{dt} \leftrightarrow j\omega\) a las leyes de cada elemento:
- **Resistor:** \(v = R i \implies \mathbf{V} = R\mathbf{I} \implies \boxed{\,Z_R = R\,}\).
- **Inductor:** \(v = L\frac{di}{dt} \implies \mathbf{V} = j\omega L\,\mathbf{I} \implies \boxed{\,Z_L = j\omega L\,}\) (el voltaje adelanta \(90^\circ\) a la corriente).
- **Capacitor:** \(i = C\frac{dv}{dt} \implies \mathbf{I} = j\omega C\,\mathbf{V} \implies \boxed{\,Z_C = \frac{1}{j\omega C} = -j\frac{1}{\omega C}\,}\) (la corriente adelanta \(90^\circ\)).

![Circuito RLC en dominio fasorial y diagrama de impedancia](/content/figures/circuitos/c14-fasor-rlc.svg)

![Diagrama de impedancia Z = R + jX](/content/figures/circuitos/c14-diagrama-z.svg)

### Tema 3: Ejercicios propuestos · Aplicación · 60 min

> **Chequeo de continuidad en transitorios RC/RL:** la tensión en un condensador \(v_C(t)\) y la corriente en una bobina \(i_L(t)\) **no pueden saltar instantáneamente** (salvo impulsos ideales). Por eso siempre cumples tres fotos: \(t=0^-\) (régimen DC previo), \(t=0^+\) (reemplaza \(C\) por fuente \(v_C(0^-)\) y \(L\) por fuente \(i_L(0^-)\)) y \(t\to\infty\) (nuevo régimen DC).

#### Ejercicio 1 (Nivel 1 · Básico)

![Impedancia equivalente RLC serie](/content/figures/circuitos/circuitos-ii-m1-fig2-510.svg)

En el circuito de la figura (\(R=3\,\Omega, Z_L=j4\,\Omega, Z_C=-j2\,\Omega\), \(\mathbf{V}_s = 12\angle 0^\circ\,\text{V}\)), halla \(Z_{\text{eq}}\) y el fasor corriente \(\mathbf{I}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En régimen sinusoidal permanente, las impedancias en serie se suman como números complejos (\(Z_{\text{eq}} = Z_R + Z_L + Z_C\)) y la corriente fasorial se obtiene por Ley de Ohm compleja (\(\mathbf{I} = \mathbf{V}_s / Z_{\text{eq}}\)).
- **Paso 2 · Planteamiento y cálculo:** \[Z_{\text{eq}} = 3 + j4 - j2 = 3 + j2 = \sqrt{13}\angle 33.69^\circ\,\Omega, \qquad \mathbf{I} = \frac{12\angle 0^\circ}{3.606\angle 33.69^\circ} = \mathbf{3.328\angle -33.69^\circ\,\text{A}}\]
- **Comprobación:** Comprueba magnitud y fase en grados (\(\arctan(2/3) = 33.69^\circ\)) y coherencia de unidades (\(\Omega\), V, A).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![De dominio temporal a fasor](/content/figures/circuitos/circuitos-ii-m1-fig2-401.svg)

Convierte \(v(t) = 20\operatorname{sen}(100t + 30^\circ)\,\text{V}\) a fasor coseno y calcula \(Z_C\) para \(C = 50\,\mu\text{F}\) a \(\omega = 100\,\text{rad/s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por convención fasorial de referencia coseno, \(\operatorname{sen}(\alpha) = \cos(\alpha - 90^\circ)\). La impedancia capacitiva en el dominio fasorial es \(Z_C = \frac{1}{j\omega C} = -j\frac{1}{\omega C}\).
- **Paso 2 · Planteamiento y cálculo:** \(20\operatorname{sen}(\dots) = 20\cos(100t - 60^\circ) \implies \mathbf{V} = \mathbf{20\angle -60^\circ\,\text{V}}\). \(Z_C = -j\frac{1}{100(50\times 10^{-6})} = \mathbf{-j200\,\Omega}\).
- **Comprobación:** Verifica que el ángulo del capacitor sea \(-90^\circ\) y que el desfase entre seno y coseno sea exactamente \(-90^\circ\).

</details>

#### Ejercicio 3 (Nivel 1 · Básico)

![Impedancia inductiva](/content/figures/circuitos/circuitos-ii-m1-fig3-510.svg)

Calcula \(Z_L\) de una bobina de \(L = 25\,\text{mH}\) a \(f = 60\,\text{Hz}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \(\omega = 2\pi(60) = 120\pi \approx 377\,\text{rad/s}\). \(Z_L = j(377)(0.025) \approx \mathbf{j9.425\,\Omega}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Paralelo de impedancias](/content/figures/circuitos/circuitos-ii-m1-fig3-401.svg)

Calcula la impedancia equivalente de \(R = 4\,\Omega\) en paralelo con \(Z_C = -j4\,\Omega\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \[Z_{\text{eq}} = \frac{4(-j4)}{4 - j4} = \frac{-j16(4+j4)}{32} = \mathbf{2 - j2 = 2.828\angle -45^\circ\,\Omega}\]
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 5 (Nivel 2 · Intermedio)

![Divisor de voltaje en AC](/content/figures/circuitos/circuitos-ii-m1-fig4-510.svg)

Si \(\mathbf{V}_s = 10\angle 0^\circ\,\text{V}\) alimenta \(R = 10\,\Omega\) en serie con \(Z_C = -j10\,\Omega\), halla \(\mathbf{V}_C\) y \(v_C(t)\) (a \(\omega = 500\,\text{rad/s}\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En régimen sinusoidal permanente, un divisor de tensión con impedancias complejas cumple la misma regla que en DC: \(\mathbf{V}_C = \mathbf{V}_s \frac{Z_C}{R + Z_C}\), y luego se regresa al dominio del tiempo tomando \(\operatorname{Re}\{\mathbf{V}_C e^{j\omega t}\}\).
- **Paso 2 · Planteamiento y cálculo:** \[\mathbf{V}_C = 10\angle 0^\circ\frac{-j10}{10 - j10} = 10\frac{10\angle -90^\circ}{10\sqrt{2}\angle -45^\circ} = \mathbf{7.071\angle -45^\circ\,\text{V}}\]
En el tiempo: \(v_C(t) = \mathbf{7.071\cos(500t - 45^\circ)\,\text{V}}\).
- **Comprobación:** Comprueba magnitud (\(\lvert\mathbf{V}_R\rvert^2 + \lvert\mathbf{V}_C\rvert^2 = 50 + 50 = 100 = 10^2\)) y fase en grados.

</details>

#### Ejercicio 6 (Nivel 2 · Intermedio)

![Resonancia serie en fasores](/content/figures/circuitos/circuitos-ii-m1-fig5-510.svg)

¿A qué frecuencia \(\omega_0\) se cancelan \(Z_L\) y \(Z_C\) en serie si \(L = 10\,\text{mH}\) y \(C = 10\,\mu\text{F}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** Cuando \(\omega_0 L = \frac{1}{\omega_0 C} \implies \omega_0 = \frac{1}{\sqrt{LC}} = \frac{1}{\sqrt{10^{-7}}} \approx \mathbf{3162.3\,\text{rad/s}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 7 (Nivel 3 · Examen)

![Admitancia equivalente](/content/figures/circuitos/circuitos-ii-m1-fig4-401.svg)

Calcula la admitancia \(Y = 1/Z\) de \(Z = 6 + j8\,\Omega\) y exprésala como conductancia + susceptancia \(G + jB\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Calcula la admitancia \(Y = 1/Z\) de \(Z = 6 + j8\,\Omega\) y exprésala como conductancia + susceptancia \(G + jB\).
- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \[Y = \frac{1}{6 + j8} = \frac{6 - j8}{100} = \mathbf{0.06 - j0.08\,\text{S}}\]
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 8 (Nivel 3 · Examen)

![Respuesta estacionaria temporal](/content/figures/circuitos/circuitos-ii-m1-fig6-510.svg)

Una fuente \(i_s(t) = 5\cos(200t + 15^\circ)\,\text{A}\) entra a un paralelo de \(R = 10\,\Omega\) y \(Z_L = j10\,\Omega\). Halla \(v(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En régimen sinusoidal permanente, combinamos las impedancias en paralelo \(Z_{\text{eq}} = (R \parallel Z_L)\) y aplicamos la Ley de Ohm fasorial \(\mathbf{V} = \mathbf{I}_s Z_{\text{eq}}\) para regresar finalmente al dominio del tiempo.
- **Mapa de la pregunta — TE DAN:** Una fuente \(i_s(t) = 5\cos(200t + 15^\circ)\,\text{A}\) entra a un paralelo de \(R = 10\,\Omega\) y \(Z_L = j10\,\Omega\). Halla \(v(t)\).
- **Desarrollo paso a paso:** \(Z_{\text{eq}} = \frac{10(j10)}{10 + j10} = 5 + j5 = 7.071\angle 45^\circ\,\Omega\).
\(\mathbf{V} = (5\angle 15^\circ)(7.071\angle 45^\circ) = 35.36\angle 60^\circ\,\text{V}\). Luego \(v(t) = \mathbf{35.36\cos(200t + 60^\circ)\,\text{V}}\).
- **Comprobación:** Verifica que el voltaje adelante a la corriente en \(+45^\circ\) (red RL) y que las unidades sean consistentes (\(\Omega\), A, V).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice el ángulo de impedancia de un inductor puro \(Z_L = j\omega L\) frente a un capacitor \(Z_C = -j/(\omega C)\).

<details>
<summary>Comprobar predicción</summary>

\(+90^\circ\) (inductor) y \(-90^\circ\) (capacitor).

</details>

#### Detecta el error
Un alumno sumó \(R = 3\,\Omega\) y \(X_L = 4\,\Omega\) diciendo \(Z = 7\,\Omega\). Corrige con suma compleja \(3 + j4 = 5\angle 53.13^\circ\,\Omega\).

## Resumen de fórmulas

| Elemento | Impedancia | Dónde se dedujo |
|---|---|---|
| \(R, L, C\) | \(Z_R = R,\; Z_L = j\omega L,\; Z_C = \frac{1}{j\omega C}\) | Tema 2 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 9.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ac-vrms
pregunta: Si la tensión pico es \(V_m=170\ \text{V}\), ¿cuánto vale \(V_{rms}\)?
respuesta: 120.2
unidad: V
tolerancia: 1%
pista: \(V_{rms}=V_m/\sqrt2\).
solucion: \(170/\sqrt2=120{,}2\ \text{V}\) (la red de 120 V).
```

```practica
id: ac-zl
pregunta: Un inductor \(L=0{,}1\ \text{H}\) a \(\omega=377\ \text{rad/s}\). ¿Magnitud de su impedancia \(|Z_L|\)?
respuesta: 37.7
unidad: Ω
tolerancia: 1%
pista: \(Z_L=j\omega L\), magnitud \(\omega L\).
solucion: \(377\times0{,}1=37{,}7\ \Omega\).
```

```practica
id: ac-zc
pregunta: Un capacitor \(C=100\ \mu\text{F}\) a \(\omega=377\). ¿Magnitud \(|Z_C|\)?
respuesta: 26.5
unidad: Ω
tolerancia: 1%
pista: \(|Z_C|=1/(\omega C)\).
solucion: \(1/(377\cdot100\times10^{-6})=26{,}5\ \Omega\).
```
