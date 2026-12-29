# Módulo 0: Vectores y producto punto

> **Contrato del curso:** este curso cubre vectores, matrices, sistemas lineales, determinantes, rango y autovalores, con la mira puesta en las **variables de estado** de Control Moderno (Ogata). Supone Matemáticas Base (sobre todo sistemas 2×2 y 3×3, Capítulo 4, y números complejos, Capítulo 5). No cubre cálculo vectorial (`calculo`).

> 📖 **Tu libro de texto:** David C. Lay, *Álgebra lineal y sus aplicaciones* (4.ª ed.), en tu biblioteca (`53_Libros/Matemáticas/Álgebra`, en Drive o el disco Toshiba). Cada capítulo te dice qué sección leer, qué ejemplos estudiar y qué ejercicios resolver. Las páginas son las del **visor de PDF**: página del índice + 18. Las respuestas de los ejercicios impares empiezan en la **página 527 del PDF**. Como libro de consulta tienes también el Grossman en la misma carpeta.

Un vector es una cantidad con **tamaño y dirección**: una fuerza, una velocidad, la posición de un robot. También es una simple lista de números, como las variables de estado de un sistema \((v_C, i_L)\). En este capítulo aprendes a operarlos y a medir ángulos entre ellos con el producto punto. Cierra con el **Taller 0**: encontrar la fuerza que equilibra un nodo de una armadura y el trabajo de una fuerza.

**Sigues con:** [Módulo 1: Matrices como transformaciones](/curso/algebra-lineal/1).

### Instalación del entorno desde cero (Windows, macOS y Linux)

Todo se puede resolver a mano, y así debes hacerlo primero. Para **comprobar** tus resultados usarás Python con NumPy, la librería con la que se hace álgebra lineal en la industria.

| Sistema | Instalar | Comprobar |
|---|---|---|
| **Windows** | Descarga Python 3 de python.org (marca *Add python.exe to PATH*); luego en PowerShell: `py -m pip install numpy` | `py -c "import numpy; print(numpy.__version__)"` |
| **macOS** | En Terminal: `brew install python` y `python3 -m pip install numpy` | `python3 -c "import numpy; print(numpy.__version__)"` |
| **Linux** | `sudo apt install python3 python3-numpy` | `python3 -c "import numpy; print(numpy.__version__)"` |

Si el comando de comprobación imprime un número de versión (por ejemplo `2.x.x`), estás listo. Si dice `No module named numpy`, repite la instalación; en Windows, si `py` no existe, reinstala Python marcando *Add to PATH*.

> 📖 **Lee en tu libro:** Lay, capítulo 1, sección 1.3, y capítulo 6, secciones 6.1 y 6.2 (PDF 42–51 y 348–364).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#py)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso es sobre todo de **papel y lápiz** con calculadora; cuando aparezca código, es **Python**: lo escribes en VS Code en archivos `.py` y lo ejecutas con `python3 archivo.py`.

## Aprende construyendo

### Tema 1: Qué es un vector y cómo se opera · Fundamentos · 35 min

#### Explicación

> 📖 Lay 1.3 (PDF 42–49): vectores en \(\mathbb{R}^2\) y \(\mathbb{R}^n\), suma, escalar y combinaciones lineales. Estudia los **Ejemplos 1.3.1–1.3.4**.

**Para qué sirve:** sumar fuerzas en un nodo, combinar velocidades, guardar en una sola variable el estado completo de un sistema.

**Dos formas de verlo.** Geométricamente, una flecha que va del origen al punto \((3, 4)\). Algebraicamente, la lista \(\mathbf{u} = (3, 4)\). Ambas son lo mismo, y en \(\mathbb{R}^n\) (con \(n\) componentes) solo sirve la segunda: no puedes dibujar un vector de 5 componentes, pero sí operarlo.

![Vector en el plano y proyección ortogonal](/content/figures/fundamentos/alg-vectores.svg)

**Operaciones, componente a componente:**

| Operación | Regla | Ejemplo con \(\mathbf{u} = (3, 4)\), \(\mathbf{v} = (1, -2)\) |
|---|---|---|
| Suma | \((u_1 + v_1, u_2 + v_2)\) | \((4, 2)\): poner una flecha a continuación de la otra |
| Escalar por vector | \((ku_1, ku_2)\) | \(2\mathbf{u} = (6, 8)\): misma dirección, doble de largo |
| Resta | \(\mathbf{u} + (-1)\mathbf{v}\) | \((2, 6)\): la flecha que va de la punta de \(\mathbf{v}\) a la de \(\mathbf{u}\) |

**Norma (tamaño).** Es Pitágoras en \(n\) dimensiones:

\[
\|\mathbf{u}\| = \sqrt{u_1^2 + u_2^2 + \dots + u_n^2}, \qquad \|(3, 4)\| = 5, \qquad \|(2, -1, 2, 4)\| = \sqrt{25} = 5
\]

**Vector unitario:** un vector dividido entre su norma, \(\hat{\mathbf{u}} = \frac{\mathbf{u}}{\|\mathbf{u}\|}\). Tiene tamaño 1 y solo guarda la **dirección**: \(\frac{(3, 4)}{5} = (0{,}6;\ 0{,}8)\).

#### Ejemplos

> **Error común:** calcular la norma sumando sin elevar al cuadrado: \(\|(3, 4)\| = 3 + 4 = 7\). Es \(\sqrt{9 + 16} = 5\).

#### Comprueba que funciona

Con \(\mathbf{a} = (2, -1, 2)\), calcula \(3\mathbf{a}\), \(\|\mathbf{a}\|\) y el unitario \(\hat{\mathbf{a}}\).

<details>
<summary>Ver solución</summary>

\(3\mathbf{a} = (6, -3, 6)\). \(\|\mathbf{a}\| = \sqrt{4 + 1 + 4} = 3\). \(\hat{\mathbf{a}} = \left(\frac{2}{3}, -\frac{1}{3}, \frac{2}{3}\right)\); compruébalo: su norma es \(\sqrt{\frac{4 + 1 + 4}{9}} = 1\).

</details>

### Tema 2: Producto punto, ángulo y perpendicularidad · Fundamentos · 40 min

#### Explicación

![Interpretación geométrica del producto punto u·v = |u||v|cos(θ): positivo en ángulo agudo, cero en 90° y negativo en ángulo obtuso](/content/figures/math-editorial/al-m0-producto-punto.svg)

> 📖 Lay 6.1 (PDF 348–355): producto interior, longitud, distancia y ortogonalidad. Estudia los **Ejemplos 6.1.1–6.1.4**; el ángulo entre vectores está al final de la sección (PDF 353).

**Para qué sirve:** calcular el trabajo de una fuerza, la potencia, la componente de una fuerza en una dirección y saber si dos direcciones son perpendiculares. En procesamiento de señales mide cuánto se parecen dos señales.

**Definición algebraica:** multiplicas componente a componente y sumas. El resultado es un **número**, no un vector.

\[
\mathbf{u}\cdot\mathbf{v} = u_1v_1 + u_2v_2 + \dots + u_nv_n
\]

**Significado geométrico:**

\[
\boxed{\mathbf{u}\cdot\mathbf{v} = \|\mathbf{u}\|\,\|\mathbf{v}\|\cos\theta}
\]

**Por qué son lo mismo:** aplica la ley del coseno al triángulo formado por \(\mathbf{u}\), \(\mathbf{v}\) y \(\mathbf{u} - \mathbf{v}\): \(\|\mathbf{u} - \mathbf{v}\|^2 = \|\mathbf{u}\|^2 + \|\mathbf{v}\|^2 - 2\|\mathbf{u}\|\|\mathbf{v}\|\cos\theta\). Si desarrollas el lado izquierdo componente a componente, aparece \(\|\mathbf{u}\|^2 + \|\mathbf{v}\|^2 - 2\,\mathbf{u}\cdot\mathbf{v}\). Igualando, sale la fórmula.

**Lo que te dice el signo:**

| \(\mathbf{u}\cdot\mathbf{v}\) | Ángulo | Interpretación |
|---|---|---|
| \(> 0\) | agudo (< 90°) | apuntan «hacia el mismo lado» |
| \(= 0\) | recto (90°) | **perpendiculares** (ortogonales) |
| \(< 0\) | obtuso (> 90°) | apuntan en sentidos opuestos |

#### Ejemplos

**Ejemplo resuelto.** Ángulo entre \(\mathbf{a} = (2, 1)\) y \(\mathbf{b} = (1, 3)\).

1. \(\mathbf{a}\cdot\mathbf{b} = 2 + 3 = 5\).
2. \(\|\mathbf{a}\| = \sqrt{5}\), \(\|\mathbf{b}\| = \sqrt{10}\).
3. \(\cos\theta = \frac{5}{\sqrt{50}} = \frac{1}{\sqrt{2}} \approx 0{,}707 \Rightarrow \theta = 45°\).

**Perpendicularidad sin dibujar:** \((1, 2, 2)\cdot(2, 1, -2) = 2 + 2 - 4 = 0\). Son perpendiculares, aunque en 3D sea difícil verlo.

> **Error común:** esperar un vector como resultado del producto punto. \((2, 1)\cdot(1, 3) = 5\), un número.

#### Comprueba que funciona

¿Son perpendiculares \((3, 4)\) y \((4, -3)\)?

<details>
<summary>Ver solución</summary>

\(12 - 12 = 0\): **sí**. Girar \((a, b)\) 90° da \((b, -a)\) o \((-b, a)\), igual que multiplicar por \(-j\) o \(j\) en complejos.

</details>

### Tema 3: Proyección de un vector sobre otro · Aplicación · 35 min

#### Explicación

![Proyección ortogonal de u sobre v y residuo perpendicular](/content/figures/math-editorial/al-proyeccion-vector.svg)

Observa en la figura que el vector error cae en ángulo recto sobre `v`: ese es el punto más cercano a `u`.

> 📖 Lay 6.2 (PDF 358–360): proyección ortogonal sobre una recta. Estudia los **Ejemplos 6.2.3** y **6.2.4** (distancia de un punto a una recta).

**Para qué sirve:** la componente de una fuerza a lo largo de una rampa, la parte de una señal que se parece a otra, la mejor aproximación de un dato (mínimos cuadrados, en Métodos Numéricos).

**La sombra.** La proyección de \(\mathbf{a}\) sobre \(\mathbf{b}\) es la «sombra» de \(\mathbf{a}\) sobre la recta de \(\mathbf{b}\) si la luz cae perpendicular.

\[
\text{comp}_{\mathbf{b}}\,\mathbf{a} = \mathbf{a}\cdot\hat{\mathbf{b}} = \frac{\mathbf{a}\cdot\mathbf{b}}{\|\mathbf{b}\|} \quad(\text{un número}), \qquad
\text{proy}_{\mathbf{b}}\,\mathbf{a} = \frac{\mathbf{a}\cdot\mathbf{b}}{\mathbf{b}\cdot\mathbf{b}}\,\mathbf{b} \quad(\text{un vector})
\]

#### Ejemplos

**Ejemplo.** \(\text{proy}_{(1,3)}(2, 1) = \frac{5}{10}(1, 3) = (0{,}5;\ 1{,}5)\).

**Comprobación de que es la sombra correcta:** lo que sobra, \(\mathbf{a} - \text{proy} = (1{,}5;\ -0{,}5)\), debe ser perpendicular a \(\mathbf{b}\): \((1{,}5)(1) + (-0{,}5)(3) = 0\). ✓

> **Error común:** dividir entre \(\|\mathbf{b}\|\) en vez de \(\mathbf{b}\cdot\mathbf{b} = \|\mathbf{b}\|^2\) en el vector proyección. Con un \(\mathbf{b}\) unitario son lo mismo; con cualquier otro, no.

#### Comprueba que funciona

Proyecta \((4, 2)\) sobre \((1, 0)\).

<details>
<summary>Ver solución</summary>

\(\frac{4}{1}(1, 0) = (4, 0)\). Proyectar sobre el eje \(x\) es quedarse con la coordenada \(x\).

</details>

## Taller 0: Equilibrio de un nodo y trabajo de una fuerza

> **Qué vas a resolver:** la fuerza que hay que añadir para que un nodo de una armadura quede en equilibrio, el trabajo de una fuerza que arrastra una caja y la componente de esa fuerza a lo largo de una rampa. Primero a mano; después compruebas con NumPy.
> **Tiempo:** 45 min · **Probado con:** Python 3 y NumPy 2. Las salidas son reales.

[Laboratorio interactivo: producto punto y proyección (Pestaña 1)](/visuals/temas/ingenieria/algebra-lineal-lab.html#punto)

### Paso 0. La regla física

Un nodo está en **equilibrio** si la suma vectorial de todas las fuerzas es cero: \(\mathbf{F}_1 + \mathbf{F}_2 + \mathbf{F}_3 = \mathbf{0}\). Si la suma no es cero, el nodo se acelera.

### Paso 1. La fuerza que equilibra (a mano)

Sobre el nodo actúan \(\mathbf{F}_1 = (30, 40)\ \text{N}\) y \(\mathbf{F}_2 = (-50, 10)\ \text{N}\).

1. Despeja: \(\mathbf{F}_3 = -(\mathbf{F}_1 + \mathbf{F}_2)\).
2. \(\mathbf{F}_1 + \mathbf{F}_2 = (30 - 50,\ 40 + 10) = (-20, 50)\).
3. \(\mathbf{F}_3 = (20, -50)\ \text{N}\).
4. Tamaño: \(\|\mathbf{F}_3\| = \sqrt{400 + 2500} = \sqrt{2900} \approx 53{,}85\ \text{N}\).
5. Dirección: \(\arctan\frac{-50}{20} \approx -68{,}2°\) (cuarto cuadrante: abajo a la derecha).

### Paso 2. Trabajo de una fuerza (a mano)

Una fuerza \(\mathbf{F} = (10, 5)\ \text{N}\) arrastra una caja con desplazamiento \(\mathbf{d} = (3, 4)\ \text{m}\). El trabajo es el producto punto: solo cuenta la parte de la fuerza que va en la dirección del movimiento.

\[
W = \mathbf{F}\cdot\mathbf{d} = 30 + 20 = 50\ \text{J}
\]

Ángulo entre ambas: \(\cos\theta = \frac{50}{\|\mathbf{F}\|\|\mathbf{d}\|} = \frac{50}{\sqrt{125}\cdot 5} \approx 0{,}894 \Rightarrow \theta \approx 26{,}57°\).

### Paso 3. Componente a lo largo de una rampa (a mano)

La rampa sube en la dirección \((4, 3)\). Su unitario es \(\frac{(4, 3)}{5} = (0{,}8;\ 0{,}6)\). La componente de \(\mathbf{F}\) a lo largo de ella:

\[
\mathbf{F}\cdot\hat{\mathbf{u}} = 10(0{,}8) + 5(0{,}6) = 8 + 3 = 11\ \text{N}
\]

### Paso 4. Comprueba todo con NumPy

Crea `taller0.py` en una carpeta de trabajo (por ejemplo `~/labs/algebra-lineal`):

```python
import numpy as np

F1 = np.array([30.0, 40.0])
F2 = np.array([-50.0, 10.0])
F3 = -(F1 + F2)
print("F3 =", F3)
print("|F3| =", round(np.linalg.norm(F3), 2), "N")
print("ángulo F3 =", round(np.degrees(np.arctan2(F3[1], F3[0])), 1), "grados")
print("suma total =", F1 + F2 + F3)

F = np.array([10.0, 5.0])
d = np.array([3.0, 4.0])
print("trabajo W = F·d =", F @ d, "J")

rampa = np.array([4.0, 3.0])
u = rampa / np.linalg.norm(rampa)
print("unitario de la rampa =", u)
print("componente de F a lo largo de la rampa =", F @ u, "N")
cos_t = (F @ d) / (np.linalg.norm(F) * np.linalg.norm(d))
print("ángulo entre F y d =", round(np.degrees(np.arccos(cos_t)), 2), "grados")
```

```bash
python3 taller0.py
```

En Windows usa `py taller0.py`.

**Salida real:**
```text
F3 = [ 20. -50.]
|F3| = 53.85 N
ángulo F3 = -68.2 grados
suma total = [0. 0.]
trabajo W = F·d = 50.0 J
unitario de la rampa = [0.8 0.6]
componente de F a lo largo de la rampa = 11.0 N
ángulo entre F y d = 26.57 grados
```

| En NumPy | Significa |
|---|---|
| `np.array([...])` | un vector |
| `F @ d` | producto punto |
| `np.linalg.norm(v)` | norma \(\|\mathbf{v}\|\) |
| `np.arctan2(y, x)` | ángulo con el cuadrante correcto (mejor que `arctan(y/x)`) |

**Comprueba:** cada número de la salida coincide con lo que calculaste a mano. `suma total = [0. 0.]` confirma el equilibrio.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(\mathbf{F}_3 = (-20, 50)\) | Olvidaste el signo menos del despeje | La fuerza que equilibra es la **opuesta** de la suma. |
| Ángulo de \(\mathbf{F}_3\) igual a \(111{,}8°\) | Usaste `arctan` sin cuidar el cuadrante | \((20, -50)\) está abajo a la derecha: el ángulo es negativo. Usa `arctan2`. |
| `ModuleNotFoundError: No module named 'numpy'` | NumPy no está instalado en ese Python | Repite la instalación del inicio del capítulo con el mismo comando (`py` o `python3`) que usas para ejecutar. |
| `W = [30. 20.]` | Usaste `F * d` | `*` multiplica componente a componente; el producto punto es `@`. |

### Retos para afianzar

1. Añade una cuarta fuerza \(\mathbf{F}_4 = (0, -25)\ \text{N}\) al nodo. ¿Qué \(\mathbf{F}_3\) equilibra ahora?
2. ¿En qué dirección habría que tirar de la caja (con la misma fuerza de \(\sqrt{125}\ \text{N}\)) para hacer el máximo trabajo? ¿Cuánto sería?
3. Calcula la proyección de \(\mathbf{F}\) sobre la rampa como **vector** y comprueba con NumPy que lo que sobra es perpendicular a la rampa.

<details>
<summary>Ver las respuestas</summary>

1. \(\mathbf F_1+\mathbf F_2+\mathbf F_4 = (-20,\ 50-25) = (-20,\ 25)\). Hace falta \(\mathbf F_3 = (20,\ -25)\) N, de magnitud 32,0 N.
2. En la misma dirección del desplazamiento, \((3, 4)\): ahí \(\cos\theta = 1\). \(W = \sqrt{125}\cdot5 = 55{,}9\) J, frente a los 50 J del taller.
3. \((\mathbf F\cdot\mathbf u)\,\mathbf u = 11\,(0{,}8;\ 0{,}6) = (8{,}8;\ 6{,}6)\). Sobra \((1{,}2;\ -1{,}6)\). Producto punto con la rampa: \(1{,}2\cdot0{,}8-1{,}6\cdot0{,}6 = 0\) ✓. En NumPy: `p = (F @ u) * u` y luego `(F - p) @ u`.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Con \(\mathbf{u} = (1, -2, 3)\) y \(\mathbf{v} = (4, 0, -1)\), calcula \(\mathbf{u} + \mathbf{v}\), \(2\mathbf{u} - \mathbf{v}\) y \(\mathbf{u}\cdot\mathbf{v}\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(\mathbf{u} + \mathbf{v} = \mathbf{(5, -2, 2)}\).
2. \(2\mathbf{u} - \mathbf{v} = (2 - 4, -4 - 0, 6 + 1) = \mathbf{(-2, -4, 7)}\).
3. \(\mathbf{u}\cdot\mathbf{v} = 4 + 0 - 3 = \mathbf{1}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Halla el unitario de \((6, -8)\).

<details>
<summary>Ver solución paso a paso</summary>

1. Norma: \(\sqrt{36 + 64} = 10\).
2. \(\mathbf{(0{,}6;\ -0{,}8)}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Halla \(k\) para que \((2, k, 1)\) y \((3, -1, 4)\) sean perpendiculares.

<details>
<summary>Ver solución paso a paso</summary>

1. Producto punto: \(6 - k + 4 = 10 - k\).
2. Igualando a cero: \(\mathbf{k = 10}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Calcula el ángulo entre \((1, 1, 0)\) y \((0, 1, 1)\).

<details>
<summary>Ver solución paso a paso</summary>

1. Producto punto: 1. Normas: \(\sqrt{2}\) y \(\sqrt{2}\).
2. \(\cos\theta = \frac{1}{2} \Rightarrow \theta = \mathbf{60°}\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Una fuerza de \((6, 8)\ \text{N}\) actúa sobre un carro que solo puede moverse por un riel en la dirección \((1, 0)\). ¿Qué parte de la fuerza mueve el carro y qué parte presiona el riel?

<details>
<summary>Ver solución paso a paso</summary>

1. Proyección sobre el riel: \((6, 0)\ \text{N}\): **6 N** lo mueven.
2. Lo que sobra: \((6, 8) - (6, 0) = (0, 8)\ \text{N}\): **8 N** presionan el riel (perpendicular, no hace trabajo).

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «\((1, 2)\cdot(3, 4) = (3, 8)\)».

<details>
<summary>Ver solución paso a paso</summary>

1. Eso es el producto componente a componente, no el producto punto.
2. Falta sumar: \(3 + 8 = \mathbf{11}\). El producto punto siempre es un número.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen respuesta al final del libro; los marcados [M] son para hacer con computadora (NumPy te sirve).

| Sección de Lay | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 1.3 Ecuaciones vectoriales | 50 | 1–4 operar y dibujar · 5–12 vectores y sistemas · 13–18 combinaciones lineales | 1–17 impares | 528 |
| 6.1 Producto interior y ortogonalidad | 354 | 1–8 productos y normas · 9–12 vectores unitarios · 13–18 distancia y ortogonalidad | 1–17 impares | 554 |
| 6.2 Conjuntos ortogonales | 362 | 1–6 ¿ortogonales? · 11–12 proyección sobre una recta | 1–5 y 11 | 554 |

## Autoevaluación del capítulo

```practica
id: vec-norma
pregunta: Si \(\vec v=(3,4)\), ¿cuánto vale su norma \(\|\vec v\|\)?
respuesta: 5
unidad: 
tolerancia: 1%
pista: \(\|\vec v\|=\sqrt{v_x^2+v_y^2}\).
solucion: \(\sqrt{3^2+4^2}=\sqrt{25}=5\).
paso: \(\sqrt{3^2+4^2}=\sqrt{25}=5\).
paso: Resultado comprobado: 5.
```

```practica
id: vec-punto
pregunta: Calcula el producto punto \((1,2)\cdot(3,4)\).
respuesta: 11
unidad: 
tolerancia: 1%
pista: Multiplica componente a componente y suma.
solucion: \(1\cdot3+2\cdot4=3+8=11\).
paso: \(1\cdot3+2\cdot4=3+8=11\).
paso: Resultado comprobado: 11.
```

```practica
id: vec-perp
pregunta: ¿Cuánto vale \((1,2)\cdot(2,-1)\)? (si da 0, son perpendiculares)
respuesta: 0
unidad: 
tolerancia: 1%
pista: Producto punto; si es 0 el ángulo es 90°.
solucion: \(1\cdot2+2\cdot(-1)=2-2=0\): son perpendiculares.
paso: \(1\cdot2+2\cdot(-1)=2-2=0\): son perpendiculares.
paso: Resultado comprobado: 0.
```
