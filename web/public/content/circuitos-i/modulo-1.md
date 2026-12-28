# Módulo 1: Leyes básicas: Ohm, Kirchhoff, divisores y reducción de redes

Con solo dos leyes, la de Ohm y las de Kirchhoff, se puede analizar cualquier circuito de resistencias. En este capítulo las aprendes, deduces de ellas las reglas de serie y paralelo y los divisores de tensión y de corriente, y reduces redes complicadas a una sola resistencia, incluida la transformación estrella-delta. Cierra con el **Taller 1**: resolver cuatro circuitos reales y comprobar que la carga se conserva en cada nodo.

> 📖 **Lee en tu libro:** Alexander y Sadiku, capítulo 2, «Leyes básicas» (PDF 47–76).

**Necesitas:** el [capítulo 0](/curso/circuitos-i/0) (convención pasiva de signos) y despejar ecuaciones lineales ([Matemáticas Base, capítulo 3](/curso/matematicas-base/3)).

**Al terminar podrás:**
- Usar la ley de Ohm y calcular la potencia que disipa una resistencia.
- Identificar nodos, ramas y lazos, y escribir la LKC y la LKV con los signos correctos.
- Calcular resistencias equivalentes en serie y en paralelo, y aplicar los divisores de tensión y de corriente.
- Reducir una red mixta y convertir estrella en delta y viceversa.

**Vienes de:** [Módulo 0: Conceptos básicos: carga, corriente, tensión, potencia y energía](/curso/circuitos-i/0).

**Sigues con:** [Módulo 2: Métodos de análisis: nodos y mallas](/curso/circuitos-i/2).

## Aprende construyendo

### Tema 1: La ley de Ohm · Fundamentos · 30 min

#### Explicación

> 📖 Alexander y Sadiku 2.2 (PDF 48–51). Estudia los **Ejemplos 2.1 a 2.3** (PDF 51–52).

**Para qué sirve:** es la relación que usarás miles de veces: cuánta corriente toma un LED con su resistencia, cuánto cae la tensión en un cable largo.

**La idea:** en un resistor, la tensión es proporcional a la corriente:

\[
\boxed{v = i\,R}
\]

**La resistencia** \(R\) se mide en ohmios (Ω) y depende del material y de la forma: \(R = \rho\,\frac{\ell}{A}\). Un cable más largo resiste más; uno más grueso, menos. Su inverso es la **conductancia**, \(G = 1/R\), en siemens (S).

**Dos casos extremos:**
- **Cortocircuito** (\(R = 0\)): la tensión es cero, pase la corriente que pase.
- **Circuito abierto** (\(R = \infty\)): la corriente es cero, haya la tensión que haya.

**Potencia en un resistor** (sustituyendo Ohm en \(p = vi\)):

\[
\boxed{p = v\,i = i^2 R = \frac{v^2}{R}}
\]

Siempre es positiva: un resistor **solo** absorbe energía, y la convierte en calor.

> **Error común:** aplicar \(v = iR\) con la corriente entrando por el terminal negativo. Con la convención pasiva (corriente entrando por el +) la ley es \(v = iR\); si dibujaste la corriente al revés, queda \(v = -iR\).

#### Ejemplos

```practica
id: ohm-1
pregunta: Una resistencia de \(2\ \text{k}\Omega\) tiene \(10\ \text{V}\) entre sus terminales. ¿Qué corriente circula?
respuesta: 5
unidad: mA
tolerancia: 1%
pista: \(I = V/R\); pasa los kΩ a Ω.
solucion: \(I = 10 / 2000 = 0{,}005\ \text{A} = 5\ \text{mA}\).
paso: \(I = 10 / 2000 = 0{,}005\ \text{A} = 5\ \text{mA}\).
paso: Resultado comprobado: 5.
```

```practica
id: ohm-potencia
pregunta: Un resistor de \(100\ \Omega\) lleva \(0{,}2\ \text{A}\). ¿Qué potencia disipa? Si es de \(\tfrac{1}{4}\ \text{W}\), ¿aguanta?
respuesta: 4
unidad: W
pista: Usa \(p = i^2 R\).
solucion: \(p = 0{,}2^2 \cdot 100 = 4\ \text{W}\). Un resistor de 1/4 W se quemaría: necesitas uno de 5 W o más.
paso: \(p = 0{,}2^2 \cdot 100 = 4\ \text{W}\). Un resistor de 1/4 W se quemaría: necesitas uno de 5 W o más.
paso: Resultado comprobado: 4.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «La ley de Ohm»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Nodos, ramas y lazos · Fundamentos · 20 min

#### Explicación

> 📖 Alexander y Sadiku 2.3 (PDF 52–53). Estudia el **Ejemplo 2.4** (PDF 53).

**Para qué sirve:** antes de escribir ecuaciones hay que saber cuántas incógnitas tiene el circuito.

**Las definiciones:**
- **Rama:** un solo elemento (una fuente o una resistencia).
- **Nodo:** el punto de unión entre dos o más ramas. Todo un cable sin elementos es **un solo nodo**, aunque se dibuje largo y con varias esquinas.
- **Lazo:** cualquier camino cerrado que no pasa dos veces por el mismo nodo.

**La relación fundamental:** una red con \(b\) ramas, \(n\) nodos y \(\ell\) lazos independientes cumple

\[
b = \ell + n - 1
\]

**Serie y paralelo:** dos elementos están en **serie** si comparten un solo nodo y nada más sale de él (llevan la misma corriente). Están en **paralelo** si se conectan a los mismos dos nodos (tienen la misma tensión).

> **Error común:** contar cada esquina del dibujo como un nodo. Un nodo incluye todos los cables que lo unen sin pasar por ningún elemento.

#### Ejemplos

```practica
id: nodos-1
pregunta: Un circuito tiene 5 ramas y 3 nodos. ¿Cuántos lazos independientes tiene?
respuesta: 3
pista: Despeja de \(b = \ell + n - 1\).
solucion: \(\ell = b - n + 1 = 5 - 3 + 1 = 3\).
paso: \(\ell = b - n + 1 = 5 - 3 + 1 = 3\).
paso: Resultado comprobado: 3.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Nodos, ramas y lazos»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Las leyes de Kirchhoff · Fundamentos · 45 min

#### Explicación

> 📖 Alexander y Sadiku 2.4 (PDF 54–58). Estudia los **Ejemplos 2.5 a 2.8** (PDF 56–58).

**Para qué sirve:** la ley de Ohm describe un elemento; las de Kirchhoff describen cómo se conectan. Juntas resuelven cualquier circuito.

**Ley de corrientes de Kirchhoff (LKC):** la suma de las corrientes que **entran** a un nodo es igual a la suma de las que **salen**:

\[
\boxed{\sum i_{\text{entran}} = \sum i_{\text{salen}}}
\]

Viene de la **conservación de la carga**: en un nodo no se puede acumular carga, así que lo que entra tiene que salir.

**Ley de tensiones de Kirchhoff (LKV):** la suma algebraica de las tensiones alrededor de cualquier lazo cerrado es cero:

\[
\boxed{\sum_{\text{lazo}} v = 0}
\]

Viene de la **conservación de la energía**: si recorres un camino cerrado y vuelves al punto de partida, regresas al mismo potencial.

**Cómo aplicar la LKV sin errores de signo:** recorre el lazo en un sentido. Al llegar a cada elemento, escribe su tensión con el signo del **primer terminal que encuentras**: \(+v\) si entras por el +, \(-v\) si entras por el −.

![Circuito para aplicar las leyes de Kirchhoff: fuentes de 12 V y 4 V con resistores de 2 Ω, 4 Ω y 2 Ω](/content/figures/circuitos/c04-kirchhoff.svg)

**Ejemplo con la figura:** llama \(V_A\) a la tensión del nodo A respecto a tierra. La LKC en A (todo lo que sale suma cero):

\[
\frac{V_A - 12}{2} + \frac{V_A}{4} + \frac{V_A - 4}{2} = 0 \;\Rightarrow\; V_A = 6{,}4\ \text{V}
\]

Por el resistor de 4 Ω bajan \(6{,}4/4 = 1{,}6\ \text{A}\). Esto lo comprobarás en el taller.

> **Error común:** mezclar convenciones en la misma ecuación (unas corrientes como «entrando» y otras como «saliendo»). Elige una sola y respétala en todo el nodo.

#### Ejemplos

```practica
id: lkc-1
pregunta: A un nodo entran \(3\ \text{A}\) y \(5\ \text{A}\), y salen \(2\ \text{A}\) por una rama y una corriente \(I\) por otra. ¿Cuánto vale \(I\)?
respuesta: 6
unidad: A
pista: Lo que entra es igual a lo que sale.
solucion: \(3 + 5 = 2 + I\), así que \(I = 6\ \text{A}\).
paso: \(3 + 5 = 2 + I\), así que \(I = 6\ \text{A}\).
paso: Resultado comprobado: 6.
```

```practica
id: lkv-1
pregunta: En un lazo hay una fuente de \(24\ \text{V}\) y dos resistencias en serie. Una tiene \(10\ \text{V}\). ¿Cuánta tensión tiene la otra?
respuesta: 14
unidad: V
pista: Las caídas en las resistencias suman lo que sube la fuente.
solucion: \(-24 + 10 + V = 0\), así que \(V = 14\ \text{V}\).
paso: \(-24 + 10 + V = 0\), así que \(V = 14\ \text{V}\).
paso: Resultado comprobado: 14.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Las leyes de Kirchhoff»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Serie, paralelo y divisores · Fundamentos · 45 min

#### Explicación

> 📖 Alexander y Sadiku 2.5 y 2.6 (PDF 59–65). Estudia los **Ejemplos 2.9 a 2.13** (PDF 62–65).

**Para qué sirve:** reducir un circuito a menos elementos y calcular de un solo paso la tensión o la corriente que te interesa. Un divisor de tensión es el corazón de un potenciómetro y del acondicionamiento de casi todos los sensores.

**Serie:** misma corriente; las resistencias **se suman**.

\[
R_{\text{eq}} = R_1 + R_2 + \cdots + R_N
\]

**Divisor de tensión:** la tensión se reparte en proporción a cada resistencia:

\[
\boxed{v_n = \frac{R_n}{R_1 + R_2 + \cdots + R_N}\,v}
\]

![Divisor de tensión: 12 V sobre 2 kΩ y 4 kΩ](/content/figures/circuitos/c02-divisor-voltaje.svg)

En la figura: \(V_o = 12 \cdot \frac{4}{2 + 4} = 8\ \text{V}\).

**Paralelo:** misma tensión; las **conductancias** se suman:

\[
\frac{1}{R_{\text{eq}}} = \frac{1}{R_1} + \frac{1}{R_2} + \cdots \qquad \text{con dos: } R_{\text{eq}} = \frac{R_1 R_2}{R_1 + R_2}
\]

El equivalente en paralelo es **siempre menor** que la menor de las resistencias.

**Divisor de corriente (dos ramas):** la corriente prefiere el camino de menor resistencia, así que cada rama se lleva la fracción que corresponde a la **otra** resistencia:

\[
\boxed{i_1 = \frac{R_2}{R_1 + R_2}\,i} \qquad i_2 = \frac{R_1}{R_1 + R_2}\,i
\]

![Divisor de corriente: 6 A entre 3 Ω y 6 Ω](/content/figures/circuitos/c03-divisor-corriente.svg)

En la figura: por la de 3 Ω pasan \(6 \cdot \frac{6}{9} = 4\ \text{A}\), y por la de 6 Ω, 2 A.

> **Error común:** en el divisor de corriente, poner la misma resistencia arriba (como en el de tensión). Para la corriente va la **otra**: por eso la rama de menor resistencia se lleva más.

#### Ejemplos

```practica
id: divisor-v
pregunta: Un divisor tiene \(R_1 = 10\ \text{k}\Omega\) arriba y \(R_2 = 5\ \text{k}\Omega\) abajo, alimentado con \(9\ \text{V}\). ¿Cuánta tensión hay en \(R_2\)?
respuesta: 3
unidad: V
pista: \(v_2 = \frac{R_2}{R_1 + R_2}\,v\).
solucion: \(9 \cdot \frac{5}{15} = 3\ \text{V}\).
paso: \(9 \cdot \frac{5}{15} = 3\ \text{V}\).
paso: Resultado comprobado: 3.
```

```practica
id: paralelo-1
pregunta: ¿Cuánto vale el equivalente de \(6\ \Omega\) en paralelo con \(3\ \Omega\)?
respuesta: 2
unidad: Ω
pista: Producto sobre suma.
solucion: \(\frac{6 \cdot 3}{6 + 3} = 2\ \Omega\), menor que la menor (3 Ω), como debe ser.
paso: \(\frac{6 \cdot 3}{6 + 3} = 2\ \Omega\), menor que la menor (3 Ω), como debe ser.
paso: Resultado comprobado: 2.
```

```practica
id: divisor-i
pregunta: Entran \(10\ \text{mA}\) a dos resistencias en paralelo de \(1\ \text{k}\Omega\) y \(4\ \text{k}\Omega\). ¿Cuánta corriente pasa por la de \(1\ \text{k}\Omega\)?
respuesta: 8
unidad: mA
pista: Por la de 1 kΩ va la fracción \(\frac{4}{1+4}\).
solucion: \(10 \cdot \frac{4}{5} = 8\ \text{mA}\). Por la de 4 kΩ van los 2 mA restantes.
paso: \(10 \cdot \frac{4}{5} = 8\ \text{mA}\). Por la de 4 kΩ van los 2 mA restantes.
paso: Resultado comprobado: 8.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Serie, paralelo y divisores»:** revisa signos, unidades y cada paso algebraico.

### Tema 5: Reducción de redes y transformación estrella-delta · Aplicación · 45 min

#### Explicación

> 📖 Alexander y Sadiku 2.7 (PDF 66–69). Estudia los **Ejemplos 2.14 y 2.15** (PDF 68–69).

**Para qué sirve:** hay redes en las que ningún par de resistencias está en serie ni en paralelo, como el puente de Wheatstone (el circuito de las galgas extensiométricas y de muchos sensores). Ahí la transformación estrella-delta desbloquea la reducción.

**Reducir una red mixta:** se empieza por el extremo más alejado de la fuente y se va combinando hacia ella.

![Red mixta: 18 V, 4 Ω en serie, luego 12 Ω en paralelo con 2 Ω + 4 Ω](/content/figures/circuitos/c03-red-mixta.svg)

En la figura: \(2 + 4 = 6\ \Omega\); luego \(12 \parallel 6 = 4\ \Omega\); luego \(4 + 4 = 8\ \Omega\). La fuente entrega \(18/8 = 2{,}25\ \text{A}\).

**Delta (Δ) a estrella (Y):** cada resistencia de la estrella es el **producto de las dos del delta que tocan ese terminal** dividido entre la **suma de las tres**:

\[
R_1 = \frac{R_b R_c}{R_a + R_b + R_c}, \quad R_2 = \frac{R_c R_a}{R_a + R_b + R_c}, \quad R_3 = \frac{R_a R_b}{R_a + R_b + R_c}
\]

**Estrella a delta:** cada resistencia del delta es la **suma de los productos de a dos** dividida entre la resistencia de la estrella **opuesta**:

\[
R_a = \frac{R_1 R_2 + R_2 R_3 + R_3 R_1}{R_1}, \quad \text{y análogo para } R_b, R_c
\]

**Caso equilibrado:** si las tres son iguales, \(R_Y = R_\Delta/3\). Es el que más aparece en los motores y cargas trifásicas.

> **Error común:** aplicar estrella-delta sin marcar los tres terminales. Dibuja siempre los terminales con letras antes de convertir.

#### Ejemplos

```practica
id: ydelta-1
pregunta: Un delta equilibrado tiene tres resistencias de \(30\ \Omega\). ¿Cuánto vale cada resistencia de la estrella equivalente?
respuesta: 10
unidad: Ω
pista: En el caso equilibrado, \(R_Y = R_\Delta / 3\).
solucion: \(30/3 = 10\ \Omega\).
paso: \(30/3 = 10\ \Omega\).
paso: Resultado comprobado: 10.
```

```practica
id: mixta-1
pregunta: En la red mixta de la figura, ¿cuánta tensión queda sobre la resistencia de \(12\ \Omega\)?
respuesta: 9
unidad: V
pista: Con \(I = 2{,}25\ \text{A}\), la de 4 Ω de entrada se lleva \(4 \cdot 2{,}25\). El resto queda en el paralelo.
solucion: \(18 - 4 \cdot 2{,}25 = 9\ \text{V}\) (o \(2{,}25 \cdot 4\ \Omega\) del equivalente).
paso: \(18 - 4 \cdot 2{,}25 = 9\ \text{V}\) (o \(2{,}25 \cdot 4\ \Omega\) del equivalente).
paso: Resultado comprobado: 9.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Reducción de redes y transformación estrella-delta»:** revisa signos, unidades y cada paso algebraico.

### Tema 6: El multímetro y el osciloscopio · Aplicación · 40 min

#### Explicación

**Para qué sirve:** son los ojos del laboratorio. Sin medir no puedes saber si el circuito hace lo que calculaste.

| Quieres medir | Cómo se conecta | Cuidado |
|---|---|---|
| Voltaje | en **paralelo** con el elemento | elige DC o AC |
| Corriente | en **serie**, abriendo el circuito | usa la entrada de corriente |
| Resistencia | con la fuente **apagada** | suelta una pata del componente |

**El osciloscopio** dibuja el voltaje en el tiempo. El eje horizontal se ajusta en segundos por división y el vertical en volts por división. La pinza negra de la sonda va a tierra.

**Por qué el orden importa.** En modo corriente el multímetro es casi un cable: puesto en paralelo con una fuente hace un corto y quema su fusible.

#### Ejemplos

**Ejemplo resuelto.** Una onda ocupa 4 divisiones de alto pico a pico con 2 V/div, y un ciclo ocupa 5 divisiones con 0,2 ms/div.

1. \(V_{pp} = 4\cdot 2 = 8\) V, así que la amplitud es 4 V.
2. \(T = 5\cdot 0{,}2 = 1\) ms, así que \(f = 1\) kHz.
3. Si es senoidal, \(V_{rms} = 4/\sqrt2 \approx 2{,}83\) V, que es lo que marcaría el multímetro en AC.

> **Error común:** dejar las puntas en la entrada de corriente y luego medir un voltaje.

#### Comprueba que funciona

¿Cómo mides la corriente de un LED ya armado?

<details>
<summary>Ver solución</summary>

Abres el circuito en un punto de esa rama y pones el multímetro en serie, en modo corriente.

</details>

## Taller 1: Cuatro circuitos, dos leyes

> **Qué vas a hacer:** resolver a mano los divisores, la red mixta y el circuito de Kirchhoff de este capítulo, y luego comprobar todo con Python. Al final, verificar la transformación estrella-delta en un puente desequilibrado, resolviéndolo de dos formas distintas.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: serie y paralelo (Pestaña 2)](/visuals/temas/ingenieria/circuitos-dc-ac-lab.html#sp)

### Paso 1. Los dos divisores (a mano)

Tensión: \(V_o = 12 \cdot \frac{4}{6} = 8\ \text{V}\), con \(I = 12/6\ \text{k}\Omega = 2\ \text{mA}\). Corriente: \(4\ \text{A}\) por 3 Ω y \(2\ \text{A}\) por 6 Ω.

### Paso 2. La red mixta (a mano)

\(R_{\text{eq}} = 4 + 12 \parallel (2 + 4) = 8\ \Omega\), \(I = 2{,}25\ \text{A}\) y el nodo central queda a 9 V. Por la de 12 Ω pasan 0,75 A y por la rama de 6 Ω, 1,5 A.

### Paso 3. Kirchhoff (a mano)

Con la LKC en A sale \(V_A = 6{,}4\ \text{V}\). Entonces \(I_1 = (12 - 6{,}4)/2 = 2{,}8\ \text{A}\), \(I_2 = 1{,}6\ \text{A}\) y \(I_3 = 1{,}2\ \text{A}\). Comprueba la LKC: \(2{,}8 = 1{,}6 + 1{,}2\).

### Paso 4. Comprueba con Python

**Archivo:** `taller1.py`

```python
# Taller 1 · Circuitos I: leyes de Ohm y de Kirchhoff, divisores y reducción de redes
import numpy as np

# 1) Divisor de tensión (figura): 12 V sobre 2 kΩ y 4 kΩ
Vi, R1, R2 = 12, 2e3, 4e3
print(f"1) Vo = {Vi*R2/(R1+R2):.2f} V | I = {Vi/(R1+R2)*1e3:.2f} mA")

# 2) Divisor de corriente (figura): 6 A entre 3 Ω y 6 Ω
Is, Ra, Rb = 6, 3, 6
print(f"2) I(3 Ω) = {Is*Rb/(Ra+Rb):.2f} A | I(6 Ω) = {Is*Ra/(Ra+Rb):.2f} A")

# 3) Red mixta (figura): 18 V, 4 Ω en serie, luego 12 Ω ∥ (2 Ω + 4 Ω)
par = lambda a, b: a*b/(a+b)
Req = 4 + par(12, 2+4)
I = 18/Req
Vn = I*par(12, 6)
print(f"3) Req = {Req:.2f} Ω | I = {I:.3f} A | V nodo = {Vn:.2f} V | I(12 Ω) = {Vn/12:.3f} A | I(rama 6 Ω) = {Vn/6:.3f} A | V(4 Ω de salida) = {Vn/6*4:.2f} V")

# 4) Kirchhoff (figura): 12 V –2 Ω– A –2 Ω– 4 V, y 4 Ω de A a tierra. LKC en A:
#    (VA-12)/2 + VA/4 + (VA-4)/2 = 0
G = np.array([[1/2 + 1/4 + 1/2]])
b = np.array([12/2 + 4/2])
VA = np.linalg.solve(G, b)[0]
I1, I2, I3 = (12-VA)/2, VA/4, (VA-4)/2
print(f"4) VA = {VA:.2f} V | I1 = {I1:.2f} A, I2 = {I2:.2f} A, I3 = {I3:.2f} A | LKC: I1 - I2 - I3 = {I1-I2-I3:.2e}")
# LKV en la malla izquierda: -12 + 2·I1 + 4·I2 = 0
print(f"   LKV malla izquierda: -12 + 2·I1 + 4·I2 = {-12 + 2*I1 + 4*I2:.2e}")

# 5) Puente (Wheatstone desequilibrado) entre a y b: Y–Δ contra solución nodal
#    a–c 10, a–d 20, c–d 30 (puente), c–b 40, d–b 50 Ω
R_ac, R_ad, R_cd, R_cb, R_db = 10, 20, 30, 40, 50
S = R_ac + R_ad + R_cd                       # Δ (a, c, d) → Y
Ra_, Rc_, Rd_ = R_ac*R_ad/S, R_ac*R_cd/S, R_ad*R_cd/S
Req_y = Ra_ + par(Rc_ + R_cb, Rd_ + R_db)
# Nodal: inyecta 1 A en a, b a tierra; incógnitas Va, Vc, Vd
Y = np.array([[1/R_ac+1/R_ad, -1/R_ac, -1/R_ad],
              [-1/R_ac, 1/R_ac+1/R_cd+1/R_cb, -1/R_cd],
              [-1/R_ad, -1/R_cd, 1/R_ad+1/R_cd+1/R_db]])
Va = np.linalg.solve(Y, [1, 0, 0])[0]
print(f"5) Δ→Y: Ra = {Ra_:.3f}, Rc = {Rc_:.3f}, Rd = {Rd_:.3f} Ω | Req (Y–Δ) = {Req_y:.3f} Ω | Req (nodal) = {Va:.3f} Ω")
```

```bash
python3 taller1.py
```

**Salida real:**
```text
1) Vo = 8.00 V | I = 2.00 mA
2) I(3 Ω) = 4.00 A | I(6 Ω) = 2.00 A
3) Req = 8.00 Ω | I = 2.250 A | V nodo = 9.00 V | I(12 Ω) = 0.750 A | I(rama 6 Ω) = 1.500 A | V(4 Ω de salida) = 6.00 V
4) VA = 6.40 V | I1 = 2.80 A, I2 = 1.60 A, I3 = 1.20 A | LKC: I1 - I2 - I3 = -4.44e-16
   LKV malla izquierda: -12 + 2·I1 + 4·I2 = 0.00e+00
5) Δ→Y: Ra = 3.333, Rc = 5.000, Rd = 10.000 Ω | Req (Y–Δ) = 29.048 Ω | Req (nodal) = 29.048 Ω
```

Las dos comprobaciones de Kirchhoff dan cero (salvo el error de redondeo de la computadora, del orden de \(10^{-16}\)). En el puente, la transformación estrella-delta y la solución nodal dan exactamente la misma resistencia equivalente: son dos caminos hacia el mismo resultado.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(V_o = 4\ \text{V}\) | Pusiste \(R_1\) arriba en vez de \(R_2\) | En el divisor va la resistencia **donde mides**. |
| Paralelo mayor que una de las resistencias | Sumaste en vez de usar producto sobre suma | El paralelo siempre es menor que la menor. |
| LKC no da cero | Una corriente con el sentido cambiado | Elige «todo sale» o «todo entra» y no lo mezcles. |
| Req del puente distinta | Terminales de la estrella mal asignados | Cada resistencia de la Y va al terminal donde se tocan sus dos del Δ. |

### Retos para afianzar

1. Diseña un divisor que entregue 3,3 V a partir de 5 V usando resistencias comerciales (serie E12).
2. Haz el puente equilibrado (\(R_{ac}/R_{cb} = R_{ad}/R_{db}\)) y comprueba que por la resistencia central no pasa corriente.
3. ¿Qué pasa con \(V_o\) del divisor si le conectas una carga de 4 kΩ? Este «efecto de carga» se estudia en la sección 2.8 del libro.

<details>
<summary>Ver las respuestas</summary>

1. Hace falta \(\frac{R_2}{R_1+R_2} = 0{,}66\). Con \(R_1 = 1{,}8\) kΩ y \(R_2 = 3{,}3\) kΩ sale \(5\cdot\frac{3{,}3}{5{,}1} = 3{,}24\) V: un 2 % por debajo, que es lo mejor de la serie E12 y queda del lado seguro.
2. Cambia \(R_{db}\) de 50 a **80 Ω**: \(\frac{10}{40} = \frac{20}{80}\). Los dos puntos centrales quedan a la misma tensión y por la de 30 Ω no pasa nada. Entonces \(R_{eq} = 50\parallel100 = 33{,}3\ \Omega\), con o sin ella.
3. La carga queda en paralelo con la de abajo: \(4\parallel4 = 2\) kΩ. \(V_o = 12\cdot\frac{2}{2+2} = 6\) V en vez de 8. Por eso un divisor no sirve para alimentar cosas: la carga lo cambia.

</details>

## Problemas de tu libro

Alexander y Sadiku, capítulo 2: problemas desde la **página 77 del PDF**. Respuestas de los impares desde la **829**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 2.2 Ley de Ohm | 2.1–2.4 | 2.1, 2.3 |
| 2.3 Nodos, ramas y lazos | 2.5–2.7 | 2.5, 2.7 |
| 2.4 Leyes de Kirchhoff | 2.8–2.25 | 2.9, 2.11, 2.13, 2.15, 2.19 |
| 2.5 y 2.6 Serie, paralelo y divisores | 2.26–2.47 | 2.27, 2.29, 2.33, 2.37, 2.41 |
| 2.7 Estrella-delta | 2.48–2.57 | 2.49, 2.51, 2.53 |
| 2.8 Aplicaciones | 2.58 en adelante | 2.59, 2.61 |
