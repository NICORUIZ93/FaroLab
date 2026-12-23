# Módulo 4: Circuitos trifásicos balanceados

**Vienes de:** [Circuitos, módulo 16](/curso/circuitos-ii/3) — ya dominas potencia compleja en AC.

**Sigues con:** [Módulo 5: Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos](/curso/circuitos-ii/5).
**Necesitas:** Fasores ([Módulo 14](/curso/circuitos-ii/1)) y suma de complejos ([Matemáticas Base, capítulo 7](/curso/matematicas-base/7)).
**Al terminar podrás:**
- Deducir la relación entre voltajes de línea y de fase en conexión estrella (\(V_L = \sqrt{3} V_f \angle +30^\circ\)).
- Analizar sistemas trifásicos balanceados reduciéndolos a un circuito equivalente monofásico por fase.
- Calcular potencia activa, reactiva y aparente trifásica total.

#### Marco teórico y modelo mental
Todo análisis de circuitos descansa sobre dos leyes físicas de conservación (**LKC** para carga en nodos y **LKV** para energía en lazos) unidas a las ecuaciones constitutivas de cada elemento (\(R, L, C\), diodos y transistores). En dominio temporal describen ecuaciones diferenciales; en régimen sinusoidal y Laplace se transforman en álgebra de impedancias. En este módulo aplicas exactamente ese principio al trabajar con **Circuitos trifásicos balanceados**.

### Tema 1: Conexión estrella (Y) y deducción de √3∠30° · Integración · 35 min

#### Problema de apertura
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

\[
\boxed{\,P_{3\phi} = \sqrt{3}\,V_L I_L\cos\theta, \qquad Q_{3\phi} = \sqrt{3}\,V_L I_L\operatorname{sen}\theta, \qquad S_{3\phi} = \sqrt{3}\,V_L I_L\,}
\]

### Tema 2: Resolver por fase y potencia trifásica · Aplicación · 30 min

#### Idea clave
Un sistema balanceado se resuelve con **una sola fase** y luego se escala. En Y: \(V_f=V_L/\sqrt3\) e \(I_L=I_f\). En \(\Delta\): \(V_f=V_L\) e \(I_L=\sqrt3\,I_f\). La potencia no depende de la conexión: \(P_{3\phi}=\sqrt3\,V_L I_L\cos\theta\) y \(S_{3\phi}=\sqrt3\,V_L I_L\).

#### Ejemplo resuelto — carga en Δ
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

```practica
id: tri-iph-delta
pregunta: Carga en \(\Delta\) balanceada: tensión de fase \(240\ \text{V}\), impedancia de fase \(12\ \Omega\). ¿Cuánto vale \(|I_f|\)?
respuesta: 20
unidad: A
tolerancia: 2%
pista: En \(\Delta\), \(V_f=V_L\). Ley de Ohm: \(I_f=V_f/|Z_f|\).
solucion: \(I_f=240/12=20\ \text{A}\).
```

```practica
id: tri-il-delta
pregunta: En una carga en \(\Delta\) la corriente de fase es \(10\ \text{A}\). ¿Cuánto vale la corriente de línea \(|I_L|\)?
respuesta: 17.32
unidad: A
tolerancia: 2%
pista: En \(\Delta\), \(I_L=\sqrt3\,I_f\).
solucion: \(I_L=\sqrt3\cdot 10=17.32\ \text{A}\).
```

```practica
id: tri-p3f
pregunta: Sistema trifásico balanceado con \(V_L=208\ \text{V}\), \(I_L=10\ \text{A}\) y factor de potencia \(0.8\). ¿Cuál es la potencia activa trifásica \(P_{3\phi}\) en W?
respuesta: 2882
unidad: W
tolerancia: 2%
pista: \(P_{3\phi}=\sqrt3\,V_L I_L\cos\theta\).
solucion: \(P_{3\phi}=\sqrt3\cdot 208\cdot 10\cdot 0.8=2882\ \text{W}\).
```

### Tema 3: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Voltaje de línea desde fase](/content/figures/circuitos/circuitos-ii-m4-fig2-894.svg)

Un sistema en estrella tiene voltaje de fase \(V_f = 120\,\text{V}_{\text{rms}}\). Halla la magnitud de los voltajes de línea y \(\mathbf{V}_{ab}\) si \(\mathbf{V}_{an} = 120\angle 0^\circ\,\text{V}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \(V_L = \sqrt{3}(120) \approx \mathbf{207.85\,\text{V}}\), \(\mathbf{V}_{ab} = \mathbf{207.85\angle 30^\circ\,\text{V}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Corriente de fase en Y-Y](/content/figures/circuitos/circuitos-ii-m4-fig3-894.svg)

En el circuito monofásico equivalente de la figura (\(\mathbf{V}_{an} = 120\angle 0^\circ\,\text{V}\), \(Z_L = 10 + j5\,\Omega\)), halla \(\mathbf{I}_a, \mathbf{I}_b, \mathbf{I}_c\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un sistema trifásico balanceado Y–Y de secuencia positiva (\(abc\)), la corriente de fase se obtiene con el equivalente monofásico \(\mathbf{I}_a = \mathbf{V}_{an}/Z_L\), y las otras dos fases tienen igual magnitud desfasadas \(-120^\circ\) y \(+120^\circ\).
- **Paso 2 · Planteamiento y cálculo:** \(Z_L = 11.18\angle 26.57^\circ\,\Omega\). \(\mathbf{I}_a = \mathbf{10.73\angle -26.57^\circ\,\text{A}}\), \(\mathbf{I}_b = \mathbf{10.73\angle -146.57^\circ\,\text{A}}\), \(\mathbf{I}_c = \mathbf{10.73\angle +93.43^\circ\,\text{A}}\).
- **Comprobación:** Verifica que la suma fasorial de las tres corrientes sea cero (\(\mathbf{I}_a + \mathbf{I}_b + \mathbf{I}_c = 0\), corriente de neutro nula).

</details>

#### Ejercicio 3 (Nivel 1 · Básico)

![Potencia trifásica total](/content/figures/circuitos/circuitos-ii-m4-fig4-894.svg)

Una carga trifásica conectada a \(V_L = 480\,\text{V}\) absorbe \(I_L = 20\,\text{A}\) con \(\text{fp} = 0.85\) en atraso. Halla \(P_{3\phi}\) y \(S_{3\phi}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \(S_{3\phi} = \sqrt{3}(480)(20) \approx \mathbf{16.63\,\text{kVA}}\), \(P_{3\phi} = 16.63(0.85) \approx \mathbf{14.13\,\text{kW}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Conversión Δ → Y de carga](/content/figures/circuitos/circuitos-ii-m4-fig5-894.svg)

Una carga en triángulo tiene \(Z_\Delta = 18 - j9\,\Omega\) por fase y se alimenta con \(V_L = 208\,\text{V}\). Halla la impedancia equivalente por fase en estrella \(Z_Y\) y la corriente de línea \(I_L\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Una carga trifásica balanceada en triángulo (\(\Delta\)) se convierte a su estrella equivalente mediante \(Z_Y = Z_\Delta / 3\), lo que permite usar directamente el circuito monofásico por fase con \(V_f = V_L / \sqrt{3}\).
- **Paso 2 · Planteamiento y cálculo:** \(Z_Y = Z_\Delta / 3 = \mathbf{6 - j3\,\Omega} = 6.708\angle -26.57^\circ\,\Omega\). \(V_f = 208/\sqrt{3} = 120.1\,\text{V}\). \(I_L = 120.1/6.708 \approx \mathbf{17.90\,\text{A}}\).
- **Comprobación:** Verifica directamente en \(\Delta\): \(I_f = 208 / \lvert 18 - j9\rvert = 208 / 20.125 = 10.336\,\text{A} \implies I_L = \sqrt{3}\,I_f \approx 17.90\,\text{A}\).

</details>

#### Ejercicio 5 (Nivel 2 · Intermedio)

![Potencia desde circuito monofásico](/content/figures/circuitos/circuitos-ii-m4-fig6-894.svg)

En el ejercicio 2 (\(V_f = 120\,\text{V}, I_a = 10.73\,\text{A}, Z_L = 10+j5\,\Omega\)), calcula la potencia activa total trifásica.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \(P_{3\phi} = 3 I_a^2 R = 3(10.733^2)(10) \approx \mathbf{3456\,\text{W}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 6 (Nivel 2 · Intermedio)

![Impedancia de línea en Y-Y](/content/figures/circuitos/circuitos-ii-m4-fig7-894.svg)

Si la fuente da \(V_f = 120\angle 0^\circ\,\text{V}\), la línea tiene \(Z_{\text{lín}} = 1 + j1\,\Omega\) y la carga es \(Z_Y = 11 + j4\,\Omega\), halla \(\mathbf{I}_a\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En el equivalente monofásico de un sistema Y–Y balanceado, la impedancia de línea queda en serie con la impedancia de carga por fase (\(Z_{\text{tot}} = Z_{\text{lín}} + Z_Y\)).
- **Paso 2 · Planteamiento y cálculo:** \(Z_{\text{tot}} = 12 + j5 = 13\angle 22.62^\circ\,\Omega \implies \mathbf{I}_a = \frac{120\angle 0^\circ}{13\angle 22.62^\circ} = \mathbf{9.231\angle -22.62^\circ\,\text{A}}\).
- **Comprobación:** Comprueba la caída de tensión en línea más carga: \((9.231\angle -22.62^\circ)(13\angle 22.62^\circ) = 120\angle 0^\circ\,\text{V}\).

</details>

#### Ejercicio 7 (Nivel 3 · Examen)

![Motor trifásico y eficiencia](/content/figures/circuitos/circuitos-ii-m4-fig8-894.svg)

Un motor trifásico a \(440\,\text{V}\) entrega \(15\,\text{kW}\) mecánicos con eficiencia \(\eta = 90\%\) y \(\text{fp} = 0.8\). Halla la corriente de línea \(I_L\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Un motor trifásico a \(440\,\text{V}\) entrega \(15\,\text{kW}\) mecánicos con eficiencia \(\eta = 90\%\) y \(\text{fp} = 0.8\). Halla la corriente de línea \(I_L\).
- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \(P_{\text{elec}} = 15\,\text{kW} / 0.9 = 16.667\,\text{kW}\). \(I_L = \frac{16\,667}{\sqrt{3}(440)(0.8)} \approx \mathbf{27.34\,\text{A}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Ejercicio 8 (Nivel 3 · Examen)

![Corrección de fp en sistema trifásico](/content/figures/circuitos/circuitos-ii-m4-fig9-894.svg)

Para el motor anterior (\(P = 16.67\,\text{kW}, \text{fp}=0.8\)), ¿qué potencia reactiva capacitiva total \(Q_{C,3\phi}\) lo lleva a \(\text{fp} = 0.95\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Para el motor anterior (\(P = 16.67\,\text{kW}, \text{fp}=0.8\)), ¿qué potencia reactiva capacitiva total \(Q_{C,3\phi}\) lo lleva a \(\text{fp} = 0.95\)?
- **Regla aplicada y por qué:** Álgebra fasorial compleja y relación de impedancias \(Z = R + jX\).
- **Desarrollo paso a paso:** \(Q_C = 16.67(\tan 36.87^\circ - \tan 18.19^\circ) = 16.67(0.75 - 0.3287) \approx \mathbf{7.02\,\text{kvar}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice la corriente que regresa por el cable neutro en una carga Y–Y perfectamente balanceada.

<details>
<summary>Comprobar predicción</summary>

Exactamente \(0\,\text{A}\) (la suma de tres fasores iguales a \(120^\circ\) es cero).

</details>

#### Detecta el error
Un alumno olvidó el factor \(\sqrt{3}\) y escribió \(P_{3\phi} = V_L I_L\cos\theta\). Corrige.

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(\mathbf{V}_{ab} = \sqrt{3}V_f\angle 30^\circ\) | Voltaje de línea en estrella | Tema 1 |
| \(P_{3\phi} = \sqrt{3}V_L I_L \cos\theta\) | Potencia activa trifásica | Tema 1 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 12.

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: ac-vl
pregunta: En conexión estrella con \(V_{fase}=120\ \text{V}\), ¿la tensión de línea \(V_L\)?
respuesta: 207.8
unidad: V
tolerancia: 1%
pista: \(V_L=\sqrt3\,V_{fase}\).
solucion: \(\sqrt3\cdot120=207{,}8\ \text{V}\).
```

```practica
id: ac-p3f
pregunta: Potencia trifásica con \(V_L=208\), \(I_L=10\), \(fp=0{,}8\): \(P=\sqrt3\,V_L I_L\cos\theta\). ¿Cuánto (W)?
respuesta: 2882
unidad: W
tolerancia: 2%
pista: \(P_{3\phi}=\sqrt3\,V_L I_L\cos\theta\).
solucion: \(\sqrt3\cdot208\cdot10\cdot0{,}8\approx2882\ \text{W}\).
```
