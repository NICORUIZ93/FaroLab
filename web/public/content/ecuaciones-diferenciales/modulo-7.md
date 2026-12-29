# Módulo 7: La transformada de Laplace: definición, tabla y propiedades

**Objetivo:** entender qué es la transformada de Laplace, calcular las transformadas básicas con la tabla y la linealidad, y dominar la propiedad clave para resolver ecuaciones diferenciales: la transformada de una derivada.

**Vienes de:** [Módulo 6: Ecuaciones no homogéneas y coeficientes indeterminados](/curso/ecuaciones-diferenciales/6).

**Sigues con:** [Módulo 8: Resolver EDO con Laplace y la función de transferencia](/curso/ecuaciones-diferenciales/8).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), secciones 7.1 «Definición de la transformada de Laplace» y 7.2 «Transformadas inversas y transformadas de derivadas». (Las transformadas de abajo están verificadas con cálculo simbólico.)

**Necesitas:** integrales impropias \(\int_0^\infty\) y derivar exponenciales, senos y cosenos. Nada de los capítulos anteriores es imprescindible: Laplace es una herramienta nueva que luego usarás para resolver EDO en el [capítulo 8](/curso/ecuaciones-diferenciales/8).

**Al terminar podrás:**
- Explicar qué hace la transformada de Laplace y por qué conviene.
- Usar la tabla básica y la linealidad para transformar funciones.
- Aplicar la propiedad de la transformada de una derivada.
- Entender qué es la transformada inversa.

## Aprende construyendo

### Tema 1: Qué es y para qué sirve · Aplicación · 25 min

#### Explicación

La **transformada de Laplace** convierte una función del tiempo \(f(t)\) en una función de una nueva variable \(s\), mediante una integral (Zill, sección 7.1):

\[
\boxed{\mathcal{L}\{f(t)\} = F(s) = \int_0^\infty f(t)\,e^{-st}\,dt}
\]

**Para qué sirve:** una ecuación diferencial (que relaciona una función con sus derivadas) se transforma en una ecuación **algebraica** en \(s\), sin derivadas. Se despeja, y luego se «deshace» la transformada. Es como usar logaritmos para cambiar multiplicaciones por sumas: cambias un problema difícil por uno fácil y al final regresas.

El truco está en que \(e^{-st}\) decae tan rápido que la integral converge para muchísimas funciones.

![Esquema del método de la transformada de Laplace: del dominio del tiempo al álgebra en s y regreso mediante antitransformada](/content/figures/math-editorial/ed-m7-puente-laplace.svg)

#### Ejemplos

```pasos
titulo: Transformar f(t) = 1 desde la definición
paso: \(\mathcal{L}\{1\} = \int_0^\infty 1\cdot e^{-st}\,dt\).
paso: La integral de \(e^{-st}\) es \(-\tfrac{1}{s}e^{-st}\); evaluada de \(0\) a \(\infty\) da \(0 - (-\tfrac{1}{s}) = \tfrac{1}{s}\).
paso: Resultado: \(\mathcal{L}\{1\} = \dfrac{1}{s}\). ✓
```

```pasos
titulo: Transformar f(t) = e^{at}
paso: \(\mathcal{L}\{e^{at}\} = \int_0^\infty e^{at}e^{-st}\,dt = \int_0^\infty e^{-(s-a)t}\,dt\).
paso: Igual que antes, pero con \((s-a)\) en vez de \(s\): da \(\dfrac{1}{s-a}\) (válido para \(s>a\)).
paso: Resultado: \(\mathcal{L}\{e^{at}\} = \dfrac{1}{s-a}\). ✓
```

#### Comprueba que funciona

La transformada de \(e^{3t}\) es \(\dfrac{1}{s-3}\) (pones \(a=3\) en la fórmula). La transformada de la constante \(1\) es \(\dfrac{1}{s}\) (es el caso \(a=0\)).

### Tema 2: La tabla básica y la linealidad · Aplicación · 30 min

#### Explicación

En la práctica casi nunca se integra desde la definición: se usa una **tabla** y la **linealidad**. La linealidad dice que la transformada respeta sumas y constantes:

\[
\boxed{\mathcal{L}\{a\,f(t) + b\,g(t)\} = a\,F(s) + b\,G(s)}
\]

La tabla básica que debes conocer:

| \(f(t)\) | \(F(s) = \mathcal{L}\{f(t)\}\) |
|---|---|
| \(1\) | \(\dfrac{1}{s}\) |
| \(t\) | \(\dfrac{1}{s^2}\) |
| \(t^n\) | \(\dfrac{n!}{s^{n+1}}\) |
| \(e^{at}\) | \(\dfrac{1}{s-a}\) |
| \(\sin k t\) | \(\dfrac{k}{s^2+k^2}\) |
| \(\cos k t\) | \(\dfrac{s}{s^2+k^2}\) |

![Tabla visual de las seis transformadas de Laplace fundamentales y propiedad de linealidad](/content/figures/math-editorial/ed-m7-tabla-laplace-basica.svg)

#### Ejemplos

```pasos
titulo: Transformar f(t) = 3 + 2t usando linealidad
paso: \(\mathcal{L}\{3 + 2t\} = 3\,\mathcal{L}\{1\} + 2\,\mathcal{L}\{t\}\).
paso: De la tabla: \(3\cdot\tfrac{1}{s} + 2\cdot\tfrac{1}{s^2} = \dfrac{3}{s} + \dfrac{2}{s^2}\). ✓
```

```practica
id: lap-sin2t
pregunta: Usando la tabla, ¿cuál es \(\mathcal{L}\{\sin 2t\}\)? Escribe el numerador (el valor de \(k\)).
respuesta: 2
unidad:
tolerancia: 0
pista: \(\mathcal{L}\{\sin kt\} = k/(s^2+k^2)\); aquí \(k=2\).
paso: La tabla dice \(\mathcal{L}\{\sin kt\} = \dfrac{k}{s^2+k^2}\).
paso: Con \(k=2\): \(\mathcal{L}\{\sin 2t\} = \dfrac{2}{s^2+4}\); el numerador es \(2\).
```

#### Comprueba que funciona

\(\mathcal{L}\{\cos 2t\} = \dfrac{s}{s^2+4}\) (de la tabla con \(k=2\)). Para \(\mathcal{L}\{5e^{3t}\}\), la linealidad da \(5\cdot\dfrac{1}{s-3} = \dfrac{5}{s-3}\).

### Tema 3: La transformada de una derivada · Integración · 35 min

#### Explicación

Esta es **la propiedad que hace todo el trabajo** al resolver EDO. Transformar una derivada no da otra derivada, sino una multiplicación por \(s\) menos las condiciones iniciales (Zill, sección 7.2):

\[
\boxed{\mathcal{L}\{f'(t)\} = s\,F(s) - f(0)}
\]
\[
\boxed{\mathcal{L}\{f''(t)\} = s^2 F(s) - s\,f(0) - f'(0)}
\]

Aquí está la magia: la operación «derivar» (difícil) se vuelve «multiplicar por \(s\)» (fácil), y **las condiciones iniciales entran solas** en la ecuación. Por eso con Laplace no hay que hallar primero la solución general y luego despejar constantes: todo sale de una vez.

![Transformada de Laplace de la primera y segunda derivada incorporando automáticamente las condiciones iniciales y(0) y y′(0)](/content/figures/math-editorial/ed-m7-laplace-derivadas.svg)

#### Ejemplos

```pasos
titulo: Transformar la ecuación y' + 2y = 0 con y(0) = 3
paso: Aplica la transformada a cada término: \(\mathcal{L}\{y'\} + 2\mathcal{L}\{y\} = 0\).
paso: Usa la propiedad: \(\big[sY(s) - y(0)\big] + 2Y(s) = 0\), con \(Y(s)=\mathcal{L}\{y\}\).
paso: Sustituye \(y(0)=3\): \(sY - 3 + 2Y = 0\). ¡Ya es algebraica! (la resuelves en el capítulo 8).
```

#### Comprueba que funciona

Para \(y'' + 4y = 0\) con \(y(0)=1\), \(y'(0)=0\): transformando queda \(\big[s^2 Y - s(1) - 0\big] + 4Y = 0\), es decir \((s^2+4)Y = s\). Observa cómo las condiciones iniciales ya están dentro.

### Tema 4: La transformada inversa · Integración · 25 min

#### Explicación

Resolver una EDO con Laplace termina con una \(F(s)\) a la que hay que **deshacer** la transformada para volver al tiempo. Eso es la **transformada inversa**, y se hace leyendo la tabla al revés:

\[
\boxed{\mathcal{L}^{-1}\{F(s)\} = f(t)}
\]

Si reconoces la forma de \(F(s)\) en la tabla, lees directamente \(f(t)\). Cuando \(F(s)\) es un cociente de polinomios que no está en la tabla, primero se descompone en **fracciones parciales** (capítulo 8) hasta que cada trozo sí esté en la tabla.

![Estrategias para calcular la transformada inversa de Laplace L⁻¹{F(s)}: ajuste de constantes y completación de cuadrados](/content/figures/math-editorial/ed-m7-transformada-inversa.svg)

#### Ejemplos

```pasos
titulo: Invertir F(s) = 3/(s+2)
paso: Compara con la tabla: \(\dfrac{1}{s-a}\) es la transformada de \(e^{at}\).
paso: Aquí \(s+2 = s-(-2)\), así que \(a=-2\): \(\mathcal{L}^{-1}\{\tfrac{1}{s+2}\} = e^{-2t}\).
paso: Por linealidad, \(\mathcal{L}^{-1}\{\tfrac{3}{s+2}\} = 3e^{-2t}\). ✓
```

```practica
id: lap-inv-cos
pregunta: ¿Cuál es \(\mathcal{L}^{-1}\left\{\dfrac{s}{s^2+9}\right\}\)? Escribe el valor de \(k\) (la frecuencia del coseno).
respuesta: 3
unidad:
tolerancia: 0
pista: \(\dfrac{s}{s^2+k^2}\) es la transformada de \(\cos kt\); aquí \(k^2=9\).
paso: La forma \(\dfrac{s}{s^2+k^2}\) es la transformada de \(\cos kt\).
paso: Como \(k^2 = 9\), entonces \(k = 3\) y \(\mathcal{L}^{-1}\{s/(s^2+9)\} = \cos 3t\).
```

#### Comprueba que funciona

\(\mathcal{L}^{-1}\left\{\dfrac{2}{s^2+4}\right\} = \sin 2t\) (tabla con \(k=2\)). \(\mathcal{L}^{-1}\left\{\dfrac{1}{s^2}\right\} = t\).

## Taller 7: Transformar una señal que se enciende y se apaga

> **Qué vas a resolver:** la transformada de un calentador que se enciende en \(t=1\) y se apaga en \(t=3\), por la definición y por la tabla.

### Paso 1. Escribirla

Vale 2 entre 1 y 3, y 0 afuera. Con escalones: \(f(t) = 2u(t-1)-2u(t-3)\).

### Paso 2. Por la definición

Solo hay área entre 1 y 3:

\[
F(s) = \int_1^3 2e^{-st}dt = 2\left[\frac{e^{-st}}{-s}\right]_1^3 = \frac{2}{s}\left(e^{-s}-e^{-3s}\right)
\]

### Paso 3. Por la tabla

\(\mathcal{L}\{u(t)\} = \frac1s\), y atrasar \(T\) multiplica por \(e^{-sT}\): \(\frac{2e^{-s}}{s}-\frac{2e^{-3s}}{s}\). Lo mismo.

### Paso 4. Una comprobación de sentido

Cuando \(s\to0\), el peso \(e^{-st}\) vale 1 y la transformada es el área: \(2\cdot2 = 4\). Con la fórmula: \(e^{-s}\approx1-s\) y \(e^{-3s}\approx1-3s\), así que \(\frac2s(2s) = 4\). Coincide.

### Paso 5. Compruébalo

`taller7.py`

```python
import numpy as np
from scipy.integrate import quad

f = lambda t: 2.0 if 1 <= t <= 3 else 0.0
for s in (0.001, 0.5, 1, 2):
    area = quad(lambda t: f(t) * np.exp(-s * t), 0, 5, points=[1, 3])[0]
    formula = 2 / s * (np.exp(-s) - np.exp(-3 * s))
    print(f"s = {s}: integral = {area:.5f}   fórmula = {formula:.5f}")
```

```bash
python3 taller7.py
```

```salida
s = 0.001: integral = 3.99201   fórmula = 3.99201
s = 0.5: integral = 1.53360   fórmula = 1.53360
s = 1: integral = 0.63618   fórmula = 0.63618
s = 2: integral = 0.13286   fórmula = 0.13286
```

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\frac2s(e^{-3s}-e^{-s})\) | Perdiste el signo del \(-s\) | Es negativo, y una señal positiva no puede dar área negativa. |
| \(\frac{4}{s}\) | Sumaste los escalones | El segundo **apaga**: va restando. |
| \(\frac{2}{s-1}\) | Confundiste atrasar con frenar | Atrasar multiplica por \(e^{-sT}\); frenar corre la \(s\). |

## Problemas de tu libro

Practica con Zill (9.ª ed.), secciones 7.1 y 7.2: transformar funciones desde la definición y con la tabla, y aplicar la transformada de derivadas. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).
