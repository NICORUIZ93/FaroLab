# Módulo 7: Ecuaciones diferenciales de primer y segundo orden

Una ecuación diferencial relaciona una magnitud con su ritmo de cambio: es el lenguaje en que se escriben los circuitos, los motores y los procesos. Aquí resuelves las de primer orden (cargas, temperaturas) y las de segundo orden (RLC, masa-resorte), y ves de dónde sale la ecuación característica. Cierra con el **Taller 7**: la carga de un RC y la respuesta al escalón de un RLC, resueltas a mano y por simulación.

**Al terminar podrás:**
- Resolver EDO de primer orden por separación de variables.
- Deducir el método del factor integrante para EDO lineales \(y' + P(t)y = Q(t)\).
- Deducir completamente la fórmula universal de primer orden \(x(t) = x(\infty) + [x(0)-x(\infty)]e^{-t/\tau}\).
- Deducir la ecuación característica de \(a y'' + b y' + c y = 0\) proponiendo \(y = e^{rt}\).
- Resolver los tres casos (sobreamortiguado, crítico y subamortiguado usando Euler).
- Resolver EDO no homogéneas por coeficientes indeterminados.

> 📖 **Lee en tu libro:** Larson, *Cálculo 1* (9.ª ed.), capítulo 6, secciones 6.2 a 6.4 (PDF 433–462), y Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), capítulo 4, secciones 4.3 y 4.4 (PDF 149–165).

**Vienes de:** [Módulo 6: Funciones de varias variables y linealización](/curso/calculo/6).

**Sigues con:** [Módulo 8: Sistemas de ecuaciones diferenciales y taller integrador](/curso/calculo/8).

## Aprende construyendo

### Tema 1: Qué es una ecuación diferencial y ecuaciones separables · Fundamentos · 30 min

#### Explicación

> 📖 Larson 6.3 (PDF 441–443) y Zill EDO 2.2 (PDF 60–65). Estudia los **Ejemplos 6.3.1–6.3.3** de Larson (separación de variables).

**Fundamento teórico:** Una ecuación diferencial ordinaria (EDO) relaciona una función desconocida con sus derivadas. Una EDO de primer orden es *separable* si puedes factorizarla como \(y' = g(x)h(y)\), permitiendo agrupar todas las \(y\) con \(dy\) a un lado y las \(x\) con \(dx\) al otro antes de integrar.

**Problema de apertura**
En un circuito RC o un tanque térmico aparece \(\tau \frac{dx}{dt} + x = K\). ¿Cómo llegas desde cero a la fórmula \(x(t) = x(\infty) + [x(0)-x(\infty)]e^{-t/\tau}\)?

![Resolución de ecuaciones diferenciales separables dy/dx = g(x)h(y) separando variables e integrando ambos miembros](/content/figures/math-editorial/calc-m7-edo-separables.svg)

#### Ejemplos

Una **ecuación diferencial ordinaria (EDO)** relaciona una función desconocida \(y(t)\) con sus derivadas. Si puede escribirse separando las variables a lados opuestos, \(g(y)\,dy = f(t)\,dt\), se resuelve integrando directamente ambos lados.

#### Comprueba que funciona

```practica
id: ap-calculo-7-1
pregunta: Resuelve \(y'=2ty\) con \(y(0)=3\). ¿Cuánto vale \(y(1)\)?
respuesta: 8,155
tolerancia: 1%
pista: Separa: \(dy/y=2t\,dt\).
solucion: \(\ln y=t^2+C\), así que \(y=3e^{t^2}\) y \(y(1)=3e\approx 8{,}155\).
paso: Separa: \(dy/y=2t\,dt\).
paso: \(\ln y=t^2+C\), así que \(y=3e^{t^2}\) y \(y(1)=3e\approx 8{,}155\).
```

### Tema 2: EDO lineales: factor integrante deducido · Aplicación · 35 min

#### Explicación

> 📖 Larson 6.4 (PDF 452–454) y Zill EDO 2.3 (PDF 69–74). Estudia los **Ejemplos 6.4.1–6.4.3** de Larson (factor integrante).

**Fundamento teórico:** En la EDO lineal \(y' + P(x)y = Q(x)\), el lado izquierdo casi parece la derivada de un producto. Multiplicar toda la ecuación por el **factor integrante** \(\mu(x) = e^{\int P(x)\,dx}\) convierte el lado izquierdo exactamente en \((\mu(x)y)'\), dejando lista la integración directa.

**De dónde sale el factor integrante \(\mu(t) = e^{\int P(t)\,dt}\)**
Queremos resolver \(y' + P(t)y = Q(t)\). Multiplicamos toda la ecuación por una función desconocida \(\mu(t)\) elegida para que el lado izquierdo sea exactamente la **derivada de un producto** \((\mu y)' = \mu y' + \mu' y\):

\[
\mu y' + \mu P(t) y = \mu Q(t)
\]

Para que coincida con \(\mu y' + \mu' y\), exigimos \(\mu' = \mu P(t) \implies \frac{d\mu}{\mu} = P(t)\,dt \implies \ln\mu = \int P(t)\,dt\):

![Método del factor integrante μ(x) = e^(∫ P(x) dx) para resolver cualquier EDO lineal de primer orden y′ + P(x)y = Q(x)](/content/figures/math-editorial/calc-m7-factor-integrante.svg)

#### Ejemplos

\[
\boxed{\,\mu(t) = e^{\int P(t)\,dt}, \qquad (\mu y)' = \mu Q(t) \implies y(t) = \frac{1}{\mu(t)}\left[\int \mu(t) Q(t)\,dt + C\right]\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-7-2
pregunta: Resuelve \(y'+2y=6\) con \(y(0)=0\). ¿Cuánto vale \(y(1)\)?
respuesta: 2,594
tolerancia: 1%
pista: El factor integrante es \(e^{2t}\).
solucion: \((e^{2t}y)'=6e^{2t}\), de donde \(y=3(1-e^{-2t})\) y \(y(1)\approx 2{,}594\).
paso: El factor integrante es \(e^{2t}\).
paso: \((e^{2t}y)'=6e^{2t}\), de donde \(y=3(1-e^{-2t})\) y \(y(1)\approx 2{,}594\).
```

### Tema 3: Deducción de x(t) = x(∞) + [x(0) - x(∞)] e^{-t/τ} · Aplicación · 35 min

#### Explicación

> 📖 Larson 6.4 (PDF 456) y 6.2 (PDF 437). Estudia los **Ejemplos 6.4.6** (un circuito eléctrico) y **6.2.6** (ley de enfriamiento de Newton); en Zill EDO 3.1 (PDF 104), el **Ejemplo 6** (circuito en serie).

Todo sistema físico lineal de primer orden con constante de tiempo \(\tau > 0\) y entrada constante \(K\) obedece:

\[
\tau \frac{dx}{dt} + x = K \iff \frac{dx}{dt} + \frac{1}{\tau} x = \frac{K}{\tau}
\]

Aplicamos el factor integrante \(\mu(t) = e^{\int \frac{1}{\tau}dt} = e^{t/\tau}\):

\[
\begin{aligned}
\frac{d}{dt}\bigl(e^{t/\tau} x\bigr) &= \frac{K}{\tau} e^{t/\tau} \\
e^{t/\tau} x(t) &= \int \frac{K}{\tau} e^{t/\tau}\,dt = K e^{t/\tau} + C && \text{(integramos ambos lados)} \\
x(t) &= K + C e^{-t/\tau}
\end{aligned}
\]

Observa que cuando \(t \to \infty\), \(e^{-t/\tau} \to 0\), por lo que \(K = x(\infty)\) (el valor de estado estacionario). Y en \(t = 0\): \(x(0) = x(\infty) + C \implies C = x(0) - x(\infty)\). Sustituyendo:

\[
\boxed{\,x(t) = x(\infty) + \bigl[x(0) - x(\infty)\bigr]e^{-t/\tau}\,}
\]

¡Esta fórmula NO es magia: es la solución exacta de \(\tau x' + x = K\)!

#### Ejemplos

![Respuesta de primer orden](/content/figures/calculo/m12-edo-primer-orden.svg)

**Ejemplo resuelto.** Un agua está a 20 °C y se calienta hasta 100 °C, con \(\tau = 4\) min. ¿Qué temperatura tiene a los 4 min?

1. Identifica: \(x(0) = 20\), \(x(\infty) = 100\), \(t = \tau = 4\).
2. Sustituye: \(x(4) = 100 + (20 - 100)\,e^{-1}\).
3. Como \(e^{-1} = 0{,}368\): \(x(4) = 100 - 80\cdot 0{,}368 = 70{,}6\) °C.

En un tiempo \(\tau\) recorrió el 63 % del camino de 20 a 100.

#### Comprueba que funciona

```practica
id: ap-calculo-7-3
pregunta: Una variable parte de \(x(0)=2\), termina en \(x(\infty)=10\) y tiene \(\tau=5\) s. ¿Cuánto vale en \(t=10\) s?
respuesta: 8,917
tolerancia: 1%
pista: Sustituye en \(x(\infty)+[x(0)-x(\infty)]e^{-t/\tau}\).
solucion: \(10-8e^{-2}\approx 8{,}917\).
paso: Sustituye en \(x(\infty)+[x(0)-x(\infty)]e^{-t/\tau}\).
paso: \(10-8e^{-2}\approx 8{,}917\).
```

### Tema 4: Ecuación homogénea y de dónde sale la ecuación característica · Aplicación · 30 min

#### Explicación

> 📖 Zill EDO 4.3 (PDF 149–151): ecuación auxiliar de una ED lineal homogénea con coeficientes constantes.

**Fundamento teórico:** En una EDO lineal homogénea de coeficientes constantes \(ay'' + by' + cy = 0\), buscamos una función cuya forma no cambie al derivarse: la exponencial \(y = e^{rx}\). Al sustituir \(y' = re^{rx}\) y \(y'' = r^2 e^{rx}\) y factorizar \(e^{rx} \neq 0\), el problema diferencial se reduce al polinomio algebraico \(ar^2 + br + c = 0\) (ecuación característica).

**Problema de apertura**
Al cerrar una malla RLC obtienes \(y'' + 2y' + 5y = 0\). ¿Cómo sabes antes de resolverla si oscilará o decaerá sin oscilar?

Considera \(a y'' + b y' + c y = 0\) con coeficientes constantes. Como buscamos una función cuyas derivadas sean múltiplos de ella misma, proponemos \(y(t) = e^{rt}\). Como \(y' = r e^{rt}\) y \(y'' = r^2 e^{rt}\), al sustituir:

\[
\begin{aligned}
a(r^2 e^{rt}) + b(r e^{rt}) + c e^{rt} &= 0 \\
e^{rt}\bigl(a r^2 + b r + c\bigr) &= 0
\end{aligned}
\]

Como \(e^{rt} \neq 0\) siempre, la exponencial se cancela y queda la **ecuación característica**:

![Los tres casos de la ecuación característica ar² + br + c = 0 para una EDO homogénea de segundo orden](/content/figures/math-editorial/calc-m7-ecuacion-caracteristica.svg)

#### Ejemplos

\[
\boxed{\,a r^2 + b r + c = 0\,}
\]

**Ejemplo resuelto.** Resuelve \(y'' + 5y' + 6y = 0\).

1. Cambia cada derivada por una potencia de \(r\): \(r^2 + 5r + 6 = 0\).
2. Factoriza: \((r+2)(r+3) = 0\), así que \(r = -2\) y \(r = -3\).
3. La solución es \(y = C_1 e^{-2t} + C_2 e^{-3t}\).

Las dos raíces son negativas, así que la respuesta se apaga sin oscilar.

#### Comprueba que funciona

```practica
id: ap-calculo-7-4
pregunta: Para \(y''+7y'+10y=0\), ¿cuál es la raíz de la ecuación característica con mayor valor absoluto?
respuesta: -5
tolerancia: 1%
pista: Factoriza el polinomio característico que sale de \(y=e^{rt}\).
solucion: \(r^2+7r+10=(r+2)(r+5)=0\): la raíz pedida es \(-5\).
paso: Factoriza el polinomio característico que sale de \(y=e^{rt}\).
paso: \(r^2+7r+10=(r+2)(r+5)=0\): la raíz pedida es \(-5\).
```

### Tema 5: Tres casos: raíces reales distintas, repetidas y complejas · Aplicación · 40 min

#### Explicación

> 📖 Zill EDO 4.3 (PDF 151–153). Estudia los **Ejemplos 4.3.1–4.3.2** (los tres casos y un problema con valores iniciales).

**Fundamento teórico:** Las dos raíces de \(ar^2+br+c=0\) determinan la física completa del sistema: raíces reales distintas producen decaimiento exponencial puro (sobreamortiguado); raíz doble \(r\) requiere multiplicar por \(x\) (\(e^{rx}, x e^{rx}\)) para mantener independencia lineal (críticamente amortiguado); raíces complejas \(\alpha \pm j\beta\) generan oscilaciones amortiguadas \(e^{\alpha x}(C_1\cos\beta x + C_2\sin\beta x)\).

1. **Dos raíces reales distintas (\(r_1 \neq r_2\)) — Sobreamortiguado:**
\[y(t) = C_1 e^{r_1 t} + C_2 e^{r_2 t}\]

2. **Raíz real repetida (\(r_1 = r_2 = r\)) — Críticamente amortiguado:**
La segunda solución independiente aparece multiplicada por \(t\):
\[y(t) = (C_1 + C_2 t)e^{rt}\]

3. **Raíces complejas conjugadas (\(r = \sigma \pm j\omega\)) — Subamortiguado:**
Al sustituir \(e^{(\sigma \pm j\omega)t} = e^{\sigma t} e^{\pm j\omega t}\) y aplicar la **fórmula de Euler** ([capítulo 5](/curso/calculo/5)), las combinaciones reales producen:

\[
\boxed{\,y(t) = e^{\sigma t}\bigl(A\cos\omega t + B\operatorname{sen}\omega t\bigr)\,}
\]

#### Ejemplos

![Tres casos de la EDO de 2.º orden](/content/figures/calculo/m13-edo-segundo-orden.svg)

**Ejemplo resuelto.** Un caso de cada tipo.

| Ecuación | Raíces | Solución |
|---|---|---|
| \(y'' + 3y' + 2y = 0\) | \(-1\) y \(-2\) | \(C_1 e^{-t} + C_2 e^{-2t}\) |
| \(y'' + 4y' + 4y = 0\) | \(-2\) repetida | \((C_1 + C_2 t)\,e^{-2t}\) |
| \(y'' + 2y' + 5y = 0\) | \(-1 \pm 2j\) | \(e^{-t}(A\cos 2t + B\operatorname{sen} 2t)\) |

Para saber en qué caso estás, mira \(b^2 - 4ac\): positivo, cero o negativo.

#### Comprueba que funciona

```practica
id: ap-calculo-7-5
pregunta: Para \(y''+4y'+13y=0\), las raíces son \(\alpha\pm j\beta\). ¿Cuánto vale \(\beta\)?
respuesta: 3
tolerancia: 1%
pista: Usa la fórmula cuadrática y mira el discriminante.
solucion: \(r=\dfrac{-4\pm\sqrt{16-52}}{2}=-2\pm 3j\), luego \(\beta=3\).
paso: Usa la fórmula cuadrática y mira el discriminante.
paso: \(r=\dfrac{-4\pm\sqrt{16-52}}{2}=-2\pm 3j\), luego \(\beta=3\).
```

### Tema 6: Ecuación no homogénea: coeficientes indeterminados · Aplicación · 30 min

#### Explicación

> 📖 Zill EDO 4.4 (PDF 156–163). Estudia los **Ejemplos 4.4.1–4.4.4** y **4.4.8**.

**Fundamento teórico:** Por linealidad, la solución general de \(ay'' + by' + cy = g(x)\) es la suma \(y = y_h + y_p\), donde \(y_h\) describe la respuesta natural sin entrada y \(y_p\) es cualquier solución particular forzada por \(g(x)\). Si la entrada \(g(x)\) coincide con un modo ya presente en \(y_h\) (resonancia), debes multiplicar la propuesta de \(y_p\) por \(x\) (o \(x^2\)) hasta romper la duplicación.

![Estructura de la solución general y = yh + yp y tabla de formas de prueba para el método de coeficientes indeterminados](/content/figures/math-editorial/calc-m7-coeficientes-indeterminados.svg)

#### Ejemplos

La solución total de \(a y'' + b y' + c y = g(t)\) es \(y(t) = y_h(t) + y_p(t)\), donde \(y_h\) resuelve la homogénea y \(y_p\) es una solución particular con la forma de \(g(t)\) (constante si \(g\) es constante, exponencial si \(g\) es exponencial, etc.). **Ojo:** las condiciones iniciales \(y(0), y'(0)\) se aplican al final, sobre \(y_h + y_p\) completa.

#### Comprueba que funciona

```practica
id: ap-calculo-7-6
pregunta: Para \(y''+3y'+2y=8\), ¿cuánto vale la solución particular constante \(y_p\)?
respuesta: 4
tolerancia: 1%
pista: Si \(y_p\) es constante, sus derivadas son cero.
solucion: \(2y_p=8\), así que \(y_p=4\).
paso: Si \(y_p\) es constante, sus derivadas son cero.
paso: \(2y_p=8\), así que \(y_p=4\).
```

## Taller 7: Carga de un RC y respuesta al escalón de un RLC

> **Qué vas a resolver:** una EDO de primer orden (la carga de un condensador desde 2 V) y una de segundo orden (un RLC subamortiguado al que se le aplica de golpe 12 V). Hallarás el sobreimpulso a mano y lo confirmarás con la solución exacta de SymPy y con una simulación numérica.
> **Tiempo:** 75 min · **Probado con:** Python 3, SymPy y SciPy. Las salidas son reales.

[Laboratorio interactivo: respuesta de primer y segundo orden (Pestaña 7)](/visuals/temas/ingenieria/calculo-lab.html#edo)

### Paso 1. Primer orden con la fórmula de oro (a mano)

Un condensador con \(\tau = 0{,}5\ \text{s}\) está a 2 V y se conecta a 12 V: \(\dot x = \frac{12 - x}{0{,}5}\). Con la fórmula que dedujiste:

\[
x(t) = x(\infty) + [x(0) - x(\infty)]e^{-t/\tau} = 12 + (2 - 12)e^{-2t} = 12 - 10e^{-2t}
\]

En \(t = 1\): \(12 - 10e^{-2} \approx 10{,}647\ \text{V}\).

### Paso 2. El RLC: ecuación y raíces (a mano)

Con \(L = 1\ \text{H}\), \(C = 0{,}25\ \text{F}\), \(R = 2\ \Omega\) y una fuente de 12 V, la tensión del condensador cumple:

\[
\ddot v + 2\dot v + 4v = 48, \qquad v(0) = 0,\ \dot v(0) = 0
\]

Ecuación característica: \(r^2 + 2r + 4 = 0 \Rightarrow r = -1 \pm \sqrt{3}\,j\) (los mismos polos del Taller 5 de Matemáticas Base y de Álgebra Lineal). Subamortiguado: va a sobrepasar los 12 V antes de asentarse.

### Paso 3. Solución y sobreimpulso (a mano)

Solución particular: \(v_p = 12\) (constante: \(4v_p = 48\)). Homogénea: \(e^{-t}(c_1\cos\sqrt{3}t + c_2\operatorname{sen}\sqrt{3}t)\). Con las condiciones iniciales:

\[
v(t) = 12\left[1 - e^{-t}\left(\cos\sqrt{3}\,t + \tfrac{1}{\sqrt{3}}\operatorname{sen}\sqrt{3}\,t\right)\right]
\]

El primer pico ocurre cuando \(\dot v = 0\) por primera vez, en \(t_p = \frac{\pi}{\sqrt{3}} \approx 1{,}814\ \text{s}\). Ahí \(\cos(\pi) = -1\) y \(\operatorname{sen}\pi = 0\):

\[
v(t_p) = 12\left(1 + e^{-\pi/\sqrt{3}}\right) \approx 12(1 + 0{,}163) \approx 13{,}96\ \text{V}
\]

**Sobreimpulso: 16,3 %.** Es la fórmula \(M_p = e^{-\sigma\pi/\omega}\) de Ogata, deducida a mano.

### Paso 4. Compruébalo dos veces

**Archivo:** `taller7.py`

```python
import math
import sympy as sp
from scipy.integrate import solve_ivp

t = sp.symbols("t", nonnegative=True)
x = sp.Function("x")
sol1 = sp.dsolve(sp.Eq(x(t).diff(t), (12 - x(t)) / sp.Rational(1, 2)), x(t), ics={x(0): 2})
print("1) primer orden: x' = (12 - x)/0.5, x(0) = 2  ->", sol1.rhs)
print("   x(1) =", round(float(sol1.rhs.subs(t, 1)), 4))

v = sp.Function("v")
ode = sp.Eq(v(t).diff(t, 2) + 2 * v(t).diff(t) + 4 * v(t), 48)
sol2 = sp.dsolve(ode, v(t), ics={v(0): 0, v(t).diff(t).subs(t, 0): 0})
print("2) RLC: v'' + 2v' + 4v = 48 ->", sp.simplify(sol2.rhs))
tp = math.pi / math.sqrt(3)
print(f"   pico en t = π/√3 = {tp:.4f} s, v = {float(sol2.rhs.subs(t, tp)):.3f} V  (sobreimpulso {float(sol2.rhs.subs(t, tp)) / 12 * 100 - 100:.1f} %)")

rhs = lambda tt, y: [y[1], 48 - 2 * y[1] - 4 * y[0]]
num = solve_ivp(rhs, [0, 5], [0, 0], t_eval=[1, tp, 3, 5], rtol=1e-10, atol=1e-12)
for tt, vv in zip(num.t, num.y[0]):
    print(f"   t = {tt:.4f}: numérico {vv:.4f}   exacto {float(sol2.rhs.subs(t, tt)):.4f}")
```

```bash
python3 taller7.py
```

**Salida real:**
```text
1) primer orden: x' = (12 - x)/0.5, x(0) = 2  -> 12 - 10*exp(-2*t)
   x(1) = 10.6466
2) RLC: v'' + 2v' + 4v = 48 -> 12 - 8*sqrt(3)*exp(-t)*sin(sqrt(3)*t + pi/3)
   pico en t = π/√3 = 1.8138 s, v = 13.956 V  (sobreimpulso 16.3 %)
   t = 1.0000: numérico 10.1931   exacto 10.1931
   t = 1.8138: numérico 13.9564   exacto 13.9564
   t = 3.0000: numérico 12.0275   exacto 12.0275
   t = 5.0000: numérico 12.0260   exacto 12.0260
```

SymPy escribe la solución de otra forma (\(12 - 8\sqrt{3}\,e^{-t}\operatorname{sen}(\sqrt{3}t + \frac{\pi}{3})\)), que es la misma combinando seno y coseno en una sola senoide (Matemáticas Base, Capítulo 8). La simulación numérica coincide con la exacta en las cuatro cifras.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(v_p = 48\) | No dividiste entre 4 | En régimen permanente, \(\dot v = \ddot v = 0\): \(4v_p = 48\). |
| No hay sobreimpulso en tu gráfica | Raíces mal calculadas (las tomaste reales) | \(\Delta = 4 - 16 < 0\): complejas. |
| \(c_2\) sale \(-\frac{1}{\sqrt{3}}\) | Error al derivar para usar \(\dot v(0) = 0\) | Deriva el producto \(e^{-t}(\dots)\) con la regla del producto. |

### Retos para afianzar

1. Repite con \(R = 4\ \Omega\) (amortiguamiento crítico). ¿Hay sobreimpulso?
2. ¿Qué \(R\) da un sobreimpulso del 5 %? (Pista: \(\sigma = \frac{R}{2}\), \(\omega = \sqrt{4 - \sigma^2}\)).
3. Halla el tiempo de asentamiento al 2 % aproximado con \(t_s \approx \frac{4}{\sigma}\) y verifícalo en la simulación.

<details>
<summary>Ver las respuestas</summary>

1. No. La raíz es doble, \(-2\), y no hay parte oscilante: llega a 12 V sin pasarse, y lo más rápido posible.
2. \(e^{-\pi\sigma/\omega} = 0{,}05\) exige \(\frac{\sigma}{\omega} = \frac{\ln20}{\pi} = 0{,}954\). Con \(\sigma^2+\omega^2 = 4\) sale \(\sigma = 1{,}38\) y \(R = 2{,}76\ \Omega\).
3. \(\sigma = 1\), así que \(t_s\approx4\) s. En la simulación entra en la banda del 2 % (entre 11,76 y 12,24 V) y ya no sale desde 4,04 s.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**

Resuelve \(\dfrac{dy}{dt} = -4y\) con \(y(0) = 10\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Separando: \(\frac{dy}{y} = -4\,dt \implies \ln\lvert y\rvert = -4t + C_0 \implies y(t) = C e^{-4t}\). Con \(y(0)=10\): \(\mathbf{y(t) = 10 e^{-4t}}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Resuelve \(\dfrac{dy}{dx} = 2x y^2\) con \(y(0) = 1\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(y^{-2}dy = 2x\,dx \implies -y^{-1} = x^2 + C\). Con \(y(0)=1\), \(C = -1\): \(\mathbf{y(x) = \frac{1}{1 - x^2}}\).

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

Resuelve \(y' + 3y = 12\) con \(y(0) = 1\) usando el factor integrante.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\mu = e^{3t}\): \((e^{3t}y)' = 12e^{3t} \implies e^{3t}y = 4e^{3t} + C\). Con \(y(0)=1\), \(C = -3\): \(\mathbf{y(t) = 4 - 3e^{-3t}}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

Resuelve \(y' + \dfrac{2}{t} y = 4t\) (\(t > 0\)) con \(y(1) = 2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\mu(t) = e^{\int (2/t)dt} = e^{2\ln t} = t^2\). Luego \((t^2 y)' = 4t^3 \implies t^2 y = t^4 + C\). Con \(y(1)=2\), \(C = 1\): \(\mathbf{y(t) = t^2 + \frac{1}{t^2}}\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

Un cuerpo a \(90^\circ\text{C}\) se coloca en una sala a \(20^\circ\text{C}\). Su temperatura cumple \(T' + 0.1 T = 2\) (en min). Halla \(T(t)\) y \(T(10)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Aquí \(T(0)=90\), \(T(\infty)=20\), \(\tau = 1/0.1 = 10\,\text{min}\).
\(T(t) = 20 + (90 - 20)e^{-0.1t} = \mathbf{20 + 70 e^{-0.1t}}\). En \(t=10\): \(20 + 70e^{-1} \approx \mathbf{45.75^\circ\text{C}}\).

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

El voltaje de un capacitor cumple \(0.05 \frac{dv}{dt} + v = 12\) con \(v(0) = 2\,\text{V}\). Halla \(v(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\tau = 0.05\,\text{s}\), \(v(\infty) = 12\). Luego \(\mathbf{v(t) = 12 - 10 e^{-20t}\,\text{V}}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

Un tanque de \(100\,\text{L}\) con \(10\,\text{kg}\) de sal recibe salmuera a \(5\,\text{L/min}\) con \(0.2\,\text{kg/L}\) y sale mezcla bien agitada a \(5\,\text{L/min}\). Plantea y resuelve para la masa de sal \(m(t)\).

<details>
<summary>Ver solución paso a paso</summary>

\(\frac{dm}{dt} = \text{entra} - \text{sale} = 5(0.2) - 5\left(\frac{m}{100}\right) = 1 - 0.05 m \implies 20 m' + m = 20\).\nCon \(m(0) = 10\), \(m(\infty) = 20\), \(\tau = 20\): \(\mathbf{m(t) = 20 - 10e^{-t/20}\,\text{kg}}\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice qué vale \(x(\infty)\) cuando \(t \to \infty\) si \(e^{-t/\tau} \to 0\).

<details>
<summary>Comprobar predicción</summary>

\(x(\infty) = K\).

</details>

**Detecta el error**

Un compañero escribió la solución de \(y' + 3y = 12\) con \(y(0)=1\) como \(y(t) = 12 - 11e^{-3t}\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

El valor final no es 12. Cuando todo se estabiliza \(y' = 0\), y queda \(3y = 12\): \(y(\infty) = 4\). Entonces \(y(t) = 4+(1-4)e^{-3t} = 4-3e^{-3t}\). Comprueba: \(y' + 3y = 9e^{-3t}+12-9e^{-3t} = 12\).

</details>

**Ejercicio 8 (Nivel 1 · Básico)**

Resuelve \(y'' + 5y' + 6y = 0\) con \(y(0) = 2,\; y'(0) = -5\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(r^2 + 5r + 6 = (r+2)(r+3) = 0 \implies y(t) = C_1 e^{-2t} + C_2 e^{-3t}\).
\(C_1 + C_2 = 2\), \(-2C_1 - 3C_2 = -5 \implies C_1 = 1,\; C_2 = 1\). **Respuesta:** \(\mathbf{y(t) = e^{-2t} + e^{-3t}}\).

</details>

**Ejercicio 9 (Nivel 1 · Básico)**

Resuelve \(y'' + 4y' + 4y = 0\) con \(y(0) = 3,\; y'(0) = -2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \((r+2)^2 = 0 \implies y(t) = (C_1 + C_2 t)e^{-2t}\).
\(y(0) = C_1 = 3\); \(y'(0) = C_2 - 2C_1 = -2 \implies C_2 = 4\). **Respuesta:** \(\mathbf{y(t) = (3 + 4t)e^{-2t}}\).

</details>

**Ejercicio 10 (Nivel 1 · Básico)**

Resuelve \(y'' + 2y' + 5y = 0\) con \(y(0) = 1,\; y'(0) = 3\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(r^2 + 2r + 5 = 0 \implies r = -1 \pm j2\). \(y(t) = e^{-t}(A\cos 2t + B\operatorname{sen} 2t)\).
\(A = 1\), \(y'(0) = -A + 2B = 3 \implies B = 2\). **Respuesta:** \(\mathbf{y(t) = e^{-t}(\cos 2t + 2\operatorname{sen} 2t)}\).

</details>

**Ejercicio 11 (Nivel 2 · Intermedio)**

Resuelve \(y'' + 3y' + 2y = 10\) con \(y(0) = 0,\; y'(0) = 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(y_p = 5\) (constante). \(y(t) = C_1 e^{-t} + C_2 e^{-2t} + 5\).\nDe \(y(0)=0, y'(0)=0\): \(C_1 + C_2 = -5\) y \(-C_1 - 2C_2 = 0 \implies C_1 = -10,\; C_2 = 5\).
**Respuesta:** \(\mathbf{y(t) = 5 - 10e^{-t} + 5e^{-2t}}\).

</details>

**Ejercicio 12 (Nivel 2 · Intermedio)**

Un sistema mecánico cumple \(2\ddot{x} + 8\dot{x} + 26x = 0\) con \(x(0)=0,\; \dot{x}(0)=6\). Halla \(x(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Dividiendo entre 2: \(r^2 + 4r + 13 = 0 \implies r = -2 \pm j3\). \(x(t) = e^{-2t}(A\cos 3t + B\operatorname{sen} 3t)\). Con \(x(0)=0 \implies A=0\); \(\dot{x}(0) = 3B = 6 \implies B=2\). **Respuesta:** \(\mathbf{x(t) = 2e^{-2t}\operatorname{sen} 3t}\).

</details>

**Ejercicio 13 (Nivel 2 · Intermedio)**

Halla la solución particular de \(y'' + 4y' + 3y = 6e^{-t}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Como \(-1\) ya es raíz característica, proponemos \(y_p = A t e^{-t}\). Sustituyendo: \(A(-2e^{-t} + te^{-t}) + 4A(e^{-t} - te^{-t}) + 3Ate^{-t} = 2Ae^{-t} = 6e^{-t} \implies A = 3\). **Respuesta:** \(\mathbf{y_p(t) = 3t e^{-t}}\).

</details>

**Ejercicio 14 (Nivel 3 · Examen)**

En \(y'' + b y' + 16 y = 0\), ¿qué valor de \(b > 0\) produce amortiguamiento crítico?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\Delta = b^2 - 4(1)(16) = 0 \implies b^2 = 64 \implies \mathbf{b = 8}\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice si \(r^2 + 2r + 5 = 0\) tiene raíces reales o complejas.

<details>
<summary>Comprobar predicción</summary>

\(\Delta = 4 - 20 < 0 \implies\) complejas conjugadas (oscila).

</details>

**Detecta el error**

Un alumno escribió la solución de \(y'' + 4y' + 4y = 0\) como \(C_1 e^{-2t} + C_2 e^{-2t}\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Las dos partes son la misma: \((C_1+C_2)e^{-2t}\) tiene una sola constante, y con ella no puedes cumplir dos condiciones iniciales. Con raíz repetida la segunda solución lleva \(t\): \(y = (C_1+C_2t)e^{-2t}\).

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(\mu(t) = e^{\int P(t)\,dt}\) | Factor integrante lineal | Tema 2 |
| \(x(t) = x(\infty) + [x(0)-x(\infty)]e^{-t/\tau}\) | Respuesta universal de 1.er orden | Tema 3 |
| Caso de \(ar^2 + br + c = 0\) | Forma de \(y_h(t)\) | Dónde se dedujo |
| Raíces reales \(r_1 \neq r_2\) | \(C_1 e^{r_1 t} + C_2 e^{r_2 t}\) | Tema 5 |
| Raíz doble \(r\) | \((C_1 + C_2 t)e^{rt}\) | Tema 5 |
| Complejas \(\sigma \pm j\omega\) | \(e^{\sigma t}(A\cos\omega t + B\operatorname{sen}\omega t)\) | Tema 5 |

## Bibliografía

- Zill, D. *Ecuaciones diferenciales con aplicaciones de modelado*, Cengage, Cap. 2.
- Zill, D. *Ecuaciones diferenciales*, Cengage, Cap. 4.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| Larson 6.3 Separación de variables | 449 | 1–14 solución general · 15–24 solución particular | 1–23 impares | 790 |
| Larson 6.4 Lineales de primer orden | 458 | 5–14 resolver · 17–24 solución particular · circuitos y mezclas al final | 5–23 impares | 790 |
| Zill EDO 2.3 Ecuaciones lineales | 76 | 1–24 solución general · 25–30 valor inicial | 1–29 impares | 404 |
| Zill EDO 3.1 Modelos lineales | 105 | 29–34 circuitos en serie | 29–33 impares | 405 |
| Zill EDO 4.3 Coeficientes constantes | 154 | 1–28 solución general · 29–40 valores iniciales | 1–39 impares | 406 |
| Zill EDO 4.4 Coeficientes indeterminados | 164 | 1–26 resolver · 27–40 valores iniciales | 1–39 impares | 407 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: edo-sep
pregunta: Resuelve \(y'+2y=0\) con \(y(0)=5\). ¿Cuánto vale \(y\) en \(t=0\)? (comprueba la condición inicial)
respuesta: 5
unidad: 
tolerancia: 1%
pista: La solución es \(y=5e^{-2t}\); evalúa en \(t=0\).
solucion: \(y(0)=5e^0=5\) ✓. La solución decae desde 5.
paso: \(y(0)=5e^0=5\) ✓. La solución decae desde 5.
```

```practica
id: edo-caracteristica
pregunta: Para \(y''-5y'+6y=0\), una raíz de la ecuación característica \(r^2-5r+6=0\) es \(r=2\). ¿Cuál es la otra?
respuesta: 3
unidad: 
tolerancia: 0
pista: Factoriza \(r^2-5r+6=(r-2)(r-3)\).
solucion: La otra raíz es \(r=3\); \(y=C_1e^{2t}+C_2e^{3t}\).
paso: La otra raíz es \(r=3\); \(y=C_1e^{2t}+C_2e^{3t}\).
```
