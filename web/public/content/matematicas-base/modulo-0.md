# Módulo 0: Números con signo y fracciones

> **Contrato del curso:** este curso es la base de toda la ruta de Ingeniería (de aquí a Ogata). No cubre cálculo (`calculo`), matrices (`algebra-lineal`) ni circuitos (`circuitos-i`), aunque los usa como ejemplos. Es el dueño de los números complejos (capítulos 5 y 7).

> 📖 **Tu libro de texto:** Zill y Dewar, *Álgebra, trigonometría y geometría analítica* (3.ª ed.), en tu biblioteca (`53_Libros/Matemáticas/Álgebra`, en Drive o el disco Toshiba). Cada capítulo te dice qué sección leer, qué ejemplos resueltos estudiar y qué problemas resolver. Las páginas son las del **visor de PDF**: página del índice + 16. Las respuestas de los problemas impares están al final, desde la **página 726 del PDF**. Para operaciones con fracciones desde cero tienes también la *Aritmética* de Baldor en la misma carpeta.

#### Puerta de entrada (diagnóstico de 10 preguntas)
Antes de empezar, resuelve en tu cuaderno y sin calculadora: **(1)** `-7 + 3`; **(2)** `(-4)·(-5)`; **(3)** `1/2 + 1/3`; **(4)** `(2/3)/(4/5)`; **(5)** `2^3 · 2^4`; **(6)** `√16`; **(7)** `10^-3` como prefijo SI; **(8)** `3(x - 2)`; **(9)** despeja `x` en `2x + 4 = 10`; **(10)** grado de `x^2 + 3x + 2`.

<details>
<summary>Ver respuestas del diagnóstico</summary>

1) `-4` · 2) `20` · 3) `5/6` · 4) `5/6` · 5) `128` · 6) `4` · 7) mili (m) · 8) `3x - 6` · 9) `x = 3` · 10) `2`.

Si fallaste 1–4, este capítulo es para ti: hazlo completo. Si fallaste 5–7, el Capítulo 1. Si fallaste 8–10, el Capítulo 2 y 3. Si acertaste todo, haz igual el Taller 0 de este capítulo: usa estas operaciones en circuitos.

</details>

En este capítulo dominas las cuatro operaciones con números negativos y con fracciones. Parece aritmética de colegio, pero es donde se originan la mayoría de errores en circuitos y control: un signo cambiado invierte una corriente, y una fracción mal sumada da una resistencia equivocada. Cierra con el **Taller 0**: calcular tensiones de una malla y resistencias en paralelo.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 2, secciones 2.1, 2.2 y 2.8 (PDF 64–79 y 114–122).

**Sigues con:** [Módulo 1: Potencias, raíces y notación científica](/curso/matematicas-base/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**: aquí no se programa. La guía de arriba te servirá en los cursos que sí usan código.

## Aprende construyendo

### Tema 1: Números negativos y la recta real · Fundamentos · 30 min

#### Explicación

> 📖 Zill & Dewar 2.1 y 2.2 (PDF 64–79). Estudia los **Ejemplos 2.2.1** (una desigualdad) y **2.2.2–2.2.6** (valor absoluto y distancia en la recta).

**Para qué sirve:** en ingeniería casi toda magnitud tiene sentido o dirección. Una corriente que entra a un nodo es positiva y una que sale es negativa; una temperatura bajo cero, una caída de tensión, una deuda. El signo **es información**, no un adorno.

**La idea.** Los números naturales (0, 1, 2, …) no alcanzan para responder: un ascensor está en el piso 2, baja 5 y sube 1, ¿dónde queda? El paso intermedio `2 − 5` no existe en los naturales. Por eso extendemos la recta hacia la izquierda del cero: −1, −2, −3, …

![Ubicación de enteros y fracciones en la recta real](/content/figures/matematicas-base/m00-recta-numerica.svg)

Piensa cada número como un **desplazamiento**: sumar un positivo te mueve a la derecha; sumar un negativo, a la izquierda.

**La regla y por qué funciona.** Restar es sumar el opuesto:

\[
\boxed{\,a - b = a + (-b), \qquad a - (-b) = a + b\,}
\]

¿Por qué restar un negativo suma? Porque «quitar una deuda de \(b\)» te deja \(b\) más rico. En la recta: el signo menos invierte el sentido; dos inversiones seguidas vuelven a apuntar a la derecha.

#### Ejemplos

**Ejemplo resuelto.** Calcula \(E = -4 - (-9) + (-7)\).

1. Convierte cada resta en suma del opuesto: \(-4 - (-9) = -4 + 9\). Queda \(E = -4 + 9 - 7\).
2. Agrupa positivos y negativos: positivos \(+9\); negativos \(-4 - 7 = -11\).
3. Combina: \(9 - 11 = -2\). Gana el negativo porque su tamaño (11) es mayor.

\[
E = -4 + 9 - 7 = \mathbf{-2}
\]

**El ascensor:** \(2 - 5 + 1 = -2\): queda en el sótano 2.

> **Error común:** escribir \(6 - (-8) = -2\), es decir, tratar el «menos menos» como si fuera solo «menos». Antes de operar, reescribe siempre \(-(-8)\) como \(+8\).

#### Comprueba que funciona

Calcula \(-18 + 25 - 12\). Antes, **predice el signo**.

<details>
<summary>Ver solución</summary>

Negativos: \(-18 - 12 = -30\). Positivos: \(+25\). Como 30 > 25, el resultado es negativo: \(25 - 30 = \mathbf{-5}\).

</details>

### Tema 2: Ley de signos en multiplicación, división y potencias · Fundamentos · 30 min

#### Explicación

> 📖 Zill & Dewar 2.1 (PDF 64–73): propiedades de la suma y el producto de reales. Estudia los **Ejemplos 2.1.5–2.1.8** (inversos, propiedades y cancelación).

**Para qué sirve:** la potencia eléctrica \(P = V \cdot I\) es negativa cuando un elemento **entrega** energía en lugar de consumirla. Un error de signo aquí te dice que una batería se está cargando cuando se está descargando.

**La regla.**

| Operación | Resultado |
|---|---|
| \((+)\cdot(+)\) y \((-)\cdot(-)\) | positivo |
| \((+)\cdot(-)\) y \((-)\cdot(+)\) | negativo |
| División | la misma tabla: \(\dfrac{-24}{-6} = 4\), \(\dfrac{-24}{6} = -4\) |

**Por qué \((-a)(-b) = +ab\)** (no es una convención arbitraria). Sabemos que \(-b + b = 0\). Multiplica ambos lados por \(-a\):

\[
(-a)(-b) + (-a)(b) = (-a)\cdot 0 = 0
\]

Como \((-a)(b) = -ab\), queda \((-a)(-b) - ab = 0\), y entonces \((-a)(-b) = ab\). La regla es la **única** que mantiene válida la propiedad distributiva.

**Con varios factores:** cuenta los negativos. Par → positivo; impar → negativo.

\[
(-2)(3)(-1)(-5) \;\Rightarrow\; \text{3 negativos (impar)} \;\Rightarrow\; -(2\cdot 3\cdot 1\cdot 5) = \mathbf{-30}
\]

**Potencias y el paréntesis.** El exponente afecta **solo** a lo que tiene inmediatamente a la izquierda:

\[
(-3)^2 = (-3)(-3) = 9, \qquad -3^2 = -(3\cdot 3) = -9, \qquad (-2)^3 = -8
\]

![Ley de signos en multiplicación y división y diferencia crítica entre (-a)^2 y -a^2](/content/figures/math-editorial/mb-m0-ley-signos-potencias.svg)

#### Ejemplos

> **Error común:** escribir \(-3^2 = 9\). En una calculadora, escribe siempre `(-3)^2` con paréntesis si quieres elevar el negativo.

#### Comprueba que funciona

Calcula \((-2)^4\) y \(-2^4\).

<details>
<summary>Ver solución</summary>

\((-2)^4 = (-2)(-2)(-2)(-2)\): 4 negativos (par) → \(\mathbf{16}\). En \(-2^4\) el exponente solo afecta al 2: \(-(16) = \mathbf{-16}\).

</details>

### Tema 3: Fracciones: equivalencia, suma y resta · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 2.1 (PDF 70–72) para fracciones numéricas y 2.8 (PDF 114–118) para las mismas reglas con letras. Estudia los **Ejemplos 2.1.9–2.1.11** y **2.8.3** (mínimo común denominador).

**Para qué sirve:** las resistencias en paralelo se combinan sumando fracciones: \(\dfrac{1}{R} = \dfrac{1}{R_1} + \dfrac{1}{R_2}\). Si no dominas la suma de fracciones, no puedes calcular un paralelo a mano.

**Equivalencia.** Multiplicar arriba y abajo por el mismo número no cambia el valor, porque es multiplicar por 1:

\[
\frac{1}{2} = \frac{1\cdot 3}{2\cdot 3} = \frac{3}{6}
\]

**Por qué no se suman los denominadores.** El denominador dice **en cuántas partes** se dividió la unidad. \(\frac{1}{2} + \frac{1}{3}\) suma «mitades» con «tercios»: piezas de distinto tamaño. Primero hay que cortar ambas en piezas iguales (sextos):

\[
\frac{1}{2} + \frac{1}{3} = \frac{3}{6} + \frac{2}{6} = \frac{5}{6} \qquad \left(\text{no } \tfrac{2}{5}\right)
\]

**Procedimiento con el mínimo común múltiplo (MCM).**

1. Halla el MCM de los denominadores: el menor número que todos dividen.
2. Convierte cada fracción a ese denominador.
3. Suma o resta los numeradores; el denominador se mantiene.
4. Simplifica al final.

![Representación visual de fracciones equivalentes y suma con denominador común mediante barras fraccionarias](/content/figures/math-editorial/mb-m0-fracciones-equivalencia.svg)

#### Ejemplos

**Ejemplo resuelto.** \(\dfrac{5}{12} - \dfrac{3}{8}\).

1. Múltiplos de 12: 12, **24**, 36… El 24 también es múltiplo de 8. MCM = 24.
2. \(\dfrac{5}{12} = \dfrac{10}{24}\) (×2) y \(\dfrac{3}{8} = \dfrac{9}{24}\) (×3).
3. \(\dfrac{10 - 9}{24} = \mathbf{\dfrac{1}{24}}\).

**Ejemplo con tres términos.** \(\dfrac{2}{3} + \dfrac{5}{6} - \dfrac{1}{4}\). MCM(3, 6, 4) = 12:

\[
\frac{8}{12} + \frac{10}{12} - \frac{3}{12} = \frac{15}{12} = \mathbf{\frac{5}{4}} \quad (\text{dividiendo arriba y abajo entre } 3)
\]

> **Error común:** sumar numeradores con numeradores y denominadores con denominadores (\(\frac{1}{2} + \frac{1}{3} = \frac{2}{5}\)). Comprobación rápida: \(\frac{2}{5} = 0{,}4\), que es **menor** que \(\frac{1}{2}\) solo; una suma de positivos no puede ser menor que uno de sus sumandos.

#### Comprueba que funciona

\(\dfrac{3}{4} - \dfrac{5}{6}\).

<details>
<summary>Ver solución</summary>

MCM(4, 6) = 12. \(\dfrac{9}{12} - \dfrac{10}{12} = \mathbf{-\dfrac{1}{12}}\). El resultado es negativo porque \(\frac{5}{6}\) es mayor que \(\frac{3}{4}\).

</details>

### Tema 4: Producto, división y fracciones compuestas · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 2.8 (PDF 118–121): fracciones compuestas. Estudia los **Ejemplos 2.8.7–2.8.11**.

**Para qué sirve:** la fórmula de dos resistencias en paralelo, \(R = \dfrac{1}{\frac{1}{R_1} + \frac{1}{R_2}}\), es una **fracción compuesta** (fracción dentro de fracción). Simplificarla da la famosa regla «producto sobre suma».

**Multiplicar:** numerador por numerador y denominador por denominador. Simplifica **antes** para trabajar con números pequeños:

\[
\frac{2}{3}\cdot\frac{9}{4} = \frac{\cancel{2}^{\,1}}{\cancel{3}_{\,1}}\cdot\frac{\cancel{9}^{\,3}}{\cancel{4}_{\,2}} = \mathbf{\frac{3}{2}}
\]

**Dividir:** multiplica por el recíproco (la fracción volteada).

\[
\frac{2}{3} \div \frac{4}{5} = \frac{2}{3}\cdot\frac{5}{4} = \frac{10}{12} = \mathbf{\frac{5}{6}}
\]

**Por qué funciona.** Dividir entre \(\frac{4}{5}\) pregunta «¿cuántas veces cabe \(\frac{4}{5}\)?». Multiplicar dividendo y divisor por el mismo número no cambia el cociente; si los multiplicas por \(\frac{5}{4}\), el divisor se vuelve 1 y el dividendo queda \(\frac{2}{3}\cdot\frac{5}{4}\).

**Fracciones compuestas:** resuelve por separado el numerador y el denominador grandes, y luego divide.

\[
\frac{1 + \frac{1}{2}}{1 - \frac{1}{3}} = \frac{\frac{3}{2}}{\frac{2}{3}} = \frac{3}{2}\cdot\frac{3}{2} = \mathbf{\frac{9}{4}}
\]

![Multiplicación, división por recíproco y simplificación de una fracción compuesta como resistencias en paralelo](/content/figures/math-editorial/mb-m0-fracciones-compuestas.svg)

#### Ejemplos

> **Error común:** «cancelar» sumandos: en \(\frac{2 + 3}{2}\) **no** puedes tachar los 2 (da 3, pero el valor real es 2,5). Solo se cancelan **factores** (cosas que multiplican a todo el numerador y a todo el denominador).

#### Comprueba que funciona

\(\dfrac{\frac{1}{2} + \frac{1}{3}}{\frac{1}{2} - \frac{1}{3}}\).

<details>
<summary>Ver solución</summary>

Numerador: \(\frac{3}{6} + \frac{2}{6} = \frac{5}{6}\). Denominador: \(\frac{3}{6} - \frac{2}{6} = \frac{1}{6}\). Cociente: \(\frac{5}{6}\cdot\frac{6}{1} = \mathbf{5}\).

</details>

### Tema 5: Porcentajes y regla de tres · Fundamentos · 40 min

#### Explicación

**Para qué sirve:** la tolerancia de una resistencia, la eficiencia de una fuente y la lectura de un sensor de 4 a 20 mA se calculan con porcentajes y proporciones.

**Qué es un porcentaje.** «Por ciento» significa «de cada cien». \(15\% = \dfrac{15}{100} = 0{,}15\). Para hallar el 15 % de una cantidad, multiplica por \(0{,}15\).

**Aumentar y disminuir.** Subir un 19 % es multiplicar por \(1{,}19\). Bajar un 19 % es multiplicar por \(0{,}81\). Subir y luego bajar el mismo porcentaje **no** devuelve el valor inicial.

**Regla de tres directa.** Si al duplicar una cantidad se duplica la otra, son proporcionales: \(\dfrac{a}{b} = \dfrac{c}{x} \Rightarrow x = \dfrac{b\,c}{a}\).

**Regla de tres inversa.** Si al duplicar una se reduce la otra a la mitad, lo que se conserva es el **producto**: \(a\,b = c\,x \Rightarrow x = \dfrac{a\,b}{c}\).

**Por qué funciona.** En una proporción directa el cociente es constante, y en una inversa el producto es constante. La regla de tres solo despeja esa constante.

![Porcentajes como factores multiplicativos y escalado lineal de un sensor industrial de 4 a 20 mA](/content/figures/math-editorial/mb-m0-porcentajes-regla-tres.svg)

#### Ejemplos

**Ejemplo resuelto 1 (tolerancia).** Una resistencia de \(470\ \Omega\) tiene \(\pm 5\%\).

1. El 5 % de 470 es \(470 \cdot 0{,}05 = 23{,}5\).
2. Mínimo: \(470 - 23{,}5 = 446{,}5\ \Omega\). Máximo: \(470 + 23{,}5 = 493{,}5\ \Omega\).

**Ejemplo resuelto 2 (sensor de 4 a 20 mA).** El sensor mide de 0 a 10 bar y entrega 12 mA.

1. La escala útil es \(20 - 4 = 16\) mA, porque el cero está en 4 mA.
2. Lo recorrido es \(12 - 4 = 8\) mA, o sea \(\dfrac{8}{16} = 50\%\).
3. Presión: \(0{,}50 \cdot 10 = 5\) bar.

**Ejemplo resuelto 3 (inversa).** Tres bombas llenan un tanque en 40 minutos. Cinco bombas iguales tardan \(x = \dfrac{3\cdot 40}{5} = 24\) minutos.

> **Error común:** tomar 12 mA como \(12/20 = 60\%\). Antes de sacar el porcentaje hay que restar el cero de la escala.

#### Comprueba que funciona

Una fuente toma 50 W y entrega 42 W. ¿Cuál es su eficiencia?

<details>
<summary>Ver solución</summary>

Eficiencia \(= \dfrac{42}{50} = 0{,}84 = \mathbf{84\%}\). Los otros 8 W se pierden como calor.

</details>

## Taller 0: Tensiones de una malla y resistencias en paralelo

> **Qué vas a resolver:** cinco cálculos reales de circuitos que solo necesitan lo de este capítulo: números con signo y fracciones. No hace falta saber circuitos: cada paso te dice qué regla física se usa; tú haces la aritmética.
> **Tiempo:** 45 min · **Material:** cuaderno y lápiz; la calculadora solo para comprobar al final. Todos los resultados fueron verificados.

[Laboratorio interactivo: recta real, signos y fracciones (Pestaña 1)](/visuals/temas/ingenieria/matematicas-base-lab.html#signos)

### Paso 0. La convención de signos

En una malla (un camino cerrado del circuito) recorrida en un sentido, cada fuente que **sube** la tensión cuenta \(+\) y cada resistencia que la **baja** cuenta \(-\). La ley de Kirchhoff de tensiones dice que, al dar la vuelta completa, la suma es **cero**: vuelves al mismo punto, a la misma tensión.

### Paso 1. Halla la tensión que falta en una malla

Una fuente de \(12\ \text{V}\) alimenta tres resistencias en serie. Las dos primeras bajan \(3\ \text{V}\) y \(5\ \text{V}\). ¿Cuánto baja la tercera, \(V_3\)?

\[
+12 - 3 - 5 - V_3 = 0
\]

1. Agrupa los números: \(12 - 3 - 5 = 4\).
2. Queda \(4 - V_3 = 0\), luego \(V_3 = \mathbf{4\ V}\).

**Comprobación:** \(12 - 3 - 5 - 4 = 0\). ✓

### Paso 2. Corrientes en un nodo

En un nodo, las corrientes que **entran** cuentan \(+\) y las que **salen** \(-\); su suma es cero (no se acumula carga). Entran \(3\ \text{A}\) y \(1{,}5\ \text{A}\); salen \(2\ \text{A}\) y una corriente desconocida \(I\):

\[
+3 + 1{,}5 - 2 - I = 0 \;\Rightarrow\; I = 3 + 1{,}5 - 2 = \mathbf{2{,}5\ A}
\]

Si te hubiera dado negativo, \(I = -2{,}5\ \text{A}\), no sería un error: significaría que esa corriente en realidad **entra**. El signo te dice el sentido real.

### Paso 3. Dos resistencias en paralelo

Para \(R_1 = 6\ \Omega\) y \(R_2 = 3\ \Omega\) en paralelo:

\[
\frac{1}{R} = \frac{1}{6} + \frac{1}{3} = \frac{1}{6} + \frac{2}{6} = \frac{3}{6} = \frac{1}{2}
\]

Si \(\frac{1}{R} = \frac{1}{2}\), entonces \(R = \mathbf{2\ \Omega}\) (voltea ambos lados).

**Comprobación de sentido:** el paralelo siempre es **menor** que la resistencia más pequeña (2 < 3). ✓

### Paso 4. Tres resistencias en paralelo

\(R_1 = 4\ \Omega\), \(R_2 = 6\ \Omega\), \(R_3 = 12\ \Omega\). MCM(4, 6, 12) = 12:

\[
\frac{1}{R} = \frac{3}{12} + \frac{2}{12} + \frac{1}{12} = \frac{6}{12} = \frac{1}{2} \;\Rightarrow\; R = \mathbf{2\ \Omega}
\]

### Paso 5. Deduce la regla «producto sobre suma»

Simplifica la fracción compuesta del paralelo de dos resistencias:

\[
R = \frac{1}{\frac{1}{R_1} + \frac{1}{R_2}}
\]

1. Suma el denominador con denominador común \(R_1 R_2\): \(\dfrac{1}{R_1} + \dfrac{1}{R_2} = \dfrac{R_2}{R_1 R_2} + \dfrac{R_1}{R_1 R_2} = \dfrac{R_1 + R_2}{R_1 R_2}\).
2. Divide 1 entre esa fracción, que es multiplicar por su recíproco:

\[
R = 1 \cdot \frac{R_1 R_2}{R_1 + R_2} = \boxed{\frac{R_1 R_2}{R_1 + R_2}}
\]

**Comprobación con el Paso 3:** \(\dfrac{6\cdot 3}{6 + 3} = \dfrac{18}{9} = 2\ \Omega\). ✓ Llegaste por dos caminos al mismo número.

### Paso 6. Divisor de tensión

Una fuente de \(12\ \text{V}\) alimenta \(R_1 = 4\ \Omega\) en serie con el paralelo del Paso 3 (\(2\ \Omega\)). La tensión en el paralelo es la fracción de la resistencia total que le corresponde:

\[
V_{\text{salida}} = 12 \cdot \frac{2}{4 + 2} = 12 \cdot \frac{2}{6} = 12\cdot\frac{1}{3} = \mathbf{4\ V}
\]

**Comprobación con la malla:** la resistencia de \(4\ \Omega\) se queda con \(12 - 4 = 8\ \text{V}\), el doble que el paralelo, porque tiene el doble de resistencia. ✓

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| En el Paso 1 te da \(V_3 = 20\ \text{V}\) | Sumaste todo como positivo (\(12 + 3 + 5\)) | Las caídas restan. Escribe primero los signos y luego opera. |
| En el Paso 3 te da \(R = 9\ \Omega\) | Sumaste \(6 + 3\) en vez de sus inversos | En paralelo se suman \(\frac{1}{R}\), no \(R\). |
| Te da \(R = \frac{1}{2}\ \Omega\) | Olvidaste voltear al final | Lo que calculaste es \(\frac{1}{R}\); \(R\) es su recíproco. |
| En el Paso 4 te da \(\frac{3}{22}\) | Sumaste denominadores (\(4 + 6 + 12\)) | Lleva todo al MCM antes de sumar numeradores. |
| El paralelo te da mayor que alguna resistencia | Error de fracciones | Imposible físicamente: revisa el MCM. |

### Retos para afianzar

1. Una malla tiene una fuente de \(9\ \text{V}\), una de \(-3\ \text{V}\) (conectada al revés) y dos resistencias que bajan \(2\ \text{V}\) y \(V_x\). Halla \(V_x\).
2. Calcula el paralelo de \(3\ \Omega\), \(6\ \Omega\) y \(2\ \Omega\). (Respuesta: \(1\ \Omega\).)
3. Demuestra que dos resistencias **iguales** \(R\) en paralelo equivalen a \(\frac{R}{2}\) usando la regla del Paso 5.

<details>
<summary>Ver las respuestas</summary>

1. Recorre la malla sumando subidas y restando bajadas: \(9 - 3 - 2 - V_x = 0\). Entonces \(V_x = 4\ \text{V}\).
2. Suma los inversos: \(\frac13+\frac16+\frac12 = \frac{2+1+3}{6} = 1\). Al voltear, \(1\ \Omega\). Es menor que la más pequeña de las tres, como siempre en paralelo.
3. \(\frac{R\cdot R}{R+R} = \frac{R^2}{2R} = \frac{R}{2}\). Tiene sentido: hay dos caminos iguales, pasa el doble de corriente y la resistencia queda a la mitad.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Calcula \(-7 + 12 - 9\).

<details>
<summary>Ver solución paso a paso</summary>

1. De izquierda a derecha: \(-7 + 12 = 5\) (desde −7 avanzas 12 a la derecha).
2. \(5 - 9 = -4\) (desde 5 retrocedes 9).

**Resultado:** \(\mathbf{-4}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Calcula \(6 - (-8) - 15 + (-3)\).

<details>
<summary>Ver solución paso a paso</summary>

1. Reescribe los dobles signos: \(-(-8) = +8\) y \(+(-3) = -3\). Queda \(6 + 8 - 15 - 3\).
2. Positivos: \(6 + 8 = 14\). Negativos: \(-15 - 3 = -18\).
3. \(14 - 18 = \mathbf{-4}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Un elemento tiene tensión \(V = -5\ \text{V}\) y corriente \(I = -2\ \text{A}\). Otro tiene \(V = 4\ \text{V}\) e \(I = -3\ \text{A}\). Calcula \(P = V\cdot I\) en cada uno y di cuál consume energía (\(P > 0\)) y cuál la entrega (\(P < 0\)).

<details>
<summary>Ver solución paso a paso</summary>

1. Primero: \((-5)(-2)\). Dos negativos → positivo: \(P = +10\ \text{W}\). **Consume.**
2. Segundo: \((4)(-3)\). Un negativo → negativo: \(P = -12\ \text{W}\). **Entrega** (actúa como fuente).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Calcula \(\dfrac{5}{6} \div \dfrac{10}{9}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Multiplica por el recíproco: \(\dfrac{5}{6}\cdot\dfrac{9}{10}\).
2. Simplifica en cruz: 5 y 10 → 1 y 2; 9 y 6 → 3 y 2. Queda \(\dfrac{1}{2}\cdot\dfrac{3}{2}\).
3. \(\mathbf{\dfrac{3}{4}}\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Simplifica \(\dfrac{\frac{1}{a} + \frac{1}{b}}{\frac{1}{a} - \frac{1}{b}}\) y compruébalo con \(a = 2\), \(b = 3\).

<details>
<summary>Ver solución paso a paso</summary>

1. Numerador con denominador común \(ab\): \(\dfrac{b + a}{ab}\).
2. Denominador: \(\dfrac{b - a}{ab}\).
3. Divide: \(\dfrac{b + a}{ab}\cdot\dfrac{ab}{b - a} = \mathbf{\dfrac{a + b}{b - a}}\) (el \(ab\) se cancela porque es factor de ambos).
4. Comprueba: \(\dfrac{2 + 3}{3 - 2} = 5\), el mismo resultado del «Comprueba» del Tema 4. ✓

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: un compañero escribió \(-2^2 + (-3)^2 = 4 + 9 = 13\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(-2^2\): el exponente solo afecta al 2, así que vale \(-4\), no \(4\).
2. \((-3)^2 = 9\) sí es correcto.
3. Resultado correcto: \(-4 + 9 = \mathbf{5}\).

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 2.1 Los números reales | 73 | 1–8 conjuntos · 17–44 propiedades de los reales · 45–50 simplificar · 53–68 verdadero/falso | 17–31 y 45–49 impares | 730 |
| 2.2 La recta real | 79 | 1–22 ubicar y comparar · 23–56 valor absoluto · 57–72 distancia y punto medio | 23–43 y 57–63 impares | 730 |
| 2.8 Expresiones racionales | 121 | 1–8 simplificar · 9–16 mínimo común denominador · 17–42 sumar y restar · 43–64 fracciones compuestas | 9, 13, 17–29 y 43–51 impares | 731 |

## Autoevaluación del capítulo

```practica
id: signo-prod
pregunta: Calcula \((-3)\times(-4)\).
respuesta: 12
unidad: 
tolerancia: 0
pista: Negativo por negativo da positivo.
solucion: \((-3)(-4)=+12\).
paso: \((-3)(-4)=+12\).
paso: Resultado comprobado: 12.
```

```practica
id: frac-suma
pregunta: Calcula \(\tfrac12+\tfrac13\) (en decimal).
respuesta: 0.833
unidad: 
tolerancia: 1%
pista: Común denominador 6: \(3/6+2/6\).
solucion: \(=5/6=0{,}833\).
paso: \(=5/6=0{,}833\).
paso: Resultado comprobado: 0.833.
```

```practica
id: pot-neg
pregunta: Calcula \((-2)^3\).
respuesta: -8
unidad: 
tolerancia: 0
pista: Exponente impar conserva el signo.
solucion: \((-2)(-2)(-2)=-8\).
paso: \((-2)(-2)(-2)=-8\).
paso: Resultado comprobado: -8.
```
