# Módulo 5: Respuesta en frecuencia, función de transferencia, resonancia y filtros pasivos

**Vienes de:** [Módulo 4](/curso/circuitos-ii/4) — ya dominas circuitos AC a frecuencia fija.

**Sigues con:** [Módulo 6: Taller integrador de Circuitos AC y Potencia](/curso/circuitos-ii/6).
**Necesitas:** Decibeles ([Matemáticas Base, capítulo 6](/curso/matematicas-base/6)) y fasores ([Módulo 1](/curso/circuitos-ii/1)).
**Al terminar podrás:**
- Definir la función de transferencia \(H(j\omega) = \mathbf{V}_o / \mathbf{V}_i\) y trazar su diagrama de Bode asintótico.
- Deducir la frecuencia de resonancia \(\omega_0 = 1/\sqrt{LC}\), el factor de calidad \(Q\) y el ancho de banda \(B\).
- Clasificar filtros pasivos pasa-bajas, pasa-altas, pasa-banda y rechaza-banda.

### Antes de empezar: el problema en palabras y los símbolos

Cuando sintonizas una emisora, tu radio recibe todas a la vez y elige una. Lo hace un circuito que deja pasar bien **una** frecuencia y frena las demás. Este módulo explica cómo se escoge esa frecuencia y qué tan estrecha es la selección.

| Símbolo | Qué es |
|---|---|
| \(\omega_c\) | Frecuencia de corte: donde queda el 70.7 % (−3 dB) |
| \(\omega_0\) | Resonancia: bobina y capacitor se cancelan |
| \(Q\) | Qué tan selectivo es; más alto, más estrecho |
| \(B\) | Ancho de banda: rango que deja pasar |

### Tema 1: Función de transferencia H(jω) y diagramas de Bode · Integración · 35 min

#### Explicación

**Problema de apertura**
Un circuito RC deja pasar señales lentas y atenúa señales rápidas. ¿Cómo cuantificas su respuesta en frecuencia y dónde cae a \(-3\,\text{dB}\)?

En lugar de fijar \(\omega\), dejamos la frecuencia libre y calculamos la razón fasorial \(H(j\omega) = \frac{\mathbf{V}_o(j\omega)}{\mathbf{V}_i(j\omega)}\). Para un filtro **pasa-bajas RC** (\(R\) en serie, salida en \(C\)):

\[
H(j\omega) = \frac{\frac{1}{j\omega C}}{R + \frac{1}{j\omega C}} = \boxed{\,\frac{1}{1 + j(\omega / \omega_c)}, \qquad \omega_c = \frac{1}{RC}\,}
\]

En escala de decibeles ([Matemáticas Base, capítulo 6](/curso/matematicas-base/6)), \(\lvert H\rvert_{\text{dB}} = -20\log_{10}\sqrt{1 + (\omega/\omega_c)^2}\):
- Para \(\omega \ll \omega_c\): \(0\,\text{dB}\) (asíntota horizontal).
- En \(\omega = \omega_c\): \(-20\log_{10}(\sqrt{2}) = \mathbf{-3.01\,\text{dB}}\) y fase \(\mathbf{-45^\circ}\).
- Para \(\omega \gg \omega_c\): cae a razón de **\(-20\,\text{dB/década}\)** y la fase tiende a \(-90^\circ\).

#### Ejemplos

![Diagrama de Bode de un filtro pasa-bajas RC](/content/figures/circuitos/c18-bode-rc.svg)

**Ejemplo resuelto.** Filtro RC con \(R = 1\ \text{k}\Omega\) y \(C = 1\ \mu\text{F}\), a \(\omega = 2000\) rad/s.

1. Frecuencia de corte: \(\omega_c = 1/(RC) = 1000\) rad/s.
2. Divide: \(\omega/\omega_c = 2\).
3. Magnitud: \(|H| = 1/\sqrt{1 + 2^2} = 0{,}447\).
4. En decibeles: \(20\log_{10}0{,}447 = -7\) dB.
5. Fase: \(-\arctan 2 = -63{,}4^\circ\).

De una entrada de 10 V salen 4,47 V, atrasados.

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-5-1
pregunta: Para \(H(j\omega)=\dfrac{1}{1+j\omega/100}\), ¿cuál es la ganancia en dB en \(\omega=1000\) rad/s?
respuesta: -20,04
unidad: dB
tolerancia: 1%
pista: Halla el módulo y aplica \(20\log_{10}\).
solucion: \(|H|=1/\sqrt{101}\), que son \(-20{,}04\) dB.
paso: Halla el módulo y aplica \(20\log_{10}\).
paso: \(|H|=1/\sqrt{101}\), que son \(-20{,}04\) dB.
```

### Tema 2: Resonancia RLC, factor de calidad Q y ancho de banda · Integración · 30 min

#### Explicación

![Curva de resonancia RLC: pico en ω0, puntos de media potencia en ω1 y ω2 (-3 dB) y ancho de banda B = ω0 / Q](/content/figures/eng-editorial/c2-m5-resonancia-q-bw.svg)

En un RLC serie, la reactancia total \(X(\omega) = \omega L - \frac{1}{\omega C}\) se anula exactamente en la **frecuencia de resonancia** \(\omega_0 = \frac{1}{\sqrt{LC}}\), donde la impedancia es puramente resistiva mínima (\(Z = R\)) y la corriente es máxima. El **ancho de banda** \(B = \omega_2 - \omega_1\) (puntos de \(-3\,\text{dB}\) / mitad de potencia) mide la selectividad mediante el **factor de calidad** \(Q\):

#### Ejemplos

\[
\boxed{\,Q = \frac{\omega_0 L}{R} = \frac{1}{\omega_0 R C}, \qquad B = \frac{R}{L} = \frac{\omega_0}{Q}\,}
\]

```animacion
rlc-bode-simulador
```

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-5-2
pregunta: Un RLC serie tiene \(R=10\ \Omega\), \(L=0{,}1\) H y \(C=10\ \mu\text{F}\). ¿Cuánto vale \(Q\)?
respuesta: 10
tolerancia: 1%
pista: Calcula \(\omega_0=1/\sqrt{LC}\) para usar \(Q=\omega_0L/R\).
solucion: \(\omega_0=1000\) rad/s y \(Q=1000\cdot0{,}1/10=10\).
paso: Calcula \(\omega_0=1/\sqrt{LC}\) para usar \(Q=\omega_0L/R\).
paso: \(\omega_0=1000\) rad/s y \(Q=1000\cdot0{,}1/10=10\).
```

### Tema 3: Cuadripolos: parámetros Z, Y y H · Experto · 50 min

#### Explicación

![Red lineal de dos puertos (cuadripolo) con variables V1, I1 en puerto de entrada y V2, I2 en puerto de salida](/content/figures/eng-editorial/c2-m5-cuadripolo-puertos.svg)

**Para qué sirve:** describe una caja con entrada y salida sin saber qué hay dentro: amplificadores, filtros y líneas.

| Parámetros | Ecuaciones |
|---|---|
| Z | \(V_1 = z_{11}I_1 + z_{12}I_2\); \(V_2 = z_{21}I_1 + z_{22}I_2\) |
| Y | \(I_1 = y_{11}V_1 + y_{12}V_2\); \(I_2 = y_{21}V_1 + y_{22}V_2\) |
| H | \(V_1 = h_{11}I_1 + h_{12}V_2\); \(I_2 = h_{21}I_1 + h_{22}V_2\) |

**Cómo se miden.** Se anula una variable. Para \(z_{11}\) se deja la salida abierta (\(I_2 = 0\)) y se calcula \(V_1/I_1\).

#### Ejemplos

**Ejemplo resuelto.** Red en T: \(R_a = 10\) a la entrada, \(R_b = 20\) a la salida y \(R_c = 30\) al centro.

1. \(z_{11} = R_a + R_c = 40\ \Omega\).
2. \(z_{22} = R_b + R_c = 50\ \Omega\).
3. \(z_{12} = z_{21} = R_c = 30\ \Omega\).

La matriz Y es la inversa de la Z. Los parámetros H se usan en transistores: \(h_{21}\) es la ganancia de corriente.

> **Error común:** calcular \(y_{11}\) como \(1/z_{11}\). Se miden con condiciones distintas; hay que invertir la matriz completa.

#### Comprueba que funciona

¿Cuál es el determinante de esa matriz Z?

<details>
<summary>Ver solución</summary>

\(40\cdot 50 - 30^2 = 1100\ \Omega^2\).

</details>

### Tema 4: Series de Fourier en circuitos · Experto · 45 min

#### Explicación

**Para qué sirve:** las fuentes conmutadas entregan ondas que no son senoidales. Se descomponen en senos y se analiza cada uno con fasores.

**Onda cuadrada** de \(\pm V\):

\[
v(t) = \frac{4V}{\pi}\left(\operatorname{sen}\omega_0 t + \tfrac13 \operatorname{sen}3\omega_0 t + \tfrac15\operatorname{sen}5\omega_0 t + \cdots\right)
\]

**Método.** Se calcula la salida para cada armónico y se suman en el tiempo (superposición).

![Análisis de un circuito lineal excitado por una señal periódica no senoidal usando series de Fourier y superposición armónica](/content/figures/eng-editorial/cii-m5-fourier-circuitos.svg)

```animacion
fourier-simulador
```

#### Ejemplos

**Ejemplo resuelto.** \(V = 5\) entra a un filtro RC pasa-bajas cuyo corte coincide con la fundamental.

1. Fundamental: \(4\cdot5/\pi = 6{,}37\) V, ganancia \(1/\sqrt{2}\), salida 4,50 V.
2. Tercer armónico: 2,12 V, ganancia \(1/\sqrt{10}\), salida 0,67 V.

El filtro deja casi solo la fundamental.

> **Error común:** sumar las amplitudes de los fasores de frecuencias distintas. Se suman las señales en el tiempo.

#### Comprueba que funciona

¿Cuál es la amplitud del quinto armónico a la entrada?

<details>
<summary>Ver solución</summary>

\(6{,}37/5 \approx 1{,}27\) V.

</details>

### Tema 5: Práctica de filtros pasivos, Bode y resonancia RLC · Experto · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Frecuencia de corte de filtro RC](/content/figures/circuitos/circuitos-ii-m5-fig2-206.svg)

Un filtro pasa-bajas RC usa \(R = 10\,\text{k}\Omega\) y \(C = 10\,\text{nF}\). Calcula \(\omega_c\) y \(f_c\) en Hz.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En un filtro pasa-bajas RC de primer orden, la frecuencia de corte (\(-3\,\text{dB}\), donde \(|X_C| = R\)) es \(\omega_c = \frac{1}{RC}\) y en hercios \(f_c = \frac{1}{2\pi RC}\).
- **Desarrollo paso a paso:** \(\omega_c = \frac{1}{RC} = \frac{1}{10^4 \cdot 10^{-8}} = \mathbf{10\,000\,\text{rad/s}}\), \(f_c = \frac{10\,000}{2\pi} \approx \mathbf{1591.5\,\text{Hz}}\).
- **Comprobación:** Comprueba las frecuencias de corte en rad/s o Hz, la ganancia/atenuación en dB y que la pendiente asintótica coincida con el orden del filtro.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Atenuación en Bode a 10 ω_c](/content/figures/circuitos/circuitos-ii-m5-fig3-206.svg)

Para el filtro pasa-bajas de la figura (\(\omega_c = 1000\,\text{rad/s}\)), estima por asíntota y calcula exactamente \(\lvert H\rvert_{\text{dB}}\) en \(\omega = 10\,000\,\text{rad/s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En el diagrama de Bode de un polo simple \(|H(j\omega)| = \frac{1}{\sqrt{1 + (\omega/\omega_c)^2}}\), la asíntota cae a \(-20\,\text{dB/década}\) a partir de \(\omega_c\) y en \(\omega = \omega_c\) el valor exacto es \(-3{,}01\,\text{dB}\).
- **Desarrollo paso a paso:** Asíntota (1 década arriba): \(\mathbf{-20\,\text{dB}}\). Exacto: \(-20\log_{10}\sqrt{1 + 100} = \mathbf{-20.04\,\text{dB}}\).
- **Comprobación:** Comprueba las frecuencias de corte en rad/s o Hz, la ganancia/atenuación en dB y que la pendiente asintótica coincida con el orden del filtro.

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Filtro pasa-altas RC](/content/figures/circuitos/circuitos-ii-m5-fig4-206.svg)

Si intercambiamos \(R\) y \(C\) (salida ahora sobre \(R\)), escribe \(H(j\omega)\) y halla su límite cuando \(\omega \to 0\) y \(\omega \to \infty\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La función de transferencia \(H(j\omega) = \mathbf{V}_o/\mathbf{V}_i\) se obtiene por divisor de tensión con impedancias \(Z_R = R\) y \(Z_C = 1/(j\omega C)\), y su comportamiento como filtro se verifica en los extremos \(\omega \to 0\) y \(\omega \to \infty\).
- **Paso 2 · Planteamiento:** \(H(j\omega) = \frac{j\omega RC}{1 + j\omega RC}\).
- **Paso 3 · Despeje y cálculo:** En \(\omega \to 0\) vale \(\mathbf{0}\) (bloquea DC); en \(\omega \to \infty\) vale \(\mathbf{1}\) (\(0\,\text{dB}\)).
- **Comprobación:** En \(\omega = \omega_c = 1/(RC)\), \(\lvert H(j\omega_c)\rvert = 1/\sqrt{2} \approx 0.707\) (\(-3.01\,\text{dB}\)) y la fase es \(+45^\circ\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Resonancia, Q y ancho de banda](/content/figures/circuitos/circuitos-ii-m5-fig5-206.svg)

Un RLC serie tiene \(R = 5\,\Omega, L = 20\,\text{mH}, C = 0.5\,\mu\text{F}\). Halla \(\omega_0, Q\) y el ancho de banda \(B\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En resonancia serie (\(\omega_0 = 1/\sqrt{LC}\)), las reactancias inductiva y capacitiva se cancelan exactamente, el factor de calidad es \(Q = \omega_0 L / R\) y el ancho de banda es \(B = \omega_0 / Q = R/L\).
- **Paso 2 · Planteamiento y cálculo:** \(\omega_0 = \frac{1}{\sqrt{0.02 \cdot 0.5\times 10^{-6}}} = \mathbf{10\,000\,\text{rad/s}}\). \(Q = \frac{10000(0.02)}{5} = \mathbf{40}\). \(B = \frac{\omega_0}{Q} = \mathbf{250\,\text{rad/s}}\).
- **Comprobación:** Verifica que \(X_L(\omega_0) = 10\,000(0.02) = 200\,\Omega\) iguala a \(X_C(\omega_0) = 1/(10\,000 \cdot 0.5\times 10^{-6}) = 200\,\Omega\), y que \(B = R/L = 5/0.02 = 250\,\text{rad/s}\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Frecuencias de media potencia](/content/figures/circuitos/circuitos-ii-m5-fig6-206.svg)

Para el circuito del ejercicio 4 (\(\omega_0 = 10\,000, B = 250\,\text{rad/s}\)), estima \(\omega_1\) y \(\omega_2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Para un resonador selectivo (\(Q \ge 10\)), el ancho de banda \(B = \omega_2 - \omega_1\) se reparte casi simétricamente alrededor de \(\omega_0\): \(\omega_{1,2} \approx \omega_0 \mp B/2\).
- **Desarrollo paso a paso:** Para \(Q \ge 10\): \(\omega_1 \approx \omega_0 - B/2 = \mathbf{9875\,\text{rad/s}}\), \(\omega_2 \approx \omega_0 + B/2 = \mathbf{10\,125\,\text{rad/s}}\).
- **Comprobación:** Comprueba las frecuencias de corte en rad/s o Hz, la ganancia/atenuación en dB y que la pendiente asintótica coincida con el orden del filtro.

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Bode con ganancia K](/content/figures/circuitos/circuitos-ii-m5-fig7-206.svg)

Si \(H(j\omega) = \dfrac{10}{1 + j(\omega/100)}\), halla la ganancia en baja frecuencia en dB y la pendiente después de \(\omega = 100\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En forma normalizada \(H(j\omega) = \frac{K}{1 + j(\omega/\omega_c)}\), la ganancia en baja frecuencia en decibelios es \(20\log_{10}|K|\) y cada polo simple aporta una pendiente de \(-20\,\text{dB/década}\) para \(\omega \gg \omega_c\).
- **Desarrollo paso a paso:** En baja frecuencia \(20\log_{10}(10) = \mathbf{20\,\text{dB}}\). Después de \(100\,\text{rad/s}\) cae a \(\mathbf{-20\,\text{dB/déc}}\).
- **Comprobación:** Comprueba las frecuencias de corte en rad/s o Hz, la ganancia/atenuación en dB y que la pendiente asintótica coincida con el orden del filtro.

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Filtro RL pasa-bajas](/content/figures/circuitos/circuitos-ii-m5-fig8-206.svg)

Plantea \(H(j\omega) = \mathbf{V}_o / \mathbf{V}_i\) para un inductor \(L\) en serie con una resistencia \(R\) (salida en \(R\)) y halla su \(\omega_c\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Un divisor de impedancias con \(L\) en serie y salida sobre \(R\) da \(H(j\omega) = \frac{R}{R + j\omega L} = \frac{1}{1 + j\omega/(R/L)}\): deja pasar bajas frecuencias (pasa-bajas) con corte \(\omega_c = R/L\).
- **Desarrollo paso a paso:** \(H(j\omega) = \frac{R}{R + j\omega L} = \frac{1}{1 + j\omega(L/R)} \implies \mathbf{\omega_c = \frac{R}{L}}\).
- **Comprobación:** Comprueba las frecuencias de corte en rad/s o Hz, la ganancia/atenuación en dB y que la pendiente asintótica coincida con el orden del filtro.

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Circuito resonante RLC serie](/content/figures/circuitos/ex18-8.svg)

En el RLC serie del ejercicio 4 (\(Q = 40\)) alimentado con \(10\,\text{V}\) a \(\omega = \omega_0\), halla el voltaje sobre el capacitor \(\lvert\mathbf{V}_C\rvert\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En resonancia serie (\(\omega = \omega_0\)) la corriente es máxima (\(I = V_s/R\)) y la tensión sobre el capacitor (o el inductor) se amplifica exactamente por el factor de calidad: \(|V_C| = Q\,V_s\).
- **Desarrollo paso a paso:** En resonancia el voltaje en \(C\) y en \(L\) se amplifica \(Q\) veces: \(\lvert\mathbf{V}_C\rvert = Q V_s = 40(10) = \mathbf{400\,\text{V}}\).
- **Comprobación:** Comprueba las frecuencias de corte en rad/s o Hz, la ganancia/atenuación en dB y que la pendiente asintótica coincida con el orden del filtro.

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice la pendiente asintótica de un filtro de primer orden pasado \(\omega_c\).

<details>
<summary>Comprobar predicción</summary>

\(-20\,\text{dB/década}\).

</details>

**Detecta el error**

Un compañero leyó \(-3\ \text{dB}\) y dijo que la amplitud cae a la mitad. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Lo que cae a la mitad es la **potencia**. La amplitud queda en \(10^{-3/20} = 0.708\), cerca de \(\frac{1}{\sqrt2}\). La amplitud a la mitad corresponde a \(-6\) dB.

</details>

## Taller 5: Sintonizar una emisora

> **Qué vas a resolver:** un RLC serie para captar 1000 kHz sin que se meta la emisora vecina de 1050 kHz. Bobina de 200 µH.

### Paso 1. El capacitor

\(\omega_0 = 2\pi\cdot10^6 = 6.283\cdot10^6\) rad/s.

\[
C = \frac{1}{\omega_0^2L} = \frac{1}{(6.283\cdot10^6)^2\cdot200\cdot10^{-6}} = 126.7\ \text{pF}
\]

### Paso 2. La resistencia

Cada emisora ocupa 10 kHz: \(B = 2\pi\cdot10^4\) rad/s. \(R = BL = 12.57\ \Omega\). Y \(Q = \frac{1000}{10} = 100\).

### Paso 3. ¿Cuánto queda de la vecina?

En 1050 kHz: \(X = \omega L-\frac{1}{\omega C} = 1319.5-1196.8 = 122.7\ \Omega\).

\[
\lvert H\rvert = \frac{R}{\sqrt{R^2+X^2}} = \frac{12.57}{123.3} = 0.102
\]

Queda el 10 % de la tensión, y solo el 1 % de la potencia.

### Paso 4. Compruébalo

`taller5.py`

```python
import numpy as np
import matplotlib.pyplot as plt

f0, B, L = 1e6, 10e3, 200e-6
C = 1 / ((2 * np.pi * f0) ** 2 * L)
R = 2 * np.pi * B * L
print(f"C = {C * 1e12:.1f} pF   R = {R:.2f} ohmios   Q = {f0 / B:.0f}")

f = np.linspace(900e3, 1100e3, 20_001)
def H(f, R):
    w = 2 * np.pi * f
    return R / abs(R + 1j * (w * L - 1 / (w * C)))
pasa = f[H(f, R) >= 1 / np.sqrt(2)]
print(f"ancho de banda medido = {(pasa[-1] - pasa[0]) / 1000:.1f} kHz   vecina de 1050 kHz: queda {100 * H(1.05e6, R):.0f} %")
print(f"tensión en el capacitor con 1 mV de antena: {abs(1 / (2 * np.pi * f0 * C)) / R:.0f} mV")
for r, n in ((R, "Q = 100"), (10 * R, "Q = 10")):
    plt.plot(f / 1000, H(f, r), label=n)
plt.axvline(1050, color="gray", ls=":", label="emisora vecina")
plt.xlabel("frecuencia (kHz)")
plt.legend()
plt.savefig("m5-radio.png")
```

```bash
python3 taller5.py
```

```salida
C = 126.7 pF   R = 12.57 ohmios   Q = 100
ancho de banda medido = 10.0 kHz   vecina de 1050 kHz: queda 10 %
tensión en el capacitor con 1 mV de antena: 100 mV
```

![Con Q alto la curva es una aguja y la vecina casi desaparece; con Q bajo entran las dos](./figures/m5-radio.png)

La última línea de la salida sorprende: 1 mV de antena produce 100 mV en el capacitor. En resonancia, bobina y capacitor se pasan la energía uno al otro y acumulan \(Q\) veces la entrada. En un circuito de potencia eso mismo puede destruir componentes.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(C = 5\) nF | Usaste \(f\) en vez de \(\omega\) | Falta el \(2\pi\), que además va al cuadrado. |
| \(R = 2\ \Omega\) | \(B\) en hertz | Para \(R=BL\), \(B\) va en rad/s: por \(2\pi\). |
| Mayor \(R\) da más selectividad | Confundiste serie con paralelo | En **serie**, menos resistencia es más \(Q\). |

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(H(j\omega) = \frac{1}{1 + j\omega/\omega_c}\) | Filtro pasa-bajas de 1.er orden | Tema 1 |
| \(Q = \frac{\omega_0 L}{R},\; B = \frac{\omega_0}{Q}\) | Selectividad y ancho de banda | Tema 2 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 14.

## Autoevaluación del capítulo

```practica
id: ac-f0
pregunta: Un RLC con \(L=1\ \text{mH}\) y \(C=1\ \mu\text{F}\). ¿Frecuencia de resonancia \(f_0\) (Hz)?
respuesta: 5033
unidad: Hz
tolerancia: 2%
pista: \(f_0=1/(2\pi\sqrt{LC})\).
solucion: \(1/(2\pi\sqrt{10^{-3}\cdot10^{-6}})\approx5033\ \text{Hz}\).
paso: \(1/(2\pi\sqrt{10^{-3}\cdot10^{-6}})\approx5033\ \text{Hz}\).
```

```practica
id: ac-res-z
pregunta: En resonancia, la reactancia se cancela y la impedancia del RLC serie es puramente... (escribe el valor de \(Z/R\))
respuesta: 1
unidad: 
tolerancia: 0
pista: En \(f_0\), \(X_L=X_C\) así que \(Z=R\).
solucion: \(Z=R\Rightarrow Z/R=1\): la corriente es máxima.
paso: \(Z=R\Rightarrow Z/R=1\): la corriente es máxima.
```

```practica
id: ac-q-calidad
pregunta: Factor de calidad \(Q=\omega_0 L/R\) con \(L=1\ \text{mH}\), \(C=1\ \mu\text{F}\), \(R=10\ \Omega\). ¿Cuánto vale \(Q\)?
respuesta: 3.2
unidad: 
tolerancia: 3%
pista: \(\omega_0=1/\sqrt{LC}\), luego \(Q=\omega_0 L/R\).
solucion: \(\omega_0=31623\Rightarrow Q=31623\cdot10^{-3}/10=3{,}2\).
paso: \(\omega_0=31623\Rightarrow Q=31623\cdot10^{-3}/10=3{,}2\).
```
