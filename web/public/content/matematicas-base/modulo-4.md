# Módulo 4: Sistemas de ecuaciones 2×2 y 3×3

Un circuito con varias mallas, una armadura con varias fuerzas o un balance de varios tanques producen **varias ecuaciones con varias incógnitas** que deben cumplirse a la vez. Este capítulo te enseña a resolverlas de forma ordenada, que es exactamente lo que hace por dentro cualquier simulador de circuitos. Cierra con el **Taller 4**: calcular las corrientes de malla de un circuito de dos y de tres mallas.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 13, sección 13.1 (PDF 576–584), y capítulo 14, sección 14.7 (PDF 657–661).

**Vienes de:** [Módulo 3: Ecuaciones y despeje de fórmulas](/curso/matematicas-base/3).

**Sigues con:** [Módulo 5: Ecuación cuadrática y números complejos](/curso/matematicas-base/5).

## Aprende construyendo

### Tema 1: Sistemas 2×2 por sustitución y eliminación · Fundamentos · 45 min

#### Explicación

> 📖 Zill & Dewar 13.1 (PDF 576–580). Estudia los **Ejemplos 13.1.1** (sustitución) y **13.1.4** (sistema sin solución).

**Para qué sirve:** un circuito de dos mallas da dos ecuaciones con dos corrientes desconocidas. Ninguna ecuación sola alcanza: necesitas las dos juntas.

**La idea gráfica.** Cada ecuación lineal con dos incógnitas es una **recta**. La solución del sistema es el punto que está en ambas rectas: su **cruce**.

![Solución de un sistema 2x2 como intersección de dos rectas](/content/figures/matematicas-base/m04-sistema-2x2.svg)

Eso explica los tres casos posibles: las rectas se cortan en un punto (una solución), son paralelas (ninguna) o son la misma recta (infinitas).

**Método de eliminación.** Si multiplicas una ecuación verdadera por un número, sigue siendo verdadera; y si sumas dos ecuaciones verdaderas, el resultado también lo es. Elige multiplicadores para que una incógnita tenga coeficientes **opuestos**; al sumar, desaparece.

#### Ejemplos

**Ejemplo resuelto.**

\[
\begin{cases} 5I_1 - 2I_2 = 12 \\ -2I_1 + 6I_2 = 4 \end{cases}
\]

1. Para eliminar \(I_1\): multiplica la primera por 2 y la segunda por 5. Quedan \(10I_1\) y \(-10I_1\).

\[
\begin{aligned}
10I_1 - 4I_2 &= 24 \\
-10I_1 + 30I_2 &= 20 \\ \hline
26I_2 &= 44 \;\Rightarrow\; I_2 = \tfrac{44}{26} = \tfrac{22}{13}
\end{aligned}
\]

2. Sustituye en la segunda: \(-2I_1 + 6\cdot\frac{22}{13} = 4 \Rightarrow -2I_1 = 4 - \frac{132}{13} = -\frac{80}{13} \Rightarrow I_1 = \frac{40}{13}\).
3. **Comprueba en la primera:** \(5\cdot\frac{40}{13} - 2\cdot\frac{22}{13} = \frac{200 - 44}{13} = \frac{156}{13} = 12\). ✓

**Método de sustitución.** Útil cuando una incógnita ya tiene coeficiente 1. En \(\begin{cases} 2x + y = 7 \\ x - y = -1 \end{cases}\): de la segunda, \(x = y - 1\); en la primera, \(2(y - 1) + y = 7 \Rightarrow 3y = 9 \Rightarrow y = 3\), y \(x = 2\).

> **Error común:** al multiplicar una ecuación, olvidar multiplicar también el lado derecho. \(5I_1 - 2I_2 = 12\) por 2 es \(10I_1 - 4I_2 = \mathbf{24}\), no 12.

#### Comprueba que funciona

Resuelve \(\begin{cases} 3x + 4y = 18 \\ 5x - 4y = 14 \end{cases}\).

<details>
<summary>Ver solución</summary>

Los coeficientes de \(y\) ya son opuestos: suma directamente. \(8x = 32 \Rightarrow x = 4\). En la primera: \(12 + 4y = 18 \Rightarrow y = 1{,}5\). Comprueba en la segunda: \(20 - 6 = 14\). ✓

</details>

### Tema 2: Sistemas 3×3 por eliminación escalonada · Aplicación · 50 min

#### Explicación

> 📖 Zill & Dewar 13.1 (PDF 580–583). Estudia los **Ejemplos 13.1.2, 13.1.3 y 13.1.5** (eliminación y sustitución hacia atrás en 3×3) y **13.1.6** (sistema homogéneo).

**Para qué sirve:** un circuito de tres mallas, o un sistema de control con tres variables de estado.

**Estrategia (eliminación de Gauss):** usa una ecuación para eliminar la **misma** incógnita de las otras dos. Te queda un sistema 2×2, que ya sabes resolver. Luego sustituyes hacia atrás.

![Esquema escalonado triangular para resolver un sistema lineal 3×3 y sustitución hacia atrás desde z hasta x](/content/figures/math-editorial/mb-m4-eliminacion-3x3.svg)

#### Ejemplos

**Ejemplo resuelto.**

\[
\begin{cases}
x + y + z = 6 & (1)\\
2x - y + z = 3 & (2)\\
x + 2y - z = 2 & (3)
\end{cases}
\]

1. **Elimina \(z\)** de dos pares de ecuaciones:
   - \((1) + (3)\): \(2x + 3y = 8\). Llámala (A).
   - \((2) + (3)\): \(3x + y = 5\). Llámala (B).
2. **Resuelve el 2×2** de (A) y (B). Multiplica (B) por 3: \(9x + 3y = 15\). Réstale (A): \(7x = 7 \Rightarrow x = 1\).
3. **Sustituye hacia atrás:** en (B), \(3 + y = 5 \Rightarrow y = 2\). En (1), \(1 + 2 + z = 6 \Rightarrow z = 3\).
4. **Comprueba en las tres:** \(1 + 2 + 3 = 6\) ✓; \(2 - 2 + 3 = 3\) ✓; \(1 + 4 - 3 = 2\) ✓.

**Solución: \((x, y, z) = (1, 2, 3)\).**

> **Error común:** eliminar \(z\) en un par y \(y\) en el otro. Para que quede un 2×2, **las dos** combinaciones deben eliminar la **misma** incógnita.

#### Comprueba que funciona

En el sistema anterior, ¿por qué conviene eliminar \(z\) primero y no \(x\)?

<details>
<summary>Ver solución</summary>

Porque los coeficientes de \(z\) son \(+1, +1, -1\): sumando directamente (1)+(3) y (2)+(3) desaparece, sin multiplicar nada. Elige siempre la incógnita que se elimine con menos trabajo.

</details>

### Tema 3: Regla de Cramer para 2×2 · Aplicación · 30 min

#### Explicación

> 📖 Zill & Dewar 14.7 (PDF 657–661). Estudia los **Ejemplos 14.7.2** (regla de Cramer) y **14.7.3**. Los determinantes se explican en 14.3 (PDF 627–634).

**Para qué sirve:** da una fórmula directa para cada incógnita, útil cuando los coeficientes tienen letras (\(R_1\), \(R_2\)…) o cuando solo te interesa **una** de las corrientes. Además, el **determinante** te dice al instante si el sistema tiene solución única; en el curso de Álgebra Lineal lo verás a fondo.

**El determinante de 2×2:**

\[
\begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc
\]

**La regla.** Para \(\begin{cases} ax + by = e \\ cx + dy = f \end{cases}\):

\[
D = \begin{vmatrix} a & b \\ c & d \end{vmatrix}, \quad
x = \frac{\begin{vmatrix} e & b \\ f & d \end{vmatrix}}{D}, \quad
y = \frac{\begin{vmatrix} a & e \\ c & f \end{vmatrix}}{D}
\]

Para \(x\), sustituye la **columna de \(x\)** por la columna de resultados; para \(y\), la de \(y\).

**Por qué funciona:** si haces la eliminación del Tema 1 con letras en vez de números, llegas exactamente a estas fórmulas. Cramer es la eliminación ya hecha de una vez para siempre.

![Regla de Cramer 2×2: sustitución de columnas por el vector independiente para obtener Δ, Δx y Δy](/content/figures/math-editorial/mb-m4-regla-cramer-2x2.svg)

#### Ejemplos

**Si \(D = 0\)** no hay solución única: las rectas son paralelas o coinciden.

#### Comprueba que funciona

Resuelve \(\begin{cases} x + 3y = 11 \\ 2x - y = 1 \end{cases}\) por Cramer.

<details>
<summary>Ver solución</summary>

\(D = (1)(-1) - (3)(2) = -7\). \(D_x = (11)(-1) - (3)(1) = -14\), \(D_y = (1)(1) - (11)(2) = -21\). \(x = \frac{-14}{-7} = 2\), \(y = \frac{-21}{-7} = 3\).

</details>

## Taller 4: Corrientes de malla de un circuito

> **Qué vas a resolver:** las corrientes de un circuito de dos mallas por eliminación y por Cramer, y después las de uno de tres mallas. Es el **análisis de mallas** que harás en Circuitos I; aquí te damos las ecuaciones ya planteadas para que te concentres en resolverlas.
> **Tiempo:** 60 min · **Material:** cuaderno. Todos los resultados fueron verificados.

[Laboratorio interactivo: dos rectas, su cruce y el determinante (Pestaña 5)](/visuals/temas/ingenieria/matematicas-base-lab.html#sistemas)

### Paso 0. De dónde salen las ecuaciones

En el análisis de mallas se asigna una corriente a cada lazo (\(I_1\), \(I_2\), …). Aplicando la ley de Kirchhoff de tensiones a cada lazo resulta una ecuación lineal por malla. El número que acompaña a \(I_1\) en la ecuación de la malla 1 es la suma de sus resistencias; el que acompaña a \(I_2\) es **menos** la resistencia que comparten. Esa estructura simétrica la vas a ver en todos los sistemas del taller.

### Paso 1. Circuito de dos mallas

\[
\begin{cases}
6I_1 - 4I_2 = 10 \\
-4I_1 + 8I_2 = -4
\end{cases}
\]

Mira la simetría: el \(-4\) aparece en ambas posiciones cruzadas. Es la resistencia de \(4\ \Omega\) compartida.

### Paso 2. Resuelve por eliminación

1. Para eliminar \(I_2\): multiplica la primera por 2: \(12I_1 - 8I_2 = 20\).
2. Suma con la segunda: \(12I_1 - 4I_1 = 20 - 4 \Rightarrow 8I_1 = 16 \Rightarrow I_1 = \mathbf{2\ A}\).
3. En la primera: \(12 - 4I_2 = 10 \Rightarrow I_2 = \mathbf{0{,}5\ A}\).
4. **Comprueba la segunda:** \(-8 + 4 = -4\). ✓

### Paso 3. Resuelve por Cramer

\[
D = \begin{vmatrix} 6 & -4 \\ -4 & 8 \end{vmatrix} = 48 - 16 = 32
\]

\[
I_1 = \frac{\begin{vmatrix} 10 & -4 \\ -4 & 8 \end{vmatrix}}{32} = \frac{80 - 16}{32} = \frac{64}{32} = 2, \qquad
I_2 = \frac{\begin{vmatrix} 6 & 10 \\ -4 & -4 \end{vmatrix}}{32} = \frac{-24 + 40}{32} = \frac{16}{32} = 0{,}5
\]

Los dos métodos coinciden. ✓

### Paso 4. Interpreta el resultado

Por la resistencia compartida pasan ambas corrientes de malla en sentidos opuestos, así que su corriente real es la **diferencia**: \(I_1 - I_2 = 2 - 0{,}5 = \mathbf{1{,}5\ A}\). Su tensión, con \(R = 4\ \Omega\): \(4\cdot 1{,}5 = 6\ \text{V}\).

### Paso 5. Circuito de tres mallas

\[
\begin{cases}
10I_1 - 4I_2 = 8 & (1)\\
-4I_1 + 12I_2 - 6I_3 = 8 & (2)\\
-6I_2 + 9I_3 = -12 & (3)
\end{cases}
\]

La malla 1 no toca a la 3, por eso falta \(I_3\) en (1) e \(I_1\) en (3). Aprovecha esos huecos:

1. De (1): \(I_1 = \dfrac{8 + 4I_2}{10} = 0{,}8 + 0{,}4I_2\).
2. De (3): \(9I_3 = -12 + 6I_2 \Rightarrow I_3 = -\tfrac{4}{3} + \tfrac{2}{3}I_2\).
3. Sustituye ambas en (2), que solo tendrá \(I_2\):

\[
-4(0{,}8 + 0{,}4I_2) + 12I_2 - 6\left(-\tfrac{4}{3} + \tfrac{2}{3}I_2\right) = 8
\]

\[
-3{,}2 - 1{,}6I_2 + 12I_2 + 8 - 4I_2 = 8 \;\Rightarrow\; 6{,}4I_2 + 4{,}8 = 8 \;\Rightarrow\; I_2 = \mathbf{0{,}5\ A}
\]

4. Hacia atrás: \(I_1 = 0{,}8 + 0{,}2 = \mathbf{1\ A}\); \(I_3 = -\tfrac{4}{3} + \tfrac{1}{3} = \mathbf{-1\ A}\).

### Paso 6. Comprueba y lee el signo

Sustituye en las tres: (1) \(10 - 2 = 8\) ✓; (2) \(-4 + 6 + 6 = 8\) ✓; (3) \(-3 - 9 = -12\) ✓.

\(I_3 = -1\ \text{A}\) **no es un error**: la corriente de la malla 3 circula en sentido contrario al que supusiste al plantear. En análisis de mallas eliges el sentido al azar y el signo del resultado te corrige.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| En el Paso 2 te da \(I_1 = 0{,}75\) | Multiplicaste el lado izquierdo por 2 pero no el derecho | \(6I_1 - 4I_2 = 10\) por 2 es \(= 20\). |
| \(D = 64\) en el Paso 3 | Sumaste \(48 + 16\) | \(ad - bc = 48 - (-4)(-4) = 48 - 16\). |
| \(I_2\) de Cramer sale negativo | Reemplazaste la columna equivocada | Para \(I_2\), la columna de resultados va en el lugar de la segunda columna. |
| En el Paso 5 te queda una ecuación con dos incógnitas | No sustituiste ambas expresiones en (2) | Usa (1) para \(I_1\) y (3) para \(I_3\); en (2) solo debe quedar \(I_2\). |
| Crees que \(I_3 = -1\) está mal | Interpretación | El signo solo indica sentido. Compruébalo en las tres ecuaciones. |

### Retos para afianzar

1. Cambia la fuente de la primera malla del Paso 1 para que la ecuación sea \(6I_1 - 4I_2 = 18\). Resuelve por Cramer.
2. ¿Qué pasaría si las ecuaciones fueran \(6I_1 - 4I_2 = 10\) y \(3I_1 - 2I_2 = 5\)? Calcula \(D\) y explica qué significa.
3. Resuelve el sistema del Paso 5 eliminando por otro orden (primero \(I_1\) usando (1) y (2)) y comprueba que llegas a lo mismo.

<details>
<summary>Ver las respuestas</summary>

1. \(D\) sigue siendo 32. \(I_1 = \frac{18\cdot8-(-4)(-4)}{32} = \frac{128}{32} = 4\) A. \(I_2 = \frac{6(-4)-(-4)(18)}{32} = \frac{48}{32} = 1{,}5\) A. Comprueba: \(24-6 = 18\) ✓ y \(-16+12 = -4\) ✓.
2. \(D = 6(-2)-(-4)(3) = 0\). La segunda ecuación es la mitad de la primera: no aporta información nueva. Hay **infinitas** soluciones, y falta una ecuación independiente.
3. Con \(I_1 = 0{,}8+0{,}4I_2\), la (2) queda \(10{,}4I_2-6I_3 = 11{,}2\). Multiplícala por 1,5 y súmala con la (3): \(9{,}6I_2 = 4{,}8\), \(I_2 = 0{,}5\) A. Luego \(I_3 = \frac{-12+3}{9} = -1\) A e \(I_1 = 1\) A: lo mismo.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Resuelve \(\begin{cases} x + y = 10 \\ x - y = 4 \end{cases}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Suma ambas: \(2x = 14 \Rightarrow x = 7\).
2. En la primera: \(7 + y = 10 \Rightarrow y = 3\). Comprueba: \(7 - 3 = 4\). ✓ **Solución: \((7, 3)\).**

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Calcula \(\begin{vmatrix} 3 & 2 \\ 5 & 4 \end{vmatrix}\) y \(\begin{vmatrix} 2 & -6 \\ -1 & 3 \end{vmatrix}\). ¿Cuál de los dos sistemas asociados tiene solución única?

<details>
<summary>Ver solución paso a paso</summary>

1. \(3\cdot 4 - 2\cdot 5 = 12 - 10 = 2\). Distinto de 0: solución única.
2. \(2\cdot 3 - (-6)(-1) = 6 - 6 = 0\). Sin solución única (rectas paralelas o iguales).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Resuelve \(\begin{cases} \frac{x}{2} + \frac{y}{3} = 4 \\ \frac{x}{4} - \frac{y}{6} = \frac{1}{2} \end{cases}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Quita fracciones: primera por 6 → \(3x + 2y = 24\); segunda por 12 → \(3x - 2y = 6\).
2. Suma: \(6x = 30 \Rightarrow x = 5\).
3. \(15 + 2y = 24 \Rightarrow y = 4{,}5\). **Solución: \((5;\ 4{,}5)\).**

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
¿Para qué valor de \(k\) el sistema \(\begin{cases} 2x - 4y = 6 \\ -x + ky = 5 \end{cases}\) no tiene solución?

<details>
<summary>Ver solución paso a paso</summary>

1. \(D = 2k - (-4)(-1) = 2k - 4\). Sin solución única si \(D = 0\): \(k = 2\).
2. Con \(k = 2\), la segunda por 2 da \(-2x + 4y = 10\); sumada con la primera: \(0 = 16\), imposible. Son rectas **paralelas**: **\(k = 2\)**.

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Detecta el error: «De \(\begin{cases} 2x + 3y = 8 \\ 2x - y = 4 \end{cases}\) resto las ecuaciones y obtengo \(3y - y = 4\), es decir \(y = 2\)».

<details>
<summary>Ver solución paso a paso</summary>

1. Al restar, el término \(-y\) se resta: \(3y - (-y) = 4y\), y el lado derecho \(8 - 4 = 4\).
2. Correcto: \(4y = 4 \Rightarrow y = 1\), y \(2x + 3 = 8 \Rightarrow x = 2{,}5\).
3. Comprueba: \(5 - 1 = 4\). ✓

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Resuelve \(\begin{cases} x + y + z = 2 \\ x - y + 2z = 1 \\ 2x + y - z = 5 \end{cases}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Elimina \(y\): (1)+(2) → \(2x + 3z = 3\) (A). (2)+(3) → \(3x + z = 6\) (B).
2. (B) por 3: \(9x + 3z = 18\); resta (A): \(7x = 15 \Rightarrow x = \frac{15}{7}\).
3. En (B): \(z = 6 - \frac{45}{7} = -\frac{3}{7}\). En (1): \(y = 2 - \frac{15}{7} + \frac{3}{7} = \frac{2}{7}\).
4. Comprueba (3): \(\frac{30}{7} + \frac{2}{7} + \frac{3}{7} = \frac{35}{7} = 5\). ✓ Las soluciones no siempre son enteras.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 13.1 Sistemas de ecuaciones lineales | 583 | 1–26 resolver · 27–30 sistemas especiales · aplicaciones al final | 1–25 impares | 759 |
| 14.7 Sistemas lineales: determinantes | 661 | 1–14 regla de Cramer | 1–13 impares | 762 |

## Autoevaluación del capítulo

```practica
id: sist-2x2
pregunta: Resuelve \(x+y=10\), \(x-y=4\). ¿Cuánto vale \(x\)?
respuesta: 7
unidad: 
tolerancia: 0
pista: Suma las ecuaciones: \(2x=14\).
solucion: \(x=7\), \(y=3\).
paso: \(x=7\), \(y=3\).
paso: Resultado comprobado: 7.
```

```practica
id: cramer
pregunta: En \(\begin{cases}x+y=10\\x-y=4\end{cases}\), ¿cuánto vale \(y\)?
respuesta: 3
unidad: 
tolerancia: 0
pista: Resta las ecuaciones: \(2y=6\).
solucion: \(y=3\).
paso: \(y=3\).
paso: Resultado comprobado: 3.
```
