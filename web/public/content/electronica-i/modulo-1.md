# Módulo 1: Amplificador operacional ideal

**Vienes de:** [Circuitos, capítulo 3](/curso/circuitos-i/3) — ya dominas Thévenin y análisis nodal.

**Sigues con:** [Módulo 2: Capacitores: campo eléctrico, i = C dv/dt y energía](/curso/electronica-i/2).
**Necesitas:** Análisis nodal ([capítulo 2](/curso/circuitos-i/2)).
**Al terminar podrás:**
- Justificar las dos reglas de oro del op-amp ideal con realimentación negativa (\(v_+ = v_-\) e \(i_+ = i_- = 0\)).
- Deducir las ganancias del inversor, no inversor, sumador y seguidor.
- Calcular corrientes de salida y carga en problemas tipo parcial (incluida la captura real).

#### Marco teórico y modelo mental
Un amplificador operacional (op-amp, como el clásico LM741 o TL081) es un circuito integrado compuesto internamente por tres etapas: (1) un **par diferencial** de entrada con transistores apareados que ofrece una resistencia diferencial enorme (\(R_i \sim 10^6\text{–}10^{12}\,\Omega\)), (2) una etapa de **ganancia de voltaje muy alta** (\(A \sim 10^5\text{–}10^6\)) y (3) un seguidor **push-pull** de salida de muy baja impedancia (\(R_o \sim 50\text{–}100\,\Omega\)), alimentado externamente por dos rieles DC (\(+V_{CC}\) y \(-V_{EE}\), típicamente \(\pm 12\,\text{V}\) o \(\pm 15\,\text{V}\)).

### Antes de empezar: el problema en palabras y los símbolos

Un amplificador operacional tiene dos entradas y compara cuál es mayor. Con un cable que devuelve parte de la salida a la entrada (−), se vuelve obediente: mueve la salida **lo que haga falta** para que las dos entradas queden iguales. Esa es la única idea del módulo; todo lo demás es ley de Ohm.

| Símbolo | Qué es |
|---|---|
| \(v_+, v_-\) | Tensión en las entradas; con realimentación negativa son iguales |
| \(R_f\) | Resistencia que devuelve la salida a la entrada (−) |
| \(\pm V_{sat}\) | Lo máximo que la salida puede dar, por su fuente |

### Tema 1: Modelo del op-amp y por qué v+ = v- e i = 0 · Aplicación · 30 min

#### Explicación

**Problema de apertura**
Un amplificador operacional real tiene ganancia \(A = 10^5\), pero si lo dejas en lazo abierto basta \(1\,\text{mV}\) de ruido en la entrada para que la salida sature contra el riel de \(\pm 15\,\text{V}\). ¿Cómo se modela el op-amp por dentro y qué logra conectarle una resistencia desde la salida hacia la entrada inversora?

**Construcción y circuito equivalente interno**
El comportamiento eléctrico del op-amp en su zona lineal se representa mediante el circuito equivalente de dos puertos de la figura:

![Modelo equivalente interno del amplificador operacional](/content/figures/circuitos/c09-modelo-equivalente.svg)

De este modelo físico nacen las dos propiedades ideales cuando pasamos al límite de un op-amp ideal (\(R_i \to \infty,\; R_o \to 0,\; A \to \infty\)):

1. **Corrientes de entrada nulas (\(i_+ = i_- = 0\)):** como \(R_i\) entre los terminales \(v_+\) y \(v_-\) es del orden de megaohmios o teraohmios (en JFET/CMOS), la corriente que entra por ambos pines es despreciable (\(i_+ = \frac{v_+ - v_-}{R_i} \approx 0\)).

2. **Ecuación de la fuente controlada (\(V_o = A(v_+ - v_-)\)):** la salida amplifica únicamente la *diferencia* entre la entrada no inversora (\(+\)) y la inversora (\(-\)), acotada siempre por las fuentes de alimentación (\(-V_{EE} \le V_o \le +V_{CC}\)).

**Por qué la realimentación negativa fuerza \(v_+ = v_-\) (deducción numérica)**
Supón un op-amp con \(A = 10^5\) y alimentación \(\pm 15\,\text{V}\). Si conectas una trayectoria desde \(V_o\) hacia el pin inversor \(v_-\) (**realimentación negativa**) y el circuito fija \(V_o = 5\,\text{V}\) en la zona lineal:
\[
v_+ - v_- = \frac{V_o}{A} = \frac{5\,\text{V}}{10^5} = 50\,\mu\text{V} = 0.00005\,\text{V} \approx 0
\]
Cualquier desviación mínima hace que \(V_o\) empuje a \(v_-\) en sentido opuesto hasta igualar \(v_-\) con \(v_+\). En resumen, bajo **realimentación negativa sin saturación** se cumplen las dos reglas de oro:

\[
\boxed{\,v_+ = v_- \quad \text{(cortocircuito virtual)}, \qquad i_+ = i_- = 0\,}
\]

#### Ejemplos

**Ejemplo resuelto 1.1: Lazo abierto (comparador) vs. realimentación negativa**
Un op-amp tiene ganancia en lazo abierto \(A = 2\times 10^5\), \(R_i = 2\,\text{M}\Omega\) y alimentación \(\pm 12\,\text{V}\).
- **Caso A (lazo abierto, sin realimentación):** Si aplicas \(v_+ = 1.001\,\text{V}\) y \(v_- = 1.000\,\text{V}\), la salida ideal sería \(V_o = 2\times 10^5 (0.001) = +200\,\text{V}\).

Como la alimentación máxima es \(+12\,\text{V}\), el op-amp **satura en \(+12\,\text{V}\)** y **NO se cumple** \(v_+ = v_-\).
- **Caso B (con realimentación negativa, \(V_o = -6\,\text{V}\)):** La diferencia real entre pines vale \(v_+ - v_- = \frac{-6}{2\times 10^5} = -30\,\mu\text{V}\) y la corriente de entrada es \(i_+ = \frac{-30\,\mu\text{V}}{2\,\text{M}\Omega} = -15\,\text{pA} \approx 0\), validando \(v_+ = v_-\) e \(i_+ = i_- = 0\).

#### Comprueba que funciona

```practica
id: ap-electronica-i-1-1
pregunta: Un op-amp en lazo abierto tiene \(A=2\times10^5\) y alimentación de ±12 V. ¿Qué diferencia \(v_+-v_-\) basta para saturarlo, en µV?
respuesta: 60
unidad: µV
tolerancia: 1%
pista: Divide la tensión máxima de salida entre la ganancia.
solucion: \(12/(2\times10^5)=60\ \mu\text{V}\).
paso: Divide la tensión máxima de salida entre la ganancia.
paso: \(12/(2\times10^5)=60\ \mu\text{V}\).
```

### Tema 2: Amplificador inversor y no inversor deducidos · Aplicación · 35 min

#### Explicación

En el **inversor** de la figura, \(v_+ = 0 \implies v_- = 0\). Aplicando LKC en el nodo \(v_-\) (como \(i_- = 0\)):

\[
\frac{V_i - 0}{R_1} + \frac{V_o - 0}{R_f} = 0 \implies \boxed{\,\frac{V_o}{V_i} = -\frac{R_f}{R_1}\,}
\]

![Amplificador operacional inversor](/content/figures/circuitos/c09-opamp-inversor.svg)

Para el **no inversor** (la señal \(V_i\) entra en \(v_+\) y \(R_1\) va a tierra desde \(v_-\)), \(v_- = V_i\) y \(R_1, R_f\) forman un divisor desde \(V_o\): \(V_i = V_o \frac{R_1}{R_1 + R_f} \implies \boxed{\,\frac{V_o}{V_i} = 1 + \frac{R_f}{R_1}\,}\).

A partir de las mismas dos reglas (\(v_+ = v_-\) e \(i_+ = i_- = 0\)) se deducen las topologías clásicas restantes:

- **Seguidor de voltaje (buffer):** caso límite del no inversor con \(R_f = 0\) y \(R_1 = \infty\), donde \(V_o = V_i\). Aísla etapas porque no absorbe corriente (\(i_+ = 0\)) y entrega corriente desde su salida de baja impedancia.

- **Sumador inversor:** conecta varias entradas \(V_1, V_2, \dots\) a la tierra virtual \(v_- = 0\) mediante \(R_1, R_2, \dots\); por LKC en \(v_-\), \(V_o = -R_f\!\left(\frac{V_1}{R_1} + \frac{V_2}{R_2} + \dots\right)\).

- **Amplificador diferencial (restador):** combina un divisor en \(v_+\) con LKC en \(v_-\); con las cuatro resistencias iguales \(R\), entrega \(V_o = V_2 - V_1\).

- **Cascada y saturación:** en etapas encadenadas la ganancia ideal se multiplica si la segunda etapa no carga a la primera, siempre dentro de los rieles \(-V_{EE} \le V_o \le +V_{CC}\) (al saturar se pierde \(v_+ = v_-\)).

#### Ejemplos

```animacion
opamp-simulador
```

**Ejemplo resuelto 2.1: Problema de examen — Op-Amp inversor con carga \(R_L = 25\,\text{k}\Omega\)**
Calcula \(I\), \(V_o\), \(I_L\) y \(I_o\) para el amplificador operacional ideal de la figura (\(V_i = 1\,\text{V}\), \(R_1 = 10\,\text{k}\Omega\), \(R_f = 100\,\text{k}\Omega\), \(R_L = 25\,\text{k}\Omega\)):

![Problema real: Op-Amp inversor con carga RL = 25 kΩ](/content/figures/circuitos/c09-opamp-carga-25k.svg)

**Solución paso a paso:**
1. Por tierra virtual: \(V_p = V_n = 0\,\text{V}\).
2. Corriente de entrada y realimentación: \(I = \frac{1 - 0}{10\,\text{k}\Omega} = \mathbf{0.1\,\text{mA}}\).
3. Voltaje de salida: \(V_o = -\frac{100\,\text{k}\Omega}{10\,\text{k}\Omega}(1\,\text{V}) = \mathbf{-10\,\text{V}}\).
4. Corriente en la carga \(R_L = 25\,\text{k}\Omega\) (con la flecha hacia arriba): \(I_L = \frac{0 - (-10)}{25\,\text{k}\Omega} = \mathbf{0.4\,\text{mA}}\) hacia arriba.
5. LKC en el nodo de salida \(V_o\): el op-amp **absorbe** ambas corrientes: \(I_o = I + I_L = 0.1 + 0.4 = \mathbf{0.5\,\text{mA}}\).

#### Comprueba que funciona

```practica
id: ap-electronica-i-1-2
pregunta: En un inversor ideal, \(R_1=2\ \text{k}\Omega\), \(R_f=18\ \text{k}\Omega\) y \(V_i=0{,}4\) V. ¿Cuánto vale \(V_o\)?
respuesta: -3,6
unidad: V
tolerancia: 1%
pista: La ganancia del inversor es \(-R_f/R_1\).
solucion: \(-9\cdot0{,}4=-3{,}6\) V.
paso: La ganancia del inversor es \(-R_f/R_1\).
paso: \(-9\cdot0{,}4=-3{,}6\) V.
```

## Taller 1: Adaptar un sensor a un microcontrolador

> **Qué vas a resolver:** un sensor entrega de 0 a 100 mV y el conversor del microcontrolador lee de 0 a 5 V. Diseñas el amplificador, calculas qué pasa si el sensor se pasa y cuánto influyen las resistencias reales.

### Paso 1. La ganancia

\(\frac{5}{0.1} = 50\). Se usa el **no inversor**, porque la salida debe ser positiva: \(1+\frac{R_f}{R_1} = 50\), así que \(R_f = 49R_1\). Con \(R_1 = 1\) kΩ hacen falta 49 kΩ. El valor comercial más cercano es 47 kΩ: ganancia **48**.

### Paso 2. Tres puntos

| Sensor | Salida | ¿Válida? |
|---|---|---|
| 50 mV | 2.4 V | Sí |
| 100 mV | 4.8 V | Sí |
| 150 mV | 7.2 V | No: con fuente de 5 V se queda en 5 V |

Quedarse un poco por debajo de 5 V es bueno: deja margen antes del límite.

### Paso 3. Las resistencias no son exactas

Con tolerancia de 1 %, la peor ganancia es \(1+\frac{47\cdot1.01}{0.99} = 48.95\) y la menor \(1+\frac{47\cdot0.99}{1.01} = 47.07\). Casi ±2 %: el error **se suma**. Por eso se calibra por programa.

### Paso 4. Compruébalo

`taller1.py`

```python
import numpy as np

R1, Rf, Vcc = 1e3, 47e3, 5.0
salida = lambda v, r1=R1, rf=Rf: np.clip(v * (1 + rf / r1), 0, Vcc)
for mv in (50, 100, 150):
    print(f"sensor {mv:3d} mV -> {salida(mv / 1000):.2f} V   lectura de 10 bits: {round(salida(mv / 1000) / Vcc * 1023)}")

azar = np.random.default_rng(0)
g = 1 + Rf * azar.uniform(0.99, 1.01, 10_000) / (R1 * azar.uniform(0.99, 1.01, 10_000))
print(f"10 000 placas con resistencias de 1 %: ganancia entre {g.min():.2f} y {g.max():.2f}; el 95 % entre {np.percentile(g, 2.5):.2f} y {np.percentile(g, 97.5):.2f}")
```

```bash
python3 taller1.py
```

```salida
sensor  50 mV -> 2.40 V   lectura de 10 bits: 491
sensor 100 mV -> 4.80 V   lectura de 10 bits: 982
sensor 150 mV -> 5.00 V   lectura de 10 bits: 1023
10 000 placas con resistencias de 1 %: ganancia entre 47.08 y 48.94; el 95 % entre 47.28 y 48.73
```

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| Ganancia 47 | Usaste la fórmula del inversor | El no inversor suma 1: \(1+\frac{R_f}{R_1}\). |
| Salida pegada en 5 V o en 0 V | \(v_+\) y \(v_-\) intercambiadas | \(R_f\) va siempre a la entrada (−). |
| Con 5 V de fuente solo llega a 3.5 V | Ese op-amp no alcanza sus extremos | Busca uno *rail-to-rail*, que sí llega casi a la fuente. |

### Tema 3: Práctica de amplificador inversor, no inversor y sumador · Aplicación · 60 min

#### Explicación

Para resolver cualquier circuito lineal con amplificadores operacionales sigue siempre el mismo orden: (1) confirma que existe realimentación negativa hacia \(v_-\), (2) fija \(i_+ = i_- = 0\) y \(v_- = v_+\), (3) escribe LKC en los nodos de entrada para despejar \(V_o\), y (4) verifica que \(V_o\) no supere los rieles \(\pm V_{\text{sat}}\) antes de calcular la corriente de salida \(I_o\).

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Básico)**

![Amplificador inversor básico](/content/figures/circuitos/electronica-i-m1-fig2-447.svg)

En el amplificador inversor de la figura, \(R_1 = 2\,\text{k}\Omega\), \(R_f = 10\,\text{k}\Omega\) y \(V_i = 1.5\,\text{V}\). Calcula \(V_o\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Con realimentación negativa y \(v_+\) a tierra, \(v_- = v_+ = 0\,\text{V}\) (*tierra virtual*) e \(i_- = 0\) (no entra corriente al op-amp).
- **Paso 1 (LKC en \(v_-\)):** Toda la corriente que entra por \(R_1\) debe seguir por \(R_f\): \(\frac{V_i - 0}{R_1} + \frac{V_o - 0}{R_f} = 0\).
- **Paso 2 (Despeje):**
  \[V_o = -\frac{R_f}{R_1}V_i = -\frac{10\,\text{k}\Omega}{2\,\text{k}\Omega}(1.5\,\text{V}) = \mathbf{-7.5\,\text{V}}\]
- **Comprobación:** La corriente por \(R_1\) es \(1.5 / 2\,\text{k} = 0.75\,\text{mA}\); por \(R_f\) es \((0 - (-7.5))/10\,\text{k} = 0.75\,\text{mA}\). Coinciden (LKC verificada) y \(|-7.5| < 12\,\text{V}\) (no satura).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Amplificador no inversor](/content/figures/circuitos/c09-ej2-no-inversor.svg)

Un amplificador no inversor recibe \(V_i = 0.8\,\text{V}\) en su entrada \(+\) y tiene \(R_1 = 1\,\text{k}\Omega\) a tierra y \(R_f = 9\,\text{k}\Omega\). Calcula \(V_o\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Como \(v_- = v_+ = V_i\) e \(i_- = 0\), \(R_1\) y \(R_f\) forman un divisor de tensión puro desde \(V_o\) hasta tierra.
- **Paso 1 (Divisor en \(v_-\)):** \(v_- = V_o \frac{R_1}{R_1 + R_f} = V_i\).
- **Paso 2 (Despeje):**
  \[V_o = \left(1 + \frac{R_f}{R_1}\right)V_i = \left(1 + \frac{9\,\text{k}\Omega}{1\,\text{k}\Omega}\right)(0.8\,\text{V}) = \mathbf{8\,\text{V}}\]
- **Comprobación:** El divisor da \(8\,\text{V} \cdot \frac{1}{1+9} = 0.8\,\text{V} = v_+\). Correcto.

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Seguidor de voltaje (buffer)](/content/figures/circuitos/c09-ej3-seguidor.svg)

Si conectas la salida directamente a la entrada inversora (\(R_f = 0, R_1 = \infty\)) y aplicas \(3.3\,\text{V}\) en \(v_+\), ¿qué voltaje entrega \(V_o\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Al tener realimentación negativa directa sin resistencias, \(v_- = v_+\) obliga a la salida a copiar exactamente la entrada (\(A_v = 1\)), mientras \(i_+ = 0\) evita cargar la fuente.
- **Resultado:** \(V_o = v_- = v_+ = \mathbf{3.3\,\text{V}}\).
- **Comprobación:** Si \(V_o\) intentara bajar a \(3.2\,\text{V}\), \(v_+ - v_- = +0.1\,\text{V}\) multiplicado por \(A \sim 10^5\) empujaría de inmediato la salida hacia arriba hasta equilibrar en \(3.3\,\text{V}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Amplificador sumador inversor](/content/figures/circuitos/c09-ej4-sumador.svg)

Dos entradas \(V_1 = 2\,\text{V}\) (por \(10\,\text{k}\Omega\)) y \(V_2 = -1\,\text{V}\) (por \(5\,\text{k}\Omega\)) entran al nodo \(v_-\) con \(R_f = 20\,\text{k}\Omega\). Halla \(V_o\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Por tierra virtual \(v_- = 0\,\text{V}\), las dos ramas de entrada no se interfieren entre sí y sus corrientes se suman en el nodo \(v_-\) hacia \(R_f\).
- **Paso 1 (LKC en \(v_- = 0\)):** \(\frac{2 - 0}{10\,\text{k}} + \frac{-1 - 0}{5\,\text{k}} + \frac{V_o - 0}{20\,\text{k}} = 0\).
- **Paso 2 (Cálculo):** \(0.2\,\text{mA} - 0.2\,\text{mA} + \frac{V_o}{20\,\text{k}} = 0 \implies \mathbf{V_o = 0\,\text{V}}\).
- **Comprobación:** \(V_1\) empuja \(0.2\,\text{mA}\) hacia el nodo y \(V_2\) extrae \(0.2\,\text{mA}\); la corriente neta por \(R_f\) es cero, luego \(V_o = 0\,\text{V}\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Saturación de rieles](/content/figures/circuitos/c09-ej5-saturacion.svg)

Un op-amp alimentado con \(\pm 12\,\text{V}\) tiene ganancia \(-15\) y recibe \(V_i = 1.2\,\text{V}\). ¿Qué entrega realmente a la salida?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Un op-amp no puede entregar más tensión que sus rieles de alimentación DC (\(-V_{EE} \le V_o \le +V_{CC}\)).
- **Paso 1 (Cálculo lineal tentativo):** \(V_{o,\text{ideal}} = -15(1.2\,\text{V}) = -18\,\text{V}\).
- **Paso 2 (Chequeo de saturación):** Como \(-18\,\text{V} < -12\,\text{V}\), la etapa de salida choca contra el riel negativo: **satura en \(\mathbf{-12\,\text{V}}\)**.
- **Comprobación:** Al saturar, ya no se cumple \(v_+ = v_-\): \(v_- = V_i \frac{15}{16} + (-12)\frac{1}{16} = 0.375\,\text{V} \neq 0\).

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Amplificador diferencial](/content/figures/circuitos/c09-ej6-diferencial.svg)

En un amplificador diferencial con las cuatro resistencias iguales \(R = 10\,\text{k}\Omega\), \(V_1 = 3.2\,\text{V}\) (rama inversora) y \(V_2 = 5.0\,\text{V}\) (rama no inversora). Halla \(V_o\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Por linealidad (superposición) o LKC en \(v_+\) y \(v_-\) con \(v_+ = v_-\), cuando todas las resistencias son iguales el circuito resta exactamente las dos entradas.
- **Paso 1 (Tensión en \(v_+\)):** Divisor de tensión con \(i_+ = 0\): \(v_+ = V_2 \frac{10\,\text{k}}{10\,\text{k}+10\,\text{k}} = \frac{5.0}{2} = 2.5\,\text{V}\).
- **Paso 2 (LKC en \(v_- = 2.5\,\text{V}\)):** \(\frac{3.2 - 2.5}{10\,\text{k}} + \frac{V_o - 2.5}{10\,\text{k}} = 0 \implies V_o = 2(2.5) - 3.2 = \mathbf{1.8\,\text{V}}\).
- **Comprobación:** Con fórmula directa \(V_o = V_2 - V_1 = 5.0 - 3.2 = 1.8\,\text{V}\). Coincide.

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Dos etapas en cascada](/content/figures/circuitos/c09-ej7-cascada.svg)

Una primera etapa inversora (\(R_1 = 2\,\text{k}\Omega, R_f = 6\,\text{k}\Omega\)) alimenta a una segunda etapa no inversora (\(R_a = 1\,\text{k}\Omega, R_b = 4\,\text{k}\Omega\)). Si \(V_i = 0.5\,\text{V}\), halla \(V_o\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Como la etapa 2 tiene entrada por \(v_+\) con \(i_+ = 0\), **no carga** a la salida de la etapa 1; por ello las ganancias se multiplican sin atenuación.
- **Paso 1 (Salida de etapa 1):** \(V_{o1} = -\frac{6\,\text{k}}{2\,\text{k}}(0.5\,\text{V}) = -3(0.5) = -1.5\,\text{V}\).
- **Paso 2 (Salida de etapa 2):** \(V_o = \left(1 + \frac{4\,\text{k}}{1\,\text{k}}\right)(-1.5\,\text{V}) = 5(-1.5) = \mathbf{-7.5\,\text{V}}\).
- **Comprobación:** Ganancia total \((-3)(+5) = -15\); \(-15(0.5\,\text{V}) = -7.5\,\text{V}\).

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Corriente de salida con carga en inversor](/content/figures/circuitos/c09-ej8-carga3k.svg)

En el circuito inversor con \(V_i = 2\,\text{V}, R_1 = 4\,\text{k}\Omega, R_f = 12\,\text{k}\Omega\) y carga \(R_L = 3\,\text{k}\Omega\) a tierra, calcula \(V_o\) y la corriente que entrega el pin de salida del op-amp.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** \(V_o\) depende solo de \(R_f/R_1\) (porque \(R_L\) está conectada a la salida de baja impedancia), pero la corriente \(I_o\) del pin de salida debe satisfacer LKC sumando la corriente de realimentación y la de la carga.
- **Paso 1 (Voltaje de salida):** \(V_o = -\frac{12\,\text{k}}{4\,\text{k}}(2\,\text{V}) = \mathbf{-6\,\text{V}}\).
- **Paso 2 (Corriente por \(R_1\) y \(R_f\)):** Desde \(v_- = 0\,\text{V}\) hacia \(V_o = -6\,\text{V}\): \(I_f = \frac{0 - (-6)}{12\,\text{k}} = 0.5\,\text{mA}\) (entra al nodo de salida).
- **Paso 3 (Corriente por \(R_L\) y LKC en salida):** Desde tierra (\(0\,\text{V}\)) hacia \(V_o = -6\,\text{V}\): \(I_L = \frac{0 - (-6)}{3\,\text{k}} = 2.0\,\text{mA}\). El pin de salida del op-amp **absorbe** \(I_o = 0.5 + 2.0 = \mathbf{2.5\,\text{mA}}\).
- **Comprobación:** \(I_1 = 2 / 4\,\text{k} = 0.5\,\text{mA} = I_f\), y la suma de corrientes hacia \(V_o\) entra al op-amp porque \(V_o\) es negativo respecto a tierra.

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice la diferencia \(v_+ - v_-\) cuando el op-amp no está saturado.

<details>
<summary>Comprobar predicción</summary>

Prácticamente cero (\(v_+ = v_-\)).

</details>

**Detecta el error**

Un alumno usó \(v_+ = v_-\) en un circuito donde la salida regresa a la entrada **positiva**. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Esa igualdad no es una propiedad del amplificador: la consigue la realimentación negativa, que corrige cada diferencia. Con realimentación positiva la diferencia se **refuerza** y la salida se va a un extremo. Ese circuito es un comparador con histéresis: se analiza preguntando cuánto vale \(v_+\) con la salida arriba y con la salida abajo.

</details>

## Resumen de fórmulas

| Configuración | Relación entrada-salida | Dónde se dedujo |
|---|---|---|
| Inversor | \(V_o/V_i = -R_f/R_1\) | Tema 2 |
| No inversor | \(V_o/V_i = 1 + R_f/R_1\) | Tema 2 |
| Seguidor (buffer) | \(V_o = V_i\) | Tema 2 |
| Sumador inversor | \(V_o = -R_f(V_1/R_1 + V_2/R_2)\) | Tema 2 |
| Diferencial (\(R\) iguales) | \(V_o = V_2 - V_1\) | Tema 2 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 5.

## Autoevaluación interactiva

```practica
id: e1m1-ni
pregunta: Op-amp NO inversor con \(R_f=100\ \text{k}\Omega\) y \(R_{in}=50\ \text{k}\Omega\). Ganancia \(1+R_f/R_{in}\)?
respuesta: 3
pista: No inversor: \(1+R_f/R_{in}\).
solucion: \(1+100/50=3\).
paso: \(1+100/50=3\).
paso: Resultado comprobado: 3.
```

```practica
id: e1m1-rules
pregunta: Reglas de oro del op-amp ideal realimentado:
opciones:
- [x] No entra corriente por las entradas y \(v_+=v_-\)
- La salida siempre es 0
- La ganancia en lazo abierto es 1
- Entra corriente infinita
pista: Son dos condiciones.
solucion: Impedancia de entrada infinita (no entra corriente) y cortocircuito virtual \(v_+=v_-\).
paso: Impedancia de entrada infinita (no entra corriente) y cortocircuito virtual \(v_+=v_-\).
paso: Verifica unidades y consistencia del resultado.
```
