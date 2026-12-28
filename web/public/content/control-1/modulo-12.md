# Módulo 12: Plano s, estabilidad y zona de diseño

Vas a deducir de dónde salen \(\zeta\), \(\omega_n\), \(M_p\), \(t_s\) y \(t_p\) desde la respuesta de segundo orden, y a dibujar la zona donde el sistema cumple un pliego.

**Objetivo:** Traducir especificaciones de desempeño temporal (\(M_p\), \(t_s\), \(t_p\)) en regiones permitidas en el plano complejo \(s\).

#### Problema de apertura
Antes de mover una sola ganancia, necesitas dibujar en el plano \(s\) la zona donde deben caer los polos cerrados para garantizar simultáneamente \(M_p \le 15\%\) y \(t_s \le 2\,\text{s}\).

#### Marco teórico y modelo mental
La ubicación de un polo \(s = \sigma \pm j\omega_d\) en el plano complejo \(s\) determina directamente su respuesta temporal: \(\sigma = -\zeta\omega_n\) fija la rapidez de decaimiento (\(t_s \approx 4/|\sigma|\)) y el ángulo con el eje real negativo (\(\cos\theta = \zeta\)) fija el sobreimpulso \(M_p\). Así, un pliego de especificaciones se traduce en una región geométrica de diseño.

**Vienes de:** [Módulo 11: Estabilidad y criterio de Routh-Hurwitz](/curso/control-1/11).

**Sigues con:** [Módulo 13: Lugar geométrico de las raíces](/curso/control-1/13).

**Diagrama del tema:**

```mermaid
flowchart LR
  LHP["Semiplano izquierdo: estable"] --> EJE["Eje jw: marginal"]
  EJE --> RHP["Semiplano derecho: inestable"]
  ZONA["Zona de diseno: zeta y wn objetivo"] --> LHP
```

### Antes de empezar: el problema en palabras y los símbolos

El plano \(s\) es un mapa. Cada punto es un comportamiento: más a la izquierda, más rápido se calma; más arriba, más rápido oscila. Diseñar es escoger una **zona** del mapa donde el comportamiento sea aceptable, y después llevar los polos hasta allí.

| En el mapa | Significa |
|---|---|
| Distancia al eje vertical, \(\lvert\sigma\rvert\) | Rapidez para calmarse |
| Altura, \(\omega_d\) | Rapidez de la oscilación |
| Distancia al centro, \(\omega_n\) | Rapidez general |
| Ángulo con el eje real, \(\theta\) | Cuánto rebota: \(\cos\theta=\zeta\) |

### Tema 1: Geometría de un polo en el plano s

#### Explicación

**La ecuación de segundo orden.** Un sistema subamortiguado tiene la forma estándar:

\[
\begin{aligned}
G(s) &= \frac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}, \qquad 0<\zeta<1
\end{aligned}
\]

Sus polos salen de la fórmula cuadrática:

\[
\begin{aligned}
s_{1,2} &= -\zeta\omega_n \pm j\omega_n\sqrt{1-\zeta^2} = \sigma \pm j\omega_d
\end{aligned}
\]

**Lectura geométrica.**
- Distancia al origen: \(|s|=\omega_n\) (frecuencia natural).
- Parte real: \(\sigma=-\zeta\omega_n\) (rapidez de decaimiento).
- Parte imaginaria: \(\omega_d=\omega_n\sqrt{1-\zeta^2}\) (frecuencia de oscilación).
- Ángulo desde el eje real negativo: \(\cos\theta=\zeta\).

**De dónde sale el sobrepico \(M_p\).** La respuesta al escalón es

\[
\begin{aligned}
y(t) &= 1 - e^{-\zeta\omega_n t}\left[\cos\omega_d t + \frac{\zeta}{\sqrt{1-\zeta^2}}\sin\omega_d t\right]
\end{aligned}
\]

El máximo ocurre en \(t_p=\pi/\omega_d\). Sustituyendo y simplificando:

\[
\begin{aligned}
M_p &= e^{-\pi\zeta/\sqrt{1-\zeta^2}}
\end{aligned}
\]

**De dónde sale \(t_s\).** La envolvente del transitorio es \(e^{-\zeta\omega_n t}=e^{-|\sigma|t}\). Se considera establecido cuando la envolvente baja al 2% (criterio habitual):

\[
\begin{aligned}
e^{-|\sigma|t_s} &= 0.02 \implies |\sigma|t_s = \ln 50 \approx 3.91 \implies t_s \approx \frac{4}{|\sigma|}
\end{aligned}
\]

**De dónde sale \(t_p\).** El pico ocurre cuando la derivada de \(y(t)\) se anula, es decir, cuando \(\sin(\omega_d t)=0\) por primera vez después de \(t=0\):

\[
\begin{aligned}
\omega_d t_p &= \pi \implies t_p = \frac{\pi}{\omega_d}
\end{aligned}
\]

#### Ejemplos

**Ejemplo resuelto.** Para polos en \(-3\pm4j\): \(\omega_n=5\), \(\zeta=3/5=0.6\), \(\omega_d=4\).

\[
\begin{aligned}
M_p &= e^{-\pi(0.6)/\sqrt{1-0.36}} = e^{-2.356} = 0.0948 = 9.48\% \\
t_s &\approx \frac{4}{3} = 1.333\,\text{s}, \qquad t_p = \frac{\pi}{4} = 0.785\,\text{s}
\end{aligned}
\]

**Ejercicio 1 (Nivel 1 · Básico)**

Polos en \(-2\pm j3\). Halla \(\omega_n\), \(\zeta\), \(M_p\), \(t_s\), \(t_p\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Geometría de polos complejos conjugados \(s = -\zeta\omega_n \pm j\omega_d\) y fórmulas de desempeño temporal \(M_p, t_s, t_p\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\omega_n &= \sqrt{2^2+3^2} = \sqrt{13} = 3.606 \\
\zeta &= \frac{2}{3.606} = 0.5547 \\
M_p &= e^{-\pi(0.5547)/\sqrt{1-0.3077}} = e^{-2.094} = 0.1233 = 12.33\% \\
t_s &\approx \frac{4}{2} = 2\,\text{s}, \qquad t_p = \frac{\pi}{3} = 1.047\,\text{s}
\end{aligned}
\]
- **Comprobación:** Con \(\zeta=0.555\), \(M_p=12.3\%\) queda entre el \(16.3\%\) de \(\zeta=0.5\) y el \(9.5\%\) de \(\zeta=0.6\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Geometría de un polo en el plano s»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Estabilidad según la posición de los polos

#### Explicación

**Criterio.** Un sistema LTI es estable si **todos** sus polos tienen parte real negativa (semiplano izquierdo). Si algún polo tiene parte real positiva, el modo crece sin límite (inestable). Si hay polos en el eje imaginario, el sistema es marginal (oscila sin crecer ni decaer, o queda constante).

\[
\begin{aligned}
\operatorname{Re}(s_i) < 0\;\forall i &\implies \text{estable} \\
\operatorname{Re}(s_i) > 0\;\text{para algún }i &\implies \text{inestable} \\
\operatorname{Re}(s_i) = 0\;\text{sin parte real positiva} &\implies \text{marginal}
\end{aligned}
\]

**Por qué.** Cada polo \(s_i\) aporta un término \(e^{s_i t}=e^{\sigma_i t}e^{j\omega_i t}\). Si \(\sigma_i<0\), decae; si \(\sigma_i>0\), crece; si \(\sigma_i=0\), oscila o se mantiene.

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\frac{10}{(s+1)(s-2)}\). Polos en \(-1\) y \(+2\). El polo \(+2\) aporta \(e^{2t}\), que crece: **inestable**.

**Ejercicio 2 (Nivel 1 · Básico)**

Clasifica: (a) \(s=-1\pm j2\), (b) \(s=0,\,-3\), (c) \(s=1\pm j\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La dinámica de un sistema LTI está gobernada por los polos de su función de transferencia en lazo cerrado: la parte real \(-\sigma\) fija la rapidez de decaimiento (\(t_s \approx 4/\sigma\)) y la parte imaginaria \(\omega_d\) fija la oscilación. Todos los polos deben tener \(\operatorname{Re}(s) < 0\) para estabilidad.
- **Desarrollo paso a paso:**
\[
\begin{aligned}
&\text{(a) } \operatorname{Re}=-1<0 \implies \text{estable} \\
&\text{(b) polo en }0 \implies \text{marginal} \\
&\text{(c) } \operatorname{Re}=1>0 \implies \text{inestable}
\end{aligned}
\]
- **Comprobación:** En (b) no hay polos con parte real positiva, pero el polo simple en \(s=0\) actúa como integrador (salida constante ante impulso, no decae a cero). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Estabilidad según la posición de los polos»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: La zona de diseño

#### Explicación

**Cómo se traduce un pliego en una región del plano s.**

| Especificación | Frontera en el plano \(s\) |
|---|---|
| \(M_p \le M_{p,\max}\) | Sector: \(\zeta \ge \zeta_{\min}\) (rayos desde el origen) |
| \(t_s \le t_{s,\max}\) | Franja: \(\sigma \le -4/t_{s,\max}\) (vertical a la izquierda) |
| \(t_p \le t_{p,\max}\) | \(\omega_d \ge \pi/t_{p,\max}\) (horizontal) |
| \(\omega_n \le \omega_{n,\max}\) | Círculo: \(|s| \le \omega_{n,\max}\) |

La zona de diseño es la **intersección** de todas las regiones. Si no existe intersección, el pliego es imposible con ese sistema y hay que cambiar la planta o el controlador.

#### Ejemplos

**Ejemplo resuelto.** Pliego: \(M_p\le10\%\) y \(t_s\le1\,\text{s}\).

\[
\begin{aligned}
M_p &= 0.10 \implies \zeta \ge 0.591 \quad (\text{resolviendo } e^{-\pi\zeta/\sqrt{1-\zeta^2}}=0.10) \\
t_s &\le 1 \implies |\sigma| \ge 4 \implies \sigma \le -4
\end{aligned}
\]

Zona: sector de \(\zeta\ge0.591\) a la izquierda de la vertical \(\sigma=-4\).

**Ejercicio 3 (Nivel 2 · Aplicación)**

¿Cumple el par \(-3\pm4j\) el pliego \(M_p\le12\%\), \(t_s\le1.5\,\text{s}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
M_p &= 9.48\% \le 12\% \;\checkmark \\
t_s &= 1.333\,\text{s} \le 1.5\,\text{s} \;\checkmark
\end{aligned}
\]

Cumple ambos.
- **Comprobación:** Los polos \(-3\pm j4\) tienen \(\sigma=-3 \le -4/1.5=-2.67\) y \(\zeta=0.6 \ge \zeta_{\min}(12\%)\approx 0.559\). \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

Halla la zona para \(M_p\le5\%\) y \(t_s\le2\,\text{s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La dinámica de un sistema LTI está gobernada por los polos de su función de transferencia en lazo cerrado: la parte real \(-\sigma\) fija la rapidez de decaimiento (\(t_s \approx 4/\sigma\)) y la parte imaginaria \(\omega_d\) fija la oscilación. Todos los polos deben tener \(\operatorname{Re}(s) < 0\) para estabilidad.
- **Desarrollo paso a paso:**
\[
\begin{aligned}
M_p &= 0.05 \implies \zeta \ge 0.690 \\
t_s &\le 2 \implies |\sigma| \ge 2 \implies \sigma \le -2
\end{aligned}
\]
Zona: sector \(\zeta\ge0.69\) a la izquierda de \(\sigma=-2\).
- **Comprobación:** El ángulo máximo desde el eje real negativo es \(\theta_{\max}=\arccos(0.690)\approx 46.4^\circ\), y la frecuencia natural mínima en el borde es \(\omega_n = 2/0.690 \approx 2.90\,\text{rad/s}\). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un sistema tiene \(G(s)=\frac{K}{s(s+2)}\). Para \(K=8\), halla los polos, clasifica la estabilidad y calcula \(M_p\) y \(t_s\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Ecuación característica \(1+G(s)=0\) en lazo cerrado unitario, cálculo de polos y parámetros \(\omega_n, \zeta, M_p, t_s\).
- **Mapa de la pregunta — TE PIDEN:** Los polos en lazo cerrado, la clasificación de estabilidad, \(M_p\) y \(t_s\).
\[
\begin{aligned}
s^2+2s+8 &= 0 \implies s = \frac{-2\pm\sqrt{4-32}}{2} = -1\pm j\sqrt{7} \\
\omega_n &= \sqrt{8} = 2.828, \qquad \zeta = \frac{1}{2.828} = 0.3536 \\
M_p &= e^{-\pi(0.3536)/\sqrt{1-0.125}} = e^{-1.188} = 0.305 = 30.5\% \\
t_s &\approx \frac{4}{1} = 4\,\text{s}
\end{aligned}
\]

Polos con parte real \(-1<0\): estable, pero con sobrepico alto (30.5%).
- **Comprobación:** Suma de raíces \((-1+j\sqrt{7})+(-1-j\sqrt{7})=-2\) y producto \((-1)^2+(\sqrt{7})^2=8\), coincidiendo con \(s^2+2s+8\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 5; Nise, *Sistemas de control moderno*, Cap. 4.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «La zona de diseño»:** revisa signos, unidades y cada paso algebraico.

## Taller 12: Dibujar la zona permitida y buscar dentro

> **Qué vas a resolver:** un ascensor debe pasarse menos del 5 %, calmarse en menos de 2 s y no moverse con brusquedad (\(\omega_n\le6\)). Dibujas la zona y revisas tres candidatos.

### Paso 1. Traducir

- \(M_p\le5\ \%\): \(\zeta = \frac{2.996}{\sqrt{9.870+8.974}} = 0.690\). Ángulo máximo: \(\arccos0.690 = 46.4^\circ\).
- \(t_s\le2\): \(\lvert\sigma\rvert\ge\frac42 = 2\).
- \(\omega_n\le6\): dentro de un círculo de radio 6.

### Paso 2. Revisar candidatos

| Polos | \(\lvert\sigma\rvert\) | \(\omega_n\) | \(\zeta\) | ¿Sirve? |
|---|---|---|---|---|
| \(-3\pm2j\) | 3 | 3.61 | 0.832 | Sí |
| \(-3\pm4j\) | 3 | 5 | 0.6 | No: rebota de más |
| \(-1.5\pm j\) | 1.5 | 1.80 | 0.832 | No: lento |

### Paso 3. Compruébalo

`taller12.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

z = 2.996 / np.hypot(np.pi, 2.996)
fig, (mapa, resp) = plt.subplots(1, 2, figsize=(9, 3.8))
x, y = np.meshgrid(np.linspace(-7, 0.5, 400), np.linspace(-6, 6, 400))
wn = np.hypot(x, y)
mapa.contourf(x, y, (x <= -2) & (wn <= 6) & (-x >= z * wn), levels=[0.5, 1.5], colors=["#bbf7d0"])

t = np.linspace(0, 4, 4001)
for s, w in ((-3, 2), (-3, 4), (-1.5, 1)):
    n = np.hypot(s, w)
    sal = step(lti([n**2], [1, -2 * s, n**2]), T=t)[1]
    ts = t[np.where(abs(sal - 1) > 0.02)[0][-1] + 1]
    Mp = 100 * (sal.max() - 1)
    print(f"{s} ± {w}j: sobrepico = {Mp:.1f} %   establecimiento = {ts:.2f} s  ->", "sirve" if Mp <= 5 and ts <= 2 and n <= 6 else "no sirve")
    p, = mapa.plot([s, s], [w, -w], "x", ms=9, mew=3)
    resp.plot(t, sal, color=p.get_color(), label=f"{s} ± {w}j")
mapa.axvline(0, color="k", lw=1)
mapa.set_title("zona permitida (verde)")
resp.set_xlabel("tiempo (s)")
resp.legend()
plt.savefig("m12-zona.png")
```

```bash
python3 taller12.py
```

```salida
-3 ± 2j: sobrepico = 0.9 %   establecimiento = 1.12 s  -> sirve
-3 ± 4j: sobrepico = 9.5 %   establecimiento = 1.19 s  -> no sirve
-1.5 ± 1j: sobrepico = 0.9 %   establecimiento = 2.23 s  -> no sirve
```

![A la izquierda, la zona verde y los tres pares de polos; a la derecha, sus respuestas](./figures/m12-zona.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\sigma\le-8\) | Multiplicaste 4 por 2 | \(\lvert\sigma\rvert = \frac{4}{t_s} = \frac42\). |
| Zona a la derecha del círculo | Tomaste \(\omega_n\ge6\) | «No más de 6» es **dentro** del círculo. |
| Ángulo de 43.6° | Usaste arcoseno | \(\cos\theta=\zeta\): es arcocoseno. |

## Autoevaluación interactiva

```practica
id: c1m12-rhp
pregunta: Un polo en el semiplano derecho del plano \(s\) significa que el sistema es…
opciones:
- [x] inestable (crece sin límite)
- más rápido y estable
- marginalmente estable
- de fase mínima
pista: Parte real positiva ⇒ exponencial creciente.
solucion: Un polo con \(\text{Re}>0\) da \(e^{+at}\): la respuesta diverge.
paso: Un polo con \(\text{Re}>0\) da \(e^{+at}\): la respuesta diverge.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: c1m12-jw
pregunta: Un par de polos justo sobre el eje \(j\omega\) produce…
opciones:
- [x] una oscilación sostenida (marginalmente estable)
- una respuesta que decae a cero
- una respuesta sin oscilar
- inestabilidad segura
pista: Parte real cero ⇒ ni crece ni decae.
solucion: Polos en \(\pm j\omega\) dan oscilación de amplitud constante.
paso: Polos en \(\pm j\omega\) dan oscilación de amplitud constante.
paso: Verifica unidades y consistencia del resultado.
```
