# Módulo 7: Trigonometría, senoides y complejos en forma polar

La corriente de tu casa es una senoide: sube y baja 60 veces por segundo. Para describirla necesitas ángulos en radianes, seno y coseno; para **calcular** con ella, los números complejos en forma polar y la fórmula de Euler, que unen todo lo del curso.

Junto con los dos capítulos siguientes (identidades y geometría analítica) te deja listo para Circuitos II (corriente alterna) y para Control. Cierra con el **Taller 7**: analizar la red de 120 V / 60 Hz como fasor y calcular la potencia real de una carga.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulos 8, 9 y 10 (PDF 372–422 y 479–492).

**Vienes de:** [Módulo 6: Funciones: rectas, exponenciales, logaritmos y decibeles](/curso/matematicas-base/6).

**Sigues con:** [Módulo 8: Identidades trigonométricas](/curso/matematicas-base/8).

## Aprende construyendo

### Tema 1: Ángulos en radianes, Pitágoras y el círculo unitario · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 8.1 y 9.1 (PDF 372–380 y 406–412). Estudia los **Ejemplos 8.1.4** (grados ↔ radianes), **8.1.6** (longitud de arco) y **9.1.1–9.1.2** (círculo unitario y periodicidad).

**Para qué sirve:** en ingeniería los ángulos se miden casi siempre en **radianes**, porque así las fórmulas de frecuencia (\(\omega = 2\pi f\)) y de cálculo salen sin factores raros.

**Qué es un radián.** Toma un círculo de radio \(r\) y recorre sobre su borde un arco de longitud \(r\). El ángulo que abre es **1 radián** (≈ 57,3°). Como la circunferencia completa mide \(2\pi r\), una vuelta son \(2\pi\) radianes:

\[
360° = 2\pi\ \text{rad}, \qquad 180° = \pi\ \text{rad}, \qquad \text{rad} = \text{grados}\cdot\frac{\pi}{180}
\]

Ejemplos: \(90° = \frac{\pi}{2}\), \(45° = \frac{\pi}{4} \approx 0{,}785\), \(\frac{\pi}{6} = 30°\).

**Pitágoras.** En un triángulo rectángulo, \(c^2 = a^2 + b^2\) (\(c\) es la hipotenusa, el lado opuesto al ángulo recto). Lo usarás para calcular el tamaño de un número complejo o de una impedancia: \(|3 + 4j| = \sqrt{9 + 16} = 5\).

![Triángulo rectángulo y razones trigonométricas](/content/figures/matematicas-base/m08-triangulos.svg)

**El círculo unitario** (radio 1, centro en el origen) es donde la trigonometría se vuelve visual: el punto que está a un ángulo \(\theta\) tiene coordenadas \((\cos\theta, \operatorname{sen}\theta)\).

#### Ejemplos

> **Error común:** dejar la calculadora en modo grados (DEG) cuando la fórmula usa radianes. \(\operatorname{sen}(\pi) = 0\) en RAD, pero en DEG daría \(\operatorname{sen}(3{,}14°) \approx 0{,}055\). Revísalo siempre antes de un examen.

#### Comprueba que funciona

Convierte \(120°\) a radianes y \(\frac{3\pi}{2}\) a grados.

<details>
<summary>Ver solución</summary>

\(120\cdot\frac{\pi}{180} = \frac{2\pi}{3} \approx 2{,}094\). \(\frac{3\pi}{2}\cdot\frac{180}{\pi} = 270°\).

</details>

### Tema 2: Seno, coseno y tangente · Fundamentos · 40 min

#### Explicación

![Círculo unitario con seno, coseno e identidad pitagórica](/content/figures/math-editorial/mb-circulo-trigonometrico.svg)

Observa que `cos(theta)` es la proyección horizontal y `sen(theta)` la vertical sobre el círculo de radio 1.

> 📖 Zill & Dewar 8.2 a 8.4 (PDF 381–401). Estudia los **Ejemplos 8.2.1–8.2.4**, **8.3.2** (valores exactos) y **8.4.6–8.4.7** (ángulo de referencia).

**Para qué sirve:** descomponer una magnitud en dos componentes perpendiculares: una fuerza en horizontal y vertical, o una impedancia en su parte resistiva y su parte reactiva.

**En el triángulo rectángulo**, para un ángulo \(\theta\):

\[
\operatorname{sen}\theta = \frac{\text{opuesto}}{\text{hipotenusa}}, \qquad
\cos\theta = \frac{\text{adyacente}}{\text{hipotenusa}}, \qquad
\tan\theta = \frac{\text{opuesto}}{\text{adyacente}}
\]

**En el círculo unitario** la definición se extiende a cualquier ángulo (incluso mayores de 90° o negativos): \(\cos\theta\) es la coordenada horizontal y \(\operatorname{sen}\theta\) la vertical. De Pitágoras sale la identidad más usada:

\[
\boxed{\operatorname{sen}^2\theta + \cos^2\theta = 1}
\]

**Valores que conviene saber sin calculadora:**

| \(\theta\) | 0 | \(\frac{\pi}{6}\) (30°) | \(\frac{\pi}{4}\) (45°) | \(\frac{\pi}{3}\) (60°) | \(\frac{\pi}{2}\) (90°) |
|---|---|---|---|---|---|
| \(\operatorname{sen}\) | 0 | \(\frac{1}{2}\) | \(\frac{\sqrt{2}}{2} \approx 0{,}707\) | \(\frac{\sqrt{3}}{2} \approx 0{,}866\) | 1 |
| \(\cos\) | 1 | \(\frac{\sqrt{3}}{2}\) | \(\frac{\sqrt{2}}{2}\) | \(\frac{1}{2}\) | 0 |

**El ángulo a partir de los lados: arcotangente.** Si un complejo es \(a + jb\), su ángulo es \(\theta = \arctan\frac{b}{a}\) (con cuidado del cuadrante, ver Tema 4). Para \(3 + 4j\): \(\arctan\frac{4}{3} \approx 53{,}13°\).

#### Ejemplos

> **Error común:** usar \(\arctan\frac{b}{a}\) sin mirar el cuadrante. \(-1 + j\) y \(1 - j\) dan la misma división (\(-1\)), pero el primero está a \(135°\) y el segundo a \(-45°\). Dibuja siempre el punto.

#### Comprueba que funciona

Un triángulo tiene catetos 6 y 8. Halla la hipotenusa y el ángulo opuesto al cateto 8.

<details>
<summary>Ver solución</summary>

\(\sqrt{36 + 64} = 10\). \(\theta = \arctan\frac{8}{6} \approx 53{,}13°\). (Es el mismo triángulo 3-4-5 escalado por 2).

</details>

### Tema 3: Senoides: amplitud, frecuencia y fase · Aplicación · 45 min

#### Explicación

> 📖 Zill & Dewar 9.2 (PDF 413–422) y 10.5 (PDF 479–483). Estudia los **Ejemplos 9.2.4–9.2.7** (desfase), **9.2.8** (corriente alterna) y **10.5.1** (sumar un seno y un coseno).

**Para qué sirve:** toda señal de corriente alterna, toda vibración y, por Fourier, cualquier señal periódica, se construyen con senoides.

![Una senoide es la sombra de un punto que gira en el círculo](/content/figures/matematicas-base/m09-senoides-circulo.svg)

**La idea clave del dibujo:** un punto que gira en el círculo a velocidad constante, visto de lado, sube y baja dibujando una senoide. Por eso una senoide se describe con los datos del giro:

\[
\boxed{v(t) = A\,\operatorname{sen}(\omega t + \varphi)}
\]

| Símbolo | Nombre | Significado |
|---|---|---|
| \(A\) | amplitud | valor máximo (radio del giro) |
| \(\omega\) | frecuencia angular (rad/s) | velocidad del giro: \(\omega = 2\pi f\) |
| \(f\) | frecuencia (Hz) | vueltas por segundo |
| \(T = \frac{1}{f}\) | periodo (s) | tiempo de una vuelta |
| \(\varphi\) | fase | ángulo de partida en \(t = 0\) |

#### Ejemplos

**Ejemplo.** \(v(t) = 10\operatorname{sen}(100\pi t)\): amplitud 10, \(\omega = 100\pi\), así que \(f = \frac{100\pi}{2\pi} = 50\ \text{Hz}\) y \(T = 20\ \text{ms}\).

**Fase y desfase.** Dos senoides de la misma frecuencia pueden estar «corridas»: \(\operatorname{sen}(\omega t - 90°)\) va un cuarto de periodo **detrás** de \(\operatorname{sen}(\omega t)\). Ese retraso en tiempo es \(\Delta t = \frac{\varphi}{360°}T\).

> **Error común:** confundir \(f\) con \(\omega\). Con \(f = 60\ \text{Hz}\), \(\omega = 2\pi\cdot 60 \approx 377\ \text{rad/s}\), no 60.

#### Comprueba que funciona

Para \(i(t) = 5\operatorname{sen}(2000\pi t + 30°)\), halla \(f\), \(T\) y cuánto tiempo va adelantada respecto a una que empiece en 0°.

<details>
<summary>Ver solución</summary>

\(f = \frac{2000\pi}{2\pi} = 1000\ \text{Hz}\); \(T = 1\ \text{ms}\); adelanto \(\frac{30}{360}\cdot 1\ \text{ms} \approx 0{,}083\ \text{ms}\).

</details>

### Tema 4: Complejos en forma polar y la fórmula de Euler · Aplicación · 55 min

#### Explicación

> 📖 Zill & Dewar 10.6 y 10.7 (PDF 483–492). Estudia los **Ejemplos 10.6.2–10.6.6** (forma trigonométrica, producto y cociente) y **10.7.1–10.7.2** (De Moivre y raíces). Zill llama «forma trigonométrica» a lo que aquí llamamos forma polar; la fórmula de Euler no está en el libro.

**Para qué sirve:** multiplicar y dividir complejos (impedancias, ganancias) es muy fácil en forma polar. Y la fórmula de Euler conecta exponenciales, senos y complejos: es la base de los **fasores** en alterna y de la transformada de Laplace en Control.

**Forma polar.** En vez de dar las coordenadas \((a, b)\), das la **distancia** al origen (módulo \(r\)) y el **ángulo** (\(\theta\)):

\[
z = a + jb = r\angle\theta, \qquad r = \sqrt{a^2 + b^2}, \qquad a = r\cos\theta,\quad b = r\operatorname{sen}\theta
\]

![Un complejo en forma rectangular y polar](/content/figures/matematicas-base/m10-ex-complejos.svg)

**Conversión del ángulo según el cuadrante.** Dibuja el punto y ajusta: \(1 + j = \sqrt{2}\angle 45°\); \(-1 + j = \sqrt{2}\angle 135°\) (segundo cuadrante: \(180° - 45°\)); \(3 - 4j = 5\angle -53{,}13°\).

**Lo que hace tan útil la forma polar:**

\[
\boxed{(r_1\angle\theta_1)(r_2\angle\theta_2) = r_1 r_2\angle(\theta_1 + \theta_2), \qquad \frac{r_1\angle\theta_1}{r_2\angle\theta_2} = \frac{r_1}{r_2}\angle(\theta_1 - \theta_2)}
\]

Ejemplo: \((2\angle 30°)(3\angle 45°) = 6\angle 75°\); \(\frac{2\angle 30°}{3\angle 45°} = 0{,}667\angle -15°\). Compáralo con multiplicar en forma rectangular: mucho más corto.

**Fórmula de Euler: por qué funciona la regla anterior.**

\[
\boxed{e^{j\theta} = \cos\theta + j\operatorname{sen}\theta}
\]

Así, \(r\angle\theta = r\,e^{j\theta}\). Ahora la regla del producto es la ley de exponentes del Capítulo 1: \(e^{j\theta_1}e^{j\theta_2} = e^{j(\theta_1 + \theta_2)}\): los ángulos se suman porque son exponentes. Y con \(\theta = \pi\) aparece la identidad \(e^{j\pi} = -1\): girar media vuelta es cambiar de signo.

**Conexión con el Capítulo 5:** una raíz \(s = -1 + 2j\) produce una respuesta \(e^{st} = e^{-t}e^{2jt}\). La parte \(e^{-t}\) **apaga** y la parte \(e^{2jt}\) **gira** (oscila a 2 rad/s). Eso es exactamente lo que dijimos de los polos complejos.

#### Ejemplos

```animacion
fasores-simulador
```

> **Error común:** sumar complejos en forma polar sumando módulos y ángulos. \(1\angle 0° + 1\angle 90° \neq 2\angle 90°\): es \(1 + j = 1{,}414\angle 45°\). Para **sumar**, pasa a rectangular; para **multiplicar o dividir**, a polar.

#### Comprueba que funciona

Pasa \(2\angle 30°\) a rectangular.

<details>
<summary>Ver solución</summary>

\(a = 2\cos 30° = 2\cdot 0{,}866 = 1{,}732\); \(b = 2\operatorname{sen}30° = 2\cdot 0{,}5 = 1\). Resultado: \(\mathbf{1{,}732 + j}\).

</details>

## Taller 7: La red de 120 V / 60 Hz como fasor

> **Qué vas a resolver:** describir la tensión del enchufe como senoide, representarla como fasor, calcular la corriente que toma una carga \(Z = 3 + 4j\ \Omega\), su retraso en milisegundos y la potencia que realmente consume. Es un ejercicio completo de Circuitos II hecho solo con este curso.
> **Tiempo:** 60–75 min · **Material:** cuaderno y calculadora científica en modo **grados** para este taller. Todos los resultados fueron verificados.

[Laboratorio interactivo: el fasor que gira y su senoide (Pestaña 8)](/visuals/temas/ingenieria/matematicas-base-lab.html#fasor)

### Paso 0. Lo que significa «120 V, 60 Hz»

\(120\ \text{V}\) es el valor **eficaz** (rms): el que produce el mismo calor que 120 V de continua. El pico es mayor: \(V_p = V_{\text{rms}}\sqrt{2}\) (Ejercicio 5 del Capítulo 1).

### Paso 1. Escribe la senoide

1. Pico: \(V_p = 120\sqrt{2} \approx 169{,}7\ \text{V}\).
2. Frecuencia angular: \(\omega = 2\pi\cdot 60 \approx 377\ \text{rad/s}\).
3. Periodo: \(T = \frac{1}{60} \approx 16{,}67\ \text{ms}\).

\[
v(t) = 169{,}7\,\operatorname{sen}(377\,t)\ \text{V}
\]

### Paso 2. Evalúa en un instante

¿Cuánto vale en \(t = 2\ \text{ms}\)? El argumento \(377\cdot 0{,}002 \approx 0{,}754\) está en **radianes** (para este paso, calculadora en RAD):

\[
v(0{,}002) = 169{,}7\,\operatorname{sen}(0{,}754) \approx 169{,}7\cdot 0{,}685 \approx \mathbf{116{,}2\ V}
\]

Tiene sentido: el pico llega en \(\frac{T}{4} \approx 4{,}17\ \text{ms}\), así que a los 2 ms va subiendo y aún no lo alcanza.

### Paso 3. El fasor y la impedancia en polar

Un **fasor** guarda solo lo que importa de una senoide de frecuencia conocida: su tamaño (rms) y su ángulo. La tensión es \(\mathbf{V} = 120\angle 0°\ \text{V}\).

La carga es \(Z = 3 + 4j\ \Omega\) (una resistencia de 3 Ω con una bobina). En polar:

\[
|Z| = \sqrt{3^2 + 4^2} = 5, \qquad \theta_Z = \arctan\frac{4}{3} \approx 53{,}13° \;\Rightarrow\; Z = 5\angle 53{,}13°\ \Omega
\]

### Paso 4. Ley de Ohm con fasores

\[
\mathbf{I} = \frac{\mathbf{V}}{Z} = \frac{120\angle 0°}{5\angle 53{,}13°} = \frac{120}{5}\angle(0° - 53{,}13°) = \mathbf{24\angle -53{,}13°\ A}
\]

Una división de complejos en una línea, gracias a la forma polar. **Comprobación en rectangular** (como el Paso 6 del Taller 5): \(\frac{120}{3 + 4j} = \frac{120(3 - 4j)}{25} = 14{,}4 - 19{,}2j\), cuyo módulo es \(\sqrt{14{,}4^2 + 19{,}2^2} = 24\). ✓

### Paso 5. Lee el ángulo como retraso en el tiempo

La corriente tiene ángulo \(-53{,}13°\): va **detrás** de la tensión.

\[
\Delta t = \frac{53{,}13°}{360°}\cdot 16{,}67\ \text{ms} \approx \mathbf{2{,}46\ ms}
\]

Su pico es \(24\sqrt{2} \approx 33{,}9\ \text{A}\), y como senoide: \(i(t) = 33{,}9\,\operatorname{sen}(377\,t - 53{,}13°)\ \text{A}\).

### Paso 6. La potencia que se consume de verdad

Solo la resistencia consume energía; la bobina la toma y la devuelve en cada ciclo. La potencia real es:

\[
P = V_{\text{rms}}\,I_{\text{rms}}\cos\theta = 120\cdot 24\cdot\cos 53{,}13° = 2880\cdot 0{,}6 = \mathbf{1728\ W}
\]

**Comprobación por otro camino:** la potencia en la resistencia es \(I^2R = 24^2\cdot 3 = 576\cdot 3 = 1728\ \text{W}\). ✓

El factor \(\cos\theta = 0{,}6\) se llama **factor de potencia**. La empresa eléctrica entrega \(120\cdot 24 = 2880\ \text{VA}\), pero solo 1728 W hacen trabajo útil. Por eso las industrias instalan condensadores: para llevar \(\theta\) hacia 0 y el factor de potencia hacia 1.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| En el Paso 2 te da \(2{,}23\ \text{V}\) | Calculadora en grados con un argumento en radianes | \(377t\) está en radianes: cambia a RAD para ese paso. |
| \(\omega = 60\) | Confundiste \(f\) con \(\omega\) | \(\omega = 2\pi f\). |
| \(\theta_Z = 36{,}87°\) | Hiciste \(\arctan\frac{3}{4}\) | El ángulo es \(\arctan\frac{\text{imaginaria}}{\text{real}} = \arctan\frac{4}{3}\). |
| \(\mathbf{I} = 24\angle 53{,}13°\) | Sumaste los ángulos al dividir | En la división se **restan**: \(0° - 53{,}13°\). |
| \(P = 2880\ \text{W}\) | Olvidaste el factor de potencia | Multiplica por \(\cos\theta\); compruébalo con \(I^2R\). |

### Retos para afianzar

1. Repite el taller con \(Z = 4 - 3j\ \Omega\) (resistencia con condensador). ¿La corriente va adelantada o retrasada? ¿Cuál es el factor de potencia?
2. Calcula \(Z_1 Z_2\) con \(Z_1 = 5\angle 53{,}13°\) y \(Z_2 = 2\angle -20°\) en polar, y comprueba pasándolos a rectangular.
3. Usa la fórmula de Euler para demostrar que \(e^{j\pi/2} = j\). ¿Qué significa en términos de giro?

<details>
<summary>Ver las respuestas</summary>

1. \(\lvert Z\rvert = 5\ \Omega\) y \(\theta_Z = \arctan\frac{-3}{4} = -36{,}87^\circ\). Al dividir, el ángulo cambia de signo: la corriente va **adelantada** \(36{,}87^\circ\). Factor de potencia: \(\cos36{,}87^\circ = 0{,}8\).
2. Se multiplican los tamaños y se suman los ángulos: \(10\angle33{,}13^\circ\). En rectangular: \((3+4j)(1{,}879-0{,}684j) = 8{,}374+5{,}465j\), que vuelve a dar \(10\angle33{,}13^\circ\). ✓
3. \(e^{j\pi/2} = \cos90^\circ+j\operatorname{sen}90^\circ = 0+j\cdot1 = j\). Multiplicar por \(j\) es girar un cuarto de vuelta.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Convierte \(45°\), \(60°\) y \(270°\) a radianes.

<details>
<summary>Ver solución paso a paso</summary>

Multiplica por \(\frac{\pi}{180}\): \(\mathbf{\frac{\pi}{4}}\), \(\mathbf{\frac{\pi}{3}}\), \(\mathbf{\frac{3\pi}{2}}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Sin calculadora, calcula \(\operatorname{sen}\frac{\pi}{6} + \cos\frac{\pi}{3}\).

<details>
<summary>Ver solución paso a paso</summary>

\(\frac{1}{2} + \frac{1}{2} = \mathbf{1}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Pasa \(6 + 8j\) y \(-1 + j\) a forma polar.

<details>
<summary>Ver solución paso a paso</summary>

1. \(6 + 8j\): \(r = 10\), \(\theta = \arctan\frac{8}{6} \approx 53{,}13°\) (primer cuadrante) → \(\mathbf{10\angle 53{,}13°}\).
2. \(-1 + j\): \(r = \sqrt{2}\); está en el segundo cuadrante, así que \(\theta = 180° - 45° = 135°\) → \(\mathbf{1{,}414\angle 135°}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Calcula \((2\angle 30°)(3\angle 45°)\) y \(\dfrac{2\angle 30°}{3\angle 45°}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Producto: módulos \(2\cdot 3 = 6\), ángulos \(30° + 45° = 75°\) → \(\mathbf{6\angle 75°}\).
2. Cociente: \(\frac{2}{3} \approx 0{,}667\), \(30° - 45° = -15°\) → \(\mathbf{0{,}667\angle -15°}\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Para \(v(t) = 10\operatorname{sen}(100\pi t)\), halla \(f\), \(T\) y el primer instante en que vale 5 V.

<details>
<summary>Ver solución paso a paso</summary>

1. \(f = \frac{100\pi}{2\pi} = 50\ \text{Hz}\), \(T = 20\ \text{ms}\).
2. \(10\operatorname{sen}(100\pi t) = 5 \Rightarrow \operatorname{sen}(100\pi t) = 0{,}5 \Rightarrow 100\pi t = \frac{\pi}{6}\).
3. \(t = \frac{1}{600}\ \text{s} \approx \mathbf{1{,}67\ ms}\).

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «\(1\angle 0° + 1\angle 90° = 2\angle 90°\)».

<details>
<summary>Ver solución paso a paso</summary>

1. La suma no se hace en polar. Pasa a rectangular: \(1 + j\).
2. Vuelve a polar: \(\sqrt{2}\angle 45° \approx \mathbf{1{,}414\angle 45°}\). Dos fasores perpendiculares de 1 suman 1,414, no 2.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 8.1 Ángulos y sus medidas | 379 | 25–40 grados ↔ radianes · 41–52 coterminales | 25–39 impares | 745 |
| 8.2 Trigonometría del triángulo rectángulo | 386 | 1–10 seis funciones · 11–28 identidades y triángulos | 1–27 impares | 746 |
| 8.4 Ángulos generales | 400 | 1–28 por cuadrante · 37–52 valores exactos · 53–64 hallar ángulos | 1–9 y 37–51 impares | 746 |
| 9.1 Funciones circulares | 413 | 1–16 punto en el círculo unitario · 17–30 periodicidad | 1–23 impares | 747 |
| 9.2 Gráficas de seno y coseno | 421 | 25–32 amplitud y periodo · 33–42 con desfase · 45–48 desplazadas | 25–41 impares | 747 |
| 10.5 Movimiento armónico simple | 483 | 1–6 sumar seno y coseno · 7–10 movimiento | 1–9 impares | 751 |
| 10.6 Forma trigonométrica de los complejos | 488 | 1–22 módulo y argumento · 23–42 cambiar de forma · 43–48 producto y cociente | 11–47 impares | 751 |
| 10.7 Potencias y raíces de complejos | 492 | 13–24 De Moivre · 25–36 raíces · 39–42 ecuaciones | 13–41 impares | 751 |

## Autoevaluación del capítulo

```practica
id: sin30
pregunta: ¿Cuánto vale \(\sin 30^\circ\)?
respuesta: 0.5
unidad: 
tolerancia: 1%
pista: Valor notable del círculo unitario.
solucion: \(\sin30^\circ=1/2=0{,}5\).
paso: \(\sin30^\circ=1/2=0{,}5\).
paso: Resultado comprobado: 0.5.
```

```practica
id: polar-mod
pregunta: Un fasor \(3+4j\) en forma polar tiene módulo...
respuesta: 5
unidad: 
tolerancia: 1%
pista: \(\sqrt{a^2+b^2}\).
solucion: \(\sqrt{9+16}=5\).
paso: \(\sqrt{9+16}=5\).
paso: Resultado comprobado: 5.
```

```practica
id: euler
pregunta: Por la fórmula de Euler, \(e^{j\pi}=\cos\pi+j\sin\pi\). ¿Cuál es su parte real?
respuesta: -1
unidad: 
tolerancia: 1%
pista: \(\cos\pi\).
solucion: \(\cos\pi=-1\) (y \(\sin\pi=0\)).
paso: \(\cos\pi=-1\) (y \(\sin\pi=0\)).
paso: Resultado comprobado: -1.
```
