# Módulo 5: El campo magnético y sus fuentes

Las cargas en **movimiento** sienten y producen una fuerza nueva: la magnética. En este capítulo calculas la fuerza sobre una carga y sobre un cable (el principio de todo motor eléctrico), y aprendes cómo una corriente produce campo magnético (Biot-Savart, Ampère, solenoides: el principio de relés, electroimanes y bobinas). Cierra con el **Taller 5**: el radio de giro de un protón, el campo de un cable doméstico, la fuerza entre dos cables, la bobina de un relé y el torque de un motor.

> 📖 **Lee en tu libro:** Serway, capítulos 7 y 8 (en el PDF, capítulos 29 y 30), páginas 180–246 del índice (**PDF 188–254**).

**Vienes de:** [Módulo 4: Corriente, resistencia y circuitos de corriente directa](/curso/fisica-em/4).

**Sigues con:** [Módulo 6: Inducción electromagnética e inductancia](/curso/fisica-em/6).

## Aprende construyendo

### Tema 1: La fuerza magnética sobre una carga · Aplicación · 45 min

#### Explicación

![Fuerza magnética de Lorentz perpendicular a la velocidad](/content/figures/eng-editorial/fem-fuerza-lorentz.svg)

Observa que `F_B` apunta siempre hacia el centro del círculo, desviando la carga sin acelerar su rapidez.

> 📖 Serway 7.1 y 7.2 (PDF 188–198). Estudia los **Ejemplos 29.1** y **29.2** (protón con movimiento perpendicular a un campo).

**La ley.** Una carga \(q\) que se mueve con velocidad \(\vec v\) en un campo magnético \(\vec B\) siente:

\[
\boxed{\vec F_B = q\,\vec v\times\vec B}, \qquad |F_B| = |q|\,vB\operatorname{sen}\theta
\]

\(B\) se mide en **teslas** (T). Referencias: campo terrestre ≈ 50 µT; imán de nevera ≈ 5 mT; resonancia magnética ≈ 1,5 T.

**El producto cruz y la regla de la mano derecha.** La fuerza es **perpendicular a la vez** a \(\vec v\) y a \(\vec B\). Para la dirección: apunta los dedos de la mano derecha en la dirección de \(\vec v\), dóblalos hacia \(\vec B\); el pulgar indica la fuerza sobre una carga **positiva** (para un electrón, al revés).

**Tres diferencias clave con la fuerza eléctrica:**

| Eléctrica | Magnética |
|---|---|
| actúa sobre cargas quietas o en movimiento | solo sobre cargas en movimiento (\(v = 0 \Rightarrow F = 0\)) |
| va en la dirección del campo | va perpendicular al campo y a la velocidad |
| puede hacer trabajo y cambiar la rapidez | **no hace trabajo**: cambia la dirección, no la rapidez |

**Movimiento circular.** Como la fuerza siempre es perpendicular a la velocidad, una carga que entra perpendicular a un campo uniforme describe un **círculo**. Igualando la fuerza magnética con la centrípeta, \(qvB = \frac{mv^2}{r}\):

\[
\boxed{r = \frac{mv}{|q|B}}, \qquad T = \frac{2\pi m}{|q|B}
\]

El periodo no depende de la velocidad: es la base del **ciclotrón**. Y el radio depende de la masa: es la base del **espectrómetro de masas** (Serway 7.3).

#### Ejemplos

> **Error común:** creer que un campo magnético acelera una partícula y la hace más rápida. Solo la desvía.

#### Comprueba que funciona

Un electrón se mueve paralelo a un campo magnético. ¿Qué fuerza siente?

<details>
<summary>Ver solución</summary>

Ninguna: \(\theta = 0\) y \(\operatorname{sen}0 = 0\).

</details>

### Tema 2: Fuerza sobre un cable y torque sobre una espira: el motor · Aplicación · 45 min

#### Explicación

> 📖 Serway 7.4 a 7.6 (PDF 202–211). Estudia los **Ejemplos 29.5** (momento dipolar de una bobina) y **29.6** (rotación de una bobina).

**Fuerza sobre un cable recto** de largo \(L\) con corriente \(I\):

\[
\boxed{\vec F_B = I\,\vec L\times\vec B} \qquad (|F| = ILB\operatorname{sen}\theta)
\]

Es la suma de las fuerzas sobre todos los electrones que se mueven dentro del cable.

**El motor eléctrico.** En una espira rectangular dentro de un campo, los dos lados reciben fuerzas iguales y opuestas que no la desplazan pero la **hacen girar**. El torque sobre una bobina de \(N\) vueltas y área \(A\):

\[
\boxed{\tau = NIAB\operatorname{sen}\theta}
\]

Un conmutador (o la electrónica de un motor sin escobillas) invierte la corriente cada media vuelta para que el giro siga en el mismo sentido.

**Momento dipolar magnético:** \(\mu = NIA\). Una espira con corriente se comporta como un imán, y tiende a alinearse con el campo como una brújula.

![Espira con corriente dentro de un campo magnético B produciendo un par de fuerzas opuestas y torque τ = μ × B](/content/figures/eng-editorial/em-m5-torque-espira-motor.svg)

#### Ejemplos

**Efecto Hall (Serway 7.6):** en un conductor con corriente dentro de un campo, los portadores se desvían hacia un lado y aparece una pequeña tensión transversal proporcional a \(B\). Así funcionan los sensores de corriente sin contacto y los sensores de posición de los motores BLDC.

#### Comprueba que funciona

Un cable de 0,5 m con 4 A está perpendicular a un campo de 0,2 T. ¿Fuerza?

<details>
<summary>Ver solución</summary>

\(F = 4\cdot 0{,}5\cdot 0{,}2 = 0{,}4\ \text{N}\).

</details>

### Tema 3: Biot-Savart: el campo que produce una corriente · Aplicación · 45 min

#### Explicación

> 📖 Serway 8.1 y 8.2 (PDF 224–231). Estudia los **Ejemplos 30.1** (conductor recto) y **30.3** (eje de una espira circular).

**La ley de Biot-Savart** es el «Coulomb» del magnetismo: cada trocito de cable \(d\vec s\) con corriente \(I\) produce un campito

\[
d\vec B = \frac{\mu_0}{4\pi}\,\frac{I\,d\vec s\times\hat r}{r^2}, \qquad \mu_0 = 4\pi\times 10^{-7}\ \text{T·m/A}
\]

y el campo total se obtiene integrando a lo largo del cable (como el anillo y la barra del Capítulo 0).

**Resultado más usado: cable recto largo.**

\[
\boxed{B = \frac{\mu_0 I}{2\pi a}}
\]

Las líneas de campo son **círculos** alrededor del cable. Regla de la mano derecha: pulgar en la dirección de la corriente; los dedos se enroscan en la dirección del campo.

**Fuerza entre dos cables paralelos (Serway 8.2):** cada uno está en el campo del otro. Con corrientes en el mismo sentido se **atraen**; en sentidos opuestos, se repelen.

\[
\frac{F}{\ell} = \frac{\mu_0 I_1 I_2}{2\pi a}
\]

Hasta 2019 el amperio se definía con esta fuerza.

![Ley de Biot-Savart: campo magnético circular alrededor de un alambre recto y axial en el centro de una espira](/content/figures/eng-editorial/em-m5-biot-savart-campo.svg)

#### Ejemplos

> **Error común:** pensar que corrientes iguales se repelen «como cargas iguales». En magnetismo es al revés: corrientes paralelas en el mismo sentido se **atraen**.

#### Comprueba que funciona

¿Qué campo produce un cable con 10 A a 5 cm? Compáralo con el terrestre.

<details>
<summary>Ver solución</summary>

\(B = \frac{4\pi\times 10^{-7}\cdot 10}{2\pi\cdot 0{,}05} = 40\ \mu\text{T}\), casi igual al terrestre. Por eso una brújula cerca de un cable con corriente se desvía.

</details>

### Tema 4: Ley de Ampère y el solenoide · Aplicación · 40 min

#### Explicación

> 📖 Serway 8.3 a 8.6 (PDF 231–246). Estudia los **Ejemplos 30.5** (alambre largo) y **30.6** (toroide).

**La ley de Ampère** es al magnetismo lo que Gauss es a la electricidad: si hay simetría, da el campo de inmediato. La circulación del campo alrededor de un camino cerrado es proporcional a la corriente que atraviesa ese camino:

\[
\oint\vec B\cdot d\vec s = \mu_0 I_{\text{encerrada}}
\]

Aplicada a un cable, con un círculo de radio \(a\), da \(B\cdot 2\pi a = \mu_0 I\): el mismo resultado de Biot-Savart en una línea.

**El solenoide** (una bobina larga): dentro, el campo es casi **uniforme** y vale

\[
\boxed{B = \mu_0\,n\,I}, \qquad n = \frac{N}{\ell} \ \text{(vueltas por metro)}
\]

Afuera es casi cero. Un solenoide con núcleo de hierro multiplica el campo cientos de veces: es un **electroimán**, el corazón de relés, contactores, válvulas solenoides y altavoces.

![Ley de Ampère aplicada a un solenoide largo con lazo amperiano rectangular dando B = μ0 n I uniforme en el interior](/content/figures/eng-editorial/em-m5-ampere-solenoide.svg)

#### Ejemplos

**Ley de Gauss del magnetismo (Serway 8.5):** el flujo magnético por cualquier superficie cerrada es cero. No existen «cargas magnéticas» sueltas: si partes un imán, obtienes dos imanes, cada uno con su polo norte y su polo sur.

#### Comprueba que funciona

¿Qué pasa con el campo dentro de un solenoide si duplicas las vueltas sin cambiar su largo?

<details>
<summary>Ver solución</summary>

\(n\) se duplica, así que \(B\) se **duplica**.

</details>

### Tema 5: Materiales magnéticos e histéresis · Integración · 40 min

#### Explicación

**Para qué sirve:** explica por qué los transformadores llevan núcleo de hierro, por qué se calientan y cómo funciona un imán permanente.

**Permeabilidad.** En un material, \(B = \mu_r\mu_0 H\). En el hierro \(\mu_r\) llega a miles, así que la misma corriente produce mucho más campo.

| Tipo | \(\mu_r\) | Ejemplo |
|---|---|---|
| Diamagnético | apenas menor que 1 | cobre |
| Paramagnético | apenas mayor que 1 | aluminio |
| Ferromagnético | muy grande | hierro, níquel |

**Saturación.** Cuando todos los dominios se han alineado, \(B\) casi deja de crecer. En el hierro de transformador ocurre entre 1,5 y 2 T.

**Histéresis.** Al subir y bajar \(H\), \(B\) va por caminos distintos y forma un lazo. El área del lazo es energía perdida como calor en cada ciclo y por unidad de volumen.

![Curva de histéresis magnética B frente a H mostrando saturación, remanencia Br, coercitividad Hc y pérdida por ciclo](/content/figures/eng-editorial/em-m5-histeresis-magnetica.svg)

#### Ejemplos

**Ejemplo resuelto.** Un núcleo de \(2\times10^{-4}\ \text{m}^3\) con lazo de \(150\ \text{J/m}^3\) a 60 Hz pierde \(150\cdot 2\times10^{-4}\cdot 60 = 1{,}8\) W.

> **Error común:** suponer \(\mu_r\) constante. Cerca de la saturación cae mucho.

#### Comprueba que funciona

¿Qué material conviene para un transformador, de lazo ancho o estrecho?

<details>
<summary>Ver solución</summary>

Estrecho (material blando): pierde poco. El lazo ancho sirve para imanes permanentes.

</details>

## Taller 5: Un protón que gira, cables, un relé y un motor

> **Qué vas a resolver:** cinco cálculos tipo Serway: el radio y el periodo de un protón en un campo (tipo Ejemplo 29.2), el campo de un cable doméstico, la fuerza entre dos cables, el campo de la bobina de un relé y el torque de un motor pequeño.
> **Tiempo:** 45–60 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: carga en un campo magnético (Pestaña 6)](/visuals/temas/ingenieria/fisica-em-lab.html#magnetico)

### Paso 1. El protón (a mano)

\(v = 2\times 10^{5}\ \text{m/s}\) perpendicular a \(B = 0{,}5\ \text{T}\):

\[
r = \frac{mv}{eB} = \frac{1{,}673\times 10^{-27}\cdot 2\times 10^{5}}{1{,}602\times 10^{-19}\cdot 0{,}5} \approx 4{,}18\ \text{mm}, \qquad T = \frac{2\pi m}{eB} \approx 131\ \text{ns}
\]

Con \(\vec v\) hacia \(+x\) y \(\vec B\) hacia \(+z\): \(\hat x\times\hat z = -\hat y\). La fuerza apunta hacia \(-y\), hacia el centro del círculo.

### Paso 2. Un cable de la casa (a mano)

10 A a 5 cm: \(B = 40\ \mu\text{T}\) (Tema 3).

### Paso 3. Dos cables paralelos (a mano)

Ida y vuelta de un cable de electrodoméstico, 10 A cada uno, separados 1 cm, en sentidos opuestos: se **repelen** con \(\frac{F}{\ell} = \frac{4\pi\times 10^{-7}\cdot 10\cdot 10}{2\pi\cdot 0{,}01} = 2\times 10^{-3}\ \text{N/m}\). Pequeña, pero en un cortocircuito de 10 000 A sería un millón de veces mayor: por eso las barras de un tablero industrial van firmemente sujetas.

### Paso 4. La bobina de un relé (a mano)

500 vueltas en 5 cm, 0,2 A: \(n = \frac{500}{0{,}05} = 10\,000\ \text{m}^{-1}\), \(B = 4\pi\times 10^{-7}\cdot 10\,000\cdot 0{,}2 \approx 2{,}51\ \text{mT}\). Con un núcleo de hierro sería del orden de 1 T, suficiente para jalar el contacto metálico.

### Paso 5. El torque del motor (a mano)

\(N = 100\), \(I = 0{,}5\ \text{A}\), \(A = 20\ \text{cm}^2 = 0{,}002\ \text{m}^2\), \(B = 0{,}3\ \text{T}\): \(\tau_{\max} = NIAB = 0{,}03\ \text{N·m}\).

### Paso 6. Comprueba con Python

**Archivo:** `taller5.py`

```python
import numpy as np

mu0 = 4 * np.pi * 1e-7
e, mp = 1.602e-19, 1.673e-27

v, B = 2.0e5, 0.5
r = mp * v / (e * B)
T = 2 * np.pi * mp / (e * B)
print(f"protón a {v:.0e} m/s en {B} T: radio = {r * 1000:.2f} mm   periodo = {T * 1e9:.1f} ns")

F = e * np.cross([v, 0, 0], [0, 0, B])
print(f"F = q v × B = {F} N  (apunta hacia -y: el centro del círculo)")

I, d = 10.0, 0.05
print(f"cable con {I:.0f} A: B a {d * 100:.0f} cm = {mu0 * I / (2 * np.pi * d) * 1e6:.1f} µT (el campo terrestre es ~50 µT)")
print(f"fuerza entre dos cables de 1 m con {I:.0f} A separados 1 cm: {mu0 * I * I / (2 * np.pi * 0.01) * 1000:.1f} mN")

N, L, Ibob = 500, 0.05, 0.2
print(f"solenoide de {N} vueltas en {L * 100:.0f} cm con {Ibob} A: B = {mu0 * N / L * Ibob * 1000:.3f} mT")

N, A, Iesp, Bm = 100, 0.002, 0.5, 0.3
print(f"bobina de motor: torque máximo = N I A B = {N * Iesp * A * Bm:.3f} N·m")
```

```bash
python3 taller5.py
```

**Salida real:**
```text
protón a 2e+05 m/s en 0.5 T: radio = 4.18 mm   periodo = 131.2 ns
F = q v × B = [ 0.000e+00 -1.602e-14  0.000e+00] N  (apunta hacia -y: el centro del círculo)
cable con 10 A: B a 5 cm = 40.0 µT (el campo terrestre es ~50 µT)
fuerza entre dos cables de 1 m con 10 A separados 1 cm: 2.0 mN
solenoide de 500 vueltas en 5 cm con 0.2 A: B = 2.513 mT
bobina de motor: torque máximo = N I A B = 0.030 N·m
```

`np.cross` calcula el producto vectorial: confirma la dirección que diste con la mano derecha.

### El resultado en una gráfica

![Campo magnético contra distancia para 1, 10 y 100 amperios, comparado con el de la Tierra](./figures/m5-cable.png)

Un cable de casa con 10 A iguala al campo terrestre a 4 cm. Más lejos, la brújula vuelve a señalar el norte.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| Radio en kilómetros | Usaste la masa del protón en gramos | \(m_p = 1{,}673\times 10^{-27}\ \text{kg}\). |
| La fuerza apunta hacia afuera del círculo | Usaste la mano izquierda o invertiste el orden \(\vec B\times\vec v\) | Es \(\vec v\times\vec B\), mano derecha. |
| Campo del cable 100 veces menor | Usaste 5 en vez de 0,05 m | Distancias en metros. |
| \(B\) del solenoide con \(N\) en lugar de \(n\) | Olvidaste dividir entre el largo | \(n = \frac{N}{\ell}\). |

### Retos para afianzar

1. Un electrón con la misma velocidad que el protón, en el mismo campo: ¿qué radio tiene y en qué sentido gira?
2. ¿A qué distancia de un cable de 100 A el campo iguala al terrestre?
3. Duplica la corriente del motor y reduce el campo a la mitad. ¿Qué pasa con el torque?

<details>
<summary>Ver las respuestas</summary>

1. \(r = \frac{m_ev}{eB} = 2{,}27\ \mu\text{m}\), 1836 veces menor. Gira en sentido **contrario**, porque su carga es negativa: la fuerza inicial apunta hacia \(+y\).
2. \(r = \frac{\mu_0I}{2\pi B} = \frac{2\times10^{-7}\cdot100}{50\times10^{-6}} = 0{,}4\) m. Por eso una brújula falla cerca de un cable de alta corriente.
3. Nada: \(\tau = NIAB\), y \(2\cdot\frac12 = 1\). Lo que sí cambia es el calor en el alambre, \(I^2R\), que se multiplica por 4. Conviene más campo que más corriente.

</details>

## Problemas de tu libro

Capítulo 7 (PDF 29): desde la **página 214 del PDF**. Capítulo 8 (PDF 30): desde la **245**. Respuestas de los impares desde la **378**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 29.1 Partícula en un campo magnético | 1–3 | 1, 3 |
| 29.2 Movimiento en campo uniforme | 4–18 | 5, 7, 9, 13 |
| 29.3 Aplicaciones (espectrómetro, ciclotrón) | 19–28 | 19, 21 |
| 29.4 Fuerza sobre un conductor | 29–45 | 29, 31, 35 |
| 29.5 Torque sobre una espira | 46–53 | 47, 49 |
| 29.6 Efecto Hall | 54–55 | 55 |
| 30.1 Biot-Savart | 1–16 | 1, 3, 5, 9 |
| 30.2 Fuerza entre conductores | 17–25 | 17, 19, 21 |
| 30.3 Ley de Ampère | 26–35 | 27, 29, 31 |
| 30.4 Solenoide | 36–45 | 37, 39 |
| 30.5 Gauss del magnetismo | 46–47 | 47 |

## Autoevaluación del capítulo

```practica
id: em-lorentz
pregunta: Fuerza magnética sobre una carga \(q=1\ \text{C}\) con \(v=2\ \text{m/s}\) y \(B=3\ \text{T}\) (perpendiculares): \(F=qvB\). ¿Cuánto (N)?
respuesta: 6
unidad: N
tolerancia: 1%
pista: \(F=qvB\) cuando \(v\perp B\).
solucion: \(1\cdot2\cdot3=6\ \text{N}\).
paso: \(1\cdot2\cdot3=6\ \text{N}\).
paso: Resultado comprobado: 6.
```
```practica
id: fem5-trabajo-b
pregunta: ¿Cuánto trabajo realiza la fuerza magnética F_B = q(v × B) sobre una carga que se mueve en un campo magnético uniforme?
respuesta: 0
unidad: J
tolerancia: 0
pista: La fuerza magnética es siempre perpendicular a la velocidad v.
paso: El producto punto F_B · v es cero porque ambos vectores son perpendiculares.
paso: Por tanto la fuerza magnética no realiza trabajo y la rapidez permanece constante.
```
