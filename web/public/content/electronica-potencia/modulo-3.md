# Módulo 3: Rectificadores no controlados y controlados (Tiristores/SCR)

**Objetivo:** Analizar y dimensionar puentes rectificadores monofásicos y trifásicos (con diodos y tiristores SCR), calcular el rizado con filtro capacitivo, la degradación del factor de potencia y la caída de tensión por inductancia de conmutación \(L_c\).

---

**Vienes de:** [Módulo 2: Cálculo térmico, disipadores y circuitos de disparo (Gate Drivers)](/curso/electronica-potencia/2).

**Sigues con:** [Módulo 4: Convertidor DC-DC Reductor (Buck) en modo continuo y discontinuo](/curso/electronica-potencia/4).

### Antes de empezar: el problema en palabras y los símbolos

Un rectificador convierte la onda que sube y baja en algo que solo va en un sentido. Con diodos obtienes lo que salga. Con tiristores (SCR) tú decides **cuándo** empieza a conducir en cada ciclo: mientras más esperas, menos tensión entregas. Así funciona un cargador industrial o el control de un motor grande.

| Símbolo | Qué es |
|---|---|
| \(V_m\) | Pico de la onda |
| \(\alpha\) | Ángulo de disparo: cuánto se espera |
| Carga inductiva | Mantiene la corriente aunque la tensión baje |
| PF | Factor de potencia, contando también los armónicos |

### Tema 1: Rectificación no controlada, filtrado capacitivo y ángulo α en SCR · Aplicación · 30 min

#### Explicación

![Forma de onda de rectificador controlado con tiristor SCR y ángulo de disparo α](/content/figures/eng-editorial/epot-m3-scr-angulo-disparo.svg)

**1.1 Rectificadores no controlados (puente de diodos)**

- **Monofásico de onda completa con carga resistiva/inductiva:**
  $$V_{\text{dc,ideal}} = \frac{2 V_m}{\pi}, \qquad V_m = \sqrt{2} V_{\text{rms}}$$
- **Monofásico con filtro capacitivo \(C\):** el capacitor se carga cerca del pico \(V_{\text{pico}} = V_m - 2 V_F\) y se descarga a corriente aproximadamente constante \(I_{\text{dc}}\) durante \(\Delta t \approx \frac{1}{2f}\):
  $$\Delta V_{\text{pp}} \approx \frac{I_{\text{dc}}}{2 f C}, \qquad V_{\text{dc}} \approx V_{\text{pico}} - \frac{\Delta V_{\text{pp}}}{2}$$
- **Trifásico de 6 pulsos (con corriente continua \(I_{\text{dc}}\) constante):**
  $$V_{\text{dc,ideal}} = \frac{3 V_{m,LL}}{\pi} = \frac{3 \sqrt{2} V_{LL,\text{rms}}}{\pi} \approx 1{,}3505 \, V_{LL,\text{rms}}$$
  Cada diodo conduce \(120^\circ\) por ciclo (\(1/3\) del periodo): \(I_{D,\text{avg}} = \frac{I_{\text{dc}}}{3}\) e \(I_{D,\text{rms}} = \frac{I_{\text{dc}}}{\sqrt{3}}\).

La corriente eficaz de línea es \(I_{L,\text{rms}} = I_{\text{dc}}\sqrt{\frac{2}{3}}\) y el factor de potencia teórico es \(\text{PF} = \frac{3}{\pi} \approx 0{,}9549\).

**1.2 Rectificadores controlados por fase (SCR)**

Disparando los tiristores con un ángulo de retardo \(\alpha\) respecto al cruce natural (con carga altamente inductiva que mantiene \(I_{\text{dc}}\) continua):
- **Puente monofásico totalmente controlado:**
  $$V_{\text{dc}} = \frac{2 V_m}{\pi} \cos\alpha, \qquad I_{s,\text{rms}} = I_{\text{dc}}, \qquad I_{1,\text{rms}} = \frac{2\sqrt{2}}{\pi} I_{\text{dc}}$$
  $$\text{PF} = \frac{2\sqrt{2}}{\pi} \cos\alpha, \qquad Q_1 = V_{s,\text{rms}} I_{1,\text{rms}} \sin\alpha$$
- **Puente trifásico totalmente controlado:**
  $$V_{\text{dc}} = \frac{3 V_{m,LL}}{\pi} \cos\alpha$$

**1.3 Efecto de la inductancia de conmutación (\(L_c\)) — Traslape (*Overlap*)**
En redes reales, la inductancia de línea \(L_c\) impide que la corriente cambie instantáneamente entre fases, creando un ángulo de traslape \(u\) durante el cual dos diodos/SCR de un mismo riel conducen simultáneamente y cortocircuitan momentáneamente dos fases:
$$\Delta V_u = \frac{3 \omega L_c I_{\text{dc}}}{\pi}, \qquad V_{\text{dc}} = \frac{3 V_{m,LL}}{\pi}\cos\alpha - \frac{3 \omega L_c I_{\text{dc}}}{\pi}$$
$$\cos(\alpha + u) = \cos\alpha - \frac{2 \omega L_c I_{\text{dc}}}{\sqrt{2} V_{LL,\text{rms}}}$$

#### Ejemplos

**Ejemplo resuelto.** Un rectificador de media onda con carga resistiva y 100 V de pico, sin contar la caída del diodo, da un valor medio de:

\[
V_{dc}=\dfrac{V_m}{\pi}=\dfrac{100}{\pi}\approx31{,}8\ \text{V}
\]

#### Comprueba que funciona

```practica
id: ap-electronica-potencia-3-1
pregunta: Un rectificador de onda completa con carga resistiva recibe 120 V eficaces e ignora las caídas. ¿Cuál es la tensión media de salida?
respuesta: 108
unidad: V
tolerancia: 1%
pista: El valor medio es \(2V_m/\pi\).
solucion: \(V_m=169{,}7\) V y \(V_{dc}\approx108\) V.
paso: El valor medio es \(2V_m/\pi\).
paso: \(V_m=169{,}7\) V y \(V_{dc}\approx108\) V.
```

---

### Tema 2: Tensión media y factor de potencia en puente trifásico · Aplicación · 25 min

#### Explicación

#### Ejemplos

Un puente rectificador trifásico de 6 pulsos (diodos con caída \(V_F = 1{,}0\ \text{V}\) cada uno) se alimenta de una red de \(V_{LL,\text{rms}} = 400\ \text{V}\) a \(50\ \text{Hz}\) (\(L_c \approx 0\)) y alimenta una carga altamente inductiva con \(I_{\text{dc}} = 40\ \text{A}\). Calcula \(V_{\text{dc}}\), \(I_{D,\text{rms}}\), \(P_{\text{dc}}\), \(I_{L,\text{rms}}\) y el factor de potencia ideal \(\text{PF}\) (sin contar las caídas \(V_F\)).

**Solución paso a paso:**

1. **Tensión DC de salida:**
   $$V_{m,LL} = 400\sqrt{2} \approx 565{,}69\ \text{V}$$
   $$V_{\text{dc,ideal}} = \frac{3 \times 565{,}69}{\pi} \approx 540{,}19\ \text{V}$$
   Restando los 2 diodos que conducen en serie en todo instante:
   $$V_{\text{dc}} = 540{,}19 - 2(1{,}0) = 538{,}19\ \text{V}$$
2. **Corriente en cada diodo y potencia DC:**
   $$I_{D,\text{rms}} = \frac{40}{\sqrt{3}} \approx 23{,}094\ \text{A}, \qquad P_{\text{dc}} = 538{,}19 \times 40 = 21\,527{,}6\ \text{W} \approx 21{,}53\ \text{kW}$$

3. **Corriente de línea y factor de potencia:**

   $$I_{L,\text{rms}} = 40\sqrt{\frac{2}{3}} \approx 32{,}660\ \text{A}$$
   $$S = \sqrt{3} \cdot V_{LL,\text{rms}} \cdot I_{L,\text{rms}} = \sqrt{3} \times 400 \times 32{,}660 \approx 22\,627{,}4\ \text{VA}$$
   $$\text{PF}_{\text{ideal}} = \frac{540{,}19 \times 40}{22\,627{,}4} \approx 0{,}9549$$

**Comprobación física:** El valor obtenido \(0{,}9549\) coincide exactamente con el límite teórico \(\frac{3}{\pi} = 0{,}95493\). La potencia perdida en los 6 diodos es \(2 V_F I_{\text{dc}} = 2(1)(40) = 80\ \text{W}\) (\(0{,}37\%\) de \(P_{\text{dc}}\)).

---

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**

En el puente trifásico controlado, ¿qué sucede con \(V_{\text{dc}}\) si \(\alpha = 120^\circ\) manteniendo la corriente \(I_{\text{dc}} > 0\) mediante una fuente activa en el lado DC?

<details>
<summary>Comprobar predicción</summary>

Como \(\cos(120^\circ) = -0{,}5\), \(V_{\text{dc}}\) se vuelve **negativa** (\(\approx -270{,}1\ \text{V}\)) mientras \(I_{\text{dc}}\) sigue siendo positiva. El puente pasa a operar como **inversor conmutado por red**, devolviendo energía desde el lado DC hacia la red AC (frenado regenerativo).

</details>

---

**Detecta el error**

Un técnico diseña un rectificador monofásico con filtro capacitivo de \(4700\ \mu\text{F}\) y elige los diodos solo por la corriente media \(I_{D,\text{avg}} = I_{\text{dc}}/2\). Al encenderlo en frío, los diodos se destruyen instantáneamente. ¿Qué pasó?

Omitió dos corrientes críticas del filtro capacitivo:
1. **Corriente de irrupción (*inrush*) al arranque:** con el capacitor descargado (\(v_C = 0\)), la red ve casi un cortocircuito limitado solo por la ESR e impedancia de línea, generando picos de decenas o cientos de amperios que superan \(I_{FSM}\) del diodo.

Se requiere un termistor NTC o precarga.
2. **Picos repetitivos de recarga:** en régimen permanente, el diodo solo conduce durante un ángulo muy estrecho cerca del pico de la senoidal, por lo que \(I_{D,\text{pico}}\) y \(I_{D,\text{rms}}\) son varias veces mayores que \(I_{\text{dc}}\).

![Rectificador trifásico de 6 pulsos: envolvente de tensión de salida con 6 picos por ciclo y tensión media Vdc = 1.35 V_LL](/content/figures/eng-editorial/ep-m3-puente-trifasico-6pulsos.svg)

---

### Tema 3: Corrección del factor de potencia (PFC) · Integración · 45 min

#### Explicación

**Para qué sirve:** un rectificador con capacitor toma corriente en picos cortos. El PFC hace que la fuente se vea como una resistencia.

**Factor de potencia con armónicos.** Si el voltaje es senoidal:

\[
FP = \frac{\cos\phi_1}{\sqrt{1 + THD^2}}
\]

donde \(\phi_1\) es el desfase de la fundamental y \(THD\) la distorsión de la corriente.

**PFC activo.** Un convertidor boost después del puente obliga a la corriente media a seguir la forma del voltaje. Su salida típica está cerca de 400 V, por encima del pico de la red.

![Etapa Boost PFC activa moldeando la corriente de entrada en senoide en fase con la tensión de red para lograr FP > 0.99](/content/figures/eng-editorial/ep-m3-correccion-pfc.svg)

#### Ejemplos

**Ejemplo resuelto.** \(THD = 100\%\) y \(\cos\phi_1 = 0{,}98\): \(FP = 0{,}98/\sqrt2 = 0{,}69\). Con \(THD = 5\%\): \(FP = 0{,}979\).

Para 300 W a 120 V, la corriente pasa de \(300/(120\cdot0{,}69) = 3{,}62\) A a \(2{,}55\) A.

**Por qué boost.** Su bobina está en serie con la entrada, así que puede moldear la corriente incluso cuando el voltaje es bajo.

> **Error común:** corregir con capacitores una corriente distorsionada. Eso solo arregla el desfase.

#### Comprueba que funciona

Con \(\cos\phi_1 = 1\) y \(THD = 75\%\), ¿cuál es el FP?

<details>
<summary>Ver solución</summary>

\(1/\sqrt{1{,}5625} = 0{,}8\).

</details>

### Tema 4: Práctica de rectificadores monofásicos, trifásicos y PFC · Integración · 40 min

#### Explicación

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Puente monofásico con filtro capacitivo)**

Un puente rectificador monofásico (\(V_F = 0{,}8\ \text{V}\) por diodo) se conecta a \(120\ \text{V}_{\text{rms}}\) a \(60\ \text{Hz}\) y alimenta una carga de \(I_{\text{dc}} = 1{,}5\ \text{A}\). Calcula la capacitancia mínima \(C\) para limitar el rizado pico a pico a \(\Delta V_{\text{pp}} \le 5{,}0\ \text{V}\) y estima la tensión continua promedio \(V_{\text{dc}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Tensión pico tras las caídas de los dos diodos:**
   $$V_{\text{pico}} = 120\sqrt{2} - 2(0{,}8) \approx 169{,}71 - 1{,}60 = 168{,}11\ \text{V}$$
2. **Capacitancia mínima:**
   $$C \ge \frac{I_{\text{dc}}}{2 f \Delta V_{\text{pp}}} = \frac{1{,}5}{2 \times 60 \times 5{,}0} = 2{,}50\times 10^{-3}\ \text{F} = 2500\ \mu\text{F}$$
3. **Tensión DC promedio estimada:**
   $$V_{\text{dc}} \approx V_{\text{pico}} - \frac{\Delta V_{\text{pp}}}{2} = 168{,}11 - 2{,}50 = 165{,}61\ \text{V}$$
4. **Comprobación física:** El rizado relativo es \(5{,}0 / 165{,}61 \approx 3{,}0\%\), adecuado para alimentar una etapa DC-DC posterior. El capacitor debe especificarse al menos para \(200\ \text{V}\) o \(250\ \text{V}\).

</details>

**Ejercicio 2 (Nivel 2 · Puente monofásico controlado con SCR)**

Un puente monofásico totalmente controlado alimentado por \(230\ \text{V}_{\text{rms}}\) (\(50\ \text{Hz}\)) opera con un ángulo de disparo \(\alpha = 45^\circ\) sobre una carga altamente inductiva con \(I_{\text{dc}} = 12\ \text{A}\) constante (SCR ideales). Calcula \(V_{\text{dc}}\), la potencia activa \(P_{\text{dc}}\), el factor de potencia real \(\text{PF}\) y la potencia reactiva fundamental \(Q_1\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Tensión DC y potencia activa:**
   $$V_m = 230\sqrt{2} \approx 325{,}27\ \text{V}$$
   $$V_{\text{dc}} = \frac{2 V_m}{\pi} \cos(45^\circ) = \frac{2 \times 325{,}27}{\pi} \times 0{,}70711 \approx 146{,}42\ \text{V}$$
   $$P_{\text{dc}} = 146{,}42 \times 12 \approx 1757{,}06\ \text{W}$$
2. **Corrientes y factor de potencia:**
   $$I_{s,\text{rms}} = I_{\text{dc}} = 12\ \text{A}, \qquad S = 230 \times 12 = 2760\ \text{VA}$$
   $$\text{PF} = \frac{P_{\text{dc}}}{S} = \frac{1757{,}06}{2760} \approx 0{,}6366$$
3. **Potencia reactiva fundamental:**
   $$I_{1,\text{rms}} = \frac{2\sqrt{2}}{\pi} I_{\text{dc}} \approx 10{,}804\ \text{A}$$
   $$Q_1 = V_{s,\text{rms}} I_{1,\text{rms}} \sin(45^\circ) = 230 \times 10{,}804 \times 0{,}70711 \approx 1757{,}06\ \text{var}$$
4. **Comprobación física:** Con \(\alpha = 45^\circ\), \(\cos\alpha = \sin\alpha\), por lo que \(P_1 = Q_1 = 1757{,}06\) y \(\text{PF} = \frac{2\sqrt{2}}{\pi}\cos 45^\circ = \frac{2}{\pi} \approx 0{,}63662\).

</details>

#### Comprueba que funciona

**Ejercicio 3 (Nivel 3 · Traslape por inductancia de conmutación \(L_c\))**

Un puente trifásico controlado de \(400\ \text{V}_{LL,\text{rms}}\) (\(50\ \text{Hz}\)) tiene una inductancia de conmutación \(L_c = 0{,}8\ \text{mH}\) por fase. Opera con \(\alpha = 30^\circ\) e \(I_{\text{dc}} = 50\ \text{A}\). Calcula la caída de tensión por traslape \(\Delta V_u\), la tensión DC real \(V_{\text{dc}}\) y el ángulo de traslape \(u\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Caída de tensión por traslape:**
   $$\omega = 2\pi(50) = 314{,}159\ \text{rad/s}$$
   $$\Delta V_u = \frac{3 \omega L_c I_{\text{dc}}}{\pi} = \frac{3 \times 314{,}159 \times 0{,}8\times 10^{-3} \times 50}{\pi} = 12{,}00\ \text{V}$$
2. **Tensión DC real:**
   $$V_{\text{dc0}} = \frac{3 \times 400\sqrt{2}}{\pi} \approx 540{,}19\ \text{V}$$
   $$V_{\text{dc}} = 540{,}19 \cos(30^\circ) - 12{,}00 = 467{,}82 - 12{,}00 = 455{,}82\ \text{V}$$
3. **Ángulo de traslape \(u\):**
   $$\cos(\alpha + u) = \cos(30^\circ) - \frac{2 \omega L_c I_{\text{dc}}}{\sqrt{2} V_{LL,\text{rms}}} = 0{,}86603 - \frac{2 \times 314{,}159 \times 0{,}8\times 10^{-3} \times 50}{565{,}69} = 0{,}82160$$
   $$\alpha + u = \arccos(0{,}82160) \approx 34{,}75^\circ \implies u = 34{,}75^\circ - 30^\circ = 4{,}75^\circ$$
4. **Comprobación física:** La regulación de carga es \(12{,}0 / 467{,}82 \approx 2{,}57\%\) y \(u = 4{,}75^\circ \ll 60^\circ\), por lo que el puente opera en modo de conmutación normal (2 y 3 dispositivos alternados).

</details>

![Mapa de fórmulas y verificación para practicar rectificadores monofásicos, trifásicos y corrección PFC](/content/figures/eng-editorial/ep-m3-guia-rectificadores-pfc.svg)

---

## Taller 3: Un cargador de baterías con tiristores

> **Qué vas a resolver:** desde 120 V eficaces, un puente controlado debe entregar 72 V promedio a una carga inductiva de 10 A. Hallas el ángulo y mides qué tan mal trata a la red.

### Paso 1. El ángulo

\(V_m = 169{,}7\) V. \(V_{dc} = \frac{2V_m}{\pi}\cos\alpha = 108{,}0\cos\alpha = 72\):

\[
\cos\alpha = 0{,}667 \;\Rightarrow\; \alpha = 48{,}2^\circ
\]

A 60 Hz un grado son 46,3 µs: se dispara 2,23 ms después del cruce por cero.

### Paso 2. El factor de potencia

La red entrega una corriente cuadrada de 10 A. \(P = 72\cdot10 = 720\) W y \(S = 120\cdot10 = 1200\) VA: PF = 0,6. La fórmula da lo mismo: \(0{,}9\cos\alpha = 0{,}6\).

### Paso 3. Compruébalo

`taller3.py`

```python
import numpy as np
import matplotlib.pyplot as plt

V, I = 120, 10
alfa = np.arccos(72 / (2 * np.sqrt(2) * V / np.pi))
print(f"alfa = {np.degrees(alfa):.1f} grados = {np.degrees(alfa) / 360 / 60 * 1000:.2f} ms")

a = np.linspace(0, 2 * np.pi, 100_000, endpoint=False)
v = np.sqrt(2) * V * np.sin(a)
signo = np.where((a >= alfa) & (a < alfa + np.pi), 1, -1)     # qué pareja de SCR conduce
vdc, ired = signo * v, signo * I
P, S = np.mean(v * ired), V * np.sqrt(np.mean(ired**2))
F = np.abs(np.fft.rfft(ired)) / len(a) * np.sqrt(2)
print(f"promedio = {vdc.mean():.1f} V   P = {P:.0f} W   S = {S:.0f} VA   PF = {P / S:.2f}")
print("armónicos de la corriente:", ", ".join(f"{n}.º = {100 * F[n] / F[1]:.0f} %" for n in (3, 5, 7)), f"  distorsión total = {100 * np.sqrt(sum(F[2:200] ** 2)) / F[1]:.0f} %")
g = np.degrees(a)
plt.plot(g, vdc, label="tensión en la carga")
plt.plot(g, ired * 10, label="corriente de la red × 10")
plt.axhline(72, color="#059669", ls="--", label="promedio: 72 V")
plt.xlabel("ángulo (grados)")
plt.legend(loc="upper right")
plt.savefig("m3-scr.png")
```

```bash
python3 taller3.py
```

```salida
alfa = 48.2 grados = 2.23 ms
promedio = 72.0 V   P = 720 W   S = 1200 VA   PF = 0.60
armónicos de la corriente: 3.º = 33 %, 5.º = 20 %, 7.º = 14 %   distorsión total = 48 %
```

![La tensión en la carga es negativa un momento antes de cada disparo; la corriente de la red es cuadrada y atrasada](./figures/m3-scr.png)

En los tramos negativos la bobina devuelve energía a la red. La corriente cuadrada trae armónicos de 33 %, 20 % y 14 %: son los que obligan a poner filtros, como viste en Circuitos II.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\alpha = 70{,}5^\circ\) | Usaste la fórmula de carga **resistiva** | Con resistencia es \(\frac{V_m}{\pi}(1+\cos\alpha)\). |
| \(V_{dc}\) en 76 V con 120 V | Usaste el valor eficaz en vez del pico | \(V_m = 120\sqrt2\). |
| El tiristor no se apaga | En continua no hay cruce por cero | Se apaga solo cuando su corriente llega a cero. |

## 6. Resumen de fórmulas

- Filtro capacitivo 1\(\phi\): \(\Delta V_{\text{pp}} \approx \dfrac{I_{\text{dc}}}{2 f C}\)
- Puente 1\(\phi\) controlado: \(V_{\text{dc}} = \dfrac{2 V_m}{\pi}\cos\alpha\)
- Puente 3\(\phi\) controlado con \(L_c\): \(V_{\text{dc}} = \dfrac{3 V_{m,LL}}{\pi}\cos\alpha - \dfrac{3 \omega L_c I_{\text{dc}}}{\pi}\)

## 7. Bibliografía

- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Caps. 3 y 10).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Caps. 3 y 4).
- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Cap. 18: *Rectifiers*).

## Autoevaluación del capítulo

```practica
id: ep3-rectificador
pregunta: En un rectificador monofásico de ONDA COMPLETA no controlado con tensión pico Vm=311 V, el voltaje medio de salida \(V_{dc}=2V_m/\pi\) es (en V, aprox)...
respuesta: 198
tolerancia: 2%
pista: \(V_{dc}=2\cdot 311/\pi\).
paso: \(V_{dc}=2V_m/\pi = 2\cdot 311/3.1416\).
paso: Da aproximadamente 198 V.
```

```practica
id: ep3-scr
pregunta: En un rectificador CONTROLADO con tiristores, ¿qué parámetro ajusta el voltaje medio de salida?
opciones:
- La frecuencia de red
- [x] El ángulo de disparo (alfa) del tiristor
- El color del disipador
- El número de diodos
pista: Se retrasa el encendido del tiristor.
paso: El tiristor conduce desde que se dispara hasta el cruce por cero.
paso: Variando el ángulo de disparo alfa se controla el voltaje medio.
```
