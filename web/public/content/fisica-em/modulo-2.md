# Módulo 2: Potencial eléctrico

El campo es un vector y a veces es engorroso. El **potencial** es su versión escalar: un solo número en cada punto, medido en voltios. Es la magnitud que mide un voltímetro y la que usas en todos los circuitos.

En este capítulo aprendes a calcularlo, a obtener el campo a partir de él, y a usarlo para resolver problemas de energía (cuánto se acelera una partícula) sin vectores. Cierra con el **Taller 2**: el potencial de dos cargas, el campo obtenido derivando el potencial y la velocidad que gana un electrón al acelerarlo con 1000 V.

> 📖 **Lee en tu libro:** Serway, capítulo 3 (en el PDF, capítulo 25), secciones 3.1 a 3.8, páginas 58–88 del índice (**PDF 66–96**).

**Vienes de:** [Módulo 1: Ley de Gauss](/curso/fisica-em/1).

**Sigues con:** [Módulo 3: Capacitancia y materiales dieléctricos](/curso/fisica-em/3).

## Aprende construyendo

### Tema 1: Diferencia de potencial · Aplicación · 40 min

#### Explicación

> 📖 Serway 3.1 y 3.2 (PDF 66–72). Estudia los **Ejemplos 25.1** (campo entre placas) y **25.2** (protón en campo uniforme).

**Para qué sirve:** los «12 V» de una batería son una **diferencia de potencial**: cuánta energía gana o pierde cada culombio de carga al pasar de un borne al otro.

**La idea, con la gravedad.** Subir una piedra le da energía potencial; al soltarla, la convierte en velocidad. Con cargas pasa igual: mover una carga contra el campo le da **energía potencial eléctrica** \(U\). El **potencial** es esa energía por unidad de carga:

\[
V = \frac{U}{q_0}, \qquad \Delta V = V_B - V_A = -\int_A^B\vec E\cdot d\vec s
\]

Unidad: el **voltio**, \(1\ \text{V} = 1\ \text{J/C}\).

**En un campo uniforme** (entre placas), la integral se vuelve una multiplicación:

\[
\boxed{\Delta V = -Ed} \qquad \Longleftrightarrow \qquad E = \frac{|\Delta V|}{d}
\]

El signo menos dice que **el potencial baja en la dirección del campo**: las líneas de campo van de potencial alto a potencial bajo, como el agua va de arriba hacia abajo. De ahí sale la unidad alternativa del campo, **V/m**.

**El electrón-voltio:** la energía que gana una carga \(e\) al atravesar 1 V: \(1\ \text{eV} = 1{,}602\times 10^{-19}\ \text{J}\). Es la unidad natural en electrónica de semiconductores (el «gap» del silicio es 1,1 eV).

![Diferencia de potencial ΔV = -E·d entre placas paralelas y analogía con energía potencial gravitatoria](/content/figures/eng-editorial/em-m2-diferencia-potencial.svg)

#### Ejemplos

> **Error común:** confundir potencial con energía. 12 V no son 12 J: son 12 J **por cada culombio**. Un electrón que atraviesa 12 V gana 12 eV.

#### Comprueba que funciona

Dos placas separadas 2 mm están conectadas a 12 V. ¿Cuánto vale el campo entre ellas?

<details>
<summary>Ver solución</summary>

\(E = \frac{12}{0{,}002} = 6000\ \text{V/m}\). Placas muy juntas dan campos enormes con poca tensión: por eso los transistores, con aislantes de nanómetros, se rompen con pocos voltios de electricidad estática.

</details>

### Tema 2: Potencial de cargas puntuales y de distribuciones · Aplicación · 45 min

#### Explicación

> 📖 Serway 3.3 y 3.5 (PDF 72–81). Estudia el **Ejemplo 25.3** (potencial debido a dos cargas puntuales).

**Potencial de una carga puntual**, tomando \(V = 0\) en el infinito:

\[
\boxed{V = k_e\,\frac{q}{r}}
\]

Ahora **sí** se usa el signo de la carga: cerca de una carga negativa el potencial es negativo.

**La gran ventaja: se suma sin vectores.** El potencial de varias cargas es la **suma algebraica** de los potenciales de cada una. Comparado con sumar campos (descomponer, sumar componentes), es mucho más fácil.

**Energía potencial de un par de cargas:** \(U = k_e\frac{q_1q_2}{r}\). Es el trabajo que hay que hacer para traerlas desde muy lejos hasta esa distancia. Positiva si se repelen (costó trabajo acercarlas); negativa si se atraen.

**Distribuciones continuas:** como con el campo, se integra \(dV = k_e\frac{dq}{r}\), pero ahora sin componentes. Serway resuelve así el anillo (Ejemplo 25.5) y el disco (Ejemplo 25.6).

![Gráfica del potencial eléctrico V(r) = ke q / r frente a la distancia r para carga positiva y negativa](/content/figures/eng-editorial/em-m2-potencial-carga-puntual.svg)

```animacion
campos-em-simulador
```

#### Ejemplos

> **Error común:** escribir \(V = k_e\frac{q}{r^2}\). El potencial va como \(\frac{1}{r}\); el campo, como \(\frac{1}{r^2}\).

#### Comprueba que funciona

¿Cuánto vale el potencial en el punto medio entre \(+2\ \text{nC}\) y \(-2\ \text{nC}\) separadas 10 cm? ¿Y el campo?

<details>
<summary>Ver solución</summary>

\(V = k_e\frac{2\times 10^{-9}}{0{,}05} + k_e\frac{-2\times 10^{-9}}{0{,}05} = \mathbf{0}\). Pero el campo **no** es cero: ambos campos apuntan hacia la carga negativa y se suman. Potencial cero no significa campo cero.

</details>

### Tema 3: El campo a partir del potencial · Aplicación · 35 min

#### Explicación

> 📖 Serway 3.4 (PDF 75–76).

**Para qué sirve:** a menudo es más fácil calcular \(V\) (un número) y luego obtener \(\vec E\) derivando, que calcular \(\vec E\) directamente.

\[
\boxed{E_x = -\frac{\partial V}{\partial x}, \qquad E_y = -\frac{\partial V}{\partial y}} \qquad \text{(el campo es menos el gradiente del potencial)}
\]

Son las **derivadas parciales** del capítulo de varias variables de Cálculo. El campo apunta hacia donde el potencial **baja más rápido**.

![Relación entre superficies equipotenciales y líneas de campo eléctrico perpendiculares apuntando hacia menor potencial E = -∇V](/content/figures/eng-editorial/em-m2-campo-gradiente-potencial.svg)

#### Ejemplos

**Superficies equipotenciales:** los puntos con el mismo potencial forman superficies, y el campo siempre las corta en ángulo recto. Mover una carga sobre una equipotencial no cuesta trabajo.

#### Comprueba que funciona

Si \(V(x) = 50 - 200x\) (V, con \(x\) en metros), ¿cuánto vale \(E_x\)?

<details>
<summary>Ver solución</summary>

\(E_x = -\frac{dV}{dx} = -(-200) = 200\ \text{V/m}\), apuntando hacia \(+x\), que es hacia donde \(V\) baja.

</details>

### Tema 4: Conductores cargados y aplicaciones · Aplicación · 30 min

#### Explicación

> 📖 Serway 3.6 a 3.8 (PDF 80–86). Estudia el **Ejemplo 25.8** (dos esferas con carga conectadas).

**Todo un conductor en equilibrio está al mismo potencial.** Como el campo dentro es cero, no hay diferencia de potencial entre dos puntos del metal. Por eso en un circuito ideal todo un cable está a la misma tensión y en un esquema se dibuja como un solo nodo.

**Por qué las puntas concentran la carga (Ejemplo 25.8):** dos esferas conectadas por un cable quedan al mismo potencial, \(k_e\frac{q_1}{r_1} = k_e\frac{q_2}{r_2}\). La pequeña tiene menos carga, pero su campo en la superficie, \(\frac{V}{r}\), es **mayor**. Una punta es una esfera de radio diminuto: campo enorme. Por eso funcionan los pararrayos y por eso las placas de circuito evitan esquinas en pistas de alta tensión.

![Dos esferas conductoras de distinto radio conectadas por un cable al mismo potencial y mayor campo en la de menor radio](/content/figures/eng-editorial/em-m2-esferas-conectadas.svg)

#### Ejemplos

**Aplicaciones (Serway 3.8):** el generador de Van de Graaff, los precipitadores electrostáticos de chimeneas y las fotocopiadoras usan estas ideas.

#### Comprueba que funciona

¿Hay diferencia de potencial entre los dos extremos de un cable ideal de cobre sin corriente?

<details>
<summary>Ver solución</summary>

No: un conductor en equilibrio es una sola equipotencial.

</details>

## Taller 2: Potencial de dos cargas, el campo derivando y un electrón acelerado

> **Qué vas a resolver:** el potencial de dos cargas en un punto (tipo Ejemplo 25.3), el trabajo para traer una tercera, el campo obtenido derivando numéricamente el potencial (comparado con Coulomb), y la velocidad de un protón y de un electrón acelerados por 1000 V (tipo Ejemplo 25.2).
> **Tiempo:** 45–60 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: potencial y equipotenciales (Pestaña 3)](/visuals/temas/ingenieria/fisica-em-lab.html#potencial)

### Paso 1. Potencial en un punto (a mano)

\(+4\ \text{nC}\) en el origen y \(-2\ \text{nC}\) en \((0{,}3;\ 0{,}4)\ \text{m}\). Punto \(P = (0{,}3;\ 0)\). Distancias: 0,3 m a la primera y 0,4 m a la segunda.

\[
V_P = 8{,}99\times 10^{9}\left(\frac{4\times 10^{-9}}{0{,}3} + \frac{-2\times 10^{-9}}{0{,}4}\right) = 119{,}9 - 44{,}9 \approx 74{,}9\ \text{V}
\]

### Paso 2. Trabajo para traer una carga (a mano)

Traer \(+1\ \text{nC}\) desde el infinito (donde \(V = 0\)) hasta \(P\): \(W = q\,\Delta V = 10^{-9}\cdot 74{,}9 \approx 74{,}9\ \text{nJ}\).

### Paso 3. El campo derivando el potencial (planteo)

El programa calcula \(E_x \approx -\frac{V(x + h) - V(x - h)}{2h}\) con \(h = 10^{-6}\ \text{m}\) (la derivada como cociente, del Capítulo 1 de Cálculo) y lo compara con el campo calculado por Coulomb y superposición.

### Paso 4. Partículas aceleradas por 1000 V (a mano)

La energía eléctrica se convierte en cinética: \(e\Delta V = \frac{1}{2}mv^2 \Rightarrow v = \sqrt{\frac{2e\Delta V}{m}}\).
- Protón: \(v = \sqrt{\frac{2(1{,}602\times 10^{-19})(1000)}{1{,}673\times 10^{-27}}} \approx 4{,}38\times 10^{5}\ \text{m/s}\).
- Electrón: \(\approx 1{,}88\times 10^{7}\ \text{m/s}\), unas 43 veces más rápido, porque es unas 1836 veces más liviano (\(\sqrt{1836} \approx 43\)).

Fíjate en que no hizo falta saber la forma del campo ni la distancia: el potencial resuelve el problema solo con energía.

### Paso 5. Comprueba con Python

**Archivo:** `taller2.py`

```python
import numpy as np

k, e = 8.99e9, 1.602e-19
cargas = [(+4e-9, np.array([0.0, 0.0])), (-2e-9, np.array([0.3, 0.4]))]

def V(p):
    return sum(k * q / np.linalg.norm(p - r) for q, r in cargas)

P = np.array([0.3, 0.0])
print(f"V en P = {V(P):.2f} V")
q = 1e-9
print(f"trabajo para traer +1 nC desde el infinito hasta P: W = qV = {q * V(P) * 1e9:.2f} nJ")

h = 1e-6
Ex = -(V(P + [h, 0]) - V(P - [h, 0])) / (2 * h)
Ey = -(V(P + [0, h]) - V(P - [0, h])) / (2 * h)
E_coul = sum(k * qq * (P - r) / np.linalg.norm(P - r) ** 3 for qq, r in cargas)
print(f"E = -grad V (numérico) = ({Ex:.2f}, {Ey:.2f}) N/C")
print(f"E por Coulomb          = ({E_coul[0]:.2f}, {E_coul[1]:.2f}) N/C")

for nombre, m in [("protón", 1.673e-27), ("electrón", 9.109e-31)]:
    v = np.sqrt(2 * e * 1000 / m)
    print(f"{nombre} acelerado por 1000 V: v = {v:.3e} m/s ({v / 3e8 * 100:.3f} % de c)")
```

```bash
python3 taller2.py
```

**Salida real:**
```text
V en P = 74.92 V
trabajo para traer +1 nC desde el infinito hasta P: W = qV = 74.92 nJ
E = -grad V (numérico) = (399.56, 112.37) N/C
E por Coulomb          = (399.56, 112.37) N/C
protón acelerado por 1000 V: v = 4.376e+05 m/s (0.146 % de c)
electrón acelerado por 1000 V: v = 1.875e+07 m/s (6.252 % de c)
```

El campo derivando el potencial y el campo por Coulomb coinciden en todas las cifras: \(\vec E = -\nabla V\) funciona.

### El resultado en una gráfica

![Curvas de igual potencial alrededor de las dos cargas; el punto P queda sobre la curva de 75 voltios](./figures/m2-equipotenciales.png)

Es como un mapa de montañas: la carga positiva es un cerro y la negativa, un hoyo. El campo apunta siempre cuesta abajo y cruza las curvas en ángulo recto.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(V_P = 164{,}8\ \text{V}\) | No usaste el signo de la carga negativa | En el potencial **sí** van los signos. |
| \(V_P\) muy distinto | Usaste \(r^2\) | \(V = k_e\frac{q}{r}\). |
| El campo derivado sale con signo contrario | Olvidaste el menos de \(E = -\frac{dV}{dx}\) | El campo apunta hacia donde \(V\) baja. |
| Velocidad del electrón mayor que la de la luz | Error de potencias de 10 en la masa | \(m_e = 9{,}109\times 10^{-31}\ \text{kg}\). |

### Retos para afianzar

1. ¿En qué punto de la recta que une las dos cargas del Paso 1 el potencial es cero? ¿Es también cero el campo ahí?
2. ¿Qué tensión acelera un electrón hasta el 10 % de la velocidad de la luz? (Sin relatividad, aún vale).
3. Calcula la energía potencial del par de cargas del Paso 1 y explica su signo.

<details>
<summary>Ver las respuestas</summary>

1. Las cargas están a 0,5 m. \(\frac{4}{r_1} = \frac{2}{r_2}\) exige \(r_1 = 2r_2\): entre ellas, a 0,333 m de la positiva (y otro punto más allá de la negativa, a 1 m de la positiva). El campo **no** es cero ahí: entre las cargas los dos empujan hacia la negativa, unos 971 N/C.
2. \(\Delta V = \frac{mv^2}{2e} = \frac{9{,}109\times10^{-31}(3\times10^7)^2}{2\cdot1{,}602\times10^{-19}} = 2559\) V, unos 2,6 kV.
3. \(U = k_e\frac{q_1q_2}{r} = 8{,}99\times10^9\cdot\frac{(4)(-2)\times10^{-18}}{0{,}5} = -144\) nJ. Negativa: se atraen, y habría que **poner** 144 nJ para separarlas.

</details>

## Problemas de tu libro

Los problemas de este capítulo empiezan en la **página 89 del PDF**; respuestas de los impares desde la **378**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 25.2 Diferencia de potencial en campo uniforme | 1–11 | 1, 3, 5, 9 |
| 25.3 Potencial de cargas puntuales | 12–35 | 13, 15, 19, 23 |
| 25.4 Campo a partir del potencial | 36–37 | 37 |
| 25.5 Distribuciones continuas | 38–47 | 39, 41 |
| 25.6 Conductor con carga | 48–51 | 49 |
| 25.8 Aplicaciones, adicionales | 52–70 | 53, 55 |
| Problemas de desafío | 71–76 | cuando termines el curso |

## Autoevaluación del capítulo

```practica
id: em-potencial
pregunta: Potencial de \(Q=1\ \mu\text{C}\) a \(r=1\ \text{m}\) (\(k=9\times10^9\)): \(V=kQ/r\). ¿Cuánto (V)?
respuesta: 9000
unidad: V
tolerancia: 1%
pista: \(V=kQ/r\) (ojo: \(r\), no \(r^2\)).
solucion: \(9\times10^9\cdot10^{-6}/1=9000\ \text{V}\).
paso: \(9\times10^9\cdot10^{-6}/1=9000\ \text{V}\).
paso: Resultado comprobado: 9000.
```
```practica
id: fem2-trabajo
pregunta: ¿Qué trabajo eléctrico se realiza al mover una carga de 2 C a través de una diferencia de potencial de 12 V?
respuesta: 24
unidad: J
tolerancia: 1%
pista: Usa W = q · ΔV.
paso: Sustituye q = 2 C y ΔV = 12 V en W = q·ΔV.
paso: W = 2 × 12 = 24 J.
```
