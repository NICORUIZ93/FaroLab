# Módulo 0: Orientación y Puerta de Entrada

> **Antes de este curso:** [Circuitos I](/curso/circuitos-i/0), [Circuitos II](/curso/circuitos-ii/0) y [Electrónica I](/curso/electronica-i/0). No se estudian los motores por dentro ni su control avanzado.

El cargador de tu celular recibe la corriente del enchufe y la convierte en la poca tensión que la batería necesita, sin calentarse demasiado. Lo logra con un interruptor que se abre y se cierra miles de veces por segundo. De eso trata este curso: **cambiar la energía eléctrica de una forma a otra desperdiciando lo menos posible**.

**Objetivo:** Ubicar la arquitectura completa de la electrónica de potencia y verificar mediante 10 problemas numéricos que dominas las bases de circuitos AC/DC, inductores, capacitores y semiconductores antes de diseñar convertidores reales.

---

**Sigues con:** [Módulo 1: Semiconductores de potencia: Diodos rápidos, MOSFET, IGBT y SiC/GaN](/curso/electronica-potencia/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**. Los talleres traen además un programa corto de **Python** para comprobar tu cuenta: es opcional. Para usarlo, instala una sola vez las librerías con `python3 -m pip install numpy scipy matplotlib sympy`.

### Tema 1: Orientación y Puerta de Entrada · Fundamentos · 30 min

#### Explicación

La electrónica de potencia procesa energía eléctrica mediante **conmutación** (estados ON/OFF de baja pérdida) y **almacenamiento temporal** en inductores y capacitores. Este curso avanza desde el dispositivo físico hasta un proyecto integrador completo:

![Mapa de módulos de Electrónica de Potencia: diagnóstico inicial hasta proyecto integrador](/content/figures/eng-editorial/epot-m0-ruta-curso.svg)

| Módulo | Título | Foco técnico principal | Duración |
|---|---|---|---|
| **M1** | Semiconductores de potencia: Diodos rápidos, MOSFET, IGBT y SiC/GaN | Pérdidas de conducción y conmutación, recuperación inversa \(Q_{rr}\), SOA | 2,0 h |
| **M2** | Cálculo térmico, disipadores y circuitos de disparo (Gate Drivers) | Red térmica \(R_{\theta JC}, R_{\theta CS}, R_{\theta SA}\), bootstrap, *dead-time* | 2,0 h |
| **M3** | Rectificadores no controlados y controlados (Tiristores/SCR) | Puentes 1\(\phi\)/3\(\phi\), filtro capacitivo, rizado, ángulo de disparo \(\alpha\) | 2,0 h |
| **M4** | Convertidor DC-DC Reductor (Buck) en modo continuo y discontinuo | Balance volt-segundo, \(D = V_o/V_i\), frontera CCM/DCM, \(L\) y \(C\) | 2,5 h |
| **M5** | Convertidor DC-DC Elevador (Boost) y Buck-Boost | \(V_o = V_i/(1-D)\), pérdidas parásitas, cero en el semiplano derecho (RHPZ) | 2,5 h |
| **M6** | Convertidores aislados: Flyback y Forward | Transformador de alta frecuencia, relación de espiras \(n\), snubber RCD | 2,0 h |
| **M7** | Modulación por Ancho de Pulso (PWM) y control modo voltaje/corriente | Portadora triangular, compensador Tipo II/III, control pico de corriente | 2,0 h |
| **M8** | Inversores monofásicos y trifásicos (SPWM y SVPWM) | Puente H, modulación senoidal, SVPWM (\(V_{LL,1}\)), índice de modulación y THD | 2,5 h |
| **M9** | Proyecto integrador: etapa Buck regulada y puente inversor | Diseño completo de principio a fin con verificación eléctrica y térmica | 2,5 h |

---

#### Ejemplos

**Diagnóstico de entrada (10 preguntas numéricas)**

Resuelve cada pregunta en papel antes de desplegar la solución. Si obtienes **8 o más correctas**, estás listo para comenzar el **Módulo 1**.

**Bloque A: Señales AC/DC y potencia**

**Pregunta 1 — Valor medio y valor RMS de una onda senoidal rectificada**
Una fuente AC entrega \(v_s(t) = 170 \sin(2\pi \cdot 60 t)\ \text{V}\) a un puente rectificador ideal de onda completa con carga puramente resistiva \(R = 20\ \Omega\). Calcula el valor medio \(V_{\text{dc}}\) y el valor eficaz \(V_{\text{rms}}\) de la tensión rectificada \(|v_s(t)|\), así como la potencia media entregada a la carga.

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(V_m = 170\ \text{V}\), \(R = 20\ \Omega\).
- **Cálculo:**
  1. Para una onda senoidal rectificada de onda completa:
     $$V_{\text{dc}} = \frac{2 V_m}{\pi} = \frac{2 \times 170}{\pi} \approx 108{,}23\ \text{V}$$
  2. El valor eficaz (RMS) de \(|\sin(\omega t)|\) coincide con el de la senoidal completa:
     $$V_{\text{rms}} = \frac{V_m}{\sqrt{2}} = \frac{170}{\sqrt{2}} \approx 120{,}21\ \text{V}$$
  3. La potencia media en una carga resistiva siempre se calcula con el valor **RMS** (no con el valor medio):
     $$P = \frac{V_{\text{rms}}^2}{R} = \frac{(120{,}21)^2}{20} = \frac{14450}{20} = 722{,}50\ \text{W}$$
- **Comprobación física:** \(V_{\text{rms}} > V_{\text{dc}}\) (\(120{,}21\ \text{V} > 108{,}23\ \text{V}\)), lo cual es obligatorio para toda señal no constante por la desigualdad de Cauchy-Schwarz.
- **Ruta de retorno:** Si fallaste la diferencia entre valor medio y RMS, repasa el cálculo de valores eficaces en [Circuitos II](/curso/circuitos-ii/0).

</details>

**Pregunta 2 — Potencia activa, aparente y factor de potencia con armónicos**
Una carga no lineal conectada a una red senoidal pura de \(V_{\text{rms}} = 230\ \text{V}\) (50 Hz) consume una corriente cuya componente fundamental es \(I_{1,\text{rms}} = 10\ \text{A}\) en fase con la tensión (\(\cos\phi_1 = 1\)), pero además contiene un tercer armónico de corriente \(I_{3,\text{rms}} = 4\ \text{A}\). Calcula la corriente eficaz total \(I_{\text{rms}}\), la potencia activa \(P\), la potencia aparente \(S\) y el factor de potencia real \(\text{PF}\).

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(V_{\text{rms}} = 230\ \text{V}\) (solo fundamental \(V_1\)), \(I_{1,\text{rms}} = 10\ \text{A}\), \(\phi_1 = 0^\circ\), \(I_{3,\text{rms}} = 4\ \text{A}\).
- **Cálculo:**
  1. Corriente RMS total por ortogonalidad de armónicos:
     $$I_{\text{rms}} = \sqrt{I_{1,\text{rms}}^2 + I_{3,\text{rms}}^2} = \sqrt{10^2 + 4^2} = \sqrt{116} \approx 10{,}770\ \text{A}$$
  2. Como la tensión es senoidal pura (\(V_3 = 0\)), solo la fundamental produce potencia activa:
     $$P = V_{\text{rms}} \cdot I_{1,\text{rms}} \cdot \cos\phi_1 = 230 \times 10 \times 1 = 2300\ \text{W}$$
  3. Potencia aparente:
     $$S = V_{\text{rms}} \cdot I_{\text{rms}} = 230 \times 10{,}770 \approx 2477{,}18\ \text{VA}$$
  4. Factor de potencia real (factor de desplazamiento \(\times\) factor de distorsión):
     $$\text{PF} = \frac{P}{S} = \frac{2300}{2477{,}18} \approx 0{,}9285$$
- **Comprobación física:** Aunque la corriente fundamental está en fase con la tensión (\(\text{DPF} = 1\)), la distorsión armónica reduce el factor de potencia por debajo de 1 (\(0{,}9285 < 1\)).
- **Ruta de retorno:** Si confundiste \(P\) con \(S\), repasa potencia en régimen AC y armónicos en [Circuitos II](/curso/circuitos-ii/0).

</details>

---

**Bloque B: Inductores, capacitores y leyes de conmutación**

**Pregunta 3 — Rampa de corriente y energía en un inductor**
Se aplica un escalón de tensión constante \(V_L = 24\ \text{V}\) a un inductor ideal de \(L = 120\ \mu\text{H}\) durante \(\Delta t = 15\ \mu\text{s}\), partiendo de una corriente inicial \(I_0 = 2\ \text{A}\). Calcula la corriente final \(I_f\) y la energía adicional almacenada \(\Delta E_L\) durante ese intervalo.

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(V_L = 24\ \text{V}\), \(L = 120 \times 10^{-6}\ \text{H}\), \(\Delta t = 15 \times 10^{-6}\ \text{s}\), \(I_0 = 2\ \text{A}\).
- **Cálculo:**
  1. De \(v_L = L \frac{di_L}{dt}\) con tensión constante:
     $$\Delta I_L = \frac{V_L \cdot \Delta t}{L} = \frac{24 \times 15 \times 10^{-6}}{120 \times 10^{-6}} = 3{,}0\ \text{A}$$
     $$I_f = I_0 + \Delta I_L = 2 + 3 = 5{,}0\ \text{A}$$
  2. Energía almacenada inicial y final:
     $$E_0 = \frac{1}{2} L I_0^2 = 0{,}5 \times 120\times 10^{-6} \times 2^2 = 240\ \mu\text{J}$$
     $$E_f = \frac{1}{2} L I_f^2 = 0{,}5 \times 120\times 10^{-6} \times 5^2 = 1500\ \mu\text{J}$$
     $$\Delta E_L = E_f - E_0 = 1500 - 240 = 1260\ \mu\text{J} = 1{,}26\ \text{mJ}$$
- **Comprobación física:** La energía también es \(\int V_L i_L(t)\,dt = V_L \cdot I_{\text{prom}} \cdot \Delta t = 24 \times \frac{2+5}{2} \times 15\ \mu\text{s} = 1260\ \mu\text{J}\). Coincidencia exacta.
- **Ruta de retorno:** Si fallaste las unidades o la energía magnética, repasa inductores en [Circuitos II](/curso/circuitos-ii/0).

</details>

**Pregunta 4 — Balance volt-segundo en estado estacionario**
En un convertidor conmutado que opera a \(f_s = 100\ \text{kHz}\) (\(T_s = 10\ \mu\text{s}\)), un inductor ideal soporta \(+36\ \text{V}\) durante el intervalo de encendido \(t_{\text{on}} = 2{,}5\ \mu\text{s}\) y una tensión negativa constante \(-V_{\text{off}}\) durante el resto del periodo (\(t_{\text{off}} = 7{,}5\ \mu\text{s}\)). En régimen estacionario periódico, ¿cuál debe ser el valor de \(V_{\text{off}}\)?

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(V_{\text{on}} = +36\ \text{V}\), \(t_{\text{on}} = 2{,}5\ \mu\text{s}\), \(t_{\text{off}} = 7{,}5\ \mu\text{s}\).
- **Cálculo:**
  En régimen estacionario periódico, la corriente al inicio y al final del periodo es idéntica (\(i_L(T_s) = i_L(0)\)), por lo que la integral de la tensión en el inductor en un periodo debe ser cero (balance volt-segundo):
  $$V_{\text{on}} \cdot t_{\text{on}} - V_{\text{off}} \cdot t_{\text{off}} = 0$$
  $$V_{\text{off}} = V_{\text{on}} \cdot \frac{t_{\text{on}}}{t_{\text{off}}} = 36 \times \frac{2{,}5}{7{,}5} = 12{,}0\ \text{V}$$
- **Comprobación física:** Si \(V_{\text{off}}\) fuera menor que \(12\ \text{V}\), la corriente neta crecería ciclo tras ciclo hasta saturar el núcleo del inductor.
- **Ruta de retorno:** Este principio es la base de los Módulos 4, 5 y 6. Si no recuerdas la integral de \(v_L\), repasa [Circuitos II](/curso/circuitos-ii/0).

</details>

**Pregunta 5 — Balance de carga (ampere-segundo) en un capacitor**
Un capacitor de salida \(C\) en un convertidor recibe una corriente de carga constante \(I_C = +4\ \text{A}\) durante \(t_1 = 3\ \mu\text{s}\) y entrega una corriente de descarga \(I_C = -I_2\) durante \(t_2 = 7\ \mu\text{s}\) en cada periodo de conmutación. En estado estacionario, ¿cuánto vale \(I_2\)?

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(I_1 = +4\ \text{A}\), \(t_1 = 3\ \mu\text{s}\), \(t_2 = 7\ \mu\text{s}\).
- **Cálculo:**
  En régimen estacionario, la tensión media del capacitor es constante (\(v_C(T_s) = v_C(0)\)), lo que exige que la carga neta acumulada en un periodo sea cero (balance ampere-segundo):
  $$I_1 \cdot t_1 - I_2 \cdot t_2 = 0$$
  $$I_2 = I_1 \cdot \frac{t_1}{t_2} = 4 \times \frac{3}{7} \approx 1{,}714\ \text{A}$$
- **Comprobación física:** La carga positiva entrante \(Q_+ = 4\ \text{A} \times 3\ \mu\text{s} = 12\ \mu\text{C}\) es exactamente igual a la carga saliente \(Q_- = 1{,}7143\ \text{A} \times 7\ \mu\text{s} = 12\ \mu\text{C}\).
- **Ruta de retorno:** Repasa la ecuación constitutiva del capacitor \(i_C = C\frac{dv_C}{dt}\) en [Circuitos II](/curso/circuitos-ii/0).

</details>

**Pregunta 6 — Rizado de tensión en un capacitor de filtrado**
Un capacitor de bus DC de \(C = 470\ \mu\text{F}\) alimenta una carga constante de \(I_{\text{dc}} = 2{,}5\ \text{A}\) durante el intervalo entre picos de recarga de un rectificador de 60 Hz (onda completa, periodo entre picos \(\Delta t \approx 8{,}333\ \text{ms}\)). Estima el rizado pico a pico \(\Delta V_{\text{pp}}\) usando la aproximación lineal de descarga constante.

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(C = 470 \times 10^{-6}\ \text{F}\), \(I_{\text{dc}} = 2{,}5\ \text{A}\), \(\Delta t = \frac{1}{2 \times 60} = 8{,}333 \times 10^{-3}\ \text{s}\).
- **Cálculo:**
  $$\Delta V_{\text{pp}} \approx \frac{I_{\text{dc}} \cdot \Delta t}{C} = \frac{2{,}5 \times 8{,}333 \times 10^{-3}}{470 \times 10^{-6}} \approx 44{,}33\ \text{V}$$
- **Comprobación física:** Si el bus fuera de \(170\ \text{V}\) pico, un rizado de \(44{,}33\ \text{V}\) (\(\sim 26\%\)) sería excesivo para una fuente regulada; necesitarías aumentar \(C\) (por ejemplo a \(2200\ \mu\text{F}\) para bajar a \(\sim 9{,}5\ \text{V}\)).
- **Ruta de retorno:** Repasa circuitos RC y capacitores en [Circuitos II](/curso/circuitos-ii/0).

</details>

---

**Bloque C: Semiconductores, transitorios RC y lazo de control**

**Pregunta 7 — Conducción de un diodo y disipación térmica**
Un diodo rectificador de silicio con tensión umbral \(V_{F0} = 0{,}8\ \text{V}\) y resistencia dinámica \(r_d = 25\ \text{m}\Omega\) conduce una corriente continua constante de \(I_F = 12\ \text{A}\) con ciclo de trabajo \(D = 0{,}5\) (conduce la mitad del tiempo). Calcula la caída directa \(V_F\) durante la conducción y la potencia media disipada \(P_D\).

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(V_{F0} = 0{,}8\ \text{V}\), \(r_d = 0{,}025\ \Omega\), \(I_F = 12\ \text{A}\), \(D = 0{,}5\).
- **Cálculo:**
  1. Caída directa durante conducción:
     $$V_F = V_{F0} + I_F \cdot r_d = 0{,}8 + 12 \times 0{,}025 = 1{,}10\ \text{V}$$
  2. Potencia instantánea en conducción:
     $$P_{\text{inst}} = V_F \cdot I_F = 1{,}10 \times 12 = 13{,}2\ \text{W}$$
  3. Potencia media considerando el ciclo útil \(D = 0{,}5\):
     $$P_D = D \cdot P_{\text{inst}} = 0{,}5 \times 13{,}2 = 6{,}60\ \text{W}$$
- **Comprobación física:** También equivale a \(V_{F0} \cdot I_{\text{avg}} + r_d \cdot I_{\text{rms}}^2 = 0{,}8(6) + 0{,}025(12\sqrt{0{,}5})^2 = 4{,}8 + 1{,}8 = 6{,}60\ \text{W}\).
- **Ruta de retorno:** Si fallaste el modelo lineal por tramos del diodo, repasa Electrónica Analógica.

</details>

**Pregunta 8 — MOSFET en conmutación (zona óhmica)**
Un MOSFET de potencia tiene \(R_{DS(\text{on})} = 18\ \text{m}\Omega\) (a \(T_J = 100^\circ\text{C}\)) y se utiliza como interruptor de lado bajo conmutando una corriente de \(I_D = 15\ \text{A}\) cuando está encendido, con un ciclo útil \(D = 0{,}40\). Calcula la caída \(V_{DS(\text{on})}\) y la potencia de conducción \(P_{\text{cond}}\).

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(R_{DS(\text{on})} = 0{,}018\ \Omega\), \(I_D = 15\ \text{A}\), \(D = 0{,}40\).
- **Cálculo:**
  1. En electrónica de potencia, el MOSFET encendido opera en **región óhmica (lineal)**, comportándose como una resistencia:
     $$V_{DS(\text{on})} = I_D \cdot R_{DS(\text{on})} = 15 \times 0{,}018 = 0{,}27\ \text{V}$$
  2. Corriente eficaz del interruptor:
     $$I_{D,\text{rms}} = I_D \sqrt{D} = 15 \sqrt{0{,}40} \approx 9{,}487\ \text{A}$$
  3. Pérdida de conducción:
     $$P_{\text{cond}} = I_{D,\text{rms}}^2 \cdot R_{DS(\text{on})} = D \cdot I_D^2 \cdot R_{DS(\text{on})} = 0{,}40 \times 15^2 \times 0{,}018 = 1{,}62\ \text{W}$$
- **Comprobación física:** \(V_{DS(\text{on})} = 0{,}27\ \text{V}\) es mucho menor que \(V_{GS} - V_{th}\) (típicamente \(10 - 3 = 7\ \text{V}\)), confirmando que el MOSFET permanece en zona óhmica y no entra en saturación lineal.
- **Ruta de retorno:** Si confundiste las regiones del MOSFET, repasa Electrónica Analógica.

</details>

**Pregunta 9 — Carga exponencial de un circuito RC (base de Gate Drivers)**
La compuerta de un MOSFET se modela simplificadamente como una capacitancia equivalente \(C_{\text{eq}} = 4{,}5\ \text{nF}\) cargada a través de una resistencia de compuerta \(R_g = 10\ \Omega\) desde un driver de \(V_{GG} = 12\ \text{V}\). ¿Cuánto tiempo tarda la tensión de compuerta \(v_{GS}(t)\) en alcanzar \(9\ \text{V}\) desde \(0\ \text{V}\)?

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(R_g = 10\ \Omega\), \(C_{\text{eq}} = 4{,}5 \times 10^{-9}\ \text{F}\), \(V_{GG} = 12\ \text{V}\), \(v_{GS}(t) = 9\ \text{V}\).
- **Cálculo:**
  1. Constante de tiempo:
     $$\tau = R_g \cdot C_{\text{eq}} = 10 \times 4{,}5 \times 10^{-9} = 45\ \text{ns}$$
  2. Ecuación de carga:
     $$v_{GS}(t) = V_{GG} \left(1 - e^{-t/\tau}\right) \implies \frac{9}{12} = 0{,}75 = 1 - e^{-t/\tau}$$
  3. Despeje de \(t\):
     $$e^{-t/\tau} = 0{,}25 \implies t = -\tau \ln(0{,}25) = \tau \ln(4) \approx 45\ \text{ns} \times 1{,}3863 \approx 62{,}38\ \text{ns}$$
- **Comprobación física:** A \(t = \tau = 45\ \text{ns}\) alcanzaría el \(63{,}2\%\) (\(7{,}58\ \text{V}\)) y a \(2\tau = 90\ \text{ns}\) el \(86{,}5\%\) (\(10{,}38\ \text{V}\)); por tanto \(62{,}38\ \text{ns}\) está exactamente entre \(\tau\) y \(2\tau\).
- **Ruta de retorno:** Repasa respuesta transitoria RC de primer orden en [Circuitos II](/curso/circuitos-ii/0).

</details>

**Pregunta 10 — Ganancia en dB y frecuencia de corte de un filtro LC**
Un filtro pasa-bajos LC de salida en un convertidor Buck tiene \(L = 47\ \mu\text{H}\) y \(C = 220\ \mu\text{F}\). Calcula su frecuencia de resonancia natural \(f_0\) y la atenuación aproximada en decibelios (dB) a la frecuencia de conmutación \(f_s = 100\ \text{kHz}\) (asumiendo pendiente asintótica de \(-40\ \text{dB/década}\) por encima de \(f_0\)).

<details>
<summary>Ver solución y ruta de retorno</summary>

- **Datos:** \(L = 47 \times 10^{-6}\ \text{H}\), \(C = 220 \times 10^{-6}\ \text{F}\), \(f_s = 100\ \text{kHz}\).
- **Cálculo:**
  1. Frecuencia de resonancia:
     $$f_0 = \frac{1}{2\pi \sqrt{L C}} = \frac{1}{2\pi \sqrt{47\times 10^{-6} \times 220\times 10^{-6}}} = \frac{1}{2\pi \times 1{,}0169\times 10^{-4}} \approx 1565{,}1\ \text{Hz} \approx 1{,}57\ \text{kHz}$$
  2. Atenuación aproximada a \(f_s = 100\ \text{kHz}\):
     $$|H(j 2\pi f_s)|_{\text{dB}} \approx -40 \log_{10}\left(\frac{f_s}{f_0}\right) = -40 \log_{10}\left(\frac{100000}{1565{,}1}\right) = -40 \times 1{,}8054 \approx -72{,}22\ \text{dB}$$
- **Comprobación física:** \(f_s / f_0 \approx 63{,}9\) (casi 2 décadas por encima de \(f_0\)), lo cual garantiza un rizado de tensión de salida muy pequeño (\(< 1\%\)) y permite modelar el convertidor en promediado de espacio de estados.
- **Ruta de retorno:** Repasa diagramas de Bode y filtros de segundo orden en [Circuitos II](/curso/circuitos-ii/0) o [Control I](/curso/control-1/0).

</details>

---

## Verificación autónoma y puente al Módulo 1

- **8–10 aciertos:** Dominas las bases de circuitos y semiconductores. Avanza al [Módulo 1: Semiconductores de potencia](/curso/electronica-potencia/1).
- **5–7 aciertos:** Repasa las preguntas falladas con las rutas de retorno indicadas antes de iniciar el Módulo 1.
- **0–4 aciertos:** Refuerza primero [Circuitos II](/curso/circuitos-ii/0) y Electrónica Analógica.

## Autoevaluación del capítulo

```practica
id: ep0-que
pregunta: ¿De qué se ocupa la electrónica de potencia?
opciones:
- De procesar señales de audio
- [x] De convertir y controlar energía eléctrica (AC/DC, niveles de voltaje) con alta eficiencia
- De programar microcontroladores
- De diseñar antenas
pista: Convertir y controlar ENERGÍA, no información.
paso: La electrónica de señal procesa información a baja potencia.
paso: La de potencia convierte y controla energía (fuentes, inversores) con eficiencia.
```

```practica
id: ep0-eficiencia
pregunta: ¿Por qué los interruptores de potencia trabajan en conmutación (encendido/apagado) y no en zona lineal?
opciones:
- Porque es más barato
- [x] Para minimizar la disipación: en corte no hay corriente y en saturación la caída es mínima
- Porque es más lento
- Por estética
pista: La pérdida es V por I; en los extremos uno de los dos es casi cero.
paso: En zona lineal hay V e I altos a la vez: mucha pérdida de calor.
paso: Conmutando, en corte I≈0 y en conducción V≈0, minimizando la disipación.
```
