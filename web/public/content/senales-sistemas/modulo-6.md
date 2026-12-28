# Módulo 6: Propiedades de la transformada de Laplace

**Vienes de:** [Señales y Sistemas, módulo 5](/curso/senales-sistemas/5).

**Sigues con:** [Módulo 7: Transformada inversa de Laplace](/curso/senales-sistemas/7).
**Necesitas:** Integración por partes ([Cálculo, capítulo 4](/curso/calculo/4)).
**Al terminar podrás:**
- Demostrar las propiedades de desplazamiento en \(s\), desplazamiento en \(t\) y **transformada de la derivada** (incluyendo condiciones iniciales).
- Aplicar los teoremas del valor inicial y valor final.

### Antes de empezar: el problema en palabras y los símbolos

Con la tabla del módulo 5 transformas señales sueltas. Las **propiedades** te dicen qué pasa cuando esas señales se atrasan, se frenan o se derivan, sin volver a integrar. La más importante es la de la derivada: es la que convierte una ecuación diferencial en una ecuación de colegio.

| En el tiempo | En \(s\) | En palabras |
|---|---|---|
| \(e^{-at}f(t)\) | \(F(s+a)\) | Frenar la señal corre los polos a la izquierda |
| \(f(t-T)\) | \(e^{-sT}F(s)\) | Atrasar multiplica por \(e^{-sT}\) |
| \(f'(t)\) | \(sF(s) - f(0^-)\) | Derivar es multiplicar por \(s\) y descontar el inicio |
| \(\int f\) | \(F(s)/s\) | Integrar es dividir entre \(s\) |

### Tema 1: Propiedades demostradas (derivada, integral, desplazamiento y valor final) · Aplicación · 45 min

#### Explicación

**Problema de apertura**
Al transformar una derivada \(f'(t)\) al dominio \(s\), ¿de dónde aparece exactamente el término \(-f(0^-)\)?

1. **Desplazamiento en \(s\):** \(\int_0^\infty e^{-at}f(t)e^{-st}\,dt = \int_0^\infty f(t)e^{-(s+a)t}\,dt = \boxed{\,F(s + a)\,}\).
2. **Desplazamiento en \(t\) (retardo):** con \(u = t - T\), \(\int_T^\infty f(t - T)e^{-st}\,dt = \boxed{\,e^{-sT} F(s)\,}\).
3. **Transformada de la derivada (demostrada por partes):** tomando \(u = e^{-st}\) (\(du = -s e^{-st}dt\)) y \(dv = f'(t)dt\) (\(v = f(t)\)):

\[
\begin{aligned}
\mathcal{L}\{f'(t)\} &= \Bigl[e^{-st} f(t)\Bigr]_{0^-}^\infty - \int_{0^-}^\infty f(t)(-s e^{-st})\,dt = \boxed{\,s F(s) - f(0^-)\,}
\end{aligned}
\]

Aplicándolo dos veces: \(\boxed{\,\mathcal{L}\{f''(t)\} = s^2 F(s) - s f(0^-) - f'(0^-)\,}\).
4. **Transformada de la integral:** \(\mathcal{L}\left\{\int_0^t f(\tau)d\tau\right\} = \boxed{\,\frac{F(s)}{s}\,}\).
5. **Teoremas del valor inicial y final:** tomando \(s \to \infty\) en \(sF(s) - f(0^-) = \int_0^\infty f'(t)e^{-st}dt \to 0\):

\[
\boxed{\,f(0^+) = \lim_{s\to\infty} s F(s), \qquad f(\infty) = \lim_{s\to 0} s F(s) \quad (\text{si los polos de } sF(s) \text{ tienen Re} < 0)\,}
\]

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Propiedades demostradas (derivada, integral, desplazamiento y valor final))**

**Ejemplo.** Usa la propiedad de la derivada \(\mathcal{L}\{f'\}=sF(s)-f(0)\) y el teorema del valor final \(\lim_{t\to\infty}f(t)=\lim_{s\to 0}sF(s)\):
- Para \(F(s)=\dfrac{1}{s(s+2)}\): \(sF(s)=\dfrac{1}{s+2}\), y en \(s\to 0\) da \(\tfrac{1}{2}\).
- Así \(f(\infty)=\tfrac{1}{2}\) sin invertir la transformada (coincide con \(f(t)=\tfrac12(1-e^{-2t})\)).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Propiedades demostradas (derivada, integral, desplazamiento y valor final)»:** revisa signos, unidades y cada paso algebraico.

## Taller 6: Una ecuación diferencial resuelta con álgebra

> **Qué vas a resolver:** \(\ddot y + 5\dot y + 6y = 12\) con \(y(0)=1\) y \(\dot y(0)=2\). La transformas, hallas el valor final sin resolverla y ves cuándo ese atajo miente.

### Paso 1. Transformar término por término

| Término | Transformada |
|---|---|
| \(\ddot y\) | \(s^2Y - s\cdot1 - 2\) |
| \(5\dot y\) | \(5(sY - 1) = 5sY - 5\) |
| \(6y\) | \(6Y\) |
| \(12\) | \(\frac{12}{s}\) |

### Paso 2. Agrupar y despejar

Junta lo que tiene \(Y\) y pasa lo demás al otro lado con el signo cambiado:

\[
(s^2+5s+6)Y = \frac{12}{s} + s + 2 + 5 = \frac{12}{s} + s + 7
\]

Con denominador común \(s\): \(Y = \frac{s^2+7s+12}{s(s+2)(s+3)}\). El numerador también se factoriza: \((s+3)(s+4)\). Se cancela \((s+3)\) y queda

\[
Y = \frac{s+4}{s(s+2)}
\]

### Paso 3. Valor inicial y final sin resolver

- Final: \(\lim_{s\to0}sY = \frac{0+4}{0+2} = 2\). Tiene sentido: en reposo, \(6y = 12\).
- Inicial: \(\lim_{s\to\infty}sY = \lim\frac{s+4}{s+2} = 1\). Es la condición inicial que te dieron.

### Paso 4. Cuándo el atajo miente

Para \(F(s) = \frac{1}{s-1}\), la fórmula da \(\lim_{s\to0}\frac{s}{s-1} = 0\). Pero \(f(t) = e^{t}\), que crece sin límite. El teorema solo vale si los polos de \(sF(s)\) están a la izquierda. **Primero se miran los polos y después se usa el atajo.**

### Paso 5. Compruébalo

`taller6.py`

```python
import numpy as np
from scipy.integrate import solve_ivp
import sympy as sp

s, t = sp.symbols("s t", positive=True)
Y = (12 / s + s + 7) / (s**2 + 5 * s + 6)
print("Y simplificada:", sp.factor(sp.simplify(Y)))
y = sp.inverse_laplace_transform(sp.simplify(Y), s, t)
print("y(t) =", sp.simplify(y))

num = solve_ivp(lambda q, v: [v[1], 12 - 5 * v[1] - 6 * v[0]], (0, 6), [1, 2], t_eval=[0, 0.5, 6], rtol=1e-9).y[0]
print("simulada:", np.round(num, 4), "  fórmula:", [round(float(y.subs(t, q)), 4) for q in (1e-9, 0.5, 6)])
```

```bash
python3 taller6.py
```

```salida
Y simplificada: (s + 4)/(s*(s + 2))
y(t) = 2 - exp(-2*t)
simulada: [1.     1.6321 2.    ]   fórmula: [1.0, 1.6321, 2.0]
```

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\frac{12}{s} + s + 2\) a la derecha | Olvidaste el \(y(0)\) de \(5\dot y\) | Cada derivada trae su condición inicial: falta \(+5\). |
| Valor final 12 | No dividiste entre 6 | En reposo \(6y = 12\), entonces \(y = 2\). |
| Valor final finito para algo que crece | Usaste el teorema con un polo a la derecha | Revisa los polos antes. |

### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Explicación

**Ejercicio 1 (Nivel 1 · Básico)**

![Desplazamiento en s](/content/figures/senales/s07-plano-s.svg)

Calcula \(\mathcal{L}\{e^{-3t}\cos(4t)\}\) y \(\mathcal{L}\{t^2 e^{-2t}\}\) usando desplazamiento en \(s\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** 1. \(\mathbf{\frac{s + 3}{(s + 3)^2 + 16}}\).
2. Como \(\mathcal{L}\{t^2\} = 2/s^3\): \(\mathbf{\frac{2}{(s + 2)^3}}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Retardo en el tiempo](/content/figures/senales/senales-sistemas-m6-fig2-704.svg)

Calcula \(\mathcal{L}\{5(t - 3)u(t - 3)\}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(T = 3\) y \(f(t) = 5t\): \(\mathbf{\frac{5 e^{-3s}}{s^2}}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Teorema del valor final](/content/figures/senales/senales-sistemas-m6-fig3-704.svg)

Halla \(y(\infty)\) y \(y(0^+)\) para \(Y(s) = \dfrac{10(s + 2)}{s(s + 1)(s + 5)}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Convolución LTI, Transformada de Laplace/Fourier/Z y su Región de Convergencia (ROC).
- **Desarrollo paso a paso:** Polos de \(sY(s)\) en \(-1, -5\) (todos estables):
\(y(\infty) = \lim_{s\to 0} s Y(s) = \frac{10(2)}{1(5)} = \mathbf{4}\); \(y(0^+) = \lim_{s\to\infty} sY(s) = \mathbf{0}\).
- **Comprobación:** Verifica polos en Re(s)<0 (o |z|<1) para estabilidad BIBO.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Peligro del teorema del valor final](/content/figures/senales/senales-sistemas-m6-fig4-704.svg)

¿Por qué NO puedes aplicar el teorema del valor final a \(F(s) = \dfrac{1}{s^2 + 4}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Porque tiene polos en \(s = \pm j2\) (sobre el eje imaginario): \(\cos\)/\(\operatorname{sen}(2t)\) oscila y no tiene límite en \(t\to\infty\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Derivada de f(t) en s](/content/figures/senales/senales-sistemas-m6-fig5-704.svg)

Transforma la EDO \(y'' + 5y' + 6y = 12u(t)\) con \(y(0^-) = 1, y'(0^-) = 2\) al dominio \(s\) y despeja \(Y(s)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \([s^2 Y - s - 2] + 5[sY - 1] + 6Y = \frac{12}{s} \implies (s^2+5s+6)Y(s) = s + 7 + \frac{12}{s} \implies \mathbf{Y(s) = \frac{s^2 + 7s + 12}{s(s+2)(s+3)}}\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice si puedes usar el Teorema del Valor Final en \(F(s) = \frac{1}{s^2 + 4}\).

<details>
<summary>Comprobar predicción</summary>

No: tiene polos sobre el eje imaginario (\(\pm j2\)), oscila sin límite.

</details>

**Detecta el error**

Un compañero aplicó el teorema del valor final a \(X(s) = \frac{1}{s(s-1)}\) y obtuvo \(-1\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

La cuenta da \(-1\), pero \(x(t) = e^t-1\) crece sin límite. El teorema solo vale si todos los polos de \(sX(s)\) tienen parte real negativa, y aquí hay uno en \(+1\). Revisa los polos **antes** de usarlo.

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## Resumen de fórmulas
\(\mathcal{L}\{f'(t)\} = sF(s) - f(0^-)\), \(\mathcal{L}\{e^{-at}f(t)\} = F(s+a)\), \(f(\infty) = \lim_{s\to 0} sF(s)\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.2–2.3.

## Autoevaluación del capítulo

```practica
id: ss-deriv
pregunta: Por la propiedad de la derivada, \(\mathcal{L}\{f'\}=sF(s)-f(0)\). Si \(f(0)=3\) y \(F(s)\) es conocido, el término que resta es...
respuesta: 3
unidad: 
tolerancia: 0
pista: Es \(f(0)\).
solucion: Resta \(f(0)=3\).
paso: Resta \(f(0)=3\).
paso: Resultado comprobado: 3.
```

```practica
id: ss-finalvalue
pregunta: Teorema del valor final: \(\lim_{t\to\infty}f(t)=\lim_{s\to0}sF(s)\). Para \(F(s)=\dfrac{2}{s(s+1)}\), ¿el valor final?
respuesta: 2
unidad: 
tolerancia: 1%
pista: Calcula \(\lim_{s\to0}s\cdot\frac{2}{s(s+1)}\).
solucion: \(\lim_{s\to0}\frac{2}{s+1}=2\).
paso: \(\lim_{s\to0}\frac{2}{s+1}=2\).
paso: Resultado comprobado: 2.
```
