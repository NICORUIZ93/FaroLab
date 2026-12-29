# Módulo 2: Sistemas Ax = b y eliminación de Gauss

En Matemáticas Base resolviste sistemas 2×2 y 3×3 eliminando a mano. Aquí conviertes ese procedimiento en un **algoritmo** sobre la matriz: la eliminación de Gauss. Es lo que ejecuta por dentro cualquier simulador de circuitos (SPICE) o software de estructuras, y te dice además si el sistema tiene una solución, ninguna o infinitas. Cierra con el **Taller 2**: el análisis nodal de un circuito de tres nodos, resuelto a mano y con NumPy.

> 📖 **Lee en tu libro:** Lay, capítulo 1, secciones 1.1, 1.2 y 1.5 (PDF 20–41 y 61–66).

**Vienes de:** [Módulo 1: Matrices como transformaciones](/curso/algebra-lineal/1).

**Sigues con:** [Módulo 3: Determinantes e inversa](/curso/algebra-lineal/3).

## Aprende construyendo

### Tema 1: Matriz aumentada y operaciones elementales · Fundamentos · 35 min

#### Explicación

![Las tres operaciones elementales de fila sobre la matriz aumentada [A|b] que conservan exactamente el conjunto solución](/content/figures/math-editorial/al-m2-operaciones-elementales.svg)

> 📖 Lay 1.1 (PDF 20–29): sistemas, matriz aumentada y operaciones elementales de fila. Estudia el **Ejemplo 1.1.1**.

**Para qué sirve:** dejar de arrastrar las letras \(x, y, z\) y trabajar solo con los números, que es lo que hace una computadora.

**Matriz aumentada.** El sistema \(A\mathbf{x} = \mathbf{b}\) se escribe como \([A \mid \mathbf{b}]\):

\[
\begin{cases} x + y + z = 6 \\ 2x - y + z = 3 \\ x + 2y - z = 2 \end{cases}
\quad\longrightarrow\quad
\left[\begin{array}{ccc|c} 1 & 1 & 1 & 6 \\ 2 & -1 & 1 & 3 \\ 1 & 2 & -1 & 2 \end{array}\right]
\]

**Las tres operaciones elementales**, que no cambian las soluciones (son las mismas que hacías con las ecuaciones):

1. **Intercambiar** dos filas.
2. **Multiplicar** una fila por un número distinto de cero.
3. **Sumar** a una fila un múltiplo de otra.

Se anotan así: \(F_2 \leftarrow F_2 - 2F_1\) significa «a la fila 2 réstale dos veces la fila 1».

#### Ejemplos

> **Error común:** operar solo sobre la parte de \(A\) y olvidar la última columna. La operación se aplica a la **fila completa**, incluido el término independiente.

#### Comprueba que funciona

Aplica \(F_2 \leftarrow F_2 - 2F_1\) a la matriz de arriba.

<details>
<summary>Ver solución</summary>

\(F_2 = (2, -1, 1 \mid 3) - 2(1, 1, 1 \mid 6) = (0, -3, -1 \mid -9)\). El primer elemento se volvió cero: eso es exactamente lo que se busca.

</details>

### Tema 2: Eliminación de Gauss y sustitución hacia atrás · Aplicación · 50 min

#### Explicación

![Flujo de eliminación gaussiana hacia adelante hasta matriz triangular superior U y sustitución hacia atrás](/content/figures/math-editorial/al-m2-gauss-sustitucion.svg)

> 📖 Lay 1.2 (PDF 30–39): reducción por filas y formas escalonadas. Estudia los **Ejemplos 1.2.1–1.2.4**; el 1.2.3 es el algoritmo completo, paso a paso.

**Para qué sirve:** resolver cualquier sistema cuadrado con un procedimiento fijo, sin tener que «ver» qué eliminar.

**El objetivo: forma escalonada.** Ceros debajo de la diagonal:

\[
\left[\begin{array}{ccc|c} \ast & \ast & \ast & \ast \\ 0 & \ast & \ast & \ast \\ 0 & 0 & \ast & \ast \end{array}\right]
\]

La última fila tiene una sola incógnita; la despejas y subes («sustitución hacia atrás»).

**El algoritmo, columna por columna:**

1. Elige el **pivote**: el primer elemento distinto de cero de la columna (si es cero, intercambia filas).
2. Haz ceros debajo del pivote con \(F_i \leftarrow F_i - \frac{a_{i1}}{a_{11}}F_1\).
3. Pasa a la siguiente columna e ignora las filas ya usadas.

#### Ejemplos

**Ejemplo resuelto** (el sistema del Tema 1):

1. Columna 1, pivote 1: \(F_2 \leftarrow F_2 - 2F_1\), \(F_3 \leftarrow F_3 - F_1\):

\[
\left[\begin{array}{ccc|c} 1 & 1 & 1 & 6 \\ 0 & -3 & -1 & -9 \\ 0 & 1 & -2 & -4 \end{array}\right]
\]

2. Columna 2, pivote \(-3\). Para evitar fracciones, \(F_3 \leftarrow 3F_3 + F_2\):

\[
\left[\begin{array}{ccc|c} 1 & 1 & 1 & 6 \\ 0 & -3 & -1 & -9 \\ 0 & 0 & -7 & -21 \end{array}\right]
\]

3. Hacia atrás: \(-7z = -21 \Rightarrow z = 3\). \(-3y - 3 = -9 \Rightarrow y = 2\). \(x + 2 + 3 = 6 \Rightarrow x = 1\).

**Solución \((1, 2, 3)\)**, la misma que en Matemáticas Base, ahora con un método que una computadora puede repetir con mil incógnitas.

**Gauss-Jordan** sigue hasta dejar también ceros **encima** de los pivotes y pivotes iguales a 1 (forma escalonada reducida). Entonces la solución se lee directamente en la última columna.

> **Error común:** usar como pivote un número muy pequeño (por ejemplo \(0{,}0001\)). En la computadora eso amplifica los errores de redondeo; los programas intercambian filas para usar el pivote más grande (pivoteo parcial).

#### Comprueba que funciona

¿Por qué en el paso 2 se usó \(3F_3 + F_2\) y no \(F_3 + \frac{1}{3}F_2\)?

<details>
<summary>Ver solución</summary>

Ambas anulan el 1 de la columna 2 (la segunda da \(1 - 1 = 0\)), pero la primera evita fracciones. Multiplicar una fila por 3 está permitido (operación 2), así que el resultado es igual de válido.

</details>

### Tema 3: Cuántas soluciones: única, ninguna o infinitas · Aplicación · 40 min

#### Explicación

![Los tres casos geométricos de un sistema lineal 2x2: solución única (cruce), sin solución (paralelas) e infinitas (coincidentes)](/content/figures/math-editorial/al-m2-tres-casos-solucion.svg)

> 📖 Lay 1.1 y 1.2 (PDF 25–26 y 38): existencia y unicidad. Estudia los **Ejemplos 1.1.2–1.1.3** y **1.2.5**; en 1.5 (PDF 61–66) ves la forma de las soluciones infinitas (forma paramétrica).

**Para qué sirve:** detectar que un modelo está mal planteado (ecuaciones contradictorias o repetidas) antes de confiar en un número.

**Lo que muestra la forma escalonada:**

| Al terminar la eliminación… | Soluciones |
|---|---|
| un pivote en cada columna de incógnita | **única** |
| aparece una fila \([0\ 0\ 0 \mid c]\) con \(c \neq 0\) | **ninguna** (\(0 = c\) es imposible) |
| sin contradicciones, pero faltan pivotes | **infinitas**: las columnas sin pivote son variables libres |

#### Ejemplos

**Ejemplo sin solución.** \(x + 2y = 3\), \(2x + 4y = 7\). \(F_2 \leftarrow F_2 - 2F_1\) da \([0\ 0 \mid 1]\): \(0 = 1\). Las rectas son paralelas.

**Ejemplo con infinitas.**

\[
\left[\begin{array}{ccc|c} 1 & 2 & -1 & 3 \\ 2 & 4 & -2 & 6 \\ 1 & -1 & 1 & 0 \end{array}\right]
\]

La fila 2 es el doble de la 1: al eliminar, queda una fila de ceros. Terminando la eliminación sale \(x = 1 - \frac{z}{3}\), \(y = 1 + \frac{2z}{3}\), con \(z\) **libre**: cada valor de \(z\) da una solución distinta. En un circuito, esto indicaría que te falta una ecuación independiente (por ejemplo, olvidaste fijar la tierra).

> **Error común:** concluir «no hay solución» al ver una fila de ceros completa \([0\ 0\ 0 \mid 0]\). Esa fila es \(0 = 0\), siempre verdadera: indica infinitas soluciones, no ninguna.

#### Comprueba que funciona

¿Cuántas soluciones tiene un sistema cuya forma escalonada es \(\left[\begin{array}{cc|c} 1 & 3 & 2 \\ 0 & 0 & 5 \end{array}\right]\)?

<details>
<summary>Ver solución</summary>

La fila 2 dice \(0 = 5\): **ninguna**.

</details>

## Taller 2: Análisis nodal de un circuito de tres nodos

> **Qué vas a resolver:** las tensiones de tres nodos de un circuito, planteando el sistema \(G\mathbf{V} = \mathbf{I}\), resolviéndolo por Gauss a mano y comprobándolo con NumPy. Es exactamente lo que hace SPICE.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy 2. Las salidas son reales.

[Laboratorio interactivo: eliminación de Gauss paso a paso (Pestaña 3)](/visuals/temas/ingenieria/algebra-lineal-lab.html#gauss)

### Paso 0. El circuito

Tres nodos (1, 2, 3) y tierra. Las resistencias se dan como **conductancias** \(G = \frac{1}{R}\) en siemens (S), porque así el sistema sale directo:

| Conexión | Conductancia |
|---|---|
| nodo 1 – tierra | 2 S (0,5 Ω) |
| nodo 1 – nodo 2 | 1 S (1 Ω) |
| nodo 2 – tierra | 1 S |
| nodo 2 – nodo 3 | 1 S |
| nodo 3 – tierra | 1 S |

Fuentes de corriente: **5 A** entran al nodo 1 y **1 A** entra al nodo 3.

### Paso 1. Arma la matriz de conductancias

La regla del análisis nodal (la verás en Circuitos I):
- En la **diagonal**, la suma de las conductancias que tocan ese nodo.
- Fuera de ella, **menos** la conductancia que une los dos nodos (0 si no están unidos).
- A la derecha, la corriente que entra a cada nodo.

\[
\underbrace{\begin{pmatrix} 3 & -1 & 0 \\ -1 & 3 & -1 \\ 0 & -1 & 2 \end{pmatrix}}_{G}
\begin{pmatrix} V_1 \\ V_2 \\ V_3 \end{pmatrix} =
\begin{pmatrix} 5 \\ 0 \\ 1 \end{pmatrix}
\]

Nodo 1: \(2 + 1 = 3\). Nodo 2: \(1 + 1 + 1 = 3\). Nodo 3: \(1 + 1 = 2\). La matriz es **simétrica** (\(G = G^T\)), como siempre en circuitos de resistencias.

### Paso 2. Elimina (a mano)

Primer pivote (el 3): \(F_2 \leftarrow 3F_2 + F_1\).

\[
\left[\begin{array}{ccc|c} 3 & -1 & 0 & 5 \\ -1 & 3 & -1 & 0 \\ 0 & -1 & 2 & 1 \end{array}\right]
\longrightarrow
\left[\begin{array}{ccc|c} 3 & -1 & 0 & 5 \\ 0 & 8 & -3 & 5 \\ 0 & -1 & 2 & 1 \end{array}\right]
\]

Segundo pivote (el 8): \(F_3 \leftarrow 8F_3 + F_2\).

\[
\longrightarrow
\left[\begin{array}{ccc|c} 3 & -1 & 0 & 5 \\ 0 & 8 & -3 & 5 \\ 0 & 0 & 13 & 13 \end{array}\right]
\]

Fíjate en el último paso, elemento por elemento: \(8(-1) + 8 = 0\); \(8(2) - 3 = 13\); \(8(1) + 5 = 13\).

### Paso 3. Sustituye hacia atrás

1. \(13V_3 = 13 \Rightarrow V_3 = 1\ \text{V}\).
2. \(8V_2 - 3(1) = 5 \Rightarrow V_2 = 1\ \text{V}\).
3. \(3V_1 - 1 = 5 \Rightarrow V_1 = 2\ \text{V}\).

**Comprobación física en el nodo 1:** sale corriente a tierra \(2\ \text{S}\cdot 2\ \text{V} = 4\ \text{A}\) y hacia el nodo 2 \(1\ \text{S}\cdot(2 - 1) = 1\ \text{A}\). Total 5 A: justo lo que entra. ✓

### Paso 4. Comprueba con NumPy

**Archivo:** `taller2.py`

```python
import numpy as np

G = np.array([[ 3.0, -1.0,  0.0],
              [-1.0,  3.0, -1.0],
              [ 0.0, -1.0,  2.0]])
I = np.array([5.0, 0.0, 1.0])

V = np.linalg.solve(G, I)
print("tensiones de nodo V =", V)
print("comprobación G @ V =", G @ V)
print("corriente por la resistencia entre nodo 1 y 2 =", (V[0] - V[1]) * 1.0, "A")
```

```bash
python3 taller2.py
```

**Salida real:**
```text
tensiones de nodo V = [2. 1. 1.]
comprobación G @ V = [5. 0. 1.]
corriente por la resistencia entre nodo 1 y 2 = 1.0 A
```

`np.linalg.solve` hace eliminación de Gauss con pivoteo (más eficiente y precisa que calcular la inversa). `G @ V` devuelve las corrientes originales: la solución es correcta.

### Paso 5. Rompe el modelo a propósito

Quita la conexión del nodo 1 a tierra y la del nodo 2 a tierra **y** la del nodo 3 a tierra (ningún nodo toca tierra). La matriz queda \(\begin{pmatrix} 1 & -1 & 0 \\ -1 & 2 & -1 \\ 0 & -1 & 1 \end{pmatrix}\). Suma sus tres filas: da cero. Al eliminar aparecerá una fila de ceros y NumPy responderá `LinAlgError: Singular matrix`.

Físicamente tiene sentido: sin una referencia de tierra, las tensiones solo están definidas **salvo una constante** (infinitas soluciones). Por eso todo simulador exige un nodo de tierra.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| Diagonal \((2, 2, 1)\) | Olvidaste las conductancias entre nodos en la suma | La diagonal suma **todas** las conductancias que tocan el nodo. |
| Fuera de la diagonal te salen positivos | Signo de la regla nodal | Los términos cruzados llevan **menos**. |
| \(V_3 = 13\) | Olvidaste dividir entre el pivote | \(13V_3 = 13 \Rightarrow V_3 = 1\). |
| `LinAlgError: Singular matrix` | La matriz no tiene solución única | Revisa el planteamiento: falta tierra, o una ecuación es combinación de otras. |

### Retos para afianzar

1. Duplica la fuente del nodo 1 (10 A). Sin resolver de nuevo, ¿qué esperas que pase con \(V_1\), \(V_2\) y \(V_3\)? Compruébalo con NumPy. (Pista: el sistema es lineal).
2. Resuelve el sistema del Tema 2 con `np.linalg.solve` y compara con tu resultado a mano.
3. Lleva la matriz aumentada del taller a forma escalonada **reducida** (Gauss-Jordan) y lee la solución en la última columna.

<details>
<summary>Ver las respuestas</summary>

1. Todas suben, pero **no** se duplican, porque la otra fuente (1 A) no cambió. Quedan \(V = (3{,}92;\ 1{,}77;\ 1{,}38)\) V en lugar de \((2;\ 1;\ 1)\). Se duplicarían si duplicaras las dos fuentes.
2. `np.linalg.solve([[1,1,1],[2,-1,1],[1,2,-1]], [6,3,2])` da `[1. 2. 3.]`, igual que a mano.
3. Divide la última fila entre 13: \(V_3 = 1\). Úsala para hacer cero encima: \(F_2\leftarrow F_2+3F_3\) da \([0\ 8\ 0\mid8]\), o sea \(V_2 = 1\). Después \(F_1\leftarrow F_1+F_2\) da \([3\ 0\ 0\mid6]\), o sea \(V_1 = 2\). La última columna queda \((2, 1, 1)\).

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Escribe la matriz aumentada de \(2x - y = 1\), \(x + 3y = 11\) y resuélvelo por Gauss.

<details>
<summary>Ver solución paso a paso</summary>

1. \(\left[\begin{array}{cc|c} 2 & -1 & 1 \\ 1 & 3 & 11 \end{array}\right]\).
2. \(F_2 \leftarrow 2F_2 - F_1\): \((0, 7 \mid 21) \Rightarrow y = 3\).
3. \(2x - 3 = 1 \Rightarrow x = 2\). **Solución \((2, 3)\)**.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
¿Qué operación elemental deja la matriz \(\begin{pmatrix} 0 & 2 \\ 3 & 1 \end{pmatrix}\) lista para eliminar?

<details>
<summary>Ver solución paso a paso</summary>

El primer pivote es 0: **intercambia las filas**, \(F_1 \leftrightarrow F_2\), y queda \(\begin{pmatrix} 3 & 1 \\ 0 & 2 \end{pmatrix}\), ya escalonada.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Resuelve por Gauss: \(x + y - z = 0\), \(2x - y + z = 3\), \(x + 2y + z = 6\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(F_2 \leftarrow F_2 - 2F_1\): \((0, -3, 3 \mid 3)\). \(F_3 \leftarrow F_3 - F_1\): \((0, 1, 2 \mid 6)\).
2. \(F_3 \leftarrow 3F_3 + F_2\): \((0, 0, 9 \mid 21) \Rightarrow z = \frac{7}{3}\).
3. \(-3y + 7 = 3 \Rightarrow y = \frac{4}{3}\). \(x + \frac{4}{3} - \frac{7}{3} = 0 \Rightarrow x = 1\).
4. Comprueba la tercera: \(1 + \frac{8}{3} + \frac{7}{3} = 1 + 5 = 6\). ✓

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Clasifica: \(x + 2y = 3\), \(3x + 6y = 9\).

<details>
<summary>Ver solución paso a paso</summary>

\(F_2 \leftarrow F_2 - 3F_1\) da \([0\ 0 \mid 0]\): **infinitas** soluciones, \(x = 3 - 2y\) con \(y\) libre. Son la misma recta.

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
¿Para qué \(k\) el sistema \(x + y = 2\), \(x + ky = 3\) no tiene solución?

<details>
<summary>Ver solución paso a paso</summary>

1. \(F_2 \leftarrow F_2 - F_1\): \((0, k - 1 \mid 1)\).
2. Si \(k = 1\), queda \(0 = 1\): **sin solución** para \(k = 1\). Para cualquier otro \(k\), \(y = \frac{1}{k - 1}\) (solución única).

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «En la matriz aumentada hice \(F_2 \leftarrow F_2 - 2F_1\) solo en las columnas de \(A\)».

<details>
<summary>Ver solución paso a paso</summary>

La operación vale para la fila completa. Si no restas también \(2b_1\) de \(b_2\), estás resolviendo otro sistema y la solución sale mal. Comprobación: sustituye tu resultado en las ecuaciones **originales**; si no cumple, revisa la última columna.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen respuesta al final del libro; los marcados [M] son para hacer con computadora (NumPy te sirve).

| Sección de Lay | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 1.1 Sistemas de ecuaciones lineales | 28 | 5–10 leer la matriz aumentada · 11–16 resolver y ver si es consistente · 19–22 valores de h | 11–21 impares | 527 |
| 1.2 Reducción por filas | 39 | 1–4 formas escalonadas · 7–14 solución general · 15–20 existencia y valores de h | 1–19 impares | 527 |
| 1.5 Conjuntos solución | 65 | 1–12 sistemas homogéneos y forma paramétrica | 1–11 impares | 529 |

## Autoevaluación del capítulo

```practica
id: gauss-2x2
pregunta: Resuelve \(x+y=5\), \(x-y=1\). ¿Cuánto vale \(x\)?
respuesta: 3
unidad: 
tolerancia: 1%
pista: Suma las dos ecuaciones: \(2x=6\).
solucion: \(x=3\) y entonces \(y=2\).
paso: \(x=3\) y entonces \(y=2\).
paso: Resultado comprobado: 3.
```

```practica
id: gauss-clasif
pregunta: Un sistema \(2\times2\) cuyas dos rectas son paralelas y distintas tiene... (0 = sin solución, 1 = una, 2 = infinitas)
respuesta: 0
unidad: 
tolerancia: 0
pista: Rectas paralelas distintas no se cruzan.
solucion: No hay solución (sistema incompatible).
paso: No hay solución (sistema incompatible).
paso: Resultado comprobado: 0.
```
