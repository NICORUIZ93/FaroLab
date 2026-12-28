# Módulo 18: Compensación en el dominio de la frecuencia

Vas a diseñar adelantos y atrasos con Bode a partir del margen de fase y de \(K_v\), y a medir la robustez con la sensibilidad.

**Objetivo:** Calcular márgenes de ganancia y fase en Bode y diseñar compensadores de adelanto o atraso en frecuencia para cumplir especificaciones de estabilidad relativa y \(K_v\).

#### Problema de apertura
Te piden simultáneamente \(K_v \ge 20\,\text{s}^{-1}\) y un margen de fase de al menos \(50^\circ\). Subir la ganancia para lograr \(K_v\) reduce el margen de fase a \(15^\circ\): ¿cómo recuperas fase en la frecuencia de cruce?

#### Marco teórico y modelo mental
El diseño en frecuencia ajusta la curva de Bode de \(L(j\omega)\) para lograr simultáneamente precisión en baja frecuencia (\(K_v\)) y estabilidad relativa en el cruce de ganancia (margen de fase MF y pico de sensibilidad \(M_s\)). El compensador de adelanto inyecta fase positiva cerca de \(\omega_{gc}\), mientras que el de atraso eleva la ganancia DC sin perturbar el cruce.

**Vienes de:** [Módulo 17: Criterio de Nyquist](/curso/control-1/17).

**Sigues con:** [Módulo 19: Anexo de evaluación — Parciales resueltos](/curso/control-1/19).

### Antes de empezar: el problema en palabras y los símbolos

Bode te dijo cuánto margen tienes. Este módulo es para cuando no alcanza. El adelanto **regala fase** justo donde la necesitas; el atraso **sube la ganancia** solo a baja frecuencia, donde vive el error final. En un diseño real casi siempre hacen falta los dos.

| Símbolo | Qué es |
|---|---|
| \(\alpha\) | Separación entre polo y cero del adelanto: a mayor \(\alpha\), más fase |
| \(\phi_{\max}\) | Fase máxima que entrega |
| \(\omega_m\) | Frecuencia donde la entrega |
| \(M_s\) | Qué tan cerca pasa el lazo del punto −1; por debajo de 2 es sano |

### Tema 1: Adelanto por margen de fase

#### Explicación

Forma del adelanto:

\[
\begin{aligned}
C(s) &= \frac{1+\alpha Ts}{1+Ts}, \qquad \alpha>1
\end{aligned}
\]

El cero está en \(-1/(\alpha T)\) y el polo en \(-1/T\). La fase máxima ocurre en la media geométrica:

\[
\begin{aligned}
\omega_m &= \frac{1}{T\sqrt\alpha}, \qquad \sin\phi_{\max}=\frac{\alpha-1}{\alpha+1}
\end{aligned}
\]

**Procedimiento.**

1. Calcula el margen de fase actual y el déficit \(\phi_d=\text{MF}_{d}-(\text{MF}_{actual})+5^\circ\) de seguridad.
2. Despeja \(\alpha=\dfrac{1+\sin\phi_d}{1-\sin\phi_d}\).
3. Encuentra el nuevo cruce \(\omega_m\) donde \(|G(j\omega_m)|=1/\sqrt\alpha\).
4. Calcula \(T=\dfrac{1}{\omega_m\sqrt\alpha}\).
5. Verifica el margen resultante.

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{10}{s(s+1)}\), objetivo \(\text{MF}\ge50^\circ\).

Cruce actual: \(|G|=1\) en \(\omega=3.084\), fase \(-162^\circ\), MF \(=18^\circ\). Déficit: \(50-18+5=37^\circ\).

\[
\begin{aligned}
\alpha &= \frac{1+\sin37^\circ}{1-\sin37^\circ} = \frac{1.602}{0.398}=4.03 \\
\omega_m &: \frac{10}{\omega\sqrt{\omega^2+1}}=\frac{1}{\sqrt{4.03}}=0.498 \implies \omega_m=4.43 \\
T &= \frac{1}{4.43\sqrt{4.03}}=0.112\,\text{s} \\
C(s) &= \frac{1+0.451s}{1+0.112s}
\end{aligned}
\]

Fase aportada en \(\omega_m\): \(37^\circ\). Fase de \(G\): \(-90^\circ-\arctan(4.43)=-167.3^\circ\). Total \(-130.3^\circ\): MF \(=49.7^\circ\). \(\checkmark\)

![Bode del lazo antes y después del adelanto](/content/figures/control-1/adelanto-bode.svg)

**Ejercicio 1 (Nivel 1 · Básico)**

¿Qué hace un adelanto con la ganancia de continua?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** No la cambia: \(C(0)=1\). El adelanto modifica la fase y la ganancia en la zona del cruce, no el error estacionario.
- **Comprobación:** Evaluando \(C(s)=\frac{1+\alpha Ts}{1+Ts}\) en \(s=0\) se obtiene \(C(0)=1\), por lo que \(K_p, K_v, K_a\) de lazo abierto permanecen intactas. \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Adelanto por margen de fase»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Atraso por margen de fase y Kv

#### Explicación

Forma del atraso:

\[
\begin{aligned}
C(s) &= \frac{s+z}{s+p}, \qquad z=\beta p, \quad \beta>1
\end{aligned}
\]

En continua, \(C(0)=\beta\): multiplica \(K_v\) por \(\beta\). En alta frecuencia, \(C(\infty)=1\): no mueve el cruce si se coloca muy abajo.

**Procedimiento.**

1. Calcula el \(\beta\) necesario para el \(K_v\) pedido.
2. Coloca el cero una década por debajo del cruce: \(z=\omega_{gc}/10\).
3. Coloca el polo en \(p=z/\beta\).
4. Verifica que la pérdida de fase en el cruce sea pequeña (5–10°).

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{1}{s(s+1)}\), se quiere \(K_v=10\) conservando MF \(\ge45^\circ\).

El cruce actual es \(\omega_{gc}=0.786\), MF \(=51.8^\circ\). Se necesita \(\beta=10\).

\[
\begin{aligned}
z &= \frac{0.786}{10}=0.0786, \qquad p=\frac{0.0786}{10}=0.00786 \\
C(s) &= \frac{s+0.0786}{s+0.00786}
\end{aligned}
\]

Pérdida de fase en el cruce:

\[
\begin{aligned}
\phi &= \arctan\frac{0.786}{0.0786}-\arctan\frac{0.786}{0.00786} \\
&= 84.3^\circ-89.4^\circ=-5.1^\circ
\end{aligned}
\]

Nuevo MF: \(51.8-5.1=46.7^\circ\). \(\checkmark\) Y \(K_v=10\).

**Ejercicio 2 (Nivel 2 · Aplicación)**

Diseña un atraso para \(G=\dfrac{2}{s(s+1)}\) con \(K_v=20\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Diseño de compensador de atraso en Bode: \(\beta = K_{v,\text{des}}/K_{v,\text{act}}\), \(z = \omega_{gc}/10\) y \(p = z/\beta\).
- **Paso 1 · Planteamiento:** \(K_v\) actual \(=2\).
- **Paso 2 · Despeje y cálculo:** Se necesita \(\beta=10\).
- **Paso 3 · Cálculo del cruce y frecuencias:** El cruce actual: \(2/[\omega\sqrt{\omega^2+1}]=1\) implica \(\omega_{gc}=1.250\,\text{rad/s}\). Entonces \(z=0.1250\) y \(p=0.01250\):
\[
\begin{aligned}
C(s) &= \frac{s+0.1250}{s+0.01250}
\end{aligned}
\]
- **Comprobación:** En continua \(C(0)=0.1250/0.01250=10\), por lo que \(K_v=2\cdot 10=20\), y en \(\omega_{gc}=1.250\) la pérdida de fase es solo \(\arctan(10)-\arctan(100)\approx -5.1^\circ\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Atraso por margen de fase y Kv»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Atraso-adelanto y sensibilidad

#### Explicación

**Atraso-adelanto.** Combina las dos ideas: el atraso mejora el régimen y el adelanto el margen. Se diseña primero el atraso para \(K_v\) y después el adelanto para el MF, verificando que las fases no se cancelen.

**Sensibilidad.** La función de sensibilidad mide cuánto cambia la salida ante un cambio de la planta:

\[
\begin{aligned}
S(s) &= \frac{1}{1+L(s)}
\end{aligned}
\]

Su valor máximo \(M_s=\max|S(j\omega)|\) indica robustez. Valores típicos:

| \(M_s\) | Interpretación |
|---|---|
| 1.2–1.5 | Robusto, conservador |
| 1.5–2.0 | Aceptable, poco margen |
| \(>2\) | Frágil, oscilatorio |

**Relación con los márgenes.** Un MF pequeño implica \(M_s\) grande: el pico de sensibilidad crece cuando el diagrama pasa cerca de \(-1\).

#### Ejemplos

**Ejemplo resuelto.** \(L=\dfrac{10}{s(s+1)}\). En el cruce \(\omega=3.084\),

\[
\begin{aligned}
L(j3.084) &= -0.951-j0.308 \\
1+L &= 0.049-j0.308 \\
|S| &= \frac{1}{|1+L|}=\frac{1}{0.312}=3.20
\end{aligned}
\]

El máximo es \(M_s\approx3.35\) cerca de \(\omega=3.24\). Un margen de fase de \(18^\circ\) ya anuncia esa fragilidad: el diagrama pasa muy cerca de \(-1\).

**Ejercicio 3 (Nivel 2 · Aplicación)**

¿Qué indica \(M_s=3\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Criterio de robustez mediante el pico de sensibilidad \(M_s = \max_\omega |1/(1+L(j\omega))|\), que mide la inversa de la distancia mínima de \(L(j\omega)\) al punto crítico \(-1\).
- **Paso 1 · Planteamiento:** Un pico de sensibilidad muy alto: el lazo amplifica perturbaciones y cambios de planta casi al triple en alguna frecuencia.
- **Paso 2 · Interpretación:** Es un diseño frágil, con poco margen de fase y sobrepico grande.
- **Comprobación:** La distancia mínima al punto \(-1\) es \(1/M_s = 1/3 \approx 0.333\), lo que garantiza un margen de fase menor a \(2\arcsin(1/(2M_s)) \approx 19.2^\circ\). \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 3 · Tipo Parcial)**

Un adelanto tiene \(\alpha=9\). Calcula la fase máxima que aporta y la frecuencia donde ocurre si \(T=0.05\,\text{s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Fórmulas de fase máxima \(\sin\phi_{\max}=\frac{\alpha-1}{\alpha+1}\) y frecuencia central \(\omega_m = \frac{1}{T\sqrt{\alpha}}\) para el compensador de adelanto \(\frac{1+\alpha Ts}{1+Ts}\).
\[
\begin{aligned}
\sin\phi_{\max} &= \frac{9-1}{9+1}=0.8 \implies \phi_{\max}=53.13^\circ \\
\omega_m &= \frac{1}{0.05\sqrt9}=\frac{1}{0.15}=6.667\,\text{rad/s}
\end{aligned}
\]
- **Comprobación:** Con \(z=1/(\alpha T)=2.222\) y \(p=1/T=20\), la media geométrica es \(\sqrt{2.222\cdot 20}=6.667\,\text{rad/s}\), y \(\arctan(6.667/2.222)-\arctan(6.667/20)=71.57^\circ-18.43^\circ=53.13^\circ\). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

¿Por qué no conviene poner el polo del atraso justo en el cruce?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Aporte de fase del compensador de atraso en la frecuencia de cruce de ganancia \(\omega_{gc}\).
- **Mapa de la pregunta — TE PIDEN:** La justificación en términos de fase y margen de fase.
Porque el polo aporta \(-45^\circ\) exactamente en su frecuencia y más retraso por encima. En el cruce, esa fase negativa reduce el margen de fase y puede desestabilizar. Por eso el polo y el cero se colocan una década o más por debajo del cruce.
- **Comprobación:** Si \(z=\omega_{gc}/10\) y \(p<\omega_{gc}/10\), en \(\omega_{gc}\) la fase neta del atraso es \(\arctan(10)-\arctan(10\beta) \approx 84.3^\circ - 90^\circ \approx -5.7^\circ\), pérdida mínima frente a \(-45^\circ\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 7; Nise, *Sistemas de control moderno*, Cap. 9.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Atraso-adelanto y sensibilidad»:** revisa signos, unidades y cada paso algebraico.

## Taller 18: De frágil a robusto

> **Qué vas a resolver:** \(G(s) = \frac{1}{s(s+1)}\) debe cumplir \(K_v = 10\) y MF ≥ 45°. Diseñas un adelanto, verificas, y mides cuánto ganaste en robustez.

### Paso 1. Primero la ganancia

\(K_v = K\), así que \(K=10\). Es el lazo del Tema 1: \(\omega_{gc} = 3.08\) y MF de solo 18°.

### Paso 2. El adelanto

Para llegar a 45° faltan 27°. Se piden 10° más, porque al mover el cruce la planta pierde fase: 37°.

\[
\alpha = \frac{1+\operatorname{sen}37^\circ}{1-\operatorname{sen}37^\circ} = 4.02, \qquad \omega_m = 4.43, \qquad T = \frac{1}{4.43\sqrt{4.02}} = 0.1126
\]

El cero queda en \(\frac{1}{\alpha T} = 2.21\) y el polo en \(\frac1T = 8.88\).

### Paso 3. Compruébalo

`taller18.py`

```python
import numpy as np
from scipy.optimize import brentq
from scipy.signal import lti, step
import matplotlib.pyplot as plt

a = (1 + np.sin(np.radians(37))) / (1 - np.sin(np.radians(37)))
wm = brentq(lambda w: 10 / (w * np.hypot(w, 1)) - 1 / np.sqrt(a), 1, 20)
T = 1 / (wm * np.sqrt(a))
print(f"alfa = {a:.2f}   wm = {wm:.2f}   T = {T:.4f}")

w = np.logspace(-1, 2, 200_000)
t = np.linspace(0, 6, 3001)
for nombre, num, den in (("sin compensar", [10], [1, 1, 0]), ("con adelanto", [10 * a * T, 10], np.polymul([1, 1, 0], [T, 1]))):
    L = np.polyval(num, 1j * w) / np.polyval(den, 1j * w)
    k = np.argmax(abs(L) < 1)
    MF = 180 + np.degrees(np.unwrap(np.angle(L))[k])
    MF = MF - 360 if MF > 180 else MF
    _, y = step(lti(num, np.polyadd(den, num)), T=t)
    print(f"{nombre:>13}: wgc = {w[k]:.2f}   MF = {MF:.1f} grados   Ms = {(1 / abs(1 + L)).max():.2f}   sobrepico = {100 * (y.max() - 1):.0f} %")
    plt.plot(t, y, label=nombre)
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m18-robusto.png")
```

```bash
python3 taller18.py
```

```salida
alfa = 4.02   wm = 4.42   T = 0.1127
sin compensar: wgc = 3.08   MF = 18.0 grados   Ms = 3.35   sobrepico = 60 %
 con adelanto: wgc = 4.42   MF = 49.7 grados   Ms = 1.42   sobrepico = 22 %
```

![Con la misma ganancia en reposo, el adelanto quita casi toda la oscilación](./figures/m18-robusto.png)

La ganancia a baja frecuencia no cambió, así que \(K_v\) sigue en 10. Lo que cambió es la distancia al desastre: \(M_s\) bajó de más de 3 a menos de 2.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| MF final de 41° | Pediste solo los 27° que faltaban | El cruce se corre a la derecha y la planta pierde fase: pide 5–12° más. |
| \(K_v\) cambió | Escribiste \(C = \frac{s+z}{s+p}\) sin compensar su ganancia | Usa \(\frac{1+\alpha Ts}{1+Ts}\), que vale 1 en reposo. |
| \(\alpha\) mayor que 15 | Pediste más de 60° con un solo adelanto | Usa dos en serie o baja la exigencia. |

## Autoevaluación interactiva

```practica
id: c1m18-goal
pregunta: Compensar en frecuencia busca, sobre todo…
opciones:
- [x] alcanzar el margen de fase y el ancho de banda deseados
- eliminar todos los polos
- hacer la planta no lineal
- quitar la realimentación
pista: Se diseña sobre el Bode del lazo.
solucion: Se ajustan margen de fase (amortiguamiento) y ancho de banda (rapidez).
paso: Se ajustan margen de fase (amortiguamiento) y ancho de banda (rapidez).
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: c1m18-pm-typ
pregunta: Un margen de fase razonable para un buen amortiguamiento suele rondar…
opciones:
- [x] 45°–60°
- 0°
- 180°
- −90°
pista: Ni muy poco ni de más.
solucion: Entre 45° y 60° suele dar buena respuesta transitoria.
paso: Entre 45° y 60° suele dar buena respuesta transitoria.
paso: Verifica unidades y consistencia del resultado.
```
