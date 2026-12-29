# Módulo 3: Determinantes e inversa

El determinante es un solo número que resume una matriz cuadrada: cuánto agranda o achica las áreas y, sobre todo, si la transformación se puede **deshacer**. La inversa es justamente la transformación que deshace. En este capítulo aprendes a calcular ambos y a reconocer el caso peligroso: un determinante casi cero, donde pequeños errores de medida producen resultados absurdos. Cierra con el **Taller 3**: deshacer una transformación y detectar un sistema mal condicionado.

> 📖 **Lee en tu libro:** Lay, capítulo 3, secciones 3.1 a 3.3, y capítulo 2, secciones 2.2 y 2.3 (PDF 120–134 y 182–202).

**Vienes de:** [Módulo 2: Sistemas Ax = b y eliminación de Gauss](/curso/algebra-lineal/2).

**Sigues con:** [Módulo 4: Rango, independencia lineal y bases](/curso/algebra-lineal/4).

## Aprende construyendo

### Tema 1: El determinante y lo que significa · Aplicación · 45 min

#### Explicación

![Significado geométrico del determinante 2x2: factor de escala de área del cuadrado unitario al paralelogramo generado por las columnas de A](/content/figures/math-editorial/al-m3-determinante-area.svg)

> 📖 Lay 3.1 y 3.2 (PDF 182–194). Estudia los **Ejemplos 3.1.1–3.1.3** (cofactores) y **3.2.1–3.2.3** (por reducción de filas); en 3.3 (PDF 199–201) el **Ejemplo 3.3.4** muestra el determinante como área.

**Para qué sirve:** saber al instante si un sistema \(A\mathbf{x} = \mathbf{b}\) tiene solución única (\(\det A \neq 0\)), calcular inversas y, en Control, hallar autovalores (Capítulo 5).

**Determinante 2×2** (ya lo usaste en la regla de Cramer):

\[
\det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc
\]

**Significado geométrico.** El cuadrado unitario (lados \((1, 0)\) y \((0, 1)\)) se transforma en un paralelogramo de lados iguales a las columnas de la matriz. Su área es \(|\det A|\). El **signo** dice si la figura se reflejó (negativo) o no.

| \(\det A\) | Qué hace la transformación |
|---|---|
| \(5\) | multiplica las áreas por 5 |
| \(1\) | conserva áreas (las rotaciones: \(\cos^2\theta + \operatorname{sen}^2\theta = 1\)) |
| \(-1\) | conserva áreas pero refleja |
| \(0\) | **aplasta** el plano en una recta: pierde información y no se puede deshacer |

**Determinante 3×3 por cofactores** (desarrollo por la primera fila): cada elemento por el determinante 2×2 que queda al tachar su fila y su columna, con signos alternados \(+\ -\ +\):

\[
\det\begin{pmatrix} 2 & 1 & 3 \\ 0 & -1 & 4 \\ 1 & 2 & 0 \end{pmatrix}
= 2\begin{vmatrix} -1 & 4 \\ 2 & 0 \end{vmatrix} - 1\begin{vmatrix} 0 & 4 \\ 1 & 0 \end{vmatrix} + 3\begin{vmatrix} 0 & -1 \\ 1 & 2 \end{vmatrix}
= 2(-8) - 1(-4) + 3(1) = -9
\]

**Propiedades útiles** (te ahorran cuentas):
- Si una fila es múltiplo de otra, \(\det = 0\).
- Intercambiar dos filas cambia el signo.
- En una matriz triangular, el determinante es el producto de la diagonal. Por eso, tras la eliminación de Gauss, el determinante sale casi gratis.
- \(\det(AB) = \det A\cdot\det B\): aplicar dos transformaciones multiplica sus factores de área.

```animacion
matriz-2d-simulador
```

#### Ejemplos

> **Error común:** olvidar el signo menos del segundo término del desarrollo por cofactores. El patrón de signos es \(+\ -\ +\) en la primera fila.

#### Comprueba que funciona

Calcula \(\det\begin{pmatrix} 1 & 2 \\ 2 & 4 \end{pmatrix}\) e interpreta.

<details>
<summary>Ver solución</summary>

\(4 - 4 = 0\). La segunda fila es el doble de la primera: la transformación aplasta el plano sobre una recta. Un sistema con esta matriz no tiene solución única.

</details>

### Tema 2: La matriz inversa · Aplicación · 45 min

#### Explicación

![La matriz inversa A⁻¹ deshace la transformación de A: A⁻¹(Ax) = x y se calcula reduciendo (A|I) a (I|A⁻¹)](/content/figures/math-editorial/al-m3-matriz-inversa.svg)

> 📖 Lay 2.2 (PDF 120–128). Estudia los **Ejemplos 2.2.1–2.2.2** (inversa de 2×2) y **2.2.7** (algoritmo con \([A \mid I]\)). En 3.3, el **Ejemplo 3.3.1** es la regla de Cramer.

**Para qué sirve:** deshacer una transformación (volver a la posición original), expresar la solución de \(A\mathbf{x} = \mathbf{b}\) como \(\mathbf{x} = A^{-1}\mathbf{b}\) y, en Control, obtener la función de transferencia de un sistema en variables de estado: \(G(s) = C(sI - A)^{-1}B\).

**Definición.** \(A^{-1}\) es la matriz que cumple \(AA^{-1} = A^{-1}A = I\). Existe **solo si \(\det A \neq 0\)** (si la transformación aplastó el plano, no hay forma de recuperar la información perdida).

**Fórmula 2×2:** intercambia la diagonal, cambia el signo de los otros dos y divide entre el determinante.

\[
\boxed{\begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}}
\]

#### Ejemplos

**Ejemplo.** \(A = \begin{pmatrix} 2 & 1 \\ 1 & 3 \end{pmatrix}\), \(\det A = 5\):

\[
A^{-1} = \frac{1}{5}\begin{pmatrix} 3 & -1 \\ -1 & 2 \end{pmatrix} = \begin{pmatrix} 0{,}6 & -0{,}2 \\ -0{,}2 & 0{,}4 \end{pmatrix}
\]

**Comprobación (siempre):** \(AA^{-1}\): elemento (1,1) \(2(0{,}6) + 1(-0{,}2) = 1\); (1,2) \(2(-0{,}2) + 1(0{,}4) = 0\). ✓

**Inversa 3×3 por Gauss-Jordan.** Escribe \([A \mid I]\) y aplica operaciones elementales hasta que la izquierda sea \(I\); la derecha será \(A^{-1}\). Funciona porque cada operación elemental es multiplicar por una matriz, y el producto de todas ellas es justamente \(A^{-1}\).

**Una inversa gratis:** para una rotación, \(R^{-1} = R^T\) (lo demostraste en el Capítulo 1). Las matrices con esta propiedad se llaman **ortogonales**.

> **Error común:** resolver sistemas grandes calculando \(A^{-1}\) y luego \(A^{-1}\mathbf{b}\). Es más lento y menos preciso que la eliminación de Gauss. La inversa es útil para razonar y para fórmulas; para calcular, `solve`.

#### Comprueba que funciona

Halla la inversa de \(\begin{pmatrix} 3 & 1 \\ 2 & 1 \end{pmatrix}\).

<details>
<summary>Ver solución</summary>

\(\det = 3 - 2 = 1\). \(\begin{pmatrix} 1 & -1 \\ -2 & 3 \end{pmatrix}\). Comprueba: \(3(1) + 1(-2) = 1\) y \(3(-1) + 1(3) = 0\). ✓

</details>

### Tema 3: Sistemas mal condicionados · Aplicación · 30 min

#### Explicación

> 📖 Lay 2.3, final de la sección (PDF 132): *número de condición*. Practica con los ejercicios 41–45 de 2.3, marcados [M] (con computadora).

**Para qué sirve:** en ingeniería los datos vienen de mediciones con error. Si el sistema es casi singular, un error minúsculo en la medida cambia por completo la respuesta. Hay que saber detectarlo antes de confiar en el resultado.

**La idea gráfica.** Dos rectas casi paralelas se cruzan en un punto que «baila» muchísimo si mueves una de ellas un poquito. Su determinante es casi cero.

**El número de condición** \(\kappa(A)\) mide esa sensibilidad: un error relativo en \(\mathbf{b}\) puede amplificarse hasta \(\kappa\) veces en \(\mathbf{x}\). Con \(\kappa \approx 10\) estás tranquilo; con \(\kappa \approx 10^4\) pierdes unas 4 cifras de precisión.

![Sistema lineal mal condicionado con rectas casi paralelas donde una perturbación mínima en b desplaza enormemente la intersección x](/content/figures/math-editorial/al-m3-mal-condicionado.svg)

#### Ejemplos

> **Error común:** creer que «determinante pequeño» siempre significa «mal condicionado». \(\det(0{,}001\,I) = 10^{-6}\), pero esa matriz solo escala y está perfectamente condicionada (\(\kappa = 1\)). La medida correcta es el número de condición.

#### Comprueba que funciona

¿Qué pasa geométricamente con las rectas \(x + y = 2\) y \(x + 1{,}0001y = 2{,}0001\)?

<details>
<summary>Ver solución</summary>

Tienen pendientes casi iguales (\(-1\) y \(-0{,}9999\)): son casi paralelas. Se cortan en \((1, 1)\), pero un cambio de \(0{,}0001\) en un dato mueve el cruce muy lejos (lo verás en el taller).

</details>

## Taller 3: Deshacer una transformación y detectar un sistema peligroso

> **Qué vas a resolver:** el factor de área de una transformación, su inversa, la posición de la punta del brazo del Taller 1 vista desde el primer eslabón (deshaciendo una rotación) y un sistema en el que un error de una diezmilésima cambia la respuesta por completo.
> **Tiempo:** 45–60 min · **Probado con:** Python 3 y NumPy 2. Las salidas son reales.

[Laboratorio interactivo: determinante como área y rectas casi paralelas (Pestaña 2)](/visuals/temas/ingenieria/algebra-lineal-lab.html#transformar)

### Paso 0. Las tres matrices del taller

\[
A = \begin{pmatrix} 2 & 1 \\ 1 & 3 \end{pmatrix}, \qquad
R(30°) = \begin{pmatrix} \cos 30° & -\operatorname{sen}30° \\ \operatorname{sen}30° & \cos 30° \end{pmatrix}, \qquad
M = \begin{pmatrix} 1 & 1 \\ 1 & 1{,}0001 \end{pmatrix}
\]

### Paso 1. Factor de área e inversa de A (a mano)

1. \(\det A = 6 - 1 = 5\): el cuadrado unitario se convierte en un paralelogramo de área 5.
2. \(A^{-1} = \frac{1}{5}\begin{pmatrix} 3 & -1 \\ -1 & 2 \end{pmatrix} = \begin{pmatrix} 0{,}6 & -0{,}2 \\ -0{,}2 & 0{,}4 \end{pmatrix}\).
3. \(\det A^{-1} = 0{,}24 - 0{,}04 = 0{,}2 = \frac{1}{5}\): la inversa divide las áreas entre 5, como debe.

### Paso 2. Deshaz una rotación

En el Taller 1 la punta del brazo quedó en \((4{,}241;\ 4{,}898)\). ¿Dónde está vista desde un sistema de ejes que gira con el primer eslabón (30°)? Hay que deshacer la rotación de 30°, y como \(R^{-1} = R^T\):

\[
R(30°)^T\begin{pmatrix} 4{,}241 \\ 4{,}898 \end{pmatrix} = \begin{pmatrix} 0{,}866(4{,}241) + 0{,}5(4{,}898) \\ -0{,}5(4{,}241) + 0{,}866(4{,}898) \end{pmatrix} \approx \begin{pmatrix} 6{,}12 \\ 2{,}12 \end{pmatrix}
\]

**Comprobación geométrica:** vista desde el primer eslabón, la punta está a \(4 + 3\cos 45° \approx 6{,}12\) a lo largo del eslabón y \(3\operatorname{sen}45° \approx 2{,}12\) hacia un lado. ✓ Cambiar de sistema de referencia es multiplicar por una inversa.

### Paso 3. El sistema peligroso (a mano)

\(M\mathbf{x} = \mathbf{b}\) con \(\mathbf{b} = (2;\ 2{,}0001)\):

1. \(F_2 \leftarrow F_2 - F_1\): \(0{,}0001\,y = 0{,}0001 \Rightarrow y = 1\), y \(x = 1\).

Ahora el sensor que mide \(b_2\) se equivoca en una diezmilésima: \(\mathbf{b} = (2;\ 2{,}0002)\).

2. \(0{,}0001\,y = 0{,}0002 \Rightarrow y = 2\), y \(x = 0\).

Un error del 0,005 % en un dato **movió la solución de \((1, 1)\) a \((0, 2)\)**.

### Paso 4. Comprueba con NumPy

**Archivo:** `taller3.py`

```python
import numpy as np
np.set_printoptions(precision=4, suppress=True)

A = np.array([[2.0, 1.0], [1.0, 3.0]])
print("det(A) =", round(np.linalg.det(A), 4))
Ainv = np.linalg.inv(A)
print("inv(A) =\n", Ainv)
print("A @ inv(A) =\n", A @ Ainv)

t = np.radians(30)
R = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
movido = np.array([4.241, 4.898])
print("punto original =", R.T @ movido)

M = np.array([[1.0, 1.0], [1.0, 1.0001]])
print("det(M) =", round(np.linalg.det(M), 6))
print("número de condición de M =", round(np.linalg.cond(M)))
print("solución con b = (2, 2.0001):", np.linalg.solve(M, [2, 2.0001]))
print("solución con b = (2, 2.0002):", np.linalg.solve(M, [2, 2.0002]))
```

```bash
python3 taller3.py
```

**Salida real:**
```text
det(A) = 5.0
inv(A) =
 [[ 0.6 -0.2]
 [-0.2  0.4]]
A @ inv(A) =
 [[ 1.  0.]
 [-0.  1.]]
punto original = [6.1218 2.1213]
det(M) = 0.0001
número de condición de M = 40002
solución con b = (2, 2.0001): [1. 1.]
solución con b = (2, 2.0002): [0. 2.]
```

El `-0.` es un número minúsculo negativo producto del redondeo: es cero. El número de condición, **40 002**, avisa del peligro antes de resolver.

### Paso 5. Qué hacer en la práctica

Si un modelo da \(\kappa\) enorme: revisa si dos ecuaciones miden casi lo mismo (dos sensores redundantes, dos mallas casi iguales) y reemplaza una por una medida independiente, o reformula el problema. Nunca reportes las cifras que el condicionamiento destruyó.

### El resultado en una gráfica

![A la izquierda dos rectas casi encimadas; a la derecha dos que se cruzan con claridad](./figures/m3-condicion.png)

A la izquierda las dos rectas van prácticamente encimadas: moverlas un pelo desplaza el cruce hasta el otro extremo. A la derecha el cruce casi no se mueve.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(A^{-1} = \begin{pmatrix} 3 & -1 \\ -1 & 2 \end{pmatrix}\) | Olvidaste dividir entre el determinante | Multiplica por \(\frac{1}{5}\). |
| El punto original da \((1{,}22;\ 6{,}36)\) | Usaste \(R\) en vez de \(R^T\) | Para deshacer, la inversa: \(R^T\). |
| `LinAlgError: Singular matrix` al invertir | \(\det = 0\) | Esa matriz no tiene inversa; revisa el modelo. |
| `det(A)` da `4.999999999999999` | Redondeo en coma flotante | Es 5; por eso se redondea al imprimir. |

### Retos para afianzar

1. Calcula la inversa de la matriz \(G\) del Taller 2 con NumPy y verifica que \(G^{-1}\mathbf{I}\) da las mismas tensiones que `solve`.
2. Cambia \(1{,}0001\) por \(1{,}5\) en \(M\). ¿Cuánto vale ahora el número de condición? Repite el experimento del Paso 3.
3. Demuestra que \(\det(A^{-1}) = \frac{1}{\det A}\) usando \(\det(AB) = \det A\det B\).

<details>
<summary>Ver las respuestas</summary>

1. \(G^{-1} = \frac{1}{13}\begin{pmatrix}5&2&1\\2&6&3\\1&3&8\end{pmatrix}\). Por \((5, 0, 1)\): \(\frac{1}{13}(26, 13, 13) = (2, 1, 1)\) V. ✓ Fíjate en que \(\det G = 13\).
2. Baja de 40 002 a **10,4**. Con \(\mathbf b = (2;\ 2{,}5)\) la solución es \((1, 1)\), y con \((2;\ 2{,}5001)\) es \((0{,}9998;\ 1{,}0002)\). El mismo error de una diezmilésima ahora casi no se nota.
3. \(AA^{-1} = I\), y \(\det I = 1\). Entonces \(\det A\cdot\det(A^{-1}) = 1\), y se despeja. También muestra que si \(\det A = 0\) la inversa no puede existir.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Calcula \(\det\begin{pmatrix} 4 & -2 \\ 3 & 1 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

\(4\cdot 1 - (-2)\cdot 3 = 4 + 6 = \mathbf{10}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
¿Tiene inversa \(\begin{pmatrix} 2 & 6 \\ 1 & 3 \end{pmatrix}\)?

<details>
<summary>Ver solución paso a paso</summary>

\(\det = 6 - 6 = 0\): **no**. La primera fila es el doble de la segunda.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Resuelve \(\begin{pmatrix} 6 & -4 \\ -4 & 8 \end{pmatrix}\mathbf{x} = \begin{pmatrix} 10 \\ -4 \end{pmatrix}\) usando la inversa.

<details>
<summary>Ver solución paso a paso</summary>

1. \(\det = 48 - 16 = 32\). \(A^{-1} = \frac{1}{32}\begin{pmatrix} 8 & 4 \\ 4 & 6 \end{pmatrix}\).
2. \(\mathbf{x} = \frac{1}{32}\begin{pmatrix} 80 - 16 \\ 40 - 24 \end{pmatrix} = \frac{1}{32}\begin{pmatrix} 64 \\ 16 \end{pmatrix} = \mathbf{\begin{pmatrix} 2 \\ 0{,}5 \end{pmatrix}}\): las corrientes de malla del Taller 4 de Matemáticas Base.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Calcula por cofactores \(\det\begin{pmatrix} 1 & 0 & 2 \\ 3 & 1 & 0 \\ 0 & 2 & 1 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

\(1(1\cdot 1 - 0\cdot 2) - 0(\dots) + 2(3\cdot 2 - 1\cdot 0) = 1 + 12 = \mathbf{13}\). Elegir la fila con un cero ahorra un término.

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Si \(\det A = 3\) y \(\det B = -2\) (ambas 3×3), calcula \(\det(AB)\), \(\det(A^{-1})\) y \(\det(2A)\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(\det(AB) = 3(-2) = \mathbf{-6}\).
2. \(\det(A^{-1}) = \mathbf{\frac{1}{3}}\).
3. \(2A\) multiplica cada una de las 3 filas por 2: \(\det(2A) = 2^3\cdot 3 = \mathbf{24}\), no 6.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «\(\det(A + B) = \det A + \det B\)».

<details>
<summary>Ver solución paso a paso</summary>

Falso en general. Con \(A = B = I_2\): \(\det(2I) = 4\), pero \(\det I + \det I = 2\). El determinante es multiplicativo, no aditivo.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen respuesta al final del libro; los marcados [M] son para hacer con computadora (NumPy te sirve).

| Sección de Lay | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 3.1 Introducción a los determinantes | 185 | 1–14 cofactores · 19–24 efecto de las operaciones de fila | 1–13 impares | 541 |
| 3.2 Propiedades de los determinantes | 193 | 5–14 por reducción de filas · 21–26 ¿invertible? ¿independiente? | 5–25 impares | 541 |
| 3.3 Regla de Cramer y áreas | 202 | 1–6 Cramer · 11–16 inversa por adjunta · 19–22 áreas | 1–5 y 19–21 impares | 541 |
| 2.2 La inversa de una matriz | 127 | 1–8 inversas de 2×2 y resolver con ellas · 29–32 algoritmo con \([A \mid I]\) | 1–7 y 29–31 impares | 535 |
| 2.3 Matrices invertibles | 133 | 1–10 ¿invertible? · 41–45 [M] número de condición | 1–9, 41 y 43 | 535 |

## Autoevaluación del capítulo

```practica
id: det-1
pregunta: Calcula \(\det\begin{pmatrix}2&1\\1&3\end{pmatrix}\).
respuesta: 5
unidad: 
tolerancia: 1%
pista: \(ad-bc\).
solucion: \(2\cdot3-1\cdot1=6-1=5\).
paso: \(2\cdot3-1\cdot1=6-1=5\).
paso: Resultado comprobado: 5.
```

```practica
id: det-2
pregunta: Calcula \(\det\begin{pmatrix}1&2\\3&4\end{pmatrix}\).
respuesta: -2
unidad: 
tolerancia: 1%
pista: \(ad-bc\).
solucion: \(1\cdot4-2\cdot3=4-6=-2\).
paso: \(1\cdot4-2\cdot3=4-6=-2\).
paso: Resultado comprobado: -2.
```

```practica
id: det-inv
pregunta: Si \(\det A=5\) (distinto de 0), ¿cuántas inversas tiene \(A\)? 
respuesta: 1
unidad: 
tolerancia: 0
pista: Una matriz con determinante no nulo es invertible.
solucion: Tiene exactamente 1 inversa; si \(\det=0\) no tendría.
paso: Tiene exactamente 1 inversa; si \(\det=0\) no tendría.
paso: Resultado comprobado: 1.
```
