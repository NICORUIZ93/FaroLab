# Módulo 4: Corriente, resistencia y circuitos de corriente directa

Hasta ahora las cargas estaban quietas. Aquí se mueven: eso es la **corriente**. Verás de dónde sale la ley de Ohm, por qué un cable se calienta, por qué una batería entrega menos tensión cuando le pides mucha corriente y cómo se analizan circuitos con las leyes de Kirchhoff.

Termina con el circuito RC, puente directo a Circuitos I. Cierra con el **Taller 4**: dimensionar un cable de cobre, la batería de un carro al arrancar, un circuito de dos mallas y la descarga de un RC.

> 📖 **Lee en tu libro:** Serway, capítulos 5 y 6 (en el PDF, capítulos 27 y 28), páginas 120–179 del índice (**PDF 128–187**).

**Vienes de:** [Módulo 3: Capacitancia y materiales dieléctricos](/curso/fisica-em/3).

**Sigues con:** [Módulo 5: El campo magnético y sus fuentes](/curso/fisica-em/5).

## Aprende construyendo

### Tema 1: Corriente eléctrica y velocidad de arrastre · Aplicación · 35 min

#### Explicación

> 📖 Serway 5.1 (PDF 128–132). Estudia el **Ejemplo 27.1** (rapidez de arrastre en un alambre de cobre).

**Definición.** La corriente es la carga que atraviesa una sección por unidad de tiempo:

\[
I = \frac{dQ}{dt} \qquad \text{unidad: amperio, } 1\ \text{A} = 1\ \text{C/s}
\]

Por convención, la corriente va en el sentido en que se moverían cargas **positivas**; en un metal los electrones van al revés.

**Modelo microscópico:** si hay \(n\) portadores por m³, cada uno con carga \(q\), moviéndose a velocidad promedio \(v_d\) por un cable de sección \(A\):

\[
\boxed{I = nqv_dA}
\]

**El dato sorprendente:** en el cobre, \(n \approx 8{,}46\times 10^{28}\ \text{m}^{-3}\), y con 10 A en un cable de 1,5 mm² los electrones avanzan a **menos de medio milímetro por segundo**. Entonces, ¿por qué la luz se enciende al instante? Porque lo que viaja rápido es el **campo** a lo largo del cable, que empuja a todos los electrones a la vez, como cuando empujas una fila de canicas: la última se mueve de inmediato aunque cada una avance poco.

![Modelo microscópico de corriente eléctrica I = n q vd A mostrando la lenta velocidad de arrastre de los electrones frente al campo E](/content/figures/eng-editorial/em-m4-velocidad-arrastre.svg)

#### Ejemplos

> **Error común:** creer que los electrones salen de la batería y llegan a la bombilla. Los electrones ya estaban en el cable; la batería los empuja a todos a la vez.

#### Comprueba que funciona

Por un cable pasan 2 A durante 1 min. ¿Cuánta carga pasó? ¿Cuántos electrones?

<details>
<summary>Ver solución</summary>

\(Q = 2\cdot 60 = 120\ \text{C}\), es decir, \(\frac{120}{1{,}602\times 10^{-19}} \approx 7{,}5\times 10^{20}\) electrones.

</details>

### Tema 2: Resistencia, resistividad y temperatura · Aplicación · 40 min

#### Explicación

> 📖 Serway 5.2 a 5.4 (PDF 131–140). Estudia el **Ejemplo 27.2** (resistencia de un alambre de nicromo).

**Ley de Ohm.** En muchos materiales la densidad de corriente es proporcional al campo, \(J = \sigma E\). Para un cable de largo \(L\) y sección \(A\) eso se convierte en:

\[
\boxed{\Delta V = IR}, \qquad \boxed{R = \rho\frac{L}{A}}
\]

\(\rho\) es la **resistividad** (propiedad del material): cobre \(1{,}7\times 10^{-8}\ \Omega\text{·m}\), nicromo \(1{,}5\times 10^{-6}\), vidrio \(10^{10}\) a \(10^{14}\). La forma de la fórmula es intuitiva: cable el doble de largo, el doble de resistencia; el doble de grueso, la mitad.

**Por qué existe la resistencia (Serway 5.3):** los electrones aceleran con el campo pero chocan continuamente con los átomos que vibran. En promedio avanzan a velocidad constante, como una bola que baja por una tabla llena de clavos.

**Temperatura:** al calentarse, los átomos vibran más y los choques aumentan:

\[
R = R_0\,[1 + \alpha(T - T_0)], \qquad \alpha_{\text{cobre}} \approx 3{,}9\times 10^{-3}\ \text{°C}^{-1}
\]

Esa dependencia es la base de los sensores de temperatura **RTD** (Pt100) que verás en Instrumentación.

![Resistencia de un conductor R = ρ L / A y variación lineal de la resistividad metálica con la temperatura](/content/figures/eng-editorial/em-m4-resistencia-resistividad.svg)

#### Ejemplos

> **Error común:** usar el diámetro como si fuera el área. \(A = \pi r^2\); un cable de 1,5 mm² ya da el área directamente.

#### Comprueba que funciona

Si estiras un alambre al doble de largo (su volumen no cambia, así que el área se reduce a la mitad), ¿qué le pasa a su resistencia?

<details>
<summary>Ver solución</summary>

\(L\) ×2 y \(A\) ÷2: \(R\) se multiplica por **4**.

</details>

### Tema 3: Potencia eléctrica · Aplicación · 25 min

#### Explicación

> 📖 Serway 5.6 (PDF 140–145). Estudia los **Ejemplos 27.4** (energía en un calentador) y **27.5**.

**La potencia** es la energía por segundo que la fuente entrega o que un elemento consume:

\[
\boxed{P = I\,\Delta V = I^2R = \frac{(\Delta V)^2}{R}}
\]

Las tres formas son la misma combinando con Ohm. En una resistencia toda esa energía se convierte en calor (**efecto Joule**): es lo que aprovechan una ducha eléctrica o un fusible, y lo que hay que evitar en un cable.

![Triángulo de potencia eléctrica P = I ΔV = I²R = ΔV²/R y transferencia de energía de la fuente al resistor por efecto Joule](/content/figures/eng-editorial/em-m4-potencia-efecto-joule.svg)

#### Ejemplos

**Por qué se transmite en alta tensión:** para entregar la misma potencia con más tensión hace falta menos corriente, y las pérdidas en las líneas son \(I^2R\). Duplicar la tensión reduce las pérdidas a la cuarta parte.

#### Comprueba que funciona

Una ducha de 5000 W a 120 V. ¿Qué corriente toma? ¿Qué resistencia tiene?

<details>
<summary>Ver solución</summary>

\(I = \frac{5000}{120} \approx 41{,}7\ \text{A}\); \(R = \frac{120^2}{5000} = 2{,}88\ \Omega\). Por eso las duchas eléctricas llevan cable grueso y su propio interruptor.

</details>

### Tema 4: Fuerza electromotriz, serie y paralelo, y leyes de Kirchhoff · Aplicación · 50 min

#### Explicación

> 📖 Serway 6.1 a 6.3 (PDF 153–166). Estudia los **Ejemplos 28.1** (voltaje entre terminales), **28.4** (resistencia equivalente) y **28.7** (circuito de varias espiras).

**Batería real.** Una batería tiene una **fem** \(\varepsilon\) (la tensión «interna» que produce) y una **resistencia interna** \(r\). La tensión que entrega en sus bornes baja con la corriente:

\[
\boxed{\Delta V = \varepsilon - Ir}
\]

**Resistencias en serie y en paralelo:** serie \(R_{\text{eq}} = R_1 + R_2 + \cdots\); paralelo \(\frac{1}{R_{\text{eq}}} = \frac{1}{R_1} + \frac{1}{R_2} + \cdots\) (Taller 0 de Matemáticas Base).

**Leyes de Kirchhoff** (para circuitos que no se reducen con serie y paralelo):

1. **Nodos:** la suma de corrientes que entran a un nodo es igual a la que sale. Es la **conservación de la carga**.
2. **Mallas:** la suma de subidas y caídas de tensión alrededor de un lazo cerrado es cero. Es la **conservación de la energía**: el potencial es una función del punto, así que al volver al punto de partida vuelves al mismo valor.

El sistema de ecuaciones que sale se resuelve como en el Taller 4 de Matemáticas Base o con `np.linalg.solve` (Álgebra Lineal, Capítulo 2).

![Batería real con fem ε y resistencia interna r junto con las dos leyes de Kirchhoff de nodos y mallas](/content/figures/eng-editorial/em-m4-kirchhoff-fem.svg)

#### Ejemplos

> **Error común:** poner signos inconsistentes en la ley de mallas. Elige un sentido de recorrido y respétalo: atravesar una resistencia a favor de la corriente es una **caída** \((-IR)\); atravesar una fuente de \(-\) a \(+\) es una **subida** \((+\varepsilon)\).

#### Comprueba que funciona

Una batería de 9 V con \(r = 0{,}5\ \Omega\) alimenta una resistencia de \(4\ \Omega\). ¿Tensión en bornes?

<details>
<summary>Ver solución</summary>

\(I = \frac{9}{4{,}5} = 2\ \text{A}\); \(\Delta V = 9 - 2(0{,}5) = 8\ \text{V}\). Se «pierde» 1 V dentro de la propia batería.

</details>

### Tema 5: Circuitos RC · Aplicación · 40 min

#### Explicación

![Curvas de carga de tensión y corriente en un circuito RC](/content/figures/eng-editorial/fem-rc-carga.svg)

Observa que en `t = tau` la tensión alcanza el 63,2 % y la corriente cae al 36,8 %.

> 📖 Serway 6.4 (PDF 166–172). Estudia los **Ejemplos 28.9** (carga) y **28.10** (descarga).

Un capacitor que se carga o descarga a través de una resistencia sigue una exponencial con **constante de tiempo** \(\tau = RC\):

\[
\text{carga: } q(t) = C\varepsilon\left(1 - e^{-t/RC}\right), \qquad \text{descarga: } q(t) = Q_0\,e^{-t/RC}
\]

Es la EDO de primer orden de Cálculo (capítulo 7) aplicada: Kirchhoff da \(\varepsilon - iR - \frac{q}{C} = 0\) con \(i = \frac{dq}{dt}\). En \(t = \tau\) la carga llegó al 63,2 %; en \(5\tau\), al 99,3 %.

#### Ejemplos

**Seguridad (Serway 6.5):** un capacitor grande puede seguir cargado mucho después de apagar un equipo. Las fuentes de alta tensión llevan resistencias de descarga.

#### Comprueba que funciona

\(R = 10\ \text{k}\Omega\), \(C = 100\ \mu\text{F}\). ¿Cuánto es \(\tau\)?

<details>
<summary>Ver solución</summary>

\(\tau = 10^{4}\cdot 10^{-4} = 1\ \text{s}\).

</details>

## Taller 4: Un cable, una batería, dos mallas y un RC

> **Qué vas a resolver:** cuatro problemas tipo Serway con datos reales: la resistencia de un tramo de 100 m de cable de 1,5 mm² en frío y en caliente, la velocidad de arrastre de sus electrones, la caída de tensión de una batería de carro al arrancar, las corrientes de un circuito de dos mallas y la descarga de un RC.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: batería con resistencia interna (Pestaña 5)](/visuals/temas/ingenieria/fisica-em-lab.html#bateria)

### Paso 1. El cable (a mano)

Cobre, \(L = 100\ \text{m}\), \(A = 1{,}5\ \text{mm}^2 = 1{,}5\times 10^{-6}\ \text{m}^2\):

\[
R_{20} = 1{,}7\times 10^{-8}\cdot\frac{100}{1{,}5\times 10^{-6}} \approx 1{,}133\ \Omega, \qquad R_{60} = 1{,}133\,[1 + 3{,}9\times 10^{-3}(40)] \approx 1{,}310\ \Omega
\]

Con 10 A, la caída en el cable es \(10\cdot 1{,}133 \approx 11{,}3\ \text{V}\): casi el 10 % de la red de 120 V. Por eso las normas limitan la longitud de los circuitos según el calibre.

### Paso 2. Velocidad de arrastre (a mano)

\(v_d = \frac{I}{nqA} = \frac{10}{(8{,}46\times 10^{28})(1{,}602\times 10^{-19})(1{,}5\times 10^{-6})} \approx 4{,}9\times 10^{-4}\ \text{m/s}\): medio milímetro por segundo.

### Paso 3. Batería de carro al arrancar (a mano)

\(\varepsilon = 12\ \text{V}\), \(r = 0{,}05\ \Omega\). Con 1 A (luces) entrega 11,95 V; con 100 A (motor de arranque), \(12 - 0{,}05\cdot 100 = 7\ \text{V}\). Por eso las luces bajan de intensidad al arrancar.

### Paso 4. Dos mallas (a mano)

Malla 1: fuente de 10 V, una resistencia propia de 3 Ω y la compartida de 1 Ω. Malla 2: fuente de 5 V, una propia de 2 Ω y la compartida. Kirchhoff da:

\[
\begin{cases} 4I_1 - I_2 = 10 \\ -I_1 + 3I_2 = 5 \end{cases}
\;\Rightarrow\; D = 12 - 1 = 11,\quad I_1 = \frac{30 + 5}{11} \approx 3{,}18\ \text{A},\quad I_2 = \frac{20 + 10}{11} \approx 2{,}73\ \text{A}
\]

(Cramer, Matemáticas Base capítulo 4). Por la resistencia compartida pasa \(I_1 - I_2 \approx 0{,}45\ \text{A}\).

### Paso 5. Descarga RC (a mano)

\(9\ \text{V}\), \(\tau = 1\ \text{s}\): \(v(\tau) = 9e^{-1} \approx 3{,}31\ \text{V}\); \(v(5\tau) \approx 0{,}06\ \text{V}\).

### Paso 6. Comprueba con Python

**Archivo:** `taller4.py`

```python
import numpy as np

rho, alfa = 1.7e-8, 3.9e-3
L, A = 100.0, 1.5e-6
R20 = rho * L / A
print(f"cable de cobre de {L:.0f} m y 1,5 mm²: R(20 °C) = {R20:.3f} Ω   R(60 °C) = {R20 * (1 + alfa * 40):.3f} Ω")

n, e, I = 8.46e28, 1.602e-19, 10.0
vd = I / (n * e * A)
print(f"con {I:.0f} A: velocidad de arrastre = {vd * 1000:.3f} mm/s  -> tarda {1 / vd / 60:.1f} min en avanzar 1 m")

eps, r = 12.0, 0.05
for I in [1, 20, 100]:
    print(f"batería 12 V, r = 0,05 Ω, I = {I:>3} A: V terminal = {eps - r * I:.2f} V")

G = np.array([[4.0, -1.0], [-1.0, 3.0]])
Vf = np.array([10.0, 5.0])
I = np.linalg.solve(G, Vf)
print(f"mallas: I1 = {I[0]:.4f} A  I2 = {I[1]:.4f} A")

R, C, V0 = 10e3, 100e-6, 9.0
tau = R * C
for t in [0, tau, 3 * tau, 5 * tau]:
    print(f"descarga RC: t = {t:.0f} s -> v = {V0 * np.exp(-t / tau):.3f} V")
```

```bash
python3 taller4.py
```

**Salida real:**
```text
cable de cobre de 100 m y 1,5 mm²: R(20 °C) = 1.133 Ω   R(60 °C) = 1.310 Ω
con 10 A: velocidad de arrastre = 0.492 mm/s  -> tarda 33.9 min en avanzar 1 m
batería 12 V, r = 0,05 Ω, I =   1 A: V terminal = 11.95 V
batería 12 V, r = 0,05 Ω, I =  20 A: V terminal = 11.00 V
batería 12 V, r = 0,05 Ω, I = 100 A: V terminal = 7.00 V
mallas: I1 = 3.1818 A  I2 = 2.7273 A
descarga RC: t = 0 s -> v = 9.000 V
descarga RC: t = 1 s -> v = 3.311 V
descarga RC: t = 3 s -> v = 0.448 V
descarga RC: t = 5 s -> v = 0.061 V
```

Un electrón tarda más de media hora en avanzar un metro de cable, y aun así la luz se enciende al instante: lo que viaja es el campo.

### El resultado en una gráfica

![La potencia en la carga tiene un máximo cuando su resistencia iguala a la interna de la batería](./figures/m4-bateria.png)

El arranque de un carro trabaja cerca de ese máximo de 720 W, y por eso la tensión se desploma. Es para unos segundos, no para uso continuo.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(R = 1{,}13\times 10^{-6}\ \Omega\) | Usaste el área en mm² | \(1{,}5\ \text{mm}^2 = 1{,}5\times 10^{-6}\ \text{m}^2\). |
| La batería entrega más de 12 V | Sumaste \(Ir\) | La resistencia interna **resta**. |
| Corrientes de malla negativas | Signos de las fuentes al revés | Comprueba el sentido de recorrido y en qué borne entras a cada fuente. |
| \(v(\tau) = 5{,}69\ \text{V}\) | Usaste la fórmula de carga | En la descarga: \(v = V_0e^{-t/\tau}\). |

### Retos para afianzar

1. ¿Qué sección de cable necesitas para que la caída en 100 m con 10 A sea menor de 3 V?
2. ¿Con qué corriente la batería del Paso 3 entrega la máxima potencia a la carga? (Pista: Taller 2 de Cálculo, \(R_L = r\)).
3. Cambia la fuente de la malla 2 a \(-5\ \text{V}\) (invertida) y resuelve con NumPy. Interpreta los signos.

<details>
<summary>Ver las respuestas</summary>

1. \(R<\frac{3}{10} = 0{,}3\ \Omega\), así que \(A>\frac{1{,}7\times10^{-8}\cdot100}{0{,}3} = 5{,}67\) mm². La comercial es **6 mm²**.
2. Con \(R_L = r = 0{,}05\ \Omega\): \(I = \frac{12}{0{,}1} = 120\) A y \(P = 120^2\cdot0{,}05 = 720\) W. La tensión cae a 6 V y otros 720 W calientan la batería: no conviene mantenerlo.
3. `np.linalg.solve([[4,-1],[-1,3]], [10,-5])` da \(I_1 = 2{,}27\) A e \(I_2 = -0{,}91\) A. La malla 2 circula al revés de lo supuesto, y por la compartida pasan \(I_1-I_2 = 3{,}18\) A: ahora las dos fuentes empujan en el mismo sentido por ella.

</details>

## Problemas de tu libro

Capítulo 5 (PDF 27): problemas desde la **página 146 del PDF**. Capítulo 6 (PDF 28): desde la **177**. Respuestas de los impares desde la **378**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 27.1 Corriente eléctrica | 1–13 | 1, 3, 5, 7 |
| 27.2 Resistencia | 14 | 14 |
| 27.4 Resistencia y temperatura | 15–21 | 15, 17, 19 |
| 27.3 Modelo de conducción | 22–35 | 23 |
| 27.6 Potencia eléctrica | 36–56 | 37, 39, 41, 45 |
| 28.1 Fuerza electromotriz | 1–4 | 1, 3 |
| 28.2 Serie y paralelo | 5–21 | 5, 7, 9, 13 |
| 28.3 Leyes de Kirchhoff | 22–33 | 23, 25, 27, 29 |
| 28.4 Circuitos RC | 34–40 | 35, 37, 39 |
| 28.5 Cableado y seguridad | 41–48 | 41 |

## Autoevaluación del capítulo

```practica
id: em-ohm
pregunta: Con \(V=12\ \text{V}\) y \(R=4\ \Omega\), ¿corriente \(I\)?
respuesta: 3
unidad: A
tolerancia: 1%
pista: \(I=V/R\).
solucion: \(12/4=3\ \text{A}\).
paso: \(12/4=3\ \text{A}\).
paso: Resultado comprobado: 3.
```

```practica
id: em-pot
pregunta: Potencia disipada con \(I=3\ \text{A}\) en \(R=4\ \Omega\): \(P=I^2R\). ¿Cuánto (W)?
respuesta: 36
unidad: W
tolerancia: 1%
pista: \(P=I^2R\).
solucion: \(3^2\cdot4=36\ \text{W}\).
paso: \(3^2\cdot4=36\ \text{W}\).
paso: Resultado comprobado: 36.
```

```practica
id: em-paralelo
pregunta: Dos resistencias de \(4\ \Omega\) en paralelo. ¿Resistencia equivalente?
respuesta: 2
unidad: Ω
tolerancia: 1%
pista: \(R_{eq}=R/2\) para dos iguales en paralelo.
solucion: \((4\cdot4)/(4+4)=2\ \Omega\).
paso: \((4\cdot4)/(4+4)=2\ \Omega\).
paso: Resultado comprobado: 2.
```
