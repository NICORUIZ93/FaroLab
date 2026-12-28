# Módulo 2: Métodos de análisis: nodos y mallas

Reducir redes funciona en circuitos sencillos, pero con varias fuentes deja de alcanzar. Los métodos de nodos y de mallas son recetas sistemáticas que funcionan siempre: escribes una ecuación por nodo (o por malla), queda un sistema lineal y lo resuelves con matrices. Así trabajan por dentro los simuladores como SPICE. Cierra con el **Taller 2**: resolver con NumPy el mismo circuito por los dos métodos y comprobar que coinciden.

> 📖 **Lee en tu libro:** Alexander y Sadiku, capítulo 3, «Métodos de análisis» (PDF 89–115).

**Necesitas:** el [capítulo 1](/curso/circuitos-i/1) (Ohm y Kirchhoff), y sistemas de ecuaciones ([Matemáticas Base, capítulo 4](/curso/matematicas-base/4)) o eliminación de Gauss ([Álgebra Lineal, capítulo 2](/curso/algebra-lineal/2)).

**Al terminar podrás:**
- Aplicar el análisis nodal, incluso con fuentes de tensión entre nodos (supernodo).
- Aplicar el análisis de mallas, incluso con fuentes de corriente (supermalla).
- Escribir directamente la matriz de conductancias o de resistencias «por inspección».
- Elegir el método que da menos ecuaciones y resolverlo con matrices.

**Vienes de:** [Módulo 1: Leyes básicas: Ohm, Kirchhoff, divisores y reducción de redes](/curso/circuitos-i/1).

**Sigues con:** [Módulo 3: Teoremas de circuitos: superposición, Thévenin, Norton y máxima potencia](/curso/circuitos-i/3).

## Aprende construyendo

### Tema 1: Análisis nodal · Aplicación · 50 min

#### Explicación

> 📖 Alexander y Sadiku 3.2 (PDF 90–95). Estudia los **Ejemplos 3.1 y 3.2** (PDF 92–93).

**Para qué sirve:** es el método más usado. Las tensiones de nodo son justo lo que mides con un multímetro respecto a tierra.

**La receta:**
1. Elige un **nodo de referencia** (tierra), normalmente el que tiene más conexiones. Su tensión es 0.
2. Nombra las tensiones de los demás nodos: \(v_1, v_2, \ldots\). Son las incógnitas.
3. Escribe la **LKC en cada nodo** que no sea tierra, expresando cada corriente con Ohm: la corriente de \(v_a\) hacia \(v_b\) por una resistencia \(R\) es \(\frac{v_a - v_b}{R}\).
4. Resuelve el sistema.

Con \(n\) nodos salen \(n - 1\) ecuaciones.

![Análisis nodal: fuentes de 3 A y 2 A, resistores de 4 Ω, 2 Ω y 6 Ω](/content/figures/circuitos/c05-nodal.svg)

**Ejemplo con la figura** (corrientes que salen = corrientes que entran):

\[
\text{Nodo 1:}\ \frac{v_1}{4} + \frac{v_1 - v_2}{2} = 3 \qquad \text{Nodo 2:}\ \frac{v_2}{6} + \frac{v_2 - v_1}{2} = 2
\]

En forma de matriz, \(G\,\mathbf{v} = \mathbf{i}\):

\[
\begin{bmatrix} \tfrac14 + \tfrac12 & -\tfrac12 \\ -\tfrac12 & \tfrac16 + \tfrac12 \end{bmatrix}
\begin{bmatrix} v_1 \\ v_2 \end{bmatrix} = \begin{bmatrix} 3 \\ 2 \end{bmatrix}
\]

La solución da \(v_1 = v_2 = 12\ \text{V}\): por la resistencia de 2 Ω no pasa corriente. Es una casualidad de estos valores, y el taller la comprueba.

> **Error común:** olvidar el término de la resistencia que va a tierra, o escribir \(v_2 - v_1\) en el nodo 1. En la ecuación del nodo \(k\), siempre va **\(v_k\) menos el otro nodo**.

#### Ejemplos

```practica
id: nodal-1
pregunta: Un nodo \(v\) recibe \(2\ \text{A}\) de una fuente y tiene dos resistencias a tierra, de \(10\ \Omega\) y \(10\ \Omega\). ¿Cuánto vale \(v\)?
respuesta: 10
unidad: V
pista: LKC: \(\frac{v}{10} + \frac{v}{10} = 2\).
solucion: \(\frac{v}{5} = 2\), así que \(v = 10\ \text{V}\).
paso: \(\frac{v}{5} = 2\), así que \(v = 10\ \text{V}\).
paso: Resultado comprobado: 10.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Análisis nodal»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Fuentes de tensión entre nodos: el supernodo · Aplicación · 40 min

#### Explicación

> 📖 Alexander y Sadiku 3.3 (PDF 96–98). Estudia los **Ejemplos 3.3 y 3.4** (PDF 97).

**El problema:** la corriente de una fuente de tensión no se puede escribir con Ohm, porque una fuente de tensión deja pasar la corriente que sea.

**La solución:**
- Si la fuente va de un nodo a **tierra**, ese nodo ya está resuelto: su tensión es la de la fuente.
- Si va **entre dos nodos**, se encierran los dos en un **supernodo**: se aplica la LKC a todo el conjunto (las corrientes que salen del supernodo) y se añade la ecuación de la fuente, \(v_a - v_b = V_s\).

#### Ejemplos

**Ejemplo:** una fuente de 5 V con el + en \(v_a\) y el − en \(v_b\); 10 Ω de \(v_a\) a tierra; 5 Ω de \(v_b\) a tierra; 3 A que entran a \(v_a\).

\[
v_a - v_b = 5, \qquad \frac{v_a}{10} + \frac{v_b}{5} = 3 \;\Rightarrow\; v_a \approx 13{,}33\ \text{V},\; v_b \approx 8{,}33\ \text{V}
\]

> **Error común:** escribir la LKC en cada nodo del supernodo por separado. La corriente de la fuente es desconocida; por eso se suman los dos nodos y ese término desaparece.

```practica
id: supernodo-1
pregunta: En el ejemplo del supernodo, ¿cuánta corriente baja por la resistencia de \(5\ \Omega\)?
respuesta: 1,6667
unidad: A
tolerancia: 1%
pista: \(i = v_b / 5\) con \(v_b \approx 8{,}33\ \text{V}\).
solucion: \(8{,}333/5 \approx 1{,}667\ \text{A}\). Por la de 10 Ω bajan 1,333 A, y entre las dos suman los 3 A que entran.
paso: \(8{,}333/5 \approx 1{,}667\ \text{A}\). Por la de 10 Ω bajan 1,333 A, y entre las dos suman los 3 A que entran.
paso: Resultado comprobado: 1,6667.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Fuentes de tensión entre nodos: el supernodo»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Análisis de mallas · Aplicación · 50 min

#### Explicación

> 📖 Alexander y Sadiku 3.4 (PDF 99–102). Estudia los **Ejemplos 3.5 y 3.6** (PDF 101–102).

**Para qué sirve:** es el método dual del nodal. Conviene cuando el circuito tiene muchas fuentes de tensión o elementos en serie.

**La receta** (solo para circuitos **planos**, que se dibujan sin cruces):
1. Asigna una **corriente de malla** a cada «ventana» del circuito, todas en el mismo sentido (horario).
2. Escribe la **LKV en cada malla**. Por una resistencia compartida entre dos mallas pasa la **diferencia** de las dos corrientes.
3. Resuelve el sistema.

![Análisis de mallas: fuentes de 20 V y 10 V, resistores de 2 Ω, 4 Ω y 6 Ω](/content/figures/circuitos/c06-mallas.svg)

**Ejemplo con la figura:**

\[
\text{Malla 1:}\ -20 + 2i_1 + 4(i_1 - i_2) = 0 \qquad \text{Malla 2:}\ 4(i_2 - i_1) + 6i_2 + 10 = 0
\]

\[
\begin{bmatrix} 6 & -4 \\ -4 & 10 \end{bmatrix}\begin{bmatrix} i_1 \\ i_2 \end{bmatrix} = \begin{bmatrix} 20 \\ -10 \end{bmatrix}
\;\Rightarrow\; i_1 \approx 3{,}636\ \text{A},\; i_2 \approx 0{,}455\ \text{A}
\]

Por la resistencia de 4 Ω pasa \(i_1 - i_2 \approx 3{,}18\ \text{A}\).

> **Error común:** pensar que una corriente de malla es la corriente «de un cable». Es una variable auxiliar: la corriente real de una rama compartida es la diferencia de dos corrientes de malla.

#### Ejemplos

```practica
id: malla-1
pregunta: Una sola malla tiene una fuente de \(12\ \text{V}\) y resistencias de \(1\ \Omega\), \(2\ \Omega\) y \(3\ \Omega\) en serie. ¿Cuánto vale la corriente de malla?
respuesta: 2
unidad: A
pista: LKV: \(-12 + (1 + 2 + 3)\,i = 0\).
solucion: \(i = 12/6 = 2\ \text{A}\).
paso: \(i = 12/6 = 2\ \text{A}\).
paso: Resultado comprobado: 2.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Análisis de mallas»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Fuentes de corriente y la supermalla · Aplicación · 35 min

#### Explicación

> 📖 Alexander y Sadiku 3.5 (PDF 103–104). Estudia el **Ejemplo 3.7** (PDF 104).

**El problema:** la tensión de una fuente de corriente es desconocida, así que no se puede poner en la LKV.

**La solución (el dual del supernodo):**
- Si la fuente está en una rama que pertenece a **una sola malla**, esa corriente de malla ya está resuelta: es la de la fuente.
- Si está **entre dos mallas**, se forma una **supermalla**: se escribe la LKV por el contorno que rodea a las dos (evitando la fuente) y se añade \(i_a - i_b = I_s\).

#### Ejemplos

```practica
id: supermalla-1
pregunta: Una fuente de corriente de \(2\ \text{A}\) está entre dos mallas, con el sentido de \(i_1\). Si \(i_2 = 3\ \text{A}\), ¿cuánto vale \(i_1\)?
respuesta: 5
unidad: A
pista: La fuente impone \(i_1 - i_2 = 2\).
solucion: \(i_1 = 2 + 3 = 5\ \text{A}\).
paso: \(i_1 = 2 + 3 = 5\ \text{A}\).
paso: Resultado comprobado: 5.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Fuentes de corriente y la supermalla»:** revisa signos, unidades y cada paso algebraico.

### Tema 5: Por inspección, y cómo elegir el método · Aplicación · 30 min

#### Explicación

> 📖 Alexander y Sadiku 3.6 y 3.7 (PDF 105–109). Estudia los **Ejemplos 3.8 y 3.9** (PDF 106–107).

**Por inspección:** si el circuito solo tiene fuentes **independientes de corriente** (para nodos) o **de tensión** (para mallas), la matriz se escribe sin plantear ecuaciones:
- En la **diagonal**: la suma de las conductancias conectadas a ese nodo (o de las resistencias de esa malla).
- **Fuera de la diagonal**: menos la conductancia (o resistencia) compartida entre los dos nodos (o mallas).
- El resultado es una matriz **simétrica**. Compárala con las del Tema 1 y el Tema 3.

**¿Nodos o mallas?** Elige el que dé **menos ecuaciones**:
- Nodal: \(n - 1\) ecuaciones, menos una por cada fuente de tensión.
- Mallas: \(b - n + 1\) ecuaciones, menos una por cada fuente de corriente.
- Si buscas una **tensión**, suele convenir nodal; si buscas una **corriente**, mallas.

> **Error común:** usar «por inspección» con fuentes dependientes. La matriz deja de ser simétrica y hay que plantear las ecuaciones normalmente.

#### Ejemplos

```practica
id: metodo-1
pregunta: Un circuito tiene 4 nodos y 7 ramas, sin fuentes especiales. ¿Qué método da menos ecuaciones?
opciones:
- Mallas
- [x] Nodal
- Dan las mismas
pista: Nodal: \(n - 1\). Mallas: \(b - n + 1\).
solucion: Nodal da \(4 - 1 = 3\) ecuaciones; mallas, \(7 - 4 + 1 = 4\). Gana el nodal.
paso: Nodal da \(4 - 1 = 3\) ecuaciones; mallas, \(7 - 4 + 1 = 4\). Gana el nodal.
paso: Verifica unidades y consistencia del resultado.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Por inspección, y cómo elegir el método»:** revisa signos, unidades y cada paso algebraico.

## Taller 2: Un circuito, dos métodos, una matriz

> **Qué vas a hacer:** escribir las matrices de conductancias y de resistencias de los ejemplos del capítulo, resolverlas con NumPy y comprobar que el método de nodos y el de mallas dan la misma corriente. Al final, resolver un supernodo.
> **Tiempo:** 50 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

### Paso 1. Escribe las matrices (a mano)

Nodal (Tema 1): \(G = \begin{bmatrix} 0{,}75 & -0{,}5 \\ -0{,}5 & 0{,}667 \end{bmatrix}\), \(\mathbf{i} = [3,\ 2]\). Mallas (Tema 3): \(R = \begin{bmatrix} 6 & -4 \\ -4 & 10 \end{bmatrix}\), \(\mathbf{e} = [20,\ -10]\).

### Paso 2. La misma red de mallas por nodos (a mano)

La red del Tema 3 tiene un solo nodo desconocido (el central, \(v_c\)):

\[
\frac{v_c - 20}{2} + \frac{v_c}{4} + \frac{v_c - 10}{6} = 0 \;\Rightarrow\; v_c \approx 12{,}73\ \text{V}
\]

Por la de 4 Ω: \(12{,}73/4 \approx 3{,}18\ \text{A}\), lo mismo que con mallas, pero con **una** ecuación en vez de dos.

### Paso 3. Comprueba con Python

**Archivo:** `taller2.py`

```python
# Taller 2 · Circuitos I: análisis nodal y de mallas con matrices (NumPy)
import numpy as np

# 1) Nodal (figura): 3 A entra a V1, 4 Ω de V1 a tierra, 2 Ω entre V1 y V2,
#    6 Ω de V2 a tierra, 2 A entra a V2.   G · v = i
G = np.array([[1/4 + 1/2, -1/2],
              [-1/2, 1/6 + 1/2]])
i = np.array([3, 2])
V1, V2 = np.linalg.solve(G, i)
print("1) Matriz de conductancias G =\n", np.round(G, 4))
print(f"   V1 = {V1:.4f} V | V2 = {V2:.4f} V | I(2 Ω) = {(V1-V2)/2:.4f} A")

# 2) Mallas (figura): 20 V –2 Ω– nodo –6 Ω– 10 V, con 4 Ω al centro.
#    Malla 1: -20 + 2 i1 + 4 (i1 - i2) = 0 ;  Malla 2: 4 (i2 - i1) + 6 i2 + 10 = 0
R = np.array([[2 + 4, -4],
              [-4, 4 + 6]])
e = np.array([20, -10])
i1, i2 = np.linalg.solve(R, e)
print("2) Matriz de resistencias R =\n", R)
print(f"   i1 = {i1:.4f} A | i2 = {i2:.4f} A | I(4 Ω) = i1 - i2 = {i1-i2:.4f} A (hacia abajo)")

# 3) La misma red por nodos: un solo nodo central Vc
Vc = (20/2 + 10/6) / (1/2 + 1/4 + 1/6)
print(f"3) Por nodos: Vc = {Vc:.4f} V → I(4 Ω) = {Vc/4:.4f} A  (coincide con mallas)")

# 4) Supernodo: fuente de 5 V entre Va (+) y Vb; 10 Ω de Va a tierra, 5 Ω de Vb a tierra, 3 A entra a Va
#    Restricción Va - Vb = 5 ; LKC al supernodo: Va/10 + Vb/5 = 3
A = np.array([[1, -1], [1/10, 1/5]])
Va, Vb = np.linalg.solve(A, [5, 3])
print(f"4) Supernodo: Va = {Va:.4f} V | Vb = {Vb:.4f} V | comprobación LKC = {Va/10 + Vb/5:.4f} A")
```

```bash
python3 taller2.py
```

**Salida real:**
```text
1) Matriz de conductancias G =
 [[ 0.75   -0.5   ]
 [-0.5     0.6667]]
   V1 = 12.0000 V | V2 = 12.0000 V | I(2 Ω) = 0.0000 A
2) Matriz de resistencias R =
 [[ 6 -4]
 [-4 10]]
   i1 = 3.6364 A | i2 = 0.4545 A | I(4 Ω) = i1 - i2 = 3.1818 A (hacia abajo)
3) Por nodos: Vc = 12.7273 V → I(4 Ω) = 3.1818 A  (coincide con mallas)
4) Supernodo: Va = 13.3333 V | Vb = 8.3333 V | comprobación LKC = 3.0000 A
```

`np.linalg.solve(G, i)` resuelve \(G\,\mathbf{v} = \mathbf{i}\) con eliminación de Gauss, exactamente el método del capítulo 2 de Álgebra Lineal. Los simuladores de circuitos hacen esto mismo con matrices de miles de nodos.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `LinAlgError: Singular matrix` | Falta la referencia a tierra o un nodo quedó flotando | Toda red necesita un nodo de referencia conectado al resto. |
| Mallas y nodos no coinciden | Signo de la fuente de 10 V | Recorriendo la malla 2 en sentido horario entras por su +: \(+10\). |
| La matriz no es simétrica | Hay una fuente dependiente o un error de signo | Sin dependientes, la matriz es siempre simétrica: revisa los términos fuera de la diagonal. |

### Retos para afianzar

1. Cambia la fuente de 2 A de la red nodal por 4 A: ¿sigue sin pasar corriente por la de 2 Ω? ¿Por qué no?
2. Resuelve la red nodal también por mallas (transformando las fuentes de corriente, que verás en el capítulo 3).
3. Agrega una fuente dependiente \(2\,i_x\) y comprueba que la matriz deja de ser simétrica.

<details>
<summary>Ver las respuestas</summary>

1. Ya no: \(v_1 = 16\) V y \(v_2 = 18\) V, y pasa 1 A del nodo 2 al 1. Antes no pasaba porque cada fuente, sola con su resistencia, daba lo mismo: \(3\cdot4 = 12\) y \(2\cdot6 = 12\). Con 4 A, el nodo 2 «querría» 24 V.
2. 3 A con 4 Ω equivale a 12 V en serie con 4 Ω. 2 A con 6 Ω, a 12 V en serie con 6 Ω. La única malla da \(-12+(4+2+6)i+12 = 0\), o sea \(i = 0\): igual que por nodos.
3. Un ejemplo: \(i_x = \frac{v_1}{4}\) y una fuente que **saca** \(2i_x\) del nodo 2. Su ecuación gana \(+\frac{v_1}{2}\), y \(G = \begin{bmatrix}0{,}75&-0{,}5\\0&0{,}667\end{bmatrix}\). Ya no es simétrica: el nodo 1 manda sobre el 2 sin que el 2 mande igual sobre el 1. Con las fuentes del capítulo da \(v_1 = 6\) V y \(v_2 = 3\) V.

</details>

## Problemas de tu libro

Alexander y Sadiku, capítulo 3: problemas desde la **página 116 del PDF**. Respuestas de los impares desde la **829**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 3.2 y 3.3 Análisis nodal y supernodo | 3.1–3.32 | 3.1, 3.3, 3.7, 3.11, 3.17, 3.23 |
| 3.4 y 3.5 Mallas y supermalla | 3.33–3.66 | 3.37, 3.41, 3.45, 3.49, 3.53 |
| 3.6 Por inspección | 3.67–3.74 | 3.67, 3.69, 3.71 |
| 3.8 Con PSpice | 3.75–3.83 | 3.75, 3.77 |
| 3.9 Aplicaciones | 3.84 en adelante | 3.85 |
