# Módulo 7: Circuitos de corriente alterna y ondas electromagnéticas

Con resistencias, capacitores y bobinas alimentados por la tensión senoidal de un generador, aparecen la **reactancia**, la **impedancia**, el **factor de potencia** y la **resonancia**: todo el lenguaje de Circuitos II.

Al final, las ecuaciones de Maxwell unen todo el curso y predicen que un campo eléctrico y uno magnético que se regeneran mutuamente viajan por el espacio a la velocidad de la luz: las ondas de radio, Wi-Fi y la luz misma. Cierra con el **Taller 7**: analizar un RLC en serie conectado a 120 V / 60 Hz, un transformador y las longitudes de onda de señales reales.

> 📖 **Lee en tu libro:** Serway, capítulos 11 y 12 (en el PDF, capítulos 33 y 34), páginas 310–364 del índice (**PDF 318–377**).

**Vienes de:** [Módulo 6: Inducción electromagnética e inductancia](/curso/fisica-em/6).

## Aprende construyendo

### Tema 1: R, L y C en corriente alterna: la reactancia · Aplicación · 45 min

#### Explicación

> 📖 Serway 11.1 a 11.4 (PDF 318–328). Estudia los **Ejemplos 33.2** y **33.3** (circuitos completamente inductivo y capacitivo).

**Fuente de CA:** \(v(t) = V_{\max}\operatorname{sen}\omega t\), con \(V_{\text{rms}} = \frac{V_{\max}}{\sqrt{2}}\) (lo demostraste en Matemáticas Base, capítulo 8).

**Cada componente por separado:**

| Elemento | Relación | Desfase de la corriente | «Resistencia» en CA |
|---|---|---|---|
| Resistencia | \(v = iR\) | en fase con la tensión | \(R\) |
| Bobina | \(v = L\frac{di}{dt}\) | **atrasada** 90° | \(X_L = \omega L\) |
| Capacitor | \(i = C\frac{dv}{dt}\) | **adelantada** 90° | \(X_C = \frac{1}{\omega C}\) |

**De dónde salen los 90°:** derivar un seno da un coseno, que es el mismo seno corrido un cuarto de periodo (Taller 1 de Cálculo).

**Lo que dicen las reactancias:**
- La bobina se opone **más** cuanto más alta es la frecuencia (\(X_L\) crece con \(\omega\)): deja pasar la continua y bloquea las altas frecuencias.
- El capacitor, al revés (\(X_C\) baja con \(\omega\)): bloquea la continua y deja pasar las altas frecuencias.

Esas dos frases son el principio de **todos los filtros** (Serway 11.9).

**Regla mnemotécnica:** **ELI the ICE man**: en la bobina (L) la tensión (E) va antes que la corriente (I); en el capacitor (C), la corriente (I) va antes que la tensión (E).

![Comportamiento de R, L y C en corriente alterna: desfase entre voltaje y corriente y variación de XL y XC con la frecuencia](/content/figures/eng-editorial/em-m7-reactancias-ca.svg)

#### Ejemplos

> **Error común:** sumar \(R + X_L\) directamente. Están desfasadas 90°: se combinan como catetos de un triángulo (Tema 2).

#### Comprueba que funciona

¿Cuánto vale \(X_C\) de un capacitor de 50 µF a 60 Hz?

<details>
<summary>Ver solución</summary>

\(X_C = \frac{1}{2\pi\cdot 60\cdot 50\times 10^{-6}} \approx 53{,}1\ \Omega\).

</details>

### Tema 2: El circuito RLC en serie y la impedancia · Aplicación · 50 min

#### Explicación

> 📖 Serway 11.5 (PDF 327–331). Estudia el **Ejemplo 33.4** (análisis de un RLC en serie).

**Diagrama de fasores** (Matemáticas Base, capítulo 7): la caída en \(R\) está en fase con la corriente, la de \(L\) adelantada 90° y la de \(C\) atrasada 90°. Las dos últimas apuntan en sentidos opuestos y se restan. El resultado es un triángulo rectángulo:

\[
\boxed{Z = \sqrt{R^2 + (X_L - X_C)^2}}, \qquad \tan\varphi = \frac{X_L - X_C}{R}, \qquad I_{\text{rms}} = \frac{V_{\text{rms}}}{Z}
\]

En notación compleja es simplemente \(Z = R + j(X_L - X_C)\), y la ley de Ohm \(\mathbf{I} = \frac{\mathbf{V}}{Z}\) se hace dividiendo complejos en polar, como en el Taller 7 de Matemáticas Base.

![Triángulo de impedancias y fasores de tensión en un circuito RLC serie: Z = √(R² + (XL - XC)²) y ángulo φ](/content/figures/eng-editorial/em-m7-triangulo-impedancia-rlc.svg)

#### Ejemplos

- Si \(X_L > X_C\), el circuito es **inductivo**: la corriente se atrasa.
- Si \(X_C > X_L\), es **capacitivo**: la corriente se adelanta.

#### Comprueba que funciona

\(R = 3\ \Omega\), \(X_L = 8\ \Omega\), \(X_C = 4\ \Omega\). ¿Impedancia y ángulo?

<details>
<summary>Ver solución</summary>

\(Z = \sqrt{9 + 16} = 5\ \Omega\), \(\varphi = \arctan\frac{4}{3} \approx 53{,}1°\) (inductivo).

</details>

### Tema 3: Potencia, factor de potencia y resonancia · Aplicación · 45 min

#### Explicación

> 📖 Serway 11.6 y 11.7 (PDF 331–337). Estudia los **Ejemplos 33.5** (potencia promedio) y **33.6** (RLC resonante).

**Potencia promedio:** solo la resistencia consume; bobinas y capacitores toman y devuelven energía en cada ciclo.

\[
\boxed{P_{\text{prom}} = I_{\text{rms}}V_{\text{rms}}\cos\varphi = I_{\text{rms}}^2R}
\]

\(\cos\varphi\) es el **factor de potencia** (demostrado en el Taller 8 de Matemáticas Base). Las industrias con muchos motores (inductivos) instalan bancos de capacitores para acercarlo a 1 y dejar de pagar recargos.

**Resonancia:** cuando \(X_L = X_C\) se cancelan, la impedancia es mínima (\(Z = R\)) y la corriente máxima:

\[
\boxed{\omega_0 = \frac{1}{\sqrt{LC}}}
\]

![Curva de resonancia de corriente I_rms frente a frecuencia ω en un circuito RLC serie para dos valores de resistencia R](/content/figures/eng-editorial/em-m7-resonancia-factor-potencia.svg)

#### Ejemplos

Es la misma frecuencia de oscilación del LC del Capítulo 6. Así sintoniza una radio: gira un capacitor variable hasta que la frecuencia de resonancia coincida con la de la emisora.

#### Comprueba que funciona

¿Cuánto vale el factor de potencia en resonancia?

<details>
<summary>Ver solución</summary>

\(\varphi = 0\), así que \(\cos\varphi = 1\): toda la potencia aparente es útil.

</details>

### Tema 4: El transformador y la transmisión de energía · Aplicación · 30 min

#### Explicación

> 📖 Serway 11.8 y 11.9 (PDF 335–341). Estudia el **Ejemplo 33.7** (la economía de la potencia de CA).

**El transformador** son dos bobinas sobre un mismo núcleo de hierro: la corriente alterna del primario produce un flujo variable que induce tensión en el secundario (Faraday e inductancia mutua). Como ambas ven el mismo flujo:

\[
\boxed{\frac{V_2}{V_1} = \frac{N_2}{N_1}}, \qquad V_1I_1 = V_2I_2 \ \text{(ideal)}
\]

Si baja la tensión, sube la corriente en la misma proporción: la potencia se conserva.

**Por qué la red es alterna:** solo con CA funciona el transformador, que permite subir a cientos de kilovoltios para transportar con poca corriente (pérdidas \(I^2R\) mínimas) y bajar a 120 V en tu casa.

![Transformador ideal con núcleo ferromagnético de N1 a N2 espiras y reducción de pérdidas I²R en líneas de alta tensión](/content/figures/eng-editorial/em-m7-transformador-transmision.svg)

#### Ejemplos

**Rectificadores y filtros (Serway 11.9):** un diodo deja pasar la corriente en un solo sentido y convierte la alterna en pulsos; un capacitor grande los «rellena». Así es cualquier fuente de alimentación, y lo estudiarás a fondo en Electrónica I.

#### Comprueba que funciona

Un transformador de 120 V a 12 V tiene 1000 vueltas en el primario. ¿Cuántas en el secundario?

<details>
<summary>Ver solución</summary>

\(N_2 = 1000\cdot\frac{12}{120} = 100\) vueltas.

</details>

### Tema 5: Ecuaciones de Maxwell y ondas electromagnéticas · Aplicación · 45 min

#### Explicación

> 📖 Serway capítulo 12 (PDF 350–377). Estudia los **Ejemplos 34.1** (corriente de desplazamiento) y **34.2** (una onda electromagnética).

**La pieza que faltaba (Serway 12.1).** Maxwell notó que la ley de Ampère fallaba en un capacitor que se carga: entre las placas no circula corriente, pero el campo eléctrico cambia. Añadió una **corriente de desplazamiento**: un campo eléctrico que cambia produce campo magnético, igual que una corriente.

**Las cuatro ecuaciones de Maxwell, en palabras:**

1. **Gauss:** las cargas producen campo eléctrico (Capítulo 1).
2. **Gauss magnético:** no hay cargas magnéticas sueltas (Capítulo 5).
3. **Faraday:** un campo magnético que cambia produce campo eléctrico (Capítulo 6).
4. **Ampère-Maxwell:** una corriente, **o un campo eléctrico que cambia**, producen campo magnético.

**La consecuencia:** las ecuaciones 3 y 4 juntas permiten que un campo eléctrico variable cree uno magnético variable, que crea uno eléctrico… y así se sostienen solos, sin cargas, viajando por el espacio. Maxwell calculó su velocidad:

\[
c = \frac{1}{\sqrt{\mu_0\varepsilon_0}} \approx 3{,}00\times 10^{8}\ \text{m/s}
\]

Coincidía con la velocidad de la luz medida: **la luz es una onda electromagnética**. Fue una de las mayores unificaciones de la física.

**Relaciones útiles:** \(c = \lambda f\) y \(E = cB\) en cada punto de la onda. Las antenas (Serway 12.6) se diseñan con tamaños del orden de \(\frac{\lambda}{4}\) o \(\frac{\lambda}{2}\).

![Onda electromagnética transversal con campos E y B perpendiculares entre sí y a la dirección de propagación c](/content/figures/eng-editorial/em-m7-maxwell-onda-em.svg)

#### Ejemplos

**El espectro (Serway 12.7):** radio, microondas, infrarrojo, luz visible, ultravioleta, rayos X y gamma son la misma onda con distinta frecuencia.

#### Comprueba que funciona

¿Qué longitud de onda tiene una emisora FM de 100 MHz?

<details>
<summary>Ver solución</summary>

\(\lambda = \frac{3\times 10^{8}}{10^{8}} = 3\ \text{m}\). Una antena de \(\frac{\lambda}{4}\) mide 75 cm: por eso las antenas de radio de los carros tienen ese tamaño.

</details>

### Tema 6: El vector de Poynting: hacia dónde viaja la energía · Experto · 35 min

#### Explicación

**Para qué sirve:** dice cuánta potencia transporta una onda: antenas, radiación solar y enlaces inalámbricos.

**Definición.**

\[
\mathbf{S} = \frac{1}{\mu_0}\,\mathbf{E}\times\mathbf{B}
\]

Se mide en \(\text{W/m}^2\) y apunta hacia donde va la energía. En una onda plana, \(B = E/c\), y el promedio (intensidad) es:

\[
I = \frac{E_0^2}{2\mu_0 c}
\]

![Vector de Poynting S = (E × B)/μ0 indicando la dirección y densidad de flujo de potencia electromagnética en W/m²](/content/figures/eng-editorial/em-m7-vector-poynting.svg)

#### Ejemplos

**Ejemplo resuelto.** La luz del Sol llega con unos \(1361\ \text{W/m}^2\) fuera de la atmósfera.

1. \(E_0 = \sqrt{2\mu_0 c I}\), con \(\mu_0 c \approx 376{,}7\ \Omega\).
2. \(E_0 = \sqrt{2\cdot 376{,}7\cdot 1361} \approx 1013\ \text{V/m}\).

**Fuente puntual.** La potencia se reparte en una esfera: \(I = P/(4\pi r^2)\). Al doble de distancia, la cuarta parte.

> **Error común:** usar \(E_0\) sin el \(\tfrac12\). El promedio de \(\cos^2\) es un medio.

#### Comprueba que funciona

Una antena emite 100 W en todas direcciones. ¿Intensidad a 10 m?

<details>
<summary>Ver solución</summary>

\(I = 100/(4\pi\cdot 100) \approx 0{,}0796\ \text{W/m}^2\).

</details>

## Taller 7: Un RLC en la red, un transformador y longitudes de onda

> **Qué vas a resolver:** un RLC en serie (\(R = 30\ \Omega\), \(L = 0{,}2\ \text{H}\), \(C = 50\ \mu\text{F}\)) conectado a 120 V / 60 Hz, tipo Ejemplos 33.4 y 33.5: reactancias, impedancia, corriente, desfase, potencia y frecuencia de resonancia. Después, un transformador y tres longitudes de onda.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy (números complejos). Las salidas son reales.

[Laboratorio interactivo: fasores del RLC en serie (Pestaña 8)](/visuals/temas/ingenieria/fisica-em-lab.html#rlc)

### Paso 1. Reactancias (a mano)

\(\omega = 2\pi\cdot 60 \approx 377\ \text{rad/s}\):

\[
X_L = 377\cdot 0{,}2 \approx 75{,}4\ \Omega, \qquad X_C = \frac{1}{377\cdot 50\times 10^{-6}} \approx 53{,}1\ \Omega
\]

### Paso 2. Impedancia y desfase (a mano)

\[
Z = \sqrt{30^2 + (75{,}4 - 53{,}1)^2} = \sqrt{900 + 497} \approx 37{,}4\ \Omega, \qquad \varphi = \arctan\frac{22{,}3}{30} \approx 36{,}7°
\]

\(X_L > X_C\): el circuito es inductivo y la corriente va atrasada 36,7°.

### Paso 3. Corriente y potencia (a mano)

\(I_{\text{rms}} = \frac{120}{37{,}4} \approx 3{,}21\ \text{A}\). \(P = I^2R = 3{,}21^2\cdot 30 \approx 309\ \text{W}\). Factor de potencia \(\cos 36{,}7° \approx 0{,}80\): de los \(120\cdot 3{,}21 \approx 385\ \text{VA}\) que entrega la red, 309 W se usan.

### Paso 4. Resonancia (a mano)

\(f_0 = \frac{1}{2\pi\sqrt{0{,}2\cdot 50\times 10^{-6}}} \approx 50{,}3\ \text{Hz}\). Si la red fuera de 50 Hz (Europa), este circuito estaría casi en resonancia y tomaría casi \(\frac{120}{30} = 4\ \text{A}\).

### Paso 5. Comprueba con Python

**Archivo:** `taller7.py`

```python
import numpy as np

R, L, C, Vrms, f = 30.0, 0.2, 50e-6, 120.0, 60.0
w = 2 * np.pi * f
XL, XC = w * L, 1 / (w * C)
Z = R + 1j * (XL - XC)
I = Vrms / Z
print(f"XL = {XL:.2f} Ω   XC = {XC:.2f} Ω")
print(f"Z = {abs(Z):.2f} Ω ∠ {np.degrees(np.angle(Z)):.2f}°")
print(f"I = {abs(I):.3f} A ∠ {np.degrees(np.angle(I)):.2f}°")
print(f"P = I² R = {abs(I)**2 * R:.1f} W   factor de potencia = {np.cos(np.angle(Z)):.3f}")
print(f"resonancia: f0 = {1 / (2 * np.pi * np.sqrt(L * C)):.2f} Hz -> allí I = {Vrms / R:.1f} A")

N1, V1, V2 = 1000, 120.0, 12.0
print(f"transformador {V1:.0f} V -> {V2:.0f} V con N1 = {N1}: N2 = {N1 * V2 / V1:.0f}; si I2 = 2 A, I1 = {2 * V2 / V1:.2f} A")

c = 3.0e8
for nombre, fr in [("red eléctrica", 60), ("FM", 100e6), ("Wi-Fi", 2.4e9)]:
    print(f"{nombre:>13}: λ = c/f = {c / fr:.4g} m")
```

```bash
python3 taller7.py
```

**Salida real:**
```text
XL = 75.40 Ω   XC = 53.05 Ω
Z = 37.41 Ω ∠ 36.68°
I = 3.208 A ∠ -36.68°
P = I² R = 308.7 W   factor de potencia = 0.802
resonancia: f0 = 50.33 Hz -> allí I = 4.0 A
transformador 120 V -> 12 V con N1 = 1000: N2 = 100; si I2 = 2 A, I1 = 0.20 A
red eléctrica: λ = c/f = 5e+06 m
           FM: λ = c/f = 3 m
        Wi-Fi: λ = c/f = 0.125 m
```

Con NumPy la impedancia es simplemente el complejo `R + 1j*(XL - XC)` y la corriente, `V / Z`: el ángulo sale solo, igual que en el Taller 7 de Matemáticas Base. La onda de 60 Hz mide 5000 km: por eso la red eléctrica no «irradia» (los cables son mucho más cortos que \(\lambda\)), mientras que una antena de Wi-Fi mide unos centímetros.

### El resultado en una gráfica

![La corriente del RLC tiene un pico en 50,3 hercios, más agudo con menos resistencia](./figures/m7-resonancia.png)

El pico está en 50,3 Hz, donde la bobina y el capacitor se cancelan. Con menos resistencia es más alto y más angosto: así una radio escoge **una** emisora.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(Z = 158{,}5\ \Omega\) | Sumaste \(R + X_L + X_C\) | Es \(\sqrt{R^2 + (X_L - X_C)^2}\). |
| \(X_L = 12\ \Omega\) | Usaste \(f\) en vez de \(\omega\) | \(X_L = 2\pi fL\). |
| Corriente adelantada | Invertiste \(X_L - X_C\) | Con \(X_L > X_C\) el circuito es inductivo: corriente atrasada. |
| \(P = 385\ \text{W}\) | Olvidaste el factor de potencia | \(P = VI\cos\varphi\), o \(I^2R\). |

### Retos para afianzar

1. ¿Qué capacitor habría que poner para que el circuito resuene justo a 60 Hz? ¿Cuánta corriente tomaría?
2. Calcula la tensión eficaz en el capacitor (\(I X_C\)). ¿Puede ser mayor que la de la red? ¿Por qué no viola nada?
3. ¿Qué largo tendría una antena de \(\frac{\lambda}{4}\) para el Wi-Fi de 2,4 GHz?

<details>
<summary>Ver las respuestas</summary>

1. \(C = \frac{1}{\omega^2L} = \frac{1}{377^2\cdot0{,}2} = 35{,}2\ \mu\text{F}\). Las reactancias se cancelan, queda solo \(R\), y toma \(\frac{120}{30} = 4\) A.
2. \(3{,}208\cdot53{,}05 = 170\) V: sí, **más** que los 120 de la red. La bobina tiene 242 V en sentido opuesto, y se restan: \(\sqrt{96{,}2^2+(242-170)^2} = 120\) V. Al sumar como fasores, todo cuadra. En la práctica obliga a comprar un capacitor de más tensión.
3. \(\frac{\lambda}{4} = \frac{0{,}125}{4} = 3{,}1\) cm. Es el largo de la varilla que hay dentro de las antenas de un router.

</details>

## Problemas de tu libro

Capítulo 11 (PDF 33): desde la **página 343 del PDF**. Capítulo 12 (PDF 34): desde la **370**. Respuestas de los impares desde la **378**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 33.2 Resistores en CA | 1–4 | 1, 3 |
| 33.3 Inductores en CA | 5–12 | 5, 7, 9 |
| 33.5 RLC en serie | 13–16 | 13, 15 |
| 33.4 Capacitores en CA | 17–33 | 17, 19, 21 |
| 33.6 Potencia en CA | 34–35 | 35 |
| 33.7 Resonancia | 36–47 | 37, 39, 41 |
| 33.8 El transformador | 48 | 48 |
| 33.9 Rectificadores y filtros | 49–56 | 49, 51 |
| 34.1 Corriente de desplazamiento | 1–3 | 1, 3 |
| 34.2–34.3 Maxwell y ondas planas | 4–19 | 5, 7, 11 |
| 34.4 Energía de las ondas | 20–27 | 21, 23 |
| 34.5 Presión de radiación | 28–43 | 29 |
| 34.7 El espectro | 45–53 | 45, 47 |

¡Terminaste Serway! Con este curso tienes la base física de Circuitos I y II, Electrónica, Máquinas Eléctricas y Señales.

## Autoevaluación del capítulo

```practica
id: em-onda
pregunta: Una onda electromagnética de \(\lambda=3\ \text{m}\) en el vacío (\(c=3\times10^8\)): \(f=c/\lambda\). ¿Frecuencia (en \(10^8\ \text{Hz}\), escribe 1)?
respuesta: 1
unidad: 
tolerancia: 2%
pista: \(f=c/\lambda\).
solucion: \(3\times10^8/3=1\times10^8\ \text{Hz}\).
paso: \(3\times10^8/3=1\times10^8\ \text{Hz}\).
paso: Resultado comprobado: 1.
```

```practica
id: em-xl
pregunta: Reactancia inductiva \(X_L=\omega L\) con \(\omega=377\) y \(L=0{,}1\ \text{H}\). ¿Cuánto (Ω)?
respuesta: 37.7
unidad: Ω
tolerancia: 1%
pista: \(X_L=\omega L\).
solucion: \(377\cdot0{,}1=37{,}7\ \Omega\).
paso: \(377\cdot0{,}1=37{,}7\ \Omega\).
paso: Resultado comprobado: 37.7.
```
