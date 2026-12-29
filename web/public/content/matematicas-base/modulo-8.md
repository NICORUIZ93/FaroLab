# Módulo 8: Identidades trigonométricas

Las identidades son igualdades que se cumplen para **cualquier** ángulo. No son una lista para memorizar: casi todas salen de la fórmula de Euler del Capítulo 7 en dos líneas. Sirven para simplificar expresiones, y en ingeniería explican dos hechos que hasta ahora usaste sin demostrar: por qué el valor eficaz es el pico entre \(\sqrt{2}\) y por qué la potencia en alterna lleva un \(\cos\theta\). Cierra con el **Taller 8**: demostrar esas dos fórmulas y sumar senoides de la misma frecuencia.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 9, sección 9.4 (PDF 430–439).

**Vienes de:** [Módulo 7: Trigonometría, senoides y complejos en forma polar](/curso/matematicas-base/7).

**Sigues con:** [Módulo 9: Geometría analítica: distancias, rectas y cónicas](/curso/matematicas-base/9).

## Aprende construyendo

### Tema 1: La identidad pitagórica y sus variantes · Fundamentos · 30 min

#### Explicación

> 📖 Zill & Dewar 9.4 (PDF 430–432). Estudia el **Ejemplo 9.4.1** (reescribir un radical con la identidad pitagórica).

**Para qué sirve:** convertir senos en cosenos (y viceversa) cuando una expresión mezcla ambos. Es el primer paso de casi toda simplificación.

**De dónde sale.** En el círculo unitario, el punto \((\cos\theta, \operatorname{sen}\theta)\) está a distancia 1 del origen. Por Pitágoras:

\[
\boxed{\operatorname{sen}^2\theta + \cos^2\theta = 1}
\]

**Variantes**, dividiendo toda la identidad entre \(\cos^2\theta\) o entre \(\operatorname{sen}^2\theta\):

\[
\tan^2\theta + 1 = \sec^2\theta, \qquad 1 + \cot^2\theta = \csc^2\theta
\]

donde \(\sec\theta = \frac{1}{\cos\theta}\), \(\csc\theta = \frac{1}{\operatorname{sen}\theta}\) y \(\cot\theta = \frac{1}{\tan\theta}\).

![Círculo unitario mostrando el triángulo rectángulo (cos θ, sen θ, 1) del que nacen las tres identidades pitagóricas](/content/figures/math-editorial/mb-m8-identidad-pitagorica.svg)

#### Ejemplos

**Ejemplo resuelto.** Si \(\operatorname{sen}\theta = 0{,}6\) y \(\theta\) está en el primer cuadrante, halla \(\cos\theta\) y \(\tan\theta\).

1. \(\cos^2\theta = 1 - 0{,}36 = 0{,}64 \Rightarrow \cos\theta = 0{,}8\) (positivo en el primer cuadrante).
2. \(\tan\theta = \frac{0{,}6}{0{,}8} = 0{,}75\).

Es el triángulo 3-4-5 escalado: \(\frac{3}{5}\), \(\frac{4}{5}\) y \(\frac{3}{4}\).

> **Error común:** escribir \(\operatorname{sen}^2\theta\) como \(\operatorname{sen}(\theta^2)\). La notación \(\operatorname{sen}^2\theta\) significa \((\operatorname{sen}\theta)^2\).

#### Comprueba que funciona

Simplifica \(\operatorname{sen}^4 x - \cos^4 x\).

<details>
<summary>Ver solución</summary>

Es una diferencia de cuadrados: \((\operatorname{sen}^2 x + \cos^2 x)(\operatorname{sen}^2 x - \cos^2 x) = 1\cdot(\operatorname{sen}^2 x - \cos^2 x) = \operatorname{sen}^2 x - \cos^2 x\). (En el Tema 3 verás que esto es \(-\cos 2x\)).

</details>

### Tema 2: Seno y coseno de una suma, deducidos con Euler · Aplicación · 45 min

#### Explicación

> 📖 Zill & Dewar 9.4 (PDF 432–435). Estudia los **Ejemplos 9.4.2–9.4.4** (seno, coseno y tangente de una suma). El libro las deduce con geometría; aquí con Euler: compara los dos caminos.

**Para qué sirve:** desarrollar \(\operatorname{sen}(\omega t + \varphi)\) en una parte con seno y otra con coseno. Lo harás constantemente en alterna y en Cálculo (es el paso clave para derivar el seno).

**La deducción.** Por las leyes de exponentes, \(e^{j(a + b)} = e^{ja}\,e^{jb}\). Escribe cada lado con la fórmula de Euler:

\[
\cos(a + b) + j\operatorname{sen}(a + b) = (\cos a + j\operatorname{sen}a)(\cos b + j\operatorname{sen}b)
\]

Multiplica el lado derecho (recuerda \(j^2 = -1\)):

\[
= (\cos a\cos b - \operatorname{sen}a\operatorname{sen}b) + j(\operatorname{sen}a\cos b + \cos a\operatorname{sen}b)
\]

Dos complejos son iguales si sus partes reales e imaginarias lo son. Igualando:

\[
\boxed{\begin{aligned}
\operatorname{sen}(a \pm b) &= \operatorname{sen}a\cos b \pm \cos a\operatorname{sen}b \\
\cos(a \pm b) &= \cos a\cos b \mp \operatorname{sen}a\operatorname{sen}b
\end{aligned}}
\]

(La versión con resta sale cambiando \(b\) por \(-b\), usando que \(\cos(-b) = \cos b\) y \(\operatorname{sen}(-b) = -\operatorname{sen}b\)). Si olvidas una fórmula, puedes deducirla otra vez en un minuto.

![Deducción de cos(α+β) y sen(α+β) multiplicando rotaciones unitarias e^(iα)·e^(iβ) = e^(i(α+β)) en el círculo unitario](/content/figures/math-editorial/mb-m8-suma-angulos-euler.svg)

#### Ejemplos

**Ejemplo resuelto.** Valor exacto de \(\cos 15°\).

1. \(15° = 45° - 30°\).
2. \(\cos(45° - 30°) = \cos 45°\cos 30° + \operatorname{sen}45°\operatorname{sen}30°\).
3. \(= \frac{\sqrt{2}}{2}\cdot\frac{\sqrt{3}}{2} + \frac{\sqrt{2}}{2}\cdot\frac{1}{2} = \frac{\sqrt{6} + \sqrt{2}}{4} \approx 0{,}9659\).

**Comprobación con calculadora:** \(\cos 15° \approx 0{,}9659\). ✓

> **Error común:** \(\operatorname{sen}(a + b) = \operatorname{sen}a + \operatorname{sen}b\). Pruébalo con \(a = b = 90°\): \(\operatorname{sen}180° = 0\), pero \(1 + 1 = 2\).

#### Comprueba que funciona

Calcula \(\operatorname{sen}75°\) exacto.

<details>
<summary>Ver solución</summary>

\(\operatorname{sen}(45° + 30°) = \frac{\sqrt{2}}{2}\cdot\frac{\sqrt{3}}{2} + \frac{\sqrt{2}}{2}\cdot\frac{1}{2} = \frac{\sqrt{6} + \sqrt{2}}{4} \approx 0{,}9659\). Es igual a \(\cos 15°\) porque \(75° + 15° = 90°\).

</details>

### Tema 3: Ángulo doble y reducción de potencias · Aplicación · 40 min

#### Explicación

> 📖 Zill & Dewar 9.4 (PDF 435–437). Estudia los **Ejemplos 9.4.5** (ángulo doble) y **9.4.6** (mitad de ángulo).

**Para qué sirve:** las fórmulas de reducción convierten un \(\operatorname{sen}^2\) en algo sin cuadrado. Es exactamente lo que necesitas para calcular el valor eficaz de una señal y para integrar \(\operatorname{sen}^2\) en Cálculo.

**Ángulo doble:** haz \(b = a\) en las fórmulas del Tema 2:

\[
\operatorname{sen}2a = 2\operatorname{sen}a\cos a, \qquad \cos 2a = \cos^2 a - \operatorname{sen}^2 a
\]

Usando la pitagórica, \(\cos 2a\) tiene otras dos formas: \(1 - 2\operatorname{sen}^2 a\) y \(2\cos^2 a - 1\).

**Reducción de potencias:** despeja el cuadrado de esas formas:

\[
\boxed{\operatorname{sen}^2 a = \frac{1 - \cos 2a}{2}, \qquad \cos^2 a = \frac{1 + \cos 2a}{2}}
\]

**Lo que dice en palabras:** \(\operatorname{sen}^2\) es una constante \(\frac{1}{2}\) más una oscilación al **doble** de frecuencia. Como la oscilación promedia cero en un periodo, **el promedio de \(\operatorname{sen}^2\) es \(\frac{1}{2}\)**. Guárdalo: es la clave del Taller 8.

![Gráfica de cos²(t) = ½ + ½ cos(2t) mostrando cómo elevar al cuadrado duplica la frecuencia y agrega una componente continua de ½](/content/figures/math-editorial/mb-m8-angulo-doble-potencia.svg)

#### Ejemplos

**Ejemplo.** Comprueba \(\operatorname{sen}2a = 2\operatorname{sen}a\cos a\) con \(a = 30°\): izquierda \(\operatorname{sen}60° \approx 0{,}866\); derecha \(2(0{,}5)(0{,}866) = 0{,}866\). ✓

> **Error común:** \(\operatorname{sen}2a = 2\operatorname{sen}a\). Con \(a = 90°\): \(\operatorname{sen}180° = 0\), pero \(2\operatorname{sen}90° = 2\).

#### Comprueba que funciona

Escribe \(\cos^2 x\) sin cuadrados y di su valor promedio.

<details>
<summary>Ver solución</summary>

\(\cos^2 x = \frac{1}{2} + \frac{1}{2}\cos 2x\). Promedio: \(\frac{1}{2}\) (el término \(\cos 2x\) promedia cero).

</details>

### Tema 4: Suma de senoides de la misma frecuencia · Aplicación · 40 min

#### Explicación

> 📖 Zill & Dewar 10.5 (PDF 479–481). Estudia los **Ejemplos 10.5.1–10.5.2** (sumar un seno y un coseno en una sola senoide).

**Para qué sirve:** en un circuito, sumar dos tensiones alternas de la misma frecuencia pero distinta fase da **otra senoide** de esa frecuencia. Saber hallar su amplitud y su fase es sumar fasores, y es la base de Circuitos II.

**El resultado:** toda combinación \(A\operatorname{sen}\omega t + B\cos\omega t\) es una sola senoide:

\[
\boxed{A\operatorname{sen}\omega t + B\cos\omega t = R\operatorname{sen}(\omega t + \varphi), \qquad R = \sqrt{A^2 + B^2},\quad \tan\varphi = \frac{B}{A}}
\]

**Por qué:** desarrolla el lado derecho con el Tema 2: \(R\operatorname{sen}\omega t\cos\varphi + R\cos\omega t\operatorname{sen}\varphi\). Para que coincida con el izquierdo, \(R\cos\varphi = A\) y \(R\operatorname{sen}\varphi = B\). Eso es pasar el complejo \(A + jB\) a polar: \(R\) es el módulo y \(\varphi\) el ángulo (Capítulo 7, con cuidado del cuadrante).

![Suma de dos senoides de igual frecuencia A cos(ωt) + B sen(ωt) = R cos(ωt - φ) mediante suma de vectores ortogonales](/content/figures/math-editorial/mb-m8-suma-senoides-fasor.svg)

#### Ejemplos

**Ejemplo resuelto.** \(3\operatorname{sen}\omega t + 4\cos\omega t\).

1. \(R = \sqrt{9 + 16} = 5\).
2. \(\varphi = \arctan\frac{4}{3} \approx 53{,}13°\) (\(A\) y \(B\) positivos: primer cuadrante).
3. Resultado: \(5\operatorname{sen}(\omega t + 53{,}13°)\).

**Comprobación en \(t = 0\):** izquierda \(3\cdot 0 + 4\cdot 1 = 4\); derecha \(5\operatorname{sen}53{,}13° \approx 4\). ✓

> **Error común:** sumar amplitudes, \(3 + 4 = 7\). Dos senoides desfasadas no alcanzan sus picos a la vez; la amplitud real (5) es menor que la suma.

#### Comprueba que funciona

Escribe \(\operatorname{sen}\omega t - \cos\omega t\) como una sola senoide.

<details>
<summary>Ver solución</summary>

\(R = \sqrt{1 + 1} = \sqrt{2}\). \(A = 1\), \(B = -1\): cuarto cuadrante, \(\varphi = -45°\). Resultado: \(\sqrt{2}\operatorname{sen}(\omega t - 45°)\).

</details>

## Taller 8: Por qué el valor eficaz y la potencia en alterna son como son

> **Qué vas a resolver:** en los capítulos anteriores usaste \(V_{\text{rms}} = \frac{V_p}{\sqrt{2}}\) y \(P = V_{\text{rms}}I_{\text{rms}}\cos\theta\) como datos. Ahora vas a **demostrarlas** solo con identidades, y después a sumar dos señales y a ver qué produce un mezclador de radio.
> **Tiempo:** 60 min · **Material:** cuaderno. Todos los resultados fueron verificados con álgebra simbólica.

[Laboratorio interactivo: suma de senoides y potencia instantánea (Pestaña 9)](/visuals/temas/ingenieria/matematicas-base-lab.html#identidades)

### Paso 0. Qué es el valor eficaz

El valor eficaz (rms, *root mean square*) es, literalmente, la **raíz** del **promedio** del **cuadrado** de la señal. Se define así porque la potencia en una resistencia es \(\frac{v^2}{R}\): el promedio de \(v^2\) es lo que calienta.

### Paso 1. Demuestra que \(V_{\text{rms}} = \frac{V_p}{\sqrt{2}}\)

Para \(v(t) = V_p\operatorname{sen}\omega t\):

1. Eleva al cuadrado: \(v^2 = V_p^2\operatorname{sen}^2\omega t\).
2. Reduce la potencia (Tema 3): \(v^2 = V_p^2\cdot\dfrac{1 - \cos 2\omega t}{2} = \dfrac{V_p^2}{2} - \dfrac{V_p^2}{2}\cos 2\omega t\).
3. Promedia en un periodo: el término con coseno promedia **cero**, así que \(\overline{v^2} = \dfrac{V_p^2}{2}\).
4. Saca raíz: \(V_{\text{rms}} = \sqrt{\dfrac{V_p^2}{2}} = \boxed{\dfrac{V_p}{\sqrt{2}}}\).

Ya no es una fórmula del libro: la demostraste. Y explica por qué es \(\sqrt{2}\) y no 2: el promedio que importa es el del **cuadrado**.

### Paso 2. La potencia instantánea

Una carga recibe \(v(t) = V_p\operatorname{sen}\omega t\) y toma \(i(t) = I_p\operatorname{sen}(\omega t - \theta)\) (retrasada \(\theta\), como en el Taller 7). La potencia en cada instante es el producto:

\[
p(t) = V_pI_p\operatorname{sen}\omega t\operatorname{sen}(\omega t - \theta)
\]

Usa la identidad de producto a suma, que sale de restar las fórmulas de \(\cos(a - b)\) y \(\cos(a + b)\) del Tema 2:

\[
\operatorname{sen}a\operatorname{sen}b = \frac{\cos(a - b) - \cos(a + b)}{2}
\]

Con \(a = \omega t\) y \(b = \omega t - \theta\): \(a - b = \theta\) y \(a + b = 2\omega t - \theta\).

\[
p(t) = \frac{V_pI_p}{2}\Big[\cos\theta - \cos(2\omega t - \theta)\Big]
\]

### Paso 3. Promedia y obtén la fórmula de la potencia

1. El término \(\cos(2\omega t - \theta)\) oscila y promedia cero.
2. Queda \(P = \dfrac{V_pI_p}{2}\cos\theta\).
3. Como \(\dfrac{V_p}{\sqrt{2}} = V_{\text{rms}}\) e \(\dfrac{I_p}{\sqrt{2}} = I_{\text{rms}}\), y \(\dfrac{1}{2} = \dfrac{1}{\sqrt{2}}\cdot\dfrac{1}{\sqrt{2}}\):

\[
\boxed{P = V_{\text{rms}}\,I_{\text{rms}}\cos\theta}
\]

**Comprobación con el Taller 7:** \(120\cdot 24\cdot\cos 53{,}13° = 1728\ \text{W}\). ✓ Ahora sabes de dónde sale el factor de potencia: es el término **constante** que sobrevive al promediar.

### Paso 4. Suma dos tensiones desfasadas

Dos fuentes en serie: \(v_1 = 3\operatorname{sen}\omega t\) y \(v_2 = 4\cos\omega t\) (es decir, \(4\operatorname{sen}(\omega t + 90°)\)). Por el Tema 4:

\[
v_1 + v_2 = 5\operatorname{sen}(\omega t + 53{,}13°)\ \text{V}
\]

El voltímetro de alterna marcaría el eficaz de la suma, \(\frac{5}{\sqrt{2}} \approx 3{,}54\ \text{V}\), no \(\frac{3 + 4}{\sqrt{2}} \approx 4{,}95\ \text{V}\).

### Paso 5. Un mezclador de radio

Un circuito multiplica una señal de \(1000\ \text{Hz}\) por otra de \(1100\ \text{Hz}\). ¿Qué frecuencias salen? Con la misma identidad del Paso 2:

\[
\operatorname{sen}(2\pi\,1000\,t)\operatorname{sen}(2\pi\,1100\,t) = \frac{1}{2}\Big[\cos(2\pi\,100\,t) - \cos(2\pi\,2100\,t)\Big]
\]

Salen la **diferencia** (100 Hz) y la **suma** (2100 Hz). Así funciona la sintonía de una radio: traslada la emisora a una frecuencia fija que el receptor sabe procesar.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| Te da \(V_{\text{rms}} = \frac{V_p}{2}\) | Promediaste \(v\), no \(v^2\), o olvidaste la raíz | Eleva al cuadrado, promedia y **después** saca raíz. |
| En el Paso 2 te sale \(\cos(2\omega t)\) sin \(\theta\) | Sumaste mal \(a + b\) | \(\omega t + (\omega t - \theta) = 2\omega t - \theta\). |
| La potencia promedio te da 0 | Promediaste también el \(\cos\theta\) | \(\theta\) es fijo: \(\cos\theta\) es una constante y su promedio es ella misma. |
| \(\varphi = 36{,}87°\) en el Paso 4 | Usaste \(\arctan\frac{A}{B}\) | Es \(\arctan\frac{B}{A}\): coeficiente del coseno sobre el del seno. |

### Retos para afianzar

1. Calcula el valor eficaz de \(v(t) = 2 + 3\operatorname{sen}\omega t\) (una continua más una alterna). Pista: eleva al cuadrado y promedia término a término; el doble producto promedia cero.
2. Demuestra que si \(\theta = 90°\) (una bobina pura) la potencia promedio es cero, y explica qué pasa con la energía.
3. Escribe \(5\operatorname{sen}(\omega t + 30°)\) en la forma \(A\operatorname{sen}\omega t + B\cos\omega t\).

<details>
<summary>Ver las respuestas</summary>

1. El cuadrado es \(4+12\operatorname{sen}\omega t+9\operatorname{sen}^2\omega t\). Los promedios son \(4\), \(0\) y \(4{,}5\). \(V_{rms} = \sqrt{8{,}5} = 2{,}92\) V. No es \(2+2{,}12\): los valores eficaces no se suman directamente.
2. \(P = VI\cos90^\circ = 0\). La bobina guarda energía durante un cuarto de ciclo y la devuelve en el siguiente. Hay corriente en el cable, pero no se gasta energía.
3. \(5\operatorname{sen}(\omega t+30^\circ) = 5\cos30^\circ\operatorname{sen}\omega t+5\operatorname{sen}30^\circ\cos\omega t\): \(A = 4{,}33\) y \(B = 2{,}5\). Comprueba: \(\sqrt{4{,}33^2+2{,}5^2} = 5\).

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Si \(\cos\theta = 0{,}8\) y \(\theta\) está en el cuarto cuadrante, halla \(\operatorname{sen}\theta\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(\operatorname{sen}^2\theta = 1 - 0{,}64 = 0{,}36\), así que \(\operatorname{sen}\theta = \pm 0{,}6\).
2. En el cuarto cuadrante el seno es negativo: \(\mathbf{\operatorname{sen}\theta = -0{,}6}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Comprueba \(\cos 2a = 1 - 2\operatorname{sen}^2 a\) con \(a = 30°\).

<details>
<summary>Ver solución paso a paso</summary>

1. Izquierda: \(\cos 60° = 0{,}5\).
2. Derecha: \(1 - 2(0{,}5)^2 = 1 - 0{,}5 = 0{,}5\). ✓

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Desarrolla \(\cos(\omega t + 60°)\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(\cos\omega t\cos 60° - \operatorname{sen}\omega t\operatorname{sen}60°\).
2. \(\mathbf{0{,}5\cos\omega t - 0{,}866\operatorname{sen}\omega t}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Escribe \(6\operatorname{sen}\omega t + 8\cos\omega t\) como una sola senoide.

<details>
<summary>Ver solución paso a paso</summary>

1. \(R = \sqrt{36 + 64} = 10\).
2. \(\varphi = \arctan\frac{8}{6} \approx 53{,}13°\).
3. \(\mathbf{10\operatorname{sen}(\omega t + 53{,}13°)}\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Demuestra que \(\dfrac{\operatorname{sen}2x}{1 + \cos 2x} = \tan x\).

<details>
<summary>Ver solución paso a paso</summary>

1. Numerador: \(2\operatorname{sen}x\cos x\).
2. Denominador: \(1 + (2\cos^2 x - 1) = 2\cos^2 x\).
3. \(\dfrac{2\operatorname{sen}x\cos x}{2\cos^2 x} = \dfrac{\operatorname{sen}x}{\cos x} = \tan x\). ∎ Elegir la forma de \(\cos 2x\) que cancela el 1 es la clave.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «\(\operatorname{sen}^2 x = \frac{1 - \cos x}{2}\)».

<details>
<summary>Ver solución paso a paso</summary>

1. Falta el doble ángulo: es \(\frac{1 - \cos 2x}{2}\).
2. Compruébalo con \(x = 90°\): \(\operatorname{sen}^2 90° = 1\); la fórmula correcta da \(\frac{1 - \cos 180°}{2} = \frac{1 + 1}{2} = 1\) ✓, la incorrecta \(\frac{1 - 0}{2} = 0{,}5\) ✗.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 9.4 Identidades especiales | 438 | 1–8 pitagórica · 9–30 suma y diferencia · 31–40 ángulo doble · 41–54 mitad de ángulo | 1–7, 9–29, 31–39 y 41–47 impares | 749 |
| 10.5 Movimiento armónico simple | 483 | 1–6 sumar seno y coseno | 1–5 impares | 751 |

## Autoevaluación del capítulo

```practica
id: pitag
pregunta: ¿Cuánto vale \(\sin^2\theta+\cos^2\theta\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: Identidad pitagórica fundamental.
solucion: Siempre vale 1.
paso: Siempre vale 1.
paso: Resultado comprobado: 1.
```

```practica
id: doble
pregunta: Calcula \(\sin(2\cdot30^\circ)=\sin 60^\circ\).
respuesta: 0.866
unidad: 
tolerancia: 1%
pista: \(\sin60^\circ=\sqrt3/2\).
solucion: \(\approx0{,}866\).
paso: \(\approx0{,}866\).
paso: Resultado comprobado: 0.866.
```
