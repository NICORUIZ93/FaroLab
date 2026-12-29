# Módulo 6: Ecuaciones no homogéneas y coeficientes indeterminados

**Objetivo:** resolver \(a y'' + b y' + c y = f(x)\) combinando la solución homogénea \(y_h\) con una solución particular \(y_p\) hallada por coeficientes indeterminados, incluyendo el caso de traslape con la homogénea.

**Vienes de:** [Módulo 5: Ecuaciones homogéneas de segundo orden](/curso/ecuaciones-diferenciales/5).

**Sigues con:** [Módulo 7: La transformada de Laplace: definición, tabla y propiedades](/curso/ecuaciones-diferenciales/7).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), sección 4.4 «Coeficientes indeterminados». (Los ejemplos de abajo están verificados con cálculo simbólico.)

**Necesitas:** resolver la ecuación homogénea de segundo orden ([capítulo 5](/curso/ecuaciones-diferenciales/5)) y derivar polinomios, exponenciales y senos/cosenos.

**Al terminar podrás:**
- Explicar por qué la solución general es \(y = y_h + y_p\).
- Elegir la forma correcta de \(y_p\) según el término \(f(x)\).
- Hallar los coeficientes sustituyendo \(y_p\) en la ecuación.
- Reconocer y corregir el caso de traslape multiplicando por \(x\).

## Aprende construyendo

### Tema 1: La estructura de la solución · Aplicación · 20 min

#### Explicación

Para una ecuación **no homogénea** \(a y'' + b y' + c y = f(x)\) (con \(f(x)\neq 0\)), la solución general es la suma de dos partes (Zill, sección 4.4):

\[
y = y_h + y_p
\]

donde \(y_h\) es la solución general de la ecuación homogénea asociada (la del capítulo 5, con \(f=0\)) y \(y_p\) es **una** solución particular cualquiera de la ecuación completa. La razón: al sustituir \(y_h+y_p\), la parte \(y_h\) aporta \(0\) y \(y_p\) aporta \(f(x)\).

![Principio de superposición para EDO lineales no homogéneas: solución general y = yh + yp](/content/figures/math-editorial/ed-m6-estructura-yh-yp.svg)

#### Ejemplos

```pasos
titulo: Separar homogénea y particular
paso: Para \(y'' - 3y' + 2y = e^{3x}\): homogénea \(r^{2}-3r+2=0 \to r=1,2\), así \(y_h = C_1 e^{x} + C_2 e^{2x}\).
paso: Falta sumar una particular \(y_p\) (tema siguiente): \(y = y_h + y_p\).
```

#### Comprueba que funciona

Para \(y'' - 3y' + 2y = e^{3x}\), primero halla \(y_h\): la característica \(r^2-3r+2=0\) da \(r=1,2\), así \(y_h = C_1 e^{x} + C_2 e^{2x}\). Falta solo \(y_p\).

### Tema 2: Elegir la forma de la solución particular · Aplicación · 30 min

#### Explicación

El método de **coeficientes indeterminados** propone para \(y_p\) una forma del mismo «tipo» que \(f(x)\), con coeficientes por determinar:

| \(f(x)\) | Forma propuesta de \(y_p\) |
|---|---|
| polinomio de grado \(n\) | \(A_n x^n + \dots + A_1 x + A_0\) |
| \(e^{kx}\) | \(A e^{kx}\) |
| \(\sin kx\) o \(\cos kx\) | \(A \cos kx + B \sin kx\) |

Se sustituye la forma en la ecuación y se igualan coeficientes para hallar las constantes.

![Tabla de elección de la forma de prueba yp para coeficientes indeterminados según la familia de g(x)](/content/figures/math-editorial/ed-m6-tabla-propuestas-yp.svg)

#### Ejemplos

```pasos
titulo: Proponer la forma de \(y_p\)
paso: Si \(f(x) = 4x^{2}\): \(y_p = Ax^{2} + Bx + C\).
paso: Si \(f(x) = e^{3x}\) y 3 no es raíz: \(y_p = A e^{3x}\).
```

#### Comprueba que funciona

Si \(f(x) = 4x^{2}\), propón \(y_p = Ax^{2} + Bx + C\) (polinomio completo de grado 2, aunque falten términos en \(f\)). Si \(f(x)=e^{3x}\), propón \(y_p = Ae^{3x}\).

### Tema 3: Resolver paso a paso · Aplicación · 40 min

#### Explicación

Por superposición lineal, la solución general de una EDO no homogénea es la suma \(y = y_h + y_p\), donde \(y_h\) resuelve el caso homogéneo y \(y_p\) es una solución particular que reproduce el término forzante \(f(x)\). El método de coeficientes indeterminados propone la forma de \(y_p\) según \(f(x)\) y determina sus coeficientes sustituyendo en la ecuación.

Con la solución homogénea ya hallada, se propone \(y_p\) del tipo de \(f(x)\), se sustituye en la ecuación completa y se despejan los coeficientes igualando término a término.

![Flujo completo en cinco pasos para resolver una EDO no homogénea por coeficientes indeterminados](/content/figures/math-editorial/ed-m6-flujo-coef-indeterminados.svg)

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 3y' + 2y = e^{3x}\)
paso: **Homogénea.** \(r^{2}-3r+2=0 \Rightarrow r=1,2\); \(y_h = C_1 e^{x} + C_2 e^{2x}\).
paso: **Proponer \(y_p\).** Como \(f = e^{3x}\) y \(3\) no es raíz, \(y_p = A e^{3x}\).
paso: **Derivar.** \(y_p' = 3A e^{3x}\), \(y_p'' = 9A e^{3x}\).
paso: **Sustituir.** \(9A e^{3x} - 3(3A e^{3x}) + 2(A e^{3x}) = (9A - 9A + 2A)e^{3x} = 2A e^{3x}\).
paso: **Igualar a \(e^{3x}\).** \(2A = 1 \Rightarrow A = \tfrac{1}{2}\).
paso: **Solución general.** \(y = C_1 e^{x} + C_2 e^{2x} + \tfrac{1}{2}e^{3x}\). ✓
```

```pasos
titulo: Resolver \(y'' - 3y' + 2y = 4x^{2}\)
paso: **Homogénea.** \(y_h = C_1 e^{x} + C_2 e^{2x}\).
paso: **Proponer \(y_p\).** Polinomio de grado 2: \(y_p = Ax^{2}+Bx+C\).
paso: **Derivar.** \(y_p' = 2Ax+B\), \(y_p'' = 2A\).
paso: **Sustituir y agrupar.** \(2A - 3(2Ax+B) + 2(Ax^{2}+Bx+C) = 2Ax^{2} + (-6A+2B)x + (2A-3B+2C)\).
paso: **Igualar coeficientes con \(4x^{2}\).** \(2A=4\Rightarrow A=2\); \(-6A+2B=0\Rightarrow B=6\); \(2A-3B+2C=0\Rightarrow 4-18+2C=0\Rightarrow C=7\).
paso: **Solución general.** \(y = C_1 e^{x} + C_2 e^{2x} + 2x^{2} + 6x + 7\). ✓
```

#### Comprueba que funciona

Resuelve \(y'' - y = 3\) (constante). Propón \(y_p = A\): \(0 - A = 3 \Rightarrow A = -3\); con \(y_h = C_1 e^{x}+C_2 e^{-x}\), la general es \(y = C_1 e^{x} + C_2 e^{-x} - 3\).

### Tema 4: El caso de traslape (multiplicar por x) · Integración · 30 min

#### Explicación

Si la forma propuesta para \(y_p\) **ya aparece** en \(y_h\), sustituirla daría \(0 = f(x)\), un absurdo. La corrección: multiplicar la forma propuesta por \(x\) (o por \(x^{2}\) si aún coincide por una raíz doble).

![Efecto físico del traslape (resonancia pura): multiplicar yp por x produce una oscilación cuya amplitud crece linealmente x·sen(ωx)](/content/figures/math-editorial/ed-m6-traslape-resonancia.svg)

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 3y' + 2y = e^{x}\) (traslape)
paso: **Homogénea.** \(y_h = C_1 e^{x} + C_2 e^{2x}\).
paso: **Detectar el traslape.** \(f = e^{x}\) y \(e^{x}\) ya está en \(y_h\) (porque \(1\) es raíz). Proponer \(A e^{x}\) fallaría.
paso: **Corregir.** Multiplicar por \(x\): \(y_p = A x e^{x}\).
paso: **Derivar.** \(y_p' = A e^{x}(1+x)\), \(y_p'' = A e^{x}(2+x)\).
paso: **Sustituir.** \(A e^{x}(2+x) - 3A e^{x}(1+x) + 2A x e^{x} = A e^{x}\big[(2+x) - 3(1+x) + 2x\big] = A e^{x}(-1)\).
paso: **Igualar a \(e^{x}\).** \(-A = 1 \Rightarrow A = -1\).
paso: **Solución general.** \(y = C_1 e^{x} + C_2 e^{2x} - x e^{x}\). ✓
```

#### Comprueba que funciona

Antes de proponer \(y_p\), mira siempre \(y_h\): si el tipo de \(f(x)\) ya está entre las soluciones homogéneas, multiplica por \(x\) antes de sustituir.

### Tema 5: Variación de parámetros · Integración · 45 min

#### Explicación

**Para qué sirve:** resuelve la no homogénea cuando el lado derecho no es de los que admiten coeficientes indeterminados, como \(\tan x\) o \(1/x\).

**Fórmula.** Con la ecuación en forma estándar \(y'' + p y' + q y = f(x)\) y soluciones \(y_1, y_2\):

\[
y_p = -y_1\int \frac{y_2 f}{W}\,dx + y_2\int \frac{y_1 f}{W}\,dx
\]

![Método universal de variación de parámetros yp = u1 y1 + u2 y2 usando el Wronskiano cuando g(x) no es exponencial ni senoide](/content/figures/math-editorial/ed-m6-variacion-parametros.svg)

#### Ejemplos

**Ejemplo resuelto.** \(y'' - y = e^{x}\).

1. \(y_1 = e^{x}\), \(y_2 = e^{-x}\), \(W = -2\).
2. Primera integral: \(\int \dfrac{e^{-x}e^{x}}{-2}dx = -\dfrac{x}{2}\).
3. Segunda: \(\int \dfrac{e^{x}e^{x}}{-2}dx = -\dfrac{e^{2x}}{4}\).
4. \(y_p = \dfrac{x e^{x}}{2} - \dfrac{e^{x}}{4}\). El segundo término ya está en la homogénea, así que basta \(y_p = \dfrac{x e^{x}}{2}\).

**Por qué.** Se cambian las constantes \(c_1, c_2\) por funciones y se les impone la condición que simplifica el sistema.

> **Error común:** no dividir antes entre el coeficiente de \(y''\).

#### Comprueba que funciona

En \(2y'' + 8y = 6\tan 2x\), ¿cuál es \(f\)?

<details>
<summary>Ver solución</summary>

\(f = 3\tan 2x\), después de dividir entre 2.

</details>

## Taller 6: Resonancia, cuando la propuesta falla

> **Qué vas a resolver:** \(y''+9y = 6\cos3t\) desde el reposo. La propuesta normal no funciona; aprendes a detectarlo **antes** y a ver qué significa.

### Paso 1. La homogénea

\(r^2+9=0\), \(r=\pm3j\): \(y_h = C_1\cos3t+C_2\operatorname{sen}3t\).

### Paso 2. Detectar el choque

La fuerza es \(\cos3t\), y \(\cos3t\) **ya está** en \(y_h\). Si propones \(A\cos3t+B\operatorname{sen}3t\), el lado izquierdo da 0 y nunca 6. Se multiplica por \(t\): \(y_p = t(A\cos3t+B\operatorname{sen}3t)\).

### Paso 3. Sustituir

Al derivar dos veces, los términos con \(t\) se cancelan con \(9y_p\) y queda

\[
-6A\operatorname{sen}3t+6B\cos3t = 6\cos3t \;\Rightarrow\; A=0,\; B=1
\]

Desde el reposo, \(C_1=C_2=0\): \(y = t\operatorname{sen}3t\). La amplitud **crece** con el tiempo.

### Paso 4. Si la frecuencia es apenas otra

Con \(6\cos2t\) no hay choque: \(y_p = A\cos2t\), \(-4A+9A = 6\), \(A = 1{,}2\). La oscilación no crece.

### Paso 5. Compruébalo

`taller6.py`

```python
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

t = np.linspace(0, 15, 3000)
for w, y in ((3, t * np.sin(3 * t)), (2, 1.2 * (np.cos(2 * t) - np.cos(3 * t)))):
    num = solve_ivp(lambda s, v: [v[1], 6 * np.cos(w * s) - 9 * v[0]], (0, 15), [0, 0], t_eval=t, rtol=1e-10, atol=1e-10).y[0]
    print(f"fuerza a {w} rad/s: diferencia = {abs(num - y).max():.0e}   amplitud máxima = {abs(y).max():.1f}")
    plt.plot(t, y, label=f"empujón a {w} rad/s")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m6-resonancia.png")
```

```bash
python3 taller6.py
```

```salida
fuerza a 3 rad/s: diferencia = 4e-09   amplitud máxima = 14.1
fuerza a 2 rad/s: diferencia = 2e-09   amplitud máxima = 2.4
```

![Empujar a la frecuencia propia hace crecer la oscilación sin límite](./figures/m6-resonancia.png)

La fuerza tiene el mismo tamaño en los dos casos. Lo único distinto es el ritmo. Es lo que haces al empujar un columpio justo cuando regresa.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(0 = 6\cos3t\) | Propusiste algo que ya está en \(y_h\) | Multiplica la propuesta por \(t\). |
| Solo propusiste \(At\cos3t\) | Falta el seno | Con seno o coseno siempre van los dos. |
| \(C_1 = 0\) antes de sumar \(y_p\) | Aplicaste las condiciones a \(y_h\) sola | Primero suma \(y_h+y_p\); después, las condiciones. |

## Problemas de tu libro

Practica con Zill (9.ª ed.), sección 4.4, con términos \(f(x)\) de tipo polinomio, exponencial y trigonométrico, incluyendo casos de traslape. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).

## Autoevaluación del capítulo

```practica
id: edo6-forma
pregunta: Por coeficientes indeterminados, para \(y''+y=3x\) la forma de la solución particular \(y_p\) es...
opciones:
- \(A e^{x}\)
- [x] \(Ax+B\)
- \(A\cos x\)
- \(Ax^{2}\)
pista: \(y_p\) imita la forma del término no homogéneo (aquí, un polinomio de grado 1).
paso: El lado derecho \(3x\) es un polinomio de grado 1.
paso: Se propone \(y_p=Ax+B\) (polinomio del mismo grado).
```

```practica
id: edo6-resonancia
pregunta: Si el término no homogéneo YA es solución de la homogénea, la \(y_p\) propuesta se debe...
opciones:
- Dejar igual
- [x] Multiplicar por \(x\) (o \(x^2\)) para evitar la duplicación (resonancia)
- Cambiar a cero
- Derivar dos veces
pista: Si no, \(y_p\) se anularía al sustituir.
paso: Si la forma propuesta ya resuelve la homogénea, no aporta nada nuevo.
paso: Se multiplica por \(x\) (las veces necesarias) para independizarla.
```
