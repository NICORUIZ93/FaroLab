# Módulo 5: Ecuación cuadrática y números complejos

Este es el capítulo que conecta directamente con Control. Las raíces de un polinomio de segundo grado deciden si un circuito RLC se apaga suavemente, si oscila o si oscila para siempre. Cuando esas raíces no son reales aparecen los **números complejos**, que en ingeniería eléctrica se escriben con \(j\) y son la herramienta diaria de corriente alterna. Cierra con el **Taller 5**: analizar los cuatro comportamientos posibles de un circuito RLC solo con la fórmula cuadrática.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 3, secciones 3.3 y 3.4 (PDF 143–159).

**Vienes de:** [Módulo 4: Sistemas de ecuaciones 2×2 y 3×3](/curso/matematicas-base/4).

**Sigues con:** [Módulo 6: Funciones: rectas, exponenciales, logaritmos y decibeles](/curso/matematicas-base/6).

## Aprende construyendo

### Tema 1: Ecuación cuadrática: factorizar, completar el cuadrado y fórmula general · Aplicación · 50 min

#### Explicación

> 📖 Zill & Dewar 3.3 (PDF 143–151). Estudia los **Ejemplos 3.3.1–3.3.3** (factorización), **3.3.5** (completar el cuadrado) y **3.3.6–3.3.8** (fórmula cuadrática, raíz repetida y sin raíces reales).

**Para qué sirve:** las ecuaciones \(as^2 + bs + c = 0\) aparecen en todo sistema de segundo orden: circuitos RLC, masa-resorte, motores con inercia.

**Primer intento: factorizar** (Capítulo 2). \(x^2 - 6x + 5 = 0 \Rightarrow (x - 1)(x - 5) = 0\). Como un producto es cero solo si un factor lo es: \(x = 1\) o \(x = 5\). Funciona cuando las raíces son «bonitas», pero no siempre lo son.

**Completar el cuadrado: el método que siempre funciona.** Idea: convertir \(x^2 + bx\) en un cuadrado perfecto agregando la pieza que falta.

![Completar el cuadrado: la esquina que falta](/content/figures/matematicas-base/m05-completar-cuadrado.svg)

En el dibujo, \(x^2 + bx\) es un cuadrado de lado \(x\) más dos rectángulos de \(x\times\frac{b}{2}\). Para cerrar el cuadrado grande de lado \(x + \frac{b}{2}\) falta una esquina de área \(\left(\frac{b}{2}\right)^2\).

#### Ejemplos

**Ejemplo.** \(x^2 + 4x + 1 = 0\).

1. Pasa la constante: \(x^2 + 4x = -1\).
2. La mitad de 4 es 2; su cuadrado, 4. Súmalo a ambos lados: \(x^2 + 4x + 4 = 3\).
3. El lado izquierdo es un cuadrado: \((x + 2)^2 = 3\).
4. Saca raíz (con \(\pm\)): \(x + 2 = \pm\sqrt{3} \Rightarrow x = -2 \pm\sqrt{3}\).

**La fórmula general es completar el cuadrado hecho con letras.** Repitiendo esos pasos en \(ax^2 + bx + c = 0\):

\[
\boxed{x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}}
\]

**El discriminante \(\Delta = b^2 - 4ac\)** te dice qué tipo de raíces hay **antes** de calcularlas:

| \(\Delta\) | Raíces | En un circuito RLC |
|---|---|---|
| \(> 0\) | dos reales distintas | se apaga lento, sin oscilar (sobreamortiguado) |
| \(= 0\) | una real doble | se apaga lo más rápido posible sin oscilar (crítico) |
| \(< 0\) | dos complejas conjugadas | oscila mientras se apaga (subamortiguado) |

**Ejemplo con la fórmula.** \(2x^2 + 3x - 2 = 0\): \(a = 2\), \(b = 3\), \(c = -2\). \(\Delta = 9 + 16 = 25\).

\[
x = \frac{-3 \pm 5}{4} \;\Rightarrow\; x = \frac{2}{4} = \frac{1}{2} \quad\text{o}\quad x = \frac{-8}{4} = -2
\]

> **Error común:** escribir \(-b\) mal cuando \(b\) es negativo. Si \(b = -6\), entonces \(-b = +6\). Escribe siempre los valores de \(a\), \(b\) y \(c\) **con su signo** antes de sustituir.

#### Comprueba que funciona

Calcula el discriminante de \(s^2 + 2s + 5\) y di qué tipo de raíces tiene.

<details>
<summary>Ver solución</summary>

\(\Delta = 2^2 - 4(1)(5) = 4 - 20 = -16 < 0\): dos raíces complejas conjugadas. Las calculas en el Tema 3.

</details>

### Tema 2: Números complejos y la unidad imaginaria j · Aplicación · 50 min

#### Explicación

> 📖 Zill & Dewar 3.4 (PDF 154–158). Estudia los **Ejemplos 3.4.1–3.4.6**. El libro escribe \(i\); en ingeniería eléctrica usamos \(j\) porque \(i\) es la corriente.

**Para qué sirve:** en corriente alterna, resistencias, bobinas y condensadores se combinan como números complejos llamados **impedancias**. Sin complejos, el análisis de alterna exige ecuaciones diferenciales; con ellos, es la ley de Ohm.

**La unidad imaginaria.** Ningún número real elevado al cuadrado da negativo. Se **define** un número nuevo, \(j\), tal que:

\[
\boxed{j^2 = -1}
\]

En matemáticas se escribe \(i\); en ingeniería eléctrica, \(j\), porque \(i\) ya es la corriente.

**Un complejo** tiene parte real y parte imaginaria: \(z = a + jb\). Se dibuja como un punto \((a, b)\) en el **plano complejo**.

![El plano complejo](/content/figures/matematicas-base/m10-plano-complejo.svg)

**Operaciones** (trata \(j\) como una letra y, al final, cambia \(j^2\) por \(-1\)):

- **Suma:** parte real con real e imaginaria con imaginaria. \((3 + 2j) + (1 - 5j) = 4 - 3j\).
- **Producto:** distribuye. \((3 + 2j)(1 - 5j) = 3 - 15j + 2j - 10j^2 = 3 - 13j + 10 = 13 - 13j\).
- **Conjugado:** cambia el signo de la parte imaginaria. \(\overline{3 + 4j} = 3 - 4j\). Un número por su conjugado siempre da real: \((3 + 4j)(3 - 4j) = 9 + 16 = 25\).
- **División:** multiplica arriba y abajo por el conjugado del denominador (igual que racionalizar):

\[
\frac{2 + 3j}{1 - j} = \frac{(2 + 3j)(1 + j)}{(1 - j)(1 + j)} = \frac{2 + 2j + 3j - 3}{2} = \frac{-1 + 5j}{2} = -0{,}5 + 2{,}5j
\]

**Multiplicar por \(j\) es girar 90°.** \(j\cdot 1 = j\), \(j\cdot j = -1\), \(j\cdot(-1) = -j\), \(j\cdot(-j) = 1\). Cuatro giros de 90° vuelven al inicio. Por eso \(j^3 = -j\) y \(j^4 = 1\).

![Multiplicar por j gira 90 grados](/content/figures/matematicas-base/m10-rotacion-j.svg)

Esta idea de giro es exactamente lo que hace una bobina con la corriente: la desfasa 90°.

#### Ejemplos

> **Error común:** en el producto, dejar \(-10j^2\) como \(-10\). Recuerda que \(j^2 = -1\), así que \(-10j^2 = +10\).

#### Comprueba que funciona

Calcula \(\dfrac{10}{3 + 4j}\).

<details>
<summary>Ver solución</summary>

Multiplica por el conjugado: \(\dfrac{10(3 - 4j)}{9 + 16} = \dfrac{30 - 40j}{25} = \mathbf{1{,}2 - 1{,}6j}\).

</details>

### Tema 3: Raíces complejas de la cuadrática · Aplicación · 30 min

#### Explicación

> 📖 Zill & Dewar 3.4 (PDF 159). Estudia el **Ejemplo 3.4.7** (soluciones complejas de una cuadrática).

**Para qué sirve:** cuando el discriminante es negativo, las raíces son complejas, y en Control su parte real dice **qué tan rápido** se apaga la oscilación y su parte imaginaria **a qué ritmo** oscila.

**Con \(j\), la raíz de un negativo existe:** \(\sqrt{-16} = \sqrt{16}\cdot\sqrt{-1} = 4j\).

![Parábola con discriminante negativo sin cruces en el eje real y su par de raíces complejas conjugadas en el plano complejo](/content/figures/math-editorial/mb-m5-raices-complejas-cuadratica.svg)

#### Ejemplos

**Ejemplo resuelto.** \(s^2 + 2s + 5 = 0\).

1. \(a = 1\), \(b = 2\), \(c = 5\). \(\Delta = 4 - 20 = -16\).
2. \(s = \dfrac{-2 \pm\sqrt{-16}}{2} = \dfrac{-2 \pm 4j}{2} = \mathbf{-1 \pm 2j}\).

Las dos raíces son **conjugadas**: siempre salen en pareja cuando el polinomio tiene coeficientes reales.

**Comprobación por completar el cuadrado:** \(s^2 + 2s + 5 = (s + 1)^2 + 4\) (lo viste en el Taller 2). Igualando a cero: \((s + 1)^2 = -4 \Rightarrow s + 1 = \pm 2j\). ✓

**Lo que significan:** parte real \(-1\) → la respuesta decae como \(e^{-t}\); parte imaginaria \(2\) → oscila con frecuencia angular \(2\ \text{rad/s}\). Lo comprobarás en el Capítulo 6 (exponenciales) y en Control.

#### Comprueba que funciona

Resuelve \(x^2 - 2x + 5 = 0\).

<details>
<summary>Ver solución</summary>

\(\Delta = 4 - 20 = -16\). \(x = \dfrac{2 \pm 4j}{2} = \mathbf{1 \pm 2j}\). Parte real **positiva**: en un sistema, crecería en vez de apagarse (inestable).

</details>

## Taller 5: Los cuatro comportamientos de un circuito RLC

> **Qué vas a resolver:** un circuito RLC en serie con \(L = 1\ \text{H}\) y \(C = 0{,}25\ \text{F}\) tiene como **polinomio característico** \(s^2 + Rs + 4\). Cambiando solo la resistencia \(R\), el circuito se comporta de cuatro formas distintas. Vas a predecir cada una con la fórmula cuadrática, y después a calcular una corriente alterna con complejos.
> **Tiempo:** 60 min · **Material:** cuaderno. Todos los resultados fueron verificados.

[Laboratorio interactivo: mueve R y mira moverse las raíces (Pestaña 6)](/visuals/temas/ingenieria/matematicas-base-lab.html#raices)

### Paso 0. De dónde sale el polinomio

Para un RLC en serie, el polinomio es \(s^2 + \frac{R}{L}s + \frac{1}{LC}\). Con \(L = 1\) y \(C = 0{,}25\): \(\frac{1}{LC} = \frac{1}{0{,}25} = 4\). Queda \(s^2 + Rs + 4\). Sus raíces se llaman **polos** del circuito.

### Paso 1. R = 5 Ω: sobreamortiguado

\(s^2 + 5s + 4\). \(\Delta = 25 - 16 = 9 > 0\).

\[
s = \frac{-5 \pm 3}{2} \;\Rightarrow\; s_1 = -1, \quad s_2 = -4
\]

Comprueba factorizando: \((s + 1)(s + 4) = s^2 + 5s + 4\). ✓ Dos polos reales negativos: el circuito vuelve al reposo **sin oscilar**, pero lentamente (le pesa el polo en \(-1\)).

### Paso 2. R = 4 Ω: amortiguamiento crítico

\(s^2 + 4s + 4\). \(\Delta = 16 - 16 = 0\).

\[
s = \frac{-4}{2} = -2 \quad (\text{raíz doble}), \qquad s^2 + 4s + 4 = (s + 2)^2
\]

Es el caso frontera: la vuelta al reposo **más rápida posible sin oscilar**. Muchos sistemas de control se diseñan cerca de aquí.

### Paso 3. R = 2 Ω: subamortiguado

\(s^2 + 2s + 4\). \(\Delta = 4 - 16 = -12 < 0\).

\[
s = \frac{-2 \pm\sqrt{-12}}{2} = \frac{-2 \pm 2\sqrt{3}\,j}{2} = -1 \pm\sqrt{3}\,j \approx -1 \pm 1{,}73j
\]

Polos complejos con parte real negativa: el circuito **oscila** a unos \(1{,}73\ \text{rad/s}\) mientras la oscilación se apaga como \(e^{-t}\).

### Paso 4. R = 0: oscilación permanente

\(s^2 + 4 = 0 \Rightarrow s^2 = -4 \Rightarrow s = \pm 2j\).

Parte real **cero**: no hay nada que disipe energía, así que oscila para siempre a \(2\ \text{rad/s}\). Es un circuito LC ideal. (Si alguna vez la parte real fuera positiva, la oscilación **crecería**: el sistema sería inestable).

### Paso 5. Resume en una tabla

| R | \(\Delta\) | Polos | Comportamiento |
|---|---|---|---|
| 5 Ω | 9 | \(-1,\ -4\) | sobreamortiguado |
| 4 Ω | 0 | \(-2\) doble | crítico |
| 2 Ω | \(-12\) | \(-1 \pm 1{,}73j\) | subamortiguado |
| 0 Ω | \(-16\) | \(\pm 2j\) | oscilación sin fin |

La frontera entre «oscila» y «no oscila» está donde \(\Delta = 0\): \(R^2 = 16\), o sea \(R = 4\ \Omega\). Acabas de calcular la **resistencia crítica** del circuito sin resolver ninguna ecuación diferencial.

### Paso 6. Corriente alterna con complejos

Otro circuito: una resistencia de \(3\ \Omega\) en serie con una bobina cuya impedancia a cierta frecuencia es \(4j\ \Omega\). La impedancia total es \(Z = 3 + 4j\). Con una tensión \(V = 10\ \text{V}\), la ley de Ohm en alterna es \(I = \frac{V}{Z}\):

\[
I = \frac{10}{3 + 4j} = \frac{10(3 - 4j)}{(3 + 4j)(3 - 4j)} = \frac{30 - 40j}{25} = \mathbf{1{,}2 - 1{,}6j\ \text{A}}
\]

Su tamaño (módulo) es \(|I| = \sqrt{1{,}2^2 + 1{,}6^2} = \sqrt{4} = \mathbf{2\ A}\). Es lo mismo que \(\frac{10}{|Z|} = \frac{10}{\sqrt{9 + 16}} = \frac{10}{5}\). ✓ La parte imaginaria negativa indica que la corriente va **retrasada** respecto a la tensión, como pasa siempre en una bobina. En el Capítulo 7 medirás ese retraso en grados.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| En el Paso 1 te da \(s = 1\) y \(s = 4\) | Olvidaste el signo de \(-b\) | La fórmula empieza con \(-b = -5\). |
| \(\Delta\) del Paso 3 te da \(20\) | Calculaste \(b^2 + 4ac\) | Es **menos** \(4ac\): \(4 - 16\). |
| \(\sqrt{-12} = -2\sqrt{3}\) | Sacaste el signo fuera de la raíz | \(\sqrt{-12} = \sqrt{12}\,j = 2\sqrt{3}\,j\). |
| En el Paso 6 queda \(j\) en el denominador | No multiplicaste por el conjugado | Multiplica arriba y abajo por \(3 - 4j\). |
| \((3 + 4j)(3 - 4j) = 9 - 16\) | Olvidaste que \(-16j^2 = +16\) | Un número por su conjugado da la suma de cuadrados: 25. |

### Retos para afianzar

1. Con el mismo circuito, ¿para qué \(R\) los polos serían \(-1 \pm j\)? (Pista: \((s + 1)^2 + 1\) expandido.) ¿Qué valor tendría \(\frac{1}{LC}\) en ese caso?
2. Calcula la corriente si la bobina se cambia por un condensador de impedancia \(-4j\ \Omega\). ¿Qué cambia en el signo de la parte imaginaria?
3. Calcula \(j^{7}\) usando que los giros se repiten cada 4.

<details>
<summary>Ver las respuestas</summary>

1. \((s+1)^2+1 = s^2+2s+2\). Comparando con \(s^2+Rs+\frac{1}{LC}\): \(R = 2\ \Omega\) y \(\frac{1}{LC} = 2\). Con \(L = 1\) H, hay que cambiar también el condensador a \(C = 0{,}5\) F; solo con \(R\) no se puede.
2. \(I = \frac{10}{3-4j} = \frac{10(3+4j)}{25} = 1{,}2+1{,}6j\) A. El módulo sigue siendo 2 A, pero la parte imaginaria es **positiva**: la corriente va adelantada, como siempre en un condensador.
3. \(7 = 4+3\), así que \(j^7 = j^3 = j^2\cdot j = -j\).

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Resuelve \(x^2 - 6x + 5 = 0\) por factorización y comprueba con la fórmula general.

<details>
<summary>Ver solución paso a paso</summary>

1. Producto 5, suma \(-6\): \(-1\) y \(-5\). \((x - 1)(x - 5) = 0 \Rightarrow x = 1\) o \(x = 5\).
2. Fórmula: \(\Delta = 36 - 20 = 16\); \(x = \frac{6 \pm 4}{2}\) → 5 y 1. ✓

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Calcula \((2 - j)(3 + 2j)\).

<details>
<summary>Ver solución paso a paso</summary>

1. Distribuye: \(6 + 4j - 3j - 2j^2\).
2. \(-2j^2 = +2\): \(6 + 2 + j = \mathbf{8 + j}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Resuelve \(x^2 + 4x + 1 = 0\) completando el cuadrado.

<details>
<summary>Ver solución paso a paso</summary>

1. \(x^2 + 4x = -1\).
2. Suma \((4/2)^2 = 4\): \((x + 2)^2 = 3\).
3. \(x = -2 \pm\sqrt{3}\), es decir \(x \approx -0{,}27\) y \(x \approx -3{,}73\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Calcula \(\dfrac{2 + 3j}{1 - j}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Multiplica por el conjugado \(1 + j\): numerador \((2 + 3j)(1 + j) = 2 + 2j + 3j - 3 = -1 + 5j\); denominador \(1 + 1 = 2\).
2. \(\mathbf{-0{,}5 + 2{,}5j}\).

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Halla los polos de \(s^2 + 6s + 13\) y di si el sistema oscila y si es estable.

<details>
<summary>Ver solución paso a paso</summary>

1. \(\Delta = 36 - 52 = -16\).
2. \(s = \frac{-6 \pm 4j}{2} = \mathbf{-3 \pm 2j}\).
3. Complejos → **oscila**; parte real negativa → **estable**, y se apaga más rápido que el caso \(-1 \pm 2j\) porque \(-3\) está más a la izquierda.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «\(s^2 + 9 = 0 \Rightarrow s = \pm 3\)».

<details>
<summary>Ver solución paso a paso</summary>

1. Prueba \(s = 3\): \(9 + 9 = 18 \neq 0\).
2. Correcto: \(s^2 = -9 \Rightarrow s = \pm 3j\). Un sistema con estos polos oscila sin apagarse a \(3\ \text{rad/s}\).

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 3.3 Ecuaciones cuadráticas | 152 | 1–16 factorizando · 17–22 raíz cuadrada · 27–34 completando el cuadrado · 35–46 fórmula general · 57–62 aplicaciones | 1–15, 27–33 y 35–45 impares | 732 |
| 3.4 Números complejos | 160 | 1–10 potencias de i · 11–56 operar · 57–76 ecuaciones | 1–9 y 11–55 impares | 732 |

## Autoevaluación del capítulo

```practica
id: cuad-raiz
pregunta: Resuelve \(x^2-5x+6=0\). ¿Cuál es la raíz mayor?
respuesta: 3
unidad: 
tolerancia: 0
pista: Factoriza \((x-2)(x-3)=0\).
solucion: Raíces 2 y 3; la mayor es 3.
paso: Raíces 2 y 3; la mayor es 3.
paso: Resultado comprobado: 3.
```

```practica
id: j2
pregunta: ¿Cuánto vale \(j^2\) (unidad imaginaria)?
respuesta: -1
unidad: 
tolerancia: 0
pista: Por definición \(j=\sqrt{-1}\).
solucion: \(j^2=-1\).
paso: \(j^2=-1\).
paso: Resultado comprobado: -1.
```

```practica
id: mod-complejo
pregunta: ¿Cuál es el módulo \(|3+4j|\)?
respuesta: 5
unidad: 
tolerancia: 1%
pista: \(|a+bj|=\sqrt{a^2+b^2}\).
solucion: \(\sqrt{9+16}=5\).
paso: \(\sqrt{9+16}=5\).
paso: Resultado comprobado: 5.
```
