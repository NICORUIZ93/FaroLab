# Módulo 0: Límites y continuidad

> 📖 **Tus libros de texto:** Larson, *Cálculo 1 de una variable* y *Cálculo 2 de varias variables* (9.ª ed.), y para ecuaciones diferenciales Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), en tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba). Las páginas son las del **visor de PDF**. En *Cálculo 1* la página del PDF es la del índice + 18 y las soluciones de los impares empiezan en la **737**; los pares están resueltos en el *solucionario pares* de la misma carpeta. En *Cálculo 2* las soluciones de los impares empiezan en la **475**, y en Zill EDO, en la **403**.

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No re-enseña complejos (`matematicas-base`), álgebra lineal matricial (`algebra-lineal`) ni Transformada de Laplace (`senales-sistemas`).

El límite es la herramienta que permite hablar de «instantáneo» y de «infinito» sin contradicciones: la corriente justo al cerrar un interruptor, la tensión final de un condensador tras mucho tiempo. En este capítulo aprendes a calcular límites, a reconocer cuándo una función es continua y los dos límites notables que sostienen todo el curso. Cierra con el **Taller 0**: comprobar numéricamente esos límites y analizar el instante de conmutación de un circuito RC.

**Necesitas:** Matemáticas Base completo, sobre todo factorización ([capítulo 2](/curso/matematicas-base/2)), funciones y exponenciales ([capítulo 6](/curso/matematicas-base/6)).

**Sigues con:** [Módulo 1: La derivada y sus reglas](/curso/calculo/1).

**Al terminar podrás:**
- Explicar qué significa \(\lim_{x \to a} f(x) = L\) aunque \(f(a)\) no exista.
- Evaluar límites laterales y detectar cuándo un límite no existe.
- Resolver indeterminaciones \(0/0\) mediante factorización y racionalización.
- Calcular límites al infinito y determinar asíntotas horizontales.
- Verificar las tres condiciones de continuidad en un punto y clasificar discontinuidades.
- Aplicar el Teorema del Valor Intermedio para garantizar existencia de raíces.
- Demostrar geométricamente \(\lim_{x\to 0} \frac{\operatorname{sen} x}{x} = 1\) y resolver límites trigonométricos (incluida la captura real).

> 📖 **Lee en tu libro:** Larson, *Cálculo 1* (9.ª ed.), capítulo 1 completo (PDF 60–110), la sección 3.5 (PDF 216–226) y el límite del número e en 5.5 (PDF 384).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#py)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso es sobre todo de **papel y lápiz** con calculadora; cuando aparezca código, es **Python**: lo escribes en VS Code en archivos `.py` y lo ejecutas con `python3 archivo.py`.

## Aprende construyendo

### Tema 1: Del problema de la velocidad instantánea al límite · Fundamentos · 25 min

> 📖 Larson 1.1 (PDF 60–65): una mirada previa al cálculo, con el problema de la recta tangente y el del área.

#### Explicación

El problema de fondo: ¿cómo calculas la velocidad exacta en un instante \(t = 2\) si \(s(t) = t^2\) y al dividir \(\Delta s / \Delta t\) con \(\Delta t = 0\) te da \(0/0\)?

La velocidad promedio entre \(t = 2\) y \(t = 2 + h\) es \(\frac{(2+h)^2 - 4}{h} = 4 + h\). No podemos sustituir \(h = 0\) directamente porque aparece \(0/0\); en cambio, observamos a qué valor se acerca \(4 + h\) cuando \(h\) se aproxima tanto como queramos a \(0\) sin ser cero. Ese valor al que tiende la salida se llama **límite**.

![Límite en x = 2 aunque exista un hueco](/content/figures/calculo/m00-limite-hueco.svg)

#### Ejemplos

Halla la velocidad instantánea en \(t=2\) para \(s(t)=t^2\).

```pasos
titulo: Velocidad instantánea como límite
paso: La velocidad promedio en \([2,\,2+h]\) es \(\frac{(2+h)^2-4}{h}\).
paso: Simplifica el numerador a \(4h+h^2\), así que el cociente es \(4+h\).
paso: Al hacer \(h\to 0\), la velocidad instantánea es \(4\,\text{m/s}\).
```

#### Comprueba que funciona

El límite da \(4\,\text{m/s}\) aunque en \(h=0\) la expresión era \(0/0\): ese es el poder del límite. Verás que coincide con derivar \(s(t)=t^2\) (da \(2t\), y \(2\cdot 2=4\)).

### Tema 2: Límites por tabla y por gráfica; límites laterales · Fundamentos · 30 min

> 📖 Larson 1.2 (PDF 66–76). Estudia los **Ejemplos 1.2.1–1.2.5** (límites por tabla y casos en que el límite no existe). La definición ε-δ (Ejemplos 1.2.6–1.2.8) es opcional en la primera lectura.

#### Explicación

El límite \(\lim_{x\to a} f(x) = L\) describe el valor al que se acerca la *salida* \(f(x)\) cuando la *entrada* \(x\) se aproxima a \(a\) desde ambos lados, sin importar si \(f(a)\) está definida o vale algo distinto. Nos acercamos por la izquierda (\(x \to a^-\)) o por la derecha (\(x \to a^+\)). El límite bilateral existe si y solo si ambos límites laterales existen y coinciden:

\[
\boxed{\,\lim_{x \to a} f(x) = L \iff \lim_{x \to a^-} f(x) = L \;\text{ y }\; \lim_{x \to a^+} f(x) = L\,}
\]

![Gráfica de límites laterales por izquierda y por derecha: coincidencia en L frente a salto donde el límite no existe](/content/figures/math-editorial/calc-m0-limites-laterales.svg)

#### Ejemplos

Estudia \(\lim_{x\to 0}\frac{|x|}{x}\) con límites laterales.

```pasos
titulo: Un límite que no existe por salto
paso: Por la derecha (\(x>0\)), \(\frac{|x|}{x}=\frac{x}{x}=1\).
paso: Por la izquierda (\(x<0\)), \(\frac{|x|}{x}=\frac{-x}{x}=-1\).
paso: Los laterales son \(1\) y \(-1\): no coinciden, así que el límite no existe.
```

#### Comprueba que funciona

Como los dos laterales difieren (\(1\neq -1\)), hay un salto en \(x=0\) y el límite bilateral no existe. La regla «existe si y solo si coinciden» lo decide de inmediato.

### Tema 3: Leyes de los límites y cálculo algebraico (indeterminación 0/0) · Aplicación · 40 min

> 📖 Larson 1.3 (PDF 77–84). Estudia los **Ejemplos 1.3.1–1.3.8**; los **1.3.7** (cancelación) y **1.3.8** (racionalización) son las dos técnicas para 0/0.

#### Explicación

El límite respeta sumas, productos y cocientes (si el denominador no tiende a cero). Cuando al sustituir \(x = a\) obtenemos \(\frac{0}{0}\), significa que numerador y denominador comparten el factor \((x - a)\) y se anulan en \(a\); para eliminarlo, **factorizamos** o **racionalizamos** (multiplicando por el conjugado).

![Estrategias algebraicas para levantar la indeterminación 0/0: factorizar, racionalizar con conjugado y simplificar fracciones](/content/figures/math-editorial/calc-m0-indeterminacion-0-0.svg)

#### Ejemplos

Calcula \(L = \lim_{x \to 4} \dfrac{\sqrt{x} - 2}{x - 4}\). Al evaluar \(x = 4\) resulta \(0/0\); multiplicamos por el conjugado \(\sqrt{x} + 2\) aprovechando \((a-b)(a+b) = a^2 - b^2\):

\[
\begin{aligned}
L &= \lim_{x \to 4} \frac{(\sqrt{x} - 2)(\sqrt{x} + 2)}{(x - 4)(\sqrt{x} + 2)} \\
  &= \lim_{x \to 4} \frac{x - 4}{(x - 4)(\sqrt{x} + 2)} && \text{(cancelamos } x - 4 \text{ porque } x \neq 4\text{)} \\
  &= \lim_{x \to 4} \frac{1}{\sqrt{x} + 2} = \frac{1}{\sqrt{4} + 2} = \mathbf{\frac{1}{4}}
\end{aligned}
\]

#### Comprueba que funciona

Con \(x = 4{,}001\), \(\frac{\sqrt{4{,}001}-2}{0{,}001} \approx 0{,}24998 \approx 0{,}25\): el valor numérico confirma el \(1/4\) exacto.

### Tema 4: Límites al infinito y asíntotas · Aplicación · 30 min

> 📖 Larson 3.5 (PDF 216–222) y 1.5 (PDF 101–106). Estudia los **Ejemplos 3.5.1–3.5.4** (límites al infinito y asíntotas horizontales) y **1.5.2–1.5.3** (asíntotas verticales).

#### Explicación

![Asíntota vertical en x=1 y horizontal en y=2](/content/figures/math-editorial/calc-asintotas-continuidad.svg)

Observa cómo la curva se pega a `y = 2` en los extremos y se dispara a infinito al acercarse a `x = 1`.

Un límite al infinito \(\lim_{x\to\pm\infty} f(x) = L\) responde qué altura estabiliza la gráfica cuando te alejas indefinidamente en el eje horizontal. En funciones racionales \(P(x)/Q(x)\), el término de mayor grado domina cuando \(|x|\) es enorme. Como cualquier fracción \(\frac{c}{x^k}\) (con \(k > 0\)) tiende a \(0\), dividir numerador y denominador entre la mayor potencia de \(x\) del denominador evalúa el cociente al instante y revela asíntotas horizontales.

#### Ejemplos

Calcula \(\lim_{x \to \infty} \dfrac{3x^2 - 5x + 1}{2x^2 + 7}\) dividiendo entre \(x^2\):

\[
\begin{aligned}
\lim_{x \to \infty} \frac{3 - \frac{5}{x} + \frac{1}{x^2}}{2 + \frac{7}{x^2}} &= \frac{3 - 0 + 0}{2 + 0} = \mathbf{\frac{3}{2}}
\end{aligned}
\]

#### Comprueba que funciona

El resultado \(3/2\) es el cociente de los coeficientes de mayor grado (\(3\) y \(2\)): cuando numerador y denominador tienen el mismo grado, la asíntota horizontal es siempre esa razón.

### Tema 5: Definición de continuidad y tipos de discontinuidad · Aplicación · 25 min

> 📖 Larson 1.4 (PDF 88–95). Estudia los **Ejemplos 1.4.1–1.4.4** (continuidad, límites laterales y la función parte entera).

#### Explicación

Una función \(f\) es **continua** en \(x = a\) si su gráfica no tiene saltos, huecos ni asíntotas verticales en \(a\). La continuidad exige tres condiciones simultáneas:

\[
\boxed{\,f(a) \text{ existe}, \qquad \lim_{x \to a} f(x) \text{ existe}, \qquad \lim_{x \to a} f(x) = f(a)\,}
\]

Si el límite existe pero difiere de \(f(a)\) (un hueco), la discontinuidad es **evitable**; si los límites laterales son distintos, es **de salto**; si tiende a \(\pm\infty\), es **infinita**.

![Tres tipos de discontinuidad: evitable (hueco), de salto (laterales distintos) e infinita (asíntota vertical)](/content/figures/math-editorial/calc-m0-tipos-discontinuidad.svg)

#### Ejemplos

Clasifica la discontinuidad de \(f(x)=\dfrac{x^2-1}{x-1}\) en \(x=1\).

```pasos
titulo: Discontinuidad evitable
paso: En \(x=1\), \(f(1)\) no existe (da \(0/0\)): falla la condición (1).
paso: Pero el límite sí existe: \(\frac{(x-1)(x+1)}{x-1}=x+1\to 2\).
paso: El límite existe aunque \(f(1)\) no: la discontinuidad es evitable (un hueco en \((1,2)\)).
```

#### Comprueba que funciona

Como el límite existe (\(=2\)) pero \(f(1)\) no está definida, el hueco se «rellena» definiendo \(f(1)=2\): por eso es evitable, no un salto ni una asíntota.

### Tema 6: Teorema del valor intermedio · Aplicación · 20 min

> 📖 Larson 1.4, final (PDF 95–96): teorema del valor intermedio. Estudia el **Ejemplo 1.4.8**.

#### Explicación

El Teorema del Valor Intermedio (TVI) garantiza que una función continua en un intervalo cerrado \([a,b]\) no puede saltar de una altura \(f(a)\) a otra \(f(b)\) sin atravesar **todos** los valores intermedios. Su aplicación más potente es el *Teorema de Bolzano*: si \(f\) es continua en \([a,b]\) y \(f(a)\) y \(f(b)\) tienen signos opuestos, la gráfica tiene que cruzar el eje \(x\) al menos una vez, así que existe algún \(c\in(a,b)\) con \(f(c)=0\).

![Teorema del valor intermedio (Bolzano): una función continua que cambia de signo entre a y b cruza obligatoriamente el eje x en algún c](/content/figures/math-editorial/calc-m0-valor-intermedio.svg)

#### Ejemplos

Demuestra que \(f(x)=x^3-x-1\) tiene una raíz en \([1,2]\).

```pasos
titulo: Existencia de raíz por Bolzano
paso: Evalúa en los extremos: \(f(1)=1-1-1=-1\) (negativo).
paso: Evalúa \(f(2)=8-2-1=5\) (positivo).
paso: Hay cambio de signo y \(f\) es continua, así que existe una raíz en \((1,2)\).
```

#### Comprueba que funciona

El TVI garantiza que la raíz **existe**, no dónde está exactamente. Es la base del método de bisección: partir el intervalo por la mitad y quedarte con el trozo que conserva el cambio de signo.

### Tema 7: El límite sen(x)/x = 1 demostrado geométricamente · Aplicación · 40 min

> 📖 Larson 1.3 (PDF 83–84): recuadro *Límites trigonométricos especiales* con su demostración geométrica. Estudia los **Ejemplos 1.3.9–1.3.10**.

#### Explicación

En el círculo unitario (radio \(1\)), para \(0 < x < \frac{\pi}{2}\) radianes, comparamos el área del triángulo interior, el sector circular de ángulo \(x\) y el triángulo exterior (ver figura):

![Teorema del sándwich en el círculo unitario](/content/figures/calculo/m01-sandwich-senx.svg)

\[
\begin{aligned}
\text{Área}(\triangle\text{ int.}) &< \text{Área}(\text{sector}) < \text{Área}(\triangle\text{ ext.}) \\
\frac{1}{2}(1)\operatorname{sen} x &< \frac{1}{2}(1)^2 x < \frac{1}{2}(1)\tan x && \text{(dividimos entre } \frac{1}{2}\operatorname{sen} x > 0\text{)} \\
1 &< \frac{x}{\operatorname{sen} x} < \frac{1}{\cos x} && \text{(invertimos las desigualdades)} \\
\cos x &< \frac{\operatorname{sen} x}{x} < 1
\end{aligned}
\]

Cuando \(x \to 0\), \(\cos x \to 1\). Al quedar atrapada entre \(1\) y \(1\), la razón central tiende a \(1\) (**en radianes**):

\[
\boxed{\,\lim_{x \to 0} \frac{\operatorname{sen} x}{x} = 1, \qquad \lim_{x \to 0} \frac{1 - \cos x}{x} = 0\,}
\]

(La segunda se deduce multiplicando por \(1 + \cos x\): \(\frac{1-\cos^2 x}{x(1+\cos x)} = \frac{\operatorname{sen} x}{x}\cdot\frac{\operatorname{sen} x}{1+\cos x} \to 1 \cdot 0 = 0\).)

#### Ejemplos

Calcula \(\lim_{x\to 1} \frac{\operatorname{sen}(x-1)}{2x^2 - 7x + 5}\) de la gráfica:

![Límite trigonométrico en x = 1](/content/figures/calculo/m01-limite-seno-cuadratica.svg)

Al sustituir \(x = 1\) obtenemos \(\frac{\operatorname{sen}(0)}{2 - 7 + 5} = \frac{0}{0}\). Factorizamos el denominador para aislar \((x - 1)\) y usar \(\lim_{u\to 0}\frac{\operatorname{sen} u}{u} = 1\) con \(u = x - 1\):

\[
\begin{aligned}
2x^2 - 7x + 5 &= (x - 1)(2x - 5) && \text{(factorización del denominador)} \\
\lim_{x \to 1} \frac{\operatorname{sen}(x - 1)}{2x^2 - 7x + 5} &= \lim_{x \to 1} \left(\frac{\operatorname{sen}(x - 1)}{x - 1} \cdot \frac{1}{2x - 5}\right) \\
&= 1 \cdot \frac{1}{2(1) - 5} = \mathbf{-\frac{1}{3}} && \text{(con } u = x - 1 \to 0\text{)}
\end{aligned}
\]

#### Comprueba que funciona

Para \(x = 1{,}001\), \(\frac{\operatorname{sen}(0{,}001)}{2(1{,}001)^2 - 7(1{,}001) + 5} = \frac{0{,}001}{-0{,}002998} \approx -0{,}3335 \approx -\frac{1}{3}\): el número confirma el límite exacto.

### Tema 8: El límite que define a e y límites exponenciales · Aplicación · 25 min

> 📖 Larson 5.5, Teorema 5.15 (PDF 384): un límite que involucra al número e. Estudia el **Ejemplo 5.5.6** (interés compuesto).

#### Explicación

La constante \(e = \lim_{n\to\infty}(1+1/n)^n \approx 2{,}71828\) surge al capitalizar un crecimiento de forma continua en lugar de hacerlo en pasos discretos. Cada incremento infinitesimal aporta una tasa proporcional al valor acumulado: es la base de toda dinámica exponencial. Del estudio numérico del [Capítulo 6 de Matemáticas Base](/curso/matematicas-base/6), el límite fundamental exponencial es:

\[
\boxed{\,\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^n = e, \qquad \lim_{h \to 0} (1 + h)^{1/h} = e, \qquad \lim_{x \to \infty} \left(1 + \frac{k}{x}\right)^x = e^k\,}
\]

![Convergencia de la sucesión (1 + 1/n)^n hacia la constante e ≈ 2.71828 al aumentar n](/content/figures/math-editorial/calc-m0-limite-numero-e.svg)

#### Ejemplos

Un capital crece al 100 % anual capitalizado de forma continua. ¿En qué factor se multiplica en un año?

```pasos
titulo: Interés compuesto continuo
paso: Con \(n\) capitalizaciones al año, el factor es \((1+1/n)^n\).
paso: Al capitalizar de forma continua, \(n\to\infty\) y el factor tiende a \(e\).
paso: El capital se multiplica por \(e\approx 2{,}718\) en un año.
```

#### Comprueba que funciona

Con \(n=1000\), \((1+1/1000)^{1000}\approx 2{,}7169\), ya muy cerca de \(e=2{,}71828\): a más capitalizaciones, más se acerca al límite continuo.

## Taller 0: Límites que se ven en un circuito

> **Qué vas a resolver:** comprobar con números los dos límites notables del capítulo, y analizar qué pasa en un circuito RC justo al cerrar el interruptor (\(t \to 0^+\)) y mucho tiempo después (\(t \to \infty\)). Primero razonas a mano; después Python lo confirma.
> **Tiempo:** 45 min · **Probado con:** Python 3, SymPy y NumPy. Las salidas son reales.

[Laboratorio interactivo: límites y continuidad (Pestaña 1)](/visuals/temas/ingenieria/calculo-lab.html#limite)

### Paso 0. Prepara Python

Este curso comprueba los resultados con **SymPy** (cálculo simbólico: derivadas, integrales y límites exactos), **NumPy** y **SciPy** (cálculo numérico y simulación).

| Sistema | Instalar |
|---|---|
| Windows (PowerShell) | `py -m pip install sympy numpy scipy` |
| macOS | `python3 -m pip install sympy numpy scipy` |
| Linux | `sudo apt install python3-sympy python3-numpy python3-scipy` |

Comprueba con `python3 -c "import sympy, scipy; print('listo')"` (en Windows, `py` en lugar de `python3`).

### Paso 1. Predice sin calcular

Antes de ejecutar nada, responde en tu cuaderno:

1. ¿A qué valor se acerca \(\frac{\operatorname{sen}x}{x}\) cuando \(x\) se acerca a 0? (Tema del límite notable).
2. ¿Y \(\left(1 + \frac{1}{n}\right)^n\) cuando \(n\) crece sin fin?
3. Un condensador se carga con \(v(t) = 12(1 - e^{-t/0{,}221})\). ¿A qué tensión llega «después de mucho tiempo»?
4. Su corriente es \(i(t) = \frac{12}{R}e^{-t/0{,}221}\) para \(t > 0\) y vale 0 antes de cerrar. ¿Es continua en \(t = 0\)?

### Paso 2. Razona los dos últimos a mano

- **\(t \to \infty\):** \(e^{-t/\tau} \to 0\) (una exponencial negativa se apaga), así que \(v \to 12(1 - 0) = 12\ \text{V}\). El condensador termina con la tensión de la fuente.
- **\(t \to 0^+\):** \(e^{0} = 1\), así que \(i \to \frac{12}{R}\). Pero por la izquierda (\(t < 0\)) la corriente era 0. Los límites laterales son distintos: **la corriente salta**, es discontinua en \(t = 0\). La **tensión** del condensador, en cambio, es continua (\(v(0) = 0\) por ambos lados): un condensador no permite saltos de tensión, y esa es una de las reglas más útiles de Circuitos.

### Paso 3. Compruébalo con Python

**Archivo:** `taller0.py`

```python
import math
import sympy as sp

print("1) sen(x)/x cuando x -> 0")
for x in [0.5, 0.1, 0.01, 0.001]:
    print(f"   x = {x:<6} sen(x)/x = {math.sin(x) / x:.8f}")

print("2) (1 + 1/n)^n cuando n -> infinito")
for n in [1, 10, 100, 1000, 100000]:
    print(f"   n = {n:<7} {(1 + 1 / n) ** n:.6f}")
print(f"   e        = {math.e:.6f}")

t, s, R = sp.symbols("t s R", positive=True)
tau = sp.Rational(221, 1000)
v = 12 * (1 - sp.exp(-t / tau))
i = 12 / R * sp.exp(-t / tau)
print("3) lim t->oo de v(t)       =", sp.limit(v, t, sp.oo))
print("   lim t->0+ de i(t)       =", sp.limit(i, t, 0, "+"))
print("4) lim s->1 (s^3-1)/(s^2-1) =", sp.limit((s**3 - 1) / (s**2 - 1), s, 1))
```

```bash
python3 taller0.py
```

**Salida real:**
```text
1) sen(x)/x cuando x -> 0
   x = 0.5    sen(x)/x = 0.95885108
   x = 0.1    sen(x)/x = 0.99833417
   x = 0.01   sen(x)/x = 0.99998333
   x = 0.001  sen(x)/x = 0.99999983
2) (1 + 1/n)^n cuando n -> infinito
   n = 1       2.000000
   n = 10      2.593742
   n = 100     2.704814
   n = 1000    2.716924
   n = 100000  2.718268
   e        = 2.718282
3) lim t->oo de v(t)       = 12
   lim t->0+ de i(t)       = 12/R
4) lim s->1 (s^3-1)/(s^2-1) = 3/2
```

| Lo que ves | Lo que confirma |
|---|---|
| \(\frac{\operatorname{sen}x}{x}\) se pega a 1 | el límite notable; con \(x = 0{,}1\) ya el error es 0,17 % |
| \(\left(1 + \frac{1}{n}\right)^n\) se acerca a \(e\) muy despacio | con \(n = 100\,000\) aún falta la quinta cifra |
| `sp.limit(..., t, 0, "+")` | el límite lateral por la derecha, el que pide el circuito |
| `3/2` | el límite \(0/0\) que resolviste factorizando en los ejercicios |

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `ModuleNotFoundError: No module named 'sympy'` | Falta instalar SymPy | Repite el Paso 0 con el mismo comando con que ejecutas Python. |
| `sen(x)/x` no se acerca a 1 | Usaste grados | Python trabaja en **radianes**, igual que el límite notable. |
| `sp.limit` devuelve una expresión con `Limit(...)` | SymPy no pudo resolverlo | Revisa la expresión; en este taller todos los límites tienen solución cerrada. |

### Retos para afianzar

1. Añade al script el límite \(\lim_{x\to 0}\frac{1 - \cos x}{x^2}\). Predice el resultado antes (pista: multiplica por el conjugado o usa \(\operatorname{sen}^2\)).
2. Calcula con `sp.limit` el valor de la corriente en \(t \to \infty\) y explica físicamente el resultado.
3. Haz una tabla de \(\frac{e^h - 1}{h}\) para \(h = 0{,}1;\ 0{,}01;\ 0{,}001\). ¿A qué se acerca? Es el límite que hace que \(\frac{d}{dx}e^x = e^x\).

<details>
<summary>Ver las respuestas</summary>

1. \(\frac{1-\cos x}{x^2}\cdot\frac{1+\cos x}{1+\cos x} = \left(\frac{\operatorname{sen}x}{x}\right)^2\frac{1}{1+\cos x}\), que tiende a \(1\cdot\frac12 = \frac12\). En SymPy: `sp.limit((1 - sp.cos(x))/x**2, x, 0)`.
2. Da 0. Cuando el condensador ya tiene la tensión de la fuente, no queda diferencia que empuje corriente: en continua se comporta como un cable abierto.
3. \(1{,}0517\), \(1{,}0050\) y \(1{,}0005\): se acerca a 1. Por eso \(e^x\) es su propia derivada, y no pasa con \(2^x\) ni con \(10^x\).

</details>

## Ejercicios propuestos (con solución paso a paso)

### Ejercicio 1 (Nivel 1 · Básico)

Calcula \(\lim_{x \to 3} (2x^2 - 4x + 5)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Es un polinomio continuo: sustituimos directamente \(2(9) - 4(3) + 5 = \mathbf{11}\).

</details>

### Ejercicio 2 (Nivel 1 · Básico)

Calcula \(\lim_{x \to -2} \dfrac{x^2 - 4}{x^2 + 5x + 6}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\lim_{x \to -2} \frac{(x-2)(x+2)}{(x+2)(x+3)} = \lim_{x \to -2} \frac{x-2}{x+3} = \frac{-4}{1} = \mathbf{-4}\]

</details>

### Ejercicio 3 (Nivel 1 · Básico)

Para \(f(x) = \dfrac{\lvert x - 3\rvert}{x - 3}\), calcula \(\lim_{x \to 3^-} f(x)\), \(\lim_{x \to 3^+} f(x)\) y di si existe el límite bilateral.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Para \(x < 3\), \(\lvert x-3\rvert = -(x-3)\) \(\implies\) límite izquierdo \(\mathbf{-1}\). Para \(x > 3\), límite derecho \(\mathbf{+1}\). Como \(-1 \neq 1\), **el límite bilateral no existe**.

</details>

### Ejercicio 4 (Nivel 2 · Intermedio)

Calcula \(\lim_{h \to 0} \dfrac{\sqrt{9 + h} - 3}{h}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Multiplicamos por \(\sqrt{9+h} + 3\):
\[\lim_{h \to 0} \frac{(9 + h) - 9}{h(\sqrt{9+h} + 3)} = \lim_{h \to 0} \frac{1}{\sqrt{9+h} + 3} = \mathbf{\frac{1}{6}}\]

</details>

### Ejercicio 5 (Nivel 2 · Intermedio)

Calcula \(\lim_{t \to \infty} \dfrac{5t^3 + 2t}{4t^3 - t^2 + 9}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Dividiendo entre \(t^3\): \(\frac{5 + 0}{4 - 0 + 0} = \mathbf{\frac{5}{4}}\).

</details>

### Ejercicio 6 (Nivel 2 · Intermedio)

Calcula \(\lim_{x \to 2} \dfrac{\frac{1}{x} - \frac{1}{2}}{x - 2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\lim_{x \to 2} \frac{\frac{2 - x}{2x}}{x - 2} = \lim_{x \to 2} \frac{-(x-2)}{2x(x-2)} = \lim_{x \to 2} \frac{-1}{2x} = \mathbf{-\frac{1}{4}}\]

</details>

### Ejercicio 7 (Nivel 3 · Examen)

Calcula \(\lim_{x \to \infty} \dfrac{4x - 1}{\sqrt{9x^2 + 5}}\)

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Para \(x > 0\), \(\sqrt{x^2} = x\). Dividiendo entre \(x\): \(\lim_{x\to\infty} \frac{4 - 1/x}{\sqrt{9 + 5/x^2}} = \mathbf{\frac{4}{3}}\).

</details>

### Ejercicio 8 (Nivel 3 · Examen)

Calcula \(\lim_{s \to 1} \dfrac{s^3 - 1}{s^2 - 1}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Usando \(s^3 - 1 = (s-1)(s^2+s+1)\):
\[\lim_{s \to 1} \frac{(s-1)(s^2+s+1)}{(s-1)(s+1)} = \frac{1+1+1}{1+1} = \mathbf{\frac{3}{2}}\]

</details>

### Práctica guiada (predice antes de desplegar)
Predice a qué valor se acerca \(\frac{(2+h)^2 - 4}{h}\) cuando \(h = 0.01\) y \(h = 0.001\).

<details>
<summary>Comprobar predicción</summary>

\(4 + h \to \mathbf{4}\).

</details>

### Detecta el error

Un compañero evaluó \(\lim_{x\to 2}\frac{x^2-4}{x-2}\) sustituyendo \(x=2\) y dijo «da \(0/0 = 1\)». ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

\(0/0\) no es un número: solo avisa que falta simplificar. Factoriza: \(\frac{(x-2)(x+2)}{x-2} = x+2\), que tiende a \(4\). Compruébalo con \(x = 2{,}001\): da \(4{,}001\).

</details>

### Ejercicio 9 (Nivel 1 · Básico)

Halla el valor de \(k\) para que \(f(x) = \begin{cases} x^2 + 1 & x \le 2 \\ kx - 1 & x > 2 \end{cases}\) sea continua en \(x = 2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Igualamos los límites laterales en \(x=2\): \(2^2 + 1 = 2k - 1 \implies 5 = 2k - 1 \implies \mathbf{k = 3}\).

</details>

### Ejercicio 10 (Nivel 1 · Básico)

Calcula \(\lim_{x \to 0} \dfrac{\operatorname{sen}(5x)}{3x}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Multiplicamos y dividimos por 5: \(\frac{5}{3}\lim_{x\to 0}\frac{\operatorname{sen}(5x)}{5x} = \frac{5}{3}(1) = \mathbf{\frac{5}{3}}\).

</details>

### Ejercicio 11 (Nivel 1 · Básico)

Demuestra que la ecuación \(x^3 + x - 3 = 0\) tiene al menos una raíz real en \((1, 2)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Sea \(f(x) = x^3 + x - 3\) (continua por ser polinomio). \(f(1) = -1 < 0\) y \(f(2) = 7 > 0\). Por el TVI existe \(c \in (1, 2)\) tal que \(f(c) = 0\).

</details>

### Ejercicio 12 (Nivel 2 · Intermedio)

Calcula \(\lim_{x \to 0} \dfrac{\tan(4x)}{\operatorname{sen}(2x)}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\lim_{x \to 0} \frac{\operatorname{sen}(4x)}{4x} \cdot \frac{2x}{\operatorname{sen}(2x)} \cdot \frac{4}{2\cos(4x)} = 1 \cdot 1 \cdot \frac{4}{2(1)} = \mathbf{2}\]

</details>

### Ejercicio 13 (Nivel 2 · Intermedio)

Calcula \(\lim_{x \to 0} \dfrac{1 - \cos(2x)}{x^2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Usando \(1 - \cos(2x) = 2\operatorname{sen}^2 x\):
\[\lim_{x \to 0} 2\left(\frac{\operatorname{sen} x}{x}\right)^2 = 2(1)^2 = \mathbf{2}\]

</details>

### Ejercicio 14 (Nivel 2 · Intermedio)

Calcula \(\lim_{x \to \infty} \left(1 + \dfrac{3}{x}\right)^{2x}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\left[\lim_{x\to\infty}\left(1 + \frac{3}{x}\right)^x\right]^2 = (e^3)^2 = \mathbf{e^6}\]

</details>

### Ejercicio 15 (Nivel 3 · Examen)

Calcula \(\lim_{x \to \pi/2} \dfrac{\cos x}{x - \pi/2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Hacemos \(u = x - \pi/2 \to 0\), luego \(\cos(u + \pi/2) = -\operatorname{sen} u\):
\[\lim_{u \to 0} \frac{-\operatorname{sen} u}{u} = \mathbf{-1}\]

</details>

### Ejercicio 16 (Nivel 3 · Examen)

Halla \(a\) y \(b\) para que \(f(x) = \begin{cases} 2 & x \le -1 \\ ax + b & -1 < x < 3 \\ -2 & x \ge 3 \end{cases}\) sea continua en todo \(\mathbb{R}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** En \(x=-1\): \(-a + b = 2\). En \(x=3\): \(3a + b = -2\). Restando: \(4a = -4 \implies \mathbf{a = -1}\), y \(\mathbf{b = 1}\).

</details>

### Práctica guiada (predice antes de desplegar)
Predice \(\lim_{x\to 0}\frac{\operatorname{sen}(4x)}{2x}\) antes de operar.

<details>
<summary>Comprobar predicción</summary>

\(2\cdot\frac{\operatorname{sen}(4x)}{4x} \to \mathbf{2}\).

</details>

### Detecta el error

Un alumno puso la calculadora en **grados** y afirmó que \(\lim_{x\to 0}\frac{\operatorname{sen} x}{x} = 1\) también ahí. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

En grados, \(\operatorname{sen}(x^\circ) = \operatorname{sen}\left(\frac{\pi x}{180}\right)\), así que el cociente tiende a \(\frac{\pi}{180} \approx 0{,}01745\). Prueba con \(x = 1^\circ\): \(\frac{0{,}01745}{1}\). El límite vale \(1\) solo en radianes, y por eso todo el cálculo se hace en radianes.

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(\lim_{x\to a} f(x) = L\) | Existencia vía límites laterales iguales | Tema 2 |
| \(\lim_{x\to \infty} \frac{c}{x^k} = 0\) | Base de límites al infinito (\(k>0\)) | Tema 4 |
| \(\lim_{x\to 0}\frac{\operatorname{sen} x}{x} = 1\) | Límite trigonométrico fundamental | Tema 7 |
| \(\lim_{x\to\infty}(1 + k/x)^x = e^k\) | Límite exponencial fundamental | Tema 8 |

## Bibliografía

- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 2.
- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 2.5 y 3.3.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 1.2 Límites gráfica y numéricamente | 72 | 1–14 por tabla · 15–32 por gráfica | 1–23 impares | 744 |
| 1.3 Cálculo analítico de límites | 85 | 5–36 límites directos · 49–64 con simplificación · 65–76 trigonométricos · 89–90 teorema del encaje | 5–35, 49–75 impares | 745 |
| 1.4 Continuidad y límites laterales | 96 | 7–26 límites laterales · 27–60 continuidad · 87–94 valor intermedio | 7–25, 35–59 y 87–93 impares | 747 |
| 1.5 Límites infinitos | 106 | 13–32 asíntotas verticales · 37–54 límites infinitos | 13–31 y 37–53 impares | 748 |
| 3.5 Límites al infinito | 223 | 15–38 límites al infinito · 59–76 graficar con asíntotas | 19–37 impares | 763 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: lim-factor
pregunta: Calcula \(\displaystyle\lim_{x\to 2}\frac{x^2-4}{x-2}\).
respuesta: 4
unidad: 
tolerancia: 2%
pista: Factoriza el numerador: \(x^2-4=(x-2)(x+2)\) y cancela \((x-2)\).
paso: Factoriza el numerador: \(x^2-4=(x-2)(x+2)\).
paso: Cancela el factor \((x-2)\): queda \(x+2\).
paso: Evalúa en \(x=2\): \(2+2=4\).
```

```practica
id: lim-inf
pregunta: Calcula \(\displaystyle\lim_{x\to\infty}\frac{3x^2+1}{x^2-5}\).
respuesta: 3
unidad: 
tolerancia: 2%
pista: Divide numerador y denominador por \(x^2\).
paso: Divide todo por \(x^2\): \(\frac{3+1/x^2}{1-5/x^2}\).
paso: Los términos con \(1/x^2\) tienden a 0: queda \(3/1=3\).
```

```practica
id: lim-senx
pregunta: ¿Cuánto vale \(\displaystyle\lim_{x\to 0}\frac{\sin x}{x}\)?
respuesta: 1
unidad: 
tolerancia: 1%
pista: Es el límite notable deducido geométricamente en el Tema 7.
paso: Es el límite trigonométrico notable del Tema 7.
paso: Su valor (en radianes) es exactamente \(1\).
```
