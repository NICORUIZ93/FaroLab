# Módulo 1: Potencias, raíces y notación científica

En ingeniería los números son o muy grandes (frecuencias de GHz) o muy pequeños (capacitores de nF). En este capítulo aprendes a operarlos sin perderte en ceros: leyes de exponentes, raíces como potencias y prefijos del Sistema Internacional. Cierra con el **Taller 1**: calcular la corriente de un LED, la energía de un condensador y la frecuencia de resonancia de un circuito, todo a mano.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 2, secciones 2.3 a 2.5 (PDF 80–98).

**Vienes de:** [Módulo 0: Números con signo y fracciones](/curso/matematicas-base/0).

**Sigues con:** [Módulo 2: Expresiones algebraicas, productos notables y factorización](/curso/matematicas-base/2).

## Aprende construyendo

### Tema 1: Potencias enteras y leyes de exponentes · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 2.3 (PDF 80–86). Estudia los **Ejemplos 2.3.1–2.3.4** (leyes de los exponentes).

**Para qué sirve:** la potencia disipada en una resistencia es \(P = I^2 R\); la energía de un condensador, \(\frac{1}{2}CV^2\). Además, toda la notación científica se basa en potencias de 10.

**Qué es una potencia.** \(a^n\) significa multiplicar \(a\) por sí mismo \(n\) veces: \(2^3 = 2\cdot 2\cdot 2 = 8\). La \(a\) es la **base** y la \(n\) el **exponente**.

**Las leyes, deducidas (no memorizadas).** Todas salen de contar factores:

| Ley | Por qué | Ejemplo |
|---|---|---|
| \(a^m \cdot a^n = a^{m+n}\) | \(m\) factores más \(n\) factores | \(2^3\cdot 2^4 = 2^7 = 128\) |
| \(\dfrac{a^m}{a^n} = a^{m-n}\) | se cancelan \(n\) factores de arriba y abajo | \(\dfrac{10^5}{10^2} = 10^3\) |
| \((a^m)^n = a^{m\cdot n}\) | \(n\) grupos de \(m\) factores | \((2^3)^2 = 2^6 = 64\) |
| \((ab)^n = a^n b^n\) | reordenas los factores | \((2x)^3 = 8x^3\) |

**¿Por qué \(a^0 = 1\)?** Aplica la ley del cociente a algo dividido entre sí mismo: \(\dfrac{a^3}{a^3} = a^{3-3} = a^0\). Pero cualquier número (distinto de 0) dividido entre sí mismo es 1. Por tanto, \(a^0 = 1\). No es una regla inventada: es la única opción coherente.

**¿Por qué \(a^{-n} = \dfrac{1}{a^n}\)?** Con la misma ley: \(\dfrac{a^2}{a^5} = a^{2-5} = a^{-3}\). Contando factores, \(\dfrac{a\cdot a}{a\cdot a\cdot a\cdot a\cdot a} = \dfrac{1}{a^3}\). Así que \(2^{-3} = \dfrac{1}{8} = 0{,}125\). Un exponente negativo **no hace negativo al número**: lo pasa al denominador.

![Mapa de las seis leyes de los exponentes enteros: producto, cociente, potencia de potencia, exponente cero y negativo](/content/figures/math-editorial/mb-m1-leyes-exponentes.svg)

#### Ejemplos

**Ejemplo resuelto.** Simplifica \(\dfrac{(x^2)^3 \cdot x^{-1}}{x^4}\).

1. \((x^2)^3 = x^6\).
2. \(x^6\cdot x^{-1} = x^{5}\).
3. \(\dfrac{x^5}{x^4} = x^{1} = \mathbf{x}\).

> **Error común:** \(2^3\cdot 2^4 = 4^7\) o \(= 2^{12}\). Al multiplicar potencias de **igual base**, la base se mantiene y los exponentes se **suman**.

#### Comprueba que funciona

Simplifica \(\dfrac{10^{-2}\cdot 10^{5}}{10^{-4}}\).

<details>
<summary>Ver solución</summary>

Numerador: \(10^{-2+5} = 10^{3}\). Cociente: \(10^{3-(-4)} = 10^{7}\). Restar un exponente negativo suma.

</details>

### Tema 2: Raíces como exponentes fraccionarios · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 2.4 y 2.5 (PDF 87–98). Estudia los **Ejemplos 2.4.2–2.4.6** (simplificar y racionalizar) y **2.5.1–2.5.6** (exponentes racionales).

**Para qué sirve:** la frecuencia de resonancia \(f = \dfrac{1}{2\pi\sqrt{LC}}\), el valor eficaz de una señal (\(V_{\text{rms}} = \frac{V_p}{\sqrt{2}}\)) y el módulo de un número complejo usan raíces.

**Qué es una raíz.** \(\sqrt[n]{a}\) es el número que elevado a la \(n\) da \(a\): \(\sqrt[3]{8} = 2\) porque \(2^3 = 8\).

**Por qué \(\sqrt{a} = a^{1/2}\).** Busca el exponente \(p\) que cumpla \((a^p)^2 = a\). Por la ley de potencia de potencia, \(a^{2p} = a^1\), así que \(2p = 1\) y \(p = \frac{1}{2}\). En general:

\[
\boxed{\sqrt[n]{a} = a^{1/n}, \qquad \sqrt[n]{a^m} = a^{m/n}}
\]

Esto convierte **toda** raíz en una potencia, y entonces sirven las mismas leyes del Tema 1.

![Equivalencia entre radicales y exponentes fraccionarios a^(m/n) = (ⁿ√a)^m y proceso de racionalización](/content/figures/math-editorial/mb-m1-raices-exponentes-fraccionarios.svg)

#### Ejemplos

**Ejemplos.**

\[
8^{2/3} = \left(\sqrt[3]{8}\right)^2 = 2^2 = 4, \qquad 16^{3/4} = \left(\sqrt[4]{16}\right)^3 = 2^3 = 8, \qquad 27^{-1/3} = \frac{1}{\sqrt[3]{27}} = \frac{1}{3}
\]

Consejo: saca primero la raíz (número pequeño) y después eleva.

**Simplificar raíces.** Busca un factor que sea cuadrado perfecto: \(\sqrt{50} = \sqrt{25\cdot 2} = \sqrt{25}\sqrt{2} = 5\sqrt{2} \approx 7{,}07\).

**Racionalizar.** Quitar la raíz del denominador multiplicando por 1 escrito de forma conveniente:

\[
\frac{1}{\sqrt{2}} = \frac{1}{\sqrt{2}}\cdot\frac{\sqrt{2}}{\sqrt{2}} = \frac{\sqrt{2}}{2} \approx 0{,}707
\]

Ese \(0{,}707\) aparecerá muchísimo: es el factor entre el pico y el valor eficaz de una senoide, y el punto de \(-3\ \text{dB}\) de un filtro.

> **Error común:** \(\sqrt{a + b} = \sqrt{a} + \sqrt{b}\). Falso: \(\sqrt{9 + 16} = \sqrt{25} = 5\), pero \(\sqrt{9} + \sqrt{16} = 7\). La raíz se reparte en **productos**, no en sumas.

#### Comprueba que funciona

Calcula \(4^{3/2}\) y \(\sqrt{72}\) simplificada.

<details>
<summary>Ver solución</summary>

\(4^{3/2} = (\sqrt{4})^3 = 2^3 = \mathbf{8}\). \(\sqrt{72} = \sqrt{36\cdot 2} = \mathbf{6\sqrt{2}}\).

</details>

### Tema 3: Notación científica y prefijos SI · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 2.3 (PDF 84–85). Estudia los **Ejemplos 2.3.5** (notación científica) y **2.3.6** (un año luz). Los prefijos SI no están en el libro: apréndelos aquí.

**Para qué sirve:** una resistencia de \(4{,}7\ \text{k}\Omega\), un condensador de \(47\ \mu\text{F}\), una corriente de \(1{,}5\ \text{mA}\). Si no conviertes bien los prefijos, el resultado sale 1000 o un millón de veces equivocado.

**Notación científica:** un número entre 1 y 10, por una potencia de 10: \(0{,}00047 = 4{,}7\times 10^{-4}\). El exponente dice cuántos lugares se movió la coma (negativo = el número es pequeño).

**Prefijos que usarás todo el tiempo:**

| Prefijo | Símbolo | Factor | Ejemplo |
|---|---|---|---|
| giga | G | \(10^{9}\) | 2,4 GHz (Wi-Fi) |
| mega | M | \(10^{6}\) | 1 MΩ |
| kilo | k | \(10^{3}\) | 4,7 kΩ |
| mili | m | \(10^{-3}\) | 20 mA |
| micro | µ | \(10^{-6}\) | 47 µF |
| nano | n | \(10^{-9}\) | 100 nF |
| pico | p | \(10^{-12}\) | 22 pF |

Van de 1000 en 1000: cada salto entre filas multiplica o divide por \(10^3\).

**Cómo operar.** Separa la parte numérica de las potencias de 10 y usa las leyes del Tema 1:

\[
(3{,}2\times 10^{-3})(5\times 10^{6}) = (3{,}2\cdot 5)\times 10^{-3+6} = 16\times 10^{3} = \mathbf{1{,}6\times 10^{4}}
\]

\[
\frac{6\times 10^{8}}{3\times 10^{-4}} = 2\times 10^{8-(-4)} = \mathbf{2\times 10^{12}}
\]

**Raíz de una potencia de 10:** busca que el exponente sea par. \(\sqrt{9\times 10^{-8}} = \sqrt{9}\times 10^{-4} = 3\times 10^{-4}\).

![Escalera de prefijos del Sistema Internacional desde pico (10^-12) hasta giga (10^9) en saltos de tres potencias de diez](/content/figures/math-editorial/mb-m1-escala-prefijos-si.svg)

#### Ejemplos

> **Error común:** confundir \(\text{m}\) (mili, \(10^{-3}\)) con \(\text{M}\) (mega, \(10^{6}\)): son nueve órdenes de magnitud. Y escribir \(47\ \mu\text{F} = 47\times 10^{-3}\ \text{F}\): micro es \(10^{-6}\).

#### Comprueba que funciona

Expresa \(0{,}0000022\ \text{F}\) con el prefijo adecuado, y calcula \((4\times 10^{-6})^2\).

<details>
<summary>Ver solución</summary>

\(0{,}0000022 = 2{,}2\times 10^{-6}\ \text{F} = \mathbf{2{,}2\ \mu F}\). \((4\times 10^{-6})^2 = 16\times 10^{-12} = \mathbf{1{,}6\times 10^{-11}}\) (el exponente se multiplica por 2).

</details>

## Taller 1: Corriente de un LED, energía de un condensador y resonancia

> **Qué vas a resolver:** seis cálculos de un circuito real con valores comerciales, convirtiendo prefijos y operando potencias y raíces. Cada fórmula física se te da; tu trabajo es la aritmética con potencias de 10.
> **Tiempo:** 45–60 min · **Material:** cuaderno; calculadora científica solo para el último dígito. Todos los resultados fueron verificados.

[Laboratorio interactivo: prefijos SI y potencias de 10 (Pestaña 2)](/visuals/temas/ingenieria/matematicas-base-lab.html#prefijos)

### Paso 0. Pasa todo a unidades base

Antes de usar cualquier fórmula, convierte los prefijos a potencias de 10. Es el paso que más errores evita.

| Componente | Valor | En unidades base |
|---|---|---|
| Resistencia | \(4{,}7\ \text{k}\Omega\) | \(4{,}7\times 10^{3}\ \Omega\) |
| Condensador | \(47\ \mu\text{F}\) | \(47\times 10^{-6}\ \text{F} = 4{,}7\times 10^{-5}\ \text{F}\) |
| Bobina | \(10\ \text{mH}\) | \(10^{-2}\ \text{H}\) |
| Condensador 2 | \(100\ \text{nF}\) | \(10^{-7}\ \text{F}\) |

### Paso 1. Corriente del LED

Una batería de \(9\ \text{V}\) alimenta un LED (que se queda con \(2\ \text{V}\)) en serie con la resistencia. La resistencia recibe \(9 - 2 = 7\ \text{V}\). Ley de Ohm: \(I = \dfrac{V}{R}\).

\[
I = \frac{7}{4{,}7\times 10^{3}} = \frac{7}{4{,}7}\times 10^{-3} \approx 1{,}49\times 10^{-3}\ \text{A} = \mathbf{1{,}49\ mA}
\]

El \(10^{3}\) del denominador pasó arriba como \(10^{-3}\): eso es exactamente «mili».

### Paso 2. Potencia en la resistencia

\(P = I^2 R\):

\[
P = (1{,}49\times 10^{-3})^2 \cdot 4{,}7\times 10^{3} = (2{,}22\times 10^{-6})(4{,}7\times 10^{3}) \approx 10{,}4\times 10^{-3}\ \text{W} = \mathbf{10{,}4\ mW}
\]

Una resistencia común soporta \(250\ \text{mW}\): sobra margen.

### Paso 3. Carga y energía del condensador a 12 V

Carga \(Q = CV\) y energía \(E = \frac{1}{2}CV^2\):

\[
Q = (47\times 10^{-6})(12) = 564\times 10^{-6}\ \text{C} = \mathbf{564\ \mu C}
\]

\[
E = \tfrac{1}{2}(47\times 10^{-6})(12)^2 = \tfrac{1}{2}(47\times 144)\times 10^{-6} = 3384\times 10^{-6}\ \text{J} \approx \mathbf{3{,}38\ mJ}
\]

### Paso 4. Constante de tiempo

La constante de tiempo de un circuito RC, \(\tau = RC\), dice cuánto tarda en cargarse (la verás en el Capítulo 6):

\[
\tau = (4{,}7\times 10^{3})(47\times 10^{-6}) = (4{,}7\cdot 47)\times 10^{3-6} = 220{,}9\times 10^{-3}\ \text{s} \approx \mathbf{221\ ms}
\]

Observa que \(\text{k}\cdot\mu = 10^{3}\cdot 10^{-6} = 10^{-3} = \text{m}\). Con práctica, lo harás de cabeza.

### Paso 5. Frecuencia de resonancia de un circuito LC

\[
f = \frac{1}{2\pi\sqrt{LC}}, \qquad LC = (10^{-2})(10^{-7}) = 10^{-9}
\]

1. \(\sqrt{10^{-9}}\): el exponente es impar. Reescribe \(10^{-9} = 10\times 10^{-10}\). Entonces \(\sqrt{10^{-9}} = \sqrt{10}\times 10^{-5} \approx 3{,}162\times 10^{-5}\).
2. \(2\pi\sqrt{LC} \approx 6{,}283\times 3{,}162\times 10^{-5} \approx 1{,}987\times 10^{-4}\).
3. \(f = \dfrac{1}{1{,}987\times 10^{-4}} \approx 0{,}5033\times 10^{4} = \mathbf{5{,}03\ kHz}\).

### Paso 6. Verifica con estimación

Antes de confiar en la calculadora, estima el orden de magnitud: \(\sqrt{10^{-9}}\) está entre \(10^{-5}\) y \(10^{-4}\); \(2\pi\approx 6\); así que \(f\) está entre \(\frac{1}{6\times 10^{-4}}\approx 1700\) y \(\frac{1}{6\times 10^{-5}}\approx 17\,000\ \text{Hz}\). Tus \(5{,}03\ \text{kHz}\) caen dentro. ✓ Si te hubiera dado \(5\ \text{MHz}\), sabrías que hay un error de prefijo.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(I = 1{,}49\ \text{A}\) o \(1490\ \text{A}\) | No convertiste el kΩ, o lo pusiste como \(10^{-3}\) | \(\text{k} = 10^{3}\). Revisa la tabla del Paso 0. |
| \(Q = 0{,}564\ \text{C}\) | Usaste \(\mu = 10^{-3}\) | \(\mu = 10^{-6}\). |
| \(E\) te da el doble | Olvidaste el \(\frac{1}{2}\) | La energía es \(\frac{1}{2}CV^2\). |
| \(E\) te da \(282\ \mu\text{J}\) | Olvidaste elevar \(V\) al cuadrado: \(\tfrac{1}{2}(47)(12)\) | \(12^2 = 144\); el cuadrado va en \(V\). |
| \(f\) sale \(159\ \text{kHz}\) o similar | Calculaste \(\sqrt{10^{-9}}\) como \(10^{-4{,}5}\) mal tecleado, o \(LC\) mal | Rehaz el Paso 5.1 con el truco del exponente par. |

### Retos para afianzar

1. Con \(R = 330\ \Omega\) y la misma batería y LED, ¿cuál es la corriente? ¿Y la potencia en la resistencia? ¿Soporta \(250\ \text{mW}\)?
2. Si duplicas \(C\) en el Paso 5, ¿la frecuencia se duplica, se reduce a la mitad o se divide entre \(\sqrt{2}\)? Justifícalo con exponentes.
3. Convierte \(2{,}4\ \text{GHz}\) a Hz en notación científica y calcula su periodo \(T = \frac{1}{f}\) en picosegundos.

<details>
<summary>Ver las respuestas</summary>

1. \(I = \frac{7}{330} = 21{,}2\) mA. \(P = I^2R = (0{,}0212)^2\cdot330 = 0{,}148\) W, o sea 148 mW. Una de 250 mW la soporta.
2. Se divide entre \(\sqrt2\). \(f\) depende de \(C^{-1/2}\), así que al duplicar aparece \(2^{-1/2} = \frac{1}{\sqrt2} = 0{,}707\). Para bajar la frecuencia a la mitad habría que multiplicar \(C\) por 4.
3. \(2{,}4\times10^9\) Hz. \(T = \frac{1}{2{,}4\times10^9} = 4{,}17\times10^{-10}\) s \(= 417\) ps.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Simplifica \(\dfrac{a^7\cdot a^{-2}}{a^3}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Numerador: \(a^{7 + (-2)} = a^5\).
2. Cociente: \(a^{5-3} = \mathbf{a^2}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Calcula \(25^{3/2}\) y \(32^{-1/5}\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(25^{3/2} = (\sqrt{25})^3 = 5^3 = \mathbf{125}\).
2. \(32^{-1/5} = \dfrac{1}{\sqrt[5]{32}} = \mathbf{\dfrac{1}{2}}\) (porque \(2^5 = 32\)).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Calcula \(\dfrac{(2\times 10^{3})^2 \cdot 3\times 10^{-5}}{6\times 10^{-2}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. \((2\times 10^{3})^2 = 4\times 10^{6}\).
2. Numerador: \(4\cdot 3\times 10^{6-5} = 12\times 10^{1}\).
3. Divide: \(\dfrac{12}{6}\times 10^{1-(-2)} = 2\times 10^{3} = \mathbf{2000}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Racionaliza \(\dfrac{6}{\sqrt{3}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Multiplica por \(\frac{\sqrt{3}}{\sqrt{3}}\): \(\dfrac{6\sqrt{3}}{3}\).
2. Simplifica: \(\mathbf{2\sqrt{3}} \approx 3{,}46\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Una señal tiene pico \(V_p = 170\ \text{V}\). Su valor eficaz es \(V_{\text{rms}} = \dfrac{V_p}{\sqrt{2}}\). Calcúlalo racionalizando primero.

<details>
<summary>Ver solución paso a paso</summary>

1. \(\dfrac{1}{\sqrt{2}} = \dfrac{\sqrt{2}}{2} \approx 0{,}707\).
2. \(V_{\text{rms}} \approx 170\cdot 0{,}707 \approx \mathbf{120\ V}\). Es la tensión de los enchufes en Colombia: su pico real es de unos 170 V.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: \(\sqrt{x^2 + 9} = x + 3\).

<details>
<summary>Ver solución paso a paso</summary>

1. La raíz no se reparte en sumas. Prueba con \(x = 4\): \(\sqrt{16 + 9} = 5\), pero \(4 + 3 = 7\).
2. \(\sqrt{x^2 + 9}\) **no se simplifica más**. Lo que sí vale es \(\sqrt{9x^2} = 3|x|\) (producto).

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 2.3 Exponentes enteros | 85 | 1–8 exponentes positivos y negativos · 15–26 evaluar · 27–50 simplificar · 63–76 notación científica | 27–49 y 63–75 impares | 730 |
| 2.4 Radicales | 93 | 1–32 evaluar · 33–48 racionalizar · 49–56 combinar radicales | 1–15, 33–47 y 49–55 impares | 730 |
| 2.5 Exponentes racionales | 98 | 1–16 pasar entre radical y exponente · 17–48 calcular y simplificar · 57–60 notación científica | 1–15 y 23–47 impares | 731 |

## Autoevaluación del capítulo

```practica
id: exp-prod
pregunta: Calcula \(2^3\cdot 2^4\).
respuesta: 128
unidad: 
tolerancia: 0
pista: Misma base: se suman exponentes \(2^{3+4}\).
solucion: \(2^7=128\).
paso: \(2^7=128\).
paso: Resultado comprobado: 128.
```

```practica
id: raiz-cubica
pregunta: Calcula \(\sqrt[3]{8}\).
respuesta: 2
unidad: 
tolerancia: 0
pista: \(8=2^3\).
solucion: \(8^{1/3}=2\).
paso: \(8^{1/3}=2\).
paso: Resultado comprobado: 2.
```

```practica
id: notacion
pregunta: \((3\times10^2)(2\times10^3)=6\times10^{?}\). ¿Cuál es el exponente?
respuesta: 5
unidad: 
tolerancia: 0
pista: Suma exponentes: \(2+3\).
solucion: \(6\times10^5=600\,000\).
paso: \(6\times10^5=600\,000\).
paso: Resultado comprobado: 5.
```
