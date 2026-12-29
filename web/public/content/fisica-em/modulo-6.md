# Módulo 6: Inducción electromagnética e inductancia

Un campo magnético que **cambia** produce una tensión. Esa sola idea, la ley de Faraday, explica cómo funcionan los generadores de todas las centrales eléctricas, los transformadores, los cargadores inalámbricos y las cocinas de inducción.

De ella sale también la **bobina**, el componente que se opone a los cambios de corriente, con su ley \(v = L\,\frac{di}{dt}\). Cierra con el **Taller 6**: la tensión de un generador, la fuerza que frena una barra en movimiento, la inductancia de un solenoide y la respuesta de un circuito RL.

> 📖 **Lee en tu libro:** Serway, capítulos 9 y 10 (en el PDF, capítulos 31 y 32), páginas 247–309 del índice (**PDF 255–317**).

**Vienes de:** [Módulo 5: El campo magnético y sus fuentes](/curso/fisica-em/5).

**Sigues con:** [Módulo 7: Circuitos de corriente alterna y ondas electromagnéticas](/curso/fisica-em/7).

## Aprende construyendo

### Tema 1: Ley de Faraday y ley de Lenz · Aplicación · 50 min

#### Explicación

> 📖 Serway 9.1 y 9.3 (PDF 255–267). Estudia el **Ejemplo 31.1** (fem inducida en una bobina).

**Flujo magnético:** igual que el eléctrico (Capítulo 1), mide cuánto campo atraviesa una superficie: \(\Phi_B = BA\cos\theta\). Unidad: weber (Wb = T·m²).

**Ley de Faraday:** cuando el flujo a través de una espira cambia, aparece en ella una fuerza electromotriz:

\[
\boxed{\varepsilon = -N\,\frac{d\Phi_B}{dt}}
\]

**Lo importante es el cambio, no el valor.** Un imán quieto dentro de una bobina no produce nada; moviéndolo, sí. Y el flujo puede cambiar de tres maneras: cambia \(B\), cambia el área, o cambia el ángulo (la espira gira). La tercera es el generador.

**Ley de Lenz (el signo menos):** la corriente inducida circula en el sentido que **se opone al cambio** que la produjo. Si acercas el polo norte de un imán, la espira crea su propio polo norte enfrente para frenarlo. Es la conservación de la energía: si la corriente inducida ayudara al cambio, obtendrías energía de la nada.

**Cómo aplicar Lenz en tres pasos:**
1. ¿El flujo aumenta o disminuye, y hacia dónde apunta?
2. La corriente inducida crea un campo que **se opone** a ese cambio.
3. La regla de la mano derecha (pulgar = campo creado) te da el sentido de la corriente.

![Ley de Faraday y ley de Lenz: un imán acercándose a una espira induce una corriente que crea un campo opuesto al aumento de flujo](/content/figures/eng-editorial/em-m6-faraday-lenz.svg)

#### Ejemplos

> **Error común:** pensar que el campo inducido siempre es opuesto al campo externo. Se opone al **cambio**: si el flujo disminuye, el campo inducido va a **favor** del externo, para sostenerlo.

#### Comprueba que funciona

Una bobina de 50 vueltas ve que el flujo por cada vuelta pasa de 0 a 0,02 Wb en 0,1 s. ¿Fem media?

<details>
<summary>Ver solución</summary>

\(|\varepsilon| = 50\cdot\frac{0{,}02}{0{,}1} = 10\ \text{V}\).

</details>

### Tema 2: Fem de movimiento, generadores y corrientes de Foucault · Aplicación · 45 min

#### Explicación

> 📖 Serway 9.2, 9.5 y 9.6 (PDF 259–282). Estudia los **Ejemplos 31.3** (barra deslizante) y **31.8** (fem en un generador).

**Barra que se mueve** con velocidad \(v\) sobre dos rieles, perpendicular a \(B\): el área del circuito crece a ritmo \(Lv\), así que

\[
\boxed{\varepsilon = BLv}
\]

Si el circuito tiene resistencia \(R\), circula \(I = \frac{BLv}{R}\) y la barra siente una fuerza \(ILB\) que la **frena** (Lenz). Para mantenerla a velocidad constante hay que empujar: ese trabajo mecánico es la energía eléctrica que aparece en la resistencia. Es un generador lineal.

**Generador de corriente alterna.** Una bobina de \(N\) vueltas y área \(A\) gira con velocidad angular \(\omega\) en un campo \(B\). El flujo es \(BA\cos\omega t\); derivando:

\[
\boxed{\varepsilon(t) = NAB\omega\,\operatorname{sen}\omega t}
\]

Esto explica **por qué la red eléctrica es senoidal**: es la derivada de un coseno que gira a 60 vueltas por segundo.

**Motores (Serway 9.5):** un motor es un generador al revés. Al girar, también induce una fem que se opone a la tensión aplicada (la **fuerza contraelectromotriz**, el término \(K\omega\) del motor del Taller 8 de Cálculo). Por eso un motor bloqueado toma muchísima corriente: no gira, no hay contra-fem.

![Barra conductora deslizándose a velocidad v sobre rieles en un campo magnético uniforme generando fem ε = B l v](/content/figures/eng-editorial/em-m6-fem-movimiento-generador.svg)

#### Ejemplos

**Corrientes de Foucault (Eddy, Serway 9.6):** en una pieza metálica maciza el flujo variable induce corrientes en remolino que la calientan y la frenan. Son el principio de las cocinas de inducción y de los frenos magnéticos de trenes, y la razón de que los núcleos de transformador se hagan con láminas aisladas.

#### Comprueba que funciona

Si duplicas la velocidad de giro de un generador, ¿qué le pasa a la amplitud y a la frecuencia de su tensión?

<details>
<summary>Ver solución</summary>

\(\omega\) ×2: la **amplitud** \(NAB\omega\) se duplica **y** la frecuencia también.

</details>

### Tema 3: Inductancia y circuitos RL · Aplicación · 45 min

#### Explicación

> 📖 Serway 10.1 y 10.2 (PDF 290–296). Estudia los **Ejemplos 32.1** (inductancia de un solenoide) y **32.2** (constante de tiempo de un RL).

**Autoinducción.** Una bobina con corriente crea su propio campo, y por tanto su propio flujo. Si la corriente cambia, el flujo cambia y aparece una fem **en la misma bobina**, que se opone al cambio. La constante de proporcionalidad es la **inductancia** \(L\):

\[
\boxed{\varepsilon_L = -L\,\frac{di}{dt}} \qquad \text{unidad: henrio (H)}
\]

En circuitos se escribe como caída de tensión: \(v_L = L\frac{di}{dt}\), la ley que usaste en el Taller 1 de Cálculo. Una bobina es a la corriente lo que un capacitor es a la tensión: **no deja que cambie de golpe**.

**Inductancia de un solenoide:**

\[
L = \frac{\mu_0 N^2 A}{\ell}
\]

Va con el **cuadrado** de las vueltas: el doble de vueltas da el doble de campo y el doble de espiras que lo «ven».

**Circuito RL:** al conectar una fuente \(\varepsilon\), la corriente sube exponencialmente con constante de tiempo \(\tau = \frac{L}{R}\):

\[
i(t) = \frac{\varepsilon}{R}\left(1 - e^{-t/\tau}\right)
\]

Es la misma forma que el RC; solo cambia quién guarda la energía.

![Curva exponencial de crecimiento de corriente i(t) = (ε/R)(1 - e^(-t/τ)) en un circuito RL con constante de tiempo τ = L/R](/content/figures/eng-editorial/em-m6-inductancia-rl.svg)

#### Ejemplos

> **Error común:** abrir de golpe un circuito con una bobina. La corriente intenta caer a cero en un instante, \(\frac{di}{dt}\) es enorme y la bobina genera un pico de tensión que puede destruir un transistor. Por eso un relé lleva un diodo en paralelo con su bobina.

#### Comprueba que funciona

\(L = 50\ \text{mH}\), \(R = 10\ \Omega\). ¿Cuánto es \(\tau\)?

<details>
<summary>Ver solución</summary>

\(\tau = \frac{0{,}05}{10} = 5\ \text{ms}\).

</details>

### Tema 4: Energía magnética, inductancia mutua y oscilaciones LC · Aplicación · 40 min

#### Explicación

> 📖 Serway 10.3 a 10.6 (PDF 296–309). Estudia los **Ejemplos 32.3** y **32.4**.

**Energía en una bobina:** la misma deducción que en el capacitor (integrar \(Li\,di\)) da

\[
\boxed{U_B = \frac{1}{2}LI^2}
\]

y la energía vive en el **campo magnético**, con densidad \(u_B = \frac{B^2}{2\mu_0}\).

**Inductancia mutua:** si dos bobinas comparten flujo, un cambio de corriente en una induce tensión en la otra. Es el principio del **transformador** (Capítulo 7) y de los cargadores inalámbricos.

**Oscilaciones LC:** un capacitor cargado conectado a una bobina se descarga, la corriente crece, la bobina guarda la energía, la devuelve y recarga el capacitor al revés… La energía oscila entre campo eléctrico y magnético con frecuencia

\[
\omega_0 = \frac{1}{\sqrt{LC}}, \qquad f_0 = \frac{1}{2\pi\sqrt{LC}}
\]

![Intercambio periódico de energía eléctrica UE y energía magnética UB en un circuito oscilador LC ideal](/content/figures/eng-editorial/em-m6-oscilacion-lc-energia.svg)

#### Ejemplos

Con resistencia (**RLC**, Serway 10.6) la oscilación se apaga: es exactamente el sistema de segundo orden de Matemáticas Base (Capítulo 5) y Cálculo (Capítulo 7).

#### Comprueba que funciona

¿Cuánta energía guarda una bobina de 50 mH con 2 A?

<details>
<summary>Ver solución</summary>

\(U = \frac{1}{2}(0{,}05)(2)^2 = 0{,}1\ \text{J}\).

</details>

## Taller 6: Un generador, una barra frenada, una bobina y un RL

> **Qué vas a resolver:** la tensión de un generador de 60 Hz (tipo Ejemplo 31.8), la fem, la corriente y la fuerza de frenado de una barra deslizante (tipo Ejemplo 31.3), la inductancia de un solenoide (tipo Ejemplo 32.1), la respuesta de un RL y la frecuencia de un LC.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: generador y ley de Faraday (Pestaña 7)](/visuals/temas/ingenieria/fisica-em-lab.html#faraday)

### Paso 1. El generador (a mano)

\(N = 100\), \(A = 0{,}01\ \text{m}^2\), \(B = 0{,}5\ \text{T}\), 60 Hz (\(\omega \approx 377\ \text{rad/s}\)):

\[
\varepsilon_{\max} = NAB\omega = 100\cdot 0{,}01\cdot 0{,}5\cdot 377 \approx 188{,}5\ \text{V}, \qquad \varepsilon_{\text{rms}} = \frac{188{,}5}{\sqrt{2}} \approx 133{,}3\ \text{V}
\]

Muy cerca de los 120 V de un enchufe: un generador doméstico no es más que esto.

### Paso 2. La barra deslizante (a mano)

\(B = 0{,}4\ \text{T}\), \(L = 0{,}5\ \text{m}\), \(v = 3\ \text{m/s}\), \(R = 2\ \Omega\):

\[
\varepsilon = BLv = 0{,}6\ \text{V}, \qquad I = \frac{0{,}6}{2} = 0{,}3\ \text{A}, \qquad F = ILB = 0{,}3\cdot 0{,}5\cdot 0{,}4 = 0{,}06\ \text{N}
\]

Potencia mecánica para mantenerla: \(Fv = 0{,}18\ \text{W}\); potencia eléctrica en \(R\): \(I^2R = 0{,}18\ \text{W}\). Iguales: la energía se conserva.

### Paso 3. Inductancia de un solenoide (a mano)

500 vueltas, radio 1 cm, largo 5 cm: \(L = \frac{4\pi\times 10^{-7}\cdot 500^2\cdot\pi(0{,}01)^2}{0{,}05} \approx 1{,}97\ \text{mH}\).

### Paso 4. Circuito RL (a mano)

\(L = 50\ \text{mH}\), \(R = 10\ \Omega\), 20 V: corriente final 2 A, \(\tau = 5\ \text{ms}\). En \(t = \tau\): \(2(1 - e^{-1}) \approx 1{,}26\ \text{A}\).

### Paso 5. Comprueba con Python

**Archivo:** `taller6.py`

```python
import numpy as np

N, A, B, f = 100, 0.01, 0.5, 60
w = 2 * np.pi * f
fem_max = N * A * B * w
print(f"generador: fem máxima = N A B ω = {fem_max:.1f} V   eficaz = {fem_max / np.sqrt(2):.1f} V")
t = np.array([0, 1 / 240, 1 / 120]) 
print("fem(t) en t = 0, T/4, T/2:", np.round(fem_max * np.sin(w * t), 1), "V")

Bb, Lb, vb, R = 0.4, 0.5, 3.0, 2.0
fem = Bb * Lb * vb
print(f"barra deslizante: fem = B L v = {fem:.2f} V   I = {fem / R:.2f} A   fuerza que frena = {Bb * (fem / R) * Lb:.3f} N")

mu0 = 4 * np.pi * 1e-7
Nsol, r, l = 500, 0.01, 0.05
Lsol = mu0 * Nsol**2 * np.pi * r**2 / l
print(f"solenoide: L = µ0 N² A / l = {Lsol * 1000:.3f} mH")

L, R, V = 0.05, 10.0, 20.0
tau = L / R
for tt in [tau, 5 * tau]:
    print(f"RL: t = {tt * 1000:.0f} ms -> i = {V / R * (1 - np.exp(-tt / tau)):.3f} A")
print(f"energía en la bobina con 2 A: U = ½ L I² = {0.5 * L * 2**2:.2f} J")
print(f"LC con 10 mH y 1 µF: f = {1 / (2 * np.pi * np.sqrt(0.01 * 1e-6)):.0f} Hz")
```

```bash
python3 taller6.py
```

**Salida real:**
```text
generador: fem máxima = N A B ω = 188.5 V   eficaz = 133.3 V
fem(t) en t = 0, T/4, T/2: [  0.  188.5   0. ] V
barra deslizante: fem = B L v = 0.60 V   I = 0.30 A   fuerza que frena = 0.060 N
solenoide: L = µ0 N² A / l = 1.974 mH
RL: t = 5 ms -> i = 1.264 A
RL: t = 25 ms -> i = 1.987 A
energía en la bobina con 2 A: U = ½ L I² = 0.10 J
LC con 10 mH y 1 µF: f = 1592 Hz
```

La fem del generador es 0 en \(t = 0\) (la bobina está de frente al campo: flujo máximo pero sin cambiar), máxima en un cuarto de periodo (de canto: el flujo cambia más rápido) y otra vez 0 a la mitad.

### El resultado en una gráfica

![El flujo y la tensión del generador están desfasados un cuarto de ciclo](./figures/m6-generador.png)

Cuando el flujo está en su máximo, la curva es plana, no cambia, y la tensión es cero. Cuando el flujo cruza por cero cambia más rápido, y la tensión es máxima.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(\varepsilon_{\max} = 30\ \text{V}\) | Usaste \(f = 60\) en vez de \(\omega = 2\pi\cdot 60\) | La fórmula usa \(\omega\) en rad/s. |
| La fuerza sobre la barra la empuja | Signo de Lenz invertido | La fuerza inducida siempre **frena** el movimiento. |
| \(L\) 500 veces menor | Usaste \(N\) en vez de \(N^2\) | La inductancia va con el cuadrado de las vueltas. |
| \(i(\tau) = 0{,}74\ \text{A}\) | Usaste \(e^{-1}\) sin el \(1 -\) | La corriente **sube**: \(1 - e^{-t/\tau}\). |

### Retos para afianzar

1. ¿Cuántas vueltas necesita el generador para dar 170 V de pico (120 V eficaces) con los mismos \(A\), \(B\) y 60 Hz?
2. En la barra del Paso 2, ¿qué pasa si \(R\) se hace muy grande? ¿Y si es cero?
3. ¿Qué capacitor resuena a 1 kHz con el solenoide del Paso 3?

<details>
<summary>Ver las respuestas</summary>

1. \(N = \frac{170}{AB\omega} = \frac{170}{0{,}01\cdot0{,}5\cdot377} = 90\) vueltas.
2. Con \(R\) muy grande casi no hay corriente y la barra se mueve libre, aunque la fem siga siendo 0,6 V. Con \(R\) cerca de cero la corriente y el frenado crecen muchísimo: así frenan sin contacto algunos trenes. En la práctica siempre los limita la resistencia del metal.
3. \(C = \frac{1}{(2\pi f)^2L} = \frac{1}{(6283)^2\cdot1{,}974\times10^{-3}} = 12{,}8\ \mu\text{F}\).

</details>

## Problemas de tu libro

Capítulo 9 (PDF 31): desde la **página 278 del PDF**. Capítulo 10 (PDF 32): desde la **309**. Respuestas de los impares desde la **378**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 31.1 Ley de Faraday | 1–21 | 1, 3, 5, 9, 13 |
| 31.3 Ley de Lenz | 22–37 | 23, 25, 27 |
| 31.5 Generadores y motores | 38 | 38 |
| 31.4 Fem inducida y campos eléctricos | 39–45 | 39, 41 |
| 31.6 Corrientes de Eddy | 46–47 | 47 |
| 32.1 Autoinducción | 1–8 | 1, 3, 5 |
| 32.2 Circuitos RL | 9–32 | 9, 11, 15, 19 |
| 32.3 Energía magnética | 33–39 | 33, 35 |
| 32.4 Inductancia mutua | 40–47 | 41 |
| 32.6 Circuito RLC | 48–53 | 49, 51 |

## Autoevaluación del capítulo

```practica
id: em-faraday
pregunta: Un flujo magnético cambia \(6\ \text{Wb}\) en \(2\ \text{s}\). FEM inducida \(|\varepsilon|=\Delta\Phi/\Delta t\). ¿Cuánto (V)?
respuesta: 3
unidad: V
tolerancia: 1%
pista: Ley de Faraday: \(|\varepsilon|=\Delta\Phi/\Delta t\).
solucion: \(6/2=3\ \text{V}\).
paso: \(6/2=3\ \text{V}\).
paso: Resultado comprobado: 3.
```

```practica
id: em-inductor
pregunta: Tensión en un inductor \(L=2\ \text{H}\) cuando \(di/dt=3\ \text{A/s}\): \(v=L\,di/dt\). ¿Cuánto (V)?
respuesta: 6
unidad: V
tolerancia: 1%
pista: \(v=L\,di/dt\).
solucion: \(2\cdot3=6\ \text{V}\).
paso: \(2\cdot3=6\ \text{V}\).
paso: Resultado comprobado: 6.
```
