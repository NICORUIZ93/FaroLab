# Módulo 4: Circuitos de primer orden RC y RL

**Vienes de:** [Módulo 3](/curso/electronica-i/3) — ya conoces las ecuaciones de \(C\) y \(L\) y su continuidad.

**Sigues con:** [Módulo 5: Circuitos de segundo orden RLC](/curso/electronica-i/5).
**Necesitas:** EDO de primer orden ([Cálculo, capítulo 7](/curso/calculo/7)) y Thévenin ([capítulo 3](/curso/circuitos-i/3)).
**Al terminar podrás:**

- Plantear la EDO de un circuito RC o RL desde Kirchhoff y deducir \(\tau = R_{\text{th}} C\) y \(\tau = L / R_{\text{th}}\).
- Deducir la respuesta completa \(x(t) = x(\infty) + [x(0^+) - x(\infty)]e^{-t/\tau}\).
- Resolver problemas reales de parciales con interruptores en \(t = 0\).

### Antes de empezar: el problema en palabras y los símbolos

Un balde que se llena por una manguera delgada: al principio sube rápido y cerca del borde sube lento. Eso hace un capacitor cargándose por una resistencia. Tres números lo cuentan todo: **dónde empieza, dónde termina y qué tan lenta es la manguera** (\(\tau\)).

| Símbolo | Cómo se halla |
|---|---|
| \(x(0^+)\) | Igual que justo antes: ni \(v_C\) ni \(i_L\) saltan |
| \(x(\infty)\) | Capacitor abierto, bobina como cable |
| \(\tau\) | \(R_{th}C\) o \(L/R_{th}\), con el circuito **después** del cambio |

### Tema 1: Respuesta natural y de escalón deducidas (RC y RL) · Aplicación · 40 min

#### Explicación

**Problema de apertura**

Un interruptor cambia el circuito en \(t = 0\). ¿Cómo encuentras el voltaje o corriente en cualquier instante \(t > 0\) deduciendo todo desde Kirchhoff?

**De dónde salen \(\tau = R_{\text{th}} C\) y \(\tau = L / R_{\text{th}}\)**

Considera el equivalente de Thévenin visto por un **capacitor** \(C\) para \(t > 0\): una fuente \(V_{\text{th}}\) en serie con \(R_{\text{th}}\) y \(C\). Aplicando LKV:

\[
V_{\text{th}} = R_{\text{th}} i_C + v_C = R_{\text{th}} C \frac{dv_C}{dt} + v_C
\]

Si ahora miramos un **inductor** \(L\) conectado a \((V_{\text{th}}, R_{\text{th}})\), por LKV:

\[
V_{\text{th}} = R_{\text{th}} i_L + L \frac{di_L}{dt} \iff \left(\frac{L}{R_{\text{th}}}\right)\frac{di_L}{dt} + i_L = \frac{V_{\text{th}}}{R_{\text{th}}}
\]

¡Ambas ecuaciones tienen exactamente la forma estándar \(\tau \frac{dx}{dt} + x = K\) que resolvimos desde cero en [Cálculo, capítulo 7](/curso/calculo/7)! Por comparación directa se leen las **constantes de tiempo** y la solución universal:

\[
\boxed{\,\tau_{RC} = R_{\text{th}} C, \qquad \tau_{RL} = \frac{L}{R_{\text{th}}}, \qquad x(t) = x(\infty) + \bigl[x(0^+) - x(\infty)\bigr]e^{-t/\tau}\,}
\]

![Circuito RC con interruptor en t = 0](/content/figures/circuitos/c12-rc-escalon.svg)

#### Ejemplos

**Guía de supervivencia para transitorios con interruptores (sin memorizar)**

- **¿Por qué analizamos tres instantes (\(0^-, 0^+, \infty\))?** Porque en \(t = 0^-\) el circuito ya lleva mucho tiempo quieto (DC estable: \(C\) abierto, \(L\) en corto), en \(t = 0^+\) la energía almacenada no puede cambiar de golpe (\(v_C(0^+) = v_C(0^-)\) e \(i_L(0^+) = i_L(0^-)\)), y en \(t \to \infty\) el nuevo circuito vuelve a estabilizarse en DC.
- **¿Qué \(R_{\text{th}}\) entra en \(\tau\)?** Siempre la resistencia de Thévenin vista desde los terminales del **capacitor o inductor** en la configuración **después** de que el interruptor se movió (\(t > 0\)), con las fuentes independientes apagadas.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Respuesta natural y de escalón deducidas (RC y RL)»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Circuitos con interruptores: x(0⁻), x(0⁺) y x(∞) · Aplicación · 45 min

#### Explicación

1. **En \(t = 0^-\)** (justo antes de conmutar): supone estado DC estable (\(C\) abierto, \(L\) corto) y halla \(v_C(0^-)\) o \(i_L(0^-)\).
2. **En \(t = 0^+\)** (justo después): por continuidad, \(v_C(0^+) = v_C(0^-)\) e \(i_L(0^+) = i_L(0^-)\).
3. **Para \(t > 0\)**: halla \(R_{\text{th}}\) visto por \(C\) o \(L\) y el nuevo estado final \(x(\infty)\) en DC estable; sustituye en la fórmula universal.

**Ejemplo resuelto 2.1: Problema de examen — Transitorio RL con dos bobinas (Enginerdmath #1995)**

En el circuito mostrado, el interruptor lleva mucho tiempo abierto y se cierra en \(t = 0\). Halla \(v_o(t)\) para \(t > 0\):

![Problema real: Transitorio RL #1995](/content/figures/circuitos/c12-rl-transitorio-1995.svg)

**Solución paso a paso:**

1. **En \(t = 0^-\)** (interruptor abierto, DC estable): los inductores \(45\,\text{mH}\) y \(15\,\text{mH}\) están en serie (\(L_{\text{eq}} = 60\,\text{mH}\)) y actúan como cortocircuito:

\[
i_L(0^-) = \frac{80\,\text{V}}{2\,\text{k}\Omega} = 40\,\text{mA} \implies i_L(0^+) = 40\,\text{mA}
\]

2. **En \(t \to \infty\)** (interruptor cerrado, nuevo DC estable): la fuente de \(10\,\text{mA}\) en paralelo con \(3\,\text{k}\Omega\) equivale a \(30\,\text{V}\) en serie con \(3\,\text{k}\Omega\); el paralelo visto por \(L_{\text{eq}}\) es \(R_{\text{th}} = 2\,\text{k}\Omega \parallel 3\,\text{k}\Omega = \mathbf{1.2\,\text{k}\Omega}\). Aplicando superposición (o nodos con \(L_{\text{eq}}\) en corto a tierra):

\[
i_L(\infty) = \frac{80\,\text{V}}{2\,\text{k}\Omega} + 10\,\text{mA} = 40 + 10 = \mathbf{50\,\text{mA}}
\]

3. **Constante de tiempo y \(i_L(t)\):**

\[
\tau = \frac{L_{\text{eq}}}{R_{\text{th}}} = \frac{60\,\text{mH}}{1.2\,\text{k}\Omega} = 50\,\mu\text{s} \implies \frac{1}{\tau} = 20\,000\,\text{s}^{-1}
\]

\[
i_L(t) = 50 + (40 - 50)e^{-20\,000 t} = 50 - 10 e^{-20\,000 t}\,\text{mA} \quad (t > 0)
\]

4. **Voltaje pedido \(v_o(t)\)** sobre la bobina de \(45\,\text{mH}\):

\[
v_o(t) = (45\times 10^{-3})\frac{di_L}{dt} = (45\times 10^{-3})(-10\times 10^{-3})(-20\,000)e^{-20\,000 t} = \mathbf{9\,e^{-20\,000 t}\,\text{V}} \quad (t > 0)
\]

#### Ejemplos

**Comprobación en \(t = 0^+\):** en \(t = 0^+\), \(L_{\text{eq}}\) soporta \(V_o^{\text{tot}}(0^+) = (i_L(\infty) - i_L(0^+))R_{\text{th}} = (10\,\text{mA})(1.2\,\text{k}\Omega) = 12\,\text{V}\); por divisor inductivo sobre \(45\,\text{mH}\) de \(60\,\text{mH}\): \(v_o(0^+) = \frac{45}{60}(12\,\text{V}) = \mathbf{9\,\text{V}}\).

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Circuitos con interruptores: x(0⁻), x(0⁺) y x(∞)»:** revisa signos, unidades y cada paso algebraico.

## Taller 4: Un botón que no rebota

> **Qué vas a resolver:** al presionar un botón, el contacto rebota unos 5 ms y el microcontrolador cuenta varias pulsaciones. Un RC lo arregla. Eliges los valores y compruebas.

### Paso 1. El circuito

10 kΩ van de 5 V a la entrada; el botón conecta la entrada a tierra a través de 1 kΩ; y \(C\) va de la entrada a tierra.

- **Suelto:** se carga hacia 5 V con \(\tau_1 = 10\,\text{k}\cdot C\).
- **Presionado:** va hacia \(5\cdot\frac{1}{11} = 0.45\) V con \(R_{th} = 10\parallel1 = 0.909\) kΩ.

### Paso 2. Elegir \(C\)

Mientras rebota (5 ms), la tensión no debe subir de 1.5 V, que es donde la entrada empieza a dudar. El peor caso es todo ese tiempo suelto, desde 0.45 V:

\[
5-4.55e^{-5/\tau_1} = 1.5 \;\Rightarrow\; e^{-5/\tau_1} = 0.770 \;\Rightarrow\; \tau_1 = \frac{5}{0.262} = 19\ \text{ms}
\]

\(C = \frac{19\,\text{ms}}{10\,\text{k}\Omega} = 1.9\ \mu\text{F}\). Se usa 2.2 µF.

### Paso 3. ¿Se siente lento?

Al soltar, llega a 3.5 V cuando \(5-4.55e^{-t/22} = 3.5\): \(t = 22\ln\frac{4.55}{1.5} = 24\) ms. Una persona no lo nota.

### Paso 4. Compruébalo

`taller4.py`

```python
import numpy as np
import matplotlib.pyplot as plt

azar = np.random.default_rng(5)
dt = 1e-5
t = np.arange(0, 0.12, dt)
cerrado = (t >= 0.01) & (t < 0.06)
for inicio in (0.01, 0.06):                          # rebotes al presionar y al soltar
    k = (t >= inicio) & (t < inicio + 0.005)
    cerrado[k] = np.repeat(azar.random(20) > 0.5, int(np.ceil(k.sum() / 20)))[: k.sum()]

def cuenta(v):                                       # entrada con dos umbrales: 1,5 y 3,5 V
    estado, n = 1, 0
    for x in v:
        if estado and x < 1.5:
            estado, n = 0, n + 1
        elif not estado and x > 3.5:
            estado = 1
    return n

for C in (1e-9, 2.2e-6):
    v, vs = 5.0, []
    for c in cerrado:
        i = (5 - v) / 10e3 - (v / 1e3 if c else 0)
        v += i / C * dt if C > 1e-8 else 0
        if C <= 1e-8:
            v = 5 / 11 if c else 5.0                 # sin capacitor cambia de inmediato
        vs.append(v)
    print(f"{'sin capacitor' if C < 1e-8 else 'con 2,2 µF'}: el programa cuenta {cuenta(vs)} pulsaciones")
    plt.plot(t * 1000, vs, lw=1.3, label="sin capacitor" if C < 1e-8 else "con 2,2 µF")
plt.axhline(1.5, color="gray", ls=":")
plt.axhline(3.5, color="gray", ls=":")
plt.xlabel("tiempo (ms)")
plt.ylabel("tensión (V)")
plt.legend(loc="lower right")
plt.savefig("m4-boton.png")
```

```bash
python3 taller4.py
```

```salida
sin capacitor: el programa cuenta 12 pulsaciones
con 2,2 µF: el programa cuenta 1 pulsaciones
```

![Sin capacitor hay varios saltos; con capacitor la tensión baja y sube una sola vez](./figures/m4-boton.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(v(\infty) = 0\) con el botón presionado | Olvidaste el divisor con 10 kΩ | Queda en 0.45 V. |
| \(\tau = 11\,\text{k}\cdot C\) presionado | Sumaste las resistencias | Vistas desde el capacitor están en **paralelo**. |
| Fórmula con \(5e^{-t/\tau}\) | Supusiste que empieza en 0 | Empieza en 0.45: el salto es \(5-0.45\). |

### Tema 3: Ejercicios propuestos · Aplicación · 60 min

#### Explicación

**Ejercicio 1 (Nivel 1 · Básico)**

![Constante de tiempo RC](/content/figures/circuitos/electronica-i-m4-fig2-700.svg)

El capacitor de \(C = 50\,\mu\text{F}\) parte descargado (\(v_C(0)=0\)) y en \(t=0\) se cierra el interruptor hacia \(12\,\text{V}\) y \(10\,\text{k}\Omega\). Halla \(\tau\) y \(v_C(t)\) para \(t \ge 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento:** \(\tau = R C = (10\times 10^3)(50\times 10^{-6}) = \mathbf{0.5\,\text{s}}\), \(v_C(\infty) = 12\,\text{V}\).
- **Paso 3 · Despeje y cálculo:** \[v_C(t) = 12 + (0 - 12)e^{-t/0.5} = \mathbf{12(1 - e^{-2t})\,\text{V}}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Descarga natural RL](/content/figures/circuitos/ex12-2.svg)

Un inductor \(L = 0.2\,\text{H}\) con corriente inicial \(i_L(0) = 5\,\text{A}\) se descarga sobre \(R = 10\,\Omega\) (sin fuentes). Halla \(\tau\) e \(i_L(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento:** \(\tau = \frac{L}{R} = \frac{0.2}{10} = \mathbf{20\,\text{ms}}\), \(i_L(\infty) = 0\).
- **Paso 3 · Despeje y cálculo:** \[i_L(t) = \mathbf{5 e^{-50t}\,\text{A}}\]

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Tiempo para alcanzar 95 % en RC](/content/figures/circuitos/electronica-i-m4-fig3-700.svg)

En el circuito del ejercicio 1 (\(\tau = 0.5\,\text{s}\)), ¿cuánto tarda \(v_C(t)\) en llegar al \(95\%\) de \(12\,\text{V}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \(1 - e^{-t/0.5} = 0.95 \implies e^{-2t} = 0.05 \implies t = -\frac{\ln(0.05)}{2} \approx \mathbf{1.498\,\text{s}}\) (casi \(3\tau\)).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Thévenin visto por el capacitor](/content/figures/circuitos/ex12-4.svg)

Fuente de \(18\,\text{V}\) en serie con \(6\,\text{k}\Omega\), nodo \(v_C\) con \(3\,\text{k}\Omega\) a tierra y \(C = 100\,\mu\text{F}\) (descargado inicialmente). Halla \(v_C(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Cualquier red resistiva vista desde los terminales del capacitor se reduce a su equivalente de Thévenin (\(V_{\text{th}}\) en serie con \(R_{\text{th}}\)), de modo que \(v_C(\infty) = V_{\text{th}}\) y la constante de tiempo es \(\tau = R_{\text{th}} C\).
- **Paso 2 · Planteamiento:** Thévenin visto por \(C\): \(V_{\text{th}} = 18\cdot\frac{3}{9} = 6\,\text{V} = v_C(\infty)\); \(R_{\text{th}} = 6\,\text{k}\parallel 3\,\text{k} = 2\,\text{k}\Omega\).
- **Paso 3 · Despeje y cálculo:** \(\tau = R_{\text{th}}C = 2\,\text{k}(100\,\mu\text{F}) = 0.2\,\text{s}\).
- **Paso 4 · Resultado final:** **Respuesta:** \(\mathbf{v_C(t) = 6(1 - e^{-5t})\,\text{V}}\).
- **Comprobación:** Evalúa \(v_C(0^+) = 6(1-1) = 0\,\text{V}\) (descargado inicialmente) y \(v_C(\infty) = 6\,\text{V}\) (divisor \(18 \cdot 3/(6+3)\) con \(C\) abierto).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Interruptor que cambia estado en RL](/content/figures/circuitos/ex12-5.svg)

En \(t < 0\), \(V_s = 20\,\text{V}\) en serie con \(5\,\Omega\) alimenta \(L = 0.5\,\text{H}\) (en paralelo hay \(20\,\Omega\) desconectada). En \(t=0\) se abre la rama de la fuente, dejando \(L\) descargándose en \(20\,\Omega\). Halla \(i_L(t)\) para \(t>0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento:** En \(t = 0^-\): \(L\) es corto, \(i_L(0^-) = 20/5 = 4\,\text{A} = i_L(0^+)\).
- **Paso 3 · Despeje y cálculo:** Para \(t>0\): \(R_{\text{th}} = 20\,\Omega\), \(\tau = 0.5/20 = 25\,\text{ms}\), \(i_L(\infty)=0\).
- **Paso 4 · Resultado final:** **Respuesta:** \(\mathbf{i_L(t) = 4 e^{-40t}\,\text{A}}\).

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Corriente por el capacitor](/content/figures/circuitos/ex12-6.svg)

Para el ejercicio 4 (\(v_C(t) = 6(1 - e^{-5t})\,\text{V}\), \(C = 100\,\mu\text{F}\)), halla la corriente \(i_C(t)\) para \(t > 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[i_C(t) = C\frac{dv_C}{dt} = (100\times 10^{-6})(30 e^{-5t}) = \mathbf{3 e^{-5t}\,\text{mA}}\]

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![RC con condición inicial no nula](/content/figures/circuitos/ex12-7.svg)

Un capacitor tiene \(v_C(0^-) = 10\,\text{V}\). En \(t = 0\) se conecta a \(V_{\text{th}} = 2\,\text{V}\) mediante \(R_{\text{th}} = 4\,\text{k}\Omega\) (\(C = 25\,\mu\text{F}\)). Halla \(v_C(t)\) y el instante en que cruza \(4\,\text{V}\).

<details>
<summary>Ver solución paso a paso</summary>

\(\tau = 4\,\text{k}(25\,\mu\text{F}) = 0.1\,\text{s}\). \(v_C(t) = 2 + (10 - 2)e^{-10t} = \mathbf{2 + 8e^{-10t}\,\text{V}}\). Para \(v_C = 4\): \(8e^{-10t} = 2 \implies e^{-10t} = 0.25 \implies t = \frac{\ln 4}{10} \approx \mathbf{0.1386\,\text{s}}\).

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Energía disipada en descarga RC](/content/figures/circuitos/ex12-8.svg)

Un capacitor de \(10\,\mu\text{F}\) cargado a \(100\,\text{V}\) se descarga totalmente sobre una resistencia \(R\). ¿Cuánta energía se disipa en \(R\) (sin importar cuánto valga \(R\))?

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** Toda la energía inicial se transforma en calor en \(R\): \(W = \frac{1}{2}CV_0^2 = \frac{1}{2}(10\times 10^{-6})(100^2) = \mathbf{50\,\text{mJ}}\).

</details>

**Práctica guiada (predice antes de desplegar)**

Predice cuál es el valor de \(v_C(0^+)\) justo tras cerrar el interruptor si antes valía \(4\,\text{V}\).

<details>
<summary>Comprobar predicción</summary>

\(v_C(0^+) = v_C(0^-) = \mathbf{4\,\text{V}}\).

</details>

**Detecta el error**

Un alumno calculó \(\tau = R_1C\) en un circuito donde el capacitor está en paralelo con \(R_2\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

El capacitor se carga a través de todo lo que ve desde sus terminales. Apaga la fuente (un cable) y mira: \(R_1\) y \(R_2\) quedan en paralelo. \(R_{th} = \frac{R_1R_2}{R_1+R_2}\) y \(\tau = R_{th}C\). Con dos de 10 kΩ, \(\tau\) es la mitad de lo que calculó.

#### Ejemplos

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(\tau_{RC} = R_{\text{th}}C,\; \tau_{RL} = L/R_{\text{th}}\) | Constantes de tiempo | Tema 1 |
| \(x(t) = x(\infty) + [x(0^+)-x(\infty)]e^{-t/\tau}\) | Respuesta completa de 1.er orden | [Cálculo, capítulo 7](/curso/calculo/7) |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 7.

## Autoevaluación interactiva

```practica
id: e1m4-tau
pregunta: Circuito RC con \(R=1\ \text{k}\Omega\) y \(C=1\ \mu\text{F}\). Constante de tiempo \(\tau=RC\)?
respuesta: 1
unidad: ms
pista: \(\tau=RC\).
solucion: \(1000\cdot10^{-6}=10^{-3}\ \text{s}=1\ \text{ms}\).
paso: \(1000\cdot10^{-6}=10^{-3}\ \text{s}=1\ \text{ms}\).
paso: Resultado comprobado: 1.
```

```practica
id: e1m4-decae
pregunta: En un RC que se descarga, tras \(1\tau\) la tensión…
opciones:
- [x] cae al 36,8 % de su valor inicial
- cae a cero
- sube al doble
- no cambia
pista: \(e^{-1}=0{,}368\).
solucion: Tras \(1\tau\) queda \(e^{-1}=36{,}8\%\).
paso: Tras \(1\tau\) queda \(e^{-1}=36{,}8\%\).
paso: Verifica unidades y consistencia del resultado.
```
