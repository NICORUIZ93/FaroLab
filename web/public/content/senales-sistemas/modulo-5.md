# Módulo 5: Transformada de Laplace: definición y pares básicos

**Vienes de:** [Señales y Sistemas, módulo 4](/curso/senales-sistemas/4).

**Sigues con:** [Módulo 6: Propiedades de la transformada de Laplace](/curso/senales-sistemas/6).
**Necesitas:** Integrales impropias ([Cálculo, capítulo 5](/curso/calculo/5)) e integral cíclica ([Cálculo, capítulo 4](/curso/calculo/4)).
**Al terminar podrás:**
- Definir la transformada unilateral de Laplace \(\mathcal{L}\{f(t)\}\) y su región de convergencia (ROC).
- **Deducir desde la integral** todos los pares básicos: \(\delta(t)\), \(u(t)\), \(e^{-at}\), \(t\), \(\operatorname{sen}(\omega t)\) y \(\cos(\omega t)\).

### Antes de empezar: el problema en palabras y los símbolos

Multiplicar números grandes es difícil; sumar es fácil. Por eso se inventaron los logaritmos: cambias el problema a un mundo donde la operación difícil se vuelve sencilla, resuelves y regresas. Laplace hace lo mismo con las derivadas: en el mundo de \(s\), derivar es **multiplicar por \(s\)**.

| Símbolo | Qué es |
|---|---|
| \(F(s)\) | La misma señal, escrita en el mundo de \(s\) |
| \(s = \sigma + j\omega\) | \(\sigma\): qué tan rápido crece o decae. \(\omega\): qué tan rápido oscila |
| \(e^{-st}\) | El «peso» que se le pone a cada instante antes de sumar |
| ROC | Valores de \(s\) para los que la suma no se va al infinito |

### Tema 1: Definición F(s) = ∫₀^∞ f(t)e^{-st} dt y pares deducidos · Aplicación · 45 min

#### Explicación

**Problema de apertura**
¿Por qué la Transformada de Laplace convierte ecuaciones diferenciales en simple álgebra polinómica?

La **Transformada unilateral de Laplace** convierte funciones del tiempo \(f(t)\) (\(t \ge 0\)) en funciones de la variable compleja \(s = \sigma + j\omega\):

\[
\boxed{\,F(s) = \mathcal{L}\{f(t)\} = \int_{0^-}^{\infty} f(t)\,e^{-st}\,dt\,}
\]

Usando las integrales impropias que demostramos en [Cálculo, capítulo 5](/curso/calculo/5) (con \(s = \sigma + j\omega\) y exponencial real decreciente):
1. **Impulso \(\delta(t)\):** por muestreo en \(t=0\), \(\int_{0^-}^\infty \delta(t)e^{-st}\,dt = e^0 = \mathbf{1}\).
2. **Escalón \(u(t)\):** \(\int_0^\infty 1\cdot e^{-st}\,dt = \mathbf{\dfrac{1}{s}}\) (\(\operatorname{Re}(s) > 0\)).
3. **Exponencial \(e^{-at}u(t)\):** \(\int_0^\infty e^{-(s+a)t}\,dt = \mathbf{\dfrac{1}{s+a}}\) (\(\operatorname{Re}(s) > -a\)).
4. **Rampa \(t\,u(t)\):** demostrada por partes en [Cálculo, capítulo 5](/curso/calculo/5): \(\mathbf{\dfrac{1}{s^2}}\) (\(\operatorname{Re}(s) > 0\)).
5. **\(\cos(\omega t)\) y \(\operatorname{sen}(\omega t)\):** por Euler, \(\cos(\omega t) = \frac{e^{j\omega t}+e^{-j\omega t}}{2}\):

\[
\begin{aligned}
\mathcal{L}\{\cos(\omega t)\} &= \frac{1}{2}\left(\frac{1}{s - j\omega} + \frac{1}{s + j\omega}\right) = \boxed{\,\frac{s}{s^2 + \omega^2}\,} \\
\mathcal{L}\{\operatorname{sen}(\omega t)\} &= \frac{1}{2j}\left(\frac{1}{s - j\omega} - \frac{1}{s + j\omega}\right) = \boxed{\,\frac{\omega}{s^2 + \omega^2}\,}
\end{aligned}
\]

![Polos en el plano s](/content/figures/senales/s07-plano-s.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Definición F(s) = ∫₀^∞ f(t)e^{-st} dt y pares deducidos)**

**Ejemplo.** Deduce \(\mathcal{L}\{e^{-at}u(t)\}\) desde la definición:
- \(F(s)=\int_0^\infty e^{-at}e^{-st}\,dt = \int_0^\infty e^{-(s+a)t}\,dt = \left[\dfrac{-e^{-(s+a)t}}{s+a}\right]_0^\infty\).
- Para \(\operatorname{Re}(s)>-a\): \(F(s)=\mathbf{\dfrac{1}{s+a}}\).
- Igual se obtiene \(\mathcal{L}\{t\}=1/s^2\) y \(\mathcal{L}\{\cos\omega t\}=s/(s^2+\omega^2)\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Definición F(s) = ∫₀^∞ f(t)e^{-st} dt y pares deducidos»:** revisa signos, unidades y cada paso algebraico.

## Taller 5: Transformar desde cero y armar señales compuestas

> **Qué vas a resolver:** la transformada de \(e^{-3t}u(t)\) desde la definición, sin saltos. Luego la de una señal compuesta con la tabla, y la compruebas integrando con la computadora.

### Paso 1. Desde la definición

\[
F(s) = \int_0^\infty e^{-3t}\,e^{-st}\,dt = \int_0^\infty e^{-(s+3)t}\,dt
\]

Se sumaron los exponentes. La integral de \(e^{-at}\) es \(-\frac1a e^{-at}\), con \(a = s+3\):

\[
F(s) = \left[-\frac{e^{-(s+3)t}}{s+3}\right]_0^\infty = 0 - \left(-\frac{1}{s+3}\right) = \frac{1}{s+3}
\]

El límite de arriba da 0 solo si \(s+3 > 0\). Esa condición, \(s > -3\), es la ROC. No es un adorno: con \(s = -4\) la suma sería infinita.

### Paso 2. Una señal compuesta, con la tabla

\(x(t) = 5 - 2e^{-3t} + 4\cos(2t)\). La transformada de una suma es la suma de las transformadas:

| Término | Transformada |
|---|---|
| \(5\) | \(\frac5s\) |
| \(-2e^{-3t}\) | \(\frac{-2}{s+3}\) |
| \(4\cos(2t)\) | \(\frac{4s}{s^2+4}\) |

En \(s = 2\): \(\frac52 - \frac25 + \frac88 = 2{,}5 - 0{,}4 + 1 = 3{,}1\).

### Paso 3. Compruébalo integrando

`taller5.py`

```python
import numpy as np
from scipy.integrate import quad
import sympy as sp

x = lambda t: 5 - 2 * np.exp(-3 * t) + 4 * np.cos(2 * t)
for s in (1.0, 2.0, 5.0):
    area = quad(lambda t: x(t) * np.exp(-s * t), 0, 60, limit=500)[0]
    tabla = 5 / s - 2 / (s + 3) + 4 * s / (s**2 + 4)
    print(f"s = {s}: integral = {area:.4f}   tabla = {tabla:.4f}")

t, S = sp.symbols("t s", positive=True)
print("SymPy:", sp.laplace_transform(5 - 2 * sp.exp(-3 * t) + 4 * sp.cos(2 * t), t, S)[0])
```

```bash
python3 taller5.py
```

```salida
s = 1.0: integral = 5.3000   tabla = 5.3000
s = 2.0: integral = 3.1000   tabla = 3.1000
s = 5.0: integral = 1.4397   tabla = 1.4397
SymPy: 4*s/(s**2 + 4) - 2/(s + 3) + 5/s
```

Fíjate en lo que es \(F(s)\): para cada valor de \(s\) hay **un número**, el área de la señal con ese peso. No tiene nada de misterioso.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\frac{1}{s-3}\) | Cambiaste el signo | \(e^{-3t}\) decae: el polo está en \(-3\) y el denominador es \(s+3\). |
| \(\frac{8}{s^2+4}\) para \(4\cos 2t\) | Usaste la del seno | Coseno lleva \(s\) arriba; seno lleva \(\omega\). |
| \(5\) se quedó como 5 | Una constante no es un impulso | El 5 dura para siempre: \(\frac5s\). |

### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Explicación

> **Guía de lectura en Laplace bilateral/unilateral:** (1) Factoriza el denominador para ubicar todos los polos; (2) Si existen polos repetidos \((s-p)^k\), incluye **todas** las potencias desde \(1\) hasta \(k\); (3) Verifica la Región de Convergencia (ROC): un sistema causal y estable exige que todos los polos estén estrictamente en \(\operatorname{Re}\{s\} < 0\).

**Ejercicio 1 (Nivel 1 · Básico)**

![Linealidad de Laplace](/content/figures/senales/senales-sistemas-m5-fig2-704.svg)

Calcula \(\mathcal{L}\{3 + 5e^{-4t} - 2\cos(3t)\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\mathbf{\frac{3}{s} + \frac{5}{s + 4} - \frac{2s}{s^2 + 9}}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Transformada de seno y rampa](/content/figures/senales/senales-sistemas-m5-fig3-704.svg)

Calcula \(\mathcal{L}\{4t + 6\operatorname{sen}(5t)\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\mathbf{\frac{4}{s^2} + \frac{30}{s^2 + 25}}\]

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Deducción directa desde la integral](/content/figures/senales/senales-sistemas-m5-fig4-704.svg)

Calcula directamente con la integral impropia \(\mathcal{L}\{e^{2t}\}\) y especifica su ROC.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\int_0^\infty e^{-(s-2)t}dt = \mathbf{\frac{1}{s - 2}}\) válida para \(\mathbf{\operatorname{Re}(s) > 2}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Transformada de pulso rectangular](/content/figures/senales/senales-sistemas-m5-fig5-704.svg)

Calcula \(\mathcal{L}\{u(t) - u(t - 2)\}\) integrando de \(0\) a \(2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\int_0^2 e^{-st}\,dt = \left[-\frac{1}{s}e^{-st}\right]_0^2 = \mathbf{\frac{1 - e^{-2s}}{s}}\]

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Seno hiperbólico por definición](/content/figures/senales/senales-sistemas-m5-fig6-704.svg)

Deduce \(\mathcal{L}\{\operatorname{senh}(at)\}\) usando \(\operatorname{senh}(at) = \frac{e^{at} - e^{-at}}{2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\frac{1}{2}\left(\frac{1}{s - a} - \frac{1}{s + a}\right) = \mathbf{\frac{a}{s^2 - a^2}} \quad (\operatorname{Re}(s) > \lvert a\rvert)\]

</details>

**Práctica guiada (predice antes de desplegar)**
Predice la región de convergencia de \(\mathcal{L}\{e^{2t}u(t)\}\).

<details>
<summary>Comprobar predicción</summary>

\(\operatorname{Re}(s) > 2\).

</details>

**Detecta el error**

Un alumno escribió \(\mathcal{L}\{\cos\omega t\} = \frac{\omega}{s^2+\omega^2}\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Esa es la del seno. La del coseno es \(\frac{s}{s^2+\omega^2}\). Para no dudar usa el valor inicial, \(\lim_{s\to\infty}sX(s)\): con \(s\) arriba da \(1 = \cos 0\); con \(\omega\) arriba da \(0 = \operatorname{sen} 0\).

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## Resumen de fórmulas
\(1 \leftrightarrow \frac{1}{s}\), \(e^{-at} \leftrightarrow \frac{1}{s+a}\), \(t \leftrightarrow \frac{1}{s^2}\), \(\cos\omega t \leftrightarrow \frac{s}{s^2+\omega^2}\), \(\operatorname{sen}\omega t \leftrightarrow \frac{\omega}{s^2+\omega^2}\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.2.

## Autoevaluación del capítulo

```practica
id: ss-laplace-exp
pregunta: \(\mathcal{L}\{e^{-2t}\}=\dfrac{1}{s+2}\). ¿En qué valor de \(s\) está el polo?
respuesta: -2
unidad: 
tolerancia: 0
pista: El polo anula el denominador \(s+2=0\).
solucion: \(s=-2\).
paso: \(s=-2\).
paso: Resultado comprobado: -2.
```

```practica
id: ss-laplace-u
pregunta: \(\mathcal{L}\{u(t)\}=1/s\). ¿Dónde está el polo?
respuesta: 0
unidad: 
tolerancia: 0
pista: \(s=0\) anula el denominador.
solucion: Polo en \(s=0\).
paso: Polo en \(s=0\).
paso: Resultado comprobado: 0.
```
