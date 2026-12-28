# Módulo 3: Teoremas de circuitos: superposición, Thévenin, Norton y máxima potencia

Los métodos del capítulo 2 resuelven todo, pero a veces solo interesa una parte del circuito: lo que «ve» una carga, un sensor o un amplificador conectado en dos terminales.

Los teoremas de este capítulo permiten separar las fuentes (superposición), cambiar unas fuentes por otras (transformación) y reemplazar una red entera por una fuente y una resistencia (Thévenin y Norton). Cierra con el **Taller 3**: obtener el equivalente de Thévenin, comprobar que da lo mismo que la red completa y encontrar la carga que recibe la máxima potencia.

> 📖 **Lee en tu libro:** Alexander y Sadiku, capítulo 4, «Teoremas de circuitos» (PDF 129–157).

**Necesitas:** el [capítulo 2](/curso/circuitos-i/2) (análisis nodal y de mallas) y derivar para encontrar un máximo ([Cálculo, capítulo 2](/curso/calculo/2)).

**Al terminar podrás:**
- Usar la linealidad y la superposición para separar el efecto de cada fuente.
- Transformar una fuente de tensión con resistencia en serie en una de corriente con resistencia en paralelo, y al revés.
- Obtener los equivalentes de Thévenin y de Norton, incluso con fuentes dependientes.
- Calcular la carga que recibe la máxima potencia y cuánta potencia es.

**Vienes de:** [Módulo 2: Métodos de análisis: nodos y mallas](/curso/circuitos-i/2).

**Sigues con:** [Módulo 4: Capacitores e inductores](/curso/circuitos-i/4).

## Aprende construyendo

### Tema 1: Linealidad y superposición · Aplicación · 45 min

#### Explicación

> 📖 Alexander y Sadiku 4.2 y 4.3 (PDF 130–135). Estudia los **Ejemplos 4.1** (linealidad) y **4.3 a 4.5** (superposición), en PDF 131–135.

**Para qué sirve:** cuando hay varias fuentes, ver el efecto de cada una por separado simplifica el análisis. Además, la linealidad es la base de casi todo lo que verás en Señales y en Control.

**Linealidad:** en un circuito de resistencias y fuentes, si multiplicas todas las fuentes por \(k\), todas las tensiones y corrientes se multiplican por \(k\). Si la entrada se duplica, la salida se duplica.

**Superposición:** la respuesta a varias fuentes **independientes** es la **suma** de las respuestas a cada una actuando sola. Para dejar una sola fuente, las demás se **apagan**:
- Fuente de **tensión** apagada → **cortocircuito** (0 V).
- Fuente de **corriente** apagada → **circuito abierto** (0 A).
- Las fuentes **dependientes no se apagan**.

![Superposición: fuente de 12 V, resistores de 6 Ω y 3 Ω, fuente de 2 A](/content/figures/circuitos/c07-superposicion.svg)

**Ejemplo con la figura:**
- Solo la de 12 V (la de 2 A abierta): divisor de tensión, \(v_x' = 12 \cdot \frac{3}{9} = 4\ \text{V}\).
- Solo la de 2 A (la de 12 V en corto): los 2 A ven 6 Ω en paralelo con 3 Ω, \(v_x'' = 2 \cdot 2 = 4\ \text{V}\).
- Total: \(v_x = 4 + 4 = 8\ \text{V}\).

> **Error común:** aplicar superposición a la **potencia**. La potencia no es lineal (\(p = i^2R\)): primero suma las corrientes y después calcula la potencia.

#### Ejemplos

```practica
id: superposicion-1
pregunta: Con una fuente sola, una corriente vale \(0{,}5\ \text{A}\). Con la otra sola, \(-0{,}2\ \text{A}\). ¿Cuánto vale con las dos?
respuesta: 0,3
unidad: A
pista: Superposición: suma las respuestas con su signo.
solucion: \(0{,}5 + (-0{,}2) = 0{,}3\ \text{A}\).
paso: \(0{,}5 + (-0{,}2) = 0{,}3\ \text{A}\).
paso: Resultado comprobado: 0,3.
```

```practica
id: superposicion-potencia
pregunta: En una resistencia de \(10\ \Omega\), cada fuente sola produce 1 A en el mismo sentido. ¿Qué potencia disipa con las dos?
respuesta: 40
unidad: W
pista: Primero suma las corrientes (2 A) y después calcula \(i^2R\).
solucion: \(2^2 \cdot 10 = 40\ \text{W}\), no \(10 + 10 = 20\ \text{W}\). La potencia no se superpone.
paso: \(2^2 \cdot 10 = 40\ \text{W}\), no \(10 + 10 = 20\ \text{W}\). La potencia no se superpone.
paso: Resultado comprobado: 40.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Linealidad y superposición»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Transformación de fuentes · Aplicación · 30 min

#### Explicación

> 📖 Alexander y Sadiku 4.4 (PDF 136–138). Estudia los **Ejemplos 4.6 y 4.7** (PDF 137–138).

**Para qué sirve:** convertir fuentes para que un circuito quede todo en serie (cómodo para mallas) o todo en paralelo (cómodo para nodos).

**La regla:** una fuente de tensión \(v_s\) en **serie** con \(R\) equivale, vista desde sus terminales, a una fuente de corriente \(i_s\) en **paralelo** con la misma \(R\), con

\[
\boxed{v_s = i_s\,R}
\]

La flecha de la fuente de corriente apunta hacia el terminal **+** de la fuente de tensión. Una fuente ideal sola (sin \(R\)) no se puede transformar.

#### Ejemplos

```practica
id: transformacion-1
pregunta: Una fuente de \(12\ \text{V}\) en serie con \(4\ \Omega\) se transforma en una fuente de corriente en paralelo con \(4\ \Omega\). ¿Cuántos amperios tiene?
respuesta: 3
unidad: A
pista: \(i_s = v_s / R\).
solucion: \(12/4 = 3\ \text{A}\), en paralelo con 4 Ω.
paso: \(12/4 = 3\ \text{A}\), en paralelo con 4 Ω.
paso: Resultado comprobado: 3.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Transformación de fuentes»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Teorema de Thévenin · Aplicación · 50 min

#### Explicación

> 📖 Alexander y Sadiku 4.5 (PDF 139–143). Estudia los **Ejemplos 4.8 a 4.10** (PDF 140–143). El 4.9 tiene fuente dependiente.

**Para qué sirve:** cuando a dos terminales se conectan distintas cargas (un parlante, un motor, la entrada de un amplificador), no hace falta resolver todo el circuito cada vez. Se reemplaza por una fuente \(V_{Th}\) en serie con \(R_{Th}\) y listo.

**El teorema:** cualquier red lineal vista desde dos terminales a-b equivale a una fuente \(V_{Th}\) en serie con una resistencia \(R_{Th}\):
- \(V_{Th}\) es la **tensión en circuito abierto** entre a y b.
- \(R_{Th}\) es la resistencia vista desde a-b con las fuentes **independientes apagadas**.

**Si hay fuentes dependientes** no se pueden apagar, y \(R_{Th}\) se obtiene conectando una fuente de prueba: \(R_{Th} = \frac{v_o}{i_o}\). También sirve \(R_{Th} = \frac{V_{Th}}{i_{cc}}\), con la corriente de cortocircuito.

![Red original: 15 V, 6 Ω, 3 Ω y 2 Ω hacia los terminales a-b](/content/figures/circuitos/c08-thevenin.svg)

**Ejemplo con la figura:**
- \(V_{Th}\) (a-b abierto, por el 2 Ω no pasa corriente): divisor, \(15 \cdot \frac{3}{9} = 5\ \text{V}\).
- \(R_{Th}\) (fuente en corto): \(6 \parallel 3 + 2 = 2 + 2 = 4\ \Omega\).

![Equivalente de Thévenin: 5 V en serie con 4 Ω](/content/figures/circuitos/c08-thevenin-eq.svg)

> **Error común:** calcular \(V_{Th}\) con la carga conectada. La tensión de Thévenin es siempre la de los terminales **abiertos**.

#### Ejemplos

```practica
id: thevenin-1
pregunta: Con el equivalente de Thévenin de la figura (\(5\ \text{V}\), \(4\ \Omega\)), ¿qué corriente pasa por una carga de \(6\ \Omega\)?
respuesta: 0,5
unidad: A
pista: \(i = \frac{V_{Th}}{R_{Th} + R_L}\).
solucion: \(5/(4 + 6) = 0{,}5\ \text{A}\).
paso: \(5/(4 + 6) = 0{,}5\ \text{A}\).
paso: Resultado comprobado: 0,5.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Teorema de Thévenin»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Teorema de Norton · Aplicación · 30 min

#### Explicación

> 📖 Alexander y Sadiku 4.6 y 4.7 (PDF 144–147). Estudia los **Ejemplos 4.11 y 4.12** (PDF 145–146).

**El teorema:** la misma red equivale también a una fuente de corriente \(I_N\) en **paralelo** con \(R_N\), donde

\[
I_N = i_{cc} \ \text{(corriente de cortocircuito entre a y b)}, \qquad R_N = R_{Th}, \qquad V_{Th} = I_N\,R_N
\]

Es la transformación de fuentes aplicada al equivalente de Thévenin. Con la figura: \(I_N = 5/4 = 1{,}25\ \text{A}\) en paralelo con 4 Ω.

**Una regla práctica:** basta conocer dos de estos tres datos, \(V_{Th}\) (abierto), \(I_N\) (corto) y \(R_{Th}\); el tercero sale de \(V_{Th} = I_N R_{Th}\). Así se mide en el laboratorio la resistencia interna de una fuente o de un sensor.

#### Ejemplos

```practica
id: norton-1
pregunta: En unos terminales se miden \(9\ \text{V}\) en circuito abierto y \(3\ \text{A}\) en cortocircuito. ¿Cuánto vale \(R_{Th}\)?
respuesta: 3
unidad: Ω
pista: \(R_{Th} = V_{Th}/I_N\).
solucion: \(9/3 = 3\ \Omega\).
paso: \(9/3 = 3\ \Omega\).
paso: Resultado comprobado: 3.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Teorema de Norton»:** revisa signos, unidades y cada paso algebraico.

### Tema 5: Máxima transferencia de potencia · Aplicación · 35 min

#### Explicación

> 📖 Alexander y Sadiku 4.8 (PDF 148–149). Estudia el **Ejemplo 4.13** (PDF 149).

**Para qué sirve:** en comunicaciones y audio interesa entregar a la carga la mayor potencia posible: una antena al receptor, un amplificador al parlante.

**La idea:** con el equivalente de Thévenin, la potencia en la carga es

\[
p = i^2 R_L = \left(\frac{V_{Th}}{R_{Th} + R_L}\right)^2 R_L
\]

Si \(R_L\) es muy pequeña, casi no hay tensión; si es muy grande, casi no hay corriente. En medio hay un máximo. Derivando e igualando a cero:

\[
\boxed{R_L = R_{Th}} \qquad \boxed{p_{\max} = \frac{V_{Th}^2}{4R_{Th}}}
\]

En ese punto, la mitad de la potencia se pierde en \(R_{Th}\): la eficiencia es del 50 %. Por eso **las redes eléctricas no trabajan en máxima transferencia** (perderían la mitad de la energía); en cambio, las señales débiles sí.

> **Error común:** pensar que «máxima transferencia» es lo mismo que «máxima eficiencia». Son objetivos distintos.

#### Ejemplos

```practica
id: maxpot-1
pregunta: Para el equivalente de la figura (\(5\ \text{V}\), \(4\ \Omega\)), ¿cuál es la máxima potencia que puede recibir una carga?
respuesta: 1,5625
unidad: W
tolerancia: 1%
pista: \(p_{\max} = V_{Th}^2 / (4R_{Th})\), con la carga de 4 Ω.
solucion: \(25/16 = 1{,}5625\ \text{W}\), con \(R_L = 4\ \Omega\).
paso: \(25/16 = 1{,}5625\ \text{W}\), con \(R_L = 4\ \Omega\).
paso: Resultado comprobado: 1,5625.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Máxima transferencia de potencia»:** revisa signos, unidades y cada paso algebraico.

## Taller 3: El equivalente que lo resume todo

> **Qué vas a hacer:** comprobar la superposición contra el análisis nodal, obtener el Thévenin y el Norton de la red de la figura, verificar con tres cargas distintas que la red completa y su equivalente dan la misma corriente, y encontrar numéricamente la carga de máxima potencia.
> **Tiempo:** 60 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

### Paso 1. Superposición contra nodal (a mano)

Ya tienes \(v_x = 4 + 4 = 8\ \text{V}\). Por nodos: \(\frac{v_x - 12}{6} + \frac{v_x}{3} = 2\), de donde \(v_x = 8\ \text{V}\). Coinciden.

### Paso 2. Thévenin y Norton (a mano)

\(V_{Th} = 5\ \text{V}\), \(R_{Th} = 4\ \Omega\), \(I_N = 1{,}25\ \text{A}\).

### Paso 3. Máxima potencia (a mano)

Con \(R_L = 4\ \Omega\): \(i = 5/8\ \text{A}\) y \(p = (5/8)^2 \cdot 4 = 1{,}5625\ \text{W}\).

### Paso 4. Comprueba con Python

**Archivo:** `taller3.py`

```python
# Taller 3 · Circuitos I: superposición, Thévenin, Norton y máxima transferencia
import numpy as np
par = lambda a, b: a*b/(a+b)

# 1) Superposición (figura): 12 V –6 Ω– Vx, 3 Ω de Vx a tierra, 2 A entra a Vx
vx_v = 12*3/(6+3)            # solo la fuente de tensión (fuente de corriente abierta)
vx_i = 2*par(6, 3)           # solo la fuente de corriente (fuente de tensión en corto)
vx_nodal = (12/6 + 2)/(1/6 + 1/3)
print(f"1) Vx por la fuente de 12 V = {vx_v:.2f} V | por la de 2 A = {vx_i:.2f} V | suma = {vx_v+vx_i:.2f} V | nodal = {vx_nodal:.2f} V")

# 2) Thévenin (figura): 15 V –6 Ω– nodo –2 Ω– a ; 3 Ω de nodo a b (tierra)
Vth = 15*3/(6+3)
Rth = par(6, 3) + 2
In = Vth/Rth
print(f"2) Vth = {Vth:.2f} V | Rth = {Rth:.2f} Ω | Norton: In = {In:.3f} A en paralelo con {Rth:.2f} Ω")

# 3) Comprobación: la red original y su Thévenin dan la misma corriente a cualquier carga
for RL in (1, 4, 10):
    # red original por nodos: nodo n con incógnita Vn, carga RL de a a tierra
    Vn = (15/6) / (1/6 + 1/3 + 1/(2+RL))
    iL_red = Vn/(2+RL)
    iL_th = Vth/(Rth+RL)
    print(f"   RL = {RL:>2} Ω: i (red completa) = {iL_red:.4f} A | i (Thévenin) = {iL_th:.4f} A")

# 4) Máxima transferencia de potencia: P(RL) = Vth² RL / (Rth + RL)²
RL = np.linspace(0.1, 20, 20000)
P = Vth**2*RL/(Rth+RL)**2
k = P.argmax()
print(f"4) Máximo numérico en RL = {RL[k]:.2f} Ω con P = {P[k]:.4f} W | teoría: RL = Rth = {Rth:.0f} Ω, Pmax = Vth²/(4Rth) = {Vth**2/(4*Rth):.4f} W")
```

```bash
python3 taller3.py
```

**Salida real:**
```text
1) Vx por la fuente de 12 V = 4.00 V | por la de 2 A = 4.00 V | suma = 8.00 V | nodal = 8.00 V
2) Vth = 5.00 V | Rth = 4.00 Ω | Norton: In = 1.250 A en paralelo con 4.00 Ω
   RL =  1 Ω: i (red completa) = 1.0000 A | i (Thévenin) = 1.0000 A
   RL =  4 Ω: i (red completa) = 0.6250 A | i (Thévenin) = 0.6250 A
   RL = 10 Ω: i (red completa) = 0.3571 A | i (Thévenin) = 0.3571 A
4) Máximo numérico en RL = 4.00 Ω con P = 1.5625 W | teoría: RL = Rth = 4 Ω, Pmax = Vth²/(4Rth) = 1.5625 W
```

Con las tres cargas, la red completa (resuelta por nodos) y el equivalente de Thévenin dan exactamente la misma corriente: eso es lo que afirma el teorema. La búsqueda numérica encuentra el máximo justo en \(R_L = R_{Th}\).

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(R_{Th} = 11\ \Omega\) | No apagaste la fuente: sumaste 6 + 3 + 2 | Fuente de tensión apagada = corto; queda \(6 \parallel 3 + 2\). |
| \(V_{Th} = 15\ \text{V}\) | Ignoraste el divisor | Con a-b abierto, sobre el 3 Ω hay \(15 \cdot 3/9\). |
| Superposición da 4 V | Apagaste la fuente de corriente como corto | Fuente de corriente apagada = circuito **abierto**. |

### Retos para afianzar

1. Calcula el Thévenin visto desde la resistencia de 3 Ω de la figura de superposición.
2. Grafica la potencia contra \(R_L\) y la eficiencia \(R_L/(R_L + R_{Th})\) en la misma figura.
3. Mide en casa (con un multímetro) la tensión en circuito abierto de una pila AA y la tensión con una carga conocida; con eso estima su resistencia interna.

<details>
<summary>Ver las respuestas</summary>

1. Quita la de 3 Ω. Los 2 A pasan por la de 6 Ω y se suman a la fuente: \(V_{Th} = 12+2\cdot6 = 24\) V, y \(R_{Th} = 6\ \Omega\). Al volver a ponerla, \(24\cdot\frac{3}{9} = 8\) V, lo mismo que con superposición.
2. Con 5 V y 4 Ω: `P = 25*RL/(RL+4)**2` y `ef = RL/(RL+4)`. La potencia tiene su máximo, 1,56 W, en \(R_L = 4\ \Omega\), donde la eficiencia es solo del 50 %. La eficiencia sigue subiendo con \(R_L\), pero entregando cada vez menos.
3. \(r = \frac{V_{abierto}-V_{carga}}{I}\). Ejemplo: 1,55 V sin carga y 1,45 V con 10 Ω. La corriente es 0,145 A y \(r = \frac{0{,}10}{0{,}145} = 0{,}7\ \Omega\). En una pila gastada sube a varios ohmios. No dejes la carga conectada: la descarga.

</details>

## Problemas de tu libro

Alexander y Sadiku, capítulo 4: problemas desde la **página 158 del PDF**. Respuestas de los impares desde la **829**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 4.2 Linealidad | 4.1–4.7 | 4.1, 4.3, 4.5 |
| 4.3 Superposición | 4.8–4.19 | 4.9, 4.11, 4.13, 4.17 |
| 4.4 Transformación de fuentes | 4.20–4.32 | 4.21, 4.23, 4.27 |
| 4.5 y 4.6 Thévenin y Norton | 4.33–4.65 | 4.35, 4.39, 4.43, 4.47, 4.53, 4.57 |
| 4.8 Máxima transferencia | 4.66–4.75 | 4.67, 4.69, 4.71 |
| 4.9 Con PSpice | 4.76–4.81 | 4.77 |
| 4.10 Aplicaciones | 4.82 en adelante | 4.83, 4.85 |
