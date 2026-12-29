# Módulo 9: Geometría analítica: distancias, rectas y cónicas

La geometría analítica describe formas con ecuaciones: una circunferencia es \(x^2 + y^2 = r^2\), una antena parabólica es \(y = \frac{x^2}{4p}\). En ingeniería la usas para posicionar un robot, saber si un punto está al alcance de un brazo, diseñar una antena o leer el diagrama de Lissajous de un osciloscopio. Cierra los temas teóricos de Matemáticas Base antes del integrador final y termina con el **Taller 9**: el espacio de trabajo de un brazo robótico y el foco de una antena.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 4, secciones 4.1 a 4.3, y capítulo 11, secciones 11.1 a 11.3 (PDF 184–205 y 498–519).

**Vienes de:** [Módulo 8: Identidades trigonométricas](/curso/matematicas-base/8).

**Sigues con:** [Módulo 10: Integrador de admisión](/curso/matematicas-base/10).

## Aprende construyendo

### Tema 1: Distancia, punto medio y rectas paralelas y perpendiculares · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 4.1 y 4.3 (PDF 184–189 y 199–205). Estudia los **Ejemplos 4.1.4–4.1.6** (distancia y punto medio) y **4.3.8–4.3.9** (paralelas y perpendiculares).

**Para qué sirve:** calcular la distancia entre dos posiciones (de una pieza, de un robot, de un sensor) y trazar trayectorias rectas.

**Distancia entre dos puntos.** Es Pitágoras: la diferencia horizontal y la vertical son los catetos.

\[
\boxed{d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}}
\]

**Punto medio:** el promedio de las coordenadas, \(M = \left(\frac{x_1 + x_2}{2}, \frac{y_1 + y_2}{2}\right)\).

![Distancia entre dos puntos por Pitágoras, punto medio y criterio de pendientes para rectas paralelas y perpendiculares](/content/figures/math-editorial/mb-m9-distancia-rectas.svg)

#### Ejemplos

**Ejemplo.** De \(A = (1, 2)\) a \(B = (7, 10)\): \(d = \sqrt{6^2 + 8^2} = \sqrt{100} = 10\); punto medio \(M = (4, 6)\).

**Rectas paralelas y perpendiculares.** Dos rectas son **paralelas** si tienen la misma pendiente. Son **perpendiculares** si el producto de sus pendientes es \(-1\):

\[
m_1 = m_2 \;(\text{paralelas}), \qquad m_1\cdot m_2 = -1 \;(\text{perpendiculares})
\]

**Por qué \(-1\):** girar 90° el vector de dirección \((1, m)\) da \((-m, 1)\), cuya pendiente es \(\frac{1}{-m}\). El producto \(m\cdot\left(-\frac{1}{m}\right) = -1\). (Girar 90° es multiplicar por \(j\): Capítulo 5).

**Distancia de un punto a una recta** \(ax + by + c = 0\): \(d = \dfrac{|ax_0 + by_0 + c|}{\sqrt{a^2 + b^2}}\). Ejemplo: de \((4, 2)\) a \(3x + 4y - 10 = 0\): \(\frac{|12 + 8 - 10|}{5} = 2\).

> **Error común:** para la perpendicular, cambiar solo el signo de la pendiente (\(2 \to -2\)). Hay que invertirla **y** cambiar el signo: \(2 \to -\frac{1}{2}\).

#### Comprueba que funciona

Halla la recta perpendicular a \(y = 2x + 1\) que pasa por \((4, 6)\).

<details>
<summary>Ver solución</summary>

\(m = -\frac{1}{2}\). \(y - 6 = -\frac{1}{2}(x - 4) \Rightarrow y = -\frac{1}{2}x + 8\).

</details>

### Tema 2: La circunferencia · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 4.2 (PDF 190–198). Estudia los **Ejemplos 4.2.1–4.2.4** (centro, radio y completar el cuadrado).

**Para qué sirve:** todo lo que gira o tiene alcance fijo: la zona de cobertura de una antena, el espacio de trabajo de un brazo, la trayectoria de un punto en un motor.

**Ecuación.** Los puntos a distancia \(r\) del centro \((h, k)\) cumplen, por la fórmula de distancia:

\[
\boxed{(x - h)^2 + (y - k)^2 = r^2}
\]

**Dentro, sobre o fuera.** Para un punto \((x_0, y_0)\), compara \((x_0 - h)^2 + (y_0 - k)^2\) con \(r^2\): menor → dentro; igual → sobre la circunferencia; mayor → fuera.

**Ecuación «desordenada»: completa el cuadrado** (Capítulo 5), una vez para \(x\) y otra para \(y\).

![Circunferencia de centro (h, k) y radio r en el plano cartesiano con su ecuación ordinaria (x-h)² + (y-k)² = r²](/content/figures/math-editorial/mb-m9-circunferencia-centro-radio.svg)

#### Ejemplos

**Ejemplo resuelto.** ¿Qué figura es \(x^2 + y^2 - 6x + 4y - 12 = 0\)?

1. Agrupa: \((x^2 - 6x) + (y^2 + 4y) = 12\).
2. Completa: mitad de \(-6\) es \(-3\), su cuadrado 9; mitad de 4 es 2, su cuadrado 4. Súmalos a ambos lados: \((x^2 - 6x + 9) + (y^2 + 4y + 4) = 12 + 9 + 4\).
3. \((x - 3)^2 + (y + 2)^2 = 25\).

**Circunferencia de centro \((3, -2)\) y radio 5.** Ojo con los signos: \((y + 2)\) significa \(k = -2\).

> **Error común:** sumar el término de completar el cuadrado solo a un lado de la ecuación.

#### Comprueba que funciona

¿El punto \((6, 2)\) está dentro, sobre o fuera de la circunferencia anterior?

<details>
<summary>Ver solución</summary>

\((6 - 3)^2 + (2 + 2)^2 = 9 + 16 = 25 = r^2\): está **sobre** la circunferencia.

</details>

### Tema 3: Parábola, elipse e hipérbola · Aplicación · 50 min

#### Explicación

![Comparación visual de parábola, elipse e hipérbola](/content/figures/math-editorial/mb-conicas.svg)

Observa cómo el signo entre `x^2` y `y^2` cambia completamente la geometría de la curva.

> 📖 Zill & Dewar 11.1 a 11.3 (PDF 498–519). Estudia los **Ejemplos 11.1.2–11.1.4** (parábola), **11.2.1–11.2.3** (elipse) y **11.3.1–11.3.3** (hipérbola).

**Para qué sirve:** la parábola concentra en su **foco** todo lo que llega paralelo (antenas, faros, hornos solares); la elipse aparece en órbitas y en el osciloscopio al comparar dos señales desfasadas; la hipérbola, en sistemas de localización como el GPS.

**Parábola** con vértice en el origen y foco en \((0, p)\):

\[
x^2 = 4py \quad\Longleftrightarrow\quad y = \frac{x^2}{4p}
\]

Cada punto está a la misma distancia del foco que de la recta \(y = -p\) (la directriz). De esa propiedad sale que un rayo vertical se refleja siempre hacia el foco.

**Elipse** centrada en el origen, con semiejes \(a\) (horizontal) y \(b\) (vertical):

\[
\frac{x^2}{a^2} + \frac{y^2}{b^2} = 1, \qquad \text{focos en } (\pm c, 0),\; c = \sqrt{a^2 - b^2} \;(a > b)
\]

La suma de distancias de cualquier punto a los dos focos es constante (\(2a\)). Ejemplo: \(4x^2 + 9y^2 = 36\), dividiendo entre 36, es \(\frac{x^2}{9} + \frac{y^2}{4} = 1\): \(a = 3\), \(b = 2\), \(c = \sqrt{5} \approx 2{,}24\).

**Hipérbola:** \(\dfrac{x^2}{a^2} - \dfrac{y^2}{b^2} = 1\). La **diferencia** de distancias a los focos es constante.

**Cómo reconocerlas por la ecuación** (con \(x^2\) y \(y^2\), sin término \(xy\)):

| Coeficientes de \(x^2\) y \(y^2\) | Figura |
|---|---|
| iguales y del mismo signo | circunferencia |
| distintos y del mismo signo | elipse |
| de signo contrario | hipérbola |
| solo una de las dos variables al cuadrado | parábola |

#### Ejemplos

> **Error común:** creer que \(\frac{x^2}{9} + \frac{y^2}{4} = 1\) tiene «radio 9». Los semiejes son las **raíces** de los denominadores: 3 y 2.

#### Comprueba que funciona

Clasifica \(x^2 - 4y^2 = 16\) y \(y = 3x^2\).

<details>
<summary>Ver solución</summary>

Signos contrarios: **hipérbola** (\(\frac{x^2}{16} - \frac{y^2}{4} = 1\)). Solo \(x\) al cuadrado: **parábola**, con \(\frac{1}{4p} = 3\), foco en \(p = \frac{1}{12}\).

</details>

## Taller 9: El alcance de un brazo robótico y el foco de una antena

> **Qué vas a resolver:** cinco preguntas de una celda robotizada y de una antena parabólica, todas con distancias, rectas y cónicas. Las coordenadas están en decímetros salvo que se indique otra unidad.
> **Tiempo:** 60 min · **Material:** cuaderno y papel cuadriculado para dibujar cada paso. Todos los resultados fueron verificados.

[Laboratorio interactivo: cónicas y su ecuación (Pestaña 10)](/visuals/temas/ingenieria/matematicas-base-lab.html#conicas)

### Paso 0. La celda

Un brazo robótico tiene su base en el origen \((0, 0)\) y alcanza como máximo **8 dm**. Su espacio de trabajo es el disco \(x^2 + y^2 \leq 64\). Dibuja la circunferencia de radio 8 antes de empezar.

### Paso 1. ¿Alcanza la pieza?

Una pieza está en \((6, 5)\). Compara con \(r^2 = 64\):

\[
6^2 + 5^2 = 36 + 25 = 61 < 64
\]

**Sí la alcanza.** Distancia real: \(\sqrt{61} \approx 7{,}81\ \text{dm}\), con 0,19 dm de margen. Una pieza en \((6, 6)\) daría \(72 > 64\): fuera de alcance.

### Paso 2. Distancia entre dos estaciones

El brazo debe llevar piezas de la estación \(A = (1, 2)\) a la \(B = (7, 10)\). La distancia es \(\sqrt{6^2 + 8^2} = 10\ \text{dm}\), y el punto medio del trayecto es \(M = (4, 6)\).

¿Está \(M\) dentro del alcance? \(16 + 36 = 52 < 64\). ✓ ¿Y \(B\)? \(49 + 100 = 149 > 64\): **B está fuera**. El brazo no puede dejar la pieza ahí; hay que mover la estación o el robot.

### Paso 3. Una barrera de seguridad perpendicular al trayecto

Se pone una barrera que corta el trayecto \(AB\) por su punto medio, en ángulo recto. Es la **mediatriz**: todos sus puntos equidistan de \(A\) y de \(B\).

1. Pendiente de \(AB\): \(\frac{10 - 2}{7 - 1} = \frac{8}{6} = \frac{4}{3}\).
2. Perpendicular: \(m = -\frac{3}{4}\).
3. Por \(M = (4, 6)\): \(y - 6 = -\frac{3}{4}(x - 4) \Rightarrow y = -\frac{3}{4}x + 9\).

**Comprobación:** el punto \((0, 9)\) está en la barrera. Distancia a \(A\): \(\sqrt{1 + 49} = \sqrt{50}\); a \(B\): \(\sqrt{49 + 1} = \sqrt{50}\). ✓ Equidista, como debe.

### Paso 4. Un sensor descalibrado reporta una circunferencia «desordenada»

El software del robot describe una zona prohibida con \(x^2 + y^2 - 6x + 4y - 12 = 0\). Completando el cuadrado (Tema 2): \((x - 3)^2 + (y + 2)^2 = 25\).

**Zona prohibida: círculo de centro \((3, -2)\) y radio 5.** ¿Choca con la estación \(A = (1, 2)\)? \((1 - 3)^2 + (2 + 2)^2 = 4 + 16 = 20 < 25\): **A está dentro de la zona prohibida**. Otro problema de diseño detectado solo con álgebra.

### Paso 5. El foco de una antena parabólica

Una antena mide **60 cm** de diámetro y **10 cm** de profundidad. ¿Dónde va el receptor (el foco)?

1. Con el vértice en el origen, el borde de la antena es el punto \((30, 10)\) (la mitad del diámetro, a 10 cm de altura).
2. Debe cumplir \(y = \frac{x^2}{4p}\): \(10 = \frac{30^2}{4p} = \frac{900}{4p}\).
3. Despeja: \(4p = 90 \Rightarrow p = \mathbf{22{,}5\ cm}\).

El receptor va a 22,5 cm del fondo, sobre el eje. Si lo colocas a 10 cm (en el borde), la señal no se concentra y la recepción cae.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| En el Paso 1 comparas 61 con 8 | Mezclaste distancia al cuadrado con radio | Compara \(x^2 + y^2\) con \(r^2 = 64\), o \(\sqrt{61}\) con 8. |
| La mediatriz te da pendiente \(\frac{3}{4}\) o \(-\frac{4}{3}\) | Invertiste sin cambiar el signo, o al revés | Perpendicular: invierte **y** cambia el signo. |
| Centro \((-3, 2)\) en el Paso 4 | Signos al leer \((x - h)\) | \((x - 3)\) da \(h = 3\); \((y + 2)\) da \(k = -2\). |
| Radio 25 | Olvidaste la raíz | \(r^2 = 25 \Rightarrow r = 5\). |
| \(p = 90\ \text{cm}\) o \(p = 0{,}75\ \text{cm}\) | Usaste el diámetro (60), o el radio (30) sin elevar al cuadrado | El punto del borde es \((30, 10)\) y \(x\) va al cuadrado. |

### Retos para afianzar

1. Una segunda antena mide 1,2 m de diámetro y su foco está a 45 cm. ¿Qué profundidad tiene?
2. Halla la distancia de la base del robot \((0, 0)\) a la recta de la barrera \(3x + 4y - 36 = 0\) (es la misma recta del Paso 3 multiplicada por 4).
3. En un osciloscopio en modo XY, \(x = \operatorname{sen}t\) e \(y = \cos t\) dibujan una figura. Usa la identidad pitagórica para hallar su ecuación y nómbrala.

<details>
<summary>Ver las respuestas</summary>

1. El borde está en \(x = 60\) cm y \(p = 45\) cm: \(y = \frac{60^2}{4\cdot45} = 20\) cm.
2. \(d = \frac{\lvert3\cdot0+4\cdot0-36\rvert}{\sqrt{3^2+4^2}} = \frac{36}{5} = 7{,}2\) unidades. Multiplicar toda la ecuación por 4 no cambia la recta ni la distancia.
3. \(x^2+y^2 = \operatorname{sen}^2t+\cos^2t = 1\): una **circunferencia** de radio 1. Es la forma clásica de ver en un osciloscopio que dos señales están a \(90^\circ\).

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Calcula la distancia y el punto medio entre \((-2, 1)\) y \((4, 9)\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(d = \sqrt{6^2 + 8^2} = \mathbf{10}\).
2. \(M = \left(\frac{-2 + 4}{2}, \frac{1 + 9}{2}\right) = \mathbf{(1, 5)}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Escribe la ecuación de la circunferencia de centro \((-1, 4)\) y radio 3.

<details>
<summary>Ver solución paso a paso</summary>

\((x - (-1))^2 + (y - 4)^2 = 3^2 \Rightarrow \mathbf{(x + 1)^2 + (y - 4)^2 = 9}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
¿Son perpendiculares \(2x - 3y = 6\) y \(3x + 2y = 4\)?

<details>
<summary>Ver solución paso a paso</summary>

1. Despeja \(y\): \(y = \frac{2}{3}x - 2\) (\(m_1 = \frac{2}{3}\)); \(y = -\frac{3}{2}x + 2\) (\(m_2 = -\frac{3}{2}\)).
2. \(m_1 m_2 = -1\): **sí son perpendiculares**.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Halla centro y radio de \(x^2 + y^2 + 8x - 2y + 8 = 0\).

<details>
<summary>Ver solución paso a paso</summary>

1. \((x^2 + 8x + 16) + (y^2 - 2y + 1) = -8 + 16 + 1 = 9\).
2. \((x + 4)^2 + (y - 1)^2 = 9\): **centro \((-4, 1)\), radio 3**.

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Para la elipse \(4x^2 + 9y^2 = 36\), halla semiejes y focos.

<details>
<summary>Ver solución paso a paso</summary>

1. Divide entre 36: \(\frac{x^2}{9} + \frac{y^2}{4} = 1\).
2. \(a = 3\), \(b = 2\).
3. \(c = \sqrt{9 - 4} = \sqrt{5} \approx 2{,}24\): focos en \(\mathbf{(\pm 2{,}24;\ 0)}\).

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «La perpendicular a \(y = 3x\) por el origen es \(y = -3x\)».

<details>
<summary>Ver solución paso a paso</summary>

1. \(3\cdot(-3) = -9 \neq -1\): no son perpendiculares.
2. Correcto: \(m = -\frac{1}{3}\), es decir \(\mathbf{y = -\frac{1}{3}x}\).

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 4.1 Coordenadas rectangulares | 189 | 27–32 distancia · 33–36 triángulos rectángulos · 43–52 punto medio | 27–35 y 43–51 impares | 734 |
| 4.2 Círculos y gráficas | 197 | 1–6 centro y radio · 7–14 completar el cuadrado · 15–24 deducir la ecuación | 1–23 impares | 734 |
| 4.3 Ecuaciones de rectas | 205 | 17–36 ecuación de la recta · 37–40 paralelas y perpendiculares | 23–39 impares | 735 |
| 11.1 La parábola | 504 | 1–24 vértice, foco y directriz · 25–44 deducir la ecuación | 1–11 y 25–35 impares | 752 |
| 11.2 La elipse | 510 | 1–20 elementos · 21–40 deducir la ecuación | 1–11 y 21–31 impares | 753 |
| 11.3 La hipérbola | 519 | 1–20 elementos y asíntotas · 21–44 deducir la ecuación | 1–11 y 21–31 impares | 754 |

## Autoevaluación del capítulo

```practica
id: distancia
pregunta: Distancia entre \((0,0)\) y \((3,4)\).
respuesta: 5
unidad: 
tolerancia: 1%
pista: \(\sqrt{(\Delta x)^2+(\Delta y)^2}\).
solucion: \(\sqrt{9+16}=5\).
paso: \(\sqrt{9+16}=5\).
paso: Resultado comprobado: 5.
```

```practica
id: circulo
pregunta: La circunferencia \(x^2+y^2=25\) tiene radio...
respuesta: 5
unidad: 
tolerancia: 1%
pista: \(x^2+y^2=r^2\).
solucion: \(r=\sqrt{25}=5\).
paso: \(r=\sqrt{25}=5\).
paso: Resultado comprobado: 5.
```
