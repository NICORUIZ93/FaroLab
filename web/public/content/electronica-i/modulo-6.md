# Módulo 6: Semiconductores y diodos

**Vienes de:** [Circuitos, módulo 18](/curso/circuitos-ii/5) — ya dominas circuitos lineales DC, AC y filtros pasivos.

**Sigues con:** [Módulo 7: Transistor BJT: polarización en DC](/curso/electronica-i/7).
**Necesitas:** Leyes de Kirchhoff ([capítulo 1](/curso/circuitos-i/1)) y Thévenin ([capítulo 3](/curso/circuitos-i/3)).
**Al terminar podrás:**
- Explicar la unión PN y la ecuación exponencial de Shockley del diodo.
- Resolver circuitos con diodos usando el modelo de caída constante (\(V_\gamma \approx 0.7\,\text{V}\)).
- Diseñar rectificadores con filtro capacitivo y reguladores con diodo Zener.

#### Marco teórico y modelo mental
Todo análisis de semiconductores combina las leyes de conservación (**LKC** en nodos y **LKV** en mallas) con el **modelo por tramos** del diodo: primero asumes un estado (conducción directa, corte o ruptura Zener), resuelves la red lineal resultante y **compruebas** que el voltaje o la corriente obtenidos sean coherentes con la región asumida.

### Tema 1: Semiconductores, unión PN y modelos del diodo · Integración · 30 min

#### Problema de apertura
Necesitas convertir corriente alterna en directa y mantener fijos \(5.1\,\text{V}\) aunque cambie la carga. ¿Cómo modelas un diodo y un Zener sin resolver exponenciales?

Un **diodo** se forma al unir silicio tipo P (exceso de huecos) con silicio tipo N (exceso de electrones). En la frontera aparece una barrera de potencial de \(\approx 0.7\,\text{V}\). Su curva \(I\text{–}V\) exacta sigue la ecuación de Shockley:

\[
i_D = I_S\left(e^{v_D / (n V_T)} - 1\right), \qquad V_T \approx 25.8\,\text{mV}\;\text{a } 300\,\text{K}
\]

En análisis práctico de circuitos usamos el **modelo de caída constante**: si conduce en directa, \(v_D = 0.7\,\text{V}\); si está en inversa (\(v_D < 0.7\,\text{V}\)), \(i_D = 0\,\text{A}\) (circuito abierto).

### Tema 2: Diodo Zener como regulador y rectificadores · Integración · 35 min

Un **diodo Zener** está diseñado para trabajar en **ruptura inversa** manteniendo un voltaje casi constante \(V_Z\) (por ejemplo \(5.1\,\text{V}\)). Para regular correctamente, el circuito sin el Zener debe entregar \(V_{\text{th}} > V_Z\), y la corriente inversa por el Zener \(I_Z = I_s - I_L\) debe permanecer positiva (\(I_Z \ge I_{Z,\min}\)).

![Regulador de voltaje con diodo Zener](/content/figures/circuitos/c19-zener.svg)

### Tema 3: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Diodo en directa](/content/figures/circuitos/e6-ej1-diodo-directa.svg)

Una fuente de \(10\,\text{V}\) alimenta una resistencia de \(470\,\Omega\) en serie con un diodo de silicio (\(0.7\,\text{V}\)). Calcula la corriente \(I_D\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Fuente DC \(V_i = 10\,\text{V}\) (verde), resistencia serie \(R = 470\,\Omega\) (morado) y diodo de silicio en polarización directa con \(V_\gamma = 0.7\,\text{V}\) (naranja). **TE PIDEN:** La corriente \(I_D\) (azul) que circula por la malla.
- **Regla aplicada y por qué (teoría):** En polarización directa (\(V_i > V_\gamma\)), la unión PN supera su barrera de potencial y el modelo de caída constante reemplaza al diodo por una caída fija de \(0.7\,\text{V}\). Como es una sola malla cerrada, aplicamos **LKV** (la suma de subidas de tensión iguala la suma de caídas) y **Ley de Ohm**.
- **Paso 1 · Lectura por colores y suposición de estado:** La fuente verde (\(10\,\text{V}\)) empuja corriente desde el ánodo hacia el cátodo del diodo naranja. Como \(10\,\text{V} > 0.7\,\text{V}\), el diodo **conduce** y fija \(V_D = 0.7\,\text{V}\).
- **Paso 2 · Plantear LKV en la malla morada:** \(V_i = I_D R + V_D \implies 10 = I_D(470) + 0.7\).
- **Paso 3 · Despejar la corriente (azul):** \(I_D = \frac{10 - 0.7}{470} = \frac{9.3}{470} \approx \mathbf{19.79\,\text{mA}}\).
- **Comprobación:** Como \(I_D = 19.79\,\text{mA} > 0\), se confirma que el diodo sí está en conducción directa. Además, \(V_R + V_D = (0.01979)(470) + 0.7 = 9.30 + 0.70 = 10.00\,\text{V}\) ✓.

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Regulador Zener sin carga](/content/figures/circuitos/e6-ej2-zener-sin-carga.svg)

En el regulador de la figura (\(V_i = 12\,\text{V}, R_s = 200\,\Omega, V_Z = 5.1\,\text{V}\)), desconecta \(R_L\) y calcula \(I_Z\) y la potencia en el Zener.

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Entrada \(V_i = 12\,\text{V}\) (verde), resistencia limitadora \(R_s = 200\,\Omega\) (morado), diodo Zener \(V_Z = 5.1\,\text{V}\) (naranja) y carga desconectada (\(R_L = \infty\), \(I_L = 0\)). **TE PIDEN:** La corriente por el Zener \(I_Z\) y la potencia disipada \(P_Z\).
- **Regla aplicada y por qué (teoría):** Un Zener conectado en inversa entra en **ruptura regulada** cuando la tensión aplicada supera \(V_Z\). Sin carga conectada, toda la corriente que atraviesa \(R_s\) debe bajar obligatoriamente por el Zener (**peor caso térmico** del regulador). Se aplican **LKV** en la malla de entrada y \(P_Z = V_Z I_Z\).
- **Paso 1 · Verificar si el Zener regula:** Sin el Zener, el nodo de salida (azul) queda en circuito abierto y vería \(V_i = 12\,\text{V} > 5.1\,\text{V}\). Por tanto, el Zener conduce en ruptura y fija \(V_o = V_Z = 5.1\,\text{V}\).
- **Paso 2 · Calcular la corriente por \(R_s\) (morado) y por el Zener (naranja):** Como \(I_L = 0\), por LKC en el nodo azul \(I_Z = I_s = \frac{V_i - V_Z}{R_s} = \frac{12 - 5.1}{200} = \frac{6.9}{200} = \mathbf{34.5\,\text{mA}}\).
- **Paso 3 · Calcular la potencia disipada en el Zener:** \(P_Z = V_Z \cdot I_Z = 5.1\,\text{V} \cdot 0.0345\,\text{A} \approx \mathbf{176\,\text{mW}}\).
- **Comprobación:** \(I_Z = 34.5\,\text{mA} > 0\) confirma ruptura inversa, y \(V_{R_s} + V_Z = (0.0345)(200) + 5.1 = 6.9 + 5.1 = 12.0\,\text{V}\) ✓. (En diseño real se exige un Zener de al menos \(0.25\,\text{W}\) o \(0.5\,\text{W}\)).

</details>

#### Ejercicio 3 (Nivel 1 · Básico)

![Regulador Zener con carga](/content/figures/circuitos/e6-ej3-zener-con-carga.svg)

Con \(R_L = 510\,\Omega\) conectada en la figura, halla \(V_o, I_L, I_s\) e \(I_Z\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Regulador con \(V_i = 12\,\text{V}\) (verde), \(R_s = 200\,\Omega\) (morado), \(V_Z = 5.1\,\text{V}\) (naranja) y carga \(R_L = 510\,\Omega\) (rojo). **TE PIDEN:** El voltaje de salida \(V_o\), la corriente de carga \(I_L\), la corriente serie \(I_s\) y la corriente del Zener \(I_Z\).
- **Regla aplicada y por qué (teoría):** Antes de asumir que el Zener regula, se **retira mentalmente el Zener** y se calcula el voltaje de Thévenin \(V_{\text{th}}\) que ve el nodo de salida mediante **divisor de voltaje**. Solo si \(V_{\text{th}} > V_Z\) el Zener entra en ruptura y fija \(V_o = V_Z\); luego se aplica **LKC** en el nodo de salida (\(I_s = I_Z + I_L\)).
- **Paso 1 · Prueba de regulación (retirar el Zener naranja):** El divisor entre \(R_s\) y \(R_L\) entrega \(V_{\text{th}} = 12 \cdot \frac{510}{200 + 510} = 8.62\,\text{V}\). Como \(8.62\,\text{V} > 5.1\,\text{V}\), el Zener **sí regula** y fija \(V_o = \mathbf{5.1\,\text{V}}\).
- **Paso 2 · Corriente en la carga roja (\(R_L\)):** \(I_L = \frac{V_o}{R_L} = \frac{5.1}{510} = \mathbf{10\,\text{mA}}\).
- **Paso 3 · Corriente que entra al nodo azul desde \(R_s\):** \(I_s = \frac{V_i - V_o}{R_s} = \frac{12 - 5.1}{200} = \mathbf{34.5\,\text{mA}}\).
- **Paso 4 · Corriente por el Zener naranja (LKC en el nodo azul):** \(I_Z = I_s - I_L = 34.5\,\text{mA} - 10\,\text{mA} = \mathbf{24.5\,\text{mA}}\).
- **Comprobación:** \(I_Z = 24.5\,\text{mA} > 0\) (región de ruptura confirmada) y balance de corrientes en el nodo azul: entran \(34.5\,\text{mA}\), salen \(24.5 + 10.0 = 34.5\,\text{mA}\) ✓.

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Mínima resistencia de carga para regulación](/content/figures/circuitos/e6-ej4-zener-limite.svg)

En el circuito anterior (\(V_i = 12\,\text{V}, R_s = 200\,\Omega, V_Z = 5.1\,\text{V}\)), halla la mínima \(R_L\) antes de que el Zener deje de regular (\(I_Z = 0\)).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Fuente \(V_i = 12\,\text{V}\) (verde), resistencia serie \(R_s = 200\,\Omega\) (morado), diodo Zener \(V_Z = 5.1\,\text{V}\) (gris/naranja en el límite) y condición frontera \(I_Z = 0\,\text{A}\). **TE PIDEN:** La resistencia de carga mínima \(R_{L,\min}\) (rojo) que mantiene el circuito en regulación.
- **Regla aplicada y por qué (teoría):** Cuando \(R_L\) disminuye, la carga demanda más corriente \(I_L = V_Z/R_L\), robándole corriente al Zener porque \(I_s = (V_i - V_Z)/R_s\) es fija mientras regule. El punto crítico ocurre cuando \(I_Z = 0\): en ese instante el Zener actúa como circuito abierto pero el voltaje en el nodo de salida todavía vale exactamente \(V_Z\). Por tanto, el **divisor de voltaje** entre \(R_s\) y \(R_{L,\min}\) debe entregar justo \(V_Z\) (equivalente a \(V_{\text{th}} = V_Z\)).
- **Paso 1 · Lectura por colores en el límite (\(I_Z = 0\)):** Como el Zener ya no drena corriente (se dibuja discontinuo), toda la corriente \(I_s\) que pasa por \(R_s\) (morado) sigue hacia \(R_L\) (rojo): quedan en **divisor de voltaje** directo desde \(V_i\) (verde).
- **Paso 2 · Plantear el divisor de voltaje al límite:** \(V_o = V_i \frac{R_{L,\min}}{R_s + R_{L,\min}} = V_Z \implies 12\frac{R_{L,\min}}{200 + R_{L,\min}} = 5.1\).
- **Paso 3 · Despejar \(R_{L,\min}\):** Multiplicando en cruz: \(12 R_{L,\min} = 5.1(200 + R_{L,\min}) = 1020 + 5.1 R_{L,\min} \implies (12 - 5.1) R_{L,\min} = 1020 \implies 6.9 R_{L,\min} = 1020 \implies \mathbf{R_{L,\min} \approx 147.8\,\Omega}\).
- **Comprobación:** Con \(R_{L,\min} = 147.83\,\Omega\), la corriente de carga es \(I_L = \frac{5.1}{147.83} = 34.5\,\text{mA}\), que iguala exactamente a \(I_s = \frac{12 - 5.1}{200} = 34.5\,\text{mA}\), dando \(I_Z = I_s - I_L = 0\,\text{mA}\) ✓. Si \(R_L < 147.8\,\Omega\), \(V_o\) cae por debajo de \(5.1\,\text{V}\) y el Zener entra en corte.

</details>

#### Ejercicio 5 (Nivel 2 · Intermedio)

![Rectificador de media onda](/content/figures/circuitos/e6-ej5-media-onda.svg)

Una señal senoidal \(v_s(t) = 15\operatorname{sen}(120\pi t)\,\text{V}\) pasa por un diodo de silicio (\(0.7\,\text{V}\)) hacia \(R_L = 1\,\text{k}\Omega\). Halla el voltaje pico de salida \(V_{o,\text{pico}}\) y la corriente pico.

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Entrada senoidal \(v_s(t) = 15\operatorname{sen}(120\pi t)\,\text{V}\) (amplitud pico \(V_p = 15\,\text{V}\), verde), diodo de silicio \(V_\gamma = 0.7\,\text{V}\) (naranja) y carga \(R_L = 1\,\text{k}\Omega\) (rojo). **TE PIDEN:** El voltaje pico en la carga \(V_{o,\text{pico}}\) y la corriente pico \(I_{\text{pico}}\) (azul).
- **Regla aplicada y por qué (teoría):** En un rectificador de media onda, el diodo solo conduce durante el semiciclo positivo cuando \(v_s(t) > 0.7\,\text{V}\), comportándose como una caída fija de \(0.7\,\text{V}\) (LKV en la malla). En el semiciclo negativo queda en corte (\(i_D = 0, v_o = 0\)).
- **Paso 1 · Identificar el pico de entrada:** En \(v_s(t) = 15\operatorname{sen}(120\pi t)\), el valor máximo es \(V_{s,\text{pico}} = 15\,\text{V} > 0.7\,\text{V}\).
- **Paso 2 · Aplicar LKV en el instante pico:** \(V_{o,\text{pico}} = V_{s,\text{pico}} - V_\gamma = 15 - 0.7 = \mathbf{14.3\,\text{V}}\).
- **Paso 3 · Calcular la corriente pico en \(R_L\) (Ley de Ohm):** \(I_{\text{pico}} = \frac{V_{o,\text{pico}}}{R_L} = \frac{14.3\,\text{V}}{1000\,\Omega} = \mathbf{14.3\,\text{mA}}\).
- **Comprobación:** \(I_{\text{pico}} > 0\) confirma conducción en el pico positivo, y \(V_\gamma + I_{\text{pico}}R_L = 0.7 + 14.3 = 15.0\,\text{V}\) ✓.

</details>

#### Ejercicio 6 (Nivel 2 · Intermedio)

![Voltaje de rizado con filtro capacitivo](/content/figures/circuitos/e6-ej6-rizado.svg)

Un rectificador de onda completa (\(f_{\text{rizado}} = 120\,\text{Hz}\)) entrega \(I_L = 50\,\text{mA}\) con un capacitor de filtro \(C = 1000\,\mu\text{F}\). Estima el rizado pico a pico \(V_r \approx \frac{I_L}{f_{\text{riz}} C}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Rectificador de onda completa con frecuencia de rizado \(f_{\text{riz}} = 120\,\text{Hz}\) (verde), corriente de carga \(I_L = 50\,\text{mA}\) (rojo) y capacitor de filtro \(C = 1000\,\mu\text{F}\) (naranja). **TE PIDEN:** El voltaje de rizado pico a pico \(V_r\).
- **Regla aplicada y por qué (teoría):** Entre picos de la señal rectificada los diodos se apagan y el capacitor (naranja) sostiene la carga descargándose casi linealmente a corriente constante \(I_L\): \(\Delta Q = C\,V_r \approx I_L\,T_{\text{riz}} = \frac{I_L}{f_{\text{riz}}}\). En onda completa (a \(60\,\text{Hz}\) de red) hay 2 picos por ciclo, por eso \(f_{\text{riz}} = 120\,\text{Hz}\).
- **Paso 1 · Convertir a unidades base del SI:** \(I_L = 50\,\text{mA} = 50\times 10^{-3}\,\text{A}\), \(C = 1000\,\mu\text{F} = 1000\times 10^{-6}\,\text{F} = 10^{-3}\,\text{F}\).
- **Paso 2 · Evaluar la fórmula de descarga:** \(V_r \approx \frac{50\times 10^{-3}}{120 \cdot 10^{-3}} = \frac{0.05}{0.12} \approx \mathbf{0.417\,\text{V}_{\text{pp}}}\).
- **Comprobación:** Análisis dimensional: \(\frac{\text{A}}{\text{Hz}\cdot\text{F}} = \frac{\text{C/s}}{(1/\text{s})(\text{C/V})} = \text{V}\). Además, un rizado de \(0.417\,\text{V}_{\text{pp}}\) es pequeño frente a un bus DC típico (>10 V), lo que valida la aproximación lineal \(V_r \ll V_{\text{pico}}\) ✓.

</details>

#### Ejercicio 7 (Nivel 3 · Examen)

![LED con resistencia limitadora](/content/figures/circuitos/e6-ej7-led.svg)

Un LED azul (\(V_F = 3.2\,\text{V}\)) debe operar a \(15\,\text{mA}\) desde \(5\,\text{V}\). Halla la resistencia serie exacta y su potencia.

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Fuente DC \(V_i = 5\,\text{V}\) (verde), LED azul con caída directa \(V_F = 3.2\,\text{V}\) (naranja) y corriente deseada \(I = 15\,\text{mA}\) (azul). **TE PIDEN:** La resistencia limitadora exacta \(R\) (rojo) y la potencia \(P_R\) que disipa.
- **Regla aplicada y por qué (teoría):** Un LED no limita su propia corriente porque sobre \(V_F\) su corriente crece exponencialmente; la resistencia serie fija la pendiente de la recta de carga absorbiendo la diferencia \(V_i - V_F\). Se aplican **LKV** en la malla morada, **Ley de Ohm** y potencia disipada \(P_R = I^2 R\).
- **Paso 1 · Caída de voltaje que debe absorber \(R\):** \(V_R = V_i - V_F = 5 - 3.2 = 1.8\,\text{V}\).
- **Paso 2 · Calcular \(R\) (rojo):** \(R = \frac{V_R}{I} = \frac{1.8\,\text{V}}{0.015\,\text{A}} = \mathbf{120\,\Omega}\).
- **Paso 3 · Calcular la potencia en \(R\):** \(P_R = I^2 R = (0.015)^2 (120) = \mathbf{27\,\text{mW}}\).
- **Comprobación:** \(V_R + V_F = (0.015)(120) + 3.2 = 1.8 + 3.2 = 5.0\,\text{V}\) ✓, y \(P_R = V_R I = 1.8 \cdot 0.015 = 27\,\text{mW}\) ✓ (una resistencia estándar de \(1/4\,\text{W} = 250\,\text{mW}\) opera con holgura).

</details>

#### Ejercicio 8 (Nivel 3 · Examen)

![Rectificador con puente de diodos y filtro capacitivo](/content/figures/circuitos/ex19-8.svg)

En un rectificador en puente completo (conducen 2 diodos de \(0.7\,\text{V}\) en serie cada semiciclo), si el secundario entrega \(12\,\text{V}_{\text{rms}}\), halla el voltaje DC pico en el capacitor.

<details>
<summary>Ver solución paso a paso</summary>

- **Mapa de la pregunta — TE DAN:** Secundario AC de \(V_{\text{rms}} = 12\,\text{V}_{\text{rms}}\) y puente de 4 diodos de silicio donde conducen 2 diodos en serie por cada semiciclo (\(2 \times 0.7\,\text{V} = 1.4\,\text{V}\)). **TE PIDEN:** El voltaje DC pico \(V_{\text{pico}}\) al que se carga el capacitor de filtro.
- **Regla aplicada y por qué (teoría):** El capacitor se carga hasta el **valor pico** de la onda senoidal del secundario (no al valor eficaz \(V_{\text{rms}}\)), descontando las caídas directas de los dos diodos que están en serie con la trayectoria de corriente en ese semiciclo (LKV).
- **Paso 1 · Convertir \(V_{\text{rms}}\) a voltaje pico del secundario:** \(V_{s,\text{pico}} = V_{\text{rms}}\sqrt{2} = 12\sqrt{2} \approx 16.97\,\text{V}\).
- **Paso 2 · Restar la caída de los 2 diodos en serie (LKV):** \(V_{\text{pico}} = V_{s,\text{pico}} - 2(0.7\,\text{V}) = 16.97 - 1.4 = \mathbf{15.57\,\text{V}}\).
- **Comprobación:** \(V_{\text{pico}} + 1.4\,\text{V} = 15.57 + 1.40 = 16.97\,\text{V} \implies V_{\text{rms}} = 16.97/\sqrt{2} = 12.0\,\text{V}_{\text{rms}}\) ✓.

</details>

#### Práctica guiada (predice antes de desplegar)
Predice si un Zener de \(5.1\,\text{V}\) regula cuando el divisor sin él entrega solo \(4.0\,\text{V}\).

<details>
<summary>Comprobar predicción</summary>

No regula: queda en corte (necesita \(V_{\text{th}} > V_Z\)).

</details>

#### Detecta el error
Un compañero conectó el cátodo del Zener a tierra y el ánodo a \(+V_o\) esperando \(5.1\,\text{V}\). Explica que así queda en directa (\(0.7\,\text{V}\)).

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(V_o = V_Z,\; I_Z = I_s - I_L\) | Regulador Zener | Tema 2 |

## Bibliografía
- Boylestad, R. *Electrónica: teoría de circuitos y dispositivos electrónicos*, Pearson, Caps. 1–2.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: e1m6-led
pregunta: Un LED (caída \(2\ \text{V}\)) con resistencia de \(220\ \Omega\) desde \(5\ \text{V}\). Corriente \((5-2)/220\)?
respuesta: 13.6
unidad: mA
tolerancia: 3%
pista: \((V-V_{LED})/R\).
solucion: \((5-2)/220=0{,}0136\ \text{A}=13{,}6\ \text{mA}\).
```

```practica
id: e1m6-si
pregunta: Un diodo de silicio en conducción cae aproximadamente…
opciones:
- [x] 0,7 V
- 0 V
- 5 V
- 12 V
pista: Valor típico del Si.
solucion: En directa, un diodo de Si cae ~0,7 V.
```
