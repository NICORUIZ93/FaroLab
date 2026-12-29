# Módulo 2: Expresiones algebraicas, productos notables y factorización

Aquí pasas de calcular con números a razonar con **letras**. Es el salto que te permite escribir una fórmula una vez y usarla con cualquier valor: la de una resistencia equivalente, la de una función de transferencia. Aprendes a expandir y, sobre todo, a **factorizar**, que en Control es encontrar los polos de un sistema. Cierra con el **Taller 2**: simplificar expresiones de circuitos y tu primera función de transferencia.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 2, secciones 2.6 a 2.8 (PDF 99–122).

**Vienes de:** [Módulo 1: Potencias, raíces y notación científica](/curso/matematicas-base/1).

**Sigues con:** [Módulo 3: Ecuaciones y despeje de fórmulas](/curso/matematicas-base/3).

## Aprende construyendo

### Tema 1: Variables, términos semejantes y propiedad distributiva · Fundamentos · 35 min

#### Explicación

> 📖 Zill & Dewar 2.6 (PDF 99–103). Estudia los **Ejemplos 2.6.1–2.6.4** (reconocer, sumar, restar y multiplicar polinomios).

**Para qué sirve:** una fórmula como \(R_{\text{total}} = R + \frac{2R}{3}\) solo se puede simplificar si sabes cuándo dos términos se pueden sumar.

**Qué es una variable.** Una letra que representa un número que todavía no conoces o que puede cambiar. \(3x\) significa \(3\cdot x\); el 3 es el **coeficiente**.

**Términos semejantes:** tienen exactamente la misma parte literal (misma letra con el mismo exponente). Solo esos se suman, sumando sus coeficientes:

\[
3x + 5x = 8x, \qquad 2x^2 + 4x \text{ no se puede juntar (}x^2 \text{ y } x \text{ son distintos)}
\]

Piensa en unidades: 3 resistencias más 5 resistencias son 8 resistencias; pero 2 metros cuadrados más 4 metros no dan 6 de nada.

**Propiedad distributiva:** multiplicar un número por una suma es multiplicarlo por cada sumando:

\[
a(b + c) = ab + ac
\]

![Modelo de áreas rectangulares ilustrando la propiedad distributiva a(b + c) = ab + ac y agrupación de términos semejantes](/content/figures/math-editorial/mb-m2-distributiva-area.svg)

#### Ejemplos

**Ejemplo resuelto.** Simplifica \(3(x - 2) - 2(4 - x)\).

1. Distribuye el 3: \(3x - 6\).
2. Distribuye el \(-2\), **con su signo**, a cada término: \(-2\cdot 4 = -8\) y \(-2\cdot(-x) = +2x\).
3. Junta: \(3x - 6 - 8 + 2x\).
4. Agrupa semejantes: \((3x + 2x) + (-6 - 8) = \mathbf{5x - 14}\).

> **Error común:** distribuir el menos solo al primer término: \(-2(4 - x) = -8 - x\). El signo afecta a **todos** los términos del paréntesis: es \(-8 + 2x\).

#### Comprueba que funciona

Simplifica \(2(3a - b) - (a - 4b)\).

<details>
<summary>Ver solución</summary>

\(6a - 2b - a + 4b = \mathbf{5a + 2b}\). El menos delante del segundo paréntesis es un \(-1\) que multiplica a \(a\) y a \(-4b\).

</details>

### Tema 2: Productos notables · Fundamentos · 40 min

#### Explicación

> 📖 Zill & Dewar 2.6 (PDF 104–107). Estudia los **Ejemplos 2.6.5–2.6.9** (método PEIU, cuadrados, cubos y diferencia de cuadrados).

**Para qué sirve:** al expandir \((s + 1)^2 + 4\) aparece el polinomio \(s^2 + 2s + 5\), típico de un sistema de segundo orden. Reconocer estas formas te ahorra multiplicar término a término y, al revés, te permite factorizar de un vistazo.

**Cuadrado de un binomio, deducido con un dibujo.** Un cuadrado de lado \(a + b\) se divide en cuatro piezas: un cuadrado \(a^2\), otro \(b^2\) y dos rectángulos \(ab\).

![Cuadrado del binomio como suma de áreas](/content/figures/matematicas-base/m01-cuadrado-binomio.svg)

\[
\boxed{(a + b)^2 = a^2 + 2ab + b^2} \qquad \boxed{(a - b)^2 = a^2 - 2ab + b^2}
\]

El término del medio, \(2ab\), son esos dos rectángulos. Olvidarlo es el error más frecuente del álgebra.

**Diferencia de cuadrados.** Al multiplicar, los términos cruzados se anulan:

\[
(a + b)(a - b) = a^2 - ab + ab - b^2 = \boxed{a^2 - b^2}
\]

#### Ejemplos

**Ejemplos.**

\[
(x + 3)^2 = x^2 + 6x + 9, \qquad (2x - 5)^2 = 4x^2 - 20x + 25, \qquad (x + 4)(x - 4) = x^2 - 16
\]

En \((2x - 5)^2\): \(a = 2x\), así que \(a^2 = 4x^2\) (el 2 también se eleva) y \(2ab = 2(2x)(5) = 20x\).

> **Error común:** \((x + 3)^2 = x^2 + 9\). Pruébalo con \(x = 1\): \((1 + 3)^2 = 16\), pero \(1 + 9 = 10\). Falta \(2\cdot x\cdot 3 = 6x\).

#### Comprueba que funciona

Expande \((3y - 1)^2\) y \((5 + 2t)(5 - 2t)\).

<details>
<summary>Ver solución</summary>

\((3y)^2 - 2(3y)(1) + 1^2 = \mathbf{9y^2 - 6y + 1}\). Diferencia de cuadrados: \(\mathbf{25 - 4t^2}\).

</details>

### Tema 3: Factorización · Aplicación · 50 min

#### Explicación

> 📖 Zill & Dewar 2.7 (PDF 108–113). Estudia los **Ejemplos 2.7.1–2.7.11**; si vas justo de tiempo, al menos 2.7.2 (agrupación), 2.7.8 (cuadrado perfecto) y 2.7.9 (diferencia de cuadrados).

**Para qué sirve:** factorizar es escribir una expresión como **producto**. En Control, factorizar el denominador de una función de transferencia, \(s^2 + 5s + 6 = (s + 2)(s + 3)\), te da los **polos** del sistema (\(-2\) y \(-3\)), que deciden si es estable. Es el uso más importante de este capítulo.

**Por qué el producto es tan útil.** Si \(A\cdot B = 0\), entonces \(A = 0\) o \(B = 0\). Una suma no tiene esa propiedad. Por eso factorizar permite resolver ecuaciones y simplificar fracciones.

**Método, en este orden:**

1. **Factor común.** ¿Todos los términos comparten un número o una letra? Sácalo.
   \(6x^2 - 9x = 3x(2x - 3)\).
2. **Diferencia de cuadrados.** ¿Son dos cuadrados restados? \(x^2 - 49 = (x + 7)(x - 7)\).
3. **Trinomio cuadrado perfecto.** ¿Primer y último término son cuadrados y el del medio es el doble de su producto? \(4x^2 - 12x + 9 = (2x - 3)^2\).
4. **Trinomio \(x^2 + bx + c\).** Busca dos números que **multiplicados** den \(c\) y **sumados** den \(b\).
   \(x^2 + 5x + 6\): \(2\cdot 3 = 6\) y \(2 + 3 = 5\) → \((x + 2)(x + 3)\).
   \(x^2 - x - 12\): \(-4\cdot 3 = -12\) y \(-4 + 3 = -1\) → \((x - 4)(x + 3)\).
5. **Trinomio \(ax^2 + bx + c\) (método ac).** Busca dos números que multiplicados den \(a\cdot c\) y sumados \(b\); con ellos parte el término del medio y factoriza por grupos.

![Árbol de decisión en cuatro pasos para elegir la técnica correcta de factorización de polinomios](/content/figures/math-editorial/mb-m2-arbol-factorizacion.svg)

#### Ejemplos

**Ejemplo resuelto (método ac).** \(6x^2 - x - 2\).

1. \(a\cdot c = 6\cdot(-2) = -12\). Dos números con producto \(-12\) y suma \(-1\): \(-4\) y \(3\).
2. Parte el término del medio: \(6x^2 - 4x + 3x - 2\).
3. Agrupa: \(2x(3x - 2) + 1(3x - 2)\).
4. Factor común \((3x - 2)\): \(\mathbf{(3x - 2)(2x + 1)}\).

**Comprobación (obligatoria):** expande el resultado y debe volver al original. \((3x - 2)(2x + 1) = 6x^2 + 3x - 4x - 2 = 6x^2 - x - 2\). ✓

**Simplificar fracciones algebraicas:** factoriza arriba y abajo, y cancela **factores** iguales:

\[
\frac{x^2 - 9}{x^2 + x - 6} = \frac{(x - 3)(x + 3)}{(x + 3)(x - 2)} = \frac{x - 3}{x - 2} \quad (x \neq -3)
\]

> **Error común:** cancelar términos sueltos: \(\frac{x^2 + 3}{x^2} = 3\). Solo se cancelan factores que multiplican a **todo** el numerador y a **todo** el denominador.

#### Comprueba que funciona

Factoriza \(2x^2 + 7x + 3\).

<details>
<summary>Ver solución</summary>

\(a\cdot c = 6\); números con producto 6 y suma 7: 6 y 1. \(2x^2 + 6x + x + 3 = 2x(x + 3) + 1(x + 3) = \mathbf{(x + 3)(2x + 1)}\).

</details>

### Tema 4: División de polinomios y división sintética · Aplicación · 40 min

#### Explicación

**Para qué sirve:** para factorizar polinomios de grado 3 o más y para preparar las fracciones parciales que usarás con la transformada de Laplace.

**La idea.** Es la división larga de los números: \(\text{dividendo} = \text{divisor} \cdot \text{cociente} + \text{residuo}\).

**Método (división sintética, para divisores \(x - a\)).**

1. Escribe los coeficientes del dividendo, con un 0 por cada potencia que falte.
2. Baja el primero.
3. Multiplícalo por \(a\) y súmalo al siguiente. Repite hasta el final.
4. El último número es el residuo; los anteriores son el cociente.

![Esquema paso a paso de la división sintética de Ruffini y relación con el teorema del residuo P(c) = R](/content/figures/math-editorial/mb-m2-division-sintetica.svg)

#### Ejemplos

**Ejemplo resuelto.** Divide \(x^3 + 6x^2 + 11x + 6\) entre \(x + 1\). Aquí \(a = -1\).

| Paso | \(x^3\) | \(x^2\) | \(x\) | término libre |
|---|---|---|---|---|
| Coeficientes | 1 | 6 | 11 | 6 |
| Se suma \(a \cdot\) anterior | | \(-1\) | \(-5\) | \(-6\) |
| Resultado | 1 | 5 | 6 | **0** |

El cociente es \(x^2 + 5x + 6 = (x+2)(x+3)\). Por tanto \(x^3 + 6x^2 + 11x + 6 = (x+1)(x+2)(x+3)\).

**Por qué funciona.** El **teorema del residuo** dice que al dividir \(P(x)\) entre \(x - a\) sobra \(P(a)\). Si \(P(a) = 0\), entonces \(x - a\) es un factor. Los candidatos enteros para \(a\) son los divisores del término libre.

**Cuando el numerador tiene grado mayor o igual.** \(\dfrac{x^2 + 3x + 5}{x + 1} = x + 2 + \dfrac{3}{x+1}\). Comprueba: \((x+1)(x+2) + 3 = x^2 + 3x + 5\). ✓

> **Error común:** olvidar el 0 de una potencia que falta. En \(x^3 - 8\) los coeficientes son \(1, 0, 0, -8\).

#### Comprueba que funciona

Divide \(x^3 - 8\) entre \(x - 2\).

<details>
<summary>Ver solución</summary>

Coeficientes \(1, 0, 0, -8\) con \(a = 2\): resultan \(1, 2, 4\) y residuo \(0\). Entonces \(x^3 - 8 = (x-2)(x^2+2x+4)\).

</details>

## Taller 2: Simplificar circuitos y tu primera función de transferencia

> **Qué vas a resolver:** cinco expresiones reales de circuitos y control escritas con letras. Al final habrás encontrado los polos de un sistema, que es la pregunta central de toda la asignatura de Control.
> **Tiempo:** 45 min · **Material:** cuaderno. Todos los resultados fueron verificados con álgebra simbólica.

[Laboratorio interactivo: factoriza moviendo las raíces (Pestaña 3)](/visuals/temas/ingenieria/matematicas-base-lab.html#factorizar)

### Paso 0. La regla de oro del taller

Después de cada simplificación, **sustituye un número** (por ejemplo, \(R = 3\) o \(s = 1\)) en la expresión original y en la simplificada. Si no dan lo mismo, hay un error. Esta comprobación toma 30 segundos y atrapa casi todos los errores.

### Paso 1. Resistencia equivalente con letras

Una resistencia \(R\) en serie con el paralelo de \(R\) y \(2R\). Usa la regla «producto sobre suma» del Taller 0:

\[
R_{\text{eq}} = R + \frac{R\cdot 2R}{R + 2R} = R + \frac{2R^2}{3R}
\]

1. Simplifica la fracción: \(\frac{2R^2}{3R} = \frac{2R}{3}\) (se cancela un factor \(R\)).
2. Suma términos semejantes: \(R + \frac{2R}{3} = \frac{3R}{3} + \frac{2R}{3} = \mathbf{\frac{5R}{3}}\).

**Comprobación con \(R = 3\ \Omega\):** original: \(3 + \frac{3\cdot 6}{3 + 6} = 3 + 2 = 5\). Simplificada: \(\frac{5\cdot 3}{3} = 5\). ✓

La ventaja: ahora sirve para **cualquier** \(R\) sin volver a hacer el paralelo.

### Paso 2. Potencia entre dos nodos

La potencia en una resistencia entre dos nodos de tensiones \(V_1\) y \(V_2\) es \(P = \frac{(V_1 - V_2)^2}{R}\). Expande el numerador:

\[
(V_1 - V_2)^2 = V_1^2 - 2V_1V_2 + V_2^2
\]

**Comprobación con \(V_1 = 5\), \(V_2 = 2\):** \((5 - 2)^2 = 9\) y \(25 - 20 + 4 = 9\). ✓ Observa que **no** es \(V_1^2 - V_2^2 = 21\).

### Paso 3. Encuentra los polos de un sistema

En Control, un sistema se describe con un cociente de polinomios en la variable \(s\). Los valores de \(s\) que anulan el **denominador** se llaman **polos**. Para el denominador \(s^2 + 5s + 6\):

1. Busca dos números con producto 6 y suma 5: 2 y 3.
2. \(s^2 + 5s + 6 = (s + 2)(s + 3)\).
3. Igualando cada factor a cero: \(s = -2\) y \(s = -3\).

**Polos: \(s = -2\) y \(s = -3\).** Ambos son negativos, y (lo verás en Control) eso significa que el sistema es **estable**: ante un golpe vuelve al reposo.

### Paso 4. Simplifica una función de transferencia

\[
G(s) = \frac{s^2 + 3s + 2}{s^2 - 1}
\]

1. Numerador: producto 2, suma 3 → \((s + 1)(s + 2)\).
2. Denominador: diferencia de cuadrados → \((s + 1)(s - 1)\).
3. Cancela el factor común \((s + 1)\):

\[
G(s) = \frac{(s + 1)(s + 2)}{(s + 1)(s - 1)} = \mathbf{\frac{s + 2}{s - 1}}
\]

**Comprobación con \(s = 2\):** original \(\frac{4 + 6 + 2}{4 - 1} = \frac{12}{3} = 4\); simplificada \(\frac{4}{1} = 4\). ✓

El polo que queda es \(s = +1\), **positivo**: este sistema es inestable. Lo descubriste factorizando.

### Paso 5. De la forma completada a la expandida

En sistemas de segundo orden aparece \((s + 1)^2 + 4\). Expándelo con el cuadrado de binomio:

\[
(s + 1)^2 + 4 = s^2 + 2s + 1 + 4 = \mathbf{s^2 + 2s + 5}
\]

Este polinomio **no** se factoriza con números reales: no hay dos números con producto 5 y suma 2. En el Capítulo 5 verás que sus raíces son complejas (\(-1 \pm 2j\)) y que eso significa una respuesta que **oscila**.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(R_{\text{eq}} = 3R\) o \(\frac{2R}{3}\) | Sumaste mal la serie, o no simplificaste \(\frac{2R^2}{3R}\) | Haz la comprobación con \(R = 3\) del Paso 1. |
| \((V_1 - V_2)^2 = V_1^2 - V_2^2\) | Olvidaste el término del medio | El cuadrado de un binomio tiene **tres** términos. |
| Polos \(s = 2\) y \(s = 3\) | Igualaste los factores al revés | \(s + 2 = 0 \Rightarrow s = -2\). |
| Cancelaste \(s^2\) arriba y abajo en el Paso 4 | Cancelaste términos, no factores | Factoriza primero; solo cancela paréntesis completos. |
| No encuentras los dos números del trinomio | Te faltan los negativos | Prueba con signos: producto positivo y suma negativa → ambos negativos. |

### Retos para afianzar

1. Halla los polos de \(s^2 + 7s + 10\) y di si el sistema es estable.
2. Simplifica \(\dfrac{s^2 + 4s + 3}{s^2 + 6s + 9}\) y compruébalo con \(s = 1\).
3. Factoriza \(s^3 + 4s^2 + 3s\) (pista: empieza por el factor común). ¿Cuántos polos tiene?

<details>
<summary>Ver las respuestas</summary>

1. Busca dos números que multipliquen 10 y sumen 7: \((s+2)(s+5)\). Polos en \(-2\) y \(-5\): los dos negativos, así que es **estable**.
2. \(\frac{(s+1)(s+3)}{(s+3)^2} = \frac{s+1}{s+3}\). Con \(s=1\): la original da \(\frac{8}{16} = 0{,}5\) y la simplificada \(\frac24 = 0{,}5\). ✓
3. \(s(s^2+4s+3) = s(s+1)(s+3)\). Tres polos: \(0\), \(-1\) y \(-3\). El que está en \(0\) es un **integrador**: ese sistema no vuelve solo a cero.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Simplifica \(4(2x + 1) - 3(x - 5)\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(8x + 4 - 3x + 15\) (el \(-3\) multiplica a \(-5\) y da \(+15\)).
2. Agrupa: \(\mathbf{5x + 19}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Expande \((x - 6)^2\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(a = x\), \(b = 6\): \(x^2 - 2(x)(6) + 36\).
2. \(\mathbf{x^2 - 12x + 36}\). Comprueba con \(x = 1\): \((1 - 6)^2 = 25\) y \(1 - 12 + 36 = 25\). ✓

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Factoriza \(x^2 - x - 12\).

<details>
<summary>Ver solución paso a paso</summary>

1. Producto \(-12\) (signos distintos) y suma \(-1\) (gana el negativo): \(-4\) y \(3\).
2. \(\mathbf{(x - 4)(x + 3)}\). Comprueba: \(x^2 + 3x - 4x - 12 = x^2 - x - 12\). ✓

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Factoriza \(4x^2 - 12x + 9\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(4x^2 = (2x)^2\) y \(9 = 3^2\). El término del medio: \(2(2x)(3) = 12x\). Es trinomio cuadrado perfecto.
2. Como el del medio es negativo: \(\mathbf{(2x - 3)^2}\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Simplifica \(\dfrac{x^2 - 9}{x^2 + x - 6}\) e indica qué valor de \(x\) no se permite.

<details>
<summary>Ver solución paso a paso</summary>

1. Numerador: \((x - 3)(x + 3)\). Denominador: producto \(-6\), suma 1 → \((x + 3)(x - 2)\).
2. Cancela \((x + 3)\): \(\mathbf{\dfrac{x - 3}{x - 2}}\).
3. No se permiten \(x = 2\) (anula el denominador final) ni \(x = -3\) (anulaba el original).

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Factoriza \(x^3 - 8\) usando \(a^3 - b^3 = (a - b)(a^2 + ab + b^2)\), y comprueba expandiendo.

<details>
<summary>Ver solución paso a paso</summary>

1. \(x^3 - 2^3\), con \(a = x\), \(b = 2\): \(\mathbf{(x - 2)(x^2 + 2x + 4)}\).
2. Expande: \(x^3 + 2x^2 + 4x - 2x^2 - 4x - 8 = x^3 - 8\). ✓

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 2.6 Polinomios y productos notables | 107 | 1–16 evaluar y reconocer · 17–38 operar · 39–80 productos (notables incluidos) | 17–37 y 39–79 impares | 731 |
| 2.7 Factorización | 114 | 1–10 factor común y agrupación · 11–22 fórmulas · 23–42 trinomios · 43–60 cualquier método | todos los impares de 1 a 59 | 731 |
| 2.8 Expresiones racionales | 121 | 1–8 simplificar · 17–42 sumar y restar · 43–64 fracciones compuestas | 1–7, 17–41 impares | 731 |

## Autoevaluación del capítulo

```practica
id: prod-notable
pregunta: Desarrolla \((x+2)^2\). ¿Cuál es el término independiente (constante)?
respuesta: 4
unidad: 
tolerancia: 0
pista: \((a+b)^2=a^2+2ab+b^2\).
solucion: \(x^2+4x+4\): la constante es 4.
paso: \(x^2+4x+4\): la constante es 4.
paso: Resultado comprobado: 4.
```

```practica
id: factor
pregunta: Factoriza \(x^2+5x+6=(x+2)(x+?)\). ¿Qué número va?
respuesta: 3
unidad: 
tolerancia: 0
pista: Dos números que multiplican 6 y suman 5.
solucion: \(2\times3=6,\ 2+3=5\Rightarrow(x+2)(x+3)\).
paso: \(2\times3=6,\ 2+3=5\Rightarrow(x+2)(x+3)\).
paso: Resultado comprobado: 3.
```
