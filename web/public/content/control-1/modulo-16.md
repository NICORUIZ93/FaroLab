# Módulo 16: Respuesta en frecuencia y diagramas de Bode

Vas a leer ganancia y fase de un sistema senoidal, dibujar Bode por factores y calcular los márgenes de estabilidad.

**Objetivo:** Construir diagramas asintóticos de Bode de magnitud y fase e identificar la función de transferencia a partir de una gráfica experimental.

#### Problema de apertura
En laboratorio no tienes las ecuaciones del motor, pero puedes inyectar senoides a distintas frecuencias y medir amplitud y desfase. ¿Cómo graficas y lees en escala logarítmica la dinámica completa del sistema?

#### Marco teórico y modelo mental
La respuesta en frecuencia evalúa \(G(s)\) sobre el eje imaginario \(s=j\omega\), expresando la magnitud en decibeles (\(20\log_{10}|G(j\omega)|\)) y la fase en grados sobre una escala logarítmica de frecuencia. El diagrama de Bode permite sumar factores elementales y leer directamente la estabilidad relativa mediante el margen de fase (MF) y el margen de ganancia (MG).

**Vienes de:** [Módulo 15: Compensadores de adelanto y atraso](/curso/control-1/15).

**Sigues con:** [Módulo 17: Criterio de Nyquist](/curso/control-1/17).

### Antes de empezar: el problema en palabras y los símbolos

Mueve una cuerda larga despacio y la punta te sigue. Muévela muy rápido y la punta casi no se mueve, y además va atrasada. Un diagrama de Bode es la medida de eso: para cada rapidez, **cuánto** pasa (magnitud) y **cuánto se atrasa** (fase).

| Símbolo | Qué es |
|---|---|
| dB | Forma de medir ganancias: +20 dB es ×10; −20 dB es ÷10; −6 dB, la mitad |
| Década | Multiplicar la frecuencia por 10 |
| \(\omega_{gc}\) | Frecuencia donde la ganancia es 1 (0 dB) |
| MF | Margen de fase: cuánto atraso extra aguanta el lazo |
| MG | Margen de ganancia: cuánto puedes subir la ganancia |

### Tema 1: Qué es la respuesta en frecuencia

#### Explicación

Si a un sistema LTI estable se le aplica \(u(t)=A\sin\omega t\), en régimen la salida es otra senoidal de la misma frecuencia:

\[
\begin{aligned}
y(t) &= A|G(j\omega)|\sin\left(\omega t+\angle G(j\omega)\right)
\end{aligned}
\]

**Por qué la frecuencia no cambia.** Una exponencial \(e^{j\omega t}\) es función propia de un sistema LTI: \(G(j\omega)e^{j\omega t}\). La salida solo se escala y se desfasa. La linealidad impide crear frecuencias nuevas.

#### Ejemplos

\(|G(j\omega)|\) es la ganancia a esa frecuencia y \(\angle G(j\omega)\) el desfase.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Qué es la respuesta en frecuencia»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Decibeles y escala logarítmica

#### Explicación

La ganancia se expresa en decibeles:

\[
\begin{aligned}
|G|_{\text{dB}} &= 20\log_{10}|G|
\end{aligned}
\]

| Ganancia | dB |
|---|---|
| 1 | 0 |
| 0.707 | \(-3.01\) |
| 0.1 | \(-20\) |
| 10 | \(+20\) |
| 100 | \(+40\) |

**Por qué se usa.** Un producto de ganancias se vuelve una suma de dB, y un rango enorme se comprime en una gráfica manejable. Una década (×10) son 20 dB.

#### Ejemplos

En fase, una década no cambia la escala: se grafica lineal en grados.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Decibeles y escala logarítmica»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Los bloques básicos del Bode

#### Explicación

| Factor | Magnitud | Fase |
|---|---|---|
| \(K\) | \(20\log K\) | \(0^\circ\) |
| \(j\omega\) | \(+20\) dB/dec | \(+90^\circ\) |
| \(\dfrac{1}{j\omega}\) | \(-20\) dB/dec | \(-90^\circ\) |
| \(1+j\omega/\omega_c\) | \(0\) dB hasta \(\omega_c\), luego \(+20\) dB/dec | \(0^\circ\to+90^\circ\) |
| \(\dfrac{1}{1+j\omega/\omega_c}\) | \(0\) dB hasta \(\omega_c\), luego \(-20\) dB/dec | \(0^\circ\to-90^\circ\) |
| Segundo orden | \(-40\) dB/dec tras \(\omega_n\) | \(0^\circ\to-180^\circ\) |

#### Ejemplos

**Ejemplo resuelto.** Traza el Bode asintótico de

\[
\begin{aligned}
L(s) &= \frac{10}{s(0.1s+1)}
\end{aligned}
\]

- En \(\omega=1\): la ganancia \(K=10\) aporta \(20\log10=20\) dB; el integrador \(1/s\) aporta \(0\) dB porque \(|1/j|=1\). El polo está en \(\omega_c=10\) y todavía no actúa: magnitud \(\approx20\) dB.
- Entre \(\omega=1\) y \(10\): pendiente \(-20\) dB/dec.
- Después de \(10\): pendiente \(-40\) dB/dec.
- Fase: \(-90^\circ\) a baja frecuencia; en \(\omega=10\), \(-90^\circ-45^\circ=-135^\circ\); en alta, \(-180^\circ\).

![Diagrama de Bode de magnitud con asíntotas](/content/figures/control-1/bode-magnitud.svg)

**Ejercicio 1 (Nivel 1 · Básico)**

Convierte a dB: \(|G|=2\), \(0.5\), \(1000\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
20\log2 &= 6.02\,\text{dB} \\
20\log0.5 &= -6.02\,\text{dB} \\
20\log1000 &= 60\,\text{dB}
\end{aligned}
\]
- **Comprobación:** Como \(0.5 = 1/2\), sus valores en dB son opuestos (\(\pm 6.02\,\text{dB}\)); y \(1000 = 10^3\) corresponde a \(3 \times 20 = 60\,\text{dB}\). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

¿Qué pendiente tiene \(1/s^2\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(-40\) dB/dec (\(-20\) por cada integrador) y fase \(-180^\circ\).
- **Comprobación:** Al multiplicar \(\omega\) por 10, \(|1/(j\omega)^2| = 1/\omega^2\) cae en factor 100, es decir, \(20\log_{10}(1/100) = -40\,\text{dB}\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Los bloques básicos del Bode»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Márgenes de estabilidad

#### Explicación

**Frecuencia de cruce de ganancia \(\omega_{gc}\).** Donde \(|L(j\omega)|=1\) (0 dB).

**Margen de fase (MF).**

\[
\begin{aligned}
\text{MF} &= 180^\circ+\angle L(j\omega_{gc})
\end{aligned}
\]

Es cuánto falta para que la fase llegue a \(-180^\circ\) cuando la ganancia es 1. MF positivo: estable.

**Frecuencia de cruce de fase \(\omega_{pc}\).** Donde \(\angle L=-180^\circ\).

**Margen de ganancia (MG).**

\[
\begin{aligned}
\text{MG} &= -20\log_{10}|L(j\omega_{pc})| \quad \text{(en dB)}
\end{aligned}
\]

Es cuántos dB se puede subir la ganancia antes de desestabilizar.

**Relación con \(\zeta\).** Para un segundo orden subamortiguado, \(\text{MF}\approx100\zeta\) con MF en grados. Con \(\zeta=0.5\), MF \(\approx50^\circ\).

#### Ejemplos

**Ejemplo resuelto.** \(L(s)=\dfrac{10}{s(0.1s+1)}\).

\[
\begin{aligned}
|L(j\omega)| &= \frac{10}{\omega\sqrt{1+0.01\omega^2}}=1 \\
100 &= \omega^2(1+0.01\omega^2) \implies \omega_{gc}=7.862\,\text{rad/s} \\
\angle L(j\omega_{gc}) &= -90^\circ-\arctan(0.7862)=-128.17^\circ \\
\text{MF} &= 180-128.17=51.83^\circ
\end{aligned}
\]

La fase nunca llega a \(-180^\circ\) (solo en \(\omega\to\infty\)), así que \(\text{MG}=\infty\).

**Ejercicio 3 (Nivel 2 · Aplicación)**

Para \(L(s)=\dfrac{4}{s(s+2)}\), halla \(\omega_{gc}\) y el margen de fase.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Definición de frecuencia de cruce de ganancia \(|L(j\omega_{gc})|=1\) y margen de fase \(\text{MF}=180^\circ+\angle L(j\omega_{gc})\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
|L| &= \frac{4}{\omega\sqrt{\omega^2+4}}=1 \implies \omega^4+4\omega^2-16=0 \\
\omega^2 &= \frac{-4+\sqrt{16+64}}{2}=2.472 \implies \omega_{gc}=1.572\,\text{rad/s} \\
\angle L &= -90^\circ-\arctan(1.572/2)=-90^\circ-38.17^\circ=-128.17^\circ \\
\text{MF} &= 51.83^\circ
\end{aligned}
\]
Este lazo tiene \(\zeta=0.5\) (\(\omega_n=2\)). Se cumple la regla \(\text{MF}\approx100\zeta\): \(100(0.5)=50^\circ\), muy cerca de \(51.8^\circ\).
- **Comprobación:** Evaluando \(|L(j1.572)| = \frac{4}{1.572\sqrt{2.472+4}} = \frac{4}{1.572\cdot 2.544} = 1.000\). \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

¿Qué significa un margen de fase de \(0^\circ\)? ¿Y uno negativo?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Interpretación del margen de fase \(\text{MF} = 180^\circ + \angle L(j\omega_{gc})\) respecto al punto crítico \(-1\) (\(1\angle -180^\circ\)).
- **Paso 1 · Planteamiento:** MF \(=0^\circ\): la fase ya está en \(-180^\circ\) cuando la ganancia es 1; el lazo está en el límite de estabilidad (oscila).
- **Paso 2 · Despeje y cálculo:** MF negativo: la fase pasó de \(-180^\circ\) con ganancia mayor que 1; para plantas de fase mínima en lazo abierto estable, el lazo cerrado es inestable.
- **Comprobación:** Un \(\text{MF} = 0^\circ\) equivale a \(L(j\omega_{gc}) = -1\), es decir, \(1+L(j\omega_{gc})=0\) (polos sobre el eje \(j\omega\)). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un lazo tiene MF \(=30^\circ\). Estima \(\zeta\) y el sobrepico.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Relación aproximada \(\text{MF}\approx 100\zeta\) (en grados) para un sistema de segundo orden y fórmula de sobrepico \(M_p = e^{-\pi\zeta/\sqrt{1-\zeta^2}}\).
- **Mapa de la pregunta — TE PIDEN:** El factor de amortiguamiento \(\zeta\) estimado y el sobrepico \(M_p\).
\[
\begin{aligned}
\zeta &\approx \frac{30}{100}=0.3 \\
M_p &= e^{-\pi(0.3)/\sqrt{1-0.09}}=e^{-0.988}=0.372=37.2\%
\end{aligned}
\]

Es una estimación para segundo orden; con retardos o polos adicionales, el sobrepico real puede ser mayor.
- **Comprobación:** Un margen de fase bajo (\(30^\circ\)) produce un amortiguamiento bajo (\(\zeta \approx 0.3\)) y un sobrepico elevado (\(>35\%\)), consistente con las tablas de segundo orden. \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 7; Nise, *Sistemas de control moderno*, Cap. 10.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Márgenes de estabilidad»:** revisa signos, unidades y cada paso algebraico.

## Taller 16: Cuánto retardo aguanta tu lazo

> **Qué vas a resolver:** los márgenes de \(L(s) = \frac{20}{s(s+2)(s+10)}\) a mano, y qué significan de verdad: cuánta ganancia y cuántos milisegundos de retardo lo tumban.

### Paso 1. Dónde la fase llega a −180°

\(-90 - \arctan\frac\omega2 - \arctan\frac{\omega}{10} = -180\). Los dos arcotangentes suman 90° cuando \(\frac\omega2\cdot\frac\omega{10} = 1\), o sea \(\omega_{pc} = \sqrt{20} = 4.47\) rad/s.

### Paso 2. Margen de ganancia

\[
\lvert L\rvert = \frac{20}{4.47\sqrt{20+4}\sqrt{20+100}} = \frac{20}{4.47\cdot4.90\cdot10.95} = 0.0833
\]

\(\text{MG} = \frac{1}{0.0833} = 12\), o \(20\log12 = 21.6\) dB. Routh confirma: el límite de \(\frac{K}{s(s+2)(s+10)}\) es \(K=240\), y \(\frac{240}{20} = 12\).

### Paso 3. Margen de fase

Hay que hallar dónde \(\lvert L\rvert=1\) probando valores. En \(\omega = 0.9\): \(\frac{20}{0.9\cdot2.193\cdot10.04} = 1.009\). Casi 1. La fase ahí es \(-90-24.2-5.1 = -119.4^\circ\). MF ≈ **60.6°**.

### Paso 4. En milisegundos

Un retardo \(T\) quita \(\omega_{gc}T\) radianes. Aguanta hasta \(T = \frac{60.6\cdot\pi/180}{0.9} \approx 1.17\) s.

### Paso 5. Compruébalo

`taller16.py`

```python
import numpy as np
from scipy.optimize import brentq
import matplotlib.pyplot as plt

L = lambda w: 20 / (1j * w * (1j * w + 2) * (1j * w + 10))
fase = lambda w: -90 - np.degrees(np.arctan(w / 2) + np.arctan(w / 10))
wgc = brentq(lambda w: abs(L(w)) - 1, 0.1, 5)
wpc = brentq(lambda w: fase(w) + 180, 1, 20)
MF = 180 + fase(wgc)
Tmax = np.radians(MF) / wgc
print(f"wgc = {wgc:.3f}  MF = {MF:.1f} grados   wpc = {wpc:.2f}  MG = {1 / abs(L(wpc)):.1f} ({-20 * np.log10(abs(L(wpc))):.1f} dB)")
print(f"retardo máximo = {Tmax:.2f} s")

dt = 0.002
t = np.arange(0, 40, dt)
for T in (0, 0.8, 1.3):                               # simular el lazo con retardo
    n = int(T / dt)
    x, ys = np.zeros(3), []
    for k in range(len(t)):
        ys.append(x[0])
        u = 1 - (ys[k - n] if k >= n else 0)
        x = x + dt * np.array([x[1], x[2], 20 * u - 20 * x[1] - 12 * x[2]])
    print(f"retardo {T} s: amplitud al final = {np.ptp(ys[-4000:]):.2f}")
    plt.plot(t, ys, label=f"retardo {T} s")
plt.ylim(-1, 3)
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m16-retardo.png")
```

```bash
python3 taller16.py
```

```salida
wgc = 0.907  MF = 60.4 grados   wpc = 4.47  MG = 12.0 (21.6 dB)
retardo máximo = 1.16 s
retardo 0 s: amplitud al final = 0.00
retardo 0.8 s: amplitud al final = 0.02
retardo 1.3 s: amplitud al final = 7.28
```

![Con 0.8 segundos de retardo el lazo oscila pero se calma; con 1.3 la oscilación crece](./figures/m16-retardo.png)

Sin haber simulado nada, el margen de fase ya decía que 1.3 s eran demasiados. Para eso sirve Bode: predice qué tan lejos estás del desastre.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| MG de 0.083 | Es la ganancia, no el margen | El margen es su inverso. |
| MF de −119° | Diste la fase, no el margen | Suma 180°. |
| \(\lvert L\rvert\) en \(\omega=0.9\) da 0.11 | Usaste \((\omega+2)\) en vez de \(\sqrt{\omega^2+4}\) | Es la magnitud de un complejo: raíz de la suma de cuadrados. |

## Autoevaluación interactiva

```practica
id: c1m16-cross
pregunta: En un diagrama de Bode, a la frecuencia de cruce de ganancia la magnitud \(|G|\) vale 1. ¿Cuánto es eso en decibelios?
respuesta: 0
unidad: dB
pista: \(20\log_{10}(1)\).
solucion: \(20\log_{10}1 = 0\ \text{dB}\).
paso: \(20\log_{10}1 = 0\ \text{dB}\).
paso: Resultado comprobado: 0.
```

```practica
id: c1m16-pm
pregunta: El margen de fase se mide…
opciones:
- [x] en la frecuencia de cruce de ganancia (donde \(\lvert G\rvert = 1\))
- en la frecuencia cero
- donde la fase es 0°
- en el polo dominante
pista: Cruce de ganancia = |G|=1.
solucion: El margen de fase es cuánto le falta a la fase para \(-180°\) en el cruce de ganancia.
paso: El margen de fase es cuánto le falta a la fase para \(-180°\) en el cruce de ganancia.
paso: Verifica unidades y consistencia del resultado.
```
