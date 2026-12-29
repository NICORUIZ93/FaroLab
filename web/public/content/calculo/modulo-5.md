# Módulo 5: Integrales impropias y series de Taylor

Las integrales con límite infinito dan origen a la transformada de Laplace; las series de Taylor permiten aproximar cualquier función con polinomios y demuestran la fórmula de Euler. Cierra con el **Taller 5**: calcular transformadas de Laplace desde la definición y medir el error de la aproximación de ángulo pequeño.

**Al terminar podrás:**
- Definir integrales impropias con límite superior infinito como \(\lim_{b \to \infty} \int_a^b f(t)\,dt\).
- Evaluar integrales de tipo Laplace \(\int_0^\infty e^{-st} f(t)\,dt\) determinando para qué valores de \(s\) convergen.
- Calcular la suma de una serie geométrica convergente.
- Deducir los coeficientes de la serie de Taylor y Maclaurin.
- Demostrar rigurosamente la fórmula de Euler \(e^{j\theta} = \cos\theta + j\operatorname{sen}\theta\).

> 📖 **Lee en tu libro:** Larson, *Cálculo 1* (9.ª ed.), secciones 8.8 y 9.1, 9.2, 9.6, 9.7 y 9.10 (PDF 598–710).

**Vienes de:** [Módulo 4: Técnicas de integración](/curso/calculo/4).

**Sigues con:** [Módulo 6: Funciones de varias variables y linealización](/curso/calculo/6).

## Aprende construyendo

### Tema 1: Límites de integración infinitos · Fundamentos · 25 min

#### Explicación

> 📖 Larson 8.8 (PDF 598–600). Estudia los **Ejemplos 8.8.1–8.8.4**.

**Fundamento teórico:** Una integral impropia en \([a,\infty)\) no se evalúa sustituyendo el símbolo \(\infty\); se define como \(\lim_{b\to\infty}\int_a^b f(x)\,dx\). Para funciones potencia \(\int_1^\infty x^{-p}\,dx\), la integral converge únicamente si \(p > 1\) (la cola decae suficientemente rápido como para encerrar área finita).

**Problema de apertura**
La integral de Laplace va de \(0\) a \(\infty\): \(\int_0^\infty e^{-st}\,dt\). ¿Para qué valores de \(s\) da un número finito y para cuáles explota?

Una integral sobre \([a, \infty)\) se define reemplazando \(\infty\) por una variable \(b\) y tomando el límite:

\[
\boxed{\,\int_a^\infty f(t)\,dt = \lim_{b \to \infty} \int_a^b f(t)\,dt\,}
\]

![Comparación de áreas impropias hasta infinito: 1/x² converge a 1 mientras 1/x diverge a infinito](/content/figures/math-editorial/calc-m5-integrales-impropias-infinito.svg)

#### Ejemplos

Si el límite es finito, la integral **converge**; si es \(\pm\infty\) o no existe, **diverge**.

#### Comprueba que funciona

```practica
id: ap-calculo-5-1
pregunta: Calcula \(\int_1^\infty \dfrac{4}{x^3}\,dx\).
respuesta: 2
tolerancia: 1%
pista: Integra hasta \(b\) y luego haz \(b\to\infty\).
solucion: \(\left[-2/x^2\right]_1^b=2-2/b^2\to 2\).
paso: Integra hasta \(b\) y luego haz \(b\to\infty\).
paso: \(\left[-2/x^2\right]_1^b=2-2/b^2\to 2\).
```

### Tema 2: Integrandos no acotados · Fundamentos · 20 min

#### Explicación

> 📖 Larson 8.8 (PDF 602–603). Estudia los **Ejemplos 8.8.6–8.8.8** (discontinuidad infinita).

**Fundamento teórico:** Si \(f(x)\) tiene una asíntota vertical en un extremo o dentro de \([a,b]\), aplicar el TFC directamente produce resultados falsos (por ejemplo, calcular \(\int_{-1}^1 x^{-2}\,dx = -2\) para una función positiva). Debes partir la integral en la discontinuidad y evaluar límites laterales hacia el punto singular.

![Integral impropia con asíntota vertical en x = 0: 1/√x converge a 2 en (0, 1) mientras 1/x diverge](/content/figures/math-editorial/calc-m5-integrandos-no-acotados.svg)

#### Ejemplos

Si \(f(t)\) tiene una asíntota vertical en un extremo (p. ej. \(t = 0\) en \(\int_0^1 \frac{dt}{\sqrt{t}}\)), se reemplaza el extremo conflictivo por \(a \to 0^+\): \(\lim_{a\to 0^+}\bigl[2\sqrt{t}\bigr]_a^1 = 2 - 0 = 2\).

#### Comprueba que funciona

```practica
id: ap-calculo-5-2
pregunta: Calcula \(\int_0^8 \dfrac{dx}{\sqrt[3]{x}}\).
respuesta: 6
tolerancia: 1%
pista: La función no está acotada en 0: integra desde \(a\) y haz \(a\to 0^+\).
solucion: \(\left[\tfrac32x^{2/3}\right]_a^8\to \tfrac32\cdot 4=6\).
paso: La función no está acotada en 0: integra desde \(a\) y haz \(a\to 0^+\).
paso: \(\left[\tfrac32x^{2/3}\right]_a^8\to \tfrac32\cdot 4=6\).
```

### Tema 3: Convergencia de ∫₀^∞ e^{-st} f(t) dt (antesala de Laplace) · Aplicación · 40 min

#### Explicación

> 📖 Larson 8.8, ejercicios 103–110 (PDF 608): la **transformada de Laplace** como integral impropia. Hazlos después de este tema.

**Ejemplo resuelto 3.1: La integral que define a \(\mathcal{L}\{1\}\) y \(\mathcal{L}\{t\}\)**
Calcula \(\int_0^\infty e^{-st}\,dt\) y \(\int_0^\infty t\,e^{-st}\,dt\) indicando la condición de convergencia sobre \(s \in \mathbb{R}\).

**Solución paso a paso:**
1. Para \(\int_0^\infty e^{-st}\,dt\):

\[
\begin{aligned}
\int_0^\infty e^{-st}\,dt &= \lim_{b \to \infty} \left[-\frac{1}{s}e^{-st}\right]_0^b = \lim_{b \to \infty} \frac{1 - e^{-sb}}{s}
\end{aligned}
\]

Para que \(e^{-sb} \to 0\) cuando \(b \to \infty\), el exponente debe ser negativo, es decir, **\(s > 0\)**. En ese caso:

\[
\boxed{\,\int_0^\infty e^{-st}\,dt = \frac{1}{s} \qquad (s > 0)\,}
\]

2. Para \(\int_0^\infty t\,e^{-st}\,dt\) (usando la antiderivada por partes del [capítulo 4](/curso/calculo/4)):

\[
\int_0^\infty t\,e^{-st}\,dt = \lim_{b \to \infty} \left[-e^{-st}\left(\frac{t}{s} + \frac{1}{s^2}\right)\right]_0^b = \lim_{b \to \infty} \left(\frac{1}{s^2} - \frac{b}{s e^{sb}} - \frac{1}{s^2 e^{sb}}\right)
\]

Por L'Hôpital (con \(s > 0\)), \(\lim_{b\to\infty} \frac{b}{e^{sb}} = \lim_{b\to\infty} \frac{1}{s e^{sb}} = 0\). Luego:

![Región de convergencia Re(s) > a de la integral de Laplace ∫₀^∞ e^(-st) f(t) dt para funciones de orden exponencial](/content/figures/math-editorial/calc-m5-convergencia-laplace.svg)

#### Ejemplos

\[
\boxed{\,\int_0^\infty t\,e^{-st}\,dt = \frac{1}{s^2} \qquad (s > 0)\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-5-3
pregunta: ¿Cuánto vale \(\int_0^\infty t\,e^{-4t}\,dt\)?
respuesta: 0,0625
tolerancia: 1%
pista: Es la fórmula \(1/s^2\) con un valor concreto de \(s\).
solucion: \(1/4^2=0{,}0625\).
paso: Es la fórmula \(1/s^2\) con un valor concreto de \(s\).
paso: \(1/4^2=0{,}0625\).
```

### Tema 4: Sucesiones, series y la serie geométrica · Aplicación · 25 min

#### Explicación

> 📖 Larson 9.1 y 9.2 (PDF 614–631). Estudia los **Ejemplos 9.1.1–9.1.5** (sucesiones) y **9.2.1–9.2.4** (series y serie geométrica).

**Fundamento teórico:** Una *sucesión* es una lista ordenada \(a_n\), mientras que una *serie* es la suma acumulada de sus términos \(S = \sum a_n\). Que \(a_n \to 0\) es necesario pero **no suficiente** para que la serie converja (ejemplo clásico: la serie armónica \(\sum 1/n\) diverge). En la serie geométrica \(\sum ar^n\), converge a \(\frac{a}{1-r}\) si y solo si \(|r| < 1\).

**Problema de apertura**
¿Cómo calcula una computadora \(\operatorname{sen}(0.1)\) o demuestra que \(e^{j\theta} = \cos\theta + j\operatorname{sen}\theta\) usando solo sumas y potencias?

Una **serie geométrica** suma potencias sucesivas de una razón \(r\): \(S_n = a + ar + ar^2 + \dots + ar^{n-1}\). Multiplicando por \(r\) y restando: \(S_n - r S_n = a(1 - r^n) \implies S_n = \frac{a(1 - r^n)}{1 - r}\). Si \(\lvert r\rvert < 1\), \(r^n \to 0\) cuando \(n \to \infty\):

![Suma parcial de la serie geométrica Σ a r^n convergiendo a a/(1-r) cuando |r| < 1](/content/figures/math-editorial/calc-m5-serie-geometrica.svg)

#### Ejemplos

\[
\boxed{\,\sum_{k=0}^\infty a\,r^k = \frac{a}{1 - r} \qquad (\lvert r\rvert < 1)\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-5-4
pregunta: Suma la serie \(5+1+0{,}2+0{,}04+\dots\)
respuesta: 6,25
tolerancia: 1%
pista: Identifica el primer término \(a\) y la razón \(r\).
solucion: \(a=5\), \(r=0{,}2\): \(5/(1-0{,}2)=6{,}25\).
paso: Identifica el primer término \(a\) y la razón \(r\).
paso: \(a=5\), \(r=0{,}2\): \(5/(1-0{,}2)=6{,}25\).
```

### Tema 5: Criterio de la razón · Aplicación · 20 min

#### Explicación

> 📖 Larson 9.6 (PDF 659–661). Estudia los **Ejemplos 9.6.1–9.6.3**.

**Fundamento teórico:** El criterio de la razón compara términos consecutivos mediante \(L = \lim_{n\to\infty}|a_{n+1}/a_n|\) para ver si la serie se comporta asintóticamente como una geométrica de razón \(L\). Si \(L<1\) converge absolutamente; si \(L>1\) diverge; si \(L=1\) el criterio no decide y debes usar otro método (integral o comparación).

![Criterio de la razón de D’Alembert L = lim |a_(n+1)/a_n| para decidir convergencia absoluta y hallar radio de convergencia](/content/figures/math-editorial/calc-m5-criterio-razon.svg)

#### Ejemplos

Si en una serie \(\sum a_k\) el cociente \(\lim_{k\to\infty}\left\lvert\frac{a_{k+1}}{a_k}\right\rvert = L < 1\), la serie converge absolutamente. Con este criterio todas las series de Taylor de \(e^x, \operatorname{sen} x, \cos x\) convergen para todo \(x \in \mathbb{R}\).

#### Comprueba que funciona

```practica
id: ap-calculo-5-5
pregunta: Para \(\sum_{k=1}^\infty \dfrac{k}{3^k}\), ¿cuánto vale el límite \(L\) del criterio de la razón?
respuesta: 0,3333
tolerancia: 1%
pista: Divide \(a_{k+1}\) entre \(a_k\) y haz \(k\to\infty\).
solucion: \(a_{k+1}/a_k=\dfrac{k+1}{3k}\to 1/3<1\): la serie converge.
paso: Divide \(a_{k+1}\) entre \(a_k\) y haz \(k\to\infty\).
paso: \(a_{k+1}/a_k=\dfrac{k+1}{3k}\to 1/3<1\): la serie converge.
```

### Tema 6: Polinomios y series de Taylor y Maclaurin deducidos · Aplicación · 35 min

#### Explicación

> 📖 Larson 9.7 (PDF 668–675). Estudia los **Ejemplos 9.7.1–9.7.5** (polinomios de Taylor y Maclaurin).

**Fundamento teórico:** Para dominar **Polinomios y series de Taylor y Maclaurin deducidos**, identifica primero qué hipótesis matemáticas exige el teorema o método, qué magnitud física o geométrica representa cada símbolo y en qué casos límite pierde validez. Comprobar unidades, signos y casos extremos mentalmente antes de operar reduce la mayoría de errores en problemas avanzados.

**De dónde sale \(a_k = \dfrac{f^{(k)}(0)}{k!}\)**
Queremos representar una función suave como un polinomio infinito alrededor de \(x = 0\):

\[
f(x) = c_0 + c_1 x + c_2 x^2 + c_3 x^3 + \dots + c_k x^k + \dots
\]

Al evaluar en \(x = 0\), solo sobrevive \(c_0 = f(0)\). Derivamos término a término y volvemos a evaluar en \(x = 0\):
- \(f'(0) = 1\cdot c_1 \implies c_1 = f'(0)\).
- \(f''(0) = 2\cdot 1\,c_2 \implies c_2 = \frac{f''(0)}{2!}\).
- En general, al derivar \(k\) veces el término \(c_k x^k\) baja \(k(k-1)\cdots 1 = k!\), de modo que \(f^{(k)}(0) = k!\,c_k\):

\[
\boxed{\,f(x) = \sum_{k=0}^\infty \frac{f^{(k)}(x_0)}{k!}(x - x_0)^k\,}
\]

#### Ejemplos

![Aproximación de sen(x) mediante polinomios de Taylor](/content/figures/calculo/m10-taylor-seno.svg)

**Ejemplo resuelto.** Aproxima \(e^{0{,}5}\) con los cuatro primeros términos.

1. Todas las derivadas de \(e^x\) son \(e^x\), y en 0 valen 1.
2. El polinomio queda \(1 + x + \dfrac{x^2}{2} + \dfrac{x^3}{6}\).
3. Con \(x = 0{,}5\): \(1 + 0{,}5 + 0{,}125 + 0{,}0208 = 1{,}6458\).

La calculadora da \(1{,}6487\). El error es de 3 milésimas, y baja si agregas más términos.

#### Comprueba que funciona

```practica
id: ap-calculo-5-6
pregunta: Aproxima \(\ln(1{,}2)\) con el polinomio de Maclaurin de grado 2 de \(\ln(1+x)\).
respuesta: 0,18
tolerancia: 1%
pista: El polinomio es \(x-x^2/2\).
solucion: \(0{,}2-0{,}02=0{,}18\). El valor real es 0,1823.
paso: El polinomio es \(x-x^2/2\).
paso: \(0{,}2-0{,}02=0{,}18\). El valor real es 0,1823.
```

### Tema 7: Series de e^x, sen x, cos x y demostración de la fórmula de Euler · Aplicación · 35 min

#### Explicación

![Polinomios de Taylor T1 y T3 aproximando sen(x)](/content/figures/math-editorial/calc-serie-taylor.svg)

Observa cómo `T_3(x)` sigue a `sen(x)` en un rango mucho más amplio que la aproximación lineal `T_1(x) = x`.

> 📖 Larson 9.10 (PDF 696–704). Estudia los **Ejemplos 9.10.1–9.10.3**, y la lista de series de potencias de funciones elementales al final de la sección. La fórmula de Euler no está en Larson: la demuestras aquí.

Calculando las derivadas sucesivas en \(x_0 = 0\) (para \(e^x\) todas valen \(1\); para \(\operatorname{sen} x\) alternan \(0, 1, 0, -1\); para \(\cos x\) alternan \(1, 0, -1, 0\)):

\[
\begin{aligned}
e^x &= 1 + x + \frac{x^2}{2!} + \frac{x^3}{3!} + \frac{x^4}{4!} + \frac{x^5}{5!} + \dots \\
\cos x &= 1 - \frac{x^2}{2!} + \frac{x^4}{4!} - \dots \\
\operatorname{sen} x &= x - \frac{x^3}{3!} + \frac{x^5}{5!} - \dots
\end{aligned}
\]

**Demostración de la fórmula de Euler**
Sustituimos \(x = j\theta\) en la serie de \(e^x\), recordando que \(j^2 = -1\), \(j^3 = -j\), \(j^4 = 1\), \(j^5 = j\):

#### Ejemplos

\[
\begin{aligned}
e^{j\theta} &= 1 + j\theta + \frac{(j\theta)^2}{2!} + \frac{(j\theta)^3}{3!} + \frac{(j\theta)^4}{4!} + \frac{(j\theta)^5}{5!} + \dots \\
&= \left(1 - \frac{\theta^2}{2!} + \frac{\theta^4}{4!} - \dots\right) + j\left(\theta - \frac{\theta^3}{3!} + \frac{\theta^5}{5!} - \dots\right) \\
&= \boxed{\,\cos\theta + j\operatorname{sen}\theta\,}
\end{aligned}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-5-7
pregunta: ¿Cuál es la parte real de \(e^{j\pi/3}\)?
respuesta: 0,5
tolerancia: 1%
pista: Aplica la fórmula de Euler.
solucion: \(e^{j\pi/3}=\cos 60^\circ+j\operatorname{sen}60^\circ\), y la parte real es 0,5.
paso: Aplica la fórmula de Euler.
paso: \(e^{j\pi/3}=\cos 60^\circ+j\operatorname{sen}60^\circ\), y la parte real es 0,5.
```

## Taller 5: Transformadas de Laplace desde la definición y el ángulo pequeño

> **Qué vas a resolver:** calcular cuatro transformadas de Laplace con su definición (una integral impropia), medir el error de aproximar \(\operatorname{sen}x\) por \(x\), que es la base de linealizar un péndulo, y comprobar la fórmula de Euler sumando su serie de Taylor.
> **Tiempo:** 60 min · **Probado con:** Python 3 y SymPy. Las salidas son reales.

[Laboratorio interactivo: polinomios de Taylor (Pestaña 5)](/visuals/temas/ingenieria/calculo-lab.html#taylor)

### Paso 0. La definición

\[
\mathcal{L}\{f(t)\} = F(s) = \int_0^\infty f(t)\,e^{-st}\,dt
\]

Es una integral impropia: solo converge si \(e^{-st}\) apaga a \(f(t)\) lo bastante rápido (por eso se pide \(s\) positivo y suficientemente grande).

### Paso 1. Dos transformadas a mano

- \(f(t) = 1\): \(\int_0^\infty e^{-st}dt = \left[-\frac{1}{s}e^{-st}\right]_0^\infty = 0 - \left(-\frac{1}{s}\right) = \frac{1}{s}\).
- \(f(t) = e^{-at}\): \(\int_0^\infty e^{-(s + a)t}dt = \frac{1}{s + a}\).

Compara con el Taller 4: \(\frac{2}{s + 1}\) era la transformada de \(2e^{-t}\). Ya tienes las dos piezas de la tabla de Laplace que más se usan.

### Paso 2. El error del ángulo pequeño (a mano)

La serie de Taylor del seno es \(\operatorname{sen}x = x - \frac{x^3}{6} + \frac{x^5}{120} - \dots\). Para ángulos pequeños, \(\operatorname{sen}x \approx x\). Con \(15° = 0{,}2618\ \text{rad}\): \(\operatorname{sen}15° = 0{,}2588\). El error relativo es \(\frac{0{,}2618 - 0{,}2588}{0{,}2588} \approx 1{,}2\,\%\).

### Paso 3. Comprueba con SymPy

**Archivo:** `taller5.py`

```python
import math
import sympy as sp

t = sp.symbols("t", positive=True)
s, a = sp.symbols("s a", positive=True)
for nombre, f in [("1", sp.Integer(1)), ("e^(-a t)", sp.exp(-a * t)), ("t", t), ("sen(2t)", sp.sin(2 * t))]:
    F = sp.integrate(f * sp.exp(-s * t), (t, 0, sp.oo), conds="none")
    print(f"1) L{{{nombre}}} =", sp.simplify(F))

print("2) sen(x) ≈ x  y  sen(x) ≈ x - x³/6")
for g in [5, 15, 30, 45]:
    x = math.radians(g)
    e1 = abs(math.sin(x) - x) / math.sin(x) * 100
    e3 = abs(math.sin(x) - (x - x**3 / 6)) / math.sin(x) * 100
    print(f"   {g:>2}°: sen = {math.sin(x):.5f}  error con x: {e1:.3f} %  error con x - x³/6: {e3:.5f} %")

x = sp.symbols("x")
print("3) Taylor de e^x hasta x^5:", sp.series(sp.exp(x), x, 0, 6))
suma = sum((1j * math.pi) ** n / math.factorial(n) for n in range(30))
print(f"4) Σ (jπ)^n/n! con 30 términos = {suma.real:.6f} {suma.imag:+.1e}j   (e^(jπ) = -1)")
```

```bash
python3 taller5.py
```

**Salida real:**
```text
1) L{1} = 1/s
1) L{e^(-a t)} = 1/(a + s)
1) L{t} = s**(-2)
1) L{sen(2t)} = 2/(s**2 + 4)
2) sen(x) ≈ x  y  sen(x) ≈ x - x³/6
    5°: sen = 0.08716  error con x: 0.127 %  error con x - x³/6: 0.00005 %
   15°: sen = 0.25882  error con x: 1.152 %  error con x - x³/6: 0.00395 %
   30°: sen = 0.50000  error con x: 4.720 %  error con x - x³/6: 0.06516 %
   45°: sen = 0.70711  error con x: 11.072 %  error con x - x³/6: 0.34707 %
3) Taylor de e^x hasta x^5: 1 + x + x**2/2 + x**3/6 + x**4/24 + x**5/120 + O(x**6)
4) Σ (jπ)^n/n! con 30 términos = -1.000000 +3.5e-16j   (e^(jπ) = -1)
```

| Resultado | Lectura |
|---|---|
| \(\mathcal{L}\{t\} = \frac{1}{s^2}\), \(\mathcal{L}\{\operatorname{sen}2t\} = \frac{2}{s^2 + 4}\) | salen por partes; las verás en la tabla de Señales y Control |
| error de \(x\) en 15° ≈ 1,2 % | por eso un péndulo se linealiza bien hasta unos 15° |
| error de \(x - \frac{x^3}{6}\) en 45° ≈ 0,35 % | un término más de Taylor extiende mucho el rango |
| \(\sum\frac{(j\pi)^n}{n!} = -1\) | la fórmula de Euler \(e^{j\pi} = -1\), demostrada sumando la serie |

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(\mathcal{L}\{1\} = -\frac{1}{s}\) | Evaluaste «abajo menos arriba» | Es \(F(\infty) - F(0) = 0 - (-\frac{1}{s})\). |
| SymPy devuelve un `Piecewise` | No declaraste \(s\) positivo | `sp.symbols("s", positive=True)` o `conds="none"`. |
| El error de 45° te da negativo | Restaste al revés | Usa el valor absoluto, como en el script. |

### Retos para afianzar

1. Calcula a mano \(\mathcal{L}\{te^{-at}\}\) y compruébalo con SymPy.
2. ¿Hasta qué ángulo el error de \(\operatorname{sen}x \approx x\) es menor del 1 %? Búscalo modificando el script.
3. Escribe la serie de \(\cos x\) hasta \(x^4\) y compruébala con `sp.series`.

<details>
<summary>Ver las respuestas</summary>

1. Por partes, con \(u = t\): el término de los extremos se anula y queda \(\frac{1}{s+a}\int_0^\infty e^{-(s+a)t}dt = \frac{1}{(s+a)^2}\).
2. Hasta unos **14°** (13,99°). Es el origen de la regla práctica de «ángulos pequeños, hasta 15°».
3. \(\cos x = 1-\frac{x^2}{2}+\frac{x^4}{24}\). Solo potencias pares, porque el coseno es simétrico. Con `sp.series(sp.cos(x), x, 0, 6)` ves lo mismo.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**

Calcula \(\int_0^\infty 6 e^{-3t}\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\lim_{b\to\infty} \bigl[-2e^{-3t}\bigr]_0^b = 0 - (-2) = \mathbf{2}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Determina si \(\int_1^\infty \dfrac{1}{x^2}\,dx\) y \(\int_1^\infty \dfrac{1}{x}\,dx\) convergen o divergen.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** - \(\int_1^\infty x^{-2}dx = \lim_{b\to\infty}(1 - 1/b) = \mathbf{1}\) (**converge**).
- \(\int_1^\infty x^{-1}dx = \lim_{b\to\infty}(\ln b - 0) = \infty\) (**diverge**).

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

Calcula \(\int_0^4 \dfrac{1}{\sqrt{x}}\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\lim_{a\to 0^+} \bigl[2\sqrt{x}\bigr]_a^4 = 2(2) - 0 = \mathbf{4}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

Calcula \(\int_0^\infty e^{-at} e^{-st}\,dt\) indicando para qué valores de \(s\) converge.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Sumando exponentes: \(\int_0^\infty e^{-(s+a)t}\,dt\). Converge si \(s + a > 0 \iff s > -a\), y vale \(\mathbf{\frac{1}{s + a}}\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

Calcula \(\int_{-\infty}^{\infty} \dfrac{1}{1 + x^2}\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Por simetría, \(2\lim_{b\to\infty}[\arctan x]_0^b = 2(\frac{\pi}{2}) = \mathbf{\pi}\).

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

Calcula \(\int_0^\infty x e^{-x^2}\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(u = x^2\): \(\lim_{b\to\infty} \bigl[-\frac{1}{2}e^{-x^2}\bigr]_0^b = \mathbf{\frac{1}{2}}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

Usa la fórmula cíclica del capítulo 4 para calcular \(\int_0^\infty e^{-st}\cos(\omega t)\,dt\) (\(s > 0\)).

<details>
<summary>Ver solución paso a paso</summary>

\[\lim_{b\to\infty}\left[\frac{e^{-st}(-s\cos\omega t + \omega\operatorname{sen}\omega t)}{s^2 + \omega^2}\right]_0^b = 0 - \left(\frac{-s}{s^2 + \omega^2}\right) = \mathbf{\frac{s}{s^2 + \omega^2}}\]

</details>

**Práctica guiada (predice antes de desplegar)**
Predice qué pasa cuando \(s = -1\) en \(\int_0^b e^{-(-1)t}\,dt = \int_0^b e^t\,dt\) al crecer \(b\).

<details>
<summary>Comprobar predicción</summary>

Diverge a \(\infty\); requiere \(\mathbf{s > 0}\).

</details>

**Detecta el error**

Un compañero evaluó \(\int_{-1}^1 \frac{1}{x^2}\,dx = [-1/x]_{-1}^1 = -2\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

La función es siempre positiva: un resultado negativo es imposible. En \(x = 0\) hay una asíntota dentro del intervalo, así que se parte en dos: \(\int_a^1 \frac{dx}{x^2} = \frac1a-1\), que crece sin límite cuando \(a\to0\). La integral **diverge**.

</details>

**Ejercicio 8 (Nivel 1 · Básico)**

Calcula la suma exacta de \(\sum_{k=0}^\infty 3\left(\frac{1}{4}\right)^k\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(a = 3\) y \(r = 1/4\): \(S = \frac{3}{1 - 1/4} = \mathbf{4}\).

</details>

**Ejercicio 9 (Nivel 1 · Básico)**

Escribe los cuatro primeros términos de la serie de Maclaurin de \(e^{-2x}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Sustituyendo \(-2x\) en \(e^u\): \(\mathbf{1 - 2x + 2x^2 - \frac{4}{3}x^3 + \dots}\).

</details>

**Ejercicio 10 (Nivel 1 · Básico)**

Usa \(\cos x \approx 1 - x^2/2\) para aproximar \(\cos(0.1)\) y compara con el error.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(1 - 0.01/2 = \mathbf{0.995}\) (valor real \(0.995004\); error menor que \(5\times 10^{-6}\)).

</details>

**Ejercicio 11 (Nivel 2 · Intermedio)**

A partir de la serie geométrica \(\frac{1}{1 - u} = \sum_{k=0}^\infty u^k\), halla la serie de \(\frac{1}{1 + x^2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(u = -x^2\): \(\mathbf{1 - x^2 + x^4 - x^6 + \dots}\) para \(\lvert x\rvert < 1\).

</details>

**Ejercicio 12 (Nivel 2 · Intermedio)**

Halla los 3 primeros términos de Taylor de \(f(x) = \ln x\) alrededor de \(x_0 = 1\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(f(1)=0,\; f'(1)=1,\; f''(1)=-1 \implies \mathbf{(x-1) - \frac{1}{2}(x-1)^2 + \dots}\).

</details>

**Ejercicio 13 (Nivel 2 · Intermedio)**

Usa series de Maclaurin para calcular \(\lim_{x \to 0} \dfrac{\operatorname{sen} x - x}{x^3}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\lim_{x\to 0}\frac{(x - x^3/6 + \dots) - x}{x^3} = \mathbf{-\frac{1}{6}}\]

</details>

**Ejercicio 14 (Nivel 3 · Examen)**

Expande \(e^{-Ts}\) hasta orden 2 y compárala con la fracción \(\frac{1 - Ts/2}{1 + Ts/2}\) hasta orden 2.

<details>
<summary>Ver solución paso a paso</summary>

\(e^{-Ts} = 1 - Ts + \frac{1}{2}T^2 s^2 - \dots\). Por otro lado, \(\frac{1 - Ts/2}{1 + Ts/2} = (1 - \frac{Ts}{2})(1 - \frac{Ts}{2} + \frac{T^2s^2}{4} - \dots) = 1 - Ts + \frac{1}{2}T^2s^2 - \dots\): ¡coinciden hasta segundo orden!

</details>

**Práctica guiada (predice antes de desplegar)**
Predice el valor de la serie geométrica \(1 + \frac{1}{2} + \frac{1}{4} + \frac{1}{8} + \dots\).

<details>
<summary>Comprobar predicción</summary>

\(\frac{1}{1 - 1/2} = \mathbf{2}\).

</details>

**Detecta el error**

Un compañero aplicó \(\sum_{k=0}^{\infty} r^k = \frac{1}{1-r}\) con \(r = 2\) y obtuvo \(-1\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

La suma es \(1+2+4+8+\dots\), que crece sin parar. La suma de los primeros \(n\) términos es \(\frac{1-r^n}{1-r}\), y solo si \(\lvert r\rvert<1\) el término \(r^n\) desaparece. Con \(r = \frac12\) sí: da \(2\).

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(\int_0^\infty e^{-st}\,dt = \frac{1}{s}\) (\(s>0\)) | Convergencia exponencial | Tema 3 |
| \(\sum_{k=0}^\infty a r^k = \frac{a}{1-r}\) | Suma geométrica (\(\lvert r\rvert < 1\)) | Tema 4 |
| \(e^{j\theta} = \cos\theta + j\operatorname{sen}\theta\) | Fórmula de Euler demostrada | Tema 7 |

## Bibliografía

- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 7.8.
- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 11.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 8.8 Integrales impropias | 605 | 1–18 identificar · 19–54 converge o diverge · 103–110 transformada de Laplace | 19–53 impares y 103–109 | 804 |
| 9.1 Sucesiones | 622 | 1–14 términos · 35–40 límites · 73–86 término general | 1–13 y 35–39 impares | 805 |
| 9.2 Series y convergencia | 632 | 9–30 divergencia y convergencia · 37–52 suma de series geométricas | 9–29 y 37–51 impares | 806 |
| 9.6 Criterio del cociente | 665 | 13–34 criterio del cociente | 13–33 impares | 809 |
| 9.7 Polinomios de Taylor | 676 | 13–24 Maclaurin · 25–30 Taylor · 45–48 error | 13–29 impares | 809 |
| 9.10 Series de Taylor y Maclaurin | 705 | 1–12 por definición · 27–44 Maclaurin a partir de las básicas | 1–11 y 27–43 impares | 812 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: impropia
pregunta: Calcula \(\displaystyle\int_1^\infty \frac{1}{x^2}\,dx\).
respuesta: 1
unidad: 
tolerancia: 1%
pista: Antiderivada \(-1/x\), evaluada de 1 a \(\infty\).
solucion: \(0-(-1)=1\): converge.
paso: \(0-(-1)=1\): converge.
```

```practica
id: geometrica
pregunta: Suma la serie \(\displaystyle\sum_{n=0}^{\infty}\left(\tfrac12\right)^n\).
respuesta: 2
unidad: 
tolerancia: 1%
pista: Serie geométrica con \(r=1/2\): suma \(=1/(1-r)\).
solucion: \(1/(1-\tfrac12)=1/\tfrac12=2\).
paso: \(1/(1-\tfrac12)=1/\tfrac12=2\).
```
