# Módulo 8: Inversores monofásicos y trifásicos (SPWM y SVPWM)

**Objetivo:** Analizar inversores puente H monofásicos y trifásicos de dos niveles, calcular la tensión fundamental con modulación senoidal (SPWM) y vectorial espacial (SVPWM), y evaluar la distorsión armónica total (THD).

---

**Vienes de:** [Módulo 7: Modulación por Ancho de Pulso (PWM) y control modo voltaje/corriente](/curso/electronica-potencia/7).

**Sigues con:** [Módulo 9: Proyecto integrador: etapa Buck regulada y puente inversor](/curso/electronica-potencia/9).

### Antes de empezar: el problema en palabras y los símbolos

Un panel solar da continua y tu nevera necesita alterna. El inversor la fabrica con cuatro interruptores que conectan la fuente al derecho o al revés, miles de veces por segundo. Si el tiempo «al derecho» sube y baja siguiendo una senoide, el promedio es una senoide. Una bobina quita el resto.

| Símbolo | Qué es |
|---|---|
| \(m_a\) | Índice de modulación: qué parte de la fuente se aprovecha (0 a 1) |
| \(f_1\) | Frecuencia que quieres: 60 Hz |
| \(f_s\) | Frecuencia a la que conmutan los interruptores |
| THD | Cuánta basura queda mezclada con la senoide |

### Tema 1: Inversores Puente H, modulación SPWM, SVPWM y THD · Experto · 30 min

#### Explicación

![Conmutación diagonal de un inversor monofásico en Puente H](/content/figures/eng-editorial/epot-puente-h.svg)

Observa que alternar los pares diagonales invierte la tensión en la carga entre `+V_dc` y `-V_dc`.

**1.1 Inversor monofásico en Puente H**

Con una fuente de bus \(V_{DC}\) y modulación SPWM en zona lineal (\(m_a \le 1\)):
$$V_{1,\text{pico}} = m_a V_{DC}, \qquad V_{1,\text{rms}} = \frac{m_a V_{DC}}{\sqrt{2}}$$
- **SPWM bipolar:** los 4 interruptores conmutan en pares diagonales;

los armónicos de conmutación aparecen alrededor de \(f_s\).
- **SPWM unipolar:** las dos ramas se comparan con \(+v_{\text{ref}}\) y \(-v_{\text{ref}}\); la tensión de salida conmuta entre \(0\) y \(\pm V_{DC}\), duplicando la frecuencia aparente de rizado a \(2 f_s\) y reduciendo a la mitad la corriente de rizado en el filtro.

**1.2 Inversor trifásico: SPWM vs SVPWM**

- **SPWM senoidal (\(m_a \le 1\)):**
  $$V_{LL,1,\text{rms}} = \frac{\sqrt{3}}{2\sqrt{2}} m_a V_{DC} \approx 0{,}6124 \, m_a V_{DC}$$
- **SVPWM (Modulación por Vector Espacial):** sintetiza el vector de referencia con los 6 vectores activos y 2 nulos del hexágono trifásico, aumentando el aprovechamiento del bus DC en un \(15{,}47\%\) (\(\frac{2}{\sqrt{3}}\)) respecto a SPWM:
  $$V_{LL,1,\text{rms}} = m_{sv} \frac{V_{DC}}{\sqrt{2}} \approx 0{,}7071 \, m_{sv} V_{DC} \quad (0 \le m_{sv} \le 1)$$

**1.3 Distorsión Armónica Total (THD)**

$$\text{THD}_V = \frac{\sqrt{\sum_{n=2}^{\infty} V_{n,\text{rms}}^2}}{V_{1,\text{rms}}} = \sqrt{\left(\frac{V_{\text{rms}}}{V_{1,\text{rms}}}\right)^2 - 1}$$

```animacion
fourier-simulador
```

#### Ejemplos

**Ejemplo resuelto.** En PWM senoidal, una portadora de 20 kHz y una referencia de 50 Hz dan un índice de frecuencia de:

\[
m_f=\dfrac{f_{tri}}{f_{sin}}=\dfrac{20000}{50}=400
\]

#### Comprueba que funciona

```practica
id: ap-electronica-potencia-8-1
pregunta: En un PWM senoidal de puente completo con \(V_{dc}=400\) V e índice de modulación 0,8, ¿cuál es el pico de la fundamental?
respuesta: 320
unidad: V
tolerancia: 1%
pista: En la zona lineal el pico es \(m_a V_{dc}\).
solucion: \(0{,}8\cdot400=320\) V.
paso: En la zona lineal el pico es \(m_a V_{dc}\).
paso: \(0{,}8\cdot400=320\) V.
```

---

### Tema 2: Cálculo de tensión fundamental y armónicos en inversor SPWM · Experto · 25 min

#### Explicación

#### Ejemplos

Un inversor trifásico alimentado desde un bus de \(V_{DC} = 600\ \text{V}\) debe alimentar un motor trifásico de \(400\ \text{V}_{LL,\text{rms}}\) a \(50\ \text{Hz}\). (a) Verifica si es posible lograr \(400\ \text{V}\) en zona lineal con SPWM y con SVPWM. (b) Calcula \(m_{sv}\) necesario en SVPWM y la corriente media del bus \(I_{DC}\) si la carga demanda \(P_o = 15\ \text{kW}\) con eficiencia \(\eta = 96\%\).

**Solución paso a paso:**

1. **Límite lineal con SPWM (\(m_a = 1\)):**
   $$V_{LL,1,\text{rms,SPWM}} = \frac{\sqrt{3}}{2\sqrt{2}} \times 600 \approx 367{,}42\ \text{V} < 400\ \text{V} \quad \text{(No alcanza en zona lineal)}$$
2. **Límite lineal con SVPWM (\(m_{sv} = 1\)):**
   $$V_{LL,1,\text{rms,SVPWM}} = \frac{600}{\sqrt{2}} \approx 424{,}26\ \text{V} > 400\ \text{V} \quad \text{(Sí alcanza)}$$
3. **Índice de modulación y corriente de bus:**
   $$m_{sv} = \frac{400}{424{,}26} \approx 0{,}9428$$
   $$P_{DC} = \frac{P_o}{\eta} = \frac{15\,000}{0{,}96} = 15\,625\ \text{W} \implies I_{DC} = \frac{15\,625}{600} \approx 26{,}04\ \text{A}$$

**Comprobación física:** Con SVPWM queda aún un \(5{,}7\%\) de margen de tensión antes de entrar en sobremodulación, evitando saturar los lazos de corriente ante caídas del bus DC.

---

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**

Si un inversor trifásico opera en onda cuadrada (6 pasos) con \(V_{DC} = 600\ \text{V}\), ¿supera los \(424{,}26\ \text{V}_{LL,\text{rms}}\) de SVPWM?

<details>
<summary>Comprobar predicción</summary>

Sí: la componente fundamental de línea en 6 pasos es \(V_{LL,1,\text{rms}} = \frac{\sqrt{6}}{\pi} V_{DC} \approx 0{,}7797 \times 600 = 467{,}8\ \text{V}\), pero a costa de introducir fuertes armónicos \(5^\circ, 7^\circ, 11^\circ, 13^\circ\) que generan calentamiento y par pulsante en motores.

</details>

---

**Detecta el error**

Un estudiante mide la tensión de salida de un inversor SPWM sin filtro con un multímetro True-RMS y obtiene \(V_{\text{rms}} = 350\ \text{V}\) cuando esperaba \(220\ \text{V}\). Cree que el inversor está sobremodulando. ¿Qué está midiendo en realidad?

Un multímetro True-RMS de ancho de banda amplio mide **la fundamental más todos los armónicos de alta frecuencia** de la conmutación PWM (cuyo valor RMS total en SPWM bipolar vale siempre \(V_{DC}\)). Para leer solo la fundamental de \(50/60\ \text{Hz}\) se requiere medir después del filtro \(LC\) o usar un analizador con filtro pasa-bajos.

![Espectro armónico de un inversor SPWM bipolar: fundamental proporcional al índice ma y armónicos desplazados a bandas laterales de mf](/content/figures/eng-editorial/ep-m8-spwm-espectro.svg)

---

### Tema 3: Práctica de inversores monofásicos y trifásicos · Experto · 40 min

#### Explicación

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Puente H monofásico SPWM)**

Un puente H monofásico alimentado por \(V_{DC} = 350\ \text{V}\) debe entregar una componente fundamental de \(V_{1,\text{rms}} = 220\ \text{V}\) a \(50\ \text{Hz}\) en zona lineal. Calcula \(V_{1,\text{pico}}\) y el índice de modulación \(m_a\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Tensión pico fundamental y \(m_a\):**
   $$V_{1,\text{pico}} = 220\sqrt{2} \approx 311{,}13\ \text{V}$$
   $$m_a = \frac{V_{1,\text{pico}}}{V_{DC}} = \frac{311{,}13}{350} \approx 0{,}8889$$
2. **Comprobación física:** \(m_a = 0{,}889 < 1\), operando en región lineal sin sobremodulación y dejando \(\sim 11\%\) de reserva para regulación ante caídas del bus.

</details>

**Ejercicio 2 (Nivel 2 · Onda cuadrada y cálculo exacto de THD)**

Un puente H en modo onda cuadrada (\(\pm V_{DC}\)) con \(V_{DC} = 48\ \text{V}\) alimenta una carga. Calcula \(V_{\text{rms}}\), \(V_{1,\text{rms}}\), los armónicos \(V_{3,\text{rms}}\) y \(V_{5,\text{rms}}\), y la \(\text{THD}_V\) total exacta.

<details>
<summary>Ver solución paso a paso</summary>

1. **Valor RMS total y fundamental:**
   $$V_{\text{rms}} = V_{DC} = 48{,}0\ \text{V}$$
   $$V_{1,\text{rms}} = \frac{4 V_{DC}}{\pi \sqrt{2}} = \frac{4 \times 48}{\pi \sqrt{2}} \approx 43{,}215\ \text{V}$$
2. **Armónicos impares y THD:**
   $$V_{3,\text{rms}} = \frac{V_{1,\text{rms}}}{3} \approx 14{,}405\ \text{V}, \qquad V_{5,\text{rms}} = \frac{V_{1,\text{rms}}}{5} \approx 8{,}643\ \text{V}$$
   $$\text{THD}_V = \sqrt{\left(\frac{V_{\text{rms}}}{V_{1,\text{rms}}}\right)^2 - 1} = \sqrt{\left(\frac{48{,}0}{43{,}215}\right)^2 - 1} = \sqrt{\frac{\pi^2}{8} - 1} \approx 0{,}4834 = 48{,}34\%$$
3. **Comprobación física:** La \(\text{THD}_V\) de una onda cuadrada simétrica es una constante universal (\(48{,}34\%\)), independiente de \(V_{DC}\) o la frecuencia.

</details>

#### Comprueba que funciona

**Ejercicio 3 (Nivel 3 · Puente H unipolar sobre carga R-L)**

Un inversor puente H con SPWM unipolar (\(V_{DC} = 400\ \text{V}\), \(m_a = 0{,}80\), \(f_1 = 50\ \text{Hz}\), \(f_s = 20\ \text{kHz}\)) alimenta una carga \(R = 10\ \Omega\) en serie con \(L = 15\ \text{mH}\). Calcula: (a) la frecuencia del primer grupo armónico dominante, (b) \(V_{1,\text{rms}}\), \(I_{1,\text{rms}}\), el factor de potencia \(\cos\phi_1\) y la potencia activa \(P\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Frecuencia armónica dominante:**
   En SPWM unipolar los armónicos alrededor de \(f_s\) se cancelan, apareciendo el primer grupo en \(2 f_s = 40\ \text{kHz}\).
2. **Análisis fundamental a \(50\ \text{Hz}\):**
   $$V_{1,\text{rms}} = \frac{m_a V_{DC}}{\sqrt{2}} = \frac{0{,}80 \times 400}{\sqrt{2}} \approx 226{,}27\ \text{V}$$
   $$X_L = 2\pi (50)(0{,}015) \approx 4{,}712\ \Omega, \qquad |Z_1| = \sqrt{10^2 + 4{,}712^2} \approx 11{,}055\ \Omega$$
   $$I_{1,\text{rms}} = \frac{226{,}27}{11{,}055} \approx 20{,}47\ \text{A}$$
   $$\cos\phi_1 = \frac{R}{|Z_1|} = \frac{10}{11{,}055} \approx 0{,}9046, \qquad P = I_{1,\text{rms}}^2 R = (20{,}468)^2 \times 10 \approx 4189{,}5\ \text{W}$$
3. **Comprobación física:** \(V_{1,\text{rms}} I_{1,\text{rms}} \cos\phi_1 = 226{,}27 \times 20{,}468 \times 0{,}9046 = 4189{,}5\ \text{W}\), y la reactancia de la carga a \(40\ \text{kHz}\) es \(X_{L,40\text{k}} = 3770\ \Omega\), filtrando casi por completo la corriente de conmutación.

</details>

![Cuadro resumen de inversores monofásicos y trifásicos: modulación cuadrada, SPWM bipolar, unipolar y tiempo muerto](/content/figures/eng-editorial/ep-m8-guia-inversores.svg)

---

## Taller 8: Fabricar 120 V con una fuente continua

> **Qué vas a resolver:** un puente H con 200 V debe dar 120 V eficaces a 60 Hz sobre 20 Ω. Calculas \(m_a\) y comparas la onda cuadrada con el SPWM antes y después del filtro.

### Paso 1. El índice

\(m_a = \frac{120\sqrt2}{200} = 0{,}849\). Es menor que 1: alcanza, y queda 15 % de margen.

### Paso 2. El filtro

Con \(f_s = 10\) kHz y modulación unipolar, la basura aparece cerca de 20 kHz. Un filtro de 1 mH y 10 µF corta en \(\frac{1}{2\pi\sqrt{10^{-3}\cdot10^{-5}}} = 1592\) Hz: muy por encima de 60 y muy por debajo de 20 000.

### Paso 3. Compruébalo

`taller8.py`

```python
import numpy as np
import matplotlib.pyplot as plt

Vdc, f1, fs, L, C, R = 200, 60, 10e3, 1e-3, 10e-6, 20
N = 400_000
t = np.arange(N) / N / f1                            # un ciclo de 60 Hz
ref = 120 * np.sqrt(2) / Vdc * np.sin(2 * np.pi * f1 * t)
tri = 2 * np.abs(2 * ((t * fs) % 1) - 1) - 1         # onda triangular
spwm = Vdc * ((ref > tri).astype(float) - (-ref > tri).astype(float))
cuadrada = Vdc * np.sign(np.sin(2 * np.pi * f1 * t) + 1e-12)

f = np.fft.rfftfreq(N, t[1] - t[0])
w = 2 * np.pi * f
H = 1 / (1 - w**2 * L * C + 1j * w * L / R)          # filtro con la carga conectada
def medir(F):
    a = np.abs(F) / N * np.sqrt(2)
    return a[1], 100 * np.sqrt(sum(a[2:] ** 2)) / a[1]
for nombre, v in (("cuadrada", cuadrada), ("SPWM", spwm)):
    F = np.fft.rfft(v)
    for donde, G in (("sin filtro", F), ("con filtro", F * H)):
        v1, thd = medir(G)
        print(f"{nombre:>8} {donde}: 60 Hz = {v1:.1f} V   THD = {thd:.1f} %")
plt.plot(t * 1000, spwm, lw=0.5, alpha=0.5, label="salida del puente")
plt.plot(t * 1000, np.fft.irfft(np.fft.rfft(spwm) * H, N), label="después del filtro")
plt.xlabel("tiempo (ms)")
plt.ylabel("tensión (V)")
plt.legend(loc="upper right")
plt.savefig("m8-inversor.png")
```

```bash
python3 taller8.py
```

```salida
cuadrada sin filtro: 60 Hz = 180.1 V   THD = 48.3 %
cuadrada con filtro: 60 Hz = 180.3 V   THD = 52.4 %
    SPWM sin filtro: 60 Hz = 120.0 V   THD = 70.7 %
    SPWM con filtro: 60 Hz = 120.2 V   THD = 0.4 %
```

![Los pulsos del puente se convierten en una senoide limpia después del filtro](./figures/m8-inversor.png)

El mismo filtro no arregla la onda cuadrada: su primera basura está en 180 Hz, tan cerca de 60 que el filtro no puede separarlas. Esa es toda la ventaja del SPWM: **manda la basura lejos**, donde quitarla es barato.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(m_a = 0{,}6\) | Dividiste el valor eficaz | Se usa el pico: \(120\sqrt2\). |
| \(m_a = 1{,}13\) con fuente de 150 V | No alcanza | Sube la fuente: sobremodular trae armónicos bajos. |
| Los dos interruptores de una rama explotan | Condujeron a la vez | Falta el tiempo muerto del módulo 2. |

## 6. Resumen de fórmulas

- Monofásico SPWM: \(V_{1,\text{rms}} = \dfrac{m_a V_{DC}}{\sqrt{2}}\)
- Trifásico SPWM: \(V_{LL,1,\text{rms}} = \dfrac{\sqrt{3}}{2\sqrt{2}} m_a V_{DC}\)
- Trifásico SVPWM: \(V_{LL,1,\text{rms}} = \dfrac{m_{sv} V_{DC}}{\sqrt{2}}\)

## 7. Bibliografía

- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Cap. 6).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Cap. 8).
- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Cap. 4).

## Autoevaluación del capítulo

```practica
id: ep8-inversor
pregunta: ¿Qué hace un inversor?
opciones:
- Convierte AC en DC
- [x] Convierte DC en AC (por ejemplo, de una batería a 120/230 V alternos)
- Sube la frecuencia de red
- Rectifica
pista: Lo contrario de un rectificador.
paso: El rectificador va de AC a DC.
paso: El inversor va de DC a AC, generando una onda alterna.
```

```practica
id: ep8-spwm
pregunta: La modulación SPWM (PWM senoidal) sirve para que la salida del inversor...
opciones:
- Sea DC pura
- [x] Se aproxime a una senoidal, concentrando los armónicos en frecuencias altas fáciles de filtrar
- Tenga más armónicos bajos
- No necesite filtro
pista: Compara una senoidal con una portadora triangular.
paso: Una onda cuadrada tiene muchos armónicos de baja frecuencia.
paso: SPWM empuja los armónicos a alta frecuencia, filtrables, dejando una senoidal limpia.
```
