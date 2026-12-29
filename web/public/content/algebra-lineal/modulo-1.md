# Módulo 1: Matrices como transformaciones

Una matriz es una tabla de números, pero lo importante es lo que **hace**: transforma vectores. Rota, escala, refleja o proyecta. Con esa idea, el producto de matrices deja de ser una regla rara: es aplicar una transformación después de otra. En Control, la matriz \(A\) de \(\dot{\mathbf{x}} = A\mathbf{x}\) transforma el estado actual en su velocidad de cambio. Cierra con el **Taller 1**: calcular dónde queda la punta de un brazo robótico de dos eslabones.

> 📖 **Lee en tu libro:** Lay, capítulo 1, secciones 1.4, 1.8 y 1.9, y capítulo 2, sección 2.1 (PDF 52–60, 80–97 y 110–119).

**Vienes de:** [Módulo 0: Vectores y producto punto](/curso/algebra-lineal/0).

**Sigues con:** [Módulo 2: Sistemas Ax = b y eliminación de Gauss](/curso/algebra-lineal/2).

## Aprende construyendo

### Tema 1: Matrices y producto matriz por vector · Fundamentos · 40 min

#### Explicación

![Producto Ax como combinación lineal de las columnas de A ponderadas por las componentes de x](/content/figures/math-editorial/al-m1-matriz-por-vector.svg)

> 📖 Lay 1.4 (PDF 52–60): el producto \(A\mathbf{x}\) como combinación de columnas. Estudia los **Ejemplos 1.4.1** y **1.4.4** (regla fila-vector).

**Para qué sirve:** escribir un sistema de ecuaciones entero como \(A\mathbf{x} = \mathbf{b}\), y aplicar una transformación a un punto.

**Notación.** Una matriz \(m\times n\) tiene \(m\) filas y \(n\) columnas. \(a_{ij}\) es el elemento de la fila \(i\), columna \(j\).

**Producto matriz por vector: dos lecturas.**

\[
\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\begin{pmatrix} 1 \\ 1 \end{pmatrix}
\]

- **Por filas:** cada componente del resultado es el producto punto de una fila con el vector: \((1\cdot 1 + 2\cdot 1,\ 3\cdot 1 + 4\cdot 1) = (3, 7)\).
- **Por columnas (la que da la intuición):** el resultado es una combinación de las columnas, con pesos dados por el vector: \(1\begin{pmatrix} 1 \\ 3 \end{pmatrix} + 1\begin{pmatrix} 2 \\ 4 \end{pmatrix} = \begin{pmatrix} 3 \\ 7 \end{pmatrix}\).

**La consecuencia clave:** las **columnas** de una matriz son a dónde van los vectores \((1, 0)\) y \((0, 1)\). Si sabes a dónde manda esos dos, sabes la matriz entera.

**Sistemas en forma matricial.** El sistema del Taller 4 de Matemáticas Base:

\[
\begin{cases} 6I_1 - 4I_2 = 10 \\ -4I_1 + 8I_2 = -4 \end{cases}
\quad\Longleftrightarrow\quad
\underbrace{\begin{pmatrix} 6 & -4 \\ -4 & 8 \end{pmatrix}}_{A}\underbrace{\begin{pmatrix} I_1 \\ I_2 \end{pmatrix}}_{\mathbf{x}} = \underbrace{\begin{pmatrix} 10 \\ -4 \end{pmatrix}}_{\mathbf{b}}
\]

#### Ejemplos

> **Error común:** multiplicar una matriz \(2\times 3\) por un vector de 2 componentes. El número de **columnas** de la matriz debe ser igual al número de componentes del vector.

#### Comprueba que funciona

Calcula \(\begin{pmatrix} 2 & 0 & -1 \\ 1 & 3 & 2 \end{pmatrix}\begin{pmatrix} 1 \\ 2 \\ 3 \end{pmatrix}\).

<details>
<summary>Ver solución</summary>

Fila 1: \(2 + 0 - 3 = -1\). Fila 2: \(1 + 6 + 6 = 13\). Resultado \(\begin{pmatrix} -1 \\ 13 \end{pmatrix}\): una matriz \(2\times 3\) lleva vectores de 3 componentes a vectores de 2.

</details>

### Tema 2: Transformaciones geométricas: rotación, escala y reflexión · Fundamentos · 40 min

#### Explicación

![Transformación lineal del cuadrado unitario por rotación R(45 grados)](/content/figures/math-editorial/al-transformacion-rotacion.svg)

Observa que las dos columnas de `R(45°)` son exactamente las nuevas posiciones de `e_1` y `e_2`.

> 📖 Lay 1.8 y 1.9 (PDF 80–97). Estudia los **Ejemplos 1.8.4–1.8.5** (contracción y rotación) y **1.9.2–1.9.3** (matriz estándar de una transformación); las tablas de reflexiones y cortes están en PDF 90–93.

**Para qué sirve:** mover piezas en un robot o en una máquina CNC, girar ejes de coordenadas (la transformada de Park de los motores usa exactamente esto) y entender qué hace una matriz con solo mirarla.

**Rotación un ángulo \(\theta\).** ¿A dónde va \((1, 0)\)? A \((\cos\theta, \operatorname{sen}\theta)\). ¿Y \((0, 1)\)? A \((-\operatorname{sen}\theta, \cos\theta)\). Esas son las columnas:

\[
\boxed{R(\theta) = \begin{pmatrix} \cos\theta & -\operatorname{sen}\theta \\ \operatorname{sen}\theta & \cos\theta \end{pmatrix}}
\]

Con \(\theta = 90°\): \(R = \begin{pmatrix} 0 & -1 \\ 1 & 0 \end{pmatrix}\), y \((4, 0)\) va a \((0, 4)\). Es lo mismo que multiplicar por \(j\) (Matemáticas Base, Capítulo 5).

**Otras transformaciones útiles:**

| Matriz | Qué hace |
|---|---|
| \(\begin{pmatrix} 2 & 0 \\ 0 & 1 \end{pmatrix}\) | estira al doble en \(x\) |
| \(\begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}\) | refleja respecto al eje \(x\) |
| \(\begin{pmatrix} 1 & 1 \\ 0 & 1 \end{pmatrix}\) | cizalla (inclina) en \(x\) |
| \(\begin{pmatrix} 1 & 0 \\ 0 & 0 \end{pmatrix}\) | proyecta sobre el eje \(x\) (aplasta \(y\)) |
| \(I = \begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}\) | identidad: no cambia nada |

**Linealidad.** Todas estas transformaciones cumplen \(A(\mathbf{u} + \mathbf{v}) = A\mathbf{u} + A\mathbf{v}\) y \(A(k\mathbf{u}) = kA\mathbf{u}\): las rectas siguen siendo rectas y el origen no se mueve. Por eso se llaman **lineales**, y por eso los sistemas «lineales» de Control se pueden escribir con matrices.

#### Ejemplos

> **Error común:** escribir la rotación con el signo menos abajo. Compruébalo siempre con \(\theta = 90°\): \((1, 0)\) debe ir a \((0, 1)\), hacia **arriba** (giro antihorario).

#### Comprueba que funciona

¿Qué hace \(\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}\)? Aplícala a \((3, 1)\).

<details>
<summary>Ver solución</summary>

Manda \((1, 0)\) a \((0, 1)\) y viceversa: intercambia las coordenadas. \((3, 1) \to (1, 3)\). Es una reflexión respecto a la recta \(y = x\).

</details>

### Tema 3: Producto de matrices: componer transformaciones · Aplicación · 45 min

#### Explicación

> 📖 Lay 2.1 (PDF 110–119): producto de matrices como composición. Estudia los **Ejemplos 2.1.3–2.1.7**; el 2.1.7 muestra que \(AB \neq BA\).

**Para qué sirve:** encadenar movimientos (girar el hombro, luego el codo) y, en Control, conectar sistemas en serie.

**Qué significa \(AB\).** Aplicar primero \(B\) y después \(A\): \((AB)\mathbf{x} = A(B\mathbf{x})\). Se lee **de derecha a izquierda**, como las funciones \(f(g(x))\).

**Cómo se calcula.** El elemento \((i, j)\) de \(AB\) es el producto punto de la **fila \(i\)** de \(A\) con la **columna \(j\)** de \(B\). La regla sale de exigir que \((AB)\mathbf{x} = A(B\mathbf{x})\) para todo \(\mathbf{x}\).

\[
\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix} = \begin{pmatrix} 1\cdot 0 + 2\cdot 1 & 1\cdot 1 + 2\cdot 0 \\ 3\cdot 0 + 4\cdot 1 & 3\cdot 1 + 4\cdot 0 \end{pmatrix} = \begin{pmatrix} 2 & 1 \\ 4 & 3 \end{pmatrix}
\]

**Tamaños:** \((m\times n)(n\times p) = m\times p\). Las \(n\) del medio deben coincidir.

**No es conmutativo:** en general \(AB \neq BA\). Con las matrices anteriores, \(BA = \begin{pmatrix} 3 & 4 \\ 1 & 2 \end{pmatrix}\). Geométricamente: no es lo mismo girar y luego estirar que estirar y luego girar (lo verás en el taller).

**Transpuesta** \(A^T\): las filas pasan a ser columnas. \(\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}^T = \begin{pmatrix} 1 & 3 \\ 2 & 4 \end{pmatrix}\). Para una rotación, \(R^T\) es la rotación inversa (gira hacia atrás).

![Producto matricial AB visto como composición secuencial de transformaciones lineales: primero actúa B y luego A](/content/figures/math-editorial/al-m1-producto-composicion.svg)

#### Ejemplos

> **Error común:** multiplicar elemento a elemento (\(\begin{pmatrix} 1\cdot 0 & 2\cdot 1 \\ 3\cdot 1 & 4\cdot 0 \end{pmatrix}\)). El producto de matrices es **fila por columna**.

#### Comprueba que funciona

Calcula \(\begin{pmatrix} 2 & 0 & 1 \\ 1 & 3 & -1 \end{pmatrix}\begin{pmatrix} 1 & 2 \\ 0 & 1 \\ 4 & -1 \end{pmatrix}\).

<details>
<summary>Ver solución</summary>

Resultado \(2\times 2\). Fila 1 por columnas: \(2 + 0 + 4 = 6\); \(4 + 0 - 1 = 3\). Fila 2: \(1 + 0 - 4 = -3\); \(2 + 3 + 1 = 6\). \(\begin{pmatrix} 6 & 3 \\ -3 & 6 \end{pmatrix}\).

</details>

## Taller 1: La punta de un brazo robótico de dos eslabones

> **Qué vas a resolver:** un brazo plano con un hombro y un codo. Con matrices de rotación calcularás dónde queda la punta (lo que en robótica se llama **cinemática directa**), comprobarás que encadenar rotaciones es multiplicar matrices y verás por qué el orden importa.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy 2. Las salidas son reales.

[Laboratorio interactivo: deforma la cuadrícula con una matriz (Pestaña 2)](/visuals/temas/ingenieria/algebra-lineal-lab.html#transformar)

### Paso 0. El brazo

El primer eslabón mide \(L_1 = 4\ \text{dm}\) y gira \(\theta_1 = 30°\) desde el eje \(x\). El segundo mide \(L_2 = 3\ \text{dm}\) y gira \(\theta_2 = 45°\) **respecto al primero**. ¿Dónde queda la punta?

### Paso 1. Posición del codo (a mano)

El primer eslabón, sin girar, es \((4, 0)\). Gíralo 30°:

\[
\text{codo} = R(30°)\begin{pmatrix} 4 \\ 0 \end{pmatrix} = \begin{pmatrix} 4\cos 30° \\ 4\operatorname{sen}30° \end{pmatrix} = \begin{pmatrix} 3{,}464 \\ 2 \end{pmatrix}
\]

### Paso 2. Posición de la punta (a mano)

El segundo eslabón está girado \(\theta_1 + \theta_2 = 75°\) respecto al eje \(x\) (se suman porque va montado sobre el primero):

\[
R(75°)\begin{pmatrix} 3 \\ 0 \end{pmatrix} = \begin{pmatrix} 3\cos 75° \\ 3\operatorname{sen}75° \end{pmatrix} \approx \begin{pmatrix} 0{,}776 \\ 2{,}898 \end{pmatrix}
\]

\[
\text{punta} = \text{codo} + \begin{pmatrix} 0{,}776 \\ 2{,}898 \end{pmatrix} \approx \begin{pmatrix} 4{,}24 \\ 4{,}90 \end{pmatrix}
\]

**Comprobación por geometría:** la distancia de la base a la punta, por ley del coseno con el ángulo interior \(180° - 45°\), es \(\sqrt{4^2 + 3^2 + 2\cdot 4\cdot 3\cos 45°} \approx \sqrt{41{,}97} \approx 6{,}48\). Y \(\sqrt{4{,}24^2 + 4{,}90^2} \approx 6{,}48\). ✓

### Paso 3. Encadenar rotaciones es multiplicar

¿Por qué el segundo eslabón usa \(R(75°)\)? Porque girar 45° y después 30° es girar 75°: \(R(30°)R(45°) = R(75°)\). Compruébalo a mano en el elemento superior izquierdo: \(\cos 30°\cos 45° - \operatorname{sen}30°\operatorname{sen}45° = \cos 75°\). Es la fórmula del coseno de una suma (Matemáticas Base, Capítulo 8): **multiplicar matrices de rotación equivale a sumar ángulos**, igual que multiplicar complejos en polar.

### Paso 4. El orden importa

Una matriz \(S = \begin{pmatrix} 2 & 0 \\ 0 & 1 \end{pmatrix}\) estira al doble en \(x\). Aplica al punto \((4, 0)\) las dos órdenes posibles:

- \(SR(90°)\): primero gira → \((0, 4)\); después estira \(x\) → \((0, 4)\) (no hay nada que estirar).
- \(R(90°)S\): primero estira → \((8, 0)\); después gira → \((0, 8)\).

Resultados distintos: \(SR \neq RS\).

### Paso 5. Comprueba con NumPy

**Archivo:** `taller1.py`

```python
import numpy as np

def R(grados):
    t = np.radians(grados)
    return np.array([[np.cos(t), -np.sin(t)],
                     [np.sin(t),  np.cos(t)]])

np.set_printoptions(precision=3, suppress=True)

p = np.array([4.0, 0.0])
print("R(90) =\n", R(90))
print("R(90) @ p =", R(90) @ p)

L1, L2 = 4.0, 3.0
t1, t2 = 30, 45
codo = R(t1) @ np.array([L1, 0.0])
punta = codo + R(t1 + t2) @ np.array([L2, 0.0])
print("codo  =", codo)
print("punta =", punta)
print("distancia a la base =", round(np.linalg.norm(punta), 3))

print("R(30) @ R(45) == R(75)?", np.allclose(R(30) @ R(45), R(75)))
S = np.array([[2.0, 0.0], [0.0, 1.0]])
print("S @ R(90) =\n", S @ R(90))
print("R(90) @ S =\n", R(90) @ S)
```

```bash
python3 taller1.py
```

**Salida real:**
```text
R(90) =
 [[ 0. -1.]
 [ 1.  0.]]
R(90) @ p = [0. 4.]
codo  = [3.464 2.   ]
punta = [4.241 4.898]
distancia a la base = 6.478
R(30) @ R(45) == R(75)? True
S @ R(90) =
 [[ 0. -2.]
 [ 1.  0.]]
R(90) @ S =
 [[ 0. -1.]
 [ 2.  0.]]
```

`np.allclose` compara matrices tolerando los errores de redondeo de la computadora. Las dos últimas matrices son distintas: el orden importa.

### El resultado en una gráfica

![Los dos eslabones del brazo con el codo en 3,46 y 2 y la punta en 4,24 y 4,90](./figures/m1-brazo.png)

Cada eslabón es un vector girado. La posición de la punta es la suma de los dos, y eso es lo que hace el controlador de un robot cientos de veces por segundo.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| La punta da \((0{,}78; 2{,}90)\) | Olvidaste sumar el codo | La punta es codo **más** el segundo eslabón girado. |
| Usaste \(R(45°)\) para el segundo eslabón | El ángulo es relativo al primero | Se suma: \(30° + 45° = 75°\). |
| `R(90)` da números como `6.123e-17` | Redondeo de \(\cos 90°\) en la computadora | Es cero en la práctica; `suppress=True` lo muestra como `0.`. |
| `ValueError: matmul: Input operand ... mismatch` | Multiplicaste tamaños incompatibles | Revisa que columnas del primero = filas del segundo. |
| `np.cos(30)` da \(0{,}154\) | NumPy usa radianes | Convierte con `np.radians`. |

### Retos para afianzar

1. Con \(\theta_1 = 90°\) y \(\theta_2 = -90°\), ¿dónde queda la punta? Compruébalo a mano y con NumPy.
2. ¿Qué ángulos ponen la punta lo más lejos posible de la base? ¿Cuál es esa distancia máxima?
3. Calcula \(R(30°)^T R(30°)\) y explica el resultado.

<details>
<summary>Ver las respuestas</summary>

1. El codo queda en \((0, 4)\). El segundo eslabón apunta a \(90^\circ-90^\circ = 0^\circ\), así que suma \((3, 0)\): punta en \((3, 4)\), a 5 dm de la base.
2. \(\theta_2 = 0^\circ\), con el brazo estirado y cualquier \(\theta_1\). La distancia máxima es \(4+3 = 7\) dm.
3. Da la identidad. La transpuesta de una rotación gira lo mismo al revés, así que girar y deshacer deja todo como estaba.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Calcula \(\begin{pmatrix} 3 & -1 \\ 2 & 5 \end{pmatrix}\begin{pmatrix} 2 \\ 1 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Fila 1: \(6 - 1 = 5\).
2. Fila 2: \(4 + 5 = 9\). Resultado \(\mathbf{(5, 9)}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Escribe en forma \(A\mathbf{x} = \mathbf{b}\) el sistema \(x + y + z = 6\), \(2x - y + z = 3\), \(x + 2y - z = 2\).

<details>
<summary>Ver solución paso a paso</summary>

\(\begin{pmatrix} 1 & 1 & 1 \\ 2 & -1 & 1 \\ 1 & 2 & -1 \end{pmatrix}\begin{pmatrix} x \\ y \\ z \end{pmatrix} = \begin{pmatrix} 6 \\ 3 \\ 2 \end{pmatrix}\). Cada fila de \(A\) son los coeficientes de una ecuación.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Halla la matriz que manda \((1, 0)\) a \((2, 1)\) y \((0, 1)\) a \((-1, 3)\).

<details>
<summary>Ver solución paso a paso</summary>

Las imágenes son las columnas: \(\mathbf{\begin{pmatrix} 2 & -1 \\ 1 & 3 \end{pmatrix}}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Calcula \(AB\) y \(BA\) con \(A = \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\), \(B = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}\), y explica geométricamente la diferencia.

<details>
<summary>Ver solución paso a paso</summary>

1. \(AB = \begin{pmatrix} 2 & 1 \\ 4 & 3 \end{pmatrix}\): \(B\) a la derecha intercambia las **columnas** de \(A\).
2. \(BA = \begin{pmatrix} 3 & 4 \\ 1 & 2 \end{pmatrix}\): \(B\) a la izquierda intercambia las **filas** de \(A\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Demuestra que \(R(\theta)^T R(\theta) = I\).

<details>
<summary>Ver solución paso a paso</summary>

1. Elemento (1,1): \(\cos^2\theta + \operatorname{sen}^2\theta = 1\).
2. Elemento (1,2): \(-\cos\theta\operatorname{sen}\theta + \operatorname{sen}\theta\cos\theta = 0\). Igual el (2,1).
3. Elemento (2,2): \(\operatorname{sen}^2\theta + \cos^2\theta = 1\). Resultado: \(I\). Girar hacia atrás deshace el giro.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «\((AB)^T = A^TB^T\)».

<details>
<summary>Ver solución paso a paso</summary>

1. La regla correcta invierte el orden: \((AB)^T = B^TA^T\).
2. Con las matrices del Ejercicio 4: \((AB)^T = \begin{pmatrix} 2 & 4 \\ 1 & 3 \end{pmatrix}\) y \(B^TA^T = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}\begin{pmatrix} 1 & 3 \\ 2 & 4 \end{pmatrix} = \begin{pmatrix} 2 & 4 \\ 1 & 3 \end{pmatrix}\). ✓

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen respuesta al final del libro; los marcados [M] son para hacer con computadora (NumPy te sirve).

| Sección de Lay | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 1.4 La ecuación Ax = b | 58 | 1–4 productos · 5–12 entre forma vectorial, matricial y sistema | 1–11 impares | 528 |
| 1.8 Transformaciones lineales | 86 | 1–12 imágenes T(x) = Ax y buscar x · 13–16 efecto geométrico | 1–15 impares | 531 |
| 1.9 Matriz de una transformación | 96 | 1–14 matriz estándar · 15–20 completar y comprobar | 1–13 impares | 532 |
| 2.1 Operaciones de matrices | 118 | 1–12 sumas, productos y tamaños | 1–11 impares | 534 |

## Autoevaluación del capítulo

```practica
id: mat-vec
pregunta: Para \(A=\begin{pmatrix}2&0\\0&3\end{pmatrix}\), ¿cuál es la primera componente de \(A\begin{pmatrix}1\\1\end{pmatrix}\)?
respuesta: 2
unidad: 
tolerancia: 1%
pista: Fila 1 por el vector: \(2\cdot1+0\cdot1\).
solucion: \(=2\).
paso: \(=2\).
paso: Resultado comprobado: 2.
```

```practica
id: mat-rot
pregunta: La rotación de 90° es \(\begin{pmatrix}0&-1\\1&0\end{pmatrix}\). ¿Cuál es la componente \(y\) de aplicarla a \((1,0)\)?
respuesta: 1
unidad: 
tolerancia: 1%
pista: Fila 2 por el vector: \(1\cdot1+0\cdot0\).
solucion: \((1,0)\to(0,1)\): la \(y\) es 1.
paso: \((1,0)\to(0,1)\): la \(y\) es 1.
paso: Resultado comprobado: 1.
```

```practica
id: mat-prod
pregunta: Para \(\begin{pmatrix}1&1\\0&1\end{pmatrix}\begin{pmatrix}1&0\\1&1\end{pmatrix}\), ¿cuánto vale la entrada \((1,1)\) del producto?
respuesta: 2
unidad: 
tolerancia: 1%
pista: Fila 1 de la primera por columna 1 de la segunda.
solucion: \(1\cdot1+1\cdot1=2\).
paso: \(1\cdot1+1\cdot1=2\).
paso: Resultado comprobado: 2.
```
