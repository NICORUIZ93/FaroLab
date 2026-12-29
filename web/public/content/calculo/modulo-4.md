# Módulo 4: Técnicas de integración

No todas las integrales salen con la tabla. Sustitución, partes, potencias trigonométricas y fracciones parciales son las técnicas que más usarás, y las fracciones parciales son exactamente el método para invertir la transformada de Laplace en Control. Cierra con el **Taller 4**: descomponer funciones de transferencia en fracciones parciales.

**Al terminar podrás:**
- Deducir y aplicar la sustitución (\(u = g(x)\)) como inversa de la regla de la cadena.
- Deducir y aplicar la integración por partes como inversa de la regla del producto.
- Resolver integrales cíclicas de la forma \(\int e^{at}\cos(bt)\,dt\) (clave para Laplace).
- Integrar potencias de seno y coseno mediante identidades pitagóricas y de ángulo doble.
- Resolver integrales con radicales \(\sqrt{a^2 - x^2}\) mediante sustitución trigonométrica.
- Descomponer fracciones racionales por **fracciones parciales** (incluido el método de cubrimiento de Heaviside, base de la inversa de Laplace).

> 📖 **Lee en tu libro:** Larson, *Cálculo 1* (9.ª ed.), secciones 4.5 y 8.2 a 8.5 (PDF 315–328 y 545–580).

**Vienes de:** [Módulo 3: La integral: antiderivada, integral definida y Teorema Fundamental](/curso/calculo/3).

**Sigues con:** [Módulo 5: Integrales impropias y series de Taylor](/curso/calculo/5).

## Aprende construyendo

### Tema 1: Sustitución deducida de la regla de la cadena · Fundamentos · 30 min

#### Explicación

> 📖 Larson 4.5 (PDF 315–322). Estudia los **Ejemplos 4.5.1–4.5.5** (reconocer el patrón y cambio de variable).

**Fundamento teórico:** La integración por sustitución (\(u = g(x)\), \(du = g'(x)\,dx\)) es exactamente la regla de la cadena leída al revés. Solo funciona limpiamente cuando el integrando contiene tanto la función compuesta \(f(g(x))\) como la derivada interna \(g'(x)\) (salvo factores constantes). Si sobra una \(x\) sin cancelar, se requiere otra técnica como integración por partes.

**Problema de apertura**
Necesitas calcular \(\int t\,e^{-st}\,dt\) para la Transformada de Laplace, pero ninguna sustitución simple elimina la \(t\). ¿Cómo la resuelves?

Si \(F'(u) = f(u)\) y \(u = g(x)\), por la regla de la cadena \(\frac{d}{dx}[F(g(x))] = f(g(x))\,g'(x)\). Integrando ambos lados, si escribimos \(du = g'(x)\,dx\):

\[
\boxed{\,\int f(g(x))\,g'(x)\,dx = \int f(u)\,du = F(u) + C\,}
\]

![Integración por sustitución u = g(x) como inversa exacta de la regla de la cadena, cambiando también los límites en integrales definidas](/content/figures/math-editorial/calc-m4-sustitucion-u.svg)

#### Ejemplos

**Ejemplo resuelto 1.1: Sustitución definida**
Calcula \(\int_0^1 x\,e^{x^2}\,dx\).

**Solución paso a paso:** Sea \(u = x^2 \implies du = 2x\,dx \implies x\,dx = \frac{du}{2}\). Nuevos límites: \(x=0 \to u=0\); \(x=1 \to u=1\):

\[
\int_0^1 e^u \frac{du}{2} = \frac{1}{2}\bigl[e^u\bigr]_0^1 = \mathbf{\frac{e - 1}{2} \approx 0.859}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-4-1
pregunta: Calcula \(\int_0^2 \dfrac{2x}{x^2+1}\,dx\).
respuesta: 1,609
tolerancia: 1%
pista: El numerador es la derivada del denominador.
solucion: Con \(u=x^2+1\), los límites son 1 y 5: \(\ln 5\approx 1{,}609\).
paso: El numerador es la derivada del denominador.
paso: Con \(u=x^2+1\), los límites son 1 y 5: \(\ln 5\approx 1{,}609\).
```

### Tema 2: Integración por partes deducida de la regla del producto · Aplicación · 35 min

#### Explicación

> 📖 Larson 8.2 (PDF 545–549). Estudia los **Ejemplos 8.2.1–8.2.4** y el **8.2.7** (método tabular).

Partimos de la regla del producto \(\frac{d}{dx}(uv) = u\frac{dv}{dx} + v\frac{du}{dx}\) e integramos ambos lados:

\[
\begin{aligned}
uv &= \int u\,dv + \int v\,du \implies \boxed{\,\int u\,dv = uv - \int v\,du\,}
\end{aligned}
\]

![Integración por partes ∫ u dv = u v - ∫ v du deducida de la regla del producto y prioridad LIATE para elegir u](/content/figures/math-editorial/calc-m4-integracion-partes.svg)

#### Ejemplos

**Ejemplo resuelto 2.1: Base de la Transformada de Laplace de \(t\)**
Calcula \(\int t\,e^{-st}\,dt\) (\(s > 0\)).

**Solución paso a paso:** Elegimos \(u = t\) (\(du = dt\)) y \(dv = e^{-st}\,dt\) (\(v = -\frac{1}{s}e^{-st}\)):

\[
\begin{aligned}
\int t\,e^{-st}\,dt &= -\frac{t}{s}e^{-st} - \int \left(-\frac{1}{s}e^{-st}\right) dt \\
&= -\frac{t}{s}e^{-st} - \frac{1}{s^2}e^{-st} + C = \mathbf{-e^{-st}\left(\frac{t}{s} + \frac{1}{s^2}\right) + C}
\end{aligned}
\]

**Guía práctica: cómo elegir \(u\) y \(dv\) (regla ILATE)**
Cuando aplicas \(\int u\,dv = uv - \int v\,du\), el objetivo es que la nueva integral \(\int v\,du\) sea **más sencilla** que la original.

El orden de prioridad para elegir \(u\) (lo que vas a derivar) es: **I**nversas trigonométricas, **L**ogaritmos (\(\ln x\)), **A**lgebraicas (\(x, t^2\)), **T**rigonométricas (\(\operatorname{sen}, \cos\)), **E**xponenciales (\(e^{at}\)).
- En \(\int t e^{-st}dt\): Algebraica (\(t\)) gana a Exponencial, así que \(u = t\) (desaparece al derivar).
- En \(\int \ln x\,dx\): Logaritmo gana a \(1\cdot dx\), así que \(u = \ln x\) y \(dv = dx\).

#### Comprueba que funciona

```practica
id: ap-calculo-4-2
pregunta: Calcula \(\int_0^1 x\,e^{2x}\,dx\).
respuesta: 2,097
tolerancia: 1%
pista: Toma \(u=x\) y \(dv=e^{2x}dx\).
solucion: \(\left[\tfrac{x}{2}e^{2x}-\tfrac14e^{2x}\right]_0^1=\tfrac{e^2+1}{4}\approx 2{,}097\).
paso: Toma \(u=x\) y \(dv=e^{2x}dx\).
paso: \(\left[\tfrac{x}{2}e^{2x}-\tfrac14e^{2x}\right]_0^1=\tfrac{e^2+1}{4}\approx 2{,}097\).
```

### Tema 3: Integrales cíclicas e^{at} cos(bt) · Aplicación · 35 min

#### Explicación

> 📖 Larson 8.2 (PDF 548–549). El **Ejemplo 8.2.4** (integraciones sucesivas por partes) tiene la misma idea cíclica de este tema.

**Fundamento teórico:** Integrales como \(I = \int e^{at}\cos(bt)\,dt\) aparecen constantemente en circuitos RLC subamortiguados y en transformadas de Laplace. Al aplicar integración por partes **dos veces** conservando la misma elección de \(u\) (exponencial o trigonométrica en ambas rondas), reaparece la integral original \(I\) con signo opuesto, permitiéndote despejar \(I\) algebraicamente.

Al integrar \(I = \int e^{at}\cos(bt)\,dt\) por partes dos veces seguidas, reaparece \(I\) en el lado derecho; despejándolo algebraicamente obtenemos:

![Ciclo de doble integración por partes para I = ∫ e^(at) cos(bt) dt hasta recuperar I y despejar algebraicamente](/content/figures/math-editorial/calc-m4-integrales-ciclicas.svg)

#### Ejemplos

\[
\boxed{\,\int e^{at}\cos(bt)\,dt = \frac{e^{at}\bigl(a\cos bt + b\operatorname{sen} bt\bigr)}{a^2 + b^2} + C\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-4-3
pregunta: Calcula \(\int_0^\infty e^{-2t}\cos(3t)\,dt\).
respuesta: 0,1538
tolerancia: 1%
pista: Usa la fórmula con \(a=-2\), \(b=3\) y evalúa en los dos extremos.
solucion: En infinito se anula y en 0 queda \(-(-2)/13=2/13\approx 0{,}1538\).
paso: Usa la fórmula con \(a=-2\), \(b=3\) y evalúa en los dos extremos.
paso: En infinito se anula y en 0 queda \(-(-2)/13=2/13\approx 0{,}1538\).
```

### Tema 4: Integrales de potencias de seno y coseno · Aplicación · 25 min

#### Explicación

> 📖 Larson 8.3 (PDF 554–559). Estudia los **Ejemplos 8.3.1–8.3.3** (potencias de seno y coseno) y **8.3.8** (identidades producto-suma).

**Fundamento teórico:** Para integrar productos \(\int \sin^m x \cos^n x\,dx\), la paridad de los exponentes dicta la estrategia: si al menos un exponente es **impar**, separas un factor para formar \(du\) y conviertes el resto con \(\sin^2 x + \cos^2 x = 1\). Si ambos exponentes son **pares**, usas identidades de ángulo mitad (\(\sin^2 x = \frac{1-\cos 2x}{2}\)) para reducir el grado.

![Árbol de decisión para integrar sen^m(x) cos^n(x) según si alguno de los exponentes es impar o si ambos son pares](/content/figures/math-editorial/calc-m4-potencias-seno-coseno.svg)

#### Ejemplos

Si el exponente es impar (ej. \(\int \operatorname{sen}^3 x\,dx\)), apartamos un factor \(\operatorname{sen} x\,dx\) y cambiamos \(\operatorname{sen}^2 x = 1 - \cos^2 x\) para sustituir \(u = \cos x\). Si ambos son pares, usamos las identidades de ángulo doble: \(\operatorname{sen}^2 x = \frac{1-\cos 2x}{2}\) y \(\cos^2 x = \frac{1+\cos 2x}{2}\).

#### Comprueba que funciona

```practica
id: ap-calculo-4-4
pregunta: Calcula \(\int_0^{\pi/2}\operatorname{sen}^3 x\,dx\).
respuesta: 0,6667
tolerancia: 1%
pista: Separa un \(\operatorname{sen}x\) y cambia \(\operatorname{sen}^2x\) por \(1-\cos^2x\).
solucion: Con \(u=\cos x\): \(\int_0^1(1-u^2)\,du=2/3\).
paso: Separa un \(\operatorname{sen}x\) y cambia \(\operatorname{sen}^2x\) por \(1-\cos^2x\).
paso: Con \(u=\cos x\): \(\int_0^1(1-u^2)\,du=2/3\).
```

### Tema 5: Sustitución trigonométrica · Aplicación · 30 min

#### Explicación

> 📖 Larson 8.4 (PDF 563–566). Estudia los **Ejemplos 8.4.1–8.4.4**.

**Fundamento teórico:** Cuando aparecen raíces cuadradas como \(\sqrt{a^2-x^2}\), \(\sqrt{a^2+x^2}\) o \(\sqrt{x^2-a^2}\), ninguna sustitución algebraica simple elimina la raíz. Asociar la expresión al teorema de Pitágoras en un triángulo rectángulo (\(x = a\sin\theta\), \(a\tan\theta\) o \(a\sec\theta\)) convierte el binomio bajo el radical en un cuadrado perfecto y elimina la raíz.

![Los tres triángulos rectángulos de sustitución trigonométrica para eliminar radicales √(a²-x²), √(a²+x²) y √(x²-a²)](/content/figures/math-editorial/calc-m4-sustitucion-trigonometrica.svg)

#### Ejemplos

Para eliminar \(\sqrt{a^2 - x^2}\), aprovechamos \(1 - \operatorname{sen}^2\theta = \cos^2\theta\) haciendo \(x = a\operatorname{sen}\theta\), \(dx = a\cos\theta\,d\theta\). Para \(\sqrt{a^2 + x^2}\) usamos \(x = a\tan\theta\) (\(1+\tan^2\theta = \sec^2\theta\)).

#### Comprueba que funciona

```practica
id: ap-calculo-4-5
pregunta: Calcula \(\int_0^3 \sqrt{9-x^2}\,dx\).
respuesta: 7,069
tolerancia: 1%
pista: Haz \(x=3\operatorname{sen}\theta\), o reconoce la figura que describe.
solucion: Es un cuarto de círculo de radio 3: \(9\pi/4\approx 7{,}069\).
paso: Haz \(x=3\operatorname{sen}\theta\), o reconoce la figura que describe.
paso: Es un cuarto de círculo de radio 3: \(9\pi/4\approx 7{,}069\).
```

### Tema 6: Fracciones parciales: factores lineales distintos (método de cubrimiento) · Aplicación · 35 min

#### Explicación

> 📖 Larson 8.5 (PDF 572–574). Estudia el **Ejemplo 8.5.1** (factores lineales distintos).

**Problema de apertura**
Para invertir una Transformada de Laplace aparece \(\int \frac{5s+7}{(s+1)(s+3)}\,ds\). ¿Cómo partes esa fracción en dos fracciones simples?

**Idea y método de Heaviside (cubrimiento)**
Si tenemos una fracción propia \(\frac{P(s)}{(s - p_1)(s - p_2)}\) con raíces distintas, siempre puede escribirse como \(\frac{A}{s - p_1} + \frac{B}{s - p_2}\). Para hallar \(A\) sin resolver sistemas largos, **multiplicamos ambos lados por \((s - p_1)\)** y evaluamos en \(s = p_1\):

\[
\begin{aligned}
\frac{P(s)}{s - p_2} &= A + B\frac{s - p_1}{s - p_2} \xrightarrow{s = p_1} \boxed{\,A = \left.\frac{P(s)}{s - p_2}\right|_{s = p_1}\,}
\end{aligned}
\]

Es decir: **tapamos** (cubrimos) el factor \((s - p_1)\) en el denominador original y evaluamos lo que queda en \(s = p_1\).

![Método de cubrimiento de Heaviside para descomponer fracciones parciales con factores lineales distintos](/content/figures/math-editorial/calc-m4-fracciones-parciales-cubrimiento.svg)

#### Ejemplos

**Ejemplo resuelto 3.1: Descomposición por cubrimiento e integración**
Calcula \(\int \dfrac{5s + 7}{(s + 1)(s + 3)}\,ds\).

**Solución paso a paso:**

\[
\begin{aligned}
A &= \left.\frac{5s + 7}{s + 3}\right|_{s = -1} = \frac{-5 + 7}{-1 + 3} = \frac{2}{2} = 1 \\
B &= \left.\frac{5s + 7}{s + 1}\right|_{s = -3} = \frac{-15 + 7}{-3 + 1} = \frac{-8}{-2} = 4 \\
\int \left(\frac{1}{s + 1} + \frac{4}{s + 3}\right) ds &= \mathbf{\ln\lvert s + 1\rvert + 4\ln\lvert s + 3\rvert + C}
\end{aligned}
\]

**Por qué aparecen varios términos en factores repetidos e irreducibles**
Si el denominador tiene \((s + 1)^2\), no basta poner \(\frac{A}{s+1}\) porque al sumar seguiría teniendo denominador de grado 1.

Necesitas \(\frac{A_1}{s+1} + \frac{A_2}{(s+1)^2}\) para cubrir todos los numeradores posibles de grado 1.
Y cuando un factor cuadrático \(s^2 + bs + c\) tiene discriminante \(b^2 - 4c < 0\), no tiene raíces reales; por eso su numerador debe ser lineal (\(Ms + N\)), y se resuelve completando el cuadrado ([Matemáticas Base, capítulo 5](/curso/matematicas-base/5)) para separar un término de tipo \(\ln\) y otro de tipo \(\arctan\).

#### Comprueba que funciona

```practica
id: ap-calculo-4-6
pregunta: En \(\dfrac{4s+10}{(s+1)(s+4)}=\dfrac{A}{s+1}+\dfrac{B}{s+4}\), ¿cuánto vale \(B\)?
respuesta: 2
tolerancia: 1%
pista: Tapa el factor \(s+4\) y evalúa el resto en \(s=-4\).
solucion: \(B=\dfrac{4(-4)+10}{-4+1}=\dfrac{-6}{-3}=2\).
paso: Tapa el factor \(s+4\) y evalúa el resto en \(s=-4\).
paso: \(B=\dfrac{4(-4)+10}{-4+1}=\dfrac{-6}{-3}=2\).
```

### Tema 7: Factores repetidos y cuadráticos irreducibles · Aplicación · 30 min

#### Explicación

> 📖 Larson 8.5 (PDF 575–577). Estudia los **Ejemplos 8.5.2–8.5.4** (factores repetidos y cuadráticos).

**Fundamento teórico:** Todo polinomio real se factoriza en factores lineales \((x-r)^k\) y cuadráticos irreducibles \((ax^2+bx+c)^m\). Un factor lineal repetido de multiplicidad \(k\) exige \(k\) fracciones con potencias crecientes desde \(1\) hasta \(k\); un cuadrático irreducible exige numerador lineal \(Ax+B\) porque su grado es 2.

![Plantillas de fracciones parciales para factores lineales repetidos (x-r)^k y factores cuadráticos irreducibles (x²+px+q)](/content/figures/math-editorial/calc-m4-factores-repetidos-cuadraticos.svg)

#### Ejemplos

- Por cada factor lineal repetido \((s - p)^m\) incluimos \(m\) términos: \(\frac{A_1}{s-p} + \frac{A_2}{(s-p)^2} + \dots + \frac{A_m}{(s-p)^m}\).
- Por cada factor cuadrático irreducible \(s^2 + bs + c\) (\(\Delta < 0\)) incluimos \(\frac{Ms + N}{s^2 + bs + c}\), que se integra completando el cuadrado hacia \(\ln\) y \(\arctan\).

#### Comprueba que funciona

```practica
id: ap-calculo-4-7
pregunta: En \(\dfrac{3s+5}{(s+1)^2}=\dfrac{A_1}{s+1}+\dfrac{A_2}{(s+1)^2}\), ¿cuánto vale \(A_2\)?
respuesta: 2
tolerancia: 1%
pista: Multiplica todo por \((s+1)^2\) y evalúa en \(s=-1\).
solucion: \(3s+5=A_1(s+1)+A_2\). En \(s=-1\): \(A_2=2\) (y \(A_1=3\)).
paso: Multiplica todo por \((s+1)^2\) y evalúa en \(s=-1\).
paso: \(3s+5=A_1(s+1)+A_2\). En \(s=-1\): \(A_2=2\) (y \(A_1=3\)).
```

## Taller 4: Fracciones parciales de funciones de transferencia

> **Qué vas a resolver:** descomponer funciones racionales en fracciones parciales, que es el paso central para volver del dominio de Laplace al tiempo en Control, y calcular por partes dos integrales que reaparecen en la transformada de Laplace.
> **Tiempo:** 60 min · **Probado con:** Python 3 y SymPy. Las salidas son reales.

### Paso 0. Por qué importa

En Control, la respuesta de un sistema suele llegar como un cociente de polinomios en \(s\), por ejemplo \(Y(s) = \frac{s + 3}{(s + 1)(s + 2)}\). Para saber qué hace en el tiempo, se parte en fracciones simples \(\frac{A}{s + a}\), y cada una corresponde a una exponencial \(Ae^{-at}\). Sin fracciones parciales no hay transformada inversa.

### Paso 1. Factores lineales distintos, por cubrimiento (a mano)

\[
\frac{s + 3}{(s + 1)(s + 2)} = \frac{A}{s + 1} + \frac{B}{s + 2}
\]

- \(A\): tapa \((s + 1)\) y evalúa el resto en \(s = -1\): \(A = \frac{-1 + 3}{-1 + 2} = 2\).
- \(B\): tapa \((s + 2)\) y evalúa en \(s = -2\): \(B = \frac{-2 + 3}{-2 + 1} = -1\).

\[
Y(s) = \frac{2}{s + 1} - \frac{1}{s + 2} \quad\longrightarrow\quad y(t) = 2e^{-t} - e^{-2t}
\]

### Paso 2. Respuesta al escalón de un sistema de segundo orden (a mano)

\[
\frac{1}{s(s + 1)(s + 2)} = \frac{A}{s} + \frac{B}{s + 1} + \frac{C}{s + 2}
\]

Por cubrimiento: \(A = \frac{1}{(1)(2)} = \frac{1}{2}\), \(B = \frac{1}{(-1)(1)} = -1\), \(C = \frac{1}{(-2)(-1)} = \frac{1}{2}\). El término \(\frac{1/2}{s}\) es el **valor final** (0,5) y los otros dos son el transitorio que se apaga.

### Paso 3. Dos integrales por partes (a mano)

- \(\int_0^\infty te^{-t}\,dt\): con \(u = t\), \(dv = e^{-t}dt\): \(\left[-te^{-t}\right]_0^\infty + \int_0^\infty e^{-t}dt = 0 + 1 = 1\).
- \(\int_0^\infty e^{-t}\cos 2t\,dt\): es una integral cíclica (aparece de nuevo tras dos veces por partes). Despejándola sale \(\frac{1}{1 + 4} = \frac{1}{5}\).

### Paso 4. Comprueba con SymPy

**Archivo:** `taller4.py`

```python
import sympy as sp

s = sp.symbols("s")
t = sp.symbols("t", positive=True)
Y1 = (s + 3) / ((s + 1) * (s + 2))
Y2 = 1 / (s * (s + 1) * (s + 2))
print("1)", Y1, "=", sp.apart(Y1, s))
print("2)", Y2, "=", sp.apart(Y2, s))
print("3) ∫0^∞ t e^(-t) dt =", sp.integrate(t * sp.exp(-t), (t, 0, sp.oo)))
print("4) ∫0^∞ e^(-t) cos(2t) dt =", sp.integrate(sp.exp(-t) * sp.cos(2 * t), (t, 0, sp.oo)))
print("5) ∫ sen²(t) dt =", sp.integrate(sp.sin(t) ** 2, t))
```

```bash
python3 taller4.py
```

**Salida real:**
```text
1) (s + 3)/((s + 1)*(s + 2)) = -1/(s + 2) + 2/(s + 1)
2) 1/(s*(s + 1)*(s + 2)) = 1/(2*(s + 2)) - 1/(s + 1) + 1/(2*s)
3) ∫0^∞ t e^(-t) dt = 1
4) ∫0^∞ e^(-t) cos(2t) dt = 1/5
5) ∫ sen²(t) dt = t/2 - sin(t)*cos(t)/2
```

`sp.apart` hace las fracciones parciales. El orden de los términos puede variar respecto al tuyo; lo que importa son los coeficientes.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(A = \frac{4}{3}\) en el Paso 1 | Evaluaste en \(s = 1\) | Se evalúa donde se anula el factor tapado: \(s = -1\). |
| Los coeficientes no reconstruyen la función | Error de signo | Suma las fracciones con denominador común y compara con la original. |
| `apart` deja algo sin descomponer | El denominador tiene un cuadrático sin raíces reales | Es correcto: queda un término \(\frac{Ms + N}{s^2 + bs + c}\) (Tema de cuadráticos irreducibles). |

### Retos para afianzar

1. Descompón \(\frac{5}{(s + 1)(s + 6)}\) a mano y con `apart`.
2. Descompón \(\frac{1}{s(s^2 + 2s + 5)}\). ¿Qué forma tiene el término cuadrático y qué respuesta en el tiempo producirá?
3. Comprueba con SymPy que \(\int_0^\infty t^2e^{-t}dt = 2\) y adivina \(\int_0^\infty t^ne^{-t}dt\).

<details>
<summary>Ver las respuestas</summary>

1. Tapando cada factor: \(\frac{5}{-1+6} = 1\) y \(\frac{5}{-6+1} = -1\). Queda \(\frac{1}{s+1}-\frac{1}{s+6}\).
2. \(\frac{1}{5s}-\frac{s+2}{5(s^2+2s+5)}\). El término cuadrático lleva arriba una **recta** (\(Bs+C\)). Como \(s^2+2s+5 = (s+1)^2+4\), en el tiempo es una oscilación de 2 rad/s que se apaga con \(e^{-t}\) y termina en \(\frac15\).
3. `sp.integrate(t**2*sp.exp(-t), (t, 0, sp.oo))` da 2. Con \(n = 3\) da 6 y con \(n = 4\), 24: es \(n!\). Cada integración por partes baja el exponente y saca un factor.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**

Calcula \(\int \ln x\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(u = \ln x\; (du = dx/x)\), \(dv = dx\; (v = x)\):
\[\int \ln x\,dx = x\ln x - \int x\cdot\frac{1}{x}\,dx = \mathbf{x\ln x - x + C}\]

</details>

**Ejercicio 2 (Nivel 2 · Intermedio)**

Calcula \(\int t\operatorname{sen}(2t)\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(u = t, dv = \operatorname{sen}(2t)dt \implies v = -\frac{1}{2}\cos 2t\):
\[\mathbf{-\frac{t}{2}\cos(2t) + \frac{1}{4}\operatorname{sen}(2t) + C}\]

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

Calcula \(\int_0^{\pi/2} \operatorname{sen}^3 x \cos x\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(u = \operatorname{sen} x, du = \cos x\,dx\): \(\int_0^1 u^3\,du = \mathbf{\frac{1}{4}}\).

</details>

**Ejercicio 4 (Nivel 3 · Examen)**

Calcula paso a paso \(I = \int e^{-2t}\operatorname{sen}(3t)\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

Partes 1 (\(u=e^{-2t}, dv=\operatorname{sen} 3t\,dt\)): \(I = -\frac{1}{3}e^{-2t}\cos 3t - \frac{2}{3}\int e^{-2t}\cos 3t\,dt\).\nPartes 2: \(I = -\frac{1}{3}e^{-2t}\cos 3t - \frac{2}{3}\left[\frac{1}{3}e^{-2t}\operatorname{sen} 3t + \frac{2}{3}I\right]\).\nDespejando \((1 + 4/9)I = \frac{13}{9}I\): **Respuesta:** \(\mathbf{-\frac{e^{-2t}(2\operatorname{sen} 3t + 3\cos 3t)}{13} + C}\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

Calcula \(\int x\sqrt{x + 1}\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

Sea \(u = x + 1 \implies x = u - 1, dx = du\):
\[\int (u-1)u^{1/2}\,du = \int (u^{3/2} - u^{1/2})\,du = \mathbf{\frac{2}{5}(x+1)^{5/2} - \frac{2}{3}(x+1)^{3/2} + C}\]

</details>

**Práctica guiada (predice antes de desplegar)**
Predice qué conviene elegir como \(u\) en \(\int t e^{-st}dt\) para que desaparezca al derivar.

<details>
<summary>Comprobar predicción</summary>

\(u = t\) (porque \(du = dt\) elimina la \(t\)).

</details>

**Detecta el error**

Un compañero integró \(e^{-st}\cos t\) por partes con \(u = \cos t\), en la segunda pasada eligió \(u = e^{-st}\) y terminó en \(0 = 0\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Cambió de papel a mitad de camino, y la segunda pasada **deshizo** la primera. Regla: el tipo de función que elegiste como \(u\) se mantiene. Con \(u = \cos t\) y luego \(u = \operatorname{sen} t\), la integral original reaparece con otro coeficiente y se despeja.

</details>

**Ejercicio 6 (Nivel 1 · Básico)**

Calcula \(\int \cos^3 x\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Separamos \(\cos x\,dx\) y usamos \(\cos^2 x = 1 - \operatorname{sen}^2 x\) con \(u = \operatorname{sen} x\):
\[\int (1 - u^2)\,du = \mathbf{\operatorname{sen} x - \frac{1}{3}\operatorname{sen}^3 x + C}\]

</details>

**Ejercicio 7 (Nivel 1 · Básico)**

Calcula \(\int \dfrac{1}{x^2 - 9}\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Factorizamos \((x-3)(x+3)\). Por cubrimiento: \(A = 1/6\), \(B = -1/6\).
**Respuesta:** \(\mathbf{\frac{1}{6}\ln\left\lvert\frac{x - 3}{x + 3}\right\rvert + C}\).

</details>

**Ejercicio 8 (Nivel 1 · Básico)**

Calcula \(\int \dfrac{dx}{x^2 + 9}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(x = 3\tan\theta,\; dx = 3\sec^2\theta\,d\theta\): \(\int \frac{3\sec^2\theta}{9\sec^2\theta}\,d\theta = \frac{1}{3}\theta + C = \mathbf{\frac{1}{3}\arctan\!\left(\frac{x}{3}\right) + C}\).

</details>

**Ejercicio 9 (Nivel 2 · Intermedio)**

Calcula \(\int_{-a}^a \sqrt{a^2 - x^2}\,dx\) (semicírculo de radio \(a\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(x = a\operatorname{sen}\theta\): \(\int_{-\pi/2}^{\pi/2} a^2\cos^2\theta\,d\theta = a^2\int_{-\pi/2}^{\pi/2}\frac{1+\cos 2\theta}{2}\,d\theta = \mathbf{\frac{\pi a^2}{2}}\).

</details>

**Ejercicio 10 (Nivel 2 · Intermedio)**

Descompón e integra \(\int \dfrac{3s + 5}{(s + 1)^2}\,ds\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\frac{3s+5}{(s+1)^2} = \frac{A}{s+1} + \frac{B}{(s+1)^2}\). Multiplicando por \((s+1)^2\): \(3s+5 = A(s+1) + B \implies A = 3,\; B = 2\).
**Respuesta:** \(\mathbf{3\ln\lvert s+1\rvert - \frac{2}{s+1} + C}\).

</details>

**Ejercicio 11 (Nivel 2 · Intermedio)**

Calcula \(\int \dfrac{x^2}{x - 1}\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** División polinómica: \(\frac{x^2}{x-1} = x + 1 + \frac{1}{x-1}\). Integrando: \(\mathbf{\frac{x^2}{2} + x + \ln\lvert x - 1\rvert + C}\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice los polos del denominador y calcula el residuo en \(s = -1\) tapando \((s+1)\).

<details>
<summary>Comprobar predicción</summary>

\(\frac{-5+7}{-1+3} = \mathbf{1}\).

</details>

**Detecta el error**

Un alumno descompuso \(\frac{1}{s(s+1)^2} = \frac{A}{s} + \frac{B}{s+1} + \frac{C}{s+1}\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Los dos últimos términos son el mismo: \(\frac{B+C}{s+1}\). Un factor repetido necesita uno por cada potencia: \(\frac{A}{s}+\frac{B}{s+1}+\frac{C}{(s+1)^2}\). Aquí \(A = 1\), \(B = -1\) y \(C = -1\). Comprueba con \(s = 1\): \(1-\frac12-\frac14 = \frac14\), igual que \(\frac{1}{1\cdot4}\).

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(\int u\,dv = uv - \int v\,du\) | Integración por partes | Tema 2 |
| Método | Cuándo se usa | Dónde se dedujo |
| Cubrimiento (Heaviside) | Factores lineales distintos en denominador | Tema 6 |

## Bibliografía

- Stewart, J. *Cálculo de una variable*, Cengage, Caps. 5.5 y 7.1.
- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 7.2–7.4.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 4.5 Integración por sustitución | 324 | 11–38 integral indefinida · 75–86 integral definida | 11–37 y 75–85 impares | 774 |
| 8.2 Integración por partes | 551 | 1–10 elegir u y dv · 11–38 integrar · 61–66 método tabular | 1–37 y 61–65 impares | 799 |
| 8.3 Integrales trigonométricas | 560 | 5–18 potencias de seno y coseno · 57–66 más integrales | 5–17 y 57–65 impares | 800 |
| 8.4 Sustituciones trigonométricas | 569 | 1–16 elegir la sustitución · 21–42 integrar | 5–15 y 21–41 impares | 801 |
| 8.5 Fracciones parciales | 579 | 1–6 forma de la descomposición · 7–28 integrar · 29–32 definidas | 1–31 impares | 801 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: partes-xex
pregunta: Calcula \(\displaystyle\int_0^1 x e^{x}\,dx\).
respuesta: 1
unidad: 
tolerancia: 1%
pista: Por partes: \(u=x,\ dv=e^x dx\Rightarrow (x-1)e^x\).
solucion: \((1-1)e^1-(0-1)e^0=0+1=1\).
paso: \((1-1)e^1-(0-1)e^0=0+1=1\).
paso: Resultado comprobado: 1.
```

```practica
id: sust-log
pregunta: Calcula \(\displaystyle\int_0^1 \frac{2x}{x^2+1}\,dx\).
respuesta: 0.693
unidad: 
tolerancia: 1%
pista: Sustituye \(u=x^2+1\Rightarrow du=2x\,dx\): queda \(\int du/u=\ln u\).
solucion: \(\ln 2-\ln 1=\ln 2=0{,}693\).
paso: \(\ln 2-\ln 1=\ln 2=0{,}693\).
paso: Resultado comprobado: 0.693.
```
