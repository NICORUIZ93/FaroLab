# Módulo 3: Magnetismo e inductores: Biot-Savart, Faraday y v = L di/dt

**Vienes de:** [Módulo 2](/curso/electronica-i/2) — ya dominas capacitores y almacenamiento electrostático.

**Sigues con:** [Módulo 4: Circuitos de primer orden RC y RL](/curso/electronica-i/4).
**Necesitas:** Derivada e integral ([Cálculo, capítulo 3](/curso/calculo/3)).
**Al terminar podrás:**
- Calcular el campo magnético \(B\) generado por corrientes mediante la ley de Biot-Savart (incluida la captura real).
- Deducir \(v_L = L\frac{di_L}{dt}\) desde la ley de Faraday y calcular la inductancia \(L = N^2\mu A/\ell\) de un solenoide.
- Deducir la energía magnética \(w_L = \frac{1}{2}Li_L^2\) y justificar por qué la corriente es continua y el inductor es un corto en DC.

### Antes de empezar: el problema en palabras y los símbolos

Una bobina es como un volante pesado. Cuesta ponerlo a girar y, una vez girando, cuesta detenerlo. Si lo frenas de golpe, golpea. Con la corriente pasa igual: **no puede saltar**, y si la cortas de repente la bobina responde con una tensión enorme.

| Símbolo | Qué es | Unidad |
|---|---|---|
| \(B\) | Campo magnético | T (tesla) |
| \(\Phi\) | Flujo: cuánto campo atraviesa una espira | Wb |
| \(L\) | Inductancia: cuánta tensión hace falta por cada A/s | H (henrio) |
| \(w\) | Energía guardada: \(\frac12Li^2\) | J |

### Tema 1: Campo magnético de una corriente: ley de Biot-Savart · Aplicación · 30 min

#### Explicación

**Problema de apertura**
¿De dónde sale la fórmula \(v_L = L\frac{di_L}{dt}\) y por qué una bobina se comporta como un cable (cortocircuito) en DC estable?

Toda carga en movimiento (corriente \(i\)) crea a su alrededor un campo magnético \(\mathbf{B}\) (medido en teslas, \(\text{T}\)). La ley experimental de **Biot-Savart** establece que un segmento infinitesimal de corriente \(i\,d\mathbf{l}\) produce a una distancia \(r\) (en dirección unitaria \(\hat{\mathbf{r}}\)) una contribución:

\[
d\mathbf{B} = \frac{\mu_0}{4\pi} \frac{i\,(d\mathbf{l} \times \hat{\mathbf{r}})}{r^2}, \qquad \mu_0 = 4\pi \times 10^{-7}\,\text{T}\cdot\text{m/A}
\]

Para una **espira circular** de radio \(r\), todos los elementos \(d\mathbf{l}\) son perpendiculares a \(\hat{\mathbf{r}}\) (\(\lvert d\mathbf{l}\times\hat{\mathbf{r}}\rvert = dl\)) y están a distancia \(r\) del centro, por lo que al integrar \(dl\) alrededor de \(2\pi r\):

\[
B_{\text{espira}} = \frac{\mu_0 i}{4\pi r^2} (2\pi r) = \boxed{\,\frac{\mu_0 i}{2r}\,}
\]

#### Ejemplos

**Ejemplo resuelto 1.1: Problema de examen — Ley de Biot-Savart en alambre semicircular**
Calcula la magnitud del campo magnético \(B\) en el punto rojo (centro del semicírculo) para \(i = 12\,\text{A}\) y \(r = 2\,\text{cm} = 0.02\,\text{m}\):

![Conductor con lazo semicircular](/content/figures/circuitos/c11-biot-savart-semi.svg)

**Solución paso a paso:**
1. En los dos tramos rectos horizontales, \(d\mathbf{l}\) apunta sobre la misma línea que pasa por el centro, así que \(d\mathbf{l} \times \hat{\mathbf{r}} = 0\): **los tramos rectos aportan \(0\,\text{T}\)**.
2. El semicírculo es exactamente la mitad (\(\frac{1}{2}\)) de una espira completa:

\[
B = \frac{1}{2}\left(\frac{\mu_0 i}{2 r}\right) = \frac{\mu_0 i}{4 r} = \frac{(4\pi\times 10^{-7})(12)}{4(0.02)} = 6\pi\times 10^{-5}\,\text{T} \approx \mathbf{188.5\,\mu\text{T}}
\]

#### Comprueba que funciona

```practica
id: ap-electronica-i-3-1
pregunta: ¿Cuánto vale el campo en el centro de una espira circular completa de radio 10 cm con 5 A?
respuesta: 31,42
unidad: µT
tolerancia: 1%
pista: En el centro de una espira \(B=\mu_0 i/(2R)\).
solucion: \(4\pi\times10^{-7}\cdot5/0{,}2\approx31{,}42\ \mu\text{T}\).
paso: En el centro de una espira \(B=\mu_0 i/(2R)\).
paso: \(4\pi\times10^{-7}\cdot5/0{,}2\approx31{,}42\ \mu\text{T}\).
```

### Tema 2: Ley de Faraday, Lenz y deducción de v = L di/dt · Aplicación · 35 min

#### Explicación

**De dónde sale \(v_L = L\,\dfrac{di_L}{dt}\)**
Michael Faraday descubrió que **un flujo magnético \(\Phi\) que cambia en el tiempo induce un voltaje** proporcional al número de espiras \(N\) (ley de Faraday-Lenz: \(v = \frac{d\lambda}{dt}\), donde \(\lambda = N\Phi\) es el flujo total enlazado).

En una bobina lineal con núcleo no saturable, el flujo \(\Phi\) es proporcional a la corriente \(i\) que lo crea (\(\Phi = k\,i\)), por lo que \(\lambda = N k\,i\). Aplicando la ley de Faraday:

\[
\begin{aligned}
v_L &= \frac{d\lambda}{dt} && \text{(ley de Faraday)} \\
    &= \frac{d}{dt}\bigl(N k\,i_L\bigr) && (\lambda = N\Phi = N k\,i_L) \\
    &= \underbrace{N k}_{L}\,\frac{di_L}{dt} && \text{(}N \text{ y } k \text{ son constantes)}
\end{aligned}
\]

Definimos la **inductancia** \(L = \frac{\lambda}{i}\) (en henrios, \(1\,\text{H} = 1\,\text{V}\cdot\text{s/A}\)):

\[
\boxed{\,v_L(t) = L\,\frac{di_L(t)}{dt}, \qquad i_L(t) = \frac{1}{L}\int_{t_0}^t v_L(\tau)\,d\tau + i_L(t_0)\,}
\]

Para un **solenoide** largo de longitud \(\ell\), área \(A\), \(N\) espiras y permeabilidad \(\mu\), el campo interior es \(B = \mu \frac{N i}{\ell}\), el flujo es \(\Phi = B A = \frac{N\mu A}{\ell}i\), y por tanto su inductancia es \(\boxed{\,L = \frac{N^2 \mu A}{\ell}\,}\).

#### Ejemplos

![Circuito RL con inductor](/content/figures/circuitos/c11-inductor.svg)

**Ejemplo resuelto.** Un solenoide de 100 espiras, 10 cm de largo y \(1\ \text{cm}^2\) de área, con núcleo de aire (\(\mu = 4\pi\times10^{-7}\) H/m).

1. Pasa a metros: \(\ell = 0{,}1\) m y \(A = 10^{-4}\ \text{m}^2\).
2. Inductancia: \(L = N^2\mu A/\ell = 100^2\cdot 4\pi\times10^{-7}\cdot 10^{-4}/0{,}1 = 12{,}6\ \mu\text{H}\).
3. La corriente sube de 0 a 2 A en 1 ms: \(di/dt = 2000\) A/s.
4. Tensión: \(v = L\,di/dt = 12{,}6\times10^{-6}\cdot 2000 = 25\) mV.

#### Comprueba que funciona

```practica
id: ap-electronica-i-3-2
pregunta: La corriente de una bobina de 50 mH baja de 3 A a 1 A en 10 ms. ¿Cuál es la tensión, con su signo (convención pasiva)?
respuesta: -10
unidad: V
tolerancia: 1%
pista: Usa \(v=L\,\Delta i/\Delta t\) respetando el signo del cambio.
solucion: \(0{,}05\cdot(1-3)/0{,}01=-10\) V: la bobina se opone a que baje.
paso: Usa \(v=L\,\Delta i/\Delta t\) respetando el signo del cambio.
paso: \(0{,}05\cdot(1-3)/0{,}01=-10\) V: la bobina se opone a que baje.
```

### Tema 3: Energía w = ½Li², continuidad y DC estable · Aplicación · 25 min

#### Explicación

Un inductor almacena energía en su campo magnético proporcional al cuadrado de la corriente: \(w_L = \tfrac{1}{2}Li^2\). Como la energía no puede cambiar de forma instantánea con potencia finita, la corriente \(i_L(t)\) es siempre continua; en corriente continua estable (\(di/dt = 0\)), la tensión es cero y el inductor actúa como un cortocircuito.

**De dónde sale \(w_L = \frac{1}{2} L i^2\)**
Integramos la potencia instantánea \(p(t) = v_L\,i_L = \left(L\frac{di_L}{dt}\right) i_L\):

\[
w_L(t) = \int_{-\infty}^t \left(L\frac{di_L}{d\tau}\right)i_L\,d\tau = L\int_0^{i_L(t)} i\,di = \boxed{\,\frac{1}{2}L\,i_L^2(t)\,}
\]

![Energía magnética almacenada w = ½ L i², continuidad obligatoria de corriente i(0+) = i(0-) y comportamiento de corto en DC estable](/content/figures/eng-editorial/ei-m3-energia-inductor-dc.svg)

#### Ejemplos

**Consecuencias que se leen directamente de \(v_L = L\,di_L/dt\):**
1. **En DC estable:** \(i_L\) es constante \(\implies di_L/dt = 0 \implies v_L = 0\): el inductor se comporta como un **cortocircuito**.
2. **Continuidad de la corriente:** un salto brusco en \(i_L\) haría \(di_L/dt \to \infty\), exigiendo un voltaje infinito; por eso \(\boxed{\,i_L(0^+) = i_L(0^-)\,}\).

#### Comprueba que funciona

```practica
id: ap-electronica-i-3-3
pregunta: En DC estable, una fuente de 12 V alimenta 4 Ω en serie con una bobina de 2 H. ¿Cuánta energía guarda la bobina?
respuesta: 9
unidad: J
tolerancia: 1%
pista: En DC la bobina es un corto, así que halla primero la corriente.
solucion: \(i=12/4=3\) A y \(w=\tfrac12\cdot2\cdot9=9\) J.
paso: En DC la bobina es un corto, así que halla primero la corriente.
paso: \(i=12/4=3\) A y \(w=\tfrac12\cdot2\cdot9=9\) J.
```

### Tema 4: Práctica de inductancia, Faraday y energía magnética · Aplicación · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Voltaje inducido en bobina](/content/figures/circuitos/electronica-i-m3-fig2-959.svg)

Por el inductor de \(L = 20\,\text{mH}\) la corriente crece linealmente de \(0\) a \(3\,\text{A}\) en \(5\,\text{ms}\). Calcula \(v_L\) durante ese intervalo.

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[v_L = L\frac{di}{dt} = (20\times 10^{-3})\frac{3 - 0}{5\times 10^{-3}} = \mathbf{12\,\text{V}}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Energía magnética y comportamiento en DC](/content/figures/circuitos/electronica-i-m3-fig3-959.svg)

En el circuito de la figura en DC estable (\(12\,\text{V}, 4\,\Omega, 20\,\text{mH}\)), calcula \(i_L\), \(v_L\) y la energía \(w_L\) almacenada en el inductor.

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento:** En DC estable \(di_L/dt = 0 \implies v_L = \mathbf{0\,\text{V}}\) (cortocircuito).
- **Paso 3 · Despeje y cálculo:** Luego \(i_L = 12/4 = \mathbf{3\,\text{A}}\) y \(w_L = \frac{1}{2}(20\times 10^{-3})(3^2) = \mathbf{90\,\text{mJ}}\).

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Inductores en serie y paralelo](/content/figures/circuitos/ex11-3.svg)

Calcula \(L_{\text{eq}}\) de \(10\,\text{mH}\) en serie con \((20\,\text{mH} \parallel 20\,\text{mH})\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \(20\parallel 20 = 10\,\text{mH}\); en serie con \(10\,\text{mH}\): \(L_{\text{eq}} = \mathbf{20\,\text{mH}}\) (los inductores se combinan igual que resistores).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Ley de Faraday y enlace de flujo](/content/figures/circuitos/electronica-i-m3-fig4-959.svg)

Una bobina de \(N = 200\) espiras experimenta un cambio de flujo magnético de \(2\,\text{mWb}\) a \(5\,\text{mWb}\) en \(10\,\text{ms}\). Halla la magnitud del voltaje inducido.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La ley de Faraday establece que la magnitud de la fuerza electromotriz inducida en una bobina de \(N\) espiras es proporcional a la tasa de cambio del flujo magnético: \(\lvert e\rvert = N\,\lvert d\Phi/dt\rvert\).
- **Paso 2 · Planteamiento y cálculo:** \[\lvert e\rvert = N\frac{\Delta\Phi}{\Delta t} = 200\frac{(5 - 2)\times 10^{-3}}{10\times 10^{-3}} = \mathbf{60\,\text{V}}\]
- **Comprobación:** Verifica la consistencia de unidades (\(1\,\text{Wb/s} = 1\,\text{V}\)) y el factor \(N = 200\) espiras.

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Inductancia de un solenoide](/content/figures/circuitos/electronica-i-m3-fig5-959.svg)

Un solenoide de \(N = 500\) espiras, longitud \(\ell = 0.25\,\text{m}\) y área \(A = 4\times 10^{-4}\,\text{m}^2\) tiene núcleo de aire (\(\mu_0 = 4\pi\times 10^{-7}\,\text{H/m}\)). Calcula su inductancia \(L\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La inductancia geométrica de un solenoide largo uniforme depende del cuadrado del número de espiras \(N^2\), la permeabilidad del núcleo \(\mu_0\), el área transversal \(A\) y la longitud \(\ell\): \(L = N^2\mu_0 A / \ell\).
- **Paso 2 · Planteamiento y cálculo:** \[L = \frac{N^2 \mu_0 A}{\ell} = \frac{(500)^2(4\pi\times 10^{-7})(4\times 10^{-4})}{0.25} \approx \mathbf{0.503\,\text{mH}}\]
- **Comprobación:** Verifica unidades SI (\(\text{H/m} \cdot \text{m}^2 / \text{m} = \text{H}\)) y el orden de magnitud (sub-milihenrio para núcleo de aire).

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Corriente desde voltaje senoidal](/content/figures/circuitos/ex11-6.svg)

Si \(v_L(t) = 10\cos(50t)\,\text{V}\) se aplica a \(L = 0.4\,\text{H}\) con \(i_L(0) = 0\), halla \(i_L(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 2 · Planteamiento y cálculo:** \[i_L(t) = \frac{1}{0.4}\int_0^t 10\cos(50\tau)\,d\tau = 25\left[\frac{\operatorname{sen}(50\tau)}{50}\right]_0^t = \mathbf{0.5\operatorname{sen}(50t)\,\text{A}}\]

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Arco circular de 90 grados](/content/figures/circuitos/c11-biot-savart-cuarto.svg)

Un conductor forma un arco de \(90^\circ\) (un cuarto de circunferencia) de radio \(r = 5\,\text{cm}\) con corriente \(i = 8\,\text{A}\). Halla \(B\) en el centro de curvatura.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por la ley de Biot-Savart, cada arco circular de ángulo \(\theta\) (en radianes) y radio \(r\) contribuye proporcionalmente al centro de curvatura: \(B = \frac{\mu_0 i}{4\pi r}\theta\); para \(90^\circ\) (\(\theta = \pi/2\)) equivale a \(\frac{1}{4}\) de espira completa.
Una espira completa da \(\frac{\mu_0 i}{2r}\); un cuarto da la cuarta parte: \(B = \frac{\mu_0 i}{8r} = \frac{4\pi\times 10^{-7}(8)}{8(0.05)} = 8\pi\times 10^{-6} \approx \mathbf{25.13\,\mu\text{T}}\).
- **Comprobación:** Verifica unidades SI (\((\text{T}\cdot\text{m/A})\cdot\text{A}/\text{m} = \text{T}\)) y que un cuarto de espira dé exactamente la cuarta parte de \(B_{\text{espira}} = \frac{\mu_0 i}{2r} \approx 100.5\,\mu\text{T}\).

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Chispa al abrir un inductor](/content/figures/circuitos/c22-mosfet-flyback.svg)

Un relé de \(L = 0.5\,\text{H}\) conduce \(2\,\text{A}\) y se abre abruptamente en \(0.1\,\text{ms}\). Estima el pico de voltaje inducido \(v_L\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La ley constitutiva del inductor \(v_L = L\,di_L/dt\) indica que interrumpir una corriente en un tiempo \(\Delta t\) muy corto produce un pico de voltaje proporcional a \(\Delta i/\Delta t\) para oponerse al cambio de flujo (ley de Lenz).
\[\lvert v_L\rvert \approx L\frac{\Delta i}{\Delta t} = 0.5\frac{2}{0.1\times 10^{-3}} = \mathbf{10\,000\,\text{V}}\]
(Por eso todo transistor que conmuta bobinas lleva un diodo flyback en paralelo.)
- **Comprobación:** Verifica unidades (\(\text{H}\cdot\text{A/s} = \text{V}\)) y que la energía magnética inicial \(w_L = \frac{1}{2}(0.5)(2^2) = 1\,\text{J}\) debe disiparse en el arco o en un diodo flyback.

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice el voltaje \(v_L\) si por \(L = 20\,\text{mH}\) circula una corriente constante de \(3\,\text{A}\).

<details>
<summary>Comprobar predicción</summary>

Como \(di/dt = 0\), entonces \(v_L = \mathbf{0\,\text{V}}\) (cortocircuito).

</details>

**Detecta el error**

Un alumno abrió de golpe el circuito de un relé y supuso que \(i_L\) pasa a cero en ese instante. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

La corriente de una bobina no puede saltar, porque \(v = L\frac{di}{dt}\) sería infinita. Con 0.1 H y 100 mA cortados en 10 µs, \(v = 0.1\cdot\frac{0.1}{10^{-5}} = 1000\) V: salta una chispa o se rompe el transistor. En el primer instante \(i_L(0^+) = i_L(0^-)\).

</details>

## Taller 3: Por qué un relé quema transistores

> **Qué vas a resolver:** un relé de 12 V tiene 100 Ω y 0.3 H. Calculas la energía que guarda, el golpe que da al apagarlo y cómo un diodo de pocos centavos lo evita.

### Paso 1. Encendido

Con el relé estable: \(I = \frac{12}{100} = 0.12\) A. Guarda \(\frac12\cdot0.3\cdot0.0144 = 2.16\) mJ. Parece poco.

### Paso 2. Apagado sin protección

El transistor corta en 1 µs: \(v = L\frac{\Delta i}{\Delta t} = 0.3\cdot\frac{0.12}{10^{-6}} = 36\,000\) V en teoría. En la práctica el transistor se rompe mucho antes, a 40 o 60 V, y la energía sale por ahí.

### Paso 3. Con diodo

Un diodo en paralelo, al revés de la fuente, le da a la corriente un camino. La bobina empuja solo 0.7 V. La corriente se apaga con \(\tau = \frac LR = 3\) ms, y el transistor solo ve \(12+0.7 = 12.7\) V.

El precio: el relé tarda más en soltar. Si importa la rapidez, se usa un Zener en serie con el diodo.

### Paso 4. Compruébalo

`taller3.py`

```python
import numpy as np
import matplotlib.pyplot as plt

L, R, Icorte, dt = 0.3, 100.0, 0.12, 1e-7
suelta = 0.02                                        # el relé suelta por debajo de 20 mA
for nombre, freno in (("diodo", 0.7), ("diodo + Zener de 24 V", 24.7)):
    i, t, xs, ys = Icorte, 0.0, [], []
    ts = None
    while i > 0:
        xs.append(t * 1000)
        ys.append(i * 1000)
        i -= (freno + R * i) / L * dt                # la corriente sigue circulando por el diodo
        t += dt
        if ts is None and i < suelta:
            ts = t
    print(f"{nombre:>22}: el transistor ve {12 + freno:.1f} V   el relé suelta en {ts * 1000:.2f} ms")
    plt.plot(xs, ys, label=nombre)
print(f"sin protección, cortando en 1 µs: {L * Icorte / 1e-6:.0f} V en teoría")
plt.xlabel("tiempo (ms)")
plt.ylabel("corriente (mA)")
plt.legend()
plt.savefig("m3-rele.png")
```

```bash
python3 taller3.py
```

```salida
                 diodo: el transistor ve 12.7 V   el relé suelta en 4.64 ms
 diodo + Zener de 24 V: el transistor ve 36.7 V   el relé suelta en 0.95 ms
sin protección, cortando en 1 µs: 36000 V en teoría
```

![Con solo el diodo la corriente se apaga lento; con el Zener se apaga mucho más rápido](./figures/m3-rele.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| El diodo se calienta apenas conectas | Lo pusiste al derecho | El cátodo (la raya) va al positivo: en marcha normal no conduce. |
| 36 V | Olvidaste el 10⁻⁶ o los mH | Pasa todo a segundos y henrios. |
| La corriente salta a 0 en tu dibujo | La bobina no lo permite | Cae como exponencial con \(\tau = L/R\). |

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(B = \mu_0 i/(2r)\) | Campo en el centro de espira | Tema 1 |
| \(v_L = L\,di_L/dt\) | Ley constitutiva del inductor (Faraday) | Tema 2 |
| \(w_L = \frac{1}{2}L i_L^2\) | Energía magnética | Tema 3 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 6.4–6.5.
- Halliday, D. & Resnick, R. *Física*, Vol. 2, Caps. 29–30.

## Autoevaluación interactiva

```practica
id: e1m3-v
pregunta: Inductor de \(0{,}5\ \text{H}\) con \(di/dt=4\ \text{A/s}\). Tensión \(v=L\,di/dt\)?
respuesta: 2
unidad: V
pista: \(v=L\,di/dt\).
solucion: \(0{,}5\cdot4=2\ \text{V}\).
paso: \(0{,}5\cdot4=2\ \text{V}\).
```

```practica
id: e1m3-faraday
pregunta: La ley de Faraday dice que la tensión inducida es proporcional a…
opciones:
- [x] la variación del flujo magnético en el tiempo
- la corriente constante
- la resistencia
- la carga almacenada
pista: Faraday ⇒ cambio de flujo.
solucion: \(v=-d\Phi/dt\): solo el flujo cambiante induce tensión.
paso: \(v=-d\Phi/dt\): solo el flujo cambiante induce tensión.
paso: Verifica unidades y consistencia del resultado.
```
