# Módulo 1: Semiconductores de potencia: Diodos rápidos, MOSFET, IGBT y SiC/GaN

**Objetivo:** Calcular pérdidas de conducción y conmutación (incluyendo recuperación inversa \(Q_{rr}\)), interpretar el Área de Operación Segura (SOA) y seleccionar entre Si, IGBT, SiC y GaN con criterio cuantitativo.

---

**Vienes de:** [Módulo 0: Orientación y Puerta de Entrada](/curso/electronica-potencia/0).

**Sigues con:** [Módulo 2: Cálculo térmico, disipadores y circuitos de disparo (Gate Drivers)](/curso/electronica-potencia/2).

### Antes de empezar: el problema en palabras y los símbolos

Bajar una tensión con una resistencia es como frenar un carro con el freno de mano puesto: funciona, pero todo se vuelve calor. La electrónica de potencia usa otra idea: un interruptor que solo está **abierto o cerrado**. Abierto no pasa corriente; cerrado no hay tensión. En los dos casos el producto, que es el calor, es casi cero.

| Símbolo | Qué es |
|---|---|
| \(D\) | Fracción del tiempo que el interruptor está cerrado |
| \(f_s\) | Cuántas veces por segundo conmuta |
| \(R_{DS(on)}\) | Resistencia del MOSFET cerrado |
| \(E_{on}, E_{off}\) | Energía que se pierde en cada encendido y apagado |
| \(Q_{rr}\) | Carga que el diodo devuelve antes de dejar de conducir |

### Tema 1: Pérdidas de conducción, conmutación y recuperación inversa · Fundamentos · 30 min

#### Explicación

![Solapamiento de tensión y corriente en pérdidas de conmutación](/content/figures/eng-editorial/epot-perdidas-conmutacion.svg)

Observa el triángulo rojo: la pérdida de conmutación aparece solo durante el cruce de `v_DS` e `i_D`.

En electrónica de potencia los semiconductores operan como **interruptores** (corte/bloqueo y conducción), nunca en zona lineal continua salvo en arranques suaves o protecciones. La potencia disipada total determina el tamaño del disipador y la eficiencia del convertidor:

$$P_{\text{total}} = P_{\text{cond}} + P_{\text{sw}} + P_{\text{drv}} + P_{\text{bloqueo}}$$

donde \(P_{\text{bloqueo}} = V_{\text{off}} I_{\text{fuga}}\) suele ser despreciable (\(<0{,}1\ \text{W}\)).

**1.1 Pérdidas de conducción**
- **MOSFET (Si, SiC) y HEMT (GaN):** en conducción se comportan como una resistencia \(R_{DS(\text{on})}(T_J)\) dependiente de la temperatura de unión:
  $$P_{\text{cond,MOS}} = I_{D,\text{rms}}^2 \cdot R_{DS(\text{on})}(T_J)$$
  Para una onda rectangular de amplitud constante \(I_L\) y ciclo útil \(D\), \(I_{D,\text{rms}} = I_L\sqrt{D}\), por lo que \(P_{\text{cond,MOS}} = D \cdot I_L^2 \cdot R_{DS(\text{on})}(T_J)\).

- **Diodo e IGBT:** presentan una tensión umbral casi constante (\(V_{F0}\) o \(V_{CE0}\)) más una resistencia dinámica (\(r_d\) o \(r_{ce}\)):
  $$P_{\text{cond,D/IGBT}} = V_{F0} \cdot I_{\text{avg}} + r_d \cdot I_{\text{rms}}^2$$
  Con corriente rectangular de amplitud \(I_L\) y duración \(D\): \(I_{\text{avg}} = D \cdot I_L\) e \(I_{\text{rms}}^2 = D \cdot I_L^2\).

**1.2 Pérdidas de conmutación y recuperación inversa (\(Q_{rr}\))**
En conmutación dura (*hard switching*) sobre carga inductiva enclavada a \(V_{DC}\):

1. **Transición lineal aproximada:** durante el encendido y apagado coexisten alta tensión y alta corriente:
   $$P_{\text{sw}} \approx \frac{1}{2} V_{DC} I_L (t_{\text{on,sw}} + t_{\text{off,sw}}) f_s = (E_{\text{on}} + E_{\text{off}}) f_s$$
2. **Recuperación inversa del diodo (\(Q_{rr}\)):** al encender el interruptor principal, el diodo complementario debe evacuar su carga almacenada \(Q_{rr}\) antes de bloquear \(V_{DC}\). La corriente pico inversa \(I_{rr}\) atraviesa el interruptor principal mientras este aún soporta \(V_{DC}\), añadiendo una pérdida:
   $$P_{rr} \approx Q_{rr} \cdot V_{DC} \cdot f_s \qquad \text{con} \qquad Q_{rr} \approx \frac{1}{2} I_{rr} t_{rr}$$

**1.3 Comparativa Si vs SiC vs GaN y Área de Operación Segura (SOA)**

| Tecnología | Tensión típica | \(Q_{rr}\) | Ventaja principal | Límite físico |
|---|---|---|---|---|
| **MOSFET Si** | \(20\text{–}600\ \text{V}\) | Alto (diodo cuerpo) | Bajo costo, fácil disparo | \(R_{DS(\text{on})} \propto V_{BR}^{2{,}5}\) |
| **IGBT Si** | \(600\text{–}6500\ \text{V}\) | Requiere diodo externo | Baja caída a alta corriente | Cola de corriente (*tail current*) limita \(f_s \lesssim 30\ \text{kHz}\) |
| **MOSFET SiC** | \(650\text{–}1700\ \text{V}\) | Muy bajo | Alta \(f_s\) y alta \(T_{J,\max}\) (\(175^\circ\text{C}\)) | \(V_{GS}\) exige \(+18\text{ V}/-4\ \text{V}\) |
| **GaN HEMT** | \(100\text{–}650\ \text{V}\) | Nulo (\(Q_{rr} = 0\)) | Conmutación ultrarrápida (\(>500\ \text{kHz}\)) | Muy sensible a inductancia parásita y \(V_{GS,\max} \approx 7\ \text{V}\) |

El **SOA** delimita la región \((V_{DS}, I_D)\) sin destrucción por: (1) límite de \(R_{DS(\text{on})}\), (2) corriente máxima de paquete \(I_{D,\max}\), (3) disipación térmica máxima, (4) tensión de ruptura \(BV_{DSS}\) y (5) *Spirito effect* (inestabilidad térmica en pulsos largos de baja \(V_{GS}\)).

#### Ejemplos

**Ejemplo resuelto.** Un MOSFET con \(R_{DS(on)}=20\ \text{m}\Omega\) conduce 10 A eficaces. La pérdida de conducción es:

\[
P=I_{rms}^2R_{DS(on)}=10^2\cdot0{,}02=2\ \text{W}
\]

#### Comprueba que funciona

```practica
id: ap-electronica-potencia-1-1
pregunta: Un MOSFET conmuta 48 V y 5 A a 100 kHz, con \(t_r=t_f=20\) ns. ¿Cuánto pierde por conmutación con \(P=\tfrac12VI(t_r+t_f)f\)?
respuesta: 0,48
unidad: W
tolerancia: 1%
pista: Suma los dos tiempos antes de multiplicar.
solucion: \(0{,}5\cdot48\cdot5\cdot40\times10^{-9}\cdot10^5=0{,}48\) W.
paso: Suma los dos tiempos antes de multiplicar.
paso: \(0{,}5\cdot48\cdot5\cdot40\times10^{-9}\cdot10^5=0{,}48\) W.
```

---

### Tema 2: Cálculo de pérdidas totales en un MOSFET de potencia · Aplicación · 25 min

#### Explicación

#### Ejemplos

Un MOSFET de SiC opera en un convertidor con carga inductiva enclavada a \(V_{DC} = 400\ \text{V}\), corriente de inductor constante \(I_L = 20\ \text{A}\), ciclo útil \(D = 0{,}60\) y frecuencia de conmutación \(f_s = 50\ \text{kHz}\). A \(T_J = 125^\circ\text{C}\), su resistencia es \(R_{DS(\text{on})} = 45\ \text{m}\Omega\), y los tiempos efectivos de cruce tensión-corriente son \(t_{\text{on,sw}} = 25\ \text{ns}\) y \(t_{\text{off,sw}} = 35\ \text{ns}\). El diodo complementario es Schottky de SiC (\(Q_{rr} \approx 0\)). Calcula \(I_{D,\text{rms}}\), \(P_{\text{cond}}\), \(P_{\text{sw}}\) y \(P_{\text{total}}\).

**Solución paso a paso:**
1. **Corriente eficaz en el MOSFET:**
   $$I_{D,\text{rms}} = I_L \sqrt{D} = 20 \sqrt{0{,}60} \approx 15{,}492\ \text{A} \quad (I_{D,\text{rms}}^2 = 240\ \text{A}^2)$$
2. **Pérdida de conducción:**
   $$P_{\text{cond}} = I_{D,\text{rms}}^2 \cdot R_{DS(\text{on})} = 240 \times 0{,}045 = 10{,}80\ \text{W}$$
3. **Pérdida de conmutación:**
   $$P_{\text{sw}} = \frac{1}{2} V_{DC} I_L (t_{\text{on,sw}} + t_{\text{off,sw}}) f_s = 0{,}5 \times 400 \times 20 \times (25 + 35)\times 10^{-9} \times 50\times 10^3 = 12{,}00\ \text{W}$$
4. **Pérdida total:**
   $$P_{\text{total}} = 10{,}80 + 12{,}00 = 22{,}80\ \text{W}$$

**Comprobación física:** Las pérdidas están bien balanceadas (\(47{,}4\%\) conducción, \(52{,}6\%\) conmutación), lo que indica que \(f_s = 50\ \text{kHz}\) es una frecuencia óptima para este dispositivo.

---

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**

Si duplicas la frecuencia de conmutación de \(50\ \text{kHz}\) a \(100\ \text{kHz}\) manteniendo iguales \(V_{DC}\), \(I_L\) y \(D\), ¿qué ocurre con \(P_{\text{cond}}\) y con \(P_{\text{sw}}\)?

<details>
<summary>Comprobar predicción</summary>

- \(P_{\text{cond}}\) **no cambia** (\(10{,}80\ \text{W}\)), porque \(I_{D,\text{rms}}\) solo depende de \(I_L\) y \(D\).
- \(P_{\text{sw}}\) **se duplica** a \(24{,}00\ \text{W}\), elevando \(P_{\text{total}}\) a \(34{,}80\ \text{W}\). Por eso aumentar \(f_s\) reduce el tamaño de \(L\) y \(C\), pero exige dispositivos más rápidos (SiC/GaN) o topologías de conmutación suave (ZVS/ZCS).

</details>

---

**Detecta el error**

Un estudiante calcula las pérdidas de conducción de un MOSFET usando \(R_{DS(\text{on})}(25^\circ\text{C}) = 30\ \text{m}\Omega\) del encabezado de la hoja de datos y la corriente media \(I_{D,\text{avg}} = D \cdot I_L\) en lugar de \(I_{D,\text{rms}}\). ¿Qué dos errores físicos comete?

1. **Error cuadrático (\(I_{\text{avg}}\) vs \(I_{\text{rms}}\)):** la potencia óhmica es \(I^2 R\), proporcional al valor **RMS al cuadrado** (\(D I_L^2\)), nunca al cuadrado de la media (\(D^2 I_L^2\)). Con \(D = 0{,}25\), subestimaría las pérdidas por un factor de \(4\).
2. **Error térmico:** en silicio y SiC, \(R_{DS(\text{on})}\) crece con la temperatura (típicamente \(1{,}5\times\text{ a }2{,}0\times\) entre \(25^\circ\text{C}\) y \(125^\circ\text{C}\)). Diseñar con el valor de \(25^\circ\text{C}\) provoca embalamiento térmico.

![Desglose de pérdidas totales de un MOSFET de potencia: conducción I_rms² R_DS(on) más conmutación durante encendido y apagado](/content/figures/eng-editorial/ep-m1-perdidas-mosfet.svg)

---

### Tema 3: Práctica de selección de MOSFET, IGBT y SiC/GaN · Integración · 40 min

#### Explicación

![Mapa de selección de MOSFET Si, GaN, SiC e IGBT según frecuencia y tensión](/content/figures/eng-editorial/epot-m1-mapa-dispositivos.svg)

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Conducción en diodo de rueda libre)**
El diodo rápido de rueda libre de un convertidor Buck conduce una corriente constante \(I_L = 16\ \text{A}\) durante un intervalo \(1 - D = 0{,}35\). Su modelo lineal a \(125^\circ\text{C}\) es \(V_{F0} = 0{,}90\ \text{V}\) y \(r_d = 15\ \text{m}\Omega\). Calcula \(I_{D,\text{avg}}\), \(I_{D,\text{rms}}\) y \(P_{\text{cond}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Corrientes media y eficaz:**
   $$I_{D,\text{avg}} = (1 - D) I_L = 0{,}35 \times 16 = 5{,}60\ \text{A}$$
   $$I_{D,\text{rms}} = I_L \sqrt{1 - D} = 16 \sqrt{0{,}35} \approx 9{,}466\ \text{A} \implies I_{D,\text{rms}}^2 = 89{,}60\ \text{A}^2$$
2. **Pérdida de conducción:**
   $$P_{\text{cond}} = V_{F0} I_{D,\text{avg}} + r_d I_{D,\text{rms}}^2 = 0{,}90(5{,}60) + 0{,}015(89{,}60) = 5{,}04 + 1{,}344 = 6{,}384\ \text{W}$$
3. **Comprobación física:** La caída directa instantánea durante conducción es \(0{,}90 + 16(0{,}015) = 1{,}14\ \text{V}\); multiplicada por \(I_{\text{avg}} = 5{,}60\ \text{A}\) da exactamente \(6{,}384\ \text{W}\).

</details>

**Ejercicio 2 (Nivel 2 · Impacto de la recuperación inversa \(Q_{rr}\))**
En un convertidor Boost a \(V_{DC} = 400\ \text{V}\) y \(f_s = 80\ \text{kHz}\), un diodo ultrarrápido de silicio presenta \(Q_{rr} = 180\ \text{nC}\) y \(t_{rr} = 30\ \text{ns}\) (aproximación triangular). Calcula la corriente pico inversa \(I_{rr}\) y la potencia adicional \(P_{rr}\) disipada en el MOSFET principal al encender. Compara el resultado con un diodo Schottky de SiC (\(Q_{rr} \approx 0\)).

<details>
<summary>Ver solución paso a paso</summary>

1. **Corriente pico de recuperación inversa:**
   $$Q_{rr} \approx \frac{1}{2} I_{rr} t_{rr} \implies I_{rr} = \frac{2 Q_{rr}}{t_{rr}} = \frac{2 \times 180\times 10^{-9}}{30\times 10^{-9}} = 12{,}0\ \text{A}$$
2. **Pérdida adicional en el MOSFET:**
   $$P_{rr} = Q_{rr} \cdot V_{DC} \cdot f_s = 180\times 10^{-9} \times 400 \times 80\times 10^3 = 5{,}76\ \text{W}$$
3. **Comparación y comprobación física:** Al sustituir por un diodo Schottky de SiC (\(Q_{rr} \approx 0\)), se eliminan \(5{,}76\ \text{W}\) de pérdidas y desaparece el pico de \(12{,}0\ \text{A}\) que se sumaba a la corriente de carga en el MOSFET, reduciendo drásticamente el ruido EMI.

</details>

#### Comprueba que funciona

**Ejercicio 3 (Nivel 3 · Selección IGBT vs MOSFET SiC y frecuencia de cruce)**
Para un inversor de \(V_{DC} = 600\ \text{V}\), \(I_L = 30\ \text{A}\), \(D = 0{,}50\) y \(f_s = 25\ \text{kHz}\), comparas dos dispositivos a \(T_J = 125^\circ\text{C}\):
- **IGBT:** \(V_{CE0} = 1{,}2\ \text{V}\), \(r_{ce} = 20\ \text{m}\Omega\), \(E_{\text{on}} + E_{\text{off}} = 2{,}4\ \text{mJ}\).
- **MOSFET SiC:** \(R_{DS(\text{on})} = 80\ \text{m}\Omega\), \(E_{\text{on}} + E_{\text{off}} = 0{,}45\ \text{mJ}\).

Calcula las pérdidas totales de ambos a \(25\ \text{kHz}\) y determina la frecuencia de cruce \(f_{\text{cruce}}\) por encima de la cual el MOSFET SiC tiene menores pérdidas totales.

<details>
<summary>Ver solución paso a paso</summary>

1. **Corrientes de trabajo:**
   $$I_{\text{avg}} = 0{,}50 \times 30 = 15{,}0\ \text{A}, \qquad I_{\text{rms}}^2 = 0{,}50 \times 30^2 = 450\ \text{A}^2$$
2. **Pérdidas del IGBT a \(25\ \text{kHz}\):**
   $$P_{\text{cond,IGBT}} = 1{,}2(15{,}0) + 0{,}020(450) = 18{,}0 + 9{,}0 = 27{,}0\ \text{W}$$
   $$P_{\text{sw,IGBT}} = 2{,}4\times 10^{-3} \times 25000 = 60{,}0\ \text{W}$$
   $$P_{\text{total,IGBT}} = 27{,}0 + 60{,}0 = 87{,}0\ \text{W}$$
3. **Pérdidas del MOSFET SiC a \(25\ \text{kHz}\):**
   $$P_{\text{cond,SiC}} = 0{,}080 \times 450 = 36{,}0\ \text{W}$$
   $$P_{\text{sw,SiC}} = 0{,}45\times 10^{-3} \times 25000 = 11{,}25\ \text{W}$$
   $$P_{\text{total,SiC}} = 36{,}0 + 11{,}25 = 47{,}25\ \text{W}$$
4. **Frecuencia de cruce \(f_{\text{cruce}}\):**
   $$P_{\text{cond,IGBT}} + E_{\text{sw,IGBT}} f_{\text{cruce}} = P_{\text{cond,SiC}} + E_{\text{sw,SiC}} f_{\text{cruce}}$$
   $$f_{\text{cruce}} = \frac{36{,}0 - 27{,}0}{(2{,}4 - 0{,}45)\times 10^{-3}} = \frac{9{,}0}{1{,}95\times 10^{-3}} \approx 4615{,}4\ \text{Hz} \approx 4{,}62\ \text{kHz}$$
5. **Comprobación física:** En DC (\(f_s \to 0\)) el IGBT conduce mejor (\(27\ \text{W} < 36\ \text{W}\)), pero su alta energía de conmutación (\(2{,}4\ \text{mJ}\)) hace que a partir de \(4{,}62\ \text{kHz}\) el MOSFET SiC sea superior. A \(25\ \text{kHz}\), el SiC ahorra casi \(40\ \text{W}\) por interruptor.

</details>

---

## Taller 1: ¿MOSFET o IGBT?

> **Qué vas a resolver:** un interruptor de 400 V conduce 20 A la mitad del tiempo. Comparas un MOSFET y un IGBT, y encuentras a qué frecuencia conviene cada uno.

### Paso 1. Los datos

| | Conducción | Energía por ciclo |
|---|---|---|
| MOSFET | \(R_{DS(on)} = 80\) mΩ | 0,4 mJ |
| IGBT | cae 1,6 V | 1,6 mJ |

### Paso 2. Pérdidas de conducción (con \(D=0{,}5\))

- MOSFET: \(I^2RD = 400\cdot0{,}08\cdot0{,}5 = 16\) W
- IGBT: \(VID = 1{,}6\cdot20\cdot0{,}5 = 16\) W

A 20 A empatan. A 40 A el MOSFET sube a 64 W (crece con el cuadrado) y el IGBT a unos 32 W.

### Paso 3. Pérdidas de conmutación

Se multiplica la energía por la frecuencia. A 50 kHz: MOSFET 20 W, IGBT 80 W. A 5 kHz: 2 W y 8 W.

### Paso 4. Compruébalo

`taller1.py`

```python
import numpy as np
import matplotlib.pyplot as plt

D = 0.5
def mosfet(I, f):
    return I**2 * 0.080 * D + 0.4e-3 * (I / 20) * f     # la energía crece con la corriente
def igbt(I, f):
    return 1.6 * I * D + 1.6e-3 * (I / 20) * f

for I, f in ((20, 5e3), (20, 50e3), (60, 5e3), (60, 50e3)):
    a, b = mosfet(I, f), igbt(I, f)
    print(f"{I} A a {f / 1000:.0f} kHz: MOSFET = {a:.0f} W   IGBT = {b:.0f} W   ->", "MOSFET" if a < b else "IGBT")

f = np.linspace(1e3, 60e3, 200)
I = 60
corte = (I**2 * 0.08 * D - 1.6 * I * D) / (1.2e-3 * I / 20)
print(f"a {I} A empatan en {corte / 1000:.1f} kHz")
plt.plot(f / 1000, mosfet(I, f), label="MOSFET, 60 A")
plt.plot(f / 1000, igbt(I, f), label="IGBT, 60 A")
plt.xlabel("frecuencia (kHz)")
plt.ylabel("calor (W)")
plt.legend()
plt.savefig("m1-perdidas.png")
```

```bash
python3 taller1.py
```

```salida
20 A a 5 kHz: MOSFET = 18 W   IGBT = 24 W   -> MOSFET
20 A a 50 kHz: MOSFET = 36 W   IGBT = 96 W   -> MOSFET
60 A a 5 kHz: MOSFET = 150 W   IGBT = 72 W   -> IGBT
60 A a 50 kHz: MOSFET = 204 W   IGBT = 288 W   -> MOSFET
a 60 A empatan en 26.7 kHz
```

![A 60 amperios el IGBT gana a baja frecuencia y el MOSFET a alta](./figures/m1-perdidas.png)

Por eso los trenes y los variadores grandes usan IGBT a pocos kilohertz, y los cargadores de teléfono usan MOSFET a cientos.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| Conducción del MOSFET: 0,8 W | No elevaste la corriente al cuadrado | \(I^2R\): \(400\cdot0{,}08\cdot0{,}5\). |
| Conmutación de 0,02 W | Usaste kHz sin convertir | La energía por ciclo se multiplica por hertz. |
| La cuenta sale bien y el equipo se calienta más | Falta la recuperación del diodo | Agrega la energía de \(Q_{rr}\), que la paga el transistor. |

## 6. Resumen de fórmulas

- Conducción MOSFET/GaN: \(P_{\text{cond}} = I_{\text{rms}}^2 R_{DS(\text{on})}(T_J)\)
- Conducción Diodo/IGBT: \(P_{\text{cond}} = V_{0} I_{\text{avg}} + r I_{\text{rms}}^2\)
- Conmutación lineal: \(P_{\text{sw}} = \frac{1}{2} V_{DC} I_L (t_{\text{on,sw}} + t_{\text{off,sw}}) f_s = (E_{\text{on}} + E_{\text{off}}) f_s\)
- Recuperación inversa: \(P_{rr} = Q_{rr} V_{DC} f_s\), \(I_{rr} \approx 2 Q_{rr} / t_{rr}\)

## 7. Bibliografía

- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Caps. 1, 2 y 4).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Cap. 1).
- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Cap. 4: *Switch Realization*).

## Autoevaluación del capítulo

```practica
id: ep1-sic
pregunta: ¿Qué ventaja dan los semiconductores de banda ancha (SiC/GaN) frente al silicio?
opciones:
- Son más baratos
- [x] Conmutan más rápido y soportan mayor temperatura y voltaje, con menos pérdidas
- Pesan menos
- No necesitan disipador nunca
pista: "Wide bandgap": mejores prestaciones eléctricas y térmicas.
paso: El silicio tiene límites de temperatura, voltaje y velocidad.
paso: SiC/GaN conmutan más rápido y aguantan más, reduciendo pérdidas y tamaño.
```

```practica
id: ep1-igbt
pregunta: Para alta potencia y frecuencias moderadas, ¿qué dispositivo combina fácil manejo de puerta y baja caída en conducción?
texto: IGBT
pista: Mezcla lo mejor del MOSFET (puerta) y del BJT (conducción).
paso: El MOSFET brilla en alta frecuencia; el BJT, en conducción.
paso: El IGBT combina puerta de MOSFET con baja caída, ideal en alta potencia.
```
