# Módulo 8: Sistemas de segundo orden

Vas a deducir de dónde salen \(M_p\), \(t_p\), \(t_s\) y \(t_r\), y a diseñar un segundo orden a partir de las especificaciones del examen.

**Objetivo:** Relacionar los parámetros \(\zeta\) y \(\omega_n\) de un sistema de segundo orden con el sobreimpulso \(M_p\), tiempo pico \(t_p\) y tiempo de establecimiento \(t_s\).

#### Problema de apertura
El pliego técnico de un dron exige sobreimpulso menor al \(10\%\) y tiempo de establecimiento al \(2\%\) menor a \(1.5\,\text{s}\). ¿En qué región exacta del plano \(s\) debes ubicar sus polos dominantes?

#### Marco teórico y modelo mental
En un sistema de segundo orden en forma estándar \(G(s)=\frac{K\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}\), el factor de amortiguamiento \(\zeta\) fija el sobreimpulso \(M_p\) y la frecuencia natural \(\omega_n\) escala la rapidez temporal (\(t_p\), \(t_s\), \(t_r\)). Esto permite traducir directamente especificaciones de diseño a parámetros de la función de transferencia.

**Vienes de:** [Módulo 7: Sistemas de primer orden y retardo](/curso/control-1/7).

**Sigues con:** [Módulo 9: Polos dominantes, polos adicionales y ceros](/curso/control-1/9).

### Antes de empezar: el problema en palabras y los símbolos

Empuja un columpio y suéltalo: va, vuelve y se detiene poco a poco. Una puerta con cierre hidráulico, en cambio, llega sin rebotar. Los dos son sistemas de segundo orden. Lo que los distingue es **un número**, \(\zeta\): cuánto freno tienen.

| Símbolo | Qué es | Cómo se nota |
|---|---|---|
| \(\omega_n\) | Frecuencia natural | Qué tan rápido hace todo |
| \(\zeta\) | Amortiguamiento | Cuánto rebota (0: para siempre; 1: nada) |
| \(\omega_d\) | Frecuencia a la que de verdad oscila | Un poco menor que \(\omega_n\) |
| \(M_p\) | Sobrepico | Cuánto se pasa, en % |
| \(t_p, t_s\) | Tiempo del pico y de establecimiento | Cuándo se pasa y cuándo se calma |

### Tema 1: Forma estándar: K, ωn y ζ

#### Explicación

Un segundo orden se normaliza así:

\[
\begin{aligned}
G(s) &= \frac{K\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}
\end{aligned}
\]

- \(K=G(0)\): ganancia de continua.
- \(\omega_n\): frecuencia natural (rad/s), la distancia del polo al origen.
- \(\zeta\): amortiguamiento, adimensional.

Los polos salen de la fórmula cuadrática:

\[
\begin{aligned}
s_{1,2} &= -\zeta\omega_n \pm j\omega_n\sqrt{1-\zeta^2}
\end{aligned}
\]

**Cómo normalizar.** Para \(G(s)=\dfrac{100}{s^2+10s+100}\), se divide el denominador por 100 para que el término independiente sea 1:

\[
\begin{aligned}
G(s) &= \frac{100}{100\left(\frac{s^2}{100}+\frac{10}{100}s+1\right)} = \frac{1}{\frac{s^2}{100}+0.1s+1}
\end{aligned}
\]

#### Ejemplos

Comparando: \(\omega_n^2=100 \implies \omega_n=10\); \(2\zeta\omega_n=10 \implies \zeta=0.5\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Forma estándar: K, ωn y ζ»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Los cuatro casos según ζ

#### Explicación

| \(\zeta\) | Polos | Respuesta |
|---|---|---|
| \(\zeta=0\) | \(\pm j\omega_n\) | Oscila sin decaer (marginal) |
| \(0<\zeta<1\) | complejos conjugados | Subamortiguada: sobrepico y oscilación |
| \(\zeta=1\) | reales iguales \(-\omega_n\) | Crítica: la más rápida sin sobrepico |
| \(\zeta>1\) | reales distintos | Sobreamortiguada: lenta, sin oscilar |

**Por qué el caso crítico es el límite.** Para \(\zeta<1\) hay oscilación; para \(\zeta>1\), dos exponenciales de distinta velocidad. En \(\zeta=1\) se funden en una sola \(e^{-\omega_n t}(1+\omega_n t)\).

![Respuesta al escalón para distintos valores de \(\zeta\)](/content/figures/control-1/segundo-orden-zetas.svg)

#### Ejemplos

[Simulador: mueve \(\zeta\) y \(\omega_n\) y observa el escalón (Pestaña 2)](/visuals/temas/ingenieria/control-lab.html)

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Los cuatro casos según ζ»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Fórmulas del caso subamortiguado

#### Explicación

La respuesta al escalón unitario, con \(K=1\), es

\[
\begin{aligned}
y(t) &= 1-\frac{e^{-\zeta\omega_n t}}{\sqrt{1-\zeta^2}}\sin\left(\omega_d t+\varphi\right), \qquad
\omega_d=\omega_n\sqrt{1-\zeta^2}, \quad \varphi=\arccos\zeta
\end{aligned}
\]

**Sobrepico \(M_p\).** El máximo ocurre cuando la derivada se anula por primera vez:

\[
\begin{aligned}
\frac{dy}{dt}=0 &\implies \omega_d t=\pi \implies t_p=\frac{\pi}{\omega_d}
\end{aligned}
\]

Sustituyendo \(t_p\) en \(y(t)\) y simplificando:

\[
\begin{aligned}
M_p &= e^{-\pi\zeta/\sqrt{1-\zeta^2}}
\end{aligned}
\]

\(M_p\) solo depende de \(\zeta\), no de \(\omega_n\). Es un porcentaje sobre el valor final.

**Tiempo de establecimiento \(t_s\) (criterio del 2%).** La envolvente es \(e^{-\zeta\omega_n t}\). Se pide que baje a 0.02:

\[
\begin{aligned}
e^{-\zeta\omega_n t_s} &= 0.02 \implies \zeta\omega_n t_s=\ln 50 \approx 3.912 \implies t_s\approx\frac{4}{\zeta\omega_n}
\end{aligned}
\]

**Tiempo de subida \(t_r\) (0 al 100%).** Ocurre en el primer cruce de \(y=1\):

\[
\begin{aligned}
t_r &= \frac{\pi-\varphi}{\omega_d}
\end{aligned}
\]

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{100}{s^2+10s+100}\). Ya se obtuvo \(\omega_n=10\), \(\zeta=0.5\).

\[
\begin{aligned}
\omega_d &= 10\sqrt{1-0.25}=8.660 \\
M_p &= e^{-\pi(0.5)/\sqrt{0.75}} = e^{-1.814} = 0.163 = 16.3\% \\
t_p &= \frac{\pi}{8.660}=0.363\,\text{s}, \qquad t_s\approx\frac{4}{5}=0.8\,\text{s} \\
t_r &= \frac{\pi-\arccos(0.5)}{8.660} = \frac{3.1416-1.0472}{8.660}=0.242\,\text{s}
\end{aligned}
\]

**Ejercicio 1 (Nivel 1 · Básico)**

Para \(G(s)=\dfrac{25}{s^2+4s+25}\), halla \(\omega_n\), \(\zeta\) y clasifica el caso.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
\omega_n &= 5, \qquad 2\zeta\omega_n=4 \implies \zeta=0.4
\end{aligned}
\]

Subamortiguado (\(0<\zeta<1\)).
- **Comprobación:** Los polos están en \(s=-2\pm j\sqrt{21}\), ambos en el semiplano izquierdo, y \(G(0)=1\). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Calcula \(M_p\) y \(t_p\) del ejercicio anterior.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Fórmulas del caso subamortiguado: \(M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}\), \(\omega_d=\omega_n\sqrt{1-\zeta^2}\) y \(t_p=\pi/\omega_d\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
M_p &= e^{-\pi(0.4)/\sqrt{0.84}} = e^{-1.371}=0.254=25.4\% \\
\omega_d &= 5\sqrt{0.84}=4.583\,\text{rad/s}, \qquad t_p=\frac{\pi}{4.583}=0.686\,\text{s}
\end{aligned}
\]
- **Comprobación:** Para \(\zeta=0.4\), un sobrepico de \(25.4\%\) y \(t_p\approx 0.69\,\text{s}\) son consistentes con un sistema moderadamente subamortiguado (\(\zeta=0.5\) da \(16.3\%\)). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Fórmulas del caso subamortiguado»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: De las especificaciones a la función de transferencia

#### Explicación

El procedimiento inverso:

1. De \(M_p\), despejar \(\zeta\).
2. De \(t_s\), despejar \(\zeta\omega_n\) y luego \(\omega_n\).
3. Armar el denominador \(s^2+2\zeta\omega_n s+\omega_n^2\).
4. El numerador es \(K\omega_n^2\); si se pide ganancia unitaria, \(K=1\).

**De \(M_p\) a \(\zeta\).**

\[
\begin{aligned}
M_p &= e^{-\pi\zeta/\sqrt{1-\zeta^2}} \implies \ln M_p = -\frac{\pi\zeta}{\sqrt{1-\zeta^2}} \\
\zeta &= \frac{|\ln M_p|}{\sqrt{\pi^2+\ln^2 M_p}}
\end{aligned}
\]

#### Ejemplos

**Ejemplo resuelto.** Diseña \(G(s)\) con \(M_p=10\%\) y \(t_s=2\,\text{s}\) (criterio 2%).

\[
\begin{aligned}
\zeta &= \frac{2.3026}{\sqrt{9.8696+5.302}} = \frac{2.3026}{3.897}=0.591 \\
\zeta\omega_n &= \frac{4}{2}=2 \implies \omega_n=\frac{2}{0.591}=3.384 \\
\omega_n^2 &= 11.45, \qquad 2\zeta\omega_n=4 \\
G(s) &= \frac{11.45}{s^2+4s+11.45}
\end{aligned}
\]

**Ejercicio 3 (Nivel 2 · Aplicación)**

Diseña \(G(s)\) con \(M_p=5\%\) y \(t_s=1\,\text{s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Conversión inversa de especificaciones: \(\zeta=\frac{|\ln M_p|}{\sqrt{\pi^2+\ln^2 M_p}}\) y \(\zeta\omega_n \approx \frac{4}{t_s}\) (criterio del \(2\%\)).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\zeta &= \frac{2.9957}{\sqrt{9.8696+8.974}} = \frac{2.9957}{4.342}=0.690 \\
\zeta\omega_n &= 4 \implies \omega_n=5.797, \quad \omega_n^2=33.61 \\
G(s) &= \frac{33.61}{s^2+8s+33.61}
\end{aligned}
\]
- **Comprobación:** Sustituyendo \(\zeta=0.690\) y \(\zeta\omega_n=4\): \(M_p = e^{-\pi(0.690)/\sqrt{1-0.690^2}} = 0.050\) (\(5\%\)) y \(t_s \approx 4/4 = 1\,\text{s}\). \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

¿Qué \(\zeta\) da \(M_p=0\%\)? ¿Y \(M_p=100\%\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(M_p=0\) exige \(\zeta\ge1\) (sin sobrepico). \(M_p=100\%\) exige \(e^{-\pi\zeta/\sqrt{1-\zeta^2}}=1\), es decir, \(\zeta=0\): oscilación sostenida.
- **Comprobación:** Para \(\zeta=0\), la respuesta al escalón es \(y(t)=1-\cos(\omega_n t)\), que oscila entre \(0\) y \(2\) (\(100\%\) sobre el valor final \(1\)). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Para \(G(s)=\dfrac{K}{s(s+2)}\) en lazo cerrado unitario, halla \(K\) para \(\zeta=0.5\) y calcula \(M_p\), \(t_p\) y \(t_s\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Lazo cerrado unitario \(T(s)=\frac{G(s)}{1+G(s)}\), identificación de \(\omega_n\) y \(\zeta\), y cálculo de \(M_p\), \(t_p\) y \(t_s\).
- **Mapa de la pregunta — TE PIDEN:** El valor de \(K\) y los índices temporales \(M_p\), \(t_p\) y \(t_s\).
\[
\begin{aligned}
T(s) &= \frac{K}{s^2+2s+K} \implies \omega_n=\sqrt K, \quad \zeta=\frac{1}{\sqrt K} \\
\zeta=0.5 &\implies \sqrt K=2 \implies K=4 \\
\omega_n &= 2, \quad \omega_d=2\sqrt{0.75}=1.732 \\
M_p &= 16.3\%, \qquad t_p=\frac{\pi}{1.732}=1.814\,\text{s}, \qquad t_s=\frac{4}{1}=4\,\text{s}
\end{aligned}
\]
- **Comprobación:** Con \(K=4\), \(s^2+2s+4=0\) tiene polos en \(-1\pm j1.732\), \(\sigma=-1\) da \(t_s\approx 4/1=4\,\text{s}\) y \(T(0)=1\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 5; Nise, *Sistemas de control moderno*, Cap. 4.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «De las especificaciones a la función de transferencia»:** revisa signos, unidades y cada paso algebraico.

## Taller 8: De la gráfica a la función, y de vuelta

> **Qué vas a resolver:** una mesa posicionadora se pasa 25 % y su pico ocurre a los 0.4 s. Con esos dos datos encuentras \(G(s)\), predices \(t_s\) y compruebas.

### Paso 1. Del sobrepico al amortiguamiento

\(\ln 0.25 = -1.386\).

\[
\zeta = \frac{1.386}{\sqrt{\pi^2+1.386^2}} = \frac{1.386}{\sqrt{9.870+1.922}} = \frac{1.386}{3.434} = 0.404
\]

### Paso 2. Del tiempo de pico a la frecuencia

\(\omega_d = \frac{\pi}{t_p} = \frac{3.1416}{0.4} = 7.854\) rad/s. Y \(\omega_n = \frac{\omega_d}{\sqrt{1-\zeta^2}} = \frac{7.854}{0.915} = 8.586\) rad/s.

### Paso 3. Armar y predecir

\[
G(s) = \frac{73.7}{s^2+6.93s+73.7}
\]

\(t_s \approx \frac{4}{\zeta\omega_n} = \frac{4}{3.466} = 1.15\) s.

### Paso 4. Compruébalo

`taller8.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

Mp, tp = 0.25, 0.4
z = -np.log(Mp) / np.hypot(np.pi, np.log(Mp))
wn = np.pi / tp / np.sqrt(1 - z**2)
print(f"zeta = {z:.3f}   wn = {wn:.3f}   G = {wn**2:.1f} / (s² + {2 * z * wn:.2f}s + {wn**2:.1f})")

t = np.linspace(0, 2, 4001)
_, y = step(lti([wn**2], [1, 2 * z * wn, wn**2]), T=t)
fuera = np.where(abs(y - 1) > 0.02)[0][-1]
print(f"medido: sobrepico = {100 * (y.max() - 1):.1f} %   pico en {t[y.argmax()]:.3f} s   establecimiento = {t[fuera + 1]:.2f} s (fórmula: {4 / (z * wn):.2f})")

plt.plot(t, y)
plt.plot(tp, 1 + Mp, "o", color="#ea580c", label="pico: 25 % a los 0,4 s")
plt.axhspan(0.98, 1.02, alpha=0.2, color="#059669", label="banda del 2 %")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m8-mesa.png")
```

```bash
python3 taller8.py
```

```salida
zeta = 0.404   wn = 8.585   G = 73.7 / (s² + 6.93s + 73.7)
medido: sobrepico = 25.0 %   pico en 0.400 s   establecimiento = 0.98 s (fórmula: 1.15)
```

![La respuesta se pasa 25 %, rebota y entra en la banda del 2 por ciento](./figures/m8-mesa.png)

El pico sale exacto. El establecimiento, no: \(t_s=\frac{4}{\zeta\omega_n}\) es una estimación. Mide cuándo la **envolvente** entra en la banda, y la curva puede entrar un poco antes.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\zeta\) con \(M_p = 25\) | Usaste el porcentaje | \(M_p\) va como fracción: 0.25. |
| \(\omega_n = 7.85\) | Confundiste \(\omega_d\) con \(\omega_n\) | Falta dividir entre \(\sqrt{1-\zeta^2}\). |
| \(\zeta\) negativo | Olvidaste el valor absoluto del logaritmo | \(\ln0.25\) es negativo: se usa \(\lvert\ln M_p\rvert\). |

## Autoevaluación interactiva

```practica
id: c1m8-mp
pregunta: Segundo orden con \(\zeta=0{,}5\). Sobreimpulso \(M_p=e^{-\zeta\pi/\sqrt{1-\zeta^2}}\times100\). ¿%?
respuesta: 16.3
unidad: %
tolerancia: 4%
pista: Sustituye \(\zeta=0{,}5\).
solucion: \(e^{-0{,}5\pi/\sqrt{0{,}75}}\approx0{,}163=16{,}3\%\).
paso: \(e^{-0{,}5\pi/\sqrt{0{,}75}}\approx0{,}163=16{,}3\%\).
paso: Resultado comprobado: 16.3.
```

```practica
id: c1m8-wd
pregunta: Con \(\omega_n=4\ \text{rad/s}\) y \(\zeta=0{,}5\), la frecuencia amortiguada \(\omega_d=\omega_n\sqrt{1-\zeta^2}\)?
respuesta: 3.46
unidad: rad/s
tolerancia: 3%
pista: \(\omega_d=\omega_n\sqrt{1-\zeta^2}\).
solucion: \(4\sqrt{0{,}75}=3{,}46\ \text{rad/s}\).
paso: \(4\sqrt{0{,}75}=3{,}46\ \text{rad/s}\).
paso: Resultado comprobado: 3.46.
```
