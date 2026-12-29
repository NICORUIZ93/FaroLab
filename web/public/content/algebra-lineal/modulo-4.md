# Módulo 4: Rango, independencia lineal y bases

Este capítulo responde una pregunta que en Control decide si un diseño es posible: **¿cuánta información independiente hay en un conjunto de vectores?** Si tienes tres sensores pero uno es la suma de los otros dos, en realidad tienes dos. Si tu actuador solo puede empujar en direcciones que no alcanzan a todo el estado, nunca podrás llevar el sistema a donde quieres. El **rango** lo mide. Cierra con el **Taller 4**: la prueba de controlabilidad de Ogata, aplicada a tres sistemas.

> 📖 **Lee en tu libro:** Lay, capítulo 1, sección 1.7; capítulo 2, secciones 2.8 y 2.9, y capítulo 4, secciones 4.3, 4.4 y 4.6 (PDF 73–79, 164–177 y 226–256).

**Vienes de:** [Módulo 3: Determinantes e inversa](/curso/algebra-lineal/3).

**Sigues con:** [Módulo 5: Autovalores, autovectores y diagonalización](/curso/algebra-lineal/5).

## Aprende construyendo

### Tema 1: Combinaciones lineales e independencia · Aplicación · 45 min

#### Explicación

![Comparación entre vectores linealmente independientes (cubren un plano) y linealmente dependientes (colineales en una recta)](/content/figures/math-editorial/al-m4-independencia-lineal.svg)

> 📖 Lay 1.7 (PDF 73–79). Estudia los **Ejemplos 1.7.1–1.7.3** (dependencia por reducción de filas) y **1.7.5–1.7.6** (por inspección).

**Para qué sirve:** saber si unas ecuaciones, sensores o actuadores aportan información nueva o repiten la que ya tienes.

**Combinación lineal.** Sumar vectores multiplicados por números: \(c_1\mathbf{v}_1 + c_2\mathbf{v}_2 + \dots\). En el Capítulo 1 viste que \(A\mathbf{x}\) es exactamente una combinación lineal de las columnas de \(A\) con pesos \(\mathbf{x}\). Por eso:

\[
A\mathbf{x} = \mathbf{b} \text{ tiene solución} \iff \mathbf{b} \text{ es combinación lineal de las columnas de } A
\]

**Independencia lineal.** Unos vectores son **linealmente independientes** si ninguno se puede obtener combinando los otros. Formalmente, si la única forma de lograr \(c_1\mathbf{v}_1 + \dots + c_k\mathbf{v}_k = \mathbf{0}\) es con todos los \(c_i = 0\).

#### Ejemplos

**Ejemplo.** ¿Son independientes \((1, 2, 3)\), \((2, 4, 6)\) y \((1, 0, 1)\)? No: el segundo es el doble del primero. Aunque haya tres vectores, solo «apuntan» en dos direcciones distintas.

**Cómo comprobarlo en general:** pon los vectores como columnas (o filas) de una matriz y elimina por Gauss. Si queda un pivote por vector, son independientes; si aparece una fila de ceros, hay dependencia.

**En el plano y en el espacio:** en \(\mathbb{R}^2\) nunca hay más de 2 vectores independientes; en \(\mathbb{R}^3\), nunca más de 3. Dos vectores son dependientes si y solo si son paralelos.

> **Error común:** pensar que vectores «distintos» son independientes. \((1, 2)\) y \((2, 4)\) son distintos pero paralelos: dependientes.

#### Comprueba que funciona

¿Son independientes \((1, 1)\) y \((1, -1)\)? Escribe \((3, 1)\) como combinación de ellos.

<details>
<summary>Ver solución</summary>

\(\det\begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix} = -2 \neq 0\): independientes. Resolviendo \(c_1(1, 1) + c_2(1, -1) = (3, 1)\): \(c_1 + c_2 = 3\), \(c_1 - c_2 = 1\) → \(c_1 = 2\), \(c_2 = 1\).

</details>

### Tema 2: Rango, espacio columna y espacio nulo · Aplicación · 45 min

#### Explicación

![Teorema de rango-nulidad: las n columnas de A se reparten entre r dimensiones del espacio fila/columna y (n-r) del espacio nulo](/content/figures/math-editorial/al-m4-rango-nulidad.svg)

> 📖 Lay 2.8 y 2.9 (PDF 164–177). Estudia los **Ejemplos 2.8.4–2.8.7** (espacio nulo y columna) y **2.9.3** (rango); en 4.6 (PDF 248–256), el **Ejemplo 4.6.2** y el teorema del rango.

**Para qué sirve:** el rango es **el** número que mide la información independiente de una matriz, y es la base de las pruebas de controlabilidad y observabilidad.

**Rango** de \(A\): el número de pivotes tras la eliminación de Gauss. Equivale al número de columnas independientes (y también al de filas independientes, curiosamente siempre coinciden).

**Espacio columna:** todos los \(\mathbf{b}\) que se pueden alcanzar como \(A\mathbf{x}\). Su dimensión es el rango.

**Espacio nulo:** todos los \(\mathbf{x}\) que cumplen \(A\mathbf{x} = \mathbf{0}\): las direcciones que la transformación **aplasta**. En un sistema físico, son combinaciones de entradas que no producen ningún efecto.

**Teorema del rango** (para \(A\) con \(n\) columnas):

\[
\boxed{\text{rango}(A) + \dim(\text{espacio nulo}) = n}
\]

Lo que no aporta dimensión a la salida se pierde en el espacio nulo.

#### Ejemplos

**Ejemplo.** \(A = \begin{pmatrix} 1 & 2 & 3 \\ 2 & 4 & 6 \\ 1 & 0 & 1 \end{pmatrix}\). La fila 2 es el doble de la 1, así que al eliminar queda una fila de ceros: **rango 2**. Por el teorema, el espacio nulo tiene dimensión \(3 - 2 = 1\). Resolviendo \(A\mathbf{x} = \mathbf{0}\) sale \(\mathbf{x} = t(-1, -1, 1)\). Compruébalo: \(-1 - 2 + 3 = 0\), \(-2 - 4 + 6 = 0\), \(-1 + 0 + 1 = 0\). ✓

**Rango y determinante:** una matriz \(n\times n\) tiene rango completo (\(n\)) si y solo si \(\det A \neq 0\).

> **Error común:** contar las filas que no son cero **antes** de eliminar. El rango se cuenta en la forma escalonada; antes, ninguna fila es cero y parece que todas aportan.

#### Comprueba que funciona

¿Qué rango tiene \(\begin{pmatrix} 1 & 2 & 1 \\ 0 & 1 & 1 \\ 1 & 3 & 2 \end{pmatrix}\)?

<details>
<summary>Ver solución</summary>

La fila 3 es la suma de las filas 1 y 2: al eliminar queda una fila de ceros. **Rango 2.**

</details>

### Tema 3: Bases y coordenadas · Aplicación · 35 min

#### Explicación

![Un mismo vector geométrico v expresado en la base canónica y en una base alternativa B mediante cambio de coordenadas](/content/figures/math-editorial/al-m4-bases-coordenadas.svg)

> 📖 Lay 2.9 y 4.4 (PDF 171–173 y 234–239). Estudia los **Ejemplos 2.9.1** (coordenadas en una base) y **4.4.1–4.4.4** (sistemas de coordenadas).

**Para qué sirve:** describir un vector con respecto a los ejes que más te convengan. En Control, elegir bien las variables de estado (la base) simplifica enormemente el sistema; el Capítulo 5 elige la base de los autovectores.

**Base** de un espacio: un conjunto de vectores **independientes** que **generan** todo el espacio (cualquier vector es combinación de ellos). En \(\mathbb{R}^n\), cualquier base tiene exactamente \(n\) vectores.

**Coordenadas** de \(\mathbf{v}\) en una base \(\{\mathbf{b}_1, \mathbf{b}_2\}\): los pesos \(c_1, c_2\) tales que \(\mathbf{v} = c_1\mathbf{b}_1 + c_2\mathbf{b}_2\). Con la base \(\{(1, 1), (1, -1)\}\), el vector \((3, 1)\) tiene coordenadas \((2, 1)\) (lo calculaste en el Tema 1). El vector es el mismo; cambian los números con que lo describes.

**Cambio de base en forma matricial:** si \(P\) tiene los vectores de la base como columnas, entonces \(\mathbf{v} = P\mathbf{c}\) y \(\mathbf{c} = P^{-1}\mathbf{v}\). Como los vectores de una base son independientes, \(P\) siempre tiene inversa.

#### Ejemplos

> **Error común:** creer que cualquier 2 vectores de \(\mathbb{R}^2\) son una base. Deben ser independientes: \((1, 2)\) y \((2, 4)\) no generan el plano, solo una recta.

#### Comprueba que funciona

¿Son \((1, 0, 0)\), \((1, 1, 0)\) y \((1, 1, 1)\) una base de \(\mathbb{R}^3\)?

<details>
<summary>Ver solución</summary>

Como columnas forman una matriz triangular con diagonal \((1, 1, 1)\): \(\det = 1 \neq 0\). Son independientes y son 3: **sí, son una base**.

</details>

### Tema 4: Espacios vectoriales y subespacios · Aplicación · 40 min

#### Explicación

![Las tres condiciones obligatorias de un subespacio vectorial: contiene al cero, cerrado bajo suma y cerrado bajo multiplicación escalar](/content/figures/math-editorial/al-m4-subespacios-axiomas.svg)

**Para qué sirve:** las señales, los polinomios y las soluciones de una ecuación diferencial se suman y se escalan igual que las flechas. Al verlos como vectores, todo lo aprendido sirve también para ellos.

**Espacio vectorial.** Es un conjunto donde puedes **sumar** dos elementos y **multiplicar** uno por un número, y el resultado sigue dentro del conjunto. Además se cumplen las reglas usuales: el orden de la suma no importa, existe el cero y cada elemento tiene su opuesto.

**Subespacio.** Es una parte del espacio que ya es un espacio por sí sola. Se comprueban tres cosas:

1. Contiene el vector cero.
2. La suma de dos de sus elementos sigue dentro.
3. Un múltiplo de un elemento sigue dentro.

#### Ejemplos

**Ejemplo resuelto 1.** La recta \(y = 2x\) en el plano **sí** es subespacio: contiene \((0,0)\); \((1,2) + (3,6) = (4,8)\) cumple \(y = 2x\); y \(5\cdot(1,2) = (5,10)\) también.

**Ejemplo resuelto 2.** La recta \(y = 2x + 1\) **no** lo es: el punto \((0,0)\) no está.

**Ejemplo resuelto 3.** Los polinomios de grado 2 o menor forman un espacio de **dimensión 3**, con base \(\{1, x, x^2\}\): tres números describen cada polinomio.

**Por qué importa el cero.** Si multiplicas cualquier elemento por 0 obtienes el vector cero, así que un conjunto cerrado al escalar tiene que contenerlo.

> **Error común:** creer que toda recta es un subespacio. Solo las que pasan por el origen.

#### Comprueba que funciona

¿Es subespacio el conjunto de vectores \((x, y)\) con \(x \ge 0\)?

<details>
<summary>Ver solución</summary>

No. \((1,0)\) está dentro, pero \(-1\cdot(1,0) = (-1,0)\) queda fuera: no es cerrado al multiplicar por números negativos.

</details>

### Tema 5: Transformaciones lineales · Aplicación · 40 min

#### Explicación

![Una transformación lineal T(x) = Ax preserva el origen, las líneas rectas y el paralelismo, y queda definida por T(e1) y T(e2)](/content/figures/math-editorial/al-m4-transformacion-lineal.svg)

**Para qué sirve:** un sistema es lineal cuando la respuesta a una suma de entradas es la suma de las respuestas. Es la condición que permite usar matrices y función de transferencia.

**Definición.** \(T\) es lineal si para todos los vectores \(\mathbf{u}, \mathbf{v}\) y todo número \(c\):

\[
T(\mathbf{u} + \mathbf{v}) = T(\mathbf{u}) + T(\mathbf{v}), \qquad T(c\,\mathbf{u}) = c\,T(\mathbf{u})
\]

#### Ejemplos

**Ejemplo resuelto.** La derivada es lineal: \((f+g)' = f' + g'\) y \((cf)' = c f'\). Sobre los polinomios \(a + bx + cx^2\) produce \(b + 2cx\). En la base \(\{1, x, x^2\}\) es la matriz

\[
D = \begin{pmatrix} 0 & 1 & 0 \\ 0 & 0 & 2 \\ 0 & 0 & 0 \end{pmatrix}
\]

Para \(p = 3 + 5x + 4x^2\), los coeficientes son \((3,5,4)\) y \(D\,p = (5, 8, 0)\), es decir \(5 + 8x\). ✓

**Cómo se arma la matriz.** Cada columna es lo que la transformación le hace a un vector de la base.

**Contraejemplo.** \(T(x) = 2x + 1\) no es lineal aunque su gráfica sea recta: \(T(0) = 1\), y toda transformación lineal envía el cero al cero.

> **Error común:** llamar lineal a \(y = mx + b\) con \(b \neq 0\). En álgebra lineal eso es una función **afín**.

#### Comprueba que funciona

¿Es lineal \(T(x, y) = (x + y,\; 3x)\)? Escribe su matriz.

<details>
<summary>Ver solución</summary>

Sí: cada salida es una combinación de \(x\) e \(y\) sin constantes ni potencias. Su matriz es \(\begin{pmatrix} 1 & 1 \\ 3 & 0 \end{pmatrix}\).

</details>

### Tema 6: Ortogonalización de Gram-Schmidt · Integración · 40 min

#### Explicación

![Proceso de Gram-Schmidt: al restar de v2 su proyección sobre u1 se obtiene un vector u2 perpendicular a u1](/content/figures/math-editorial/al-m4-gram-schmidt.svg)

**Para qué sirve:** convierte una base cualquiera en una con vectores perpendiculares, donde cada coordenada se calcula por separado con un producto punto.

**Idea.** Al segundo vector se le quita la parte que apunta como el primero. Esa parte es su **proyección**.

**Método.**

1. \(\mathbf{u}_1 = \mathbf{v}_1\).
2. \(\mathbf{u}_2 = \mathbf{v}_2 - \dfrac{\mathbf{v}_2\cdot\mathbf{u}_1}{\mathbf{u}_1\cdot\mathbf{u}_1}\,\mathbf{u}_1\).
3. Para cada vector siguiente, resta sus proyecciones sobre **todos** los \(\mathbf{u}\) anteriores.
4. Si quieres longitud 1, divide cada \(\mathbf{u}\) entre su norma.

#### Ejemplos

**Ejemplo resuelto.** \(\mathbf{v}_1 = (3, 4)\), \(\mathbf{v}_2 = (2, 1)\).

1. \(\mathbf{u}_1 = (3,4)\), con \(\mathbf{u}_1\cdot\mathbf{u}_1 = 25\).
2. \(\mathbf{v}_2\cdot\mathbf{u}_1 = 6 + 4 = 10\).
3. \(\mathbf{u}_2 = (2,1) - \dfrac{10}{25}(3,4) = (0{,}8,\; -0{,}6)\).
4. Comprueba: \(3\cdot 0{,}8 + 4\cdot(-0{,}6) = 0\). ✓
5. Normalizados: \(\mathbf{e}_1 = (0{,}6, 0{,}8)\) y \(\mathbf{e}_2 = (0{,}8, -0{,}6)\).

**Por qué funciona.** Al restar la proyección, lo que queda no tiene componente en la dirección de \(\mathbf{u}_1\), o sea que es perpendicular.

> **Error común:** restar la proyección sobre los \(\mathbf{v}\) originales en vez de sobre los \(\mathbf{u}\) ya corregidos.

#### Comprueba que funciona

Ortogonaliza \(\mathbf{v}_1 = (1,1)\), \(\mathbf{v}_2 = (2,0)\).

<details>
<summary>Ver solución</summary>

\(\mathbf{u}_1 = (1,1)\). La proyección de \((2,0)\) es \(\frac{2}{2}(1,1) = (1,1)\), así que \(\mathbf{u}_2 = (1,-1)\). Producto punto: \(1 - 1 = 0\). ✓

</details>

### Tema 7: Mínimos cuadrados: ajustar una recta a las medidas · Integración · 45 min

#### Explicación

![Ajuste por mínimos cuadrados con residuos verticales](/content/figures/math-editorial/al-minimos-cuadrados.svg)

Observa que la recta óptima minimiza la suma de los cuadrados de los segmentos verticales `e_i`.

**Para qué sirve:** para calibrar un sensor. Tienes más medidas que incógnitas, con ruido, y ninguna recta pasa por todas.

**El problema.** \(A\mathbf{x} = \mathbf{b}\) no tiene solución. Se busca el \(\mathbf{x}\) que hace más pequeña la suma de los errores al cuadrado, \(\|A\mathbf{x} - \mathbf{b}\|^2\).

**Ecuaciones normales.**

\[
\boxed{A^{T}A\,\mathbf{x} = A^{T}\mathbf{b}}
\]

**Por qué.** El mejor \(A\mathbf{x}\) es la proyección de \(\mathbf{b}\) sobre el espacio columna. Entonces el error \(\mathbf{b} - A\mathbf{x}\) es perpendicular a todas las columnas: \(A^{T}(\mathbf{b} - A\mathbf{x}) = 0\).

#### Ejemplos

**Ejemplo resuelto.** Ajusta \(y = m t + c\) a los puntos \((0,1)\), \((1,3)\), \((2,4)\).

1. \(A = \begin{pmatrix} 0 & 1 \\ 1 & 1 \\ 2 & 1 \end{pmatrix}\), \(\mathbf{b} = (1,3,4)\).
2. \(A^{T}A = \begin{pmatrix} 5 & 3 \\ 3 & 3 \end{pmatrix}\), \(A^{T}\mathbf{b} = (11, 8)\).
3. Resta las ecuaciones: \(2m = 3\), así que \(m = 1{,}5\) y \(c = \dfrac{8 - 3(1{,}5)}{3} = \dfrac{7}{6} \approx 1{,}167\).
4. Los errores son \(-\tfrac16, \tfrac13, -\tfrac16\): suman cero, como debe ser cuando hay término independiente.

> **Error común:** olvidar la columna de unos. Sin ella obligas a la recta a pasar por el origen.

#### Comprueba que funciona

Ajusta una constante \(y = c\) a las medidas 4,9; 5,1; 5,3.

<details>
<summary>Ver solución</summary>

\(A\) es una columna de unos: \(3c = 15{,}3\), así que \(c = 5{,}1\). Mínimos cuadrados con una constante es el promedio.

</details>

## Taller 4: ¿Es controlable este sistema?

> **Qué vas a resolver:** un sistema en variables de estado \(\dot{\mathbf{x}} = A\mathbf{x} + B\mathbf{u}\) es **controlable** si con la entrada \(\mathbf{u}\) puedes llevar el estado a cualquier valor. Ogata da una prueba que es puro álgebra lineal: calcular el rango de una matriz. La vas a aplicar a tres sistemas, a mano y con NumPy.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy 2. Las salidas son reales.

[Laboratorio interactivo: vectores independientes y rango (Pestaña 4)](/visuals/temas/ingenieria/algebra-lineal-lab.html#rango)

### Paso 0. La prueba de controlabilidad

Para un sistema con \(n\) estados, se arma la **matriz de controlabilidad** poniendo lado a lado \(B\), \(AB\), \(A^2B\), …, \(A^{n-1}B\):

\[
\mathcal{C} = \begin{bmatrix} B & AB & A^2B & \cdots & A^{n-1}B \end{bmatrix}
\]

\[
\boxed{\text{El sistema es controlable} \iff \text{rango}(\mathcal{C}) = n}
\]

**Por qué tiene sentido:** \(B\) es la dirección en que la entrada empuja directamente al estado; \(AB\) es hacia dónde lleva el sistema ese empujón un instante después; \(A^2B\), después de eso. Si todas esas direcciones juntas generan el espacio completo (rango \(n\)), puedes alcanzar cualquier estado. Si no, hay direcciones a las que la entrada nunca llega.

### Paso 1. Un motor de corriente continua (a mano)

\[
A = \begin{pmatrix} 0 & 1 \\ -2 & -3 \end{pmatrix}, \qquad B = \begin{pmatrix} 0 \\ 1 \end{pmatrix}
\]

(Estados: posición y velocidad; la entrada es la tensión que acelera).

1. \(AB = \begin{pmatrix} 0\cdot 0 + 1\cdot 1 \\ -2\cdot 0 - 3\cdot 1 \end{pmatrix} = \begin{pmatrix} 1 \\ -3 \end{pmatrix}\).
2. \(\mathcal{C} = \begin{pmatrix} 0 & 1 \\ 1 & -3 \end{pmatrix}\).
3. \(\det\mathcal{C} = 0 - 1 = -1 \neq 0\): rango 2 = \(n\). **Controlable.**

La entrada empuja la velocidad, y la velocidad cambia la posición: llegas a las dos.

### Paso 2. Dos tanques sin conexión (a mano)

\[
A = \begin{pmatrix} -1 & 0 \\ 0 & -2 \end{pmatrix}, \qquad B = \begin{pmatrix} 1 \\ 0 \end{pmatrix}
\]

(Dos tanques que se vacían solos; la bomba solo llena el primero y los tanques no están conectados).

1. \(AB = \begin{pmatrix} -1 \\ 0 \end{pmatrix}\).
2. \(\mathcal{C} = \begin{pmatrix} 1 & -1 \\ 0 & 0 \end{pmatrix}\): la segunda fila es cero.
3. Rango 1 < 2. **No controlable.**

La lectura física es inmediata: la bomba no tiene ninguna forma de cambiar el nivel del segundo tanque. El álgebra lo detecta sin dibujar el sistema. Ningún controlador, por bueno que sea, lo resolverá: hay que **rediseñar la planta** (conectar los tanques o poner otra bomba).

### Paso 3. Un sistema de tercer orden (a mano)

\[
A = \begin{pmatrix} 0 & 1 & 0 \\ 0 & 0 & 1 \\ -6 & -11 & -6 \end{pmatrix}, \qquad B = \begin{pmatrix} 0 \\ 0 \\ 1 \end{pmatrix}
\]

1. \(AB = \) tercera columna de \(A\) \(= (0, 1, -6)\).
2. \(A^2B = A(AB) = (1,\ -6,\ 0 - 11 + 36) = (1, -6, 25)\).
3. \(\mathcal{C} = \begin{pmatrix} 0 & 0 & 1 \\ 0 & 1 & -6 \\ 1 & -6 & 25 \end{pmatrix}\). Es «triangular invertida» con unos en la antidiagonal: \(\det = -1 \neq 0\). Rango 3. **Controlable.**

Esta forma de \(A\) (la llamada forma canónica controlable) sale directamente del polinomio \(s^3 + 6s^2 + 11s + 6\), y siempre es controlable.

### Paso 4. Comprueba con NumPy

**Archivo:** `taller4.py`

```python
import numpy as np

def controlabilidad(A, B):
    n = A.shape[0]
    columnas = [B]
    for _ in range(n - 1):
        columnas.append(A @ columnas[-1])
    return np.hstack(columnas)

casos = {
    "motor (2 estados)": (np.array([[0.0, 1.0], [-2.0, -3.0]]), np.array([[0.0], [1.0]])),
    "dos tanques sin conexión": (np.array([[-1.0, 0.0], [0.0, -2.0]]), np.array([[1.0], [0.0]])),
    "tercer orden": (np.array([[0.0, 1.0, 0.0], [0.0, 0.0, 1.0], [-6.0, -11.0, -6.0]]), np.array([[0.0], [0.0], [1.0]])),
}
for nombre, (A, B) in casos.items():
    C = controlabilidad(A, B)
    r = np.linalg.matrix_rank(C)
    n = A.shape[0]
    print(f"{nombre}: rango {r} de {n} ->", "CONTROLABLE" if r == n else "NO controlable")
    print(C)
```

```bash
python3 taller4.py
```

**Salida real:**
```text
motor (2 estados): rango 2 de 2 -> CONTROLABLE
[[ 0.  1.]
 [ 1. -3.]]
dos tanques sin conexión: rango 1 de 2 -> NO controlable
[[ 1. -1.]
 [ 0.  0.]]
tercer orden: rango 3 de 3 -> CONTROLABLE
[[ 0.  0.  1.]
 [ 0.  1. -6.]
 [ 1. -6. 25.]]
```

`np.hstack` pega columnas lado a lado; `matrix_rank` cuenta las direcciones independientes (con una tolerancia para el redondeo). Las tres matrices coinciden con las que calculaste.

### Paso 5. Arregla el sistema no controlable

Conecta los tanques: ahora el primero alimenta al segundo, y \(A = \begin{pmatrix} -1 & 0 \\ 1 & -2 \end{pmatrix}\). Repite el Paso 2: \(AB = (-1, 1)\), \(\mathcal{C} = \begin{pmatrix} 1 & -1 \\ 0 & 1 \end{pmatrix}\), \(\det = 1\). **Ahora sí es controlable**: un solo número en la matriz (la conexión) cambió la conclusión.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(AB = (0, -2)\) en el Paso 1 | Multiplicaste por la primera columna de \(B\) mal, o calculaste \(BA\) | \(AB\) es la matriz por el vector: fila por columna. |
| \(\mathcal{C}\) sale \(2\times 1\) | Pusiste \(B\) y \(AB\) uno debajo del otro | Van **lado a lado** como columnas. |
| `matrix_rank` da 2 en los tanques | Copiaste mal \(A\) o \(B\) | Comprueba que \(B = [[1],[0]]\) y que \(A\) no tiene términos cruzados. |
| `ValueError` en `hstack` | `B` es un vector plano `[0, 1]` | Escríbelo como columna: `np.array([[0.0], [1.0]])`. |

### Retos para afianzar

1. En el motor, cambia la entrada a \(B = (1, 0)^T\) (empujar la posición directamente). ¿Sigue siendo controlable?
2. Con \(A = \begin{pmatrix} -1 & 0 \\ 0 & -1 \end{pmatrix}\) (dos tanques **idénticos** sin conexión) y \(B = (1, 1)^T\) (la bomba llena los dos a la vez), ¿es controlable? Interpreta.
3. La prueba dual, de **observabilidad**, usa \(\mathcal{O} = \begin{bmatrix} C \\ CA \\ \vdots \end{bmatrix}\) con la matriz de medida \(C\). Si en los dos tanques solo mides el nivel del primero, \(C = (1\ \ 0)\), ¿puedes saber el nivel del segundo?

<details>
<summary>Ver las respuestas</summary>

1. \(AB = (0,\ -2)^T\) y \(\mathcal C = \begin{pmatrix}1&0\\0&-2\end{pmatrix}\), con determinante \(-2\). Sí es controlable.
2. \(AB = (-1, -1)^T\), que es \(-B\): rango 1. **No** es controlable. Los dos tanques reciben lo mismo y se vacían igual, así que nunca podrás darles niveles distintos.
3. \(CA = (-1\ \ 0)\) y \(\mathcal O = \begin{pmatrix}1&0\\-1&0\end{pmatrix}\): rango 1. No puedes: el segundo tanque no deja ninguna huella en lo que mides. Haría falta otro sensor o conectar los tanques.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
¿Son independientes \((2, -1)\) y \((-4, 2)\)?

<details>
<summary>Ver solución paso a paso</summary>

\((-4, 2) = -2(2, -1)\): son paralelos, **dependientes**. También: \(\det\begin{pmatrix} 2 & -4 \\ -1 & 2 \end{pmatrix} = 4 - 4 = 0\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
¿Cuál es el rango de \(\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\)?

<details>
<summary>Ver solución paso a paso</summary>

\(\det = 4 - 6 = -2 \neq 0\): **rango 2** (completo).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Halla el espacio nulo de \(\begin{pmatrix} 1 & -2 \\ -3 & 6 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(F_2 \leftarrow F_2 + 3F_1\): fila de ceros. Queda \(x - 2y = 0\).
2. \(x = 2y\): el espacio nulo es \(\mathbf{t(2, 1)}\). Comprueba: \((2 - 2, -6 + 6) = (0, 0)\). ✓

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Escribe \((5, 1)\) en la base \(\{(1, 1), (1, -1)\}\).

<details>
<summary>Ver solución paso a paso</summary>

\(c_1 + c_2 = 5\), \(c_1 - c_2 = 1\) → \(\mathbf{c_1 = 3,\ c_2 = 2}\). Comprueba: \(3(1, 1) + 2(1, -1) = (5, 1)\). ✓

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
¿Es controlable \(A = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix}\), \(B = \begin{pmatrix} 0 \\ 1 \end{pmatrix}\) (un doble integrador: una masa que empujas)?

<details>
<summary>Ver solución paso a paso</summary>

1. \(AB = (1, 0)\).
2. \(\mathcal{C} = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}\), \(\det = -1\). **Controlable**: empujando puedes llevar la masa a cualquier posición con cualquier velocidad.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «Tengo 3 vectores en \(\mathbb{R}^3\), así que forman una base».

<details>
<summary>Ver solución paso a paso</summary>

Además de ser 3, deben ser independientes. \((1, 2, 3)\), \((2, 4, 6)\), \((1, 0, 1)\) son 3 vectores de \(\mathbb{R}^3\) pero tienen rango 2: generan solo un plano, **no son base**.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen respuesta al final del libro; los marcados [M] son para hacer con computadora (NumPy te sirve).

| Sección de Lay | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 1.7 Independencia lineal | 78 | 1–8 ¿independientes? · 9–14 valores de h · 15–20 por inspección | 1–19 impares | 531 |
| 2.8 Subespacios de Rⁿ | 169 | 1–4 ¿subespacio? · 5–14 Col A y Nul A · 15–20 bases | 1–19 impares | 539 |
| 2.9 Dimensión y rango | 175 | 1–6 coordenadas · 9–16 bases, dimensión y rango | 1–15 impares | 539 |
| 4.3 Conjuntos independientes; bases | 231 | 1–12 ¿es base? · 13–18 bases de espacios generados | 1–17 impares | 544 |
| 4.4 Sistemas de coordenadas | 240 | 1–8 vectores de coordenadas · 9–12 cambio de coordenadas | 1–11 impares | 545 |
| 4.6 Rango | 254 | 1–4 bases de fila, columna y nulo · 5–16 teorema del rango | 1–15 impares | 546 |

## Autoevaluación del capítulo

```practica
id: rank-dep
pregunta: ¿Cuál es el rango de \(\begin{pmatrix}1&2\\2&4\end{pmatrix}\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: La fila 2 es el doble de la fila 1: son dependientes.
solucion: Rango 1: solo una fila independiente.
paso: Rango 1: solo una fila independiente.
paso: Resultado comprobado: 1.
```

```practica
id: rank-ind
pregunta: ¿Cuál es el rango de \(\begin{pmatrix}1&0\\0&1\end{pmatrix}\)?
respuesta: 2
unidad: 
tolerancia: 0
pista: Las dos filas son independientes.
solucion: Rango 2: base de \(\mathbb{R}^2\).
paso: Rango 2: base de \(\mathbb{R}^2\).
paso: Resultado comprobado: 2.
```
