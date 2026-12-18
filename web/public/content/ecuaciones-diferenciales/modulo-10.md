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

### Tema 1: La idea de proponer una serie · Intermedio · 35 min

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

### Tema 2: La relación de recurrencia · Avanzado · 45 min

#### Explicación

Igualar el coeficiente de \(x^n\) en ambos lados produce una fórmula que expresa \(a_{n+1}\) en función de \(a_n\). Para \(y'=y\), el coeficiente de \(x^n\) en \(y'\) es \((n+1)a_{n+1}\) y en \(y\) es \(a_n\), así que:

\[
\boxed{(n+1)\,a_{n+1}=a_n \quad\Rightarrow\quad a_{n+1}=\frac{a_n}{n+1}}
\]

Partiendo de \(a_0\), cada coeficiente sale del anterior. La constante \(a_0\) queda libre (es la condición inicial \(y(0)\)): una ecuación de primer orden tiene una constante arbitraria, igual que siempre.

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

### Tema 3: Reconocer la función de la serie · Avanzado · 35 min

#### Explicación

Muchas series resultantes son funciones elementales disfrazadas. Conviene reconocer los patrones más comunes:

\[
e^{x}=\sum \frac{x^n}{n!}, \qquad \cos x=\sum \frac{(-1)^n x^{2n}}{(2n)!}, \qquad e^{x^2}=\sum \frac{x^{2n}}{n!}.
\]

Si la recurrencia salta de dos en dos (solo potencias pares, o solo impares), la función suele ser par o impar. Reconocer la serie permite cerrar el problema con una fórmula en vez de dejar la respuesta como suma infinita.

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

## Problemas de tu libro

Practica con Zill (9.ª ed.), capítulo 6: proponer series, hallar la relación de recurrencia y reconocer la función resultante, en puntos ordinarios. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).
