# Módulo 2: Capacitores: campo eléctrico, i = C dv/dt y energía

**Vienes de:** [Módulo 1](/curso/electronica-i/1) — ya dominas circuitos resistivos DC y op-amps ideales.

**Sigues con:** [Módulo 3: Magnetismo e inductores: Biot-Savart, Faraday y v = L di/dt](/curso/electronica-i/3).
**Necesitas:** Derivada e integral ([Cálculo, capítulo 3](/curso/calculo/3)).
**Al terminar podrás:**
- Deducir \(i_C = C\frac{dv_C}{dt}\) desde la carga \(q = C v\) y la energía \(w_C = \frac{1}{2}Cv^2\) integrando la potencia.
- Justificar por qué el voltaje de un capacitor es continuo y por qué en DC estable es un circuito abierto.
- Combinar capacitores en serie y en paralelo.

### Antes de empezar: el problema en palabras y los símbolos

Un capacitor es como un balde para carga eléctrica. La tensión es el nivel del agua. Para que el nivel suba, tiene que entrar agua, y no puede subir de golpe. De ahí salen las dos reglas que más se usan: **si el nivel no cambia, no pasa corriente**, y **la tensión no salta**.

| Símbolo | Qué es | Unidad |
|---|---|---|
| \(q\) | Carga guardada | C (coulomb) |
| \(C\) | Cuánta carga cabe por cada voltio | F (faradio) |
| \(\frac{dv}{dt}\) | Qué tan rápido cambia la tensión | V/s |
| \(w\) | Energía guardada: \(\frac12Cv^2\) | J |

### Tema 1: De dónde sale C = εA/d e i = C dv/dt · Aplicación · 35 min

#### Explicación

**Problema de apertura**
En un circuito DC estable de \(10\,\text{V}\), conectas un capacitor de \(100\,\mu\text{F}\). ¿Por qué al inicio circula corriente pero después cae a cero?

Un **capacitor** consta de dos placas conductoras paralelas de área \(A\) separadas por un aislante (dieléctrico) de espesor \(d\) y permitividad \(\varepsilon\). Al aplicar un voltaje \(v\), se acumula carga \(+q\) en una placa y \(-q\) en la otra, creando un campo eléctrico \(E = v/d\). Por la ley de Gauss, \(q = \varepsilon A E = \underbrace{\left(\frac{\varepsilon A}{d}\right)}_{C} v\):

\[
q(t) = C\,v_C(t)
\]

Derivando ambos lados respecto al tiempo \(t\) (como \(C\) es constante y \(i = dq/dt\)):

\[
\boxed{\,i_C(t) = C\,\frac{dv_C(t)}{dt}, \qquad v_C(t) = \frac{1}{C}\int_{t_0}^t i_C(\tau)\,d\tau + v_C(t_0)\,}
\]

#### Ejemplos

![Circuito RC en corriente continua](/content/figures/circuitos/c10-capacitor.svg)

**Ejemplo resuelto.** Dos placas de \(0{,}01\ \text{m}^2\) separadas 0,1 mm con aire (\(\varepsilon = 8{,}85\times10^{-12}\) F/m).

1. Capacidad: \(C = \varepsilon A/d = 8{,}85\times10^{-12}\cdot 0{,}01/0{,}0001 = 885\) pF.
2. La tensión sube 10 V en 1 µs: \(dv/dt = 10^7\) V/s.
3. Corriente: \(i = C\,dv/dt = 885\times10^{-12}\cdot 10^7 = 8{,}85\) mA.

Si la tensión deja de cambiar, \(dv/dt = 0\) y la corriente es cero.

#### Comprueba que funciona

```practica
id: ap-electronica-i-2-1
pregunta: La tensión de un capacitor de 4 µF sube 6 V en 2 ms a ritmo constante. ¿Qué corriente circula?
respuesta: 12
unidad: mA
tolerancia: 1%
pista: Usa \(i=C\,\Delta v/\Delta t\).
solucion: \(4\times10^{-6}\cdot 6/0{,}002=12\) mA.
paso: Usa \(i=C\,\Delta v/\Delta t\).
paso: \(4\times10^{-6}\cdot 6/0{,}002=12\) mA.
```

### Tema 2: Energía w = ½Cv² deducida y continuidad de v_C · Aplicación · 30 min

#### Explicación

![Dualidad energética y continuidad entre capacitor e inductor](/content/figures/eng-editorial/elec-capacitor-energia.svg)

Observa la simetría exacta entre capacitor (`v_C` continua) e inductor (`i_L` continua).

**De dónde sale \(w_C = \frac{1}{2}C v^2\)**
La energía almacenada es la integral de la potencia \(p(t) = v\,i = v\left(C\frac{dv}{dt}\right)\):

\[
\begin{aligned}
w_C(t) &= \int_{-\infty}^t v(\tau)\,C\frac{dv(\tau)}{d\tau}\,d\tau = C \int_0^{v(t)} v\,dv = \boxed{\,\frac{1}{2}C\,v^2(t)\,}
\end{aligned}
\]

#### Ejemplos

**Consecuencias físicas directas de \(i_C = C\,dv_C/dt\):**
1. **En DC estable:** si \(v_C\) es constante, \(dv_C/dt = 0 \implies i_C = 0\): el capacitor se comporta como un **circuito abierto**.
2. **Continuidad del voltaje:** si \(v_C\) diera un salto instantáneo, \(dv_C/dt\) sería infinito y exigiría una corriente infinita (imposible en circuitos reales); por tanto \(\boxed{\,v_C(0^+) = v_C(0^-)\,}\).

#### Comprueba que funciona

```practica
id: ap-electronica-i-2-2
pregunta: ¿Cuánta energía guarda un capacitor de 470 µF cargado a 20 V?
respuesta: 94
unidad: mJ
tolerancia: 1%
pista: Usa \(w=\tfrac12Cv^2\).
solucion: \(0{,}5\cdot470\times10^{-6}\cdot400=94\) mJ.
paso: Usa \(w=\tfrac12Cv^2\).
paso: \(0{,}5\cdot470\times10^{-6}\cdot400=94\) mJ.
```

### Tema 3: Capacitores en serie y en paralelo · Aplicación · 20 min

#### Explicación

- **En paralelo** comparten voltaje \(v\): \(i = \sum C_k \frac{dv}{dt} \implies \boxed{\,C_{\text{eq}} = C_1 + C_2 + \dots\,}\) (suman, al revés que resistencias).
- **En serie** comparten corriente \(i\): \(v = \sum \frac{1}{C_k}\int i\,dt \implies \boxed{\,\frac{1}{C_{\text{eq}}} = \frac{1}{C_1} + \frac{1}{C_2} + \dots\,}\).

![Asociación de capacitores en paralelo (suman capacidad) y en serie (dividen tensión y soportan mayor voltaje total)](/content/figures/eng-editorial/ei-m2-capacitores-asociacion.svg)

#### Ejemplos

**Ejemplo resuelto.** Conectas en serie un capacitor de 6 µF y otro de 3 µF a una batería de 9 V.

1. En serie se suman los inversos: \(\dfrac{1}{C_{eq}} = \dfrac{1}{6} + \dfrac{1}{3} = \dfrac{1}{2}\), así que \(C_{eq} = 2\ \mu\text{F}\).
2. La carga es la misma en los dos: \(q = C_{eq}V = 2\ \mu\text{F}\cdot 9\ \text{V} = 18\ \mu\text{C}\).
3. Tensión en el de 6 µF: \(18/6 = 3\) V.
4. Tensión en el de 3 µF: \(18/3 = 6\) V.
5. Comprobación: \(3 + 6 = 9\) V, la tensión de la batería.

El capacitor más pequeño se queda con más tensión. Si los conectaras en paralelo, los dos tendrían 9 V y la capacidad sería \(6 + 3 = 9\ \mu\text{F}\).

#### Comprueba que funciona

```practica
id: ap-electronica-i-2-3
pregunta: Tienes 10 µF en serie con 15 µF, y el conjunto en paralelo con 4 µF. ¿Cuál es la capacitancia equivalente?
respuesta: 10
unidad: µF
tolerancia: 1%
pista: Reduce primero la pareja en serie.
solucion: La serie da \(150/25=6\ \mu\text{F}\), y \(6+4=10\ \mu\text{F}\).
paso: Reduce primero la pareja en serie.
paso: La serie da \(150/25=6\ \mu\text{F}\), y \(6+4=10\ \mu\text{F}\).
```

### Tema 4: Práctica de corriente, energía y redes de capacitores · Aplicación · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Corriente en un capacitor](/content/figures/circuitos/electronica-i-m2-fig2-727.svg)

El voltaje en un capacitor de \(C = 10\,\mu\text{F}\) sube linealmente de \(0\,\text{V}\) a \(5\,\text{V}\) en \(2\,\text{ms}\). Calcula la corriente \(i_C\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[i_C = C\frac{dv}{dt} = (10\times 10^{-6})\frac{5 - 0}{2\times 10^{-3}} = \mathbf{25\,\text{mA}}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Energía almacenada](/content/figures/circuitos/electronica-i-m2-fig3-727.svg)

Un capacitor de \(C = 220\,\mu\text{F}\) se carga a \(V = 10\,\text{V}\). Calcula su carga \(q\) y energía almacenada \(w_C\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[q = CV = 220\,\mu\text{F}(10\,\text{V}) = \mathbf{2.2\,\text{mC}}, \qquad w_C = \frac{1}{2}CV^2 = \frac{1}{2}(220\times 10^{-6})(100) = \mathbf{11\,\text{mJ}}\]

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Capacitores en paralelo y en serie](/content/figures/circuitos/ex10-3.svg)

Calcula \(C_{\text{eq}}\) de \(6\,\mu\text{F}\) en serie con \((4\,\mu\text{F} \parallel 8\,\mu\text{F})\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento:** Paralelo: \(4 + 8 = 12\,\mu\text{F}\).
- **Paso 3 · Despeje y cálculo:** Serie con \(6\,\mu\text{F}\): \(C_{\text{eq}} = \frac{6\cdot 12}{6+12} = \mathbf{4\,\mu\text{F}}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Capacitor en DC estable](/content/figures/circuitos/electronica-i-m2-fig4-727.svg)

En el circuito DC de la figura en estado estable, halla \(v_C\) y la corriente \(I\) que entra al capacitor.

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** En DC estable \(dv_C/dt = 0 \implies i_C = \mathbf{0\,\text{A}}\) (circuito abierto), luego \(v_C = \mathbf{10\,\text{V}}\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Voltaje desde corriente exponencial](/content/figures/circuitos/ex10-5.svg)

Un capacitor de \(C = 2\,\text{mF}\) descargado (\(v(0)=0\)) recibe \(i(t) = 10 e^{-5t}\,\text{mA}\). Halla \(v(t)\) para \(t \ge 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[v(t) = \frac{1}{2\times 10^{-3}}\int_0^t 10\times 10^{-3} e^{-5\tau}\,d\tau = 5\left[-\frac{1}{5}e^{-5\tau}\right]_0^t = \mathbf{1 - e^{-5t}\,\text{V}}\]

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Capacitancia geométrica](/content/figures/circuitos/electronica-i-m2-fig5-727.svg)

Dos placas paralelas de área \(A = 0.02\,\text{m}^2\) separadas \(d = 0.5\,\text{mm}\) en aire (\(\varepsilon_0 = 8.854\times 10^{-12}\,\text{F/m}\)). Calcula \(C\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La capacitancia geométrica de placas paralelas depende exclusivamente de la permitividad del dieléctrico \(\varepsilon\), el área \(A\) y la separación \(d\) (\(C = \varepsilon A/d\)).
- **Paso 2 · Planteamiento y cálculo:** \[C = \varepsilon_0\frac{A}{d} = 8.854\times 10^{-12}\frac{0.02}{5\times 10^{-4}} \approx \mathbf{354.2\,\text{pF}}\]
- **Comprobación:** Verifica unidades SI (\(\text{F/m} \cdot \text{m}^2 / \text{m} = \text{F}\)) y orden de magnitud (picofaradios para áreas de centímetros cuadrados en aire).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Divisor capacitivo en DC](/content/figures/circuitos/ex10-7.svg)

Dos capacitores descargados \(C_1 = 3\,\mu\text{F}\) y \(C_2 = 6\,\mu\text{F}\) en serie se conectan a \(18\,\text{V}\). Halla el voltaje final en cada uno.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En capacitores en serie inicialmente descargados circula la misma corriente \(i(t)\), por lo que acumulan la misma carga \(q = C_{\text{eq}} V\) y el voltaje se reparte inversamente a la capacitancia (\(V_k = q/C_k\)).
En serie comparten la misma carga \(q = C_{\text{eq}} V = (2\,\mu\text{F})(18\,\text{V}) = 36\,\mu\text{C}\). Luego \(V_1 = 36/3 = \mathbf{12\,\text{V}}\) y \(V_2 = 36/6 = \mathbf{6\,\text{V}}\).
- **Comprobación:** Verifica LKV (\(V_1 + V_2 = 12 + 6 = 18\,\text{V}\)) y que el capacitor más pequeño soporte la mayor fracción del voltaje.

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Potencia instantánea en capacitor](/content/figures/circuitos/electronica-i-m2-fig6-727.svg)

Si \(v_C(t) = 10\operatorname{sen}(100t)\,\text{V}\) en \(C = 50\,\mu\text{F}\), halla \(i_C(t)\) y \(p_C(t)\).

<details>
<summary>Ver solución paso a paso</summary>

\(i_C(t) = C v_C'(t) = 50\times 10^{-6} \cdot 1000\cos(100t) = \mathbf{50\cos(100t)\,\text{mA}}\).
\(p_C(t) = 0.5\operatorname{sen}(100t)\cos(100t) = \mathbf{0.25\operatorname{sen}(200t)\,\text{W}}\) (potencia media cero).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice si el voltaje de un capacitor puede saltar instantáneamente de \(0\,\text{V}\) a \(10\,\text{V}\).

<details>
<summary>Comprobar predicción</summary>

No: exigiría \(i_C = C\,dv/dt \to \infty\).

</details>

**Detecta el error**

Un compañero conectó en serie \(3\,\mu\text{F}\) y \(6\,\mu\text{F}\) y los sumó como \(9\,\mu\text{F}\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Los capacitores van al revés que las resistencias: en serie se usa \(\frac{3\cdot6}{3+6} = 2\,\mu\text{F}\), menor que el más pequeño. Los \(9\,\mu\text{F}\) serían en paralelo, donde las placas se suman.

</details>

## Taller 2: Que no se reinicie cuando parpadea la luz

> **Qué vas a resolver:** una placa consume 80 mA a 5 V y se reinicia si baja de 4.5 V. ¿Qué capacitor la mantiene viva durante un corte de 20 ms?

### Paso 1. La cuenta

La corriente es constante, así que la tensión baja en línea recta: \(I = C\frac{\Delta V}{\Delta t}\).

\[
C = \frac{I\,\Delta t}{\Delta V} = \frac{0.08\cdot0.02}{0.5} = 3.2\ \text{mF} = 3200\ \mu\text{F}
\]

Se usa 4700 µF. La caída queda en \(\frac{0.08\cdot0.02}{0.0047} = 0.34\) V.

### Paso 2. La energía

Guarda \(\frac12\cdot0.0047\cdot25 = 58.8\) mJ, pero solo puede usar la parte entre 5 y 4.5 V: \(\frac12\cdot0.0047(25-20.25) = 11.2\) mJ. El 81 % se queda adentro. Por eso los equipos buenos ponen el capacitor **antes** del regulador, donde puede bajar mucho más.

### Paso 3. El lado malo

Al conectar, el balde está vacío y el capacitor parece un corto. Con 0.5 Ω de cables: \(\frac{5}{0.5} = 10\) A por un instante.

### Paso 4. Compruébalo

`taller2.py`

```python
import numpy as np
import matplotlib.pyplot as plt

I, dt = 0.08, 1e-5
t = np.arange(0, 0.06, dt)
for C in (1000e-6, 4700e-6):
    v, vs = 5.0, []
    for s in t:
        if 0.01 <= s < 0.03:
            v -= I / C * dt                        # corte: el capacitor alimenta la placa
        else:
            v += min((5 - v) / 0.5, 2.0) / C * dt  # vuelve la fuente (máximo 2 A)
        v = max(v, 0)
        vs.append(v)
    print(f"{C * 1e6:.0f} µF: baja hasta {min(vs):.2f} V ->", "sigue viva" if min(vs) > 4.5 else "se reinicia")
    plt.plot(t * 1000, vs, label=f"{C * 1e6:.0f} µF")
plt.axhline(4.5, color="gray", ls=":", label="límite de reinicio")
plt.xlabel("tiempo (ms)")
plt.ylabel("tensión (V)")
plt.legend()
plt.savefig("m2-corte.png")
```

```bash
python3 taller2.py
```

```salida
1000 µF: baja hasta 3.40 V -> se reinicia
4700 µF: baja hasta 4.66 V -> sigue viva
```

![Con 1000 µF la tensión cae por debajo del límite; con 4700 µF se queda por encima](./figures/m2-corte.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| 320 µF | Usaste \(\Delta V = 5\) | Solo puede bajar 0.5 V antes de reiniciarse. |
| Corriente con tensión fija | Usaste \(i=\frac{v}{C}\) | \(i=C\frac{dv}{dt}\): importa el cambio, no el valor. |
| La placa se reinicia igual | Un electrolítico de 16 V viejo pierde capacidad | Mídelo, y elige uno con margen del doble. |

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(i_C = C\,dv_C/dt\) | Ley constitutiva del capacitor | Tema 1 |
| \(w_C = \frac{1}{2}Cv_C^2\) | Energía electrostática | Tema 2 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 6.1–6.3.

## Autoevaluación interactiva

```practica
id: e1m2-i
pregunta: Un capacitor de \(2\ \mu\text{F}\) con \(dv/dt=1000\ \text{V/s}\). Corriente \(i=C\,dv/dt\)?
respuesta: 2
unidad: mA
pista: \(i=C\,dv/dt\).
solucion: \(2\times10^{-6}\cdot1000=2\ \text{mA}\).
paso: \(2\times10^{-6}\cdot1000=2\ \text{mA}\).
```

```practica
id: e1m2-serie
pregunta: Capacitores de \(6\ \mu\text{F}\) y \(3\ \mu\text{F}\) en serie. ¿Equivalente?
respuesta: 2
unidad: µF
pista: En serie: producto sobre suma.
solucion: \(6\cdot3/(6+3)=2\ \mu\text{F}\).
paso: \(6\cdot3/(6+3)=2\ \mu\text{F}\).
```
