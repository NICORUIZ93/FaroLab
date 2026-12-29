# Módulo 6: Funciones: rectas, exponenciales, logaritmos y decibeles

Una función es una máquina que convierte una entrada en una salida: tiempo en tensión, temperatura en voltaje de un sensor, frecuencia en ganancia de un filtro. En este capítulo conoces las tres familias que más aparecen en ingeniería: la **recta** (sensores y calibración), la **exponencial** (carga, descarga y todo lo que crece o se apaga) y el **logaritmo** (decibeles). Cierra con el **Taller 6**: calibrar un sensor, cargar un condensador y sumar ganancias en dB.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 4, sección 4.3; capítulo 5, sección 5.1, y capítulo 7, secciones 7.1 a 7.4 (PDF 199–205, 216–223 y 334–364).

**Vienes de:** [Módulo 5: Ecuación cuadrática y números complejos](/curso/matematicas-base/5).

**Sigues con:** [Módulo 7: Trigonometría, senoides y complejos en forma polar](/curso/matematicas-base/7).

## Aprende construyendo

### Tema 1: Qué es una función y cómo se lee su gráfica · Fundamentos · 30 min

#### Explicación

> 📖 Zill & Dewar 5.1 (PDF 216–223). Estudia los **Ejemplos 5.1.1–5.1.5** (dominio y rango) y **5.1.7** (intersecciones).

**Para qué sirve:** en Control todo es una función: la entrada \(u(t)\), la salida \(y(t)\), la ganancia \(|G(j\omega)|\). Necesitas leerlas, evaluarlas y graficarlas con soltura.

**Definición.** Una función \(f\) asigna a cada entrada \(x\) **una sola** salida \(f(x)\). Si \(f(x) = 2x + 1\), entonces \(f(3) = 2(3) + 1 = 7\): sustituyes la \(x\) por el número.

**Dominio:** las entradas permitidas. \(f(x) = \frac{1}{x - 2}\) no admite \(x = 2\) (división entre cero); \(g(x) = \sqrt{x}\) no admite negativos (en los reales).

**Gráfica:** el conjunto de puntos \((x, f(x))\). Leerla es responder dos preguntas: «dada esta entrada, ¿qué sale?» (vas del eje horizontal a la curva y al eje vertical) y «¿qué entrada produce esta salida?» (el camino inverso).

**Transformaciones**, útiles para reconocer curvas sin tabla de valores:

![Desplazamientos y escalados de una función](/content/figures/matematicas-base/m06-transformaciones.svg)

| Escribes | La gráfica de \(f(x)\)… |
|---|---|
| \(f(x) + k\) | sube \(k\) |
| \(f(x - h)\) | se corre \(h\) a la **derecha** (sí, con el signo menos) |
| \(a\,f(x)\) | se estira verticalmente \(a\) veces |
| \(-f(x)\) | se refleja respecto al eje horizontal |

#### Ejemplos

> **Error común:** pensar que \(f(x - 2)\) corre la gráfica a la izquierda. Pregúntate: ¿qué \(x\) hace que el paréntesis valga 0? \(x = 2\). Lo que antes pasaba en 0 ahora pasa en 2: se movió a la derecha.

#### Comprueba que funciona

Si \(f(t) = t^2\), calcula \(f(3)\), \(f(-3)\) y \(f(t + 1)\).

<details>
<summary>Ver solución</summary>

\(f(3) = 9\), \(f(-3) = 9\), \(f(t + 1) = (t + 1)^2 = t^2 + 2t + 1\): sustituyes toda la expresión \(t + 1\) donde había \(t\).

</details>

### Tema 2: La recta: pendiente y ecuación punto-pendiente · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 4.3 (PDF 199–205). Estudia los **Ejemplos 4.3.1–4.3.3** (pendiente y punto-pendiente) y **4.3.8–4.3.9** (paralelas y perpendiculares).

**Para qué sirve:** la mayoría de sensores industriales (temperatura, presión, nivel) entregan una señal que es una **recta** de la magnitud medida. Calibrar un sensor es encontrar esa recta.

**Pendiente:** cuánto cambia la salida por cada unidad que cambia la entrada.

\[
m = \frac{\Delta y}{\Delta x} = \frac{y_2 - y_1}{x_2 - x_1}
\]

Si \(m = 0{,}01\ \text{V/°C}\), cada grado añade 10 mV. Pendiente positiva: sube; negativa: baja; cero: horizontal.

**Ecuación punto-pendiente.** Si conoces la pendiente \(m\) y un punto \((x_1, y_1)\):

\[
\boxed{y - y_1 = m(x - x_1)}
\]

**Por qué:** la pendiente entre \((x_1, y_1)\) y cualquier otro punto \((x, y)\) de la recta debe ser \(m\): \(\frac{y - y_1}{x - x_1} = m\). Multiplica ambos lados por \((x - x_1)\) y la tienes.

![Recta a partir de dos puntos](/content/figures/matematicas-base/m06-ex-recta.svg)

#### Ejemplos

**Ejemplo resuelto.** Recta que pasa por \((1, 3)\) y \((4, 9)\).

1. \(m = \frac{9 - 3}{4 - 1} = \frac{6}{3} = 2\).
2. \(y - 3 = 2(x - 1) \Rightarrow y = 2x + 1\).
3. **Comprueba el otro punto:** \(2(4) + 1 = 9\). ✓

> **Error común:** restar en distinto orden arriba y abajo: \(\frac{9 - 3}{1 - 4} = -2\). Si arriba restas «segundo menos primero», abajo también.

#### Comprueba que funciona

Halla la recta que pasa por \((0, 4)\) y \((2, 0)\).

<details>
<summary>Ver solución</summary>

\(m = \frac{0 - 4}{2 - 0} = -2\). Con el punto \((0, 4)\): \(y = -2x + 4\). Comprueba \((2, 0)\): \(-4 + 4 = 0\). ✓

</details>

### Tema 3: La función exponencial y el número e · Aplicación · 45 min

#### Explicación

> 📖 Zill & Dewar 7.1 (PDF 334–340). Estudia los **Ejemplos 7.1.2–7.1.5** (gráficas y desplazamientos) y, en 7.4, **7.4.2** (desintegración) y **7.4.5** (enfriamiento).

**Para qué sirve:** la carga de un condensador, la descarga de una batería, el enfriamiento de un motor y la respuesta de casi cualquier sistema de primer orden siguen una exponencial. Las raíces negativas del Capítulo 5 significan exactamente esto: \(e^{-t}\).

**Qué es.** En \(f(x) = a^x\) la variable está **en el exponente**. Cada vez que \(x\) aumenta 1, la salida se **multiplica** por \(a\) (no se le suma algo, como en la recta). Con \(a > 1\) crece cada vez más rápido; con \(0 < a < 1\) decae.

**El número \(e \approx 2{,}71828\).** Aparece al crecer «de forma continua». Si un capital crece 100 % al año pero el interés se reparte en \(n\) pagos, al final tienes \(\left(1 + \frac{1}{n}\right)^n\). Con \(n = 1000\) ya da \(2{,}7169\); cuanto más grande \(n\), más se acerca a \(e\).

La exponencial \(e^x\) es especial porque **su ritmo de crecimiento es igual a su propio valor**; por eso describe procesos donde la velocidad de cambio depende de lo que hay (la corriente de carga depende de cuánto falta por cargar).

![Exponencial, logaritmo y decibeles](/content/figures/matematicas-base/m07-exp-log-db.svg)

**Decaimiento exponencial con constante de tiempo \(\tau\):**

\[
f(t) = e^{-t/\tau}
\]

| \(t\) | \(e^{-t/\tau}\) | Lo que queda |
|---|---|---|
| \(\tau\) | \(e^{-1} \approx 0{,}368\) | 36,8 % |
| \(2\tau\) | \(e^{-2} \approx 0{,}135\) | 13,5 % |
| \(5\tau\) | \(e^{-5} \approx 0{,}0067\) | 0,7 % |

Regla de oficio: tras \(5\tau\) se considera que el proceso terminó.

#### Ejemplos

> **Error común:** confundir \(e^{-t}\) con \(-e^{t}\). La primera es positiva y decae hacia cero; la segunda es negativa y se va a \(-\infty\).

#### Comprueba que funciona

Con \(\tau = 2\ \text{s}\), ¿qué fracción queda de \(e^{-t/\tau}\) en \(t = 4\ \text{s}\)?

<details>
<summary>Ver solución</summary>

\(\frac{t}{\tau} = 2\), así que \(e^{-2} \approx 0{,}135\): queda el 13,5 %.

</details>

### Tema 4: Logaritmos y decibeles · Aplicación · 45 min

#### Explicación

![Gráfica de la exponencial y el logaritmo como funciones inversas](/content/figures/math-editorial/mb-exponentes-log.svg)

Observa en la gráfica cómo `y = 2^x` y `y = log_2(x)` son reflejo exacto respecto a `y = x`.

> 📖 Zill & Dewar 7.2 y 7.3 (PDF 340–353). Estudia los **Ejemplos 7.2.2–7.2.4** (leyes de los logaritmos), **7.3.6** (solución extraña) y **7.3.9** (cambio de base). Los decibeles aparecen en el problema 52 de la sección 7.4.

**Para qué sirve:** el logaritmo «deshace» la exponencial: te dice **cuánto tiempo** tarda un condensador en llegar a cierta tensión. Y los decibeles, que usan logaritmos, son la unidad de los diagramas de Bode de Control.

**Definición.** El logaritmo responde: ¿a qué exponente hay que elevar la base para obtener este número?

\[
\log_b y = x \iff b^x = y, \qquad \log_2 8 = 3 \text{ porque } 2^3 = 8, \qquad \log_{10} 0{,}001 = -3
\]

\(\ln\) es el logaritmo en base \(e\) y \(\log\) (sin base) suele ser base 10.

**Las leyes, que salen de las de exponentes:**

| Logaritmos | Viene de |
|---|---|
| \(\log(ab) = \log a + \log b\) | \(b^m b^n = b^{m+n}\) |
| \(\log\frac{a}{b} = \log a - \log b\) | \(\frac{b^m}{b^n} = b^{m-n}\) |
| \(\log a^n = n\log a\) | \((b^m)^n = b^{mn}\) |

La primera es la razón de los decibeles: convierte **multiplicaciones en sumas**.

**Despejar un exponente.** De \(e^{-t/\tau} = 0{,}5\), aplica \(\ln\) a ambos lados: \(-\frac{t}{\tau} = \ln 0{,}5 = -\ln 2\), así que \(t = \tau\ln 2 \approx 0{,}693\,\tau\).

**Decibeles.** Una ganancia de tensión \(G\) en dB es:

\[
\boxed{G_{\text{dB}} = 20\log_{10} G}
\]

| Ganancia \(G\) | dB | Dato útil |
|---|---|---|
| 10 | 20 dB | cada ×10 suma 20 dB |
| 100 | 40 dB | |
| 2 | ≈ 6 dB | duplicar suma 6 dB |
| 1 | 0 dB | no cambia |
| 0,707 | ≈ −3 dB | la frecuencia de corte de un filtro |

Para potencias se usa \(10\log_{10}\) (la potencia va con el **cuadrado** de la tensión, y \(\log V^2 = 2\log V\)).

**Por qué se usan:** dos amplificadores en cadena multiplican sus ganancias; en dB, **se suman**. Además, comprimen rangos enormes (de 0,001 a 1 000 000) en números manejables (de −60 a 120 dB).

#### Ejemplos

> **Error común:** \(\log(a + b) = \log a + \log b\). El logaritmo convierte **productos** en sumas, no sumas en sumas.

#### Comprueba que funciona

¿Cuántos dB son una ganancia de 1000? ¿Y una atenuación a la mitad?

<details>
<summary>Ver solución</summary>

\(20\log 1000 = 20\cdot 3 = 60\ \text{dB}\). \(20\log 0{,}5 \approx 20\cdot(-0{,}301) \approx -6\ \text{dB}\).

</details>

## Taller 6: Calibrar un sensor, cargar un condensador y encadenar amplificadores

> **Qué vas a resolver:** tres situaciones de laboratorio. Una se modela con una recta, otra con una exponencial (y un logaritmo para despejar el tiempo) y la última con decibeles.
> **Tiempo:** 60 min · **Material:** cuaderno y calculadora científica (teclas `e^x`, `ln`, `log`). Todos los resultados fueron verificados.

[Laboratorio interactivo: carga RC y escala en decibeles (Pestaña 7)](/visuals/temas/ingenieria/matematicas-base-lab.html#exponencial)

### Paso 0. Las tres funciones del taller

| Situación | Función |
|---|---|
| Sensor lineal de temperatura | \(V(T) = mT + b\) |
| Carga de un condensador desde 0 V | \(v(t) = V_f\left(1 - e^{-t/\tau}\right)\) |
| Ganancia en decibeles | \(G_{\text{dB}} = 20\log_{10} G\) |

### Paso 1. Calibra el sensor

Un sensor da \(0{,}5\ \text{V}\) a \(0\ \text{°C}\) y \(1{,}5\ \text{V}\) a \(100\ \text{°C}\).

1. Pendiente: \(m = \dfrac{1{,}5 - 0{,}5}{100 - 0} = \dfrac{1}{100} = 0{,}01\ \text{V/°C}\) (10 mV por grado).
2. Con el punto \((0;\ 0{,}5)\): \(V(T) = 0{,}01\,T + 0{,}5\).
3. **Comprueba** con el otro punto: \(0{,}01(100) + 0{,}5 = 1{,}5\ \text{V}\). ✓

### Paso 2. Usa la recta al revés

El sensor marca \(0{,}85\ \text{V}\). ¿Qué temperatura hay? Despeja \(T\):

\[
T = \frac{V - 0{,}5}{0{,}01} = \frac{0{,}85 - 0{,}5}{0{,}01} = \frac{0{,}35}{0{,}01} = \mathbf{35\ °C}
\]

Esto es literalmente lo que hace el programa de un microcontrolador cuando lee un sensor.

### Paso 3. Carga del condensador

El circuito RC del Taller 1 (\(\tau \approx 0{,}221\ \text{s}\)) se conecta a \(12\ \text{V}\):

\[
v(t) = 12\left(1 - e^{-t/0{,}221}\right)
\]

- En \(t = \tau\): \(v = 12(1 - e^{-1}) = 12(1 - 0{,}368) \approx \mathbf{7{,}59\ V}\) (el 63,2 %).
- En \(t = 5\tau \approx 1{,}1\ \text{s}\): \(v = 12(1 - e^{-5}) \approx 12(0{,}993) \approx \mathbf{11{,}92\ V}\). Prácticamente cargado.
- En \(t = 0\): \(v = 12(1 - 1) = 0\). ✓ Empieza descargado.

### Paso 4. ¿Cuándo llega a 6 V?

Iguala y despeja \(t\) con logaritmos:

1. \(6 = 12\left(1 - e^{-t/\tau}\right) \Rightarrow 0{,}5 = 1 - e^{-t/\tau} \Rightarrow e^{-t/\tau} = 0{,}5\).
2. Aplica \(\ln\): \(-\dfrac{t}{\tau} = \ln 0{,}5 = -\ln 2\).
3. \(t = \tau\ln 2 \approx 0{,}221\cdot 0{,}693 \approx \mathbf{0{,}153\ s}\) (153 ms).

**Comprobación:** \(12\left(1 - e^{-0{,}153/0{,}221}\right) = 12(1 - e^{-0{,}693}) = 12(1 - 0{,}5) = 6\ \text{V}\). ✓ Y tiene sentido: la mitad del camino se recorre antes de \(\tau\), porque la carga es más rápida al principio.

### Paso 5. Amplificadores en cadena

Una etapa amplifica 100 veces la tensión; la siguiente, 20 veces.

1. Sin dB: ganancia total \(100\cdot 20 = 2000\).
2. Con dB: \(20\log 100 = 40\ \text{dB}\) y \(20\log 20 \approx 26\ \text{dB}\). Total: \(40 + 26 = 66\ \text{dB}\).
3. **Comprueba** que es lo mismo: \(20\log 2000 = 20(3{,}301) \approx 66\ \text{dB}\). ✓

### Paso 6. El punto de −3 dB

Un filtro deja pasar la señal con ganancia \(\frac{1}{\sqrt{2}} \approx 0{,}707\) a cierta frecuencia:

\[
20\log_{10}(0{,}707) \approx 20(-0{,}1505) \approx \mathbf{-3{,}01\ dB}
\]

En potencia, ese factor es \(0{,}707^2 = 0{,}5\): la **mitad** de la potencia. Por eso esa frecuencia se llama «de media potencia» o «de corte», y la verás en todos los diagramas de Bode.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| En el Paso 2 te da \(135\ \text{°C}\) | Sumaste el 0,5 en vez de restarlo | Despeja: \(T = \frac{V - b}{m}\). |
| \(v(\tau)\) te da \(4{,}4\ \text{V}\) | Calculaste \(12\,e^{-1}\) (descarga) | La carga es \(12(1 - e^{-1})\). |
| \(e^{-1}\) te da \(-2{,}718\) | Tecleaste \(-e^{1}\) | Usa la tecla `e^x` con el exponente \(-1\) entre paréntesis. |
| \(t\) negativo en el Paso 4 | Perdiste un signo menos | \(\ln 0{,}5\) es negativo; con el \(-\frac{t}{\tau}\) los signos se cancelan. |
| \(66\ \text{dB}\) te da \(132\) | Multiplicaste las ganancias, las pasaste a dB (66) y volviste a sumar los 66 de los dB | O multiplicas ganancias, o sumas dB: nunca las dos cosas. |

### Retos para afianzar

1. Escribe la recta de un transmisor de presión que da \(4\ \text{mA}\) a \(0\ \text{bar}\) y \(20\ \text{mA}\) a \(10\ \text{bar}\). ¿Qué presión hay si marca \(12\ \text{mA}\)?
2. Un condensador cargado a \(12\ \text{V}\) se descarga como \(v(t) = 12e^{-t/\tau}\). ¿Cuánto tarda en bajar a \(1\ \text{V}\), en múltiplos de \(\tau\)?
3. Una señal pasa por un amplificador de \(+30\ \text{dB}\) y un cable que atenúa \(-12\ \text{dB}\). ¿Cuál es la ganancia total en dB y como número?

<details>
<summary>Ver las respuestas</summary>

1. Pendiente: \(\frac{20-4}{10} = 1{,}6\) mA por bar. \(I = 4+1{,}6P\). Con 12 mA: \(P = \frac{12-4}{1{,}6} = 5\) bar, justo la mitad del rango.
2. \(\frac{1}{12} = e^{-t/\tau}\), de donde \(t = \tau\ln12 = 2{,}48\,\tau\).
3. Los dB se suman: \(30-12 = 18\) dB. Como número, \(10^{18/20} = 7{,}94\) veces.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Halla la pendiente y la ecuación de la recta por \((2, 1)\) y \((6, 9)\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(m = \frac{9 - 1}{6 - 2} = 2\).
2. \(y - 1 = 2(x - 2) \Rightarrow \mathbf{y = 2x - 3}\). Comprueba \((6, 9)\): \(12 - 3 = 9\). ✓

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Calcula \(\log_2 32\), \(\log_{10} 10\,000\) y \(\ln 1\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(2^5 = 32\) → \(\mathbf{5}\).
2. \(10^4 = 10\,000\) → \(\mathbf{4}\).
3. \(e^0 = 1\) → \(\mathbf{0}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Resuelve \(e^{0{,}5t} = 20\).

<details>
<summary>Ver solución paso a paso</summary>

1. Aplica \(\ln\): \(0{,}5t = \ln 20 \approx 2{,}996\).
2. \(t = \frac{2{,}996}{0{,}5} \approx \mathbf{5{,}99}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Expresa en dB una ganancia de tensión de 2 y una de potencia de 2. ¿Por qué no coinciden?

<details>
<summary>Ver solución paso a paso</summary>

1. Tensión: \(20\log 2 \approx 6{,}02\ \text{dB}\).
2. Potencia: \(10\log 2 \approx 3{,}01\ \text{dB}\).
3. Duplicar la tensión **cuadruplica** la potencia (\(P \propto V^2\)), por eso el factor 20 para tensiones: así un mismo cambio físico da el mismo número de dB.

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Un capital de 1000 crece 5 % anual compuesto. ¿Cuánto hay a los 10 años y cuánto tarda en duplicarse?

<details>
<summary>Ver solución paso a paso</summary>

1. Cada año se multiplica por 1,05: \(1000\cdot 1{,}05^{10} \approx \mathbf{1628{,}89}\).
2. Duplicar: \(1{,}05^n = 2 \Rightarrow n = \frac{\ln 2}{\ln 1{,}05} \approx \mathbf{14{,}2\ años}\).

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «\(\log(100 + 100) = \log 100 + \log 100 = 4\)».

<details>
<summary>Ver solución paso a paso</summary>

1. La ley es para productos: \(\log(100\cdot 100) = 4\).
2. Correcto: \(\log 200 = \log(2\cdot 100) = \log 2 + 2 \approx \mathbf{2{,}301}\).

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 5.1 Funciones y gráficas | 222 | 1–8 evaluar · 11–26 dominio · 27–30 ¿es función? · 35–50 ceros e intersecciones | 1–7, 11–19 y 35–49 impares | 736 |
| 4.3 Ecuaciones de rectas | 205 | 1–16 pendiente · 17–36 ecuación de la recta · 37–40 paralelas y perpendiculares | 1–15, 23–35 y 37–39 impares | 735 |
| 7.1 Funciones exponenciales | 340 | 1–12 graficar · 13–24 deducir y usar la gráfica | 1–15 impares | 743 |
| 7.2 Funciones logarítmicas | 346 | 1–22 pasar entre forma exponencial y logarítmica · 43–64 leyes de los logaritmos | 1–21 y 43–63 impares | 744 |
| 7.3 Ecuaciones exponenciales y logarítmicas | 353 | 1–20 exponenciales · 21–40 logarítmicas · 41–50 con fórmula cuadrática | 1–39 impares | 744 |
| 7.4 Modelos exponenciales y logarítmicos | 362 | aplicaciones: crecimiento, decaimiento, enfriamiento, pH; el 52 es de decibeles | 1–11 impares y el 52 | 744 |

## Autoevaluación del capítulo

```practica
id: log
pregunta: Calcula \(\log_{10}(1000)\).
respuesta: 3
unidad: 
tolerancia: 0
pista: ¿A qué potencia elevas 10 para obtener 1000?
solucion: \(10^3=1000\Rightarrow 3\).
paso: \(10^3=1000\Rightarrow 3\).
paso: Resultado comprobado: 3.
```

```practica
id: pendiente
pregunta: Pendiente de la recta por \((0,1)\) y \((2,5)\).
respuesta: 2
unidad: 
tolerancia: 1%
pista: \(m=\Delta y/\Delta x\).
solucion: \((5-1)/(2-0)=4/2=2\).
paso: \((5-1)/(2-0)=4/2=2\).
paso: Resultado comprobado: 2.
```

```practica
id: db
pregunta: Una ganancia de tensión de 10 en decibeles es \(20\log_{10}(10)\). ¿Cuántos dB?
respuesta: 20
unidad: 
tolerancia: 1%
pista: \(20\log_{10}(10)=20\cdot1\).
solucion: \(=20\ \text{dB}\).
paso: \(=20\ \text{dB}\).
paso: Resultado comprobado: 20.
```
