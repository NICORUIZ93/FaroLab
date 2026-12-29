# Módulo 7: Modulación por Ancho de Pulso (PWM) y control modo voltaje/corriente

**Objetivo:** Modelar el modulador PWM y la planta de pequeña señal de convertidores DC-DC, diseñar redes de compensación (Tipo II/III) en control modo voltaje (VMC) y estabilizar el control modo corriente pico (CMC) mediante rampa de compensación.

---

**Vienes de:** [Módulo 6: Convertidores aislados: Flyback y Forward](/curso/electronica-potencia/6).

**Sigues con:** [Módulo 8: Inversores monofásicos y trifásicos (SPWM y SVPWM)](/curso/electronica-potencia/8).

### Antes de empezar: el problema en palabras y los símbolos

Hasta aquí \(D\) era un número fijo. En la realidad la batería se gasta y la carga cambia, así que alguien tiene que ajustarlo miles de veces por segundo. Eso hace el lazo de control: compara la salida con una referencia y corrige \(D\). Es Control 1 aplicado a un convertidor.

| Símbolo | Qué es |
|---|---|
| \(F_m = 1/V_M\) | Cuánto cambia \(D\) por cada voltio de control |
| \(f_0\) | Resonancia del filtro LC: ahí la fase cae de golpe |
| \(f_c\) | Frecuencia de cruce: qué tan rápido corrige |
| \(m_1, m_2\) | Pendientes de subida y bajada de la corriente |

### Tema 1: Modulación PWM, portadora triangular y lazo modo voltaje/corriente · Integración · 30 min

#### Explicación

![Generación de pulsos PWM comparando tensión de control vc con portadora triangular VM](/content/figures/eng-editorial/epot-m7-pwm-portadora.svg)

**1.1 Modulador PWM**

Al comparar una señal de control \(v_c(t)\) con una portadora triangular de amplitud pico a pico \(V_M\), el ciclo útil es \(D = v_c / V_M\) y la ganancia de pequeña señal del modulador es:
$$F_m = \frac{\hat{d}}{\hat{v}_c} = \frac{1}{V_M}$$

**1.2 Planta en Control Modo Voltaje (VMC) para Buck**

La función de transferencia ciclo útil-a-salida \(G_{vd}(s) = \hat{v}_o(s)/\hat{d}(s)\) presenta un **polo doble** en la resonancia del filtro \(LC\) y un **cero** debido a la ESR del capacitor:
$$G_{vd}(s) = V_i \frac{1 + s \cdot \text{ESR} \cdot C}{1 + s \left(\dfrac{L}{R} + \text{ESR} \cdot C\right) + s^2 L C}$$
$$f_0 = \frac{1}{2\pi \sqrt{L C}}.

\qquad f_{z,\text{ESR}} = \frac{1}{2\pi \cdot \text{ESR} \cdot C}$$
Por encima de \(f_0\), \(G_{vd}(s)\) cae a \(-40\ \text{dB/década}\) con un desfase de \(-180^\circ\), por lo que suele requerir un **compensador Tipo III** (o Tipo II si \(f_{z,\text{ESR}}\) aporta suficiente adelanto de fase antes del cruce \(f_c\)).

**1.3 Control Modo Corriente Pico (CMC) y rampa de compensación**

En CMC, un lazo interno rápido compara la corriente del inductor sensada (\(R_i \cdot i_L\)) con la referencia \(v_c\). Esto convierte la planta de segundo orden en una de primer orden en bajas frecuencias, pero para \(D > 0{,}5\) surge **oscilación subarmónica** a \(f_s/2\) si \(m_2 > m_1\).

Se añade una rampa artificial de pendiente \(m_a\):
$$m_1 = \frac{V_i - V_o}{L} R_i, \qquad m_2 = \frac{V_o}{L} R_i, \qquad \alpha = \frac{m_2 - m_a}{m_1 + m_a}$$
Para garantizar estabilidad en todo \(D \in (0, 1)\) se exige \(m_a \ge \frac{1}{2} m_2\) (lo que asegura \(|\alpha| < 1\)).

#### Ejemplos

**Ejemplo resuelto.** Un inversor de puente completo con onda cuadrada y bus de 100 V aplica ±100 V a la carga. Su valor eficaz total es:

\[
V_{rms}=V_{dc}=100\ \text{V}
\]

#### Comprueba que funciona

```practica
id: ap-electronica-potencia-7-1
pregunta: Un inversor de puente completo con onda cuadrada usa un bus de 200 V. ¿Cuál es el valor eficaz de la fundamental?
respuesta: 180,1
unidad: V
tolerancia: 1%
pista: La amplitud de la fundamental es \(4V_{dc}/\pi\).
solucion: \(4\cdot200/(\pi\sqrt2)\approx180{,}1\) V.
paso: La amplitud de la fundamental es \(4V_{dc}/\pi\).
paso: \(4\cdot200/(\pi\sqrt2)\approx180{,}1\) V.
```

---

### Tema 2: Cálculo de ganancia PWM y compensación · Integración · 25 min

#### Explicación

#### Ejemplos

Un convertidor Buck en VMC tiene \(V_i = 24\ \text{V}\), \(V_o = 5{,}0\ \text{V}\), \(L = 22\ \mu\text{H}\), \(C = 100\ \mu\text{F}\), \(\text{ESR} = 20\ \text{m}\Omega\), \(f_s = 200\ \text{kHz}\) y portadora \(V_M = 2{,}0\ \text{V}\). Calcula: (a) la ganancia DC combinada \(F_m G_{vd0}\), (b) \(f_0\) y \(f_{z,\text{ESR}}\), y (c) la ganancia aproximada de la planta+modulador en \(f_c = 20\ \text{kHz}\).

**Solución paso a paso:**

1. **Ganancia DC combinada:**
   $$F_m = \frac{1}{2{,}0} = 0{,}50\ \text{V}^{-1} \implies F_m G_{vd0} = 0{,}50 \times 24 = 12{,}0 \quad (20\log_{10}(12) \approx 21{,}58\ \text{dB})$$
2. **Frecuencias características:**
   $$f_0 = \frac{1}{2\pi \sqrt{22\times 10^{-6} \times 100\times 10^{-6}}} \approx 3393{,}2\ \text{Hz} \approx 3{,}39\ \text{kHz}$$
   $$f_{z,\text{ESR}} = \frac{1}{2\pi \times 0{,}020 \times 100\times 10^{-6}} \approx 79\,577\ \text{Hz} \approx 79{,}6\ \text{kHz}$$

3. **Ganancia en \(f_c = 20\ \text{kHz}\):**

   Como \(f_0 < f_c < f_{z,\text{ESR}}\), la pendiente es \(-40\ \text{dB/década}\):
   $$|F_m G_{vd}(f_c)|_{\text{dB}} \approx 21{,}58 - 40 \log_{10}\left(\frac{20\,000}{3393{,}2}\right) = 21{,}58 - 30{,}82 = -9{,}23\ \text{dB}$$

**Comprobación física:** Para cruzar \(0\ \text{dB}\) a \(f_c = 20\ \text{kHz}\) (\(f_s/10\)), el compensador debe aportar exactamente \(+9{,}23\ \text{dB}\) de ganancia y un adelanto de fase positivo a \(20\ \text{kHz}\).

---

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**

Si sustituyes el capacitor electrolítico del ejemplo por un banco cerámico MLCC de \(100\ \mu\text{F}\) con \(\text{ESR} = 2\ \text{m}\Omega\), ¿qué pasa con \(f_{z,\text{ESR}}\) y con el diseño del compensador?

<details>
<summary>Comprobar predicción</summary>

\(f_{z,\text{ESR}}\) sube \(10\times\) hasta \(795{,}8\ \text{kHz}\) (por encima de \(f_s\)). El cero ya no ayuda a levantar la fase cerca de \(f_c = 20\ \text{kHz}\), por lo que un compensador Tipo II no alcanzará margen de fase positivo y será **obligatorio usar un compensador Tipo III**.

</details>

---

**Detecta el error**

Un ingeniero implementa un convertidor Buck en modo corriente pico con \(D = 0{,}70\) sin rampa de compensación. En el osciloscopio observa pulsos alternados (uno ancho, uno estrecho) a \(f_s/2\) y un aumento fuerte del rizado. ¿Cuál es la causa?

Es **inestabilidad subarmónica**: para \(D > 0{,}5\), \(m_2 > m_1\) y cualquier perturbación en la corriente del inductor se amplifica por un factor \(|\alpha| = m_2/m_1 > 1\) en cada periodo. La solución es añadir una rampa de compensación \(m_a \ge 0{,}5\,m_2\).

![Lazo cerrado de tensión de un convertidor conmutado: divisor sensor, compensador Tipo II/III, modulador PWM 1/Vpp y planta LC](/content/figures/eng-editorial/ep-m7-ganancia-pwm-compensacion.svg)

---

### Tema 3: Interferencia electromagnética (EMI) · Integración · 35 min

#### Explicación

**Para qué sirve:** un convertidor conmuta muy rápido y puede molestar a radios, sensores y comunicaciones. Las normas lo limitan.

**De dónde sale.** Los cambios rápidos de voltaje (\(dv/dt\)) se acoplan por capacitancias parásitas, y los de corriente (\(di/dt\)) generan voltaje en las inductancias de las pistas.

| Tipo | Por dónde viaja | Remedio |
|---|---|---|
| Conducida de modo diferencial | ida y vuelta por los dos cables | capacitor X y bobina en serie |
| Conducida de modo común | por los dos cables y vuelve por tierra | choque de modo común y capacitor Y |
| Radiada | por el aire | lazos cortos y blindaje |

![Interferencia electromagnética EMI en convertidores conmutados: ruido diferencial frente a ruido en modo común y filtro de entrada](/content/figures/eng-editorial/ep-m7-emi-modo-comun-diferencial.svg)

#### Ejemplos

**Ejemplo resuelto.** Una pista con 20 nH parásitos corta 5 A en 10 ns: \(v = L\,di/dt = 20\cdot10^{-9}\cdot 5/10\cdot10^{-9} = 10\) V de pico añadido.

**En la placa.** El lazo de conmutación (interruptor, diodo y capacitor de entrada) debe ser lo más pequeño posible.

> **Error común:** agregar filtros sin arreglar el trazado. El ruido se salta el filtro.

#### Comprueba que funciona

¿Qué pasa con el pico si conmutas en 20 ns?

<details>
<summary>Ver solución</summary>

Baja a la mitad, 5 V, a cambio de más pérdidas de conmutación.

</details>

### Tema 4: Práctica de modulación PWM y control del convertidor · Integración · 40 min

#### Explicación

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Modulador PWM analógico y resolución DPWM)**

Un modulador PWM analógico usa una portadora de \(V_M = 3{,}3\ \text{V}\) y una señal de control \(v_c = 1{,}32\ \text{V}\) en un Buck de \(V_i = 20\ \text{V}\). (a) Calcula \(D\) y \(V_o\). (b) Si se implementa digitalmente con un reloj de \(f_{\text{clk}} = 80\ \text{MHz}\) a \(f_s = 200\ \text{kHz}\), calcula el número de conteos por periodo, los bits efectivos de resolución y el escalón mínimo \(\Delta V_{o,\text{paso}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Modulador analógico:**
   $$D = \frac{v_c}{V_M} = \frac{1{,}32}{3{,}3} = 0{,}40, \qquad V_o = D \cdot V_i = 0{,}40 \times 20 = 8{,}0\ \text{V}$$
2. **Resolución del DPWM digital:**
   $$N_{\text{cnt}} = \frac{f_{\text{clk}}}{f_s} = \frac{80\times 10^6}{200\times 10^3} = 400\ \text{pasos} \implies \text{bits} = \log_2(400) \approx 8{,}64\ \text{bits}$$
   $$\Delta V_{o,\text{paso}} = \frac{V_i}{N_{\text{cnt}}} = \frac{20}{400} = 0{,}050\ \text{V} = 50\ \text{mV}$$
3. **Comprobación física:** Si el ADC tiene mejor resolución que \(50\ \text{mV}\), aparecerá oscilación de ciclo límite (*limit-cycle oscillation*) a menos que se use *dithering* o un DPWM de alta resolución.

</details>

**Ejercicio 2 (Nivel 2 · Rampa de compensación en Control Modo Corriente)**

Un Buck en CMC opera con \(V_i = 12\ \text{V}\), \(V_o = 8{,}0\ \text{V}\), \(L = 10\ \mu\text{H}\) y una resistencia de sensado \(R_i = 0{,}10\ \Omega\). Calcula las pendientes \(m_1\) y \(m_2\), el factor de perturbación sin rampa, y la rampa mínima \(m_{a,\min} = 0{,}5\,m_2\) junto con el nuevo factor \(\alpha\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Pendientes vistas por el comparador:**
   $$m_1 = \frac{V_i - V_o}{L} R_i = \frac{12 - 8}{10\times 10^{-6}} \times 0{,}10 = 40\,000\ \text{V/s} = 0{,}040\ \text{V}/\mu\text{s}$$
   $$m_2 = \frac{V_o}{L} R_i = \frac{8}{10\times 10^{-6}} \times 0{,}10 = 80\,000\ \text{V/s} = 0{,}080\ \text{V}/\mu\text{s}$$
2. **Sin rampa (\(m_a = 0\)):**
   $$\alpha_0 = \frac{m_2}{m_1} = \frac{0{,}080}{0{,}040} = 2{,}0 > 1 \quad \text{(inestable)}$$
3. **Con rampa mínima \(m_{a,\min} = 0{,}5\,m_2 = 0{,}040\ \text{V}/\mu\text{s}\):**
   $$\alpha = \frac{m_2 - m_{a,\min}}{m_1 + m_{a,\min}} = \frac{0{,}080 - 0{,}040}{0{,}040 + 0{,}040} = 0{,}50 < 1 \quad \text{(estable)}$$
4. **Comprobación física:** Con \(\alpha = 0{,}50\), cualquier error de corriente se reduce a la mitad en cada ciclo de reloj, amortiguando por completo la oscilación subarmónica.

</details>

#### Comprueba que funciona

**Ejercicio 3 (Nivel 3 · Síntesis de compensador Tipo II)**

Se diseña un compensador Tipo II con el método del factor \(k\) a una frecuencia de cruce \(f_c = 15\ \text{kHz}\), con \(k = 3{,}0\) (correspondiente a un refuerzo de fase \(\phi_{\text{boost}} = 53{,}13^\circ\)), \(R_1 = 10\ \text{k}\Omega\) y ganancia requerida de \(+12\ \text{dB}\) (\(3{,}981\ \text{V/V}\)) en \(f_c\). Calcula \(R_2\), \(f_z\), \(f_p\), \(C_1\) y \(C_2\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Resistencia de realimentación \(R_2\) y frecuencias de polo y cero:**
   $$R_2 = G_{\text{mid}} \cdot R_1 = 10^{12/20} \times 10\ \text{k}\Omega = 3{,}9811 \times 10\ \text{k}\Omega \approx 39{,}81\ \text{k}\Omega$$
   $$f_z = \frac{f_c}{k} = \frac{15\ \text{kHz}}{3{,}0} = 5{,}0\ \text{kHz}, \qquad f_p = f_c \cdot k = 15\ \text{kHz} \times 3{,}0 = 45{,}0\ \text{kHz}$$
2. **Capacitores \(C_1\) y \(C_2\):**
   $$C_1 = \frac{1}{2\pi R_2 f_z} = \frac{1}{2\pi \times 39\,811 \times 5000} \approx 799{,}5\ \text{pF}$$
   $$C_2 = \frac{1}{2\pi R_2 f_p} = \frac{1}{2\pi \times 39\,811 \times 45\,000} \approx 88{,}8\ \text{pF}$$
3. **Comprobación física:** \(C_1 / C_2 = 799{,}5 / 88{,}83 = 9{,}0 = k^2\), y \(f_c = \sqrt{f_z f_p} = \sqrt{5 \times 45} = 15\ \text{kHz}\), asegurando que el máximo de fase cae exactamente en el cruce.

</details>

![Hoja de verificación para prácticas de modulación PWM, compensación en lazo cerrado y control de EMI](/content/figures/eng-editorial/ep-m7-guia-pwm-control.svg)

---

## Taller 7: Por qué hace falta la rampa

> **Qué vas a resolver:** en control por corriente pico, una pequeña perturbación crece sola cuando \(D>0{,}5\). La sigues a mano durante tres ciclos y la detienes con una rampa.

### Paso 1. La regla

Un Buck de 12 V a 8 V con 10 µH y \(R_i = 0{,}1\ \Omega\):

- Subida: \(m_1 = \frac{12-8}{10^{-5}}\cdot0{,}1 = 40\,000\) V/s
- Bajada: \(m_2 = \frac{8}{10^{-5}}\cdot0{,}1 = 80\,000\) V/s

Un error \(e\) al empezar un ciclo termina en \(-\frac{m_2}{m_1}e = -2e\).

### Paso 2. Tres ciclos

Con un error inicial de 10 mV: −20, +40, −80 mV. Se duplica y cambia de signo: un ciclo ancho y otro angosto. Cuando el error es grande choca con los límites de 0 y 1, y los pulsos se vuelven irregulares.

### Paso 3. La rampa

Con \(m_a = 0{,}5m_2 = 40\,000\): \(-\frac{80-40}{40+40} = -0{,}5\). Ahora se reduce a la mitad cada vez: −5, +2,5, −1,25 mV.

### Paso 4. Compruébalo ciclo por ciclo

`taller7.py`

```python
import numpy as np
import matplotlib.pyplot as plt

T, m1, m2 = 5e-6, 40e3, 80e3                         # 200 kHz
def ciclos(ma, n=14):
    D = m2 / (m1 + m2)                               # ciclo útil en equilibrio
    vc = 0.5 + ma * D * T                            # control para un pico de 0,5 V
    v, anchos = 0.5 - m1 * D * T + 0.010, []         # arranca con 10 mV de error
    for _ in range(n):
        ton = min(max((vc - v) / (m1 + ma), 0), T)   # apaga cuando la corriente toca vc menos la rampa
        v = v + m1 * ton - m2 * (T - ton)
        anchos.append(ton / T)
    return anchos

for ma, nombre in ((0, "sin rampa"), (40e3, "con rampa")):
    a = ciclos(ma)
    print(f"{nombre}: ciclo útil = " + "  ".join(f"{x:.2f}" for x in a[:8]))
    plt.plot(a, "o-", label=nombre)
plt.axhline(2 / 3, color="gray", ls=":", label="valor correcto: 0,67")
plt.xlabel("número de ciclo")
plt.ylabel("ciclo útil D")
plt.legend()
plt.savefig("m7-rampa.png")
```

```bash
python3 taller7.py
```

```salida
sin rampa: ciclo útil = 0.62  0.77  0.47  1.00  0.07  1.00  0.87  0.27
con rampa: ciclo útil = 0.64  0.68  0.66  0.67  0.67  0.67  0.67  0.67
```

![Sin rampa el ciclo útil salta de un extremo a otro; con rampa se estabiliza en pocos ciclos](./figures/m7-rampa.png)

El promedio de salida apenas cambia, así que un multímetro no lo delata. Se nota porque la bobina zumba y se calienta.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| Factor de 0,5 sin rampa | Dividiste al revés | Es bajada entre subida: \(\frac{m_2}{m_1}\). |
| La rampa «arregla» pero responde lento | Pusiste demasiada | Con \(m_a\) muy grande se vuelve control por tensión: usa entre 0,5 y 1 vez \(m_2\). |
| Con \(D = 0{,}3\) no ves el problema | Ahí \(m_2<m_1\) | Solo aparece con \(D>0{,}5\). |

## 6. Resumen de fórmulas

- Modulador: \(F_m = 1/V_M\), \(f_0 = \dfrac{1}{2\pi\sqrt{LC}}\), \(f_{z,\text{ESR}} = \dfrac{1}{2\pi \cdot \text{ESR} \cdot C}\)
- CMC rampa: \(m_{a,\min} \ge \dfrac{1}{2} m_2\)
- Tipo II (factor \(k\)): \(f_z = f_c / k\), \(f_p = f_c \cdot k\)

## 7. Bibliografía

- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Caps. 7, 9 y 12).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Cap. 6).
- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Cap. 5).

## Autoevaluación del capítulo

```practica
id: ep7-duty
pregunta: El ciclo de trabajo (duty cycle) D de una señal PWM es...
opciones:
- Su frecuencia
- [x] La fracción del periodo en que la señal está en ALTO (0 a 1, o 0 a 100%)
- Su amplitud
- Su fase
pista: Tiempo en alto dividido por el periodo.
paso: La PWM alterna alto y bajo en cada periodo.
paso: D es la fracción del periodo en alto; controla el valor medio entregado.
```

```practica
id: ep7-modos
pregunta: La diferencia entre control modo VOLTAJE y modo CORRIENTE es que el modo corriente...
opciones:
- No usa realimentación
- [x] Realimenta también la corriente del inductor, con mejor respuesta y protección
- Es más lento
- No controla el voltaje
pista: Añade un lazo de corriente al de voltaje.
paso: El modo voltaje solo realimenta el voltaje de salida.
paso: El modo corriente añade el lazo de corriente del inductor, mejorando respuesta y protección.
```
