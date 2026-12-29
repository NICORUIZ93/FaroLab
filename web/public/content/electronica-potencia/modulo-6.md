# Módulo 6: Convertidores aislados: Flyback y Forward

**Objetivo:** Dimensionar convertidores aislados Flyback y Forward con transformadores de alta frecuencia, calcular la relación de espiras \(n = N_p/N_s\), el devanado de desmagnetización y las redes *snubber* RCD para controlar la sobretensión por inductancia de dispersión \(L_{lk}\).

---

**Vienes de:** [Módulo 5: Convertidor DC-DC Elevador (Boost) y Buck-Boost](/curso/electronica-potencia/5).

**Sigues con:** [Módulo 7: Modulación por Ancho de Pulso (PWM) y control modo voltaje/corriente](/curso/electronica-potencia/7).

### Antes de empezar: el problema en palabras y los símbolos

El cargador de tu teléfono toma la tensión del tomacorriente y aun así puedes tocar el cable sin peligro. Entre los dos lados no hay ningún conductor: la energía cruza por el **campo magnético** de un transformador pequeño. En el Flyback, el transformador primero se carga y después entrega.

| Símbolo | Qué es |
|---|---|
| \(n\) | Relación de vueltas: primario entre secundario |
| \(nV_o\) | Tensión de salida «vista» desde el primario |
| \(L_{lk}\) | Dispersión: la parte del campo que no llega al secundario |
| Snubber | Red que recoge esa energía perdida |

### Tema 1: Topologías aisladas Flyback y Forward con red snubber RCD · Integración · 30 min

#### Explicación

![Topología aislada Flyback con transformador acoplado y red snubber RCD](/content/figures/eng-editorial/epot-m6-flyback-snubber.svg)

El aislamiento galvánico de alta frecuencia (\(20\text{–}200\ \text{kHz}\)) reduce drásticamente el tamaño del núcleo respecto a los transformadores de \(50/60\ \text{Hz}\).

**1.1 Convertidor Flyback (Buck-Boost aislado)**
Su núcleo almacena energía magnética en la inductancia magnetizante \(L_m\) durante ON y la entrega al secundario durante OFF (devanados en contrafase):
$$V_o = V_i \frac{D}{n(1 - D)}, \qquad n = \frac{N_p}{N_s}$$
Durante OFF, el MOSFET soporta la entrada más la tensión de salida reflejada \(V_{RO} = n V_o\):
$$V_{DS,\text{ideal}} = V_i + n V_o$$

La inductancia de dispersión \(L_{lk}\) no acoplada al secundario genera un pico de tensión al apagar el MOSFET. Un **snubber RCD** fijado a \(V_{\text{clamp}} > n V_o\) disipa esa energía:
$$P_{\text{snubber}} = \frac{1}{2} L_{lk} I_{\text{pk}}^2 f_s \frac{V_{\text{clamp}}}{V_{\text{clamp}} - n V_o}, \qquad R_{\text{snub}} = \frac{V_{\text{clamp}}^2}{P_{\text{snubber}}}, \qquad C_{\text{snub}} = \frac{V_{\text{clamp}}}{\Delta V_{\text{clamp}} R_{\text{snub}} f_s}$$

**1.2 Convertidor Forward (Buck aislado)**
Transfiere energía al secundario **simultáneamente** durante ON (devanados en fase). Requiere un filtro \(L_o C_o\) en la salida y un tercer devanado de desmagnetización \(N_r\) para devolver el flujo del núcleo a cero durante OFF:
$$V_o = V_i \frac{N_s}{N_p} D$$
Con \(N_r = N_p\), el tiempo de desmagnetización iguala a \(t_{\text{on}}\), imponiendo \(D_{\max} < 0{,}50\) y un esfuerzo de tensión \(V_{DS,\max} = 2 V_i\).

#### Ejemplos

**Ejemplo resuelto.** Un buck-boost ideal con 24 V y \(D=0{,}5\) entrega una salida invertida:

\[
V_o=-\dfrac{D}{1-D}V_i=-\dfrac{0{,}5}{0{,}5}\cdot24=-24\ \text{V}
\]

#### Comprueba que funciona

```practica
id: ap-electronica-potencia-6-1
pregunta: Un buck-boost ideal recibe 15 V con \(D=0{,}4\). ¿Cuál es el módulo de la salida?
respuesta: 10
unidad: V
tolerancia: 1%
pista: El módulo es \(V_iD/(1-D)\).
solucion: \(15\cdot0{,}4/0{,}6=10\) V, con polaridad invertida.
paso: El módulo es \(V_iD/(1-D)\).
paso: \(15\cdot0{,}4/0{,}6=10\) V, con polaridad invertida.
```

---

### Tema 2: Cálculo de relación de espiras y snubber en fuente Flyback · Integración · 25 min

#### Explicación

#### Ejemplos

Diseña un Flyback en CCM con \(V_i = 150\ \text{V}\), \(V_o = 12\ \text{V}\), \(P_o = 36\ \text{W}\) (\(I_o = 3{,}0\ \text{A}\)), \(f_s = 100\ \text{kHz}\) y \(n = N_p/N_s = 10\). Calcula \(D\), \(V_{DS,\text{ideal}}\), \(I_{Lm}\) y \(L_m\) para \(\Delta I_{Lm} = 40\%\) de \(I_{Lm}\).

**Solución paso a paso:**
1. **Ciclo útil \(D\):**
   $$\frac{V_o}{V_i} = \frac{12}{150} = 0{,}08 = \frac{D}{10(1 - D)} \implies 0{,}8(1 - D) = D \implies 1{,}8 D = 0{,}8 \implies D = \frac{4}{9} \approx 0{,}4444$$
2. **Tensión reflejada y esfuerzo ideal en el MOSFET:**
   $$V_{RO} = n V_o = 10 \times 12 = 120\ \text{V} \implies V_{DS,\text{ideal}} = 150 + 120 = 270\ \text{V}$$

3. **Corriente magnetizante e inductancia \(L_m\):**
   Con \(P_i = P_o = 36\ \text{W}\), \(I_{i,\text{avg}} = \frac{36}{150} = 0{,}24\ \text{A}\). Como \(I_{i,\text{avg}} = D I_{Lm}\):
   $$I_{Lm} = \frac{0{,}24}{4/9} = 0{,}54\ \text{A}, \qquad \Delta I_{Lm} = 0{,}40 \times 0{,}54 = 0{,}216\ \text{A}$$
   $$L_m = \frac{V_i D}{\Delta I_{Lm} f_s} = \frac{150 \times (4/9)}{0{,}216 \times 100\times 10^3} = \frac{66{,}67}{21\,600} \approx 3{,}086\ \text{mH}$$

**Comprobación física:** \(I_{Lm,\min} = 0{,}54 - 0{,}108 = 0{,}432\ \text{A} > 0\) (CCM confirmado). Con el pico de \(L_{lk}\), se debe elegir un MOSFET de al menos \(500\text{–}600\ \text{V}\).

---

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**

En el convertidor Forward con \(N_r = N_p\), ¿qué le ocurre al núcleo si el controlador intenta operar a \(D = 0{,}60\)?

<details>
<summary>Comprobar predicción</summary>

El tiempo de apagado \((1 - D)T_s = 0{,}40\,T_s\) es menor que \(t_{\text{on}} = 0{,}60\,T_s\), por lo que el devanado de desmagnetización no alcanza a resetear el flujo antes del siguiente ciclo. El flujo magnético escala ciclo a ciclo hasta **saturar el núcleo** y destruir el MOSFET.

</details>

---

**Detecta el error**

Un diseñador construye un transformador Flyback sin entrehierro (*air gap*) en un núcleo de ferrita cerrado porque quiere maximizar \(L_m\). Al probarlo a media carga, la corriente primaria se dispara y el MOSFET explota. ¿Por qué?

La ferrita tiene una permeabilidad muy alta (\(\mu_r \approx 2000\)) y una densidad de flujo de saturación baja (\(B_{\text{sat}} \approx 0{,}35\ \text{T}\)). En un Flyback existe corriente DC neta (\(I_{Lm}\)) que satura la ferrita con pocos amperio-vuelta si no hay entrehierro. El **entrehierro** almacena la mayor parte de la energía magnética y eleva la corriente de saturación.

![Convertidor aislado Flyback mostrando la relación de espiras n = Np/Ns, la tensión reflejada VOR y el snubber RCD contra picos de fuga](/content/figures/eng-editorial/ep-m6-flyback-espiras-snubber.svg)

---

### Tema 3: Práctica de convertidores aislados Flyback y Forward · Integración · 40 min

#### Explicación

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Convertidor Forward)**
Un convertidor Forward con \(V_i = 48\ \text{V}\), \(V_o = 5{,}0\ \text{V}\), \(I_o = 20\ \text{A}\), \(N_p/N_s = 4\), \(N_r = N_p\) y \(f_s = 150\ \text{kHz}\) requiere un rizado en el inductor de salida de \(\Delta I_{Lo} = 4{,}0\ \text{A}\). Calcula \(D\), \(V_{DS,\max}\) y \(L_o\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Ciclo útil y verificación de reset:**
   $$V_o = V_i \frac{N_s}{N_p} D \implies 5{,}0 = 48 \times \frac{1}{4} D = 12 D \implies D = \frac{5}{12} \approx 0{,}4167 < 0{,}50$$
2. **Tensión máxima en el MOSFET:**
   $$V_{DS,\max} = V_i \left(1 + \frac{N_p}{N_r}\right) = 2 V_i = 96\ \text{V}$$
3. **Inductancia de salida \(L_o\):**
   $$L_o = \frac{(V_i \frac{N_s}{N_p} - V_o) D}{\Delta I_{Lo} f_s} = \frac{(12 - 5) \times (5/12)}{4{,}0 \times 150\times 10^3} = \frac{2{,}9167}{600\,000} \approx 4{,}86\ \mu\text{H}$$
4. **Comprobación física:** \(D = 0{,}4167\) deja un margen de \(8{,}3\%\) respecto al límite de \(0{,}50\) para la desmagnetización completa del núcleo.

</details>

**Ejercicio 2 (Nivel 2 · Red Snubber RCD en Flyback)**
Un Flyback tiene \(n V_o = 100\ \text{V}\), \(L_{lk} = 12\ \mu\text{H}\), \(I_{\text{pk}} = 4{,}5\ \text{A}\) y \(f_s = 65\ \text{kHz}\). Se diseña el *clamp* RCD para fijar \(V_{\text{clamp}} = 160\ \text{V}\) con rizado \(\Delta V_{\text{clamp}} = 8{,}0\ \text{V}\). Calcula \(P_{\text{snubber}}\), \(R_{\text{snub}}\) y \(C_{\text{snub}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Potencia disipada en el snubber:**
   $$P_{\text{snubber}} = \frac{1}{2} L_{lk} I_{\text{pk}}^2 f_s \frac{V_{\text{clamp}}}{V_{\text{clamp}} - n V_o} = 0{,}5 (12\times 10^{-6})(4{,}5)^2 (65\times 10^3) \frac{160}{160 - 100} = 7{,}8975 \times \frac{160}{60} = 21{,}06\ \text{W}$$
2. **Resistencia y capacitancia del snubber:**
   $$R_{\text{snub}} = \frac{V_{\text{clamp}}^2}{P_{\text{snubber}}} = \frac{160^2}{21{,}06} \approx 1215{,}6\ \Omega$$
   $$C_{\text{snub}} = \frac{V_{\text{clamp}}}{\Delta V_{\text{clamp}} R_{\text{snub}} f_s} = \frac{160}{8{,}0 \times 1215{,}6 \times 65\times 10^3} \approx 253{,}1\ \text{nF}$$
3. **Comprobación física:** Disipar \(21{,}06\ \text{W}\) en un resistor es elevado; en diseño real indica que conviene reducir \(L_{lk}\) (devanado intercalado) o subir \(V_{\text{clamp}}\) (si la tensión del MOSFET lo permite) para disminuir el factor \(\frac{V_{\text{clamp}}}{V_{\text{clamp}} - n V_o}\).

</details>

#### Comprueba que funciona

**Ejercicio 3 (Nivel 3 · Núcleo magnético para Flyback en DCM)**
Un Flyback en DCM entrega \(P_o = 25\ \text{W}\) con eficiencia \(\eta = 85\%\), \(V_{i,\min} = 100\ \text{V}\), \(D_{\max} = 0{,}45\) y \(f_s = 100\ \text{kHz}\). Se utiliza un núcleo con área efectiva \(A_e = 60\ \text{mm}^2\) y densidad de flujo pico \(B_{\text{pk}} = 0{,}25\ \text{T}\). Calcula \(P_i\), \(L_m\), \(I_{\text{pk}}\) y el número mínimo de espiras primarias \(N_{p,\min}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Potencia de entrada e inductancia magnetizante en DCM:**
   $$P_i = \frac{P_o}{\eta} = \frac{25}{0{,}85} \approx 29{,}41\ \text{W}$$
   En DCM, toda la energía \(\frac{1}{2} L_m I_{\text{pk}}^2\) se transfiere cada ciclo y \(I_{\text{pk}} = \frac{V_{i,\min} D_{\max}}{L_m f_s}\):
   $$P_i = \frac{(V_{i,\min} D_{\max})^2}{2 L_m f_s} \implies L_m = \frac{(100 \times 0{,}45)^2}{2 \times 29{,}412 \times 100\times 10^3} = \frac{2025}{5{,}8824\times 10^6} \approx 344{,}25\ \mu\text{H}$$
2. **Corriente pico primaria:**
   $$I_{\text{pk}} = \frac{100 \times 0{,}45}{344{,}25\times 10^{-6} \times 100\times 10^3} \approx 1{,}307\ \text{A}$$
3. **Número mínimo de espiras primarias (ley de Faraday):**
   $$N_{p,\min} = \frac{L_m I_{\text{pk}}}{A_e B_{\text{pk}}} = \frac{344{,}25\times 10^{-6} \times 1{,}3072}{60\times 10^{-6} \times 0{,}25} = \frac{450\times 10^{-6}}{15\times 10^{-6}} = 30\ \text{espiras}$$
4. **Comprobación física:** Con \(N_p = 30\) espiras, \(V_{i,\min} D_{\max} / (N_p f_s A_e) = 0{,}25\ \text{T} < B_{\text{sat}} \approx 0{,}35\ \text{T}\) de la ferrita a \(100^\circ\text{C}\).

</details>

![Comparación técnica entre topologías aisladas Flyback y Forward: almacenamiento de energía, rango de potencia y reset del núcleo](/content/figures/eng-editorial/ep-m6-guia-flyback-forward.svg)

---

## Taller 6: Diseñar un cargador de 5 V y 2 A

> **Qué vas a resolver:** un Flyback desde 160 V continuos (120 V rectificados) hasta 5 V. Eliges \(n\) para no reventar un MOSFET de 600 V, y calculas el *snubber*.

### Paso 1. Elegir \(n\)

El MOSFET soporta \(V_i+nV_o\) más el pico de dispersión. Con red alta llega a 190 V. Si \(nV_o = 75\) V (contando 0,5 V del diodo, \(n = \frac{75}{5{,}5} = 13{,}6\)), queda en 265 V más el pico. Hay margen.

### Paso 2. Ciclo útil

\[
D = \frac{nV_o}{V_i+nV_o} = \frac{75}{160+75} = 0{,}319
\]

### Paso 3. Corrientes, en modo discontinuo

Con 80 % de eficiencia: \(P_i = 12{,}5\) W. A 65 kHz, cada ciclo mueve \(\frac{12{,}5}{65\,000} = 192\ \mu\text{J}\). El pico es \(I_{pk} = \frac{2P_i}{V_iD} = \frac{25}{51{,}1} = 0{,}49\) A, y \(L_m = \frac{V_iD}{I_{pk}f_s} = \frac{51{,}1}{0{,}49\cdot65\,000} = 1{,}6\) mH.

### Paso 4. El snubber

Con 3 % de dispersión: 48 µH. Fijando 150 V:

\[
P = \frac12\cdot48\cdot10^{-6}\cdot0{,}49^2\cdot65\,000\cdot\frac{150}{150-75} = 0{,}75\ \text{W}
\]

Sin él, el pico podría superar los 600 V.

### Paso 5. Compruébalo

`taller6.py`

```python
import numpy as np

Vi, fs, Vr, Po = 160, 65e3, 75, 10
Pi = Po / 0.8
D = Vr / (Vi + Vr)
Ipk = 2 * Pi / (Vi * D)
Lm = Vi * D / (Ipk * fs)
print(f"D = {D:.3f}   Ipk = {Ipk:.2f} A   Lm = {Lm * 1e3:.2f} mH   energía por ciclo = {0.5 * Lm * Ipk**2 * 1e6:.0f} µJ (hacen falta {Pi / fs * 1e6:.0f})")

Llk, Coss = 0.03 * Lm, 50e-12                        # Coss: capacitancia del MOSFET apagado
pico = 190 + Vr + Ipk * np.sqrt(Llk / Coss)
print(f"sin snubber, el MOSFET vería {pico:.0f} V")
Vc = 150
Ps = 0.5 * Llk * Ipk**2 * fs * Vc / (Vc - Vr)
print(f"con snubber a {Vc} V: ve {190 + Vc} V y disipa {Ps:.2f} W   R = {Vc**2 / Ps / 1000:.0f} kΩ")

for n in (5, 13.6, 30):
    print(f"n = {n}: D = {n * 5.5 / (Vi + n * 5.5):.2f}   MOSFET sin contar el pico = {190 + n * 5.5:.0f} V   diodo de salida = {5 + 190 / n:.0f} V")
```

```bash
python3 taller6.py
```

```salida
D = 0.319   Ipk = 0.49 A   Lm = 1.60 mH   energía por ciclo = 192 µJ (hacen falta 192)
sin snubber, el MOSFET vería 745 V
con snubber a 150 V: ve 340 V y disipa 0.75 W   R = 30 kΩ
n = 5: D = 0.15   MOSFET sin contar el pico = 218 V   diodo de salida = 43 V
n = 13.6: D = 0.32   MOSFET sin contar el pico = 265 V   diodo de salida = 19 V
n = 30: D = 0.51   MOSFET sin contar el pico = 355 V   diodo de salida = 11 V
```

La última parte muestra el equilibrio: con \(n\) grande sufre el MOSFET, con \(n\) pequeña sufre el diodo.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(n = 32\) | Dividiste 160 entre 5 | Un Flyback no es un transformador normal: también manda \(D\). |
| El MOSFET se quema al encender | No contaste la dispersión | El *snubber* no es opcional. |
| \(P\) del snubber negativa | \(V_{clamp}<nV_o\) | Debe ser mayor que \(nV_o\), o se roba la energía de la salida. |

## 6. Resumen de fórmulas

- Flyback CCM: \(V_o = V_i \dfrac{D}{n(1-D)}\), \(V_{DS,\text{ideal}} = V_i + n V_o\)
- Snubber RCD: \(P_{\text{snub}} = \frac{1}{2} L_{lk} I_{\text{pk}}^2 f_s \dfrac{V_{\text{clamp}}}{V_{\text{clamp}} - n V_o}\)
- Forward (\(N_r = N_p\)): \(V_o = V_i \dfrac{N_s}{N_p} D\), \(D < 0{,}5\), \(V_{DS,\max} = 2 V_i\)

## 7. Bibliografía

- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Caps. 6 y 13–15).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Cap. 7).
- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Cap. 5).

## Autoevaluación del capítulo

```practica
id: ep6-flyback
pregunta: ¿Qué aporta un convertidor AISLADO como el Flyback frente a un Buck/Boost?
opciones:
- Mayor velocidad
- [x] Aislamiento galvánico entre entrada y salida (por el transformador), por seguridad
- Menos componentes
- No necesita control
pista: El transformador separa eléctricamente los dos lados.
paso: Buck/Boost comparten referencia entre entrada y salida.
paso: El Flyback usa un transformador que aísla galvánicamente ambos lados.
```

```practica
id: ep6-transformador
pregunta: En el Flyback, la relación de vueltas del transformador sirve para...
opciones:
- Medir temperatura
- [x] Escalar el voltaje y ajustar el rango de salida además del ciclo de trabajo
- Rectificar
- Disipar calor
pista: El transformador multiplica/divide el voltaje según sus vueltas.
paso: Además de D, la relación de vueltas escala el voltaje.
paso: Permite salidas muy distintas a la entrada y múltiples salidas.
```
