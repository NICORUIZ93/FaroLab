# Módulo 4: Convertidor DC-DC Reductor (Buck) en modo continuo y discontinuo

**Objetivo:** Derivar la relación de conversión del convertidor Buck en modo continuo (CCM) y discontinuo (DCM) mediante balance volt-segundo, dimensionar \(L\) y \(C\) considerando la ESR del capacitor, y evaluar el impacto de las resistencias parásitas.

---

**Vienes de:** [Módulo 3: Rectificadores no controlados y controlados (Tiristores/SCR)](/curso/electronica-potencia/3).

**Sigues con:** [Módulo 5: Convertidor DC-DC Elevador (Boost) y Buck-Boost](/curso/electronica-potencia/5).

### Antes de empezar: el problema en palabras y los símbolos

Enciende y apaga una bombilla muy rápido y la verás a media luz. El Buck hace eso con la tensión: conecta 24 V la mitad del tiempo y el resultado promedio es 12. La bobina y el capacitor son el filtro que convierte esos golpes en una tensión pareja.

| Símbolo | Qué es |
|---|---|
| \(\Delta I_L\) | Cuánto sube y baja la corriente de la bobina |
| CCM | La bobina nunca se queda sin corriente |
| DCM | Se vacía en cada ciclo: \(V_o\) deja de ser \(DV_i\) |
| ESR | Resistencia interna del capacitor |

### Tema 1: Balance volt-segundo y operación CCM/DCM del convertidor Buck · Aplicación · 30 min

#### Explicación

![Corriente triangular en el inductor de un convertidor Buck](/content/figures/eng-editorial/epot-buck-pwm.svg)

Observa cómo `i_L` sube mientras el interruptor conduce (`0..DT`) y baja durante el apagado (`DT..T`).

![Convertidor Buck síncrono](/content/figures/circuitos/electronica-potencia-m4-buck.svg)

El convertidor **Buck** reduce una tensión continua de entrada \(V_i\) a una tensión regulada \(V_o < V_i\) conmutando un interruptor principal (ciclo útil \(D = t_{\text{on}}/T_s\)) y un diodo o MOSFET síncrono de rueda libre, seguidos de un filtro pasa-bajos \(LC\).

**1.1 Modo de Conducción Continua (CCM)**
En CCM, la corriente del inductor \(i_L(t)\) nunca llega a cero. Aplicando el **balance volt-segundo** en estado estacionario (\(\langle v_L \rangle = 0\)):
$$(V_i - V_o) D T_s + (-V_o)(1 - D) T_s = 0 \implies V_o = D \cdot V_i$$

El rizado pico a pico de corriente en el inductor y de tensión en el capacitor ideal son:
$$\Delta I_L = \frac{(V_i - V_o) D}{L f_s} = \frac{V_o (1 - D)}{L f_s}, \qquad \Delta V_{o,C} = \frac{\Delta I_L}{8 C f_s}$$

En capacitores reales (especialmente electrolíticos), la **resistencia serie equivalente (ESR)** introduce un rizado adicional \(\Delta V_{o,\text{ESR}} = \Delta I_L \cdot \text{ESR}\), que a frecuencias altas suele dominar sobre \(\Delta V_{o,C}\).

**1.2 Frontera CCM/DCM y Modo Discontinuo (DCM)**
El convertidor entra en **DCM** cuando la corriente media de salida cae por debajo de la mitad del rizado (\(I_o < \Delta I_L / 2\)):
$$I_{o,\text{crit}} = \frac{V_o (1 - D)}{2 L f_s}, \qquad L_{\text{crit}} = \frac{(1 - D) R}{2 f_s}$$

Definiendo el parámetro adimensional \(K = \frac{2 L f_s}{R}\) y \(K_{\text{crit}}(D) = 1 - D\):
- Si \(K > K_{\text{crit}}\): **CCM** (\(M = V_o/V_i = D\)).
- Si \(K < K_{\text{crit}}\): **DCM**. La corriente sube durante \(D T_s\), baja a cero durante \(D_2 T_s = D \frac{V_i - V_o}{V_o} T_s\) y permanece en cero durante \((1 - D - D_2) T_s\). Resolviendo el balance de carga:
  $$M = \frac{V_o}{V_i} = \frac{2}{1 + \sqrt{1 + \dfrac{4 K}{D^2}}}$$

```animacion
buck-boost-simulador
```

#### Ejemplos

**Ejemplo resuelto.** Un buck ideal con 48 V de entrada y \(D=0{,}25\) entrega:

\[
V_o=DV_i=0{,}25\cdot48=12\ \text{V}
\]

#### Comprueba que funciona

```practica
id: ap-electronica-potencia-4-1
pregunta: Un convertidor buck ideal tiene 24 V de entrada y debe entregar 9 V. ¿Qué ciclo de trabajo necesita?
respuesta: 0,375
tolerancia: 1%
pista: En el buck \(V_o=DV_i\).
solucion: \(D=9/24=0{,}375\).
paso: En el buck \(V_o=DV_i\).
paso: \(D=9/24=0{,}375\).
```

---

### Tema 2: Diseño completo de inductor y capacitor para un Buck · Aplicación · 25 min

#### Explicación

#### Ejemplos

Diseña un convertidor Buck en CCM con \(V_i = 48\ \text{V}\), \(V_o = 12\ \text{V}\), \(I_o = 5{,}0\ \text{A}\) y \(f_s = 100\ \text{kHz}\). Se especifica un rizado de corriente \(\Delta I_L = 30\%\) de \(I_o\) y un rizado capacitivo \(\Delta V_{o,C} \le 24\ \text{mV}\). Después, verifica el rizado real usando un capacitor comercial de \(100\ \mu\text{F}\) con \(\text{ESR} = 10\ \text{m}\Omega\).

**Solución paso a paso:**
1. **Ciclo útil y rizado de corriente:**
   $$D = \frac{V_o}{V_i} = \frac{12}{48} = 0{,}25, \qquad \Delta I_L = 0{,}30 \times 5{,}0 = 1{,}50\ \text{A}$$
2. **Inductancia requerida:**
   $$L = \frac{(V_i - V_o) D}{\Delta I_L \cdot f_s} = \frac{(48 - 12) \times 0{,}25}{1{,}50 \times 100\times 10^3} = \frac{9{,}0}{150\,000} = 60{,}0\ \mu\text{H}$$

3. **Capacitancia mínima ideal:**
   $$C_{\min} = \frac{\Delta I_L}{8 \, \Delta V_{o,C} \, f_s} = \frac{1{,}50}{8 \times 0{,}024 \times 100\times 10^3} = 78{,}125\ \mu\text{F}$$
4. **Verificación con \(C = 100\ \mu\text{F}\) y \(\text{ESR} = 10\ \text{m}\Omega\):**
   $$\Delta V_{o,C} = \frac{1{,}50}{8 \times 100\times 10^{-6} \times 100\times 10^3} = 18{,}75\ \text{mV}$$
   $$\Delta V_{o,\text{ESR}} = \Delta I_L \cdot \text{ESR} = 1{,}50 \times 0{,}010 = 15{,}0\ \text{mV}$$

**Comprobación física:** La corriente mínima del inductor es \(I_{L,\min} = I_o - \Delta I_L/2 = 5{,}0 - 0{,}75 = 4{,}25\ \text{A} > 0\), confirmando CCM con amplio margen. Nótese que la ESR aporta casi tanto rizado (\(15\ \text{mV}\)) como la propia capacitancia (\(18{,}75\ \text{mV}\)).

---

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**

En el Buck del ejemplo anterior (\(L = 60\ \mu\text{H}\), \(V_i = 48\ \text{V}\), \(V_o = 12\ \text{V}\), \(f_s = 100\ \text{kHz}\)), si desconectas parte de la carga hasta que \(I_o\) baje a \(0{,}40\ \text{A}\) manteniendo \(D = 0{,}25\) fijo (lazo abierto), ¿qué ocurrirá con \(V_o\)?

<details>
<summary>Comprobar predicción</summary>

El límite CCM/DCM está en \(I_{o,\text{crit}} = \Delta I_L / 2 = 0{,}75\ \text{A}\). Al bajar a \(0{,}40\ \text{A}\), el convertidor entra en **DCM** y en lazo abierto \(V_o\) **sube** por encima de \(12\ \text{V}\) porque el inductor se descarga completamente antes de terminar \(T_s\).

</details>

---

**Detecta el error**

Un ingeniero sustituye el capacitor de salida por uno de \(470\ \mu\text{F}\) para reducir el rizado a la cuarta parte, pero en el osciloscopio el rizado \(\Delta V_o\) sigue casi igual. ¿Por qué?

Porque en ese punto de diseño el rizado está dominado por \(\Delta V_{o,\text{ESR}} = \Delta I_L \cdot \text{ESR}\), no por \(\Delta V_{o,C}\). Aumentar la capacitancia sin bajar la ESR (o sin poner capacitores cerámicos MLCC en paralelo) no reduce el escalón de tensión generado por la corriente triangular sobre la ESR.

![Dimensionamiento completo de inductor L y capacitor C de un convertidor Buck a partir del rizado de corriente ΔIL y de tensión ΔVo](/content/figures/eng-editorial/ep-m4-diseno-lc-buck.svg)

---

### Tema 3: Práctica de diseño y rizado en convertidores Buck · Aplicación · 40 min

#### Explicación

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Inductancia crítica CCM/DCM)**
Un convertidor Buck con \(V_i = 24\ \text{V}\), \(V_o = 12\ \text{V}\) y \(f_s = 200\ \text{kHz}\) debe permanecer en CCM hasta una corriente de carga mínima \(I_{o,\min} = 0{,}50\ \text{A}\) (\(R_{\max} = 24\ \Omega\)). Calcula la inductancia crítica \(L_{\text{crit}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Ciclo útil nominal:**
   $$D = \frac{V_o}{V_i} = \frac{12}{24} = 0{,}50$$
2. **Inductancia crítica:**
   $$L_{\text{crit}} = \frac{(1 - D) R_{\max}}{2 f_s} = \frac{(1 - 0{,}50) \times 24}{2 \times 200\times 10^3} = \frac{12}{400\,000} = 30{,}0\ \mu\text{H}$$
3. **Comprobación física:** Con \(L = 30\ \mu\text{H}\), \(\Delta I_L = \frac{12 \times 0{,}50}{30\times 10^{-6} \times 200\times 10^3} = 1{,}0\ \text{A}\), por lo que \(I_{o,\text{crit}} = \Delta I_L / 2 = 0{,}50\ \text{A}\). Coincidencia exacta.

</details>

**Ejercicio 2 (Nivel 2 · Análisis en Modo Discontinuo DCM)**
El Buck del Ejercicio 1 se arma con \(L = 10\ \mu\text{H}\) (\(< L_{\text{crit}}\)) y opera en lazo abierto con \(V_i = 24\ \text{V}\), \(D = 0{,}40\), \(f_s = 200\ \text{kHz}\) y carga \(R = 24\ \Omega\). Verifica que opera en DCM y calcula \(V_o\), la corriente pico \(I_{L,\text{pico}}\) y el intervalo de descarga \(D_2\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Verificación de modo:**
   $$K = \frac{2 L f_s}{R} = \frac{2 \times 10\times 10^{-6} \times 200\times 10^3}{24} = \frac{4}{24} \approx 0{,}1667$$
   Como \(K = 0{,}1667 < K_{\text{crit}} = 1 - D = 0{,}60\), el convertidor opera en **DCM**.
2. **Relación de conversión y tensión de salida:**
   $$M = \frac{2}{1 + \sqrt{1 + \dfrac{4 K}{D^2}}} = \frac{2}{1 + \sqrt{1 + \dfrac{4(1/6)}{0{,}40^2}}} = \frac{2}{1 + \sqrt{5{,}1667}} = \frac{2}{3{,}2730} \approx 0{,}6111$$
   $$V_o = M \cdot V_i = 0{,}6111 \times 24 \approx 14{,}67\ \text{V}$$
3. **Corriente pico e intervalo \(D_2\):**
   $$I_{L,\text{pico}} = \frac{(V_i - V_o) D}{L f_s} = \frac{(24 - 14{,}665) \times 0{,}40}{10\times 10^{-6} \times 200\times 10^3} \approx 1{,}867\ \text{A}$$
   $$D_2 = D \frac{V_i - V_o}{V_o} = 0{,}40 \times \frac{9{,}335}{14{,}665} \approx 0{,}2546$$
4. **Comprobación física:** La corriente media entregada a la carga por el área del triángulo es \(I_o = \frac{I_{L,\text{pico}}}{2}(D + D_2) = 0{,}9335 \times (0{,}40 + 0{,}2546) = 0{,}6110\ \text{A}\), idéntica a \(V_o/R = 14{,}665/24 = 0{,}6110\ \text{A}\). Además \(D + D_2 = 0{,}6546 < 1\).

</details>

#### Comprueba que funciona

**Ejercicio 3 (Nivel 3 · Buck síncrono con pérdidas parásitas)**
Un Buck síncrono con \(V_i = 24\ \text{V}\) entrega \(V_o = 5{,}0\ \text{V}\) a \(I_o = 10\ \text{A}\). El inductor tiene \(R_L = 30\ \text{m}\Omega\) y ambos MOSFETs tienen \(R_{DS(\text{on})} = 15\ \text{m}\Omega\). Calcula el ciclo útil real \(D\) necesario para mantener \(V_o = 5{,}0\ \text{V}\) y la eficiencia considerando pérdidas de conducción \(\eta_{\text{cond}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Resistencia equivalente serie:**
   En ambos subintervalos (\(D T_s\) y \((1-D)T_s\)), la corriente \(I_o\) atraviesa un MOSFET (\(15\ \text{m}\Omega\)) y el inductor (\(30\ \text{m}\Omega\)), por lo que \(R_{\text{eq}} = 15 + 30 = 45\ \text{m}\Omega = 0{,}045\ \Omega\).
2. **Balance volt-segundo real:**
   $$D (V_i - I_o R_{\text{eq}} - V_o) + (1 - D)(-I_o R_{\text{eq}} - V_o) = 0 \implies D V_i = V_o + I_o R_{\text{eq}}$$
   $$D = \frac{5{,}0 + 10 \times 0{,}045}{24} = \frac{5{,}45}{24} \approx 0{,}2271$$
3. **Eficiencia de conducción:**
   $$P_o = 5{,}0 \times 10 = 50{,}0\ \text{W}, \qquad P_{\text{cond}} = I_o^2 R_{\text{eq}} = 10^2 \times 0{,}045 = 4{,}50\ \text{W}$$
   $$\eta_{\text{cond}} = \frac{P_o}{P_o + P_{\text{cond}}} = \frac{50{,}0}{54{,}50} \approx 91{,}74\%$$
4. **Comprobación física:** El ciclo útil sube de \(0{,}2083\) (ideal) a \(0{,}2271\) para compensar la caída de \(0{,}45\ \text{V}\).

</details>

![Checklist de verificación para diseño y rizado en convertidores Buck: CCM vs DCM, esfuerzos de tensión y potencia](/content/figures/eng-editorial/ep-m4-guia-practica-buck.svg)

---

## Taller 4: Un cargador de 12 V a 5 V, de la cuenta a la simulación

> **Qué vas a resolver:** un Buck de 12 V a 5 V y 3 A, a 300 kHz. Eliges bobina y capacitor, y una simulación ciclo por ciclo dice si acertaste.

### Paso 1. La bobina

\(D = \frac5{12} = 0{,}417\). Rizado del 30 %: 0,9 A.

\[
L = \frac{(12-5)\cdot0{,}417}{0{,}9\cdot300\,000} = 10{,}8\ \mu\text{H}
\]

Se usa 10 µH: \(\Delta I_L = 0{,}972\) A. La bobina debe aguantar el pico sin saturarse: \(3+0{,}486 = 3{,}49\) A.

### Paso 2. El capacitor

Con 47 µF cerámicos y 3 mΩ de ESR:

- Por carga: \(\frac{0{,}972}{8\cdot47\cdot10^{-6}\cdot300\,000} = 8{,}6\) mV
- Por ESR: \(0{,}972\cdot0{,}003 = 2{,}9\) mV

### Paso 3. El límite

Sigue en CCM mientras \(I_o > \frac{0{,}972}{2} = 0{,}49\) A. Con el teléfono ya cargado baja de ahí: entra en DCM y el control tiene que reducir \(D\).

### Paso 4. Compruébalo

`taller4.py`

```python
import numpy as np
import matplotlib.pyplot as plt

Vi, fs, L, C, ESR = 12, 300e3, 10e-6, 47e-6, 0.003
N = 400                                              # pasos por ciclo
dt = 1 / fs / N
def simular(D, R, ciclos=900):
    il, vc, I, V = 0.0, 5.0, [], []
    for k in range(ciclos * N):
        cerrado = (k % N) < D * N
        vo = (vc + ESR * il) / (1 + ESR / R)
        il += dt * ((Vi if cerrado else 0) - vo) / L if (il > 0 or cerrado) else 0
        il = max(il, 0.0)                            # el diodo no deja que se devuelva
        vc += dt * (il - vo / R) / C
        if k >= (ciclos - 3) * N:
            I.append(il)
            V.append(vo)
    return np.array(I), np.array(V)

for nombre, R in (("3 A", 5 / 3), ("0,1 A", 50)):
    I, V = simular(5 / 12, R)
    print(f"carga de {nombre}: Vo = {V.mean():.2f} V   rizado = {1000 * np.ptp(V):.1f} mV   corriente entre {I.min():.2f} y {I.max():.2f} A   {'CCM' if I.min() > 0 else 'DCM'}")
    plt.plot(np.arange(len(I)) * dt * 1e6, I, label=f"carga de {nombre}")
plt.xlabel("tiempo (µs)")
plt.ylabel("corriente en la bobina (A)")
plt.legend()
plt.savefig("m4-buck.png")
```

```bash
python3 taller4.py
```

```salida
carga de 3 A: Vo = 5.01 V   rizado = 8.9 mV   corriente entre 2.52 y 3.49 A   CCM
carga de 0,1 A: Vo = 8.16 V   rizado = 6.0 mV   corriente entre 0.00 y 0.53 A   DCM
```

![Con 3 A la corriente ondula sin tocar cero; con 0,1 A se vacía en cada ciclo](./figures/m4-buck.png)

Con el mismo \(D\) y poca carga, la salida subió por encima de 5 V. Por eso un Buck sin control puede dañar lo que alimenta cuando lo que alimenta deja de consumir.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(L = 10{,}8\) mH | Usaste 300 en vez de 300 000 | Frecuencia en hertz. |
| La bobina se calienta y el rizado se dispara | Se satura en el pico | Compra por corriente de **saturación**, no por la promedio. |
| \(V_o\) sube sin carga | Entró en DCM con \(D\) fijo | Hace falta el lazo de control del módulo 7. |

## 6. Resumen de fórmulas

- CCM: \(V_o = D V_i\), \(\Delta I_L = \dfrac{(V_i - V_o)D}{L f_s}\), \(\Delta V_{o,C} = \dfrac{\Delta I_L}{8 C f_s}\)
- Frontera: \(L_{\text{crit}} = \dfrac{(1-D)R}{2 f_s}\), \(K = \dfrac{2 L f_s}{R}\)
- DCM: \(\dfrac{V_o}{V_i} = \dfrac{2}{1 + \sqrt{1 + 4K/D^2}}\)

## 7. Bibliografía

- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Caps. 2, 3 y 5).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Cap. 6).
- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Cap. 5).

## Autoevaluación del capítulo

```practica
id: ep4-buck
pregunta: Un convertidor Buck en modo continuo con \(V_{in}=24\) V y ciclo de trabajo \(D=0.4\) entrega \(V_{out}=D\cdot V_{in}\) = ... (V)
respuesta: 9.6
tolerancia: 1%
pista: \(V_{out}=D\,V_{in}\).
paso: \(V_{out}=0.4\times 24\).
paso: Da 9.6 V.
```

```practica
id: ep4-reductor
pregunta: El Buck es un convertidor...
opciones:
- Elevador (sube el voltaje)
- [x] Reductor: su salida es siempre menor o igual que la entrada
- Inversor de AC
- Aislado
pista: \(V_{out}=D\,V_{in}\) con \(0\le D\le 1\).
paso: Como \(D\) está entre 0 y 1, \(V_{out}\le V_{in}\).
paso: Por eso el Buck es reductor.
```
