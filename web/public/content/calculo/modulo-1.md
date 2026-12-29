# Módulo 1: La derivada y sus reglas

La derivada mide qué tan rápido cambia algo en un instante: la velocidad a partir de la posición, la corriente a partir de la carga. Aquí la defines como límite, deduces las reglas de derivación (sin memorizarlas) y las aplicas a exponenciales y senoides. Cierra con el **Taller 1**: calcular la corriente de un condensador y la tensión de una bobina con derivadas.

**Vienes de:** [Módulo 0: Límites y continuidad](/curso/calculo/0).

**Sigues con:** [Módulo 2: Aplicaciones de la derivada](/curso/calculo/2).

**Al terminar podrás:**
- Interpretar la derivada como pendiente de la recta tangente y como razón de cambio instantánea.
- Calcular derivadas por definición para constantes, potencias \(x^n\) y raíces.
- Conectar la derivada con magnitudes físicas e eléctricas (\(v = dx/dt\), \(i = dq/dt\)).
- Deducir y aplicar las reglas de suma, producto, cociente y cadena.
- Deducir las derivadas de \(e^x\), \(\ln x\), \(\operatorname{sen} x\) y \(\cos x\).
- Realizar derivación implícita y calcular derivadas de segundo orden.

> 📖 **Lee en tu libro:** Larson, *Cálculo 1* (9.ª ed.), capítulo 2 (PDF 114–166), y las derivadas de ln x y eˣ en 5.1 y 5.4 (PDF 342–379).

## Aprende construyendo

### Tema 1: Pendiente de la recta tangente como límite de secantes · Fundamentos · 25 min

> 📖 Larson 2.1 (PDF 114–117). Estudia los **Ejemplos 2.1.1–2.1.2** (pendiente de la tangente como límite).

#### Explicación

Una recta secante une dos puntos reales de la curva, \((a,f(a))\) y \((a+h,f(a+h))\), y su pendiente \(\frac{f(a+h)-f(a)}{h}\) mide la tasa de cambio *promedio* en el intervalo \([a,a+h]\). Al hacer \(h\to 0\), el segundo punto se desliza hacia el primero y la secante gira hasta volverse la **recta tangente**, cuya pendiente mide la tasa de cambio *instantánea* en \(x=a\).

![Rectas secantes convergiendo a la tangente](/content/figures/calculo/m02-secante-tangente.svg)

Mira en la figura cómo cada recta secante se inclina más cerca de la curva al achicar \(h\), hasta tocarla en un solo punto.

#### Ejemplos

Tienes la altura \(y(x) = 3x^2 + 2x\) y quieres pasar de la pendiente promedio en \([2,\,2+h]\) a la pendiente instantánea de la tangente en \(x = 2\).

```pasos
titulo: De la pendiente secante a la tangente en x=2
paso: La pendiente promedio en \([2,\,2+h]\) es \(\frac{y(2+h)-y(2)}{h}\).
paso: Con \(y(x)=3x^2+2x\), el numerador se simplifica a \(14h+3h^2\).
paso: El cociente queda \(14+3h\).
paso: Al hacer \(h\to 0\), la pendiente de la tangente en \(x=2\) es \(14\).
```

#### Comprueba que funciona

1. Evalúa la pendiente secante \(14+3h\) para \(h = 1\), \(h = 0{,}1\) y \(h = 0{,}01\): obtienes \(17\), \(14{,}3\) y \(14{,}03\), acercándose a \(14\).
2. **Rompe y comprueba · 2 min:** sustituye \(h = 0\) antes de dividir entre \(h\) en \(\frac{14h+3h^2}{h}\). Llegas a \(0/0\), lo que demuestra por qué siempre se factoriza y simplifica \(h\) antes de tomar el límite.

**Si no ves eso:** revisa la expansión \((2+h)^2 = 4 + 4h + h^2\); olvidar el término \(4h\) cambia el coeficiente lineal y altera el resultado.

### Tema 2: Definición formal f'(x) = lim (f(x+h)-f(x))/h · Fundamentos · 30 min

> 📖 Larson 2.1 (PDF 117–120). Estudia los **Ejemplos 2.1.3–2.1.5** (derivada por el proceso de límite) y **2.1.6–2.1.7** (dónde no hay derivada).

#### Explicación

La derivada se define como el límite del cociente incremental, siempre que exista y sea finito:

\[
\boxed{\,f'(x) = \frac{df}{dx} = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}\,}
\]

Siempre parte de una forma indeterminada \(0/0\): el numerador mide el cambio infinitesimal en altura (\(\Delta y\)) y el denominador el paso horizontal (\(\Delta x = h\)). Simplificar algebraicamente el factor \(h\) del denominador antes de evaluar \(h=0\) es el corazón del cálculo diferencial.

![Paso geométrico de la recta secante entre x y x+h a la recta tangente cuando h tiende a cero](/content/figures/math-editorial/calc-m1-secante-a-tangente.svg)

```animacion
riemann-derivada-simulador
```

#### Ejemplos

Deriva \(f(x)=x^2\) usando solo la definición.

```pasos
titulo: Derivada de x² por definición
paso: Escribe el cociente \(\frac{(x+h)^2-x^2}{h}\).
paso: Desarrolla el numerador a \(2xh+h^2\).
paso: Simplifica el cociente a \(2x+h\).
paso: Al hacer \(h\to 0\), queda \(f'(x)=2x\).
```

#### Comprueba que funciona

En \(x=3\), la fórmula da \(f'(3)=2(3)=6\): la pendiente de la tangente a \(y=x^2\) en ese punto. Más adelante la regla de la potencia dará el mismo \(2x\) sin pasar por el límite.

### Tema 3: Derivadas por definición: constante, x^n, raíz · Aplicación · 40 min

> 📖 Larson 2.2 (PDF 125–129). Estudia los **Ejemplos 2.2.1–2.2.5** (constante, potencia y múltiplo constante).

#### Explicación

Para una constante \(f(x) = c\), \(f(x+h)-f(x) = c - c = 0\), luego \(c' = 0\). Para \(f(x) = x^n\) (\(n \in \mathbb{N}\)), expandiendo \((x+h)^n = x^n + n x^{n-1} h + \binom{n}{2}x^{n-2}h^2 + \dots + h^n\):

\[
\begin{aligned}
\frac{d}{dx}(x^n) &= \lim_{h \to 0} \frac{\left(x^n + n x^{n-1} h + \text{términos con } h^2\right) - x^n}{h} \\
&= \lim_{h \to 0} \left(n x^{n-1} + \text{términos con } h\right) = \boxed{\,n\,x^{n-1}\,}
\end{aligned}
\]

![Cuatro derivadas fundamentales obtenidas desde el límite: constante, potencia x^n, raíz cuadrada y recíproco 1/x](/content/figures/math-editorial/calc-m1-derivadas-basicas.svg)

#### Ejemplos

Deduce la derivada de \(f(x) = \sqrt{x}\) (\(x > 0\)) usando la definición. El truco es multiplicar por el conjugado:

\[
\begin{aligned}
f'(x) &= \lim_{h \to 0} \frac{\sqrt{x + h} - \sqrt{x}}{h} \cdot \frac{\sqrt{x + h} + \sqrt{x}}{\sqrt{x + h} + \sqrt{x}} \\
&= \lim_{h \to 0} \frac{(x + h) - x}{h(\sqrt{x + h} + \sqrt{x})} = \lim_{h \to 0} \frac{1}{\sqrt{x + h} + \sqrt{x}} = \mathbf{\frac{1}{2\sqrt{x}}}
\end{aligned}
\]

#### Comprueba que funciona

El resultado coincide con la regla de la potencia aplicada a \(x^{1/2}\): \(\tfrac{1}{2}x^{-1/2}=\tfrac{1}{2\sqrt{x}}\). Así, la definición y la regla dan lo mismo; la regla solo te ahorra el límite.

### Tema 4: La derivada como razón de cambio (velocidad, corriente i = dq/dt) · Aplicación · 25 min

> 📖 Larson 2.2, final (PDF 131–133): razones de cambio. Estudia los **Ejemplos 2.2.9–2.2.10** (velocidad).

#### Explicación

En física e ingeniería, la derivada traduce cualquier variación instantánea. Las unidades de \(dy/dx\) siempre son las de \(y\) divididas entre las de \(x\), lo que permite verificar dimensionalmente cualquier resultado. Mide **qué tan rápido cambia** una magnitud respecto al tiempo:

- Velocidad instantánea: \(v(t) = \dfrac{dx}{dt}\) (en \(\text{m/s}\)).
- Aceleración: \(a(t) = \dfrac{dv}{dt}\) (en \(\text{m/s}^2\)).
- **Corriente eléctrica:** rapidez con la que fluye la carga \(q(t)\): \(i(t) = \dfrac{dq}{dt}\) (en \(\text{C/s} = \text{A}\)).

![La derivada como razón de cambio instantánea en física e ingeniería: velocidad dx/dt, aceleración dv/dt y corriente dq/dt](/content/figures/math-editorial/calc-m1-razon-cambio-fisica.svg)

#### Ejemplos

La posición de una partícula es \(s(t) = t^3 - 6t^2 + 9t\) (en metros). Halla su velocidad inicial.

```pasos
titulo: Velocidad a partir de la posición
paso: La velocidad es la derivada \(v(t)=s'(t)\).
paso: Deriva término a término: \(v(t)=3t^2-12t+9\).
paso: Evalúa en \(t=0\): \(v(0)=9\,\text{m/s}\).
```

#### Comprueba que funciona

La derivada hereda las unidades del cociente: \(i=dq/dt\) sale en \(\text{C/s}=\text{A}\) y \(v=dx/dt\) en \(\text{m/s}\). Si un resultado no cuadra dimensionalmente, hay un error en el cálculo.

### Tema 5: Regla de la suma, producto y cociente (demostradas) · Aplicación · 35 min

> 📖 Larson 2.3 (PDF 137–141). Estudia los **Ejemplos 2.3.1–2.3.5** (producto y cociente).

#### Explicación

La suma sale directo de la linealidad del límite: \((f + g)' = f' + g'\). Para el **producto** \(f(x)g(x)\), sumamos y restamos \(f(x+h)g(x)\) en el numerador del límite:

\[
\begin{aligned}
\frac{d}{dx}[f(x)g(x)] &= \lim_{h \to 0} \frac{f(x+h)g(x+h) - f(x+h)g(x) + f(x+h)g(x) - f(x)g(x)}{h} \\
&= \lim_{h \to 0} f(x+h)\frac{g(x+h)-g(x)}{h} + g(x)\lim_{h \to 0}\frac{f(x+h)-f(x)}{h} \\
&= \boxed{\,f(x)g'(x) + f'(x)g(x)\,}
\end{aligned}
\]

Si aplicamos la regla del producto sobre \(f = q \cdot g\) a \(q(x) = \frac{f(x)}{g(x)}\), resulta \(f' = q' g + q g'\), de donde despejamos \(q'\):

\[
\boxed{\,\frac{d}{dx}\left(\frac{f}{g}\right) = \frac{f' g - f g'}{g^2}\,}
\]

![Reglas de derivación de suma, producto (fg)′ = f′g + fg′ con interpretación de área y cociente (f/g)′](/content/figures/math-editorial/calc-m1-reglas-producto-cociente.svg)

#### Ejemplos

Necesitas la derivada de \(x^3 e^x\). No basta derivar cada factor por separado y multiplicar: hay que usar la regla del producto.

```pasos
titulo: Derivar x³·eˣ con la regla del producto
paso: Identifica \(f=x^3\) (con \(f'=3x^2\)) y \(g=e^x\) (con \(g'=e^x\)).
paso: Aplica \(f'g+fg'\): \(3x^2 e^x + x^3 e^x\).
paso: Factoriza: \(x^2(3+x)e^x\).
```

#### Comprueba que funciona

Si derivar cada factor por separado funcionara, \((x\cdot x)'\) daría \(1\cdot 1=1\); pero la regla del producto da \(x^2{}'=2x\), que es lo correcto. Derivar factores por separado está mal.

### Tema 6: Regla de la cadena · Aplicación · 30 min

> 📖 Larson 2.4 (PDF 148–154). Estudia los **Ejemplos 2.4.1–2.4.6** y **2.4.10–2.4.12** (cadena con funciones trigonométricas).

#### Explicación

Cuando compones dos procesos \(y = f(g(x))\), un cambio \(\Delta x\) provoca primero un cambio \(\Delta u \approx g'(x)\Delta x\) en la función interna, y este a su vez produce \(\Delta y \approx f'(u)\Delta u\). Al multiplicar ambas razones de cambio (\(\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dx}\)) obtienes la **regla de la cadena**: derivar de afuera hacia adentro evaluando en lo de adentro.

\[
\boxed{\,\frac{d}{dx}\bigl[f(g(x))\bigr] = f'(g(x)) \cdot g'(x)\,}
\]

![Regla de la cadena dy/dx = (dy/du)·(du/dx) vista como composición de cajas o engranajes acoplados](/content/figures/math-editorial/calc-m1-regla-cadena-engranajes.svg)

#### Ejemplos

Deriva \(f(x)=(3x+1)^4\) y evalúa en \(x=0\).

```pasos
titulo: Regla de la cadena en (3x+1)⁴
paso: La función externa es \(u^4\) (derivada \(4u^3\)); la interna es \(u=3x+1\) (derivada \(3\)).
paso: Multiplica: \(f'(x)=4(3x+1)^3\cdot 3\).
paso: Evalúa en \(x=0\): \(4(1)^3\cdot 3=12\).
```

#### Comprueba que funciona

Sin la cadena, derivar \(\operatorname{sen}(5t)\) daría \(\cos(5t)\); con la cadena da \(5\cos(5t)\), porque la derivada interna de \(5t\) es \(5\). Olvidar ese factor es el error más común.

### Tema 7: Derivadas de e^x y ln x deducidas · Aplicación · 30 min

> 📖 Larson 5.1 (PDF 342–348) y 5.4 (PDF 370–373). Estudia los **Ejemplos 5.1.3** y **5.1.6** (derivación logarítmica) y **5.4.3** (derivadas de exponenciales).

#### Explicación

La función \(e^x\) es única porque su tasa de crecimiento instantánea iguala exactamente su valor actual: \(\frac{d}{dx}(e^x) = e^x\). Partiendo de la definición:

\[
\frac{d}{dx}(e^x) = \lim_{h\to 0} \frac{e^{x+h} - e^x}{h} = e^x \lim_{h\to 0} \frac{e^h - 1}{h} = e^x \cdot 1 = \boxed{\,e^x\,}
\]

Como \(\ln x\) es su inversa (\(e^{\ln x} = x\)), para \(y = \ln x\) (\(x > 0\)) sabemos que \(e^y = x\). Derivamos ambos lados con la regla de la cadena:

\[
e^y \frac{dy}{dx} = 1 \implies \frac{dy}{dx} = \frac{1}{e^y} = \boxed{\,\frac{1}{x}\,}
\]

![Gráficas simétricas de e^x (pendiente igual a su propia altura) y ln(x) (pendiente 1/x) respecto a la diagonal y = x](/content/figures/math-editorial/calc-m1-derivadas-exp-ln.svg)

#### Ejemplos

Deriva \(y=\ln(x^2+4x+5)\) combinando la derivada del logaritmo con la regla de la cadena.

```pasos
titulo: Derivar un logaritmo compuesto
paso: La derivada de \(\ln u\) es \(u'/u\).
paso: Aquí \(u=x^2+4x+5\), con \(u'=2x+4\).
paso: El resultado es \(\dfrac{2x+4}{x^2+4x+5}\).
```

#### Comprueba que funciona

La exponencial es la única función (salvo constante) que es su propia derivada: por eso aparece en todo lo que crece o decae en el tiempo, como la carga de un condensador. Deriva \(e^x\) y obtienes \(e^x\) otra vez.

### Tema 8: Derivadas de seno y coseno deducidas · Aplicación · 30 min

> 📖 Larson 2.2 (PDF 130) y 2.3 (PDF 142). Estudia los **Ejemplos 2.2.8** y **2.3.8** (derivadas de funciones trigonométricas).

#### Explicación

Usando \(\operatorname{sen}(x+h) = \operatorname{sen} x \cos h + \cos x \operatorname{sen} h\) ([Matemáticas Base, capítulo 8](/curso/matematicas-base/8)) y los límites notables del [capítulo 0](/curso/calculo/0):

\[
\begin{aligned}
\frac{d}{dx}(\operatorname{sen} x) &= \lim_{h\to 0} \frac{\operatorname{sen} x (\cos h - 1) + \cos x \operatorname{sen} h}{h} \\
&= \operatorname{sen} x \underbrace{\lim_{h\to 0}\frac{\cos h - 1}{h}}_{0} + \cos x \underbrace{\lim_{h\to 0}\frac{\operatorname{sen} h}{h}}_{1} = \boxed{\,\cos x\,}
\end{aligned}
\]

De forma análoga se obtiene \(\boxed{\,\frac{d}{dx}(\cos x) = -\operatorname{sen} x\,}\).

![Ciclo de derivadas trigonométricas sen x → cos x → -sen x → -cos x → sen x cada paso adelantando 90 grados](/content/figures/math-editorial/calc-m1-ciclo-derivadas-trig.svg)

#### Ejemplos

Si \(i(t) = 2\operatorname{sen}(100\pi t)\,\text{A}\) circula por un inductor de \(L = 0.05\,\text{H}\), calcula la tensión \(v_L(t) = L\frac{di}{dt}\).

```pasos
titulo: Tensión en un inductor con corriente senoidal
paso: Deriva la corriente con la regla de la cadena: \(\frac{di}{dt}=2\cos(100\pi t)\cdot(100\pi)\).
paso: Simplifica: \(\frac{di}{dt}=200\pi\cos(100\pi t)\).
paso: Multiplica por \(L\): \(v_L(t)=0{,}05\cdot 200\pi\cos(100\pi t)=10\pi\cos(100\pi t)\,\text{V}\).
```

#### Comprueba que funciona

Al derivar una senoide aparece un coseno: la tensión va 90° adelantada respecto a la corriente. Es el mismo desfase de \(90°\) que da el \(j\) de la impedancia de un inductor.

### Tema 9: Derivación implícita y derivadas de orden superior · Aplicación · 25 min

> 📖 Larson 2.5 (PDF 159–164) y 2.3 (PDF 143–144). Estudia los **Ejemplos 2.5.1–2.5.4** (derivación implícita) y **2.3.10** (segunda derivada como aceleración).

#### Explicación

Muchas curvas (como \(x^2+y^2=25\)) vinculan \(x\) e \(y\) sin que puedas despejar \(y\) como una sola función explícita. En derivación implícita asumes localmente que \(y = y(x)\), derivas toda la ecuación respecto a \(x\) aplicando la regla de la cadena a cada término con \(y\) (generando un factor \(y'\)) y luego despejas \(y'\). La **segunda derivada** \(f''(x) = \frac{d^2 f}{dx^2}\) es simplemente la derivada de \(f'(x)\).

![Derivación implícita en la circunferencia x² + y² = r² obteniendo la pendiente tangente dy/dx = -x/y sin despejar y](/content/figures/math-editorial/calc-m1-derivacion-implicita.svg)

#### Ejemplos

Halla \(\dfrac{dy}{dx}\) para el círculo \(x^2 + y^2 = 25\).

```pasos
titulo: Derivación implícita de un círculo
paso: Deriva cada término respecto a \(x\), tratando \(y\) como \(y(x)\): \(2x + 2y\,y' = 0\).
paso: Despeja: \(y' = -\dfrac{x}{y}\).
paso: En el punto \((3,4)\): \(y'=-\tfrac{3}{4}\).
```

#### Comprueba que funciona

En \((3,4)\) la pendiente de la tangente es \(-3/4\), perpendicular al radio (que tiene pendiente \(4/3\)): como debe ser en un círculo. La derivación implícita acierta sin despejar \(y\).

## Taller 1: Corriente en un condensador y tensión en una bobina

> **Qué vas a resolver:** las dos leyes de los componentes que almacenan energía son derivadas: \(i = C\frac{dv}{dt}\) en un condensador y \(v = L\frac{di}{dt}\) en una bobina. Vas a aplicarlas a una senoide de la red y a una exponencial, usando la regla de la cadena, y a comprobar una derivada con el cociente de la definición.
> **Tiempo:** 45 min · **Probado con:** Python 3 y SymPy. Las salidas son reales.

[Laboratorio interactivo: la tangente como límite de secantes (Pestaña 2)](/visuals/temas/ingenieria/calculo-lab.html#derivada)

### Paso 1. Corriente a partir de la carga (a mano)

Si la carga que atraviesa un cable es \(q(t) = 3t^2 + 2t\) culombios, la corriente es su derivada:

\[
i(t) = \frac{dq}{dt} = 6t + 2 \qquad\Rightarrow\qquad i(2) = 14\ \text{A}
\]

### Paso 2. Condensador en la red (a mano)

Un condensador de \(47\ \mu\text{F}\) se conecta a \(v(t) = 170\operatorname{sen}(377t)\). Con la regla de la cadena, \(\frac{d}{dt}\operatorname{sen}(377t) = 377\cos(377t)\):

\[
i(t) = C\frac{dv}{dt} = 47\times 10^{-6}\cdot 170\cdot 377\cos(377t) \approx 3{,}012\cos(377t)\ \text{A}
\]

La corriente es un **coseno**: va 90° **adelantada** respecto a la tensión. Es exactamente el \(j\) de la impedancia de un condensador que viste en Matemáticas Base: la derivada de una senoide la desfasa 90°.

### Paso 3. Bobina con corriente que se apaga (a mano)

Por una bobina de \(10\ \text{mH}\) pasa \(i(t) = 2e^{-50t}\ \text{A}\):

\[
v(t) = L\frac{di}{dt} = 0{,}01\cdot 2\cdot(-50)e^{-50t} = -e^{-50t}\ \text{V}
\]

El signo negativo dice que la bobina **se opone** a que la corriente baje: genera una tensión en sentido contrario. Si cortaras la corriente de golpe (\(\frac{di}{dt}\) enorme), la tensión sería enorme: por eso los relés llevan un diodo en paralelo.

### Paso 4. Comprueba con SymPy y con la definición

**Archivo:** `taller1.py`

```python
import math
import sympy as sp

t = sp.symbols("t")

q = 3 * t**2 + 2 * t
i = sp.diff(q, t)
print("1) q(t) = 3t² + 2t   ->  i(t) = dq/dt =", i, "  i(2) =", i.subs(t, 2), "A")

C = sp.Rational(47, 10**6)
v = 170 * sp.sin(377 * t)
iC = C * sp.diff(v, t)
print("2) condensador: i(t) = C dv/dt =", iC.evalf(4), "A")

L = sp.Rational(1, 100)
iL = 2 * sp.exp(-50 * t)
vL = L * sp.diff(iL, t)
print("3) bobina: v(t) = L di/dt =", vL, "V")

f = sp.sin(t**2)
print("4) regla de la cadena: d/dt sen(t²) =", sp.diff(f, t))

h = 1e-6
num = (math.sin((1 + h) ** 2) - math.sin(1 ** 2)) / h
print(f"5) derivada numérica de sen(t²) en t=1: {num:.6f}   exacta: {2 * math.cos(1):.6f}")
```

```bash
python3 taller1.py
```

**Salida real:**
```text
1) q(t) = 3t² + 2t   ->  i(t) = dq/dt = 6*t + 2   i(2) = 14 A
2) condensador: i(t) = C dv/dt = 3.012*cos(377*t) A
3) bobina: v(t) = L di/dt = -exp(-50*t) V
4) regla de la cadena: d/dt sen(t²) = 2*t*cos(t**2)
5) derivada numérica de sen(t²) en t=1: 1.080603   exacta: 1.080605
```

La última línea es la **definición** de derivada con un \(h\) pequeño (\(10^{-6}\)): el cociente \(\frac{f(x + h) - f(x)}{h}\) ya coincide con la derivada exacta \(2\cos 1\) en 5 cifras. Así calculan derivadas los programas cuando no tienen la fórmula.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(i(t) = 3{,}012\operatorname{sen}(377t)\) | Olvidaste que la derivada del seno es coseno | \(\frac{d}{dt}\operatorname{sen} = \cos\). |
| Pico de \(0{,}008\ \text{A}\) | No multiplicaste por 377 (regla de la cadena) | La derivada interna de \(377t\) es 377. |
| \(v(t) = +e^{-50t}\) | Perdiste el signo del exponente | \(\frac{d}{dt}e^{-50t} = -50e^{-50t}\). |
| La derivada numérica sale muy distinta | \(h\) demasiado grande o demasiado pequeño | Con \(h = 10^{-6}\) funciona; con \(10^{-15}\) el redondeo la arruina. |

### Retos para afianzar

1. ¿Qué corriente toma el mismo condensador si la frecuencia sube a 120 Hz? Explica por qué los condensadores dejan pasar mejor las frecuencias altas.
2. Deriva \(v(t) = 12(1 - e^{-t/\tau})\) y obtén la corriente de carga de un RC con \(C = 47\ \mu\text{F}\) y \(\tau = 0{,}221\ \text{s}\). Compárala con la del Taller 0.
3. Usa SymPy para derivar \(e^{-2t}\operatorname{sen}(3t)\) y verifica a mano con la regla del producto.

<details>
<summary>Ver las respuestas</summary>

1. \(\omega\) se duplica, a 754 rad/s, y la corriente también: 6,02 A de pico. La corriente depende de qué tan rápido cambia la tensión, así que a mayor frecuencia el condensador deja pasar más.
2. \(\frac{dv}{dt} = \frac{12}{\tau}e^{-t/\tau}\), y \(i = C\frac{dv}{dt} = 47\cdot10^{-6}\cdot\frac{12}{0{,}221}e^{-t/\tau} = 2{,}55\,e^{-t/\tau}\) mA. Es la del Taller 0: \(\frac{12}{R}\) con \(R = \frac{\tau}{C} = 4{,}7\) kΩ.
3. \(-2e^{-2t}\operatorname{sen}3t+3e^{-2t}\cos3t = e^{-2t}(3\cos3t-2\operatorname{sen}3t)\). SymPy da lo mismo, quizá sin factorizar.

</details>

## Ejercicios propuestos (con solución paso a paso)

### Ejercicio 1 (Nivel 1 · Básico)

Usa la definición de límite para hallar \(f'(x)\) si \(f(x) = 5x - 3\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[f'(x) = \lim_{h\to 0} \frac{5(x+h)-3 - (5x-3)}{h} = \lim_{h\to 0} \frac{5h}{h} = \mathbf{5}\]

</details>

### Ejercicio 2 (Nivel 1 · Básico)

Calcula \(f'(x)\) por definición para \(f(x) = 2x^2 + 3x\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[f'(x) = \lim_{h\to 0} \frac{2(x^2+2xh+h^2)+3x+3h - 2x^2 - 3x}{h} = \lim_{h\to 0} (4x + 2h + 3) = \mathbf{4x + 3}\]

</details>

### Ejercicio 3 (Nivel 1 · Básico)

Halla la ecuación de la recta tangente a \(f(x) = x^2\) en \(x = 3\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Pendiente: \(f'(3) = 2(3) = 6\), punto \((3, 9)\). Recta: \(y - 9 = 6(x - 3) \implies \mathbf{y = 6x - 9}\).

</details>

### Ejercicio 4 (Nivel 2 · Intermedio)

Deduce por definición la derivada de \(f(x) = \dfrac{1}{x}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[f'(x) = \lim_{h\to 0} \frac{\frac{1}{x+h} - \frac{1}{x}}{h} = \lim_{h\to 0} \frac{-h}{hx(x+h)} = \mathbf{-\frac{1}{x^2}}\]

</details>

### Ejercicio 5 (Nivel 2 · Intermedio)

La carga que entra a un elemento es \(q(t) = 3t^2 + 2t\,\text{C}\). Calcula la corriente en \(t = 2\,\text{s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[i(t) = \frac{dq}{dt} = 6t + 2 \implies i(2) = 6(2) + 2 = \mathbf{14\,\text{A}}\]

</details>

### Ejercicio 6 (Nivel 2 · Intermedio)

¿Es derivable \(f(x) = \lvert x \rvert\) en \(x = 0\)? Justifica con límites laterales.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Es continua en 0, pero el cociente incremental vale \(-1\) por la izquierda y \(+1\) por la derecha. Como no coinciden, **no es derivable en \(x = 0\)** (esquina).

</details>

### Ejercicio 7 (Nivel 3 · Examen)

La posición de una partícula es \(s(t) = t^3 - 6t^2 + 9t\,\text{m}\). ¿En qué instantes está en reposo (\(v = 0\))?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(v(t) = s'(t) = 3t^2 - 12t + 9 = 3(t-1)(t-3) = 0 \implies \mathbf{t = 1\,\text{s}}\) y \(\mathbf{t = 3\,\text{s}}\).

</details>

### Práctica guiada (predice antes de desplegar)
Predice la pendiente de la tangente a \(f(x)=x^2\) en \(x=3\) observando secantes cercanas.

<details>
<summary>Comprobar predicción</summary>

\(f'(3) = 2(3) = \mathbf{6}\).

</details>

### Detecta el error

Un compañero dijo que \(f(x)=\lvert x\rvert\) es derivable en \(x=0\) porque es continua allí. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Ser continua no basta. La pendiente llegando por la derecha es \(\frac{h}{h} = 1\) y por la izquierda \(\frac{-h}{h} = -1\). Como no coinciden, no hay derivada: la gráfica tiene un pico. Al revés sí se cumple: toda función derivable es continua.

</details>

### Ejercicio 8 (Nivel 1 · Básico)

Deriva \(y = x^3 e^x\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[y' = 3x^2 e^x + x^3 e^x = \mathbf{x^2(3 + x)e^x}\]

</details>

### Ejercicio 9 (Nivel 1 · Básico)

Deriva \(f(t) = \dfrac{t^2 + 1}{t - 2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[f'(t) = \frac{2t(t-2) - (t^2+1)(1)}{(t-2)^2} = \mathbf{\frac{t^2 - 4t - 1}{(t-2)^2}}\]

</details>

### Ejercicio 10 (Nivel 1 · Básico)

Deriva \(g(t) = e^{-5t}\cos(2t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[g'(t) = -5e^{-5t}\cos(2t) + e^{-5t}(-2\operatorname{sen}(2t)) = \mathbf{-e^{-5t}\bigl(5\cos 2t + 2\operatorname{sen} 2t\bigr)}\]

</details>

### Ejercicio 11 (Nivel 2 · Intermedio)

Deriva \(y = \ln(x^2 + 4x + 5)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[y' = \mathbf{\frac{2x + 4}{x^2 + 4x + 5}}\]

</details>

### Ejercicio 12 (Nivel 2 · Intermedio)

Usa la regla del cociente sobre \(\tan x = \dfrac{\operatorname{sen} x}{\cos x}\) para demostrar su derivada.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[(\tan x)' = \frac{\cos x\cos x - \operatorname{sen} x(-\operatorname{sen} x)}{\cos^2 x} = \frac{\cos^2 x + \operatorname{sen}^2 x}{\cos^2 x} = \frac{1}{\cos^2 x} = \mathbf{\sec^2 x}\]

</details>

### Ejercicio 13 (Nivel 2 · Intermedio)

Halla \(\dfrac{dy}{dx}\) en \(x^2 y + y^3 = 10\) en el punto \((1, 2)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Derivando respecto a \(x\): \(2xy + x^2 y' + 3y^2 y' = 0\). En \((1, 2)\): \(4 + y' + 12y' = 0 \implies 13y' = -4 \implies \mathbf{y' = -\frac{4}{13}}\).

</details>

### Ejercicio 14 (Nivel 3 · Examen)

Para \(y(t) = e^{-2t}\operatorname{sen}(3t)\), calcula \(y'(t)\) y \(y''(t)\) y verifica que cumple \(y'' + 4y' + 13y = 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Se aplica la regla del producto junto con la regla de la cadena dos veces para hallar \(y'\) y \(y''\), y luego se sustituyen ambas en la ecuación diferencial para comprobar que se anulan todos los términos.
\[\begin{aligned} y' &= e^{-2t}(3\cos 3t - 2\operatorname{sen} 3t) \\ y'' &= e^{-2t}(-5\operatorname{sen} 3t - 12\cos 3t) \\ y'' + 4y' + 13y &= e^{-2t}[(-5 - 8 + 13)\operatorname{sen} 3t + (-12 + 12)\cos 3t] = \mathbf{0} \end{aligned}\]
- **Comprobación:** Los coeficientes de \(\operatorname{sen}(3t)\) (\(-5 - 8 + 13 = 0\)) y de \(\cos(3t)\) (\(-12 + 12 = 0\)) dan cero idénticamente para todo \(t\).

</details>

### Ejercicio 15 (Nivel 3 · Examen)

Usa \(a^x = e^{x\ln a}\) para deducir \(\dfrac{d}{dx}(a^x)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\frac{d}{dx}(e^{x\ln a}) = e^{x\ln a}\cdot \ln a = \mathbf{a^x \ln a}\]

</details>

### Práctica guiada (predice antes de desplegar)
Predice \((x\cdot x)'\) comparando \(1\cdot 1 = 1\) frente al resultado real \((x^2)' = 2x\).

<details>
<summary>Comprobar predicción</summary>

La derivada de un producto es \(f'g + fg'\), nunca \(f'g'\).

</details>

### Detecta el error

Un alumno derivó \(\operatorname{sen}(5t)\) como \(\cos(5t)\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Falta la regla de la cadena: hay que multiplicar por la derivada de lo de adentro. \(\frac{d}{dt}\operatorname{sen}(5t) = 5\cos(5t)\). Tiene sentido: oscila 5 veces más rápido, así que sus pendientes son 5 veces mayores.

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(f'(x) = \lim_{h\to 0}\frac{f(x+h)-f(x)}{h}\) | Definición formal de derivada | Tema 2 |
| \(\frac{d}{dx}(x^n) = n x^{n-1}\) | Regla de la potencia | Tema 3 |
| \((fg)' = f'g + fg'\) | Regla del producto | Tema 5 |
| \((f(g(x)))' = f'(g(x))g'(x)\) | Regla de la cadena | Tema 6 |
| \((e^x)' = e^x,\; (\ln x)' = 1/x,\; (\operatorname{sen} x)' = \cos x\) | Derivadas trascendentes | Temas 7–8 |

## Bibliografía

- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 2.7–2.8.
- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 3.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 2.1 La derivada y la tangente | 121 | 5–10 pendiente · 11–24 derivada por definición · 25–38 recta tangente | 11–37 impares | 750 |
| 2.2 Reglas básicas y razones de cambio | 133 | 3–24 reglas básicas · 39–54 derivar · 93–100 razón de cambio y velocidad | 3–23, 39–53 y 93–99 impares | 751 |
| 2.3 Producto, cociente y orden superior | 144 | 1–12 producto y cociente · 25–54 derivar · 93–104 derivadas de orden superior | 1–11, 25–53 y 93–103 impares | 752 |
| 2.4 Regla de la cadena | 155 | 7–36 derivar con cadena · 91–100 segunda derivada | 7–35 impares | 754 |
| 2.5 Derivación implícita | 164 | 1–16 dy/dx implícita · 33–40 rectas tangentes | 1–15 y 33–39 impares | 755 |
| 5.1 Logaritmo natural: derivación | 349 | 47–76 derivar · 101–106 derivación logarítmica | 47–75 impares | 777 |
| 5.4 Exponenciales: derivación e integración | 376 | 39–60 derivar · 99–116 integrar | 39–59 impares | 781 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: der-pot
pregunta: Si \(f(x)=x^5\), ¿cuánto vale \(f'(2)\)?
respuesta: 80
unidad: 
tolerancia: 1%
pista: Regla de la potencia: \(f'(x)=5x^4\).
paso: Aplica la regla de la potencia: \(f'(x)=5x^4\).
paso: Evalúa en \(x=2\): \(5\cdot 2^4=5\cdot 16=80\).
```

```practica
id: der-sin0
pregunta: Si \(f(x)=\sin x\), ¿cuánto vale \(f'(0)\)?
respuesta: 1
unidad: 
tolerancia: 1%
pista: \(\frac{d}{dx}\sin x=\cos x\).
paso: La derivada del seno es el coseno: \(f'(x)=\cos x\).
paso: Evalúa en \(x=0\): \(\cos 0=1\).
```

```practica
id: der-cadena
pregunta: Si \(f(x)=(3x+1)^4\), ¿cuánto vale \(f'(0)\)?
respuesta: 12
unidad: 
tolerancia: 1%
pista: Regla de la cadena: \(f'(x)=4(3x+1)^3\cdot 3\).
paso: Deriva con la regla de la cadena: \(f'(x)=4(3x+1)^3\cdot 3\).
paso: Evalúa en \(x=0\): \(4(1)^3\cdot 3=12\).
```
