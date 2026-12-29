# Módulo 4: Circuitos trifásicos balanceados

**Vienes de:** [Módulo 3](/curso/circuitos-ii/3) — ya dominas potencia compleja en AC.

**Sigues con:** [Módulo 5: Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos](/curso/circuitos-ii/5).
**Necesitas:** Fasores ([Módulo 1](/curso/circuitos-ii/1)) y suma de complejos ([Matemáticas Base, capítulo 7](/curso/matematicas-base/7)).
**Al terminar podrás:**
- Deducir la relación entre voltajes de línea y de fase en conexión estrella (\(V_L = \sqrt{3} V_f \angle +30^\circ\)).
- Analizar sistemas trifásicos balanceados reduciéndolos a un circuito equivalente monofásico por fase.
- Calcular potencia activa, reactiva y aparente trifásica total.

### Antes de empezar: el problema en palabras y los símbolos

Una bicicleta con un solo pedal avanza a tirones. Con dos es más suave, y con tres separados por igual, el empuje sería constante. Eso es la trifásica: tres ondas corridas un tercio de vuelta. Entregan potencia **constante**, sin tirones, y con menos cobre.

| Símbolo | Qué es |
|---|---|
| \(V_f\) | Tensión de fase: de una línea al neutro |
| \(V_L\) | Tensión de línea: entre dos líneas; \(V_L = \sqrt3\,V_f\) en estrella |
| Y | Estrella: las tres cargas comparten un punto |
| Δ | Triángulo: cada carga va entre dos líneas |

### Tema 1: Conexión estrella (Y) y deducción de √3∠30° · Integración · 35 min

#### Explicación

**Problema de apertura**
¿Por qué la transmisión eléctrica industrial usa tres fases separadas \(120^\circ\) y de dónde sale \(V_L = \sqrt{3}\,V_f \angle 30^\circ\)?

En un generador trifásico balanceado de secuencia positiva (\(abc\)), tres voltajes de fase de igual magnitud \(V_f\) están desfasados \(120^\circ\): \(\mathbf{V}_{an} = V_f\angle 0^\circ\), \(\mathbf{V}_{bn} = V_f\angle -120^\circ\), \(\mathbf{V}_{cn} = V_f\angle +120^\circ\). El **voltaje de línea** entre las fases \(a\) y \(b\) es:

\[
\begin{aligned}
\mathbf{V}_{ab} &= \mathbf{V}_{an} - \mathbf{V}_{bn} = V_f(1\angle 0^\circ - 1\angle -120^\circ) \\
&= V_f\left[1 - \left(-\frac{1}{2} - j\frac{\sqrt{3}}{2}\right)\right] = V_f\left(\frac{3}{2} + j\frac{\sqrt{3}}{2}\right) = \boxed{\,\sqrt{3}\,V_f\angle 30^\circ\,}
\end{aligned}
\]

En conexión **triángulo (\(\Delta\))**, ocurre el dual: \(V_L = V_f\) e \(I_L = \sqrt{3}\,I_f\angle -30^\circ\). Toda red Y–Y balanceada tiene corriente de neutro nula (\(I_n = 0\)) y se resuelve con **un solo circuito monofásico**:

![Equivalente monofásico de un sistema trifásico Y-Y](/content/figures/circuitos/c17-trifasico-monofasico.svg)

La potencia trifásica total es 3 veces la de una fase (\(P_{3\phi} = 3 V_f I_f\cos\theta\)); sustituyendo \(V_f = V_L/\sqrt{3}\) (en Y) o \(I_f = I_L/\sqrt{3}\) (en \(\Delta\)):

#### Ejemplos

\[
\boxed{\,P_{3\phi} = \sqrt{3}\,V_L I_L\cos\theta, \qquad Q_{3\phi} = \sqrt{3}\,V_L I_L\operatorname{sen}\theta, \qquad S_{3\phi} = \sqrt{3}\,V_L I_L\,}
\]

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-4-1
pregunta: En una fuente en estrella, la tensión de fase es 127 V. ¿Cuál es la tensión de línea?
respuesta: 220
unidad: V
tolerancia: 1%
pista: Multiplica por \(\sqrt3\).
solucion: \(127\sqrt3\approx220\) V.
paso: Multiplica por \(\sqrt3\).
paso: \(127\sqrt3\approx220\) V.
```

### Tema 2: Resolver por fase y potencia trifásica · Integración · 30 min

#### Explicación

**Idea clave**
Un sistema balanceado se resuelve con **una sola fase** y luego se escala. En Y: \(V_f=V_L/\sqrt3\) e \(I_L=I_f\). En \(\Delta\): \(V_f=V_L\) e \(I_L=\sqrt3\,I_f\). La potencia no depende de la conexión: \(P_{3\phi}=\sqrt3\,V_L I_L\cos\theta\) y \(S_{3\phi}=\sqrt3\,V_L I_L\).

#### Ejemplos

**Ejemplo resuelto — carga en Δ**
Una carga balanceada en \(\Delta\) con \(Z_f=10\angle 30^\circ\,\Omega\) se alimenta con \(V_L=208\,\text{V}\). Halla \(I_f\), \(I_L\) y la potencia trifásica.

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 1 · Tensión de fase:** en \(\Delta\), \(V_f=V_L=208\,\text{V}\).
- **Paso 2 · Corriente de fase:** \(I_f=V_f/|Z_f|=208/10=20.8\,\text{A}\).
- **Paso 3 · Corriente de línea:** \(I_L=\sqrt3\,I_f=\sqrt3\cdot 20.8=\mathbf{36.0\,\text{A}}\).
- **Paso 4 · Potencia:** \(S_{3\phi}=\sqrt3\,V_L I_L=\sqrt3\cdot 208\cdot 36.0=\mathbf{12\,979\,\text{VA}}\); \(P=S\cos 30^\circ=\mathbf{11\,240\,\text{W}}\); \(Q=S\operatorname{sen}30^\circ=\mathbf{6\,490\,\text{VAR}}\).
- **Comprobación:** por fase, \(S=3V_f I_f=3\cdot 208\cdot 20.8=12\,979\,\text{VA}\): coincide. ✓

</details>

![Equivalente monofásico para resolver por fase](/content/figures/circuitos/c17-trifasico-monofasico.svg)

Resuelve y comprueba al instante:


#### Comprueba que funciona
```practica
id: tri-iph-delta
pregunta: Carga en \(\Delta\) balanceada: tensión de fase \(240\ \text{V}\), impedancia de fase \(12\ \Omega\). ¿Cuánto vale \(|I_f|\)?
respuesta: 20
unidad: A
tolerancia: 2%
pista: En \(\Delta\), \(V_f=V_L\). Ley de Ohm: \(I_f=V_f/|Z_f|\).
solucion: \(I_f=240/12=20\ \text{A}\).
paso: \(I_f=240/12=20\ \text{A}\).
paso: Resultado comprobado: 20.
```

```practica
id: tri-il-delta
pregunta: En una carga en \(\Delta\) la corriente de fase es \(10\ \text{A}\). ¿Cuánto vale la corriente de línea \(|I_L|\)?
respuesta: 17.32
unidad: A
tolerancia: 2%
pista: En \(\Delta\), \(I_L=\sqrt3\,I_f\).
solucion: \(I_L=\sqrt3\cdot 10=17.32\ \text{A}\).
paso: \(I_L=\sqrt3\cdot 10=17.32\ \text{A}\).
paso: Resultado comprobado: 17.32.
```

```practica
id: tri-p3f
pregunta: Sistema trifásico balanceado con \(V_L=208\ \text{V}\), \(I_L=10\ \text{A}\) y factor de potencia \(0.8\). ¿Cuál es la potencia activa trifásica \(P_{3\phi}\) en W?
respuesta: 2882
unidad: W
tolerancia: 2%
pista: \(P_{3\phi}=\sqrt3\,V_L I_L\cos\theta\).
solucion: \(P_{3\phi}=\sqrt3\cdot 208\cdot 10\cdot 0.8=2882\ \text{W}\).
paso: \(P_{3\phi}=\sqrt3\cdot 208\cdot 10\cdot 0.8=2882\ \text{W}\).
paso: Resultado comprobado: 2882.
```

### Tema 3: Cargas trifásicas desbalanceadas · Integración · 40 min

#### Explicación

![Sistema trifásico en estrella desbalanceado: las tres impedancias difieren y la corriente de neutro IN = Ia + Ib + Ic es distinta de cero](/content/figures/eng-editorial/c2-m4-trifasico-desbalanceado.svg)

**Para qué sirve:** en una instalación real las tres fases casi nunca cargan igual, y el neutro lleva la diferencia.

**Con neutro (estrella, 4 hilos).** Cada fase mantiene su voltaje, así que se calcula por separado:

\[
I_a = \frac{V_{an}}{Z_a},\quad I_n = I_a + I_b + I_c
\]

#### Ejemplos

**Ejemplo resuelto.** Secuencia abc, 120 V de fase, cargas resistivas de 12, 24 y 24 Ω.

1. Magnitudes: 10 A, 5 A y 5 A.
2. Ángulos: \(0^\circ\), \(-120^\circ\) y \(120^\circ\).
3. Las dos de 5 A suman \(-5\) A.
4. \(I_n = 10 - 5 = 5\) A.
5. Potencia: \(120\cdot(10+5+5) = 2400\) W.

**Sin neutro.** El punto central de la carga se desplaza y unas fases reciben más voltaje que otras. Se resuelve por mallas o con el teorema de Millman.

> **Error común:** usar \(P = \sqrt3 V_L I_L\cos\phi\). Solo vale balanceado; aquí se suman las tres fases.

#### Comprueba que funciona

Con tres cargas de 24 Ω, ¿cuánto vale \(I_n\)?

<details>
<summary>Ver solución</summary>

Cero: tres corrientes de 5 A separadas 120° se cancelan.

</details>

### Tema 4: Inductancia mutua y el transformador ideal · Integración · 50 min

#### Explicación

![Transformador ideal con relación de espiras N1 a N2](/content/figures/eng-editorial/cii-transformador.svg)

Observa la relación inversa entre tensión y corriente: si subes el voltaje, baja la corriente en la misma proporción.

**Para qué sirve:** es el principio de los cargadores, las subestaciones y el aislamiento entre circuitos.

**Inductancia mutua.** La corriente de una bobina induce voltaje en otra:

\[
V_1 = j\omega L_1 I_1 + j\omega M I_2,\quad M = k\sqrt{L_1L_2}
\]

El **punto** marca los terminales con la misma polaridad. El acople \(k\) va de 0 a 1.

**Transformador ideal** (\(k = 1\), sin pérdidas), con \(N_1\) y \(N_2\) vueltas:

\[
\frac{V_2}{V_1} = \frac{N_2}{N_1},\quad \frac{I_2}{I_1} = \frac{N_1}{N_2},\quad Z_{vista} = \left(\frac{N_1}{N_2}\right)^2 Z_L
\]

#### Ejemplos

**Ejemplo resuelto.** 120 V, relación 10 a 1 y carga de 6 Ω.

1. \(V_2 = 12\) V e \(I_2 = 2\) A.
2. \(I_1 = 0{,}2\) A.
3. La fuente ve \(100\cdot 6 = 600\ \Omega\), y \(120/600 = 0{,}2\) A. ✓

**Simulación.** La relación de inductancias es el cuadrado de la de vueltas: 100 mH y 25 mH con `K1 L1 L2 1` dan una relación de 2 a 1.

> **Error común:** esperar que un transformador funcione con corriente continua. Sin cambio de flujo no hay voltaje inducido.

#### Comprueba que funciona

Para que 8 Ω se vean como 800 Ω, ¿qué relación de vueltas necesitas?

<details>
<summary>Ver solución</summary>

\((N_1/N_2)^2 = 100\), así que 10 a 1.

</details>

### Tema 5: Práctica de sistemas trifásicos en estrella y delta · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Voltaje de línea desde fase](/content/figures/circuitos/circuitos-ii-m4-fig2-894.svg)

Un sistema en estrella tiene voltaje de fase \(V_f = 120\,\text{V}_{\text{rms}}\). Halla la magnitud de los voltajes de línea y \(\mathbf{V}_{ab}\) si \(\mathbf{V}_{an} = 120\angle 0^\circ\,\text{V}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En una conexión estrella (Y) balanceada de secuencia positiva, el voltaje de línea supera al de fase en un factor \(\sqrt{3}\) y lo adelanta \(30^\circ\): \(V_L = \sqrt{3}\,V_f\).
- **Desarrollo paso a paso:** \(V_L = \sqrt{3}(120) \approx \mathbf{207.85\,\text{V}}\), \(\mathbf{V}_{ab} = \mathbf{207.85\angle 30^\circ\,\text{V}}\).
- **Comprobación:** Comprueba la relación \(V_L = \sqrt{3}\,V_f\) y el desfase de \(\pm 30^\circ\) según la secuencia de fases.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Corriente de fase en Y-Y](/content/figures/circuitos/circuitos-ii-m4-fig3-894.svg)

En el circuito monofásico equivalente de la figura (\(\mathbf{V}_{an} = 120\angle 0^\circ\,\text{V}\), \(Z_L = 10 + j5\,\Omega\)), halla \(\mathbf{I}_a, \mathbf{I}_b, \mathbf{I}_c\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un sistema trifásico balanceado Y–Y de secuencia positiva (\(abc\)), la corriente de fase se obtiene con el equivalente monofásico \(\mathbf{I}_a = \mathbf{V}_{an}/Z_L\), y las otras dos fases tienen igual magnitud desfasadas \(-120^\circ\) y \(+120^\circ\).
- **Paso 2 · Planteamiento y cálculo:** \(Z_L = 11.18\angle 26.57^\circ\,\Omega\). \(\mathbf{I}_a = \mathbf{10.73\angle -26.57^\circ\,\text{A}}\), \(\mathbf{I}_b = \mathbf{10.73\angle -146.57^\circ\,\text{A}}\), \(\mathbf{I}_c = \mathbf{10.73\angle +93.43^\circ\,\text{A}}\).
- **Comprobación:** Verifica que la suma fasorial de las tres corrientes sea cero (\(\mathbf{I}_a + \mathbf{I}_b + \mathbf{I}_c = 0\), corriente de neutro nula).

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Potencia trifásica total](/content/figures/circuitos/circuitos-ii-m4-fig4-894.svg)

Una carga trifásica conectada a \(V_L = 480\,\text{V}\) absorbe \(I_L = 20\,\text{A}\) con \(\text{fp} = 0.85\) en atraso. Halla \(P_{3\phi}\) y \(S_{3\phi}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En cualquier carga trifásica balanceada (Y o \(\Delta\)), la potencia activa total en términos de magnitudes de línea es \(P_{3\phi} = \sqrt{3}\,V_L I_L \cos\theta\).
- **Desarrollo paso a paso:** \(S_{3\phi} = \sqrt{3}(480)(20) \approx \mathbf{16.63\,\text{kVA}}\), \(P_{3\phi} = 16.63(0.85) \approx \mathbf{14.13\,\text{kW}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Conversión Δ → Y de carga](/content/figures/circuitos/circuitos-ii-m4-fig5-894.svg)

Una carga en triángulo tiene \(Z_\Delta = 18 - j9\,\Omega\) por fase y se alimenta con \(V_L = 208\,\text{V}\). Halla la impedancia equivalente por fase en estrella \(Z_Y\) y la corriente de línea \(I_L\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Una carga trifásica balanceada en triángulo (\(\Delta\)) se convierte a su estrella equivalente mediante \(Z_Y = Z_\Delta / 3\), lo que permite usar directamente el circuito monofásico por fase con \(V_f = V_L / \sqrt{3}\).
- **Paso 2 · Planteamiento y cálculo:** \(Z_Y = Z_\Delta / 3 = \mathbf{6 - j3\,\Omega} = 6.708\angle -26.57^\circ\,\Omega\). \(V_f = 208/\sqrt{3} = 120.1\,\text{V}\). \(I_L = 120.1/6.708 \approx \mathbf{17.90\,\text{A}}\).
- **Comprobación:** Verifica directamente en \(\Delta\): \(I_f = 208 / \lvert 18 - j9\rvert = 208 / 20.125 = 10.336\,\text{A} \implies I_L = \sqrt{3}\,I_f \approx 17.90\,\text{A}\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Potencia desde circuito monofásico](/content/figures/circuitos/circuitos-ii-m4-fig6-894.svg)

En el ejercicio 2 (\(V_f = 120\,\text{V}, I_a = 10.73\,\text{A}, Z_L = 10+j5\,\Omega\)), calcula la potencia activa total trifásica.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Como las tres fases son idénticas, la potencia activa trifásica total es tres veces la disipada en la parte resistiva de una fase: \(P_{3\phi} = 3\,I_a^2 R\).
- **Desarrollo paso a paso:** \(P_{3\phi} = 3 I_a^2 R = 3(10.733^2)(10) \approx \mathbf{3456\,\text{W}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Impedancia de línea en Y-Y](/content/figures/circuitos/circuitos-ii-m4-fig7-894.svg)

Si la fuente da \(V_f = 120\angle 0^\circ\,\text{V}\), la línea tiene \(Z_{\text{lín}} = 1 + j1\,\Omega\) y la carga es \(Z_Y = 11 + j4\,\Omega\), halla \(\mathbf{I}_a\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En el equivalente monofásico de un sistema Y–Y balanceado, la impedancia de línea queda en serie con la impedancia de carga por fase (\(Z_{\text{tot}} = Z_{\text{lín}} + Z_Y\)).
- **Paso 2 · Planteamiento y cálculo:** \(Z_{\text{tot}} = 12 + j5 = 13\angle 22.62^\circ\,\Omega \implies \mathbf{I}_a = \frac{120\angle 0^\circ}{13\angle 22.62^\circ} = \mathbf{9.231\angle -22.62^\circ\,\text{A}}\).
- **Comprobación:** Comprueba la caída de tensión en línea más carga: \((9.231\angle -22.62^\circ)(13\angle 22.62^\circ) = 120\angle 0^\circ\,\text{V}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Motor trifásico y eficiencia](/content/figures/circuitos/circuitos-ii-m4-fig8-894.svg)

Un motor trifásico a \(440\,\text{V}\) entrega \(15\,\text{kW}\) mecánicos con eficiencia \(\eta = 90\%\) y \(\text{fp} = 0.8\). Halla la corriente de línea \(I_L\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** La potencia eléctrica de entrada de un motor se obtiene dividiendo la potencia mecánica útil entre su eficiencia (\(P_{\text{el}} = P_{\text{mec}}/\eta\)), y luego se despeja \(I_L = \frac{P_{\text{el}}}{\sqrt{3}\,V_L\,\text{fp}}\).
- **Desarrollo paso a paso:** \(P_{\text{elec}} = 15\,\text{kW} / 0.9 = 16.667\,\text{kW}\). \(I_L = \frac{16\,667}{\sqrt{3}(440)(0.8)} \approx \mathbf{27.34\,\text{A}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Corrección de fp en sistema trifásico](/content/figures/circuitos/circuitos-ii-m4-fig9-894.svg)

Para el motor anterior (\(P = 16.67\,\text{kW}, \text{fp}=0.8\)), ¿qué potencia reactiva capacitiva total \(Q_{C,3\phi}\) lo lleva a \(\text{fp} = 0.95\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** La potencia reactiva capacitiva total requerida para pasar de \(\theta_1\) a \(\theta_2\) sin cambiar la potencia activa es \(Q_C = P(\tan\theta_1 - \tan\theta_2)\).
- **Desarrollo paso a paso:** \(Q_C = 16.67(\tan 36.87^\circ - \tan 18.19^\circ) = 16.67(0.75 - 0.3287) \approx \mathbf{7.02\,\text{kvar}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice la corriente que regresa por el cable neutro en una carga Y–Y perfectamente balanceada.

<details>
<summary>Comprobar predicción</summary>

Exactamente \(0\,\text{A}\) (la suma de tres fasores iguales a \(120^\circ\) es cero).

</details>

**Detecta el error**

Un alumno escribió \(P_{3\phi} = V_L I_L\cos\theta\) para una carga trifásica balanceada. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Falta \(\sqrt3\). Cada fase da \(V_fI_f\cos\theta\) y son tres. En estrella \(V_f = \frac{V_L}{\sqrt3}\), así que \(3\cdot\frac{V_L}{\sqrt3}I_L\cos\theta = \sqrt3\,V_LI_L\cos\theta\). Olvidarlo deja la potencia un 42 % por debajo.

</details>

## Taller 4: El mismo motor en estrella y en triángulo

> **Qué vas a resolver:** tres impedancias de \(6+j8\ \Omega\) en una red de 208 V de línea, primero en Y y después en Δ. Es el arranque «estrella-triángulo» que usan los motores industriales.

### Paso 1. En estrella

- Cada una recibe \(\frac{208}{\sqrt3} = 120.1\) V.
- \(\lvert Z\rvert = 10\ \Omega\): \(I = 12.0\) A, que es también la corriente de línea.
- \(P = 3I^2R = 3\cdot12.01^2\cdot6 = 2596\) W.

### Paso 2. En triángulo

- Cada una recibe los 208 V completos: \(I_f = 20.8\) A.
- Por la línea pasa \(\sqrt3\cdot20.8 = 36.0\) A.
- \(P = 3\cdot20.8^2\cdot6 = 7788\) W.

### Paso 3. Qué significa

En triángulo la línea lleva **3 veces** más corriente y la potencia es 3 veces mayor. Por eso un motor grande arranca en estrella (pide un tercio) y pasa a triángulo cuando ya gira.

### Paso 4. Compruébalo

`taller4.py`

```python
import numpy as np
import matplotlib.pyplot as plt

VL, Z = 208, 6 + 8j
a = np.exp(-2j * np.pi / 3)
Van = np.array([1, a, a**2]) * VL / np.sqrt(3)
Iy = Van / Z
print(f"estrella : corriente de línea = {abs(Iy[0]):.1f} A   P = {sum(Van * np.conj(Iy)).real:.0f} W   neutro = {abs(sum(Iy)):.1f} A")

Vab = Van - np.roll(Van, -1)                          # tensión entre dos líneas
Id = Vab / Z
Il = Id - np.roll(Id, 1)
print(f"triángulo: corriente de línea = {abs(Il[0]):.1f} A   P = {sum(Vab * np.conj(Id)).real:.0f} W   razón = {abs(Il[0]) / abs(Iy[0]):.2f}")

t = np.linspace(0, 2 / 60, 1000)
onda = lambda F: np.sqrt(2) * np.real(F[:, None] * np.exp(1j * 377 * t))
p = onda(Van) * onda(Iy)
print(f"potencia total en el tiempo: entre {p.sum(0).min():.0f} y {p.sum(0).max():.0f} W")
for k, n in enumerate("ABC"):
    plt.plot(t * 1000, p[k], lw=1, label=f"fase {n}")
plt.plot(t * 1000, p.sum(0), "k", label="total")
plt.xlabel("tiempo (ms)")
plt.ylabel("potencia (W)")
plt.legend(loc="center right")
plt.savefig("m4-trifasica.png")
```

```bash
python3 taller4.py
```

```salida
estrella : corriente de línea = 12.0 A   P = 2596 W   neutro = 0.0 A
triángulo: corriente de línea = 36.0 A   P = 7788 W   razón = 3.00
potencia total en el tiempo: entre 2596 y 2596 W
```

![Cada fase entrega a tirones, pero la suma es una línea recta](./figures/m4-trifasica.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(P_Y = 7788\) W | Aplicaste 208 V a cada carga en estrella | En Y cada una recibe \(V_L/\sqrt3\). |
| Corriente de línea 20.8 A en Δ | Diste la de fase | En Δ la de línea es \(\sqrt3\) veces mayor. |
| \(P = 1499\) W en estrella | Multiplicaste por \(\sqrt3\) la potencia de una fase | Son **3** cargas: \(3P_f\). El \(\sqrt3\) va con \(V_LI_L\). |

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(\mathbf{V}_{ab} = \sqrt{3}V_f\angle 30^\circ\) | Voltaje de línea en estrella | Tema 1 |
| \(P_{3\phi} = \sqrt{3}V_L I_L \cos\theta\) | Potencia activa trifásica | Tema 1 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 12.

## Autoevaluación del capítulo

```practica
id: ac-vl
pregunta: En conexión estrella con \(V_{fase}=120\ \text{V}\), ¿la tensión de línea \(V_L\)?
respuesta: 207.8
unidad: V
tolerancia: 1%
pista: \(V_L=\sqrt3\,V_{fase}\).
solucion: \(\sqrt3\cdot120=207{,}8\ \text{V}\).
paso: \(\sqrt3\cdot120=207{,}8\ \text{V}\).
paso: Resultado comprobado: 207.8.
```

```practica
id: ac-p3f
pregunta: Potencia trifásica con \(V_L=208\), \(I_L=10\), \(fp=0{,}8\): \(P=\sqrt3\,V_L I_L\cos\theta\). ¿Cuánto (W)?
respuesta: 2882
unidad: W
tolerancia: 2%
pista: \(P_{3\phi}=\sqrt3\,V_L I_L\cos\theta\).
solucion: \(\sqrt3\cdot208\cdot10\cdot0{,}8\approx2882\ \text{W}\).
paso: \(\sqrt3\cdot208\cdot10\cdot0{,}8\approx2882\ \text{W}\).
paso: Resultado comprobado: 2882.
```
