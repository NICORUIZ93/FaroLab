# Módulo 10: Soluciones en serie de potencias

**Objetivo:** resolver una ecuación diferencial proponiendo una serie de potencias \(y=\sum a_n x^n\), hallar la relación de recurrencia entre coeficientes y reconocer la función elemental que resulta.

**Vienes de:** [Módulo 9: Sistemas de ecuaciones diferenciales](/curso/ecuaciones-diferenciales/9).

**Sigues con:** [Módulo 11: Métodos numéricos (Euler y Runge-Kutta)](/curso/ecuaciones-diferenciales/11).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), capítulo 6 «Soluciones en serie de ecuaciones lineales». (Todas las series de abajo están verificadas con cálculo simbólico.)

**Necesitas:** las [series de Taylor](/curso/calculo/5) y derivar término a término. Este método resuelve ecuaciones que los capítulos anteriores no alcanzan, cuando no hay una fórmula cerrada sencilla.

**Al terminar podrás:**
- Proponer una solución en serie de potencias.
- Derivar la serie e insertarla en la ecuación.
- Obtener la relación de recurrencia entre coeficientes.
- Reconocer la función elemental a la que converge la serie.

## Aprende construyendo

### Tema 1: La idea de proponer una serie · Aplicación · 35 min

#### Explicación

Cuando una ecuación no tiene una solución elemental evidente, se propone que la solución sea una **serie de potencias** alrededor de un punto ordinario (Zill, sección 6.2):

\[
\boxed{y=\sum_{n=0}^{\infty} a_n x^n = a_0 + a_1 x + a_2 x^2 + \dots}
\]

La derivada se obtiene término a término:

\[
y'=\sum_{n=1}^{\infty} n\,a_n x^{n-1}.
\]

La idea es insertar \(y\) y \(y'\) en la ecuación, agrupar por potencias de \(x\) e igualar cada coeficiente a cero. Eso da una regla que liga cada coeficiente con el anterior: la **relación de recurrencia**.

![Propuesta en serie de potencias y(x) = Σ c_n x^n y sus derivadas y′, y″ alrededor de un punto ordinario x0 = 0](/content/figures/math-editorial/ed-m10-solucion-series-potencias.svg)

#### Ejemplos

```pasos
titulo: Preparar la serie para y' = y
paso: Propón \(y=\sum a_n x^n\).
paso: Deriva término a término: \(y'=\sum n\,a_n x^{n-1}\).
paso: La ecuación \(y'=y\) iguala las dos series potencia a potencia.
```

```practica
id: ser-primer-coef
pregunta: Si \(y=a_0+a_1 x+a_2 x^2+\dots\), ¿cuál es el coeficiente de \(x^0\) en \(y'\)? (escribe el subíndice del \(a\) que aparece)
respuesta: 1
unidad:
tolerancia: 0
pista: \(y'=a_1+2a_2 x+\dots\); mira el término constante.
paso: Al derivar, el término constante de \(y'\) es \(a_1\).
paso: Así que el coeficiente de \(x^0\) en \(y'\) es \(a_1\): el subíndice es 1.
```

#### Comprueba que funciona

Para \(y'=y\), la serie de \(y'\) empieza en \(a_1\) y la de \(y\) empieza en \(a_0\). Igualar los términos constantes da \(a_1=a_0\): el primer eslabón de la recurrencia.

### Tema 2: La relación de recurrencia · Integración · 45 min

#### Explicación

Igualar el coeficiente de \(x^n\) en ambos lados produce una fórmula que expresa \(a_{n+1}\) en función de \(a_n\). Para \(y'=y\), el coeficiente de \(x^n\) en \(y'\) es \((n+1)a_{n+1}\) y en \(y\) es \(a_n\), así que:

\[
\boxed{(n+1)\,a_{n+1}=a_n \quad\Rightarrow\quad a_{n+1}=\frac{a_n}{n+1}}
\]

Partiendo de \(a_0\), cada coeficiente sale del anterior. La constante \(a_0\) queda libre (es la condición inicial \(y(0)\)): una ecuación de primer orden tiene una constante arbitraria, igual que siempre.

![Propagación de coeficientes en una relación de recurrencia separando la rama par desde c0 y la rama impar desde c1](/content/figures/math-editorial/ed-m10-relacion-recurrencia.svg)

#### Ejemplos

```pasos
titulo: Resolver y' = y con la recurrencia
paso: La recurrencia es \(a_{n+1}=a_n/(n+1)\).
paso: Con \(a_0=1\), el siguiente es \(a_1=a_0/1=1\).
paso: El siguiente es \(a_2=a_1/2=1/2\).
paso: El siguiente es \(a_3=a_2/3=1/6\).
paso: Los coeficientes \(1,1,\tfrac12,\tfrac16,\dots\) son \(1/n!\): la serie es \(e^x\).
```

```practica
id: ser-a2
pregunta: Con la recurrencia \(a_{n+1}=a_n/(n+1)\) y \(a_0=1\), ¿cuánto vale \(a_2\)?
respuesta: 0.5
unidad:
tolerancia: 1%
pista: Calcula primero \(a_1\) y luego \(a_2=a_1/2\).
paso: Con \(a_0=1\), el coeficiente \(a_1=1/1=1\).
paso: Entonces \(a_2=a_1/2=1/2=0{,}5\).
```

#### Comprueba que funciona

Los coeficientes \(a_n=1/n!\) son exactamente los de la serie de Taylor de \(e^x\). La solución en serie reconstruye la función que ya conocías: \(y=a_0\,e^x\).

### Tema 3: Reconocer la función de la serie · Integración · 35 min

#### Explicación

Muchas series resultantes son funciones elementales disfrazadas. Conviene reconocer los patrones más comunes:

\[
e^{x}=\sum \frac{x^n}{n!}, \qquad \cos x=\sum \frac{(-1)^n x^{2n}}{(2n)!}, \qquad e^{x^2}=\sum \frac{x^{2n}}{n!}.
\]

Si la recurrencia salta de dos en dos (solo potencias pares, o solo impares), la función suele ser par o impar. Reconocer la serie permite cerrar el problema con una fórmula en vez de dejar la respuesta como suma infinita.

![Reconocimiento de las cuatro series de Maclaurin clásicas: e^x, cos x, sen x y 1/(1-x)](/content/figures/math-editorial/ed-m10-reconocer-series-maclaurin.svg)

#### Ejemplos

```pasos
titulo: Identificar la solución de y' = 2xy, y(0)=1
paso: La recurrencia liga \(a_{n}\) con \(a_{n-2}\) (salta de dos en dos).
paso: Los coeficientes pares reproducen \(1,1,\tfrac12,\tfrac16,\dots\) en \(x^2\).
paso: La serie \(1+x^2+\tfrac{x^4}{2}+\tfrac{x^6}{6}+\dots\) es \(e^{x^2}\).
```

```practica
id: ser-coseno
pregunta: La ecuación \(y''+y=0\) tiene como una solución la serie \(1-\tfrac{x^2}{2}+\tfrac{x^4}{24}-\dots\). ¿Qué función es? (1 = cos x, 0 = sen x)
respuesta: 1
unidad:
tolerancia: 0
pista: Empieza en 1 y solo tiene potencias pares.
paso: La serie empieza en 1 y solo tiene potencias pares con signos alternos.
paso: Ese es el desarrollo de \(\cos x\).
```

#### Comprueba que funciona

La solución de \(y'=2xy\) con \(y(0)=1\) es \(e^{x^2}\): su serie \(1+x^2+\tfrac{x^4}{2}+\dots\) tiene solo potencias pares, como corresponde a una función par.

### Tema 4: El método de Frobenius · Experto · 45 min

#### Explicación

**Para qué sirve:** resuelve ecuaciones cerca de un punto donde los coeficientes se disparan, como las de Bessel en cables y antenas.

**Punto singular regular.** En \(y'' + p y' + q y = 0\), el punto \(x = 0\) lo es si \(x p\) y \(x^2 q\) son finitos ahí.

**Método.** Prueba \(y = \sum a_n x^{n+r}\) con \(a_0 \ne 0\). El término de menor grado da la **ecuación indicial**:

\[
r(r-1) + p_0 r + q_0 = 0
\]

con \(p_0 = \lim xp\) y \(q_0 = \lim x^2q\).

![Método de Frobenius para puntos singulares regulares: propuesta y = x^r Σ c_n x^n y ecuación indicial](/content/figures/math-editorial/ed-m10-metodo-frobenius.svg)

#### Ejemplos

**Ejemplo resuelto.** \(2xy'' + y' + y = 0\).

1. En forma estándar \(p = \dfrac{1}{2x}\) y \(q = \dfrac{1}{2x}\), así que \(p_0 = \tfrac12\), \(q_0 = 0\).
2. \(r(r-1) + \tfrac12 r = 0\), con raíces \(r = 0\) y \(r = \tfrac12\).
3. Recurrencia: \(a_{n} = -\dfrac{a_{n-1}}{(n+r)(2n+2r-1)}\).
4. Con \(r = 0\): \(y_1 = 1 - x + \dfrac{x^2}{6} - \cdots\)

**Por qué el \(r\).** Permite que la solución arranque como \(\sqrt{x}\), algo que una serie de potencias enteras no puede.

> **Error común:** aplicar la serie corriente en un punto singular y perder una solución.

#### Comprueba que funciona

Halla el primer término tras \(a_0\) cuando \(r = \tfrac12\).

<details>
<summary>Ver solución</summary>

\(a_1 = -a_0/((3/2)(2)) = -a_0/3\).

</details>

### Tema 5: Ecuaciones en derivadas parciales: el calor en una barra · Experto · 50 min

#### Explicación

**Para qué sirve:** describe magnitudes que cambian en el espacio y en el tiempo: temperatura, ondas en una línea de transmisión.

**Ecuación del calor.** \(u_t = k\,u_{xx}\), con \(u(0,t) = u(L,t) = 0\) y \(u(x,0) = f(x)\).

**Separación de variables.**

1. Supón \(u = X(x)\,T(t)\).
2. Queda \(\dfrac{T'}{kT} = \dfrac{X''}{X} = -\lambda\). Cada lado depende de una variable distinta, así que ambos son constantes.
3. Con los extremos en cero: \(X_n = \operatorname{sen}(n\pi x/L)\).
4. \(T_n = e^{-k(n\pi/L)^2 t}\).

\[
u = \sum_{n=1}^{\infty} b_n \operatorname{sen}\frac{n\pi x}{L}\,e^{-k(n\pi/L)^2 t}
\]

![Ecuación del calor en una barra 1D ∂u/∂t = α ∂²u/∂x² resuelta por separación de variables y decaimiento exponencial de armónicos](/content/figures/math-editorial/ed-m10-edp-calor-barra.svg)

#### Ejemplos

**Ejemplo resuelto.** \(L = \pi\), \(k = 1\), \(f = 3\operatorname{sen} x\). Solo hay un término: \(u = 3e^{-t}\operatorname{sen} x\). Comprueba: \(u_t = -u\) y \(u_{xx} = -u\). ✓

> **Error común:** elegir \(\lambda\) negativo. Con extremos en cero solo da la solución nula.

#### Comprueba que funciona

Con \(f = \operatorname{sen} 2x\), ¿cuál es \(u\)?

<details>
<summary>Ver solución</summary>

\(u = e^{-4t}\operatorname{sen} 2x\). Los detalles finos se apagan antes.

</details>

## Taller 10: Una ecuación sin fórmula, resuelta con una serie

> **Qué vas a resolver:** la ecuación de Airy, \(y''= x\,y\), que aparece en óptica y en mecánica cuántica. Ninguna combinación de senos y exponenciales la resuelve; una serie sí.

### Paso 1. Proponer y derivar

\(y = \sum a_nx^n\), entonces \(y'' = \sum_{n\ge2}n(n-1)a_nx^{n-2}\) y \(x\,y = \sum a_nx^{n+1}\).

### Paso 2. Igualar la misma potencia

El coeficiente de \(x^k\) a la izquierda es \((k+2)(k+1)a_{k+2}\). A la derecha es \(a_{k-1}\).

- Con \(k=0\) no hay nada a la derecha: \(2a_2=0\), así que \(a_2=0\).
- Con \(k\ge1\): \(a_{k+2} = \frac{a_{k-1}}{(k+2)(k+1)}\). La regla **salta de tres en tres**.

### Paso 3. Los primeros términos

Con \(y(0)=1\), \(y'(0)=0\): \(a_0=1\), \(a_1=0\).

- \(a_3 = \frac{1}{3\cdot2} = \frac16\)
- \(a_6 = \frac{a_3}{6\cdot5} = \frac1{180}\)
- \(a_9 = \frac{a_6}{9\cdot8} = \frac1{12\,960}\)

\[
y \approx 1+\frac{x^3}{6}+\frac{x^6}{180}+\frac{x^9}{12\,960}
\]

En \(x=1\): \(1+0{,}16667+0{,}00556+0{,}00008 = 1{,}17230\).

### Paso 4. Compruébalo

`taller10.py`

```python
import numpy as np
from scipy.integrate import solve_ivp

def serie(x, terminos):
    a = {0: 1.0}
    for n in range(3, 3 * terminos, 3):
        a[n] = a[n - 3] / (n * (n - 1))
    return sum(c * x**n for n, c in a.items())

for x in (1.0, 2.0, 4.0):
    real = solve_ivp(lambda s, v: [v[1], s * v[0]], (0, x), [1, 0], rtol=1e-11, atol=1e-12).y[0, -1]
    print(f"x = {x}: real = {real:.5f}   " + "   ".join(f"{m} términos: {serie(x, m):.5f}" for m in (2, 4, 10)))
```

```bash
python3 taller10.py
```

```salida
x = 1.0: real = 1.17230   2 términos: 1.16667   4 términos: 1.17230   10 términos: 1.17230
x = 2.0: real = 2.73088   2 términos: 2.33333   4 términos: 2.72840   10 términos: 2.73088
x = 4.0: real = 68.17782   2 términos: 11.66667   4 términos: 54.64938   10 términos: 68.17775
```

Cerca de 0 bastan pocos términos. Al alejarte hacen falta más: con \(x=4\), cuatro términos se quedan muy cortos y diez aciertan.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(a_2 = \frac12\) | Pusiste el \(a_0\) a la derecha de \(x^0\) | \(x\,y\) empieza en \(x^1\): no hay término constante. |
| Regla que salta de dos en dos | No subiste el exponente al multiplicar por \(x\) | \(x\cdot x^n = x^{n+1}\). |
| Los valores se disparan lejos de 0 | Cortaste la serie muy pronto | Agrega términos hasta que el último no cambie el resultado. |

## Problemas de tu libro

Practica con Zill (9.ª ed.), capítulo 6: proponer series, hallar la relación de recurrencia y reconocer la función resultante, en puntos ordinarios. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).
