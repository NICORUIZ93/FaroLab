# Módulo 5: Convertidor DC-DC Elevador (Boost) y Buck-Boost

**Objetivo:** Analizar y diseñar convertidores Boost y Buck-Boost en CCM, cuantificar el límite impuesto por la resistencia parásita del inductor \(R_L\) sobre la ganancia y la eficiencia, y calcular la frecuencia del cero en el semiplano derecho (RHPZ).

---

**Vienes de:** [Módulo 4: Convertidor DC-DC Reductor (Buck) en modo continuo y discontinuo](/curso/electronica-potencia/4).

**Sigues con:** [Módulo 6: Convertidores aislados: Flyback y Forward](/curso/electronica-potencia/6).

### Tema 1: Marco teórico y ecuaciones exactas · Integración · 30 min

#### 1.1 Convertidor Elevador (Boost) en CCM
Cuando el interruptor está en ON (\(D T_s\)), el inductor se carga con \(V_i\); cuando está en OFF (\((1-D)T_s\)), el inductor se descarga en serie con \(V_i\) hacia la salida (\(V_o - V_i\)). Del balance volt-segundo:
$$V_i D T_s + (V_i - V_o)(1 - D) T_s = 0 \implies V_o = \frac{V_i}{1 - D}$$

Por conservación de potencia ideal (\(V_i I_L = V_o I_o\)):
$$I_L = I_i = \frac{I_o}{1 - D}, \qquad \Delta I_L = \frac{V_i D}{L f_s}, \qquad \Delta V_o = \frac{I_o D}{C f_s}$$

#### 1.2 Límite de ganancia por resistencia parásita \(R_L\)
A diferencia del Buck, en el Boost la corriente \(I_L = I_o/(1-D)\) crece rápidamente cuando \(D \to 1\), haciendo que las pérdidas \(I_L^2 R_L\) colapsen la tensión de salida:
$$\frac{V_o}{V_i} = \frac{1}{1 - D} \cdot \frac{1}{1 + \dfrac{R_L}{R (1 - D)^2}}, \qquad \eta = \frac{1}{1 + \dfrac{R_L}{R (1 - D)^2}}$$

#### 1.3 Cero en el semiplano derecho (RHPZ)
Al aumentar \(D\) para elevar \(V_o\), el tiempo de descarga \((1-D)T_s\) se acorta y \(V_o\) cae inicialmente antes de que la corriente del inductor logre subir. Esta respuesta de **fase no mínima** aparece como un cero en el semiplano derecho:
$$\omega_{z,\text{RHP}} = \frac{R (1 - D)^2}{L} \implies f_{z,\text{RHP}} = \frac{R (1 - D)^2}{2\pi L}$$
El ancho de banda del lazo de control de tensión debe limitarse a \(f_c \lesssim f_{z,\text{RHP}} / 4\).

#### 1.4 Convertidor Buck-Boost (inversor de polaridad)
Almacena energía en el inductor durante ON (\(V_i\)) y la entrega invertida a la carga durante OFF (\(-V_o\)):
$$V_o = -V_i \frac{D}{1 - D}, \qquad I_L = \frac{I_o}{1 - D}, \qquad \Delta I_L = \frac{V_i D}{L f_s}$$

---

### Tema 2: Ejemplo resuelto · Integración · 25 min

Diseña un convertidor Boost en CCM para elevar \(V_i = 12\ \text{V}\) a \(V_o = 36\ \text{V}\) con \(P_o = 72\ \text{W}\) (\(I_o = 2{,}0\ \text{A}\), \(R = 18\ \Omega\)) a \(f_s = 100\ \text{kHz}\). Especifica \(\Delta I_L = 25\%\) de \(I_L\) y \(\Delta V_o \le 0{,}10\ \text{V}\). Calcula \(D\), \(I_L\), \(L\), \(C\) y la frecuencia del RHPZ.

**Solución paso a paso:**
1. **Ciclo útil y corriente media del inductor:**
   $$D = 1 - \frac{V_i}{V_o} = 1 - \frac{12}{36} = \frac{2}{3} \approx 0{,}6667$$
   $$I_L = \frac{I_o}{1 - D} = \frac{2{,}0}{1/3} = 6{,}0\ \text{A}$$
2. **Inductancia y capacitancia:**
   $$\Delta I_L = 0{,}25 \times 6{,}0 = 1{,}50\ \text{A} \implies L = \frac{V_i D}{\Delta I_L f_s} = \frac{12 \times (2/3)}{1{,}50 \times 100\times 10^3} \approx 53{,}33\ \mu\text{H}$$
   $$C \ge \frac{I_o D}{\Delta V_o f_s} = \frac{2{,}0 \times (2/3)}{0{,}10 \times 100\times 10^3} \approx 133{,}33\ \mu\text{F}$$
3. **Frecuencia del cero en el semiplano derecho (usando \(L = 53{,}33\ \mu\text{H}\)):**
   $$f_{z,\text{RHP}} = \frac{R (1 - D)^2}{2\pi L} = \frac{18 \times (1/3)^2}{2\pi \times 53{,}33\times 10^{-6}} = \frac{2{,}0}{3{,}351\times 10^{-4}} \approx 5968\ \text{Hz} \approx 5{,}97\ \text{kHz}$$

**Comprobación física:** La potencia de entrada \(12\ \text{V} \times 6{,}0\ \text{A} = 72\ \text{W}\) iguala a \(P_o\). El lazo de control no debe superar \(f_{z,\text{RHP}}/4 \approx 1{,}49\ \text{kHz}\) de ancho de banda para mantener margen de fase positivo.

---

#### Práctica guiada (predice antes de desplegar)

En el Boost del ejemplo anterior, si conectas un capacitor con \(\text{ESR} = 50\ \text{m}\Omega\), ¿el rizado por ESR sigue siendo \(\Delta I_L \cdot \text{ESR}\) como en el Buck?

<details>
<summary>Comprobar predicción</summary>

**No.** En el Boost, la corriente que entra al capacitor de salida es **pulsante** (salta de \(0\) cuando el MOSFET conduce a \(I_{L,\text{pico}} = 6{,}75\ \text{A}\) cuando el diodo conduce), por lo que el escalón de tensión por ESR es \(I_{L,\text{pico}} \cdot \text{ESR} = 6{,}75 \times 0{,}050 = 337{,}5\ \text{mV}\), mucho mayor que en un Buck.

</details>

---

#### Detecta el error

Un estudiante necesita elevar \(5\ \text{V}\) a \(60\ \text{V}\) (ganancia \(12\times\)) con un Boost simple y calcula \(D = 1 - 5/60 = 0{,}917\). En la práctica, el convertidor apenas llega a \(25\ \text{V}\) y el inductor se calienta excesivamente. ¿Qué pasó?

Con \(D = 0{,}917\), \((1-D)^2 = 0{,}00694\), lo que amplifica el término de pérdidas \(R_L / [R(1-D)^2]\) por un factor de \(144\). Incluso una resistencia parásita pequeña destruye la ganancia y la eficiencia. Para relaciones de elevación mayores a \(4\times\text{–}5\times\) se utilizan topologías aisladas (Flyback/Forward) o Boost con inductor acoplado.

---

### Tema 3: Ejercicios propuestos · Integración · 40 min

#### Ejercicio 1 (Nivel 1 · Convertidor Buck-Boost)
Un convertidor Buck-Boost ideal opera con \(V_i = 15\ \text{V}\), \(V_o = -24\ \text{V}\), carga \(R = 12\ \Omega\) y \(f_s = 50\ \text{kHz}\). Calcula el ciclo útil \(D\), la corriente media del inductor \(I_L\) y la inductancia \(L\) para un rizado \(\Delta I_L = 1{,}20\ \text{A}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Ciclo útil \(D\):**
   $$\frac{|V_o|}{V_i} = \frac{24}{15} = 1{,}60 = \frac{D}{1 - D} \implies D = \frac{1{,}60}{2{,}60} = \frac{8}{13} \approx 0{,}6154$$
2. **Corriente media del inductor:**
   $$I_o = \frac{|V_o|}{R} = \frac{24}{12} = 2{,}0\ \text{A}, \qquad I_L = \frac{I_o}{1 - D} = \frac{2{,}0}{5/13} = 5{,}20\ \text{A}$$
3. **Inductancia requerida:**
   $$L = \frac{V_i D}{\Delta I_L f_s} = \frac{15 \times (8/13)}{1{,}20 \times 50\times 10^3} = \frac{9{,}2308}{60\,000} \approx 153{,}85\ \mu\text{H}$$
4. **Comprobación física:** La potencia de salida es \(24 \times 2{,}0 = 48\ \text{W}\); la corriente media de entrada es \(I_i = D I_L = (8/13) \times 5{,}20 = 3{,}20\ \text{A}\), dando \(P_i = 15 \times 3{,}20 = 48\ \text{W}\).

</details>

#### Ejercicio 2 (Nivel 2 · Boost con pérdidas parásitas)
Un Boost con \(V_i = 12\ \text{V}\), \(R = 20\ \Omega\) y resistencia de devanado \(R_L = 0{,}50\ \Omega\) opera primero a \(D = 0{,}75\) y luego se sube a \(D = 0{,}90\). Calcula \(V_o\) y la eficiencia \(\eta\) en ambos puntos.

<details>
<summary>Ver solución paso a paso</summary>

1. **Para \(D = 0{,}75\) (\((1-D) = 0{,}25\)):**
   $$\frac{R_L}{R(1-D)^2} = \frac{0{,}50}{20 \times 0{,}25^2} = \frac{0{,}50}{1{,}25} = 0{,}40$$
   $$V_o = 12 \cdot \frac{1}{0{,}25} \cdot \frac{1}{1 + 0{,}40} = \frac{48}{1{,}40} \approx 34{,}29\ \text{V}, \qquad \eta = \frac{1}{1{,}40} \approx 71{,}43\%$$
2. **Para \(D = 0{,}90\) (\((1-D) = 0{,}10\)):**
   $$\frac{R_L}{R(1-D)^2} = \frac{0{,}50}{20 \times 0{,}10^2} = \frac{0{,}50}{0{,}20} = 2{,}50$$
   $$V_o = 12 \cdot \frac{1}{0{,}10} \cdot \frac{1}{1 + 2{,}50} = \frac{120}{3{,}50} \approx 34{,}29\ \text{V}, \qquad \eta = \frac{1}{3{,}50} \approx 28{,}57\%$$
3. **Comprobación física:** Entre \(D = 0{,}75\) y \(D = 0{,}90\), la tensión de salida queda exactamente igual (\(34{,}29\ \text{V}\)) porque se cruzó el máximo de la curva de ganancia no ideal, mientras la eficiencia se desploma al \(28{,}57\%\).

</details>

#### Ejercicio 3 (Nivel 3 · Frontera CCM/DCM y esfuerzos en Boost)
Un Boost con \(V_i = 24\ \text{V}\), \(V_o = 48\ \text{V}\), \(f_s = 100\ \text{kHz}\) y \(L = 40\ \mu\text{H}\) alimenta una carga \(I_o = 1{,}0\ \text{A}\). Calcula la corriente crítica \(I_{o,\text{crit}}\), verifica el modo de operación y determina la corriente pico \(I_{L,\text{pico}}\) y la tensión de bloqueo en MOSFET y diodo.

<details>
<summary>Ver solución paso a paso</summary>

1. **Ciclo útil y rizado:**
   $$D = 1 - \frac{24}{48} = 0{,}50, \qquad \Delta I_L = \frac{24 \times 0{,}50}{40\times 10^{-6} \times 100\times 10^3} = 3{,}0\ \text{A}$$
2. **Corriente crítica de salida:**
   $$I_{L,\text{crit}} = \frac{\Delta I_L}{2} = 1{,}50\ \text{A} \implies I_{o,\text{crit}} = I_{L,\text{crit}}(1 - D) = 1{,}50 \times 0{,}50 = 0{,}75\ \text{A}$$
3. **Esfuerzos con \(I_o = 1{,}0\ \text{A}\):**
   Como \(1{,}0\ \text{A} > 0{,}75\ \text{A}\), opera en **CCM**:
   $$I_L = \frac{I_o}{1 - D} = \frac{1{,}0}{0{,}50} = 2{,}0\ \text{A}, \qquad I_{L,\text{pico}} = 2{,}0 + \frac{3{,}0}{2} = 3{,}50\ \text{A}$$
   Tanto el MOSFET como el diodo deben soportar \(I_{\text{pico}} = 3{,}50\ \text{A}\) y \(V_{\text{bloqueo}} = V_o = 48\ \text{V}\).
4. **Comprobación física:** \(I_{L,\min} = 2{,}0 - 1{,}5 = 0{,}50\ \text{A} > 0\), confirmando operación en CCM cerca de la frontera.

</details>

---

## 6. Resumen de fórmulas

- Boost: \(V_o = \dfrac{V_i}{1-D}\), \(I_L = \dfrac{I_o}{1-D}\), \(f_{z,\text{RHP}} = \dfrac{R(1-D)^2}{2\pi L}\)
- Buck-Boost: \(V_o = -V_i \dfrac{D}{1-D}\), \(I_L = \dfrac{I_o}{1-D}\)

## 7. Bibliografía

- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Caps. 2, 3 y 8).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Cap. 6).
- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Cap. 5).

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ep5-boost
pregunta: Un convertidor Boost con \(V_{in}=12\) V y \(D=0.5\) entrega \(V_{out}=V_{in}/(1-D)\) = ... (V)
respuesta: 24
tolerancia: 1%
pista: \(V_{out}=V_{in}/(1-D)\).
paso: \(V_{out}=12/(1-0.5)=12/0.5\).
paso: Da 24 V.
```

```practica
id: ep5-buckboost
pregunta: Un Buck-Boost con \(V_{in}=10\) V y \(D=0.6\) da \(|V_{out}|=V_{in}\,D/(1-D)\) = ... (V)
respuesta: 15
tolerancia: 2%
pista: \(|V_{out}|=V_{in}\,D/(1-D)\).
paso: \(=10\times 0.6/(1-0.6)=6/0.4\).
paso: Da 15 V (con polaridad invertida).
```
