# Módulo 6: Linealización

Casi ningún sistema real es lineal. Aquí deduces cómo reemplazar una curva por su recta tangente en un punto de operación y por qué el modelo solo vale cerca de ese punto.

**Objetivo:** Linealizar sistemas no lineales alrededor de un punto de equilibrio mediante expansión de Taylor de primer orden en variables incrementales.

#### Problema de apertura
Un levitador magnético o un péndulo invertido tiene términos con \(\sin\theta\) o \(1/x^2\), por lo que no admite función de transferencia global. ¿Cómo obtienes un modelo lineal válido cerca del punto de operación?

#### Marco teórico y modelo mental
La linealización aproxima una ecuación diferencial no lineal alrededor de un punto de equilibrio \((x_0, u_0)\) mediante su expansión de Taylor de primer orden. El modelo en variables incrementales \(\Delta x = x - x_0\) solo es válido para desviaciones pequeñas cerca de ese punto de operación.

**Vienes de:** [Módulo 5: Modelado de sistemas físicos](/curso/control-1/5).

**Sigues con:** [Módulo 7: Sistemas de primer orden y retardo](/curso/control-1/7).

**Diagrama del tema:**

```mermaid
flowchart LR
  NL["Modelo no lineal: x' = f(x,u)"] --> OP["Punto de operacion (x0, u0)"]
  OP --> JAC["Jacobiano df/dx, df/du"]
  JAC --> LIN["Modelo lineal: dx' = A dx + B du"]
```

### Antes de empezar: el problema en palabras y los símbolos

Si miras una carretera curva desde muy cerca, el pedazo que ves es casi recto. Linealizar es eso: cambiar la curva por la recta que la toca en el punto donde trabajas. Es exacto en ese punto, bueno cerca y malo lejos. Lo importante es saber **hasta dónde** es «cerca».

| Símbolo | Qué es |
|---|---|
| \(x_0, u_0\) | Punto de operación: donde el sistema está quieto |
| \(\Delta x = x - x_0\) | Cuánto te alejaste de ese punto |
| \(\left.\frac{\partial f}{\partial x}\right\rvert_0\) | Pendiente de la curva en ese punto, moviendo solo \(x\) |

### Tema 1: La recta tangente como modelo

#### Explicación

Para una función de una variable, la aproximación de Taylor de primer orden alrededor de \(x_0\) es

\[
\begin{aligned}
f(x) &\approx f(x_0) + \left.\frac{df}{dx}\right|_{x_0}(x-x_0)
\end{aligned}
\]

Si se define la desviación \(\Delta x=x-x_0\), el modelo lineal es

\[
\begin{aligned}
\Delta f &= f(x)-f(x_0) \approx K\,\Delta x, \qquad K=\left.\frac{df}{dx}\right|_{x_0}
\end{aligned}
\]

**Por qué se usa.** Un sistema lineal permite hablar de función de transferencia, polos y estabilidad. Un sistema no lineal no tiene \(G(s)\) global; solo tiene un modelo lineal válido alrededor de un punto.

**Cuándo falla.** Cuando la desviación es grande y la curva se aleja de la tangente. La linealización no es una verdad global: es una aproximación local.

**Caso multivariable.** Si \(f(x_1,\dots,x_n)\), cada derivada parcial aporta su coeficiente:

#### Ejemplos

\[
\begin{aligned}
\Delta f &\approx \frac{\partial f}{\partial x_1}\Delta x_1+\cdots+\frac{\partial f}{\partial x_n}\Delta x_n
\end{aligned}
\]

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «La recta tangente como modelo»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Tanque de Torricelli

#### Explicación

El balance de volumen con salida por gravedad es

\[
\begin{aligned}
A\frac{dh}{dt} &= q_{in}-k\sqrt{h}
\end{aligned}
\]

**Punto de operación.** En equilibrio, \(\dot h=0\):

\[
\begin{aligned}
q_{in,0} &= k\sqrt{h_0}
\end{aligned}
\]

**Linealización.** Sea \(f(h,q)=q/A-(k/A)\sqrt h\). Las derivadas:

\[
\begin{aligned}
\left.\frac{\partial f}{\partial h}\right|_0 &= -\frac{k}{2A\sqrt{h_0}}, \qquad
\left.\frac{\partial f}{\partial q}\right|_0 = \frac{1}{A}
\end{aligned}
\]

Entonces

\[
\begin{aligned}
\frac{d\Delta h}{dt} &= -\frac{k}{2A\sqrt{h_0}}\Delta h+\frac{1}{A}\Delta q \\
\frac{\Delta H(s)}{\Delta Q(s)} &= \frac{1/A}{s+\frac{k}{2A\sqrt{h_0}}} = \frac{R}{RAs+1}
\end{aligned}
\]

con \(R=\dfrac{2\sqrt{h_0}}{k}\) y \(\tau=RA=\dfrac{2A\sqrt{h_0}}{k}\).

#### Ejemplos

**Ejemplo resuelto.** \(A=1\,\text{m}^2\), \(k=0.5\,\text{m}^{5/2}/\text{s}\), \(h_0=4\,\text{m}\).

\[
\begin{aligned}
\tau &= \frac{2(1)(2)}{0.5} = 8\,\text{s} \\
G(s) &= \frac{1}{s+0.125}, \qquad G(0)=8
\end{aligned}
\]

Un aumento de \(0.01\,\text{m}^3/\text{s}\) en el caudal sube el nivel, en régimen, \(0.08\,\text{m}\).

**Ejercicio 1 (Nivel 1 · Básico)**

Linealiza \(f(x)=x^2\) alrededor de \(x_0=3\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Expansión de Taylor de primer orden alrededor de \(x_0=3\): \(f(x)\approx f(x_0)+f'(x_0)(x-x_0)\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
f(3) &= 9, \qquad f'(3)=6 \\
f(x) &\approx 9+6(x-3) = 6x-9
\end{aligned}
\]
En \(x=3.1\), el modelo da \(9.6\); el valor real, \(9.61\). El error es \(0.01\).
- **Comprobación:** En \(x=x_0=3\), la aproximación vale \(6(3)-9=9=f(3)\) y su pendiente es \(6=f'(3)\). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

¿Por qué la linealización de \(\sqrt h\) no vale para \(h_0=0\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Existencia de la derivada parcial en el punto de equilibrio para construir el modelo linealizado de Taylor.
- **Paso 1 · Planteamiento:** La derivada \(\frac{d}{dh}\sqrt{h} = \frac{1}{2\sqrt{h}}\) tiende a infinito cuando \(h_0 \to 0^+\).
- **Paso 2 · Interpretación:** En \(h=0\) la tangente es vertical: la resistencia hidráulica \(R=\frac{2\sqrt{h_0}}{k}\) se anula y no existe aproximación lineal válida.
- **Comprobación:** Además, para \(h<0\) la función \(\sqrt{h}\) ni siquiera está definida en los reales, así que no admite variaciones bilaterales alrededor de \(h_0=0\).

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Tanque de Torricelli»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Péndulo y linealización alrededor de dos equilibrios

#### Explicación

La ecuación del péndulo es

\[
\begin{aligned}
\ddot\theta+\frac{g}{L}\sin\theta &= 0
\end{aligned}
\]

**Alrededor de \(\theta_0=0\)** (péndulo colgando). Con \(\sin\theta\approx\theta\):

\[
\begin{aligned}
\ddot\theta+\frac{g}{L}\theta &= 0 \implies \omega_n=\sqrt{\frac{g}{L}}
\end{aligned}
\]

Polos en \(\pm j\omega_n\): marginalmente estable, oscila sin decaer (sin fricción).

**Alrededor de \(\theta_0=\pi\)** (péndulo invertido). Sea \(\theta=\pi+\Delta\theta\). Como \(\sin(\pi+\Delta\theta)\approx-\Delta\theta\):

\[
\begin{aligned}
\Delta\ddot\theta-\frac{g}{L}\Delta\theta &= 0 \implies s^2-\frac{g}{L}=0 \implies s=\pm\sqrt{\frac{g}{L}}
\end{aligned}
\]

Un polo positivo: **inestable**. Cualquier desviación crece. Por eso el péndulo invertido necesita control activo.

**Ejercicio 3 (Nivel 2 · Aplicación)**

Para \(L=1\,\text{m}\), \(g=9.81\,\text{m/s}^2\), calcula la frecuencia de oscilación del péndulo colgando.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Linealización del péndulo colgando (\(\sin\theta \approx \theta\) cerca de \(\theta_0=0\)) que da \(\omega_n = \sqrt{g/L}\) y \(f=\omega_n/(2\pi)\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\omega_n &= \sqrt{9.81} = 3.132\,\text{rad/s} \\
f &= \frac{\omega_n}{2\pi} = 0.498\,\text{Hz}
\end{aligned}
\]
Periodo \(T=2\pi/\omega_n=2.006\,\text{s}\).
- **Comprobación:** Análisis dimensional: \(\sqrt{(\text{m/s}^2)/\text{m}} = \text{rad/s}\), y \(T \approx 2\,\text{s}\) para un péndulo de \(1\,\text{m}\) es el resultado clásico. \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

Linealiza el tanque del ejemplo si el punto de operación sube a \(h_0=9\,\text{m}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Linealización del tanque de Torricelli con \(\tau = \frac{2A\sqrt{h_0}}{k}\) y \(G(s)=\frac{R}{RAs+1}=\frac{1}{s+1/\tau}\) (para \(A=1\)).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\tau &= \frac{2(1)(3)}{0.5} = 12\,\text{s} \\
G(s) &= \frac{1}{s+1/12} = \frac{1}{s+0.0833}
\end{aligned}
\]
Más nivel implica más presión de salida, pero también más volumen que llenar: \(\tau\) sube de \(8\) a \(12\,\text{s}\) y la respuesta es más lenta. La ganancia de continua sube de \(8\) a \(12\).
- **Comprobación:** El cociente \(\tau_2/\tau_1 = \sqrt{h_{0,2}/h_{0,1}} = \sqrt{9/4} = 1.5\), y \(8 \times 1.5 = 12\,\text{s}\). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un sistema tiene \(\dot x=-x^3+u\). Linealiza alrededor de \(x_0=1\), \(u_0=1\). ¿Es estable el modelo lineal?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Linealización mediante derivadas parciales respecto al estado \(x\) y a la entrada \(u\) evaluadas en el equilibrio \((x_0,u_0)=(1,1)\).
- **Mapa de la pregunta — TE PIDEN:** El modelo lineal incremental y el análisis de estabilidad local.
\[
\begin{aligned}
f(x,u) &= -x^3+u \\
\left.\frac{\partial f}{\partial x}\right|_{(1,1)} &= -3x^2\big|_{1} = -3, \qquad
\left.\frac{\partial f}{\partial u}\right| = 1 \\
\Delta\dot x &= -3\Delta x+\Delta u
\end{aligned}
\]

Polo en \(s=-3\): estable. Alrededor de \(x_0=1\) el sistema vuelve al equilibrio tras una perturbación pequeña.
- **Comprobación:** En el equilibrio \(f(1,1)=-1^3+1=0\), y la función de transferencia incremental es \(\frac{\Delta X(s)}{\Delta U(s)}=\frac{1}{s+3}\), con polo en \(-3<0\). \(\checkmark\)

</details>

#### Ejemplos

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 3; Nise, *Sistemas de control moderno*, Cap. 2.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Péndulo y linealización alrededor de dos equilibrios»:** revisa signos, unidades y cada paso algebraico.

## Taller 6: ¿Hasta dónde sirve la recta?

> **Qué vas a resolver:** linealizar el péndulo en 0° y en 45°, y medir el error para ángulos cada vez mayores.

### Paso 1. En 0°

\(\operatorname{sen}\theta\approx\theta\) (en radianes). Con \(L=1\) m: \(\ddot\theta = -9.81\,\theta\). Frecuencia \(\sqrt{9.81} = 3.13\) rad/s, periodo \(\frac{2\pi}{3.13} = 2.006\) s.

### Paso 2. En 45°, sostenido por un motor

La derivada de \(\operatorname{sen}\theta\) es \(\cos\theta\), y \(\cos45^\circ = 0.707\). Entonces \(\Delta\ddot\theta = -9.81\cdot0.707\,\Delta\theta = -6.94\,\Delta\theta\). La frecuencia baja a 2.63 rad/s. **El mismo péndulo tiene otro modelo en otro punto.** Por eso un controlador ajustado en un punto puede funcionar mal en otro.

### Paso 3. Compruébalo

`taller6.py`

```python
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

g = 9.81
def periodo(grados):
    cruza = lambda t, x: x[0]
    cruza.terminal, cruza.direction = True, -1
    s = solve_ivp(lambda t, x: [x[1], -g * np.sin(x[0])], (0, 10), [np.radians(grados), 0], events=cruza, rtol=1e-10, atol=1e-12)
    return 4 * s.t[-1]                      # del extremo al centro es un cuarto de vuelta

recta = 2 * np.pi / np.sqrt(g)
print(f"periodo con la recta: {recta:.3f} s, sin importar el ángulo")
for grados in (5, 20, 45, 90, 150):
    T = periodo(grados)
    print(f"{grados:3d} grados: periodo real = {T:.3f} s   error de la recta = {100 * (1 - recta / T):.1f} %")

a = np.radians(np.linspace(0, 180, 200))
plt.plot(np.degrees(a), np.sin(a), label="sen θ (real)")
plt.plot(np.degrees(a), a, "--", label="θ (recta en 0°)")
plt.plot(np.degrees(a), np.sin(np.pi / 4) + np.cos(np.pi / 4) * (a - np.pi / 4), "--", label="recta en 45°")
plt.ylim(0, 2)
plt.xlabel("ángulo (grados)")
plt.legend()
plt.savefig("m6-recta.png")
```

```bash
python3 taller6.py
```

```salida
periodo con la recta: 2.006 s, sin importar el ángulo
  5 grados: periodo real = 2.007 s   error de la recta = 0.0 %
 20 grados: periodo real = 2.021 s   error de la recta = 0.8 %
 45 grados: periodo real = 2.086 s   error de la recta = 3.8 %
 90 grados: periodo real = 2.368 s   error de la recta = 15.3 %
150 grados: periodo real = 3.535 s   error de la recta = 43.3 %
```

![Cada recta toca la curva en un punto distinto y se separa al alejarse](./figures/m6-recta.png)

Hasta unos 20° el error es menor del 1 %. A 90° ya supera el 15 %. Ese «hasta dónde» no lo dice la linealización: hay que comprobarlo contra el modelo completo.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\operatorname{sen}\theta\approx\theta\) falla ya en 5° | Trabajaste en grados | La aproximación es en radianes: 5° = 0.087 rad. |
| Término constante suelto en el modelo | No restaste el punto de operación | En equilibrio, lo que entra cancela lo que sale: usa \(\Delta\). |
| El modelo no responde bien en otro punto | Usaste la pendiente de otro lugar | Vuelve a linealizar donde trabajas. |

## Autoevaluación interactiva

```practica
id: c1m6-lin
pregunta: Linealizando \(f(x)=x^2\) alrededor de \(x=3\), ¿cuál es la pendiente \(df/dx\) en ese punto?
respuesta: 6
pista: \(df/dx=2x\).
solucion: \(2\cdot 3 = 6\).
paso: \(2\cdot 3 = 6\).
paso: Resultado comprobado: 6.
```

```practica
id: c1m6-why
pregunta: ¿Por qué se linealiza un sistema no lineal alrededor de un punto de operación?
opciones:
- [x] Para poder usar funciones de transferencia y las herramientas lineales
- Porque el sistema real es lineal
- Para que deje de tener polos
- Para eliminar el punto de operación
pista: Las herramientas de Control 1 son lineales.
solucion: Cerca del punto de operación el modelo lineal aproxima bien y permite usar Laplace, Bode, etc.
paso: Cerca del punto de operación el modelo lineal aproxima bien y permite usar Laplace, Bode, etc.
paso: Verifica unidades y consistencia del resultado.
```
