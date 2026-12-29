# Módulo 3: Ecuaciones y despeje de fórmulas

Una ecuación es una pregunta: ¿qué valor hace verdadera esta igualdad? En ingeniería casi nunca te dan la fórmula «al derecho»: sabes la corriente que quieres y necesitas la resistencia; sabes la frecuencia y buscas el condensador. Este capítulo te enseña a despejar **cualquier** letra con seguridad y a detectar soluciones falsas. Cierra con el **Taller 3**: diseñar un circuito eligiendo los componentes a partir de lo que quieres que haga.

> 📖 **Lee en tu libro:** Zill & Dewar, capítulo 3, secciones 3.1 y 3.2 (PDF 128–143), y 3.3 para despejar con cuadrados.

**Vienes de:** [Módulo 2: Expresiones algebraicas, productos notables y factorización](/curso/matematicas-base/2).

**Sigues con:** [Módulo 4: Sistemas de ecuaciones 2×2 y 3×3](/curso/matematicas-base/4).

## Aprende construyendo

### Tema 1: La ecuación lineal y las operaciones que la conservan · Fundamentos · 35 min

#### Explicación

> 📖 Zill & Dewar 3.1 (PDF 128–132). Estudia los **Ejemplos 3.1.1–3.1.6** (comprobar, identidad o condicional, ecuaciones lineales y multiplicar por una variable).

**Para qué sirve:** cada vez que aplicas la ley de Ohm o Kirchhoff y queda una sola incógnita, tienes una ecuación lineal.

**La idea de la balanza.** Una ecuación es una balanza en equilibrio. Puedes hacer **lo mismo a ambos lados** y sigue en equilibrio: sumar, restar, multiplicar o dividir (por algo distinto de cero). El objetivo es dejar la incógnita sola en un lado.

![Equivalencia de una ecuación lineal como balanza en equilibrio: toda operación se aplica a ambos miembros](/content/figures/math-editorial/mb-m3-ecuacion-balanza.svg)

#### Ejemplos

**Ejemplo resuelto.** \(3x - 7 = x + 5\).

1. Resta \(x\) a ambos lados para juntar las \(x\): \(2x - 7 = 5\).
2. Suma 7 a ambos lados: \(2x = 12\).
3. Divide ambos lados entre 2: \(x = \mathbf{6}\).
4. **Comprueba en la original:** \(3(6) - 7 = 11\) y \(6 + 5 = 11\). ✓

**Con fracciones: elimínalas primero.** \(\dfrac{x}{3} + \dfrac{x}{4} = 14\). Multiplica **todo** por el MCM (12):

\[
12\cdot\frac{x}{3} + 12\cdot\frac{x}{4} = 12\cdot 14 \;\Rightarrow\; 4x + 3x = 168 \;\Rightarrow\; 7x = 168 \;\Rightarrow\; x = \mathbf{24}
\]

> **Error común:** multiplicar por el MCM solo un lado, o solo el primer término. Debe multiplicar **cada término** de ambos lados.

#### Comprueba que funciona

Resuelve \(2(x - 1) - 3(2 - x) = 7\).

<details>
<summary>Ver solución</summary>

Distribuye: \(2x - 2 - 6 + 3x = 7 \Rightarrow 5x - 8 = 7 \Rightarrow 5x = 15 \Rightarrow x = \mathbf{3}\). Comprobación: \(2(2) - 3(-1) = 4 + 3 = 7\). ✓

</details>

### Tema 2: Despejar una letra en una fórmula · Fundamentos · 45 min

#### Explicación

> 📖 Zill & Dewar 3.1 (PDF 132–133), apartado *Resolución de una variable*. Estudia el **Ejemplo 3.1.7**. La sección 3.2 (PDF 134–143) enseña a pasar de palabras a ecuación.

**Para qué sirve:** es la habilidad que más usarás en la carrera. La fórmula del libro tiene una letra despejada, pero tu problema pide otra.

**Método: deshacer en orden inverso.** Mira qué operaciones le hacen a la letra que buscas y deshazlas de **afuera hacia adentro**, como quitarte primero la chaqueta y después el saco.

![Método de capas inversas para despejar una variable en una fórmula física desmontando de afuera hacia adentro](/content/figures/math-editorial/mb-m3-despeje-capas.svg)

#### Ejemplos

**Ejemplo 1.** Despeja \(R\) en \(V = IR\). A \(R\) la multiplican por \(I\); deshazlo dividiendo: \(R = \dfrac{V}{I}\).

**Ejemplo 2.** Despeja \(V\) en \(P = \dfrac{V^2}{R}\).

1. A \(V\) le hicieron: elevar al cuadrado y luego dividir entre \(R\).
2. Deshaz la división multiplicando por \(R\): \(PR = V^2\).
3. Deshaz el cuadrado con raíz: \(V = \sqrt{PR}\) (tomamos la positiva porque es una magnitud).

**Ejemplo 3, el importante.** Despeja \(R_2\) en \(\dfrac{1}{R} = \dfrac{1}{R_1} + \dfrac{1}{R_2}\).

1. Aísla el término que contiene \(R_2\): \(\dfrac{1}{R_2} = \dfrac{1}{R} - \dfrac{1}{R_1}\).
2. Resta las fracciones con denominador común \(RR_1\): \(\dfrac{1}{R_2} = \dfrac{R_1 - R}{RR_1}\).
3. Voltea ambos lados: \(\boxed{R_2 = \dfrac{R\,R_1}{R_1 - R}}\).

**Comprobación con números:** si \(R_1 = 3\) y queremos \(R = 2\), entonces \(R_2 = \frac{2\cdot 3}{3 - 2} = 6\). Y efectivamente \(\frac{1}{3} + \frac{1}{6} = \frac{1}{2}\). ✓

> **Error común:** «voltear» término a término: de \(\frac{1}{R} = \frac{1}{R_1} + \frac{1}{R_2}\) concluir \(R = R_1 + R_2\). Solo puedes voltear cuando a cada lado hay **una sola** fracción.

#### Comprueba que funciona

Despeja \(C\) en \(\tau = RC\), y \(I\) en \(P = I^2 R\).

<details>
<summary>Ver solución</summary>

\(C = \dfrac{\tau}{R}\). Para \(I\): divide entre \(R\) y saca raíz: \(I = \sqrt{\dfrac{P}{R}}\).

</details>

### Tema 3: Ecuaciones con raíces y soluciones falsas · Aplicación · 40 min

#### Explicación

> 📖 Las ecuaciones con raíces no tienen sección propia en Zill & Dewar; la idea de **solución extraña** aparece en el Ejemplo 7.3.6 (PDF 351). Para este tema, apóyate en los ejercicios propuestos de este capítulo.

**Para qué sirve:** al despejar fórmulas con raíces (valores eficaces, módulos, frecuencias) elevas al cuadrado, y ese paso puede **inventar** soluciones que no son reales. Debes saber detectarlas.

**Método.**

1. Aísla la raíz en un lado.
2. Eleva al cuadrado ambos lados.
3. Resuelve la ecuación que queda.
4. **Comprueba cada candidato en la ecuación original** y descarta los que no la cumplen.

**Por qué aparecen soluciones falsas.** Elevar al cuadrado no es reversible: \(3 = 3\) y \(-3 \neq 3\), pero \(3^2 = (-3)^2\). Al elevar, una ecuación falsa puede volverse verdadera.

![Gráfica de y = √(x+2) frente a y = x mostrando por qué elevar al cuadrado crea una solución extraña en la rama negativa](/content/figures/math-editorial/mb-m3-raices-solucion-extrana.svg)

#### Ejemplos

**Ejemplo resuelto.** \(\sqrt{x + 3} = x - 3\).

1. La raíz ya está aislada. Eleva: \(x + 3 = (x - 3)^2 = x^2 - 6x + 9\).
2. Pasa todo a un lado: \(0 = x^2 - 7x + 6\).
3. Factoriza (producto 6, suma \(-7\)): \((x - 1)(x - 6) = 0\). Candidatos: \(x = 1\) y \(x = 6\).
4. Comprueba:
   - \(x = 6\): \(\sqrt{9} = 3\) y \(6 - 3 = 3\). ✓ **Solución.**
   - \(x = 1\): \(\sqrt{4} = 2\) pero \(1 - 3 = -2\). ✗ **Falsa:** una raíz cuadrada nunca da negativo.

**Respuesta: \(x = 6\).**

> **Error común:** dar las dos soluciones sin comprobar. En un examen eso cuenta como error; en un diseño, te lleva a un componente que no existe.

#### Comprueba que funciona

Resuelve \(\sqrt{x + 5} + 1 = x\).

<details>
<summary>Ver solución</summary>

Aísla: \(\sqrt{x + 5} = x - 1\). Eleva: \(x + 5 = x^2 - 2x + 1 \Rightarrow x^2 - 3x - 4 = 0 \Rightarrow (x - 4)(x + 1) = 0\). Comprueba: \(x = 4\): \(\sqrt{9} + 1 = 4\) ✓. \(x = -1\): \(\sqrt{4} + 1 = 3 \neq -1\) ✗. **Solución: \(x = 4\).**

</details>

### Tema 4: Desigualdades: cuando la respuesta es un intervalo · Aplicación · 40 min

#### Explicación

**Para qué sirve:** en diseño casi nunca buscas un valor exacto, sino un rango: la corriente que no queme el LED o la temperatura segura de un motor.

**Los signos.** \(<\) menor que, \(>\) mayor que, \(\le\) menor o igual, \(\ge\) mayor o igual.

**Método.** Se despeja igual que una ecuación, con **una regla nueva**: al multiplicar o dividir por un número negativo, el signo de la desigualdad **se invierte**.

**Por qué se invierte.** \(2 < 5\) es verdad. Al multiplicar por \(-1\) quedan \(-2\) y \(-5\), y en la recta \(-2\) está a la derecha: \(-2 > -5\).

![Representación en la recta real de intervalos abiertos, cerrados y semiabiertos e inversión del signo al multiplicar por negativo](/content/figures/math-editorial/mb-m3-desigualdades-intervalos.svg)

#### Ejemplos

**Ejemplo resuelto 1.** \(7 - 3x \le 19\).

1. Resta 7: \(-3x \le 12\).
2. Divide entre \(-3\) e invierte: \(x \ge -4\). En intervalo: \([-4, \infty)\).
3. Comprueba con un valor de dentro, \(x = 0\): \(7 \le 19\) ✓. Con uno de fuera, \(x = -5\): \(22 \le 19\) es falso ✓.

**Ejemplo resuelto 2 (diseño).** Un LED de \(2\ \text{V}\) con una fuente de \(5\ \text{V}\) no puede pasar de \(20\ \text{mA}\). ¿Qué resistencias sirven?

1. \(\dfrac{3}{R} \le 0{,}020\).
2. Como \(R > 0\), multiplicar por \(R\) no invierte: \(3 \le 0{,}020\,R\).
3. \(R \ge 150\ \Omega\).

**Intervalos.** El corchete \([\,]\) incluye el extremo y el paréntesis \((\,)\) no lo incluye. El infinito siempre lleva paréntesis.

> **Error común:** multiplicar por una incógnita sin saber su signo. Si puede ser negativa, hay que separar los dos casos.

#### Comprueba que funciona

Resuelve \(-2 < 2x + 4 \le 10\).

<details>
<summary>Ver solución</summary>

Resta 4 en las tres partes: \(-6 < 2x \le 6\). Divide entre 2: \(-3 < x \le 3\), o sea \((-3, 3]\).

</details>

### Tema 5: Valor absoluto: distancia y tolerancia · Aplicación · 35 min

#### Explicación

![Valor absoluto como intervalo de tolerancia en la recta real](/content/figures/math-editorial/mb-valor-absoluto.svg)

Observa en la recta que `|x - c| <= delta` define una banda simétrica de ancho `2*delta` centrada en `c`.

**Para qué sirve:** para escribir tolerancias y errores de medida: «5 V con un error de 0,25 V como máximo».

**Qué es.** \(|x|\) es la distancia de \(x\) al cero, así que nunca es negativo: \(|3| = 3\) y \(|-3| = 3\). La distancia entre \(x\) y \(a\) es \(|x - a|\).

**Método.** Con \(k > 0\):

| Forma | Se convierte en |
|---|---|
| \(\lvert u \rvert = k\) | \(u = k\) o \(u = -k\) |
| \(\lvert u \rvert \le k\) | \(-k \le u \le k\) |
| \(\lvert u \rvert > k\) | \(u > k\) o \(u < -k\) |

**Por qué.** Estar a distancia \(k\) o menos del cero es quedar entre \(-k\) y \(k\). Estar más lejos es salir por uno de los dos lados.

#### Ejemplos

**Ejemplo resuelto 1.** \(|2x - 3| = 7\).

1. \(2x - 3 = 7 \Rightarrow x = 5\).
2. \(2x - 3 = -7 \Rightarrow x = -2\).

**Ejemplo resuelto 2 (tolerancia).** \(|V - 5| \le 0{,}25\).

1. \(-0{,}25 \le V - 5 \le 0{,}25\).
2. Suma 5: \(4{,}75 \le V \le 5{,}25\).

> **Error común:** resolver solo el caso positivo y perder la mitad de las soluciones. Y \(|u| = -2\) no tiene solución.

#### Comprueba que funciona

Resuelve \(|x + 1| > 4\).

<details>
<summary>Ver solución</summary>

\(x + 1 > 4\) o \(x + 1 < -4\): \(\;x > 3\) o \(x < -5\).

</details>

## Taller 3: Diseña un circuito despejando fórmulas

> **Qué vas a resolver:** en lugar de calcular qué hace un circuito, vas a **diseñarlo**: elegir los componentes para que haga lo que quieres. Cada paso es despejar una letra.
> **Tiempo:** 45–60 min · **Material:** cuaderno y calculadora. Todos los resultados fueron verificados.

[Laboratorio interactivo: balanza de ecuaciones y despeje (Pestaña 4)](/visuals/temas/ingenieria/matematicas-base-lab.html#despeje)

### Paso 0. Cómo leer cada paso

Te doy la fórmula física, el dato que quieres lograr y los que ya tienes. Tú despejas la letra que falta, sustituyes y **compruebas** metiendo el resultado en la fórmula original.

### Paso 1. Resistencia para un LED

Fuente de \(5\ \text{V}\), LED que se queda con \(2\ \text{V}\), y quieres que pasen \(20\ \text{mA}\). La fórmula es \(I = \dfrac{V_s - V_{\text{LED}}}{R}\). Despeja \(R\):

1. Multiplica por \(R\): \(IR = V_s - V_{\text{LED}}\).
2. Divide entre \(I\): \(R = \dfrac{V_s - V_{\text{LED}}}{I}\).
3. Sustituye: \(R = \dfrac{5 - 2}{0{,}020} = \dfrac{3}{0{,}02} = \mathbf{150\ \Omega}\).

**Comprobación:** \(\dfrac{3}{150} = 0{,}02\ \text{A} = 20\ \text{mA}\). ✓

### Paso 2. ¿Aguanta la resistencia?

\(P = I^2 R = (0{,}02)^2\cdot 150 = 0{,}0004\cdot 150 = \mathbf{0{,}06\ W}\). Una resistencia de \(\frac{1}{4}\ \text{W}\) (0,25 W) es suficiente.

### Paso 3. Divisor de tensión: de 12 V a 5 V

Tienes \(V_{\text{in}} = 12\ \text{V}\), \(R_1 = 7\ \text{k}\Omega\) y quieres \(V_{\text{out}} = 5\ \text{V}\). Fórmula: \(V_{\text{out}} = V_{\text{in}}\dfrac{R_2}{R_1 + R_2}\). Despeja \(R_2\):

1. Multiplica por \((R_1 + R_2)\): \(V_{\text{out}}(R_1 + R_2) = V_{\text{in}}R_2\).
2. Distribuye: \(V_{\text{out}}R_1 + V_{\text{out}}R_2 = V_{\text{in}}R_2\).
3. Junta los términos con \(R_2\) a un lado: \(V_{\text{out}}R_1 = V_{\text{in}}R_2 - V_{\text{out}}R_2 = R_2(V_{\text{in}} - V_{\text{out}})\).
4. Divide: \(R_2 = \dfrac{V_{\text{out}}R_1}{V_{\text{in}} - V_{\text{out}}}\).
5. Sustituye: \(R_2 = \dfrac{5\cdot 7}{12 - 5} = \dfrac{35}{7} = \mathbf{5\ k\Omega}\).

**Comprobación:** \(12\cdot\dfrac{5}{7 + 5} = 12\cdot\dfrac{5}{12} = 5\ \text{V}\). ✓ El paso 3 (sacar factor común \(R_2\)) es el truco clave cuando la letra aparece en dos sitios.

### Paso 4. La resistencia que falta en un paralelo

Tienes una de \(3\ \Omega\) y necesitas un equivalente de \(2\ \Omega\). Usa la fórmula despejada en el Tema 2:

\[
R_2 = \frac{R\,R_1}{R_1 - R} = \frac{2\cdot 3}{3 - 2} = \mathbf{6\ \Omega}
\]

**Comprobación:** \(\frac{3\cdot 6}{3 + 6} = \frac{18}{9} = 2\ \Omega\). ✓ Observa que si pidieras \(R = 4\ \Omega\) con \(R_1 = 3\ \Omega\), el denominador sería negativo: es **imposible**, porque un paralelo nunca supera a su resistencia menor. La fórmula despejada te avisa.

### Paso 5. Condensador para una frecuencia

Quieres que un circuito LC con \(L = 10\ \text{mH}\) resuene a \(f = 1\ \text{kHz}\). Fórmula: \(f = \dfrac{1}{2\pi\sqrt{LC}}\). Despeja \(C\):

1. Multiplica por \(2\pi\sqrt{LC}\) y divide entre \(f\): \(\sqrt{LC} = \dfrac{1}{2\pi f}\).
2. Eleva al cuadrado: \(LC = \dfrac{1}{(2\pi f)^2}\).
3. Divide entre \(L\): \(C = \dfrac{1}{(2\pi f)^2 L}\).
4. Sustituye: \(2\pi f \approx 6283{,}2\); \((6283{,}2)^2 \approx 3{,}948\times 10^{7}\); por \(L = 0{,}01\): \(3{,}948\times 10^{5}\).
5. \(C \approx \dfrac{1}{3{,}948\times 10^{5}} \approx 2{,}53\times 10^{-6}\ \text{F} = \mathbf{2{,}53\ \mu F}\).

Aquí elevaste al cuadrado, pero como \(f\), \(L\) y \(C\) son positivos no aparece ninguna solución falsa.

### Paso 6. Tensión eficaz a partir de la potencia

Un parlante de \(50\ \Omega\) debe recibir \(2\ \text{W}\). De \(P = \dfrac{V^2}{R}\): \(V = \sqrt{PR} = \sqrt{2\cdot 50} = \sqrt{100} = \mathbf{10\ V}\).

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(R = 250\ \Omega\) en el Paso 1 | Usaste \(5\ \text{V}\) en vez de \(5 - 2\) | La resistencia solo recibe la tensión que **sobra** después del LED. |
| \(R = 0{,}15\ \Omega\) | Usaste \(I = 20\) en vez de \(0{,}020\) | Convierte mA a A antes de sustituir. |
| En el Paso 3 no logras aislar \(R_2\) | Aparece en dos términos | Pásalos al mismo lado y saca \(R_2\) como factor común. |
| \(C\) da \(15{,}9\ \text{mF}\) | Olvidaste elevar \(2\pi f\) al cuadrado | Repite los pasos 5.2 y 5.4. |
| Un resultado negativo para un componente | El diseño pedido es imposible, o hay un error de signo | Comprueba primero el signo; si está bien, el requisito no se puede cumplir. |

### Retos para afianzar

1. Con una fuente de \(12\ \text{V}\) y el mismo LED a \(20\ \text{mA}\), ¿qué resistencia necesitas? ¿Qué potencia disipa? ¿Sirve una de \(\frac{1}{4}\ \text{W}\)?
2. Despeja \(f\) en \(X_C = \dfrac{1}{2\pi fC}\) y calcula a qué frecuencia un condensador de \(1\ \mu\text{F}\) tiene \(X_C = 100\ \Omega\).
3. Resuelve \(\sqrt{3x - 2} = x - 2\) y descarta la solución falsa.

<details>
<summary>Ver las respuestas</summary>

1. \(R = \frac{12-2}{0{,}02} = 500\ \Omega\) (la comercial más cercana es \(510\ \Omega\)). \(P = 10\cdot0{,}02 = 0{,}2\) W. Una de \(\frac14\) W sirve, pero trabaja al 80 % de su límite y se calienta: mejor una de \(\frac12\) W.
2. Multiplica por \(f\) y divide entre \(X_C\): \(f = \frac{1}{2\pi X_CC} = \frac{1}{2\pi\cdot100\cdot10^{-6}} = 1592\) Hz.
3. Eleva al cuadrado: \(3x-2 = x^2-4x+4\), o sea \(x^2-7x+6 = 0\), con \(x = 1\) y \(x = 6\). Prueba en la original: con 6, \(\sqrt{16} = 4\) ✓; con 1, \(\sqrt1 = 1\) pero \(1-2 = -1\) ✗. Solo vale \(x = 6\).

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Resuelve \(5x + 3 = 2x - 9\).

<details>
<summary>Ver solución paso a paso</summary>

1. Resta \(2x\): \(3x + 3 = -9\).
2. Resta 3: \(3x = -12\).
3. Divide entre 3: \(x = \mathbf{-4}\). Comprueba: \(5(-4) + 3 = -17\) y \(2(-4) - 9 = -17\). ✓

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Despeja \(I\) en \(V = IR\) y calcula \(I\) con \(V = 9\ \text{V}\), \(R = 3\ \text{k}\Omega\).

<details>
<summary>Ver solución paso a paso</summary>

1. \(I = \dfrac{V}{R}\).
2. \(I = \dfrac{9}{3000} = 0{,}003\ \text{A} = \mathbf{3\ mA}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Resuelve \(\dfrac{x - 1}{2} - \dfrac{x + 2}{3} = 1\).

<details>
<summary>Ver solución paso a paso</summary>

1. Multiplica todo por 6: \(3(x - 1) - 2(x + 2) = 6\).
2. Distribuye: \(3x - 3 - 2x - 4 = 6\).
3. \(x - 7 = 6 \Rightarrow x = \mathbf{13}\). Comprueba: \(\frac{12}{2} - \frac{15}{3} = 6 - 5 = 1\). ✓

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
Despeja \(R_1\) en \(V_{\text{out}} = V_{\text{in}}\dfrac{R_2}{R_1 + R_2}\).

<details>
<summary>Ver solución paso a paso</summary>

1. Multiplica por \((R_1 + R_2)\) y divide entre \(V_{\text{out}}\): \(R_1 + R_2 = \dfrac{V_{\text{in}}R_2}{V_{\text{out}}}\).
2. Resta \(R_2\): \(R_1 = \dfrac{V_{\text{in}}R_2}{V_{\text{out}}} - R_2 = \mathbf{R_2\left(\dfrac{V_{\text{in}}}{V_{\text{out}}} - 1\right)}\).
3. Comprueba con el Paso 3 del taller: \(5\left(\frac{12}{5} - 1\right) = 12 - 5 = 7\ \text{k}\Omega\). ✓

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Resuelve \(\sqrt{2x + 1} = 5\).

<details>
<summary>Ver solución paso a paso</summary>

1. Eleva: \(2x + 1 = 25\).
2. \(2x = 24 \Rightarrow x = \mathbf{12}\).
3. Comprueba: \(\sqrt{25} = 5\). ✓ Aquí no hay solución falsa porque el lado derecho (5) es positivo.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «De \(\frac{1}{R} = \frac{1}{4} + \frac{1}{12}\) deduzco \(R = 4 + 12 = 16\)».

<details>
<summary>Ver solución paso a paso</summary>

1. No se puede voltear término a término.
2. Suma primero: \(\frac{3}{12} + \frac{1}{12} = \frac{4}{12} = \frac{1}{3}\).
3. Ahora sí voltea: \(R = \mathbf{3\ \Omega}\), menor que \(4\ \Omega\), como debe ser en un paralelo.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos: son la práctica en volumen que hace falta para que salga solo. Los impares tienen respuesta al final del libro.

| Sección de Zill & Dewar | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 3.1 Ecuaciones | 133 | 1–6 ecuaciones equivalentes · 7–48 resolver · 55–66 despejar la variable indicada | 7–47 y 55–65 impares | 732 |
| 3.2 Traducción de palabras en una ecuación | 141 | 1–46 plantear y resolver | 1–25 impares | 732 |
| 3.3 Ecuaciones cuadráticas | 152 | 23–26 despejar x en fórmulas | 23, 25 | 732 |

## Autoevaluación del capítulo

```practica
id: ec-lineal
pregunta: Resuelve \(2x+3=11\).
respuesta: 4
unidad: 
tolerancia: 0
pista: Resta 3 y divide entre 2.
solucion: \(2x=8\Rightarrow x=4\).
paso: \(2x=8\Rightarrow x=4\).
paso: Resultado comprobado: 4.
```

```practica
id: despeje
pregunta: De \(V=IR\), despeja \(R\) con \(V=12\), \(I=3\).
respuesta: 4
unidad: 
tolerancia: 1%
pista: \(R=V/I\).
solucion: \(R=12/3=4\).
paso: \(R=12/3=4\).
paso: Resultado comprobado: 4.
```
