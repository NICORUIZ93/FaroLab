# Módulo 0: Carga eléctrica, ley de Coulomb y campo eléctrico

> **Contrato del curso:** este curso sigue el libro **Serway y Jewett, *Física: Electricidad y Magnetismo* (9.ª ed.)**, capítulo por capítulo. Supone Matemáticas Base (vectores con componentes, notación científica) y Cálculo (derivadas e integrales sencillas). Es el puente entre la física y los circuitos: de aquí salen \(i = C\,\frac{dv}{dt}\), \(v = L\,\frac{di}{dt}\) y la ley de Ohm.

> 📖 **Tu libro para este curso.** En tu biblioteca (Drive o disco Toshiba): `53_Libros/Física/Electricidad y magnetismo/Física - Electricidad y Magnetismo (9na ed.) - Serway y Jewett.pdf`. **Ojo con la numeración:** el índice del libro dice «Capítulo 1, 2, 3…», pero dentro del PDF los capítulos aparecen como **23, 24, 25…** (la numeración del original en inglés). El capítulo 1 del índice es el 23 del PDF, el 2 es el 24, y así hasta el 12, que es el 34. Para saltar a una página: **página del PDF = página del índice + 8**. Las respuestas de los problemas impares están desde la **página 378 del PDF**.

Todo lo eléctrico empieza aquí: unas partículas tienen una propiedad llamada **carga** y se empujan o atraen entre sí. En este capítulo mides esa fuerza (ley de Coulomb), inventas el **campo eléctrico** para describirla sin pensar en quién la produce, y predices cómo se mueve un electrón dentro de un campo, que es como funcionaban los osciloscopios y como funciona una impresora de inyección.

Cierra con el **Taller 0**: la fuerza sobre una carga rodeada de otras dos, el punto donde el campo se anula y la desviación de un electrón entre dos placas.

> 📖 **Lee en tu libro:** capítulo 1 (en el PDF, capítulo 23), secciones 1.1 a 1.7, páginas 2–24 del índice (**PDF 10–32**).

**Sigues con:** [Módulo 1: Ley de Gauss](/curso/fisica-em/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#py)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso es sobre todo de **papel y lápiz** con calculadora; cuando aparezca código, es **Python**: lo escribes en VS Code en archivos `.py` y lo ejecutas con `python3 archivo.py`.

## Aprende construyendo

### Tema 1: La carga eléctrica y cómo se mueve en los materiales · Fundamentos · 30 min

#### Explicación

> 📖 Serway 1.1 y 1.2 (PDF 10–14).

**Para qué sirve:** entender qué es lo que «circula» por un cable, por qué un cable de cobre conduce y su forro de plástico no, y por qué se puede cargar un objeto sin tocarlo (el principio de las pantallas táctiles capacitivas).

**Lo que hay que saber, en cinco ideas:**

1. Hay **dos tipos de carga**, que llamamos positiva y negativa. Cargas iguales se repelen; distintas se atraen.
2. La carga está **cuantizada**: siempre es un múltiplo entero de la carga del electrón, \(e = 1{,}602\times 10^{-19}\ \text{C}\). Un culombio son unos \(6{,}24\times 10^{18}\) electrones.
3. La carga **se conserva**: no se crea ni se destruye, solo pasa de un objeto a otro. Frotar un globo con el pelo no fabrica carga; mueve electrones del pelo al globo.
4. En los **conductores** (metales) algunos electrones se mueven libremente; en los **aislantes** (plástico, vidrio) cada electrón queda atado a su átomo. Los **semiconductores** (silicio) están en medio, y por eso existen los transistores.
5. **Inducción:** si acercas un objeto cargado a un conductor, sus electrones libres se redistribuyen (los atrae o los repele) sin que haya contacto. Si en ese momento conectas el conductor a tierra, queda cargado de forma permanente.

![Comparación microscópica entre un conductor metálico con electrones libres y un aislante con electrones ligados](/content/figures/eng-editorial/em-m0-conductores-aislantes.svg)

#### Ejemplos

> **Error común:** pensar que un objeto «positivo» ganó protones. En sólidos los protones no se mueven (están en los núcleos): un objeto positivo **perdió electrones**.

#### Comprueba que funciona

¿Cuántos electrones hay que quitarle a una esfera para que quede con \(+1\ \text{nC}\)?

<details>
<summary>Ver solución</summary>

\(N = \frac{q}{e} = \frac{1\times 10^{-9}}{1{,}602\times 10^{-19}} \approx 6{,}24\times 10^{9}\) electrones. Una carga que parece «pequeña» son seis mil millones de electrones.

</details>

### Tema 2: Ley de Coulomb y superposición · Fundamentos · 45 min

#### Explicación

> 📖 Serway 1.3 (PDF 14–19). Estudia los **Ejemplos 23.2** (fuerza resultante sobre tres cargas) y **23.3** (dónde es cero la fuerza neta).

**Para qué sirve:** es la ley que da la fuerza entre dos cargas, y todo lo demás del capítulo se construye sumándola muchas veces.

**La ley.** Dos cargas puntuales \(q_1\) y \(q_2\) separadas una distancia \(r\) se empujan o atraen con una fuerza de magnitud:

\[
\boxed{F = k_e\,\frac{|q_1|\,|q_2|}{r^2}}, \qquad k_e = \frac{1}{4\pi\varepsilon_0} = 8{,}99\times 10^{9}\ \text{N·m}^2/\text{C}^2
\]

La fuerza va **sobre la recta que une las cargas**: hacia afuera si se repelen (signos iguales), hacia adentro si se atraen.

**Lo que dice la fórmula, en palabras:** al doble de distancia, la fuerza es la **cuarta parte** (por el \(r^2\)). Es la misma forma que la gravedad, pero muchísimo más fuerte: entre un protón y un electrón la fuerza eléctrica es unas \(10^{39}\) veces la gravitacional.

**Superposición: el método que usarás siempre.** Si una carga está rodeada de varias, la fuerza total es la **suma vectorial** de las fuerzas que cada una le haría por separado. Esto es lo que vuelve el problema manejable, y es exactamente la suma de vectores por componentes de Álgebra Lineal.

**Procedimiento (el mismo que usa Serway en sus ejemplos):**

1. Dibuja las cargas con coordenadas.
2. Para cada fuente, calcula la **magnitud** con Coulomb (sin signos).
3. Decide la **dirección** con el dibujo (atrae o repele) y descompón en \(x\) e \(y\).
4. Suma componentes. Al final, magnitud con Pitágoras y ángulo con \(\arctan\).

![Ley de Coulomb y principio de superposición vectorial sobre una carga de prueba q0](/content/figures/eng-editorial/em-m0-coulomb-superposicion.svg)

```animacion
campos-em-simulador
```

#### Ejemplos

**Ejemplo resuelto.** \(q_1 = +6\ \mu\text{C}\) en el origen y \(q_3 = +2\ \mu\text{C}\) en \((0;\ 0{,}4\ \text{m})\). Fuerza de \(q_1\) sobre \(q_3\):

\[
F_{13} = 8{,}99\times 10^{9}\,\frac{(6\times 10^{-6})(2\times 10^{-6})}{(0{,}4)^2} = 0{,}674\ \text{N}
\]

Como ambas son positivas se repelen: \(q_3\) es empujada hacia arriba, \(\vec F_{13} = (0;\ 0{,}674)\ \text{N}\). En el taller le sumarás la fuerza de una tercera carga.

> **Error común:** meter los signos de las cargas en la fórmula y usar el signo del resultado para decidir la dirección en 2D. Calcula la **magnitud** sin signos y saca la dirección del dibujo; es más seguro.

#### Comprueba que funciona

Si duplicas ambas cargas y también la distancia, ¿qué le pasa a la fuerza?

<details>
<summary>Ver solución</summary>

Numerador ×4, denominador ×4: **la fuerza no cambia**.

</details>

### Tema 3: El campo eléctrico · Aplicación · 45 min

#### Explicación

![Líneas de campo eléctrico de un dipolo +q y -q](/content/figures/eng-editorial/fem-campo-dipolo.svg)

Observa que las líneas nacen en `+q`, mueren en `-q` y nunca se cruzan.

> 📖 Serway 1.4 a 1.6 (PDF 19–30). Estudia el **Ejemplo 23.6** (campo debido a dos cargas) y mira cómo usa la integral en el **Ejemplo 23.8** (anillo de carga).

**Para qué sirve:** en un circuito no te interesa qué electrón empuja a cuál; te interesa qué fuerza sentiría una carga si la pusieras en un punto. Eso es el campo. Con él se describen condensadores, aislantes que se perforan y la propagación de señales.

**Definición.** El campo eléctrico en un punto es la fuerza que sentiría una pequeña carga de prueba positiva \(q_0\), dividida entre esa carga:

\[
\boxed{\vec E = \frac{\vec F}{q_0}} \qquad \text{unidades: N/C (o V/m)}
\]

Una vez conocido \(\vec E\), la fuerza sobre **cualquier** carga \(q\) en ese punto es \(\vec F = q\vec E\). Si \(q\) es negativa, la fuerza va **contra** el campo.

**Campo de una carga puntual:** \(E = k_e\frac{|q|}{r^2}\), apuntando **hacia afuera** de una carga positiva y **hacia adentro** de una negativa.

**Superposición otra vez:** el campo de varias cargas es la suma vectorial de los campos de cada una.

**Distribuciones continuas (Serway 1.5).** Si la carga está repartida en una barra, un anillo o un disco, se parte en pedacitos \(dq\), cada uno aporta \(d\vec E\) como si fuera puntual, y se **integra**. Es la integral definida de Cálculo usada como «suma de infinitos trocitos»; en el Taller 1 lo harás con Python sumando 200 000 trocitos.

**Líneas de campo (Serway 1.6):** dibujos que indican la dirección del campo en cada punto. Salen de las cargas positivas, entran en las negativas, nunca se cruzan, y donde están más juntas el campo es más intenso.

#### Ejemplos

> **Error común:** confundir el campo con la fuerza. El campo existe en el punto aunque no haya ninguna carga ahí; la fuerza solo existe cuando pones una.

#### Comprueba que funciona

¿Cuánto vale el campo a 3 cm de una carga de \(+1\ \text{nC}\)?

<details>
<summary>Ver solución</summary>

\(E = 8{,}99\times 10^{9}\cdot\frac{10^{-9}}{(0{,}03)^2} \approx 9990\ \text{N/C}\), apuntando hacia afuera de la carga.

</details>

### Tema 4: Una carga moviéndose en un campo uniforme · Aplicación · 40 min

#### Explicación

> 📖 Serway 1.7 (PDF 30–32). Estudia el **Ejemplo 23.11** (un electrón acelerado entre placas): el Taller 0 resuelve uno parecido.

**Para qué sirve:** así se guía el haz de un osciloscopio analógico, se desvían las gotas en una impresora de inyección y se aceleran partículas en un acelerador.

**La idea.** Entre dos placas paralelas cargadas el campo es **uniforme** (igual en todos los puntos). Una carga ahí siente una fuerza constante \(qE\), así que tiene **aceleración constante**:

\[
\vec a = \frac{q\vec E}{m}
\]

Es el mismo problema de un proyectil de física mecánica, cambiando la gravedad por \(qE/m\): movimiento uniforme en la dirección paralela a las placas y uniformemente acelerado en la perpendicular.

**Por qué se ignora la gravedad:** para un electrón en un campo de 200 N/C, la fuerza eléctrica es unas \(10^{12}\) veces su peso (Serway lo comenta al final del Ejemplo 23.11).

![Trayectoria parabólica de un electrón entrando horizontalmente en un campo eléctrico uniforme entre placas paralelas](/content/figures/eng-editorial/em-m0-carga-campo-uniforme.svg)

#### Ejemplos

> **Error común:** olvidar que el electrón es negativo: se acelera en sentido **contrario** al campo.

#### Comprueba que funciona

Un protón en un campo de \(1000\ \text{N/C}\): ¿cuánto vale su aceleración?

<details>
<summary>Ver solución</summary>

\(a = \frac{eE}{m_p} = \frac{1{,}602\times 10^{-19}\cdot 1000}{1{,}673\times 10^{-27}} \approx 9{,}6\times 10^{10}\ \text{m/s}^2\), unas diez mil millones de veces la gravedad.

</details>

## Taller 0: Fuerza resultante, campo nulo y un electrón entre placas

> **Qué vas a resolver:** tres problemas del tipo de los Ejemplos 23.2, 23.3 y 23.11 de Serway, con otros números: la fuerza total sobre una carga, el punto donde el campo de dos cargas se anula y cuánto se desvía un electrón al atravesar un par de placas. Primero a mano; después compruebas con Python.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: fuerzas y campo de dos cargas (Pestaña 1)](/visuals/temas/ingenieria/fisica-em-lab.html#coulomb)

### Paso 0. Prepara Python

Si no lo hiciste en Álgebra Lineal: `py -m pip install numpy` (Windows) o `python3 -m pip install numpy` (macOS/Linux).

### Paso 1. Fuerza resultante sobre q₃ (a mano)

\(q_1 = +6\ \mu\text{C}\) en \((0, 0)\), \(q_2 = -4\ \mu\text{C}\) en \((0{,}3;\ 0)\) y \(q_3 = +2\ \mu\text{C}\) en \((0;\ 0{,}4)\), en metros.

1. **\(q_1\) sobre \(q_3\):** ya lo calculaste en el Tema 2: \(0{,}674\ \text{N}\), repulsión, hacia arriba: \((0;\ 0{,}674)\).
2. **\(q_2\) sobre \(q_3\):** distancia \(\sqrt{0{,}3^2 + 0{,}4^2} = 0{,}5\ \text{m}\). Magnitud: \(8{,}99\times 10^{9}\frac{(4\times 10^{-6})(2\times 10^{-6})}{0{,}25} \approx 0{,}288\ \text{N}\). Signos opuestos: **atracción**, apunta de \(q_3\) hacia \(q_2\), en la dirección \(\frac{(0{,}3;\ -0{,}4)}{0{,}5} = (0{,}6;\ -0{,}8)\). Componentes: \((0{,}173;\ -0{,}230)\ \text{N}\).
3. **Suma:** \(\vec F = (0{,}173;\ 0{,}674 - 0{,}230) = (0{,}173;\ 0{,}444)\ \text{N}\).
4. **Magnitud y dirección:** \(|\vec F| = \sqrt{0{,}173^2 + 0{,}444^2} \approx 0{,}477\ \text{N}\); \(\theta = \arctan\frac{0{,}444}{0{,}173} \approx 68{,}8°\).

### Paso 2. Dónde se anula el campo (a mano)

\(+4\ \text{nC}\) en \(x = 0\) y \(+1\ \text{nC}\) en \(x = 0{,}3\ \text{m}\). Entre ellas, cada campo apunta alejándose de su carga, así que se oponen. Se anulan donde tienen la misma magnitud:

\[
k_e\frac{4}{x^2} = k_e\frac{1}{(0{,}3 - x)^2} \;\Rightarrow\; \frac{x}{0{,}3 - x} = 2 \;\Rightarrow\; x = 0{,}2\ \text{m}
\]

(Sacaste raíz cuadrada a ambos lados). El punto queda **más cerca de la carga pequeña**, como debe: allí la grande, más lejos, iguala a la pequeña.

### Paso 3. El electrón entre placas (a mano)

Un electrón entra con \(v_x = 4{,}0\times 10^{6}\ \text{m/s}\) entre dos placas de 5 cm de largo con un campo vertical de \(500\ \text{N/C}\).

1. Aceleración vertical: \(a = \frac{eE}{m_e} = \frac{1{,}602\times 10^{-19}\cdot 500}{9{,}109\times 10^{-31}} \approx 8{,}79\times 10^{13}\ \text{m/s}^2\).
2. Tiempo entre las placas (la velocidad horizontal no cambia): \(t = \frac{0{,}05}{4\times 10^{6}} = 1{,}25\times 10^{-8}\ \text{s}\).
3. Desvío: \(y = \frac{1}{2}at^2 = \frac{1}{2}(8{,}79\times 10^{13})(1{,}25\times 10^{-8})^2 \approx 6{,}87\ \text{mm}\).

Si las placas estuvieran separadas menos de 6,87 mm, el electrón chocaría con una.

### Paso 4. Comprueba con Python

**Archivo:** `taller0.py`

```python
import numpy as np

k = 8.99e9
cargas = [(+6e-6, np.array([0.0, 0.0])),   # q1
          (-4e-6, np.array([0.3, 0.0]))]   # q2
q3, r3 = +2e-6, np.array([0.0, 0.4])

def fuerza(q_fuente, r_fuente, q, r):
    d = r - r_fuente
    return k * q_fuente * q * d / np.linalg.norm(d) ** 3

total = np.zeros(2)
for i, (q, r) in enumerate(cargas, start=1):
    F = fuerza(q, r, q3, r3)
    total += F
    print(f"F{i}3 = {np.round(F, 4)} N   |F{i}3| = {np.linalg.norm(F):.4f} N")
print(f"F total = {np.round(total, 4)} N  |F| = {np.linalg.norm(total):.4f} N  ángulo = {np.degrees(np.arctan2(total[1], total[0])):.1f}°")

x = np.linspace(0.01, 0.29, 2801)
E = k * 4e-9 / x**2 - k * 1e-9 / (0.3 - x) ** 2
print(f"campo nulo entre +4 nC (x=0) y +1 nC (x=0.3 m) en x = {x[np.argmin(abs(E))]:.3f} m")

e, m = 1.602e-19, 9.109e-31
a = e * 500 / m
t = 0.05 / 4.0e6
print(f"electrón: a = {a:.3e} m/s²  t = {t:.3e} s  desvío y = {0.5 * a * t**2 * 1000:.2f} mm")
```

```bash
python3 taller0.py
```

**Salida real:**
```text
F13 = [0.     0.6742] N   |F13| = 0.6742 N
F23 = [ 0.1726 -0.2301] N   |F23| = 0.2877 N
F total = [0.1726 0.4441] N  |F| = 0.4765 N  ángulo = 68.8°
campo nulo entre +4 nC (x=0) y +1 nC (x=0.3 m) en x = 0.200 m
electrón: a = 8.794e+13 m/s²  t = 1.250e-08 s  desvío y = 6.87 mm
```

El campo nulo se buscó **numéricamente**: el programa probó 2801 puntos entre las cargas y se quedó con el que da el campo más cercano a cero. Coincide con tu \(x = 0{,}2\ \text{m}\).

### El resultado en una gráfica

![Líneas de campo de las cargas de 4 y 1 nanocoulomb; en x = 0,2 metros se anulan](./figures/m0-campo-nulo.png)

Las líneas salen de cada carga y se empujan entre sí. En la cruz, a 0,2 m, ninguna gana: es el punto que calculaste en el Paso 2.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(F_{23}\) te da \(0{,}8\ \text{N}\) | Usaste 0,3 m como distancia | La distancia entre \(q_2\) y \(q_3\) es la hipotenusa: 0,5 m. |
| La componente \(x\) de \(\vec F_{23}\) sale negativa | Pusiste repulsión | Signos opuestos se **atraen**: \(q_3\) es jalada hacia \(q_2\), a la derecha. |
| El campo nulo te da \(x = 0{,}6\ \text{m}\) | Tomaste la otra raíz | Fuera del segmento ambos campos van en el mismo sentido y no pueden anularse. |
| Desvío de 6,87 m | Olvidaste convertir 5 cm a metros | \(0{,}05\ \text{m}\). |

### Retos para afianzar

1. Cambia \(q_2\) a \(+4\ \mu\text{C}\). ¿Cómo cambian la magnitud y el ángulo de la fuerza total?
2. En el Paso 2, ¿dónde se anula el campo si la segunda carga es \(-1\ \text{nC}\)? (Pista: ahora hay que buscar **fuera** del segmento).
3. ¿Qué campo haría falta para que el electrón del Paso 3 se desvíe exactamente 1 cm?

<details>
<summary>Ver las respuestas</summary>

1. Ahora \(q_2\) también repele: \(\vec F_{23} = (-0{,}173;\ +0{,}230)\) N. El total es \((-0{,}173;\ 0{,}904)\) N: 0,921 N a \(100{,}8^\circ\). Casi se duplica y se inclina a la izquierda.
2. Entre las cargas los campos apuntan hacia el mismo lado y no se anulan. A la derecha de la pequeña: \(\frac{4}{x^2} = \frac{1}{(x-0{,}3)^2}\), \(x = 2(x-0{,}3)\), \(x = 0{,}6\) m.
3. El desvío es proporcional al campo: \(500\cdot\frac{10}{6{,}87} = 728\) N/C.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno con el PDF; los **impares tienen respuesta** desde la página 378 del PDF. Los problemas de este capítulo empiezan en la **página 36 del PDF**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 23.1 Propiedades de las cargas | 1–2 | 1 |
| 23.3 Ley de Coulomb | 3–22 | 3, 5, 7, 9, 11, 13 |
| 23.4 Partícula en un campo | 23–36 | 23, 25, 27, 29 |
| 23.5 Distribuciones continuas | 37–44 | 37, 39 (con integral) |
| 23.7 Movimiento en campo uniforme | 45–46 | 45 |
| 23.6 Líneas de campo | 47–57 | 47, 49, 51 |
| Problemas adicionales | 58–79 | 59, 61, 63 |
| Problemas de desafío | 80–87 | cuando termines el curso |

**Cómo usar las respuestas:** resuelve primero, luego compara. Si no coincide, rehaz el dibujo: casi todos los errores de este capítulo son de dirección, no de cuentas.

## Autoevaluación del capítulo

```practica
id: em-campo
pregunta: Campo eléctrico de una carga \(Q=1\ \mu\text{C}\) a \(r=1\ \text{m}\), con \(k=9\times10^9\). \(E=kQ/r^2\). ¿Cuánto (N/C)?
respuesta: 9000
unidad: N/C
tolerancia: 1%
pista: \(E=kQ/r^2\).
solucion: \(9\times10^9\cdot10^{-6}/1=9000\ \text{N/C}\).
paso: \(9\times10^9\cdot10^{-6}/1=9000\ \text{N/C}\).
paso: Resultado comprobado: 9000.
```

```practica
id: em-coulomb
pregunta: Fuerza entre dos cargas de \(1\ \mu\text{C}\) separadas \(1\ \text{m}\) (\(k=9\times10^9\)). ¿Cuánto (N)?
respuesta: 0.009
unidad: N
tolerancia: 3%
pista: \(F=kq_1q_2/r^2\).
solucion: \(9\times10^9\cdot(10^{-6})^2/1=9\times10^{-3}\ \text{N}\).
paso: \(9\times10^9\cdot(10^{-6})^2/1=9\times10^{-3}\ \text{N}\).
paso: Resultado comprobado: 0.009.
```
