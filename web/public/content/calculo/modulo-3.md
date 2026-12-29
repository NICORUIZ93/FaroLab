# Módulo 3: La integral: antiderivada, integral definida y Teorema Fundamental

La integral es la operación inversa de la derivada y, a la vez, una suma infinita: acumula carga a partir de la corriente, energía a partir de la potencia, y calcula promedios y valores eficaces. Cierra con el **Taller 3**: la carga que entrega una corriente que decae y el valor eficaz de la red calculado sumando rectángulos.

**Al terminar podrás:**
- Encontrar antiderivadas (primitivas) como operación inversa de la derivada.
- Justificar cada fórmula de la tabla básica de integrales derivando el resultado.
- Resolver problemas con condiciones iniciales en cinemática y circuitos (\(v_C = \frac{1}{C}\int i\,dt\)).
- Interpretar la integral definida \(\int_a^b f(x)\,dx\) como límite de sumas de Riemann.
- Justificar y aplicar el Teorema Fundamental del Cálculo.
- Deducir el valor medio y el valor eficaz (RMS) de una onda senoidal.

> 📖 **Lee en tu libro:** Larson, *Cálculo 1* (9.ª ed.), capítulo 4 (PDF 266–314) y la sección 7.1 (PDF 466–475).

**Vienes de:** [Módulo 2: Aplicaciones de la derivada](/curso/calculo/2).

**Sigues con:** [Módulo 4: Técnicas de integración](/curso/calculo/4).

## Aprende construyendo

### Tema 1: Antiderivada como operación inversa de la derivada · Fundamentos · 25 min

#### Explicación

> 📖 Larson 4.1 (PDF 266–270). Estudia los **Ejemplos 4.1.1–4.1.6** (antiderivadas y reescribir antes de integrar).

**Fundamento teórico:** Si derivar responde «¿cuál es la tasa de cambio de esta función?», antiderivar responde el problema inverso: «conocida la velocidad o tasa \(f(x)\), ¿qué función \(F(x)\) la produjo?». Como la derivada de cualquier constante \(C\) es cero, existen infinitas antiderivadas paralelas verticalmente \(F(x)+C\), llamadas integral indefinida.

**Problema de apertura**
Conoces la corriente \(i(t)\) que entra a un capacitor y su voltaje inicial \(v_C(0) = 3\,\text{V}\). ¿Cómo reconstruyes \(v_C(t)\) en cualquier instante?

Una función \(F(x)\) es una **antiderivada** de \(f(x)\) si \(F'(x) = f(x)\). Como la derivada de cualquier constante \(C\) es cero, todas las antiderivadas difieren en una constante arbitraria \(+ C\):

![Familia de antiderivadas F(x) + C desplazadas verticalmente con la misma pendiente en cada valor de x](/content/figures/math-editorial/calc-m3-familia-antiderivadas.svg)

#### Ejemplos

\[
\boxed{\,\int f(x)\,dx = F(x) + C \iff F'(x) = f(x)\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-3-1
pregunta: Si \(F'(x)=6x^2+2\) y \(F(0)=5\), ¿cuánto vale \(F(2)\)?
respuesta: 25
tolerancia: 1%
pista: Busca una función cuya derivada sea \(6x^2+2\) y usa \(F(0)\) para hallar \(C\).
solucion: \(F(x)=2x^3+2x+5\), así que \(F(2)=16+4+5=25\).
paso: Busca una función cuya derivada sea \(6x^2+2\) y usa \(F(0)\) para hallar \(C\).
paso: \(F(x)=2x^3+2x+5\), así que \(F(2)=16+4+5=25\).
```

### Tema 2: Tabla de integrales básicas deducida de la tabla de derivadas · Fundamentos · 35 min

#### Explicación

> 📖 Larson 4.1 (PDF 268–269): tabla de reglas básicas de integración, obtenida de la de derivación.

Cada regla se justifica derivando el lado derecho:

| Integral | Resultado | Justificación (derivando) |
|---|---|---|
| \(\int x^n\,dx\) (\(n \neq -1\)) | \(\dfrac{x^{n+1}}{n+1} + C\) | \(\frac{d}{dx}\left(\frac{x^{n+1}}{n+1}\right) = x^n\) |
| \(\int \dfrac{1}{x}\,dx\) | \(\ln\lvert x\rvert + C\) | \(\frac{d}{dx}(\ln\lvert x\rvert) = \frac{1}{x}\) |
| \(\int e^{kx}\,dx\) | \(\dfrac{1}{k}e^{kx} + C\) | \(\frac{d}{dx}(\frac{1}{k}e^{kx}) = e^{kx}\) |
| \(\int \operatorname{sen}(kx)\,dx\) | \(-\dfrac{1}{k}\cos(kx) + C\) | \(\frac{d}{dx}(-\frac{1}{k}\cos kx) = \operatorname{sen} kx\) |
| \(\int \cos(kx)\,dx\) | \(\dfrac{1}{k}\operatorname{sen}(kx) + C\) | \(\frac{d}{dx}(\frac{1}{k}\operatorname{sen} kx) = \cos kx\) |

#### Ejemplos

**Ejemplo resuelto 2.1: Granville pág. 239, problema 59**
Calcula la integral indefinida siguiente:

![Integrando y antiderivada (Granville #59)](/content/figures/calculo/m05-integral-granville.svg)

**Planteamiento:** Separamos \(\sqrt{5x} = \sqrt{5}\,x^{1/2}\) y \(\frac{1}{\sqrt{5x}} = \frac{1}{\sqrt{5}}\,x^{-1/2}\) para aplicar directamente la regla de la potencia \(\int x^n\,dx = \frac{x^{n+1}}{n+1} + C\).

**Solución paso a paso:**

\[
\begin{aligned}
\int \left(\frac{\sqrt{5x}}{5} + \frac{5}{\sqrt{5x}}\right) dx &= \frac{\sqrt{5}}{5} \int x^{1/2}\,dx + \frac{5}{\sqrt{5}} \int x^{-1/2}\,dx \\
&= \frac{\sqrt{5}}{5} \cdot \frac{x^{3/2}}{3/2} + \sqrt{5} \cdot \frac{x^{1/2}}{1/2} + C && \text{(regla de la potencia)} \\
&= \mathbf{\frac{2\sqrt{5}}{15}\,x^{3/2} + 2\sqrt{5}\,\sqrt{x} + C}
\end{aligned}
\]

**Comprobación:** Derivando: \(\frac{2\sqrt{5}}{15}\cdot\frac{3}{2} x^{1/2} + 2\sqrt{5}\cdot\frac{1}{2}x^{-1/2} = \frac{\sqrt{5x}}{5} + \frac{5}{\sqrt{5x}}\). Verificación exacta.

#### Comprueba que funciona

```practica
id: ap-calculo-3-2
pregunta: Calcula \(\int_1^4 \dfrac{3}{\sqrt{x}}\,dx\).
respuesta: 6
tolerancia: 1%
pista: Escribe \(1/\sqrt{x}\) como \(x^{-1/2}\) y usa la regla de la potencia.
solucion: \(\left[6\sqrt{x}\right]_1^4=12-6=6\).
paso: Escribe \(1/\sqrt{x}\) como \(x^{-1/2}\) y usa la regla de la potencia.
paso: \(\left[6\sqrt{x}\right]_1^4=12-6=6\).
```

### Tema 3: Condiciones iniciales: de la aceleración a la posición, de i(t) a q(t) · Aplicación · 30 min

#### Explicación

> 📖 Larson 4.1 (PDF 271–272). Estudia los **Ejemplos 4.1.7** (solución particular) y **4.1.8** (movimiento vertical).

**Fundamento teórico:** La familia \(F(x)+C\) describe infinitas trayectorias posibles con la misma dinámica; para seleccionar la única trayectoria física real necesitas una **condición inicial** (como posición inicial \(x(0)\) o carga inicial \(q(0)\) en un condensador). Al integrar la corriente \(i(t)\) desde \(t_0\) hasta \(t\), obtienes \(q(t) = q(t_0) + \int_{t_0}^t i(\tau)\,d\tau\).

![Integración encadenada con condiciones iniciales desde aceleración a velocidad y posición, y desde corriente i(t) a carga q(t)](/content/figures/math-editorial/calc-m3-condiciones-iniciales.svg)

#### Ejemplos

**Ejemplo resuelto 3.1: Voltaje en un capacitor a partir de la corriente**
Un capacitor de \(C = 2\,\text{mF}\) tiene voltaje inicial \(v_C(0) = 3\,\text{V}\) y recibe \(i(t) = 6 e^{-10t}\,\text{mA}\). Halla \(v_C(t)\) usando \(v_C(t) = \frac{1}{C}\int i(t)\,dt\).

**Solución paso a paso:**

\[
\begin{aligned}
v_C(t) &= \frac{1}{2\times 10^{-3}} \int 6\times 10^{-3} e^{-10t}\,dt = 3\left(-\frac{1}{10}e^{-10t}\right) + K = -0.3 e^{-10t} + K \\
v_C(0) &= -0.3(1) + K = 3 \implies K = 3.3\,\text{V} \implies \mathbf{v_C(t) = 3.3 - 0.3 e^{-10t}\,\text{V}}
\end{aligned}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-3-3
pregunta: Un móvil tiene \(a(t)=4t\ \text{m/s}^2\), \(v(0)=3\ \text{m/s}\) y \(x(0)=1\ \text{m}\). ¿En qué posición está en \(t=3\ \text{s}\)?
respuesta: 28
unidad: m
tolerancia: 1%
pista: Integra dos veces y fija una constante en cada paso.
solucion: \(v=2t^2+3\) y \(x=\tfrac23t^3+3t+1\). En \(t=3\): \(18+9+1=28\).
paso: Integra dos veces y fija una constante en cada paso.
paso: \(v=2t^2+3\) y \(x=\tfrac23t^3+3t+1\). En \(t=3\): \(18+9+1=28\).
```

### Tema 4: Área bajo la curva y sumas de Riemann · Aplicación · 25 min

#### Explicación

> 📖 Larson 4.2 y 4.3 (PDF 277–295). Estudia los **Ejemplos 4.2.3–4.2.6** (aproximar y hallar el área por límite) y **4.3.2–4.3.4** (integral definida).

**Fundamento teórico:** Cuando la tasa de cambio no es constante, no puedes multiplicar «base por altura» una sola vez. Divides el intervalo \([a,b]\) en \(n\) subintervalos de ancho \(\Delta x\), aproximas el área de cada franja por un rectángulo \(f(x_i^*)\Delta x\) y sumas. La integral definida \(\int_a^b f(x)\,dx\) es el límite exacto de estas sumas de Riemann cuando \(n\to\infty\) y \(\Delta x\to 0\).

**Problema de apertura**
Una onda senoidal \(V_m\operatorname{sen}(\omega t)\) tiene promedio cero en un ciclo, pero aun así calienta una resistencia. ¿Cómo calculas su valor DC equivalente (RMS)?

Dividimos \([a, b]\) en \(n\) subintervalos de ancho \(\Delta x = \frac{b-a}{n}\) y sumamos rectángulos de área \(f(x_k)\Delta x\). Al hacer \(n \to \infty\), el error desaparece y obtenemos la **integral definida**:

![Sumas de Riemann](/content/figures/calculo/m06-riemann.svg)

```animacion
riemann-derivada-simulador
```

#### Ejemplos

\[
\boxed{\,\int_a^b f(x)\,dx = \lim_{n \to \infty} \sum_{k=1}^n f(x_k)\,\Delta x\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-3-4
pregunta: Aproxima \(\int_0^2 x^2\,dx\) con 4 rectángulos usando el extremo derecho de cada uno.
respuesta: 3,75
tolerancia: 1%
pista: El ancho es \(0{,}5\); las alturas se toman en 0,5; 1; 1,5 y 2.
solucion: \(0{,}5(0{,}25+1+2{,}25+4)=3{,}75\). El valor exacto es \(8/3\): con extremo derecho se sobrestima.
paso: El ancho es \(0{,}5\); las alturas se toman en 0,5; 1; 1,5 y 2.
paso: \(0{,}5(0{,}25+1+2{,}25+4)=3{,}75\). El valor exacto es \(8/3\): con extremo derecho se sobrestima.
```

### Tema 5: Teorema Fundamental del Cálculo (justificado) · Aplicación · 35 min

#### Explicación

> 📖 Larson 4.4 (PDF 300–310). Estudia los **Ejemplos 4.4.1–4.4.3** (primer teorema fundamental) y **4.4.7** (segundo teorema fundamental).

**Fundamento teórico:** El Teorema Fundamental del Cálculo (TFC) unifica las dos ramas del cálculo: (1) la tasa a la que crece el área acumulada \(A(x) = \int_a^x f(t)\,dt\) es exactamente la altura actual \(f(x)\); (2) la acumulación neta \(\int_a^b f(x)\,dx\) equivale al cambio neto de cualquier antiderivada \(F(b)-F(a)\), evitando calcular límites de sumas infinitas.

**De dónde sale \(\int_a^b f(x)\,dx = F(b) - F(a)\)**
Define la función área acumulada \(A(x) = \int_a^x f(t)\,dt\). Cuando \(x\) aumenta un paso pequeño \(h\), el área extra \(A(x+h) - A(x)\) es un rectángulo delgado de ancho \(h\) y altura aproximada \(f(x)\), es decir, \(\frac{A(x+h)-A(x)}{h} \approx f(x)\). Tomando \(h \to 0\), **la derivada del área acumulada es la propia función**: \(A'(x) = f(x)\). Como \(A\) y cualquier antiderivada \(F\) difieren en una constante (\(A(x) = F(x) + C\)) y \(A(a) = 0\), entonces \(C = -F(a)\), y evaluando en \(x = b\):

![Teorema Fundamental del Cálculo: puente entre la función área acumulada A(x) cuya derivada es f(x) y la regla de Barrow F(b) - F(a)](/content/figures/math-editorial/calc-m3-teorema-fundamental.svg)

#### Ejemplos

\[
\boxed{\,\int_a^b f(x)\,dx = F(b) - F(a)\,}
\]

**Ejemplo resuelto.** Calcula \(\int_1^3 2t\,dt\).

1. Busca una función cuya derivada sea \(2t\): \(F(t) = t^2\).
2. Evalúa arriba: \(F(3) = 9\).
3. Evalúa abajo: \(F(1) = 1\).
4. Resta: \(9 - 1 = 8\).

Comprobación con un dibujo: bajo la recta \(2t\) entre 1 y 3 hay un trapecio de base 2 y alturas 2 y 6, con área \((2+6)/2\cdot 2 = 8\).

#### Comprueba que funciona

```practica
id: ap-calculo-3-5
pregunta: Si \(G(x)=\int_0^x (t^2+1)\,dt\), ¿cuánto vale \(G'(3)\)?
respuesta: 10
tolerancia: 1%
pista: El teorema fundamental dice que derivar la integral devuelve el integrando.
solucion: \(G'(x)=x^2+1\), así que \(G'(3)=10\). No hace falta integrar.
paso: El teorema fundamental dice que derivar la integral devuelve el integrando.
paso: \(G'(x)=x^2+1\), así que \(G'(3)=10\). No hace falta integrar.
```

### Tema 6: Área entre curvas, valor medio y valor eficaz (RMS) deducidos · Aplicación · 35 min

#### Explicación

> 📖 Larson 7.1 (PDF 466–471) y 4.4 (PDF 304). Estudia los **Ejemplos 7.1.1–7.1.3** (área entre curvas) y **4.4.4** (valor medio de una función). El valor eficaz no está en Larson: lo deduces aquí.

**Fundamento teórico:** El valor promedio de una función en \([a,b]\) es la altura constante que produciría la misma área: \(\bar{f} = \frac{1}{b-a}\int_a^b f(x)\,dx\). En señales alternas (como corriente sinusoidal), el promedio en un ciclo es cero aunque disipen calor en una resistencia; por eso se define el **valor eficaz (RMS)** como la raíz del promedio del cuadrado: \(X_{\text{RMS}} = \sqrt{\frac{1}{T}\int_0^T x^2(t)\,dt}\).

**De dónde sale \(V_{\text{rms}} = \dfrac{V_m}{\sqrt{2}}\)**
El **valor eficaz (RMS)** de una señal periódica \(v(t)\) de periodo \(T\) es el voltaje continuo que disiparía la **misma potencia media** en una resistencia \(R\): \(\frac{V_{\text{rms}}^2}{R} = \frac{1}{T}\int_0^T \frac{v^2(t)}{R}\,dt\). Para \(v(t) = V_m \operatorname{sen}(\omega t)\) con \(\omega T = 2\pi\), usando \(\operatorname{sen}^2(\omega t) = \frac{1 - \cos(2\omega t)}{2}\):

\[
\begin{aligned}
V_{\text{rms}}^2 &= \frac{1}{T} \int_0^T V_m^2 \left(\frac{1 - \cos(2\omega t)}{2}\right) dt \\
&= \frac{V_m^2}{2T} \left[ t - \frac{\operatorname{sen}(2\omega t)}{2\omega} \right]_0^T = \frac{V_m^2}{2T}(T - 0) = \frac{V_m^2}{2}
\end{aligned}
\]

Sacando raíz cuadrada a ambos lados:

![Comparación entre área entre curvas, valor medio de una señal y valor eficaz RMS (√(1/T ∫ f² dt))](/content/figures/math-editorial/calc-m3-area-medio-rms.svg)

#### Ejemplos

\[
\boxed{\,V_{\text{rms}} = \frac{V_m}{\sqrt{2}} \approx 0.707\,V_m\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-3-6
pregunta: Una tensión vale 10 V durante medio periodo y 0 V el otro medio. ¿Cuál es su valor eficaz?
respuesta: 7,07
unidad: V
tolerancia: 1%
pista: Promedia el cuadrado de la señal y luego saca la raíz.
solucion: \(V_{rms}=\sqrt{\tfrac12\cdot 100}=\sqrt{50}\approx 7{,}07\) V.
paso: Promedia el cuadrado de la señal y luego saca la raíz.
paso: \(V_{rms}=\sqrt{\tfrac12\cdot 100}=\sqrt{50}\approx 7{,}07\) V.
```

### Tema 7: Integración numérica: trapecios y Simpson · Aplicación · 40 min

#### Explicación

![Aproximación del área bajo la curva con cuatro trapecios](/content/figures/math-editorial/calc-trapecios-simpson.svg)

Observa los cuatro trapecios de base igual: al duplicar subintervalos, el error baja 4× en trapecios y 16× en Simpson.

**Para qué sirve:** cuando solo tienes muestras de un sensor, o la función no tiene antiderivada, el área se calcula sumando.

**Trapecios.** Divide \([a,b]\) en \(n\) partes de ancho \(h = (b-a)/n\):

\[
\int_a^b f\,dx \approx h\left(\tfrac12 f_0 + f_1 + \cdots + f_{n-1} + \tfrac12 f_n\right)
\]

**Simpson** (con \(n\) par) une los puntos de tres en tres con parábolas:

\[
\int_a^b f\,dx \approx \frac{h}{3}\left(f_0 + 4f_1 + 2f_2 + 4f_3 + \cdots + 4f_{n-1} + f_n\right)
\]

#### Ejemplos

**Ejemplo resuelto.** \(\int_0^1 x^2\,dx = \tfrac13\) con \(n = 2\), \(h = 0{,}5\) y valores \(0;\ 0{,}25;\ 1\).

1. Trapecios: \(0{,}5\,(0 + 0{,}25 + 0{,}5) = 0{,}375\). Error: 0,042.
2. Simpson: \(\dfrac{0{,}5}{3}(0 + 1 + 1) = 0{,}3333\). Exacto.

**Por qué.** Trapecios aproxima con rectas, así que en una curva convexa sobra área. Simpson usa parábolas y es exacto hasta polinomios de grado 3.

> **Error común:** usar Simpson con un número impar de intervalos.

#### Comprueba que funciona

Corriente medida cada segundo: 0, 2, 4, 4, 2 A. ¿Cuánta carga pasó, por trapecios?

<details>
<summary>Ver solución</summary>

\(h = 1\): \(q = 0 + 2 + 4 + 4 + 1 = 11\) C.

</details>

## Taller 3: Carga acumulada y valor eficaz sumando rectángulos

> **Qué vas a resolver:** cuánta carga entrega una corriente que decae (integral definida) y el valor eficaz y el valor medio rectificado de la red de 120 V, calculados sumando rectángulos (sumas de Riemann) y comparados con el resultado exacto.
> **Tiempo:** 45 min · **Probado con:** Python 3, SymPy y NumPy. Las salidas son reales.

[Laboratorio interactivo: sumas de Riemann (Pestaña 4)](/visuals/temas/ingenieria/calculo-lab.html#integral)

### Paso 1. Carga entregada en el primer segundo (a mano)

La corriente de descarga es \(i(t) = 5e^{-2t}\ \text{mA}\). La carga es la integral de la corriente:

\[
q = \int_0^1 5e^{-2t}\,dt = \left[-\tfrac{5}{2}e^{-2t}\right]_0^1 = \tfrac{5}{2}\left(1 - e^{-2}\right) \approx 2{,}162\ \text{mC}
\]

Y en todo el tiempo (de 0 a \(\infty\)): \(\frac{5}{2}(1 - 0) = 2{,}5\ \text{mC}\). En el primer segundo ya salió el 86 %.

### Paso 2. Valor eficaz y valor medio de la red (a mano)

Para \(v(t) = 170\operatorname{sen}(377t)\), con periodo \(T = \frac{1}{60}\ \text{s}\):

- **Valor eficaz:** \(V_{\text{rms}} = \sqrt{\frac{1}{T}\int_0^T v^2\,dt} = \frac{170}{\sqrt{2}} \approx 120{,}21\ \text{V}\) (lo demostraste en Matemáticas Base con identidades; aquí es la definición como integral).
- **Valor medio de \(|v|\)** (lo que da un rectificador de onda completa): \(\frac{1}{T}\int_0^T|v|\,dt = \frac{2\cdot 170}{\pi} \approx 108{,}23\ \text{V}\).

### Paso 3. Hazlo como lo haría una computadora

Un medidor digital no conoce la fórmula: toma muestras y suma rectángulos. Eso es una suma de Riemann. Prueba con 10, 100 y 1000 muestras por ciclo.

**Archivo:** `taller3.py`

```python
import math
import numpy as np
import sympy as sp

t = sp.symbols("t", nonnegative=True)
i = sp.Rational(5, 1000) * sp.exp(-2 * t)
q = sp.integrate(i, (t, 0, 1))
print("1) q = ∫0^1 5e^(-2t) mA dt =", sp.N(q * 1000, 5), "mC")
print("   carga total (0 a ∞)        =", sp.integrate(i, (t, 0, sp.oo)) * 1000, "mC")

Vp, w = 170, 2 * math.pi * 60
T = 1 / 60
v = lambda x: Vp * np.sin(w * x)
for N in [10, 100, 1000]:
    x = (np.arange(N) + 0.5) * T / N
    rms = math.sqrt(np.sum(v(x) ** 2) * (T / N) / T)
    media = np.sum(np.abs(v(x))) * (T / N) / T
    print(f"2) N = {N:>4} rectángulos: V_rms ≈ {rms:.3f} V   media de |v| ≈ {media:.3f} V")
print(f"   exactos: V_rms = {Vp / math.sqrt(2):.3f} V   media de |v| = {2 * Vp / math.pi:.3f} V")
```

```bash
python3 taller3.py
```

**Salida real:**
```text
1) q = ∫0^1 5e^(-2t) mA dt = 2.1617 mC
   carga total (0 a ∞)        = 5/2 mC
2) N =   10 rectángulos: V_rms ≈ 120.208 V   media de |v| ≈ 110.026 V
2) N =  100 rectángulos: V_rms ≈ 120.208 V   media de |v| ≈ 108.243 V
2) N = 1000 rectángulos: V_rms ≈ 120.208 V   media de |v| ≈ 108.226 V
   exactos: V_rms = 120.208 V   media de |v| = 108.225 V
```

Dos lecturas interesantes:

- El **valor medio rectificado** converge al exacto a medida que aumentas los rectángulos (110,0 → 108,24 → 108,23): así funciona una suma de Riemann.
- El **valor eficaz** sale exacto ya con 10 rectángulos. No es casualidad: \(\operatorname{sen}^2\) es \(\frac{1}{2} - \frac{1}{2}\cos 2\omega t\), y la parte con coseno se cancela exactamente al sumar muestras equiespaciadas de un periodo completo. Por eso los multímetros «True RMS» pueden ser precisos con pocas muestras por ciclo.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(q = -2{,}16\) | Signo de la antiderivada | \(\int e^{-2t}dt = -\frac{1}{2}e^{-2t}\): evalúa arriba menos abajo con cuidado. |
| \(V_{\text{rms}} = 0\) | Integraste \(v\) en vez de \(v^2\) | La senoide promedia cero; el eficaz usa el **cuadrado**. |
| La media rectificada da 0 | Olvidaste el valor absoluto | `np.abs(v(x))`. |

### Retos para afianzar

1. Calcula la energía disipada en una resistencia de \(1\ \text{k}\Omega\) por la corriente del Paso 1 entre 0 e \(\infty\): \(E = \int_0^\infty i^2R\,dt\).
2. Halla el valor eficaz de una onda cuadrada que vale \(+5\) la mitad del periodo y \(-5\) la otra mitad. ¿Por qué coincide con su pico?
3. Cambia la suma de rectángulos por la regla del trapecio (`np.trapezoid`) y compara la convergencia del valor medio rectificado.

<details>
<summary>Ver las respuestas</summary>

1. \(E = \int_0^\infty(0{,}005)^2e^{-4t}\cdot1000\,dt = \frac{0{,}025}{4} = 6{,}25\) mJ. Al elevar al cuadrado, el exponente pasa de \(-2t\) a \(-4t\).
2. El cuadrado vale siempre 25, su promedio es 25 y la raíz es **5 V**. Coincide con el pico porque la onda está todo el tiempo en su valor máximo, positivo o negativo.
3. Con 10, 100 y 1000 tramos da 104,64, 108,190 y 108,225 V. El trapecio se queda **por debajo** (la cuerda va bajo la curva) y los rectángulos del punto medio, por encima. Aquí el punto medio comete la mitad del error.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**

Calcula \(\int \left(\frac{3}{x^2} + 4\sqrt{x}\right)\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\int (3x^{-2} + 4x^{1/2})\,dx = \mathbf{-\frac{3}{x} + \frac{8}{3}x^{3/2} + C}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Calcula \(\int (5e^{-2t} + 3\cos(4t))\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[\mathbf{-\frac{5}{2}e^{-2t} + \frac{3}{4}\operatorname{sen}(4t) + C}\]

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

Calcula \(\int \dfrac{x^3 - 2x + 5}{x}\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Separamos término a término: \(\int (x^2 - 2 + \frac{5}{x})\,dx = \mathbf{\frac{x^3}{3} - 2x + 5\ln\lvert x\rvert + C}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

Una partícula tiene aceleración \(a(t) = 6t - 2\,\text{m/s}^2\), con \(v(0) = 4\,\text{m/s}\) y \(s(0) = 1\,\text{m}\). Halla \(s(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[v(t) = 3t^2 - 2t + 4, \qquad s(t) = \mathbf{t^3 - t^2 + 4t + 1}\]

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

Calcula \(\int (2x + 1)(x - 3)\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Expandimos: \(\int (2x^2 - 5x - 3)\,dx = \mathbf{\frac{2}{3}x^3 - \frac{5}{2}x^2 - 3x + C}\).

</details>

**Ejercicio 6 (Nivel 3 · Examen)**

Halla \(f(x)\) sabiendo que \(f'(x) = \dfrac{4}{x} - 3e^x\) (\(x>0\)) y \(f(1) = 2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(f(x) = 4\ln x - 3e^x + C\). \(f(1) = 0 - 3e + C = 2 \implies C = 2 + 3e\). **Respuesta:** \(\mathbf{f(x) = 4\ln x - 3e^x + 2 + 3e}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

Un inductor de \(L = 0.25\,\text{H}\) con \(i_L(0) = 2\,\text{A}\) recibe \(v_L(t) = 5\cos(10t)\,\text{V}\). Halla \(i_L(t) = \frac{1}{L}\int v_L\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[i_L(t) = 4\int 5\cos(10t)\,dt = 2\operatorname{sen}(10t) + C\]\nCon \(i_L(0) = 0 + C = 2\), resulta \(\mathbf{i_L(t) = 2 + 2\operatorname{sen}(10t)\,\text{A}}\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice la antiderivada de \(x^{-1/2}\) pensando qué potencia al derivar baja a \(-1/2\).

<details>
<summary>Comprobar predicción</summary>

\(2 x^{1/2} + C\).

</details>

**Detecta el error**

Un alumno integró \(\int \frac{1}{x^2}\,dx = \ln(x^2) + C\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

El logaritmo solo aparece con \(\frac1x\). Aquí se usa la potencia: \(\int x^{-2}\,dx = \frac{x^{-1}}{-1}+C = -\frac1x+C\). Comprueba derivando: \(\frac{d}{dx}(-x^{-1}) = x^{-2}\). En cambio, \(\frac{d}{dx}\ln(x^2) = \frac2x\).

</details>

**Ejercicio 8 (Nivel 1 · Básico)**

Calcula \(\int_1^3 (3x^2 - 2x + 1)\,dx\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\bigl[x^3 - x^2 + x\bigr]_1^3 = (27 - 9 + 3) - (1 - 1 + 1) = 21 - 1 = \mathbf{20}\).

</details>

**Ejercicio 9 (Nivel 1 · Básico)**

Calcula \(\int_0^2 4e^{-0.5 t}\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\bigl[-8e^{-0.5t}\bigr]_0^2 = -8e^{-1} - (-8) = \mathbf{8(1 - e^{-1}) \approx 5.057}\).

</details>

**Ejercicio 10 (Nivel 1 · Básico)**

Halla el valor medio de \(f(x) = x^2\) en \([0, 3]\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(f_{\text{med}} = \frac{1}{3-0}\int_0^3 x^2\,dx = \frac{1}{3}\bigl[\frac{x^3}{3}\bigr]_0^3 = \mathbf{3}\).

</details>

**Ejercicio 11 (Nivel 2 · Intermedio)**

Calcula el área encerrada entre \(y = x\) e \(y = x^2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Cortes en \(x=0\) y \(x=1\). \(A = \int_0^1 (x - x^2)\,dx = \bigl[\frac{x^2}{2} - \frac{x^3}{3}\bigr]_0^1 = \mathbf{\frac{1}{6}}\).

</details>

**Ejercicio 12 (Nivel 2 · Intermedio)**

Si la potencia instantánea es \(p(t) = 10\operatorname{sen}(\pi t)\,\text{W}\) para \(t \in [0, 1]\,\text{s}\), calcula la energía total \(E = \int_0^1 p(t)\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(E = \bigl[-\frac{10}{\pi}\cos(\pi t)\bigr]_0^1 = -\frac{10}{\pi}(-1 - 1) = \mathbf{\frac{20}{\pi} \approx 6.366\,\text{J}}\).

</details>

**Ejercicio 13 (Nivel 2 · Intermedio)**

Calcula \(\dfrac{d}{dx}\int_2^x \sqrt{t^3 + 1}\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Por el Teorema Fundamental del Cálculo parte 1: \(\mathbf{\sqrt{x^3 + 1}}\).

</details>

**Ejercicio 14 (Nivel 3 · Examen)**

Calcula el valor RMS de una señal que vale \(10\,\text{V}\) durante \(0 \le t < 2\,\text{ms}\) y \(0\,\text{V}\) durante \(2 \le t < 8\,\text{ms}\) (periodo \(T = 8\,\text{ms}\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[V_{\text{rms}} = \sqrt{\frac{1}{8}\int_0^2 10^2\,dt} = \sqrt{\frac{200}{8}} = \sqrt{25} = \mathbf{5\,\text{V}}\]

</details>

**Ejercicio 15 (Nivel 3 · Examen)**

Calcula el área total (no el valor neto) limitada por \(y = \operatorname{sen} x\) y el eje \(x\) en \([0, 2\pi]\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** El área total integra el valor absoluto \(\lvert f(x)\rvert\); por eso se parte el intervalo en \(x = \pi\), donde \(\operatorname{sen} x\) cambia de signo.
Como en \([\pi, 2\pi]\) es negativa, \(A = \int_0^\pi \operatorname{sen} x\,dx + \left\lvert\int_\pi^{2\pi} \operatorname{sen} x\,dx\right\rvert = 2 + 2 = \mathbf{4}\).
- **Comprobación:** Ambos arcos son simétricos y tienen área \(2\), así que el área total es \(2 + 2 = 4\) (mientras que la integral neta sería \(2 - 2 = 0\)).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice si \(V_{\text{rms}}\) de una senoide de pico \(10\,\text{V}\) es \(5\,\text{V}\) o mayor que \(5\,\text{V}\).

<details>
<summary>Comprobar predicción</summary>

Es mayor: \(10/\sqrt{2} \approx \mathbf{7.07\,\text{V}}\).

</details>

**Detecta el error**

Un compañero calculó \(\int_0^{2\pi} \operatorname{sen} x\,dx = 0\) y concluyó que el área entre la curva y el eje es cero. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

La integral **resta** lo que está debajo del eje: \(+2\) del primer arco y \(-2\) del segundo. El área se halla sin signo: \(\int_0^{2\pi}\lvert\operatorname{sen} x\rvert\,dx = 2+2 = 4\). Por eso una corriente alterna tiene promedio cero y aun así calienta.

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(\int x^n\,dx = \frac{x^{n+1}}{n+1} + C\) | Regla de la potencia (\(n \neq -1\)) | Tema 2 |
| \(\int_a^b f(x)\,dx = F(b) - F(a)\) | Teorema Fundamental del Cálculo | Tema 5 |
| \(V_{\text{rms}} = V_m / \sqrt{2}\) | Valor eficaz senoidal | Tema 6 |

## Bibliografía

- Granville, W. A. *Cálculo Diferencial e Integral*, Limusa, pág. 239.
- Stewart, J. *Cálculo de una variable*, Cengage, Cap. 5.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 4.1 Antiderivadas | 273 | 5–8 solución general · 15–44 integral indefinida · 57–64 condiciones iniciales | 15–43 y 57–63 impares | 771 |
| 4.2 Área | 285 | 1–22 notación sigma · 27–36 aproximar áreas · 57–72 área por límite | 1–21, 27–35 y 57–71 impares | 772 |
| 4.3 Sumas de Riemann | 296 | 3–12 integral como límite · 33–40 propiedades | 3–11 y 33–39 impares | 773 |
| 4.4 Teorema fundamental del cálculo | 311 | 5–34 integrales definidas · 35–44 áreas · 81–86 segundo teorema | 5–43 y 81–85 impares | 774 |
| 7.1 Área entre dos curvas | 472 | 1–6 plantear la integral · 19–36 trazar y calcular | 1–5 y 19–35 impares | 792 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: int-x2
pregunta: Calcula \(\displaystyle\int_0^2 x^2\,dx\).
respuesta: 2.667
unidad: 
tolerancia: 1%
pista: Antiderivada \(x^3/3\), evaluada de 0 a 2.
solucion: \(\frac{2^3}{3}-0=\frac{8}{3}=2{,}667\).
paso: \(\frac{2^3}{3}-0=\frac{8}{3}=2{,}667\).
```

```practica
id: int-sin
pregunta: Calcula \(\displaystyle\int_0^\pi \sin x\,dx\).
respuesta: 2
unidad: 
tolerancia: 1%
pista: Antiderivada \(-\cos x\).
solucion: \(-\cos\pi-(-\cos 0)=1+1=2\).
paso: \(-\cos\pi-(-\cos 0)=1+1=2\).
```

```practica
id: rms-sin
pregunta: El valor eficaz (RMS) de \(\sin t\) sobre un periodo es \(1/\sqrt2\). ¿Cuánto es numéricamente?
respuesta: 0.707
unidad: 
tolerancia: 1%
pista: \(\text{RMS}=\sqrt{\frac{1}{2\pi}\int_0^{2\pi}\sin^2 t\,dt}\).
solucion: El promedio de \(\sin^2\) es \(1/2\), así que RMS \(=1/\sqrt2=0{,}707\).
paso: El promedio de \(\sin^2\) es \(1/2\), así que RMS \(=1/\sqrt2=0{,}707\).
```
