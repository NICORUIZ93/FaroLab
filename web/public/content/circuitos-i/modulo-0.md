# Módulo 0: Conceptos básicos: carga, corriente, tensión, potencia y energía

> **Contrato del curso:** Circuitos I cubre circuitos resistivos de corriente directa (M0–M3: leyes básicas, análisis nodal/mallas y teoremas) y circuitos con elementos almacenadores en el dominio del tiempo (M4–M7: capacitores, inductores y transitorios RC/RL/RLC). No cubre régimen sinusoidal permanente con fasores (`circuitos-ii`) ni amplificadores operacionales o semiconductores (`electronica-i`).

> 📖 **Tu libro de texto:** Alexander y Sadiku, *Fundamentos de circuitos eléctricos* (5.ª ed.), en tu biblioteca (`53_Libros/Electrónica/Circuitos eléctricos`, en Drive o el disco Toshiba). Cada capítulo de este curso sigue un capítulo del libro, en el mismo orden y con la misma notación. Las páginas son las del **visor de PDF**: página del índice + 22. Las respuestas de los problemas impares están en el Apéndice D, desde la **página 829 del PDF**. Si quieres más práctica, en la misma carpeta tienes Hayt, Dorf, Boylestad y el Schaum de Edminister.

Todo circuito, desde el cargador del celular hasta un tablero de planta, se describe con cinco magnitudes: carga, corriente, tensión, potencia y energía. En este capítulo aprendes qué mide cada una, en qué unidad, y la regla de signos que evita el error más común de todo el curso: no saber si un elemento entrega o consume energía. Cierra con el **Taller 0**: comprobar un balance de potencia y calcular tu factura de luz.

> 📖 **Lee en tu libro:** Alexander y Sadiku, capítulo 1, «Conceptos básicos» (PDF 26–42).

**Necesitas:** prefijos SI y notación científica ([Matemáticas Base, capítulo 1](/curso/matematicas-base/1)), derivada como razón de cambio ([Cálculo, capítulo 1](/curso/calculo/1)) e integral definida ([Cálculo, capítulo 3](/curso/calculo/3)).

**Al terminar podrás:**
- Pasar entre unidades y prefijos SI sin equivocarte de potencia de diez.
- Relacionar carga y corriente con \(i = \frac{dq}{dt}\), y calcular la carga que entrega una corriente.
- Aplicar la convención pasiva de signos para decir quién entrega y quién absorbe potencia.
- Comprobar que la potencia de un circuito siempre suma cero y calcular energía en kWh.

#### Diagnóstico: ¿desde dónde empiezas?

Resuelve estas cuatro prácticas antes de empezar. Si fallas la 1 o la 2, repasa el [capítulo 1 de Matemáticas Base](/curso/matematicas-base/1). Si fallas la 3 o la 4, repasa derivadas e integrales en [Cálculo](/curso/calculo/1).

```practica
id: diag-prefijo
pregunta: ¿Cuántos amperios son \(250\ \text{mA}\)?
respuesta: 0,25
unidad: A
pista: El prefijo mili (m) vale \(10^{-3}\).
solucion: \(250 \times 10^{-3} = 0{,}25\ \text{A}\).
paso: \(250 \times 10^{-3} = 0{,}25\ \text{A}\).
paso: Resultado comprobado: 0,25.
```

```practica
id: diag-cientifica
pregunta: Escribe \(4{,}7\ \text{k}\Omega\) en ohmios.
respuesta: 4700
unidad: Ω
pista: kilo (k) vale \(10^{3}\).
solucion: \(4{,}7 \times 10^{3} = 4700\ \Omega\).
paso: \(4{,}7 \times 10^{3} = 4700\ \Omega\).
paso: Resultado comprobado: 4700.
```

```practica
id: diag-derivada
pregunta: Si \(q(t) = 3t^2\), ¿cuánto vale \(\frac{dq}{dt}\) en \(t = 2\)?
respuesta: 12
pista: La derivada de \(t^2\) es \(2t\).
solucion: \(\frac{dq}{dt} = 6t\), y en \(t = 2\) vale \(12\).
paso: \(\frac{dq}{dt} = 6t\), y en \(t = 2\) vale \(12\).
paso: Resultado comprobado: 12.
```

```practica
id: diag-integral
pregunta: ¿Cuánto vale \(\int_0^{3} 2\,dt\)?
respuesta: 6
pista: Es el área de un rectángulo de altura 2 y base 3.
solucion: \(2 \cdot (3 - 0) = 6\).
paso: \(2 \cdot (3 - 0) = 6\).
paso: Resultado comprobado: 6.
```

**Sigues con:** [Módulo 1: Leyes básicas: Ohm, Kirchhoff, divisores y reducción de redes](/curso/circuitos-i/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#py)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso es sobre todo de **papel y lápiz** con calculadora; cuando aparezca código, es **Python**: lo escribes en VS Code en archivos `.py` y lo ejecutas con `python3 archivo.py`.

## Aprende construyendo

### Tema 1: Sistemas de unidades y prefijos · Fundamentos · 20 min

#### Explicación

> 📖 Alexander y Sadiku 1.2 (PDF 27). Mira la tabla de las seis unidades básicas del SI y la de prefijos.

**Para qué sirve:** en electrónica conviven números enormes y diminutos: una red de 115 kV, una corriente de 20 µA en un sensor, un condensador de 100 pF. Un prefijo mal leído da un resultado mil veces mayor o menor.

**La idea:** el Sistema Internacional usa unidades básicas (metro, kilogramo, segundo, amperio, kelvin, mol, candela) y prefijos que son potencias de diez:

| Prefijo | Símbolo | Factor | Ejemplo |
|---|---|---|---|
| giga | G | \(10^{9}\) | 2,4 GHz (Wi-Fi) |
| mega | M | \(10^{6}\) | 1 MΩ |
| kilo | k | \(10^{3}\) | 4,7 kΩ |
| mili | m | \(10^{-3}\) | 20 mA |
| micro | µ | \(10^{-6}\) | 100 µF |
| nano | n | \(10^{-9}\) | 10 nF |
| pico | p | \(10^{-12}\) | 22 pF |

**La regla para no equivocarte:** reemplaza el prefijo por su potencia de diez, opera y, solo al final, elige el prefijo más cómodo para el resultado.

> **Error común:** confundir m (mili, \(10^{-3}\)) con M (mega, \(10^{6}\)). Entre los dos hay un factor de mil millones.

#### Ejemplos

```practica
id: prefijo-1
pregunta: Un sensor entrega \(0{,}000\,035\ \text{A}\). ¿Cuántos microamperios son?
respuesta: 35
unidad: µA
pista: Un microamperio es \(10^{-6}\ \text{A}\): divide entre \(10^{-6}\).
solucion: \(0{,}000\,035 / 10^{-6} = 35\ \mu\text{A}\).
paso: \(0{,}000\,035 / 10^{-6} = 35\ \mu\text{A}\).
paso: Resultado comprobado: 35.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Sistemas de unidades y prefijos»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Carga y corriente · Fundamentos · 30 min

#### Explicación

> 📖 Alexander y Sadiku 1.3 (PDF 27–30). Estudia los **Ejemplos 1.1 a 1.3** (PDF 29–30): carga de un número de electrones, corriente a partir de la carga y carga a partir de la corriente.

**Para qué sirve:** la corriente es lo que mide un amperímetro, lo que calienta un cable y lo que define el calibre del cableado de una casa.

**La idea:** la **carga** \(q\) se mide en culombios (C). Un electrón tiene \(-1{,}602 \times 10^{-19}\ \text{C}\), así que un culombio son unos \(6{,}24 \times 10^{18}\) electrones. La **corriente** es la rapidez con que pasa la carga por una sección del conductor:

\[
\boxed{i = \frac{dq}{dt}} \qquad \boxed{q(t) = \int_{t_0}^{t} i\,d\tau + q(t_0)}
\]

Un amperio es un culombio por segundo. Por convención, la flecha de corriente indica el sentido en que se moverían cargas **positivas**; los electrones van al revés, pero el resultado de los cálculos es el mismo.

**Dos tipos de corriente:**
- **Directa (CD):** constante en el tiempo, como la de una batería. Es la de este curso.
- **Alterna (CA):** varía de forma senoidal, como la del tomacorriente. Es la de Circuitos II.

> **Error común:** pensar que una corriente negativa es un error. Solo significa que la carga fluye al revés de la flecha que dibujaste.

#### Ejemplos

```practica
id: carga-1
pregunta: Por un cable pasa una corriente constante de \(2\ \text{A}\) durante \(5\ \text{s}\). ¿Cuánta carga pasó?
respuesta: 10
unidad: C
pista: Con corriente constante, la integral es simplemente corriente por tiempo.
solucion: \(q = i \cdot t = 2 \cdot 5 = 10\ \text{C}\).
paso: \(q = i \cdot t = 2 \cdot 5 = 10\ \text{C}\).
paso: Resultado comprobado: 10.
```

```practica
id: carga-2
pregunta: La carga que entra a un elemento es \(q(t) = 5t^2 - 2t\ \text{C}\). ¿Qué corriente circula en \(t = 1\ \text{s}\)?
respuesta: 8
unidad: A
pista: Deriva: \(i = \frac{dq}{dt}\).
solucion: \(i = 10t - 2\), y en \(t = 1\) vale \(8\ \text{A}\).
paso: \(i = 10t - 2\), y en \(t = 1\) vale \(8\ \text{A}\).
paso: Resultado comprobado: 8.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Carga y corriente»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Tensión · Fundamentos · 20 min

#### Explicación

> 📖 Alexander y Sadiku 1.4 (PDF 30–31).

**Para qué sirve:** la tensión (voltaje) es lo que «empuja» la corriente. Es lo que mide el voltímetro y lo que indica la etiqueta de una batería o de un adaptador.

**La idea:** la **tensión** entre dos puntos a y b es la energía que se necesita para llevar una carga unitaria de b hasta a:

\[
\boxed{v_{ab} = \frac{dw}{dq}} \qquad 1\ \text{V} = 1\ \frac{\text{J}}{\text{C}}
\]

La tensión siempre se mide **entre dos puntos**, nunca en uno solo. La corriente, en cambio, atraviesa un elemento. Además, \(v_{ab} = -v_{ba}\): invertir el orden cambia el signo.

> **Error común:** decir «la tensión de un punto». Cuando se habla así, se sobreentiende un punto de referencia (tierra o masa), que en los esquemas se dibuja con el símbolo de tierra.

#### Ejemplos

```practica
id: tension-1
pregunta: Mover \(3\ \text{C}\) de b hasta a requiere \(36\ \text{J}\). ¿Cuánto vale \(v_{ab}\)?
respuesta: 12
unidad: V
pista: Tensión es energía entre carga.
solucion: \(v_{ab} = 36 / 3 = 12\ \text{V}\).
paso: \(v_{ab} = 36 / 3 = 12\ \text{V}\).
paso: Resultado comprobado: 12.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Tensión»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Potencia, energía y la convención pasiva de signos · Fundamentos · 40 min

#### Explicación

> 📖 Alexander y Sadiku 1.5 (PDF 31–33). Estudia los **Ejemplos 1.4 a 1.6** (PDF 33): potencia en un elemento y energía consumida. La regla de signos está en la figura 1.8 del libro.

**Para qué sirve:** la potencia dice cuánto se calienta una resistencia (y si se quema), cuánto consume un motor y cuánto te cobran.

**La idea:** la **potencia** es la rapidez con que se entrega o absorbe energía. Por la regla de la cadena:

\[
p = \frac{dw}{dt} = \frac{dw}{dq}\cdot\frac{dq}{dt} = \boxed{v\,i} \qquad 1\ \text{W} = 1\ \frac{\text{J}}{\text{s}}
\]

**La convención pasiva de signos** (memorízala, la usarás en todo el curso): si la corriente **entra por el terminal positivo** de un elemento, la potencia que absorbe es \(p = +vi\). Si entra por el negativo, es \(p = -vi\).
- \(p > 0\): el elemento **absorbe** energía (una resistencia, un bombillo, una batería que se carga).
- \(p < 0\): el elemento **entrega** energía (una fuente que alimenta al circuito).

![Convención pasiva de signos: fuente de 12 V y resistor de 6 Ω con 2 A](/content/figures/circuitos/c00-convencion-pasiva.svg)

**Ejemplo con la figura:** la corriente de 2 A sale por el + de la fuente; es decir, entra por su terminal −, y la fuente tiene \(p = -12 \cdot 2 = -24\ \text{W}\) (entrega). En el resistor entra por el +: \(p = +12 \cdot 2 = +24\ \text{W}\) (absorbe).

**La energía se conserva:** en cualquier circuito, la suma algebraica de las potencias es cero, \(\sum p = 0\). Lo que entregan las fuentes lo absorben los demás elementos.

**Energía:** es la potencia acumulada en el tiempo, \(w = \int p\,dt\). Con potencia constante, \(w = p\,t\). Las empresas de energía la cobran en **kilovatios-hora**: \(1\ \text{kWh} = 1000\ \text{W} \cdot 3600\ \text{s} = 3{,}6 \times 10^{6}\ \text{J}\).

> **Error común:** decir que «una fuente siempre entrega potencia». Una batería que se está cargando absorbe potencia: la corriente le entra por el +.

#### Ejemplos

```practica
id: potencia-1
pregunta: A un elemento le entra una corriente de \(3\ \text{A}\) por el terminal positivo y su tensión es \(5\ \text{V}\). ¿Qué potencia absorbe?
respuesta: 15
unidad: W
pista: La corriente entra por el +: usa \(p = +vi\).
solucion: \(p = 5 \cdot 3 = 15\ \text{W}\) (absorbe).
paso: \(p = 5 \cdot 3 = 15\ \text{W}\) (absorbe).
paso: Resultado comprobado: 15.
```

```practica
id: potencia-2
pregunta: En otro elemento de \(10\ \text{V}\), la corriente de \(2\ \text{A}\) entra por el terminal **negativo**. ¿Qué potencia absorbe?
respuesta: -20
unidad: W
pista: Entrar por el − cambia el signo: \(p = -vi\).
solucion: \(p = -10 \cdot 2 = -20\ \text{W}\): en realidad **entrega** 20 W.
paso: \(p = -10 \cdot 2 = -20\ \text{W}\): en realidad **entrega** 20 W.
paso: Resultado comprobado: -20.
```

```practica
id: energia-1
pregunta: Un bombillo de \(60\ \text{W}\) se deja encendido \(5\) horas. ¿Cuántos kWh consume?
respuesta: 0,3
unidad: kWh
pista: Energía = potencia × tiempo; pasa los W a kW.
solucion: \(0{,}06\ \text{kW} \cdot 5\ \text{h} = 0{,}3\ \text{kWh}\).
paso: \(0{,}06\ \text{kW} \cdot 5\ \text{h} = 0{,}3\ \text{kWh}\).
paso: Resultado comprobado: 0,3.
```

```practica
id: balance-1
pregunta: En un circuito, una fuente entrega 40 W y dos resistencias absorben 15 W y 20 W. ¿Qué hace el tercer elemento?
opciones:
- Entrega 5 W
- [x] Absorbe 5 W
- No intercambia potencia
pista: La suma de todas las potencias absorbidas es cero: \(-40 + 15 + 20 + p_3 = 0\).
solucion: \(p_3 = 5\ \text{W}\) positivo: el tercer elemento **absorbe** 5 W.
paso: \(p_3 = 5\ \text{W}\) positivo: el tercer elemento **absorbe** 5 W.
paso: Verifica unidades y consistencia del resultado.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Potencia, energía y la convención pasiva de signos»:** revisa signos, unidades y cada paso algebraico.

### Tema 5: Elementos de circuito y fuentes · Fundamentos · 30 min

#### Explicación

> 📖 Alexander y Sadiku 1.6 (PDF 34–35). Estudia el **Ejemplo 1.7** (PDF 36), que calcula potencias en un circuito con fuente dependiente.

**Para qué sirve:** antes de analizar un circuito hay que saber qué hace cada símbolo del esquema.

**Elementos pasivos y activos:** un elemento **pasivo** no puede entregar energía neta (resistencias, condensadores, bobinas). Un elemento **activo** sí puede (fuentes, baterías, generadores).

**Fuentes independientes:** fijan su valor sin importar el resto del circuito.
- **Fuente de tensión** (círculo con + y −): mantiene su tensión, sea cual sea la corriente.
- **Fuente de corriente** (círculo con flecha): mantiene su corriente, sea cual sea la tensión.

**Fuentes dependientes** (dibujadas como rombos): su valor depende de otra tensión o corriente del circuito. Son el modelo de los transistores y de los amplificadores. Hay cuatro tipos:

| Tipo | Sigla | Su valor es |
|---|---|---|
| Tensión controlada por tensión | FTCT (VCVS) | \(\mu\,v_x\) |
| Tensión controlada por corriente | FTCC (CCVS) | \(r\,i_x\) |
| Corriente controlada por tensión | FCCT (VCCS) | \(g\,v_x\) |
| Corriente controlada por corriente | FCCC (CCCS) | \(\beta\,i_x\) |

> **Error común:** «apagar» una fuente dependiente cuando se aplica superposición o se busca el Thévenin. Las dependientes **nunca** se apagan: siguen la variable que las controla (lo verás en el capítulo 3).

#### Ejemplos

```practica
id: dependiente-1
pregunta: Una fuente de corriente controlada por corriente vale \(\beta\,i_x\) con \(\beta = 50\). Si \(i_x = 20\ \mu\text{A}\), ¿cuánta corriente entrega?
respuesta: 1
unidad: mA
pista: Multiplica \(50 \cdot 20 \times 10^{-6}\ \text{A}\).
solucion: \(50 \cdot 20\ \mu\text{A} = 1000\ \mu\text{A} = 1\ \text{mA}\). Así se modela la ganancia de corriente de un transistor.
paso: \(50 \cdot 20\ \mu\text{A} = 1000\ \mu\text{A} = 1\ \text{mA}\). Así se modela la ganancia de corriente de un transistor.
paso: Resultado comprobado: 1.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Elementos de circuito y fuentes»:** revisa signos, unidades y cada paso algebraico.

## Taller 0: La conservación de la energía y tu factura de luz

> **Qué vas a hacer:** comprobar con Python que la carga es la integral de la corriente, verificar el balance de potencia del circuito de la figura y calcular el consumo mensual de una casa, como en la sección 1.7.2 del libro.
> **Tiempo:** 45 min · **Probado con:** Python 3 y NumPy. Las salidas son reales.

[Laboratorio interactivo: ley de Ohm y potencia (Pestaña 1)](/visuals/temas/ingenieria/circuitos-dc-ac-lab.html#ohm)

### Paso 1. La carga que entrega una corriente que decae (a mano)

Si \(i(t) = 4e^{-2t}\ \text{A}\), entre 0 y 1 s pasa

\[
q = \int_0^1 4e^{-2t}\,dt = \left[-2e^{-2t}\right]_0^1 = 2\left(1 - e^{-2}\right) \approx 1{,}729\ \text{C}
\]

### Paso 2. El balance de potencia (a mano)

En la figura del Tema 4: \(I = 12/6 = 2\ \text{A}\). La fuente entrega 24 W y el resistor absorbe 24 W, así que la suma es \(-24 + 24 = 0\).

### Paso 3. La factura (a mano)

Una nevera consume en promedio unos 150 W todo el día: \(150\ \text{W} \cdot 24\ \text{h} \cdot 30 = 108\ \text{kWh}\) al mes. Haz lo mismo con cada aparato y súmalos.

### Paso 4. Comprueba con Python

**Archivo:** `taller0.py`

```python
# Taller 0 · Circuitos I: carga, corriente, potencia y la factura de luz
import numpy as np

e = 1.602e-19                      # carga del electrón en C
print("1) Electrones que pasan en 1 s con 1 A:", f"{1/e:.3e}")

# 2) Carga que entrega una corriente que decae i(t) = 4 e^{-2t} A entre 0 y 1 s
t = np.linspace(0, 1, 100_001)
i = 4*np.exp(-2*t)
q_num = np.trapezoid(i, t)
q_exacta = 2*(1 - np.exp(-2))      # ∫ 4e^{-2t} dt = 2(1 - e^{-2})
print(f"2) q(0→1 s) numérica = {q_num:.4f} C | exacta = {q_exacta:.4f} C")

# 3) Balance de potencia de la figura: fuente de 12 V, resistor de 6 Ω, corriente 2 A
V, R = 12, 6
I = V/R
p_fuente = -V*I                   # la corriente entra por su terminal − : entrega
p_res = V*I                       # entra por + : absorbe
print(f"3) I = {I:.1f} A | p_fuente = {p_fuente:.1f} W | p_R = {p_res:.1f} W | suma = {p_fuente+p_res:.1f} W")

# 4) La factura: energía = potencia × tiempo
aparatos = {"nevera": (150, 24), "TV": (100, 5), "computador": (65, 8), "bombillos LED (6×9 W)": (54, 6)}
total_kwh = 0
for nombre, (w, h) in aparatos.items():
    kwh_mes = w*h*30/1000
    total_kwh += kwh_mes
    print(f"   {nombre:<22} {w:>4} W × {h:>2} h/día × 30 = {kwh_mes:6.1f} kWh")
tarifa = 800                       # pesos por kWh (ejemplo)
print(f"4) Total = {total_kwh:.1f} kWh/mes → ${total_kwh*tarifa:,.0f} a ${tarifa}/kWh")
print(f"   En julios: {total_kwh*3.6e6:.3e} J")
```

```bash
python3 taller0.py
```

**Salida real:**
```text
1) Electrones que pasan en 1 s con 1 A: 6.242e+18
2) q(0→1 s) numérica = 1.7293 C | exacta = 1.7293 C
3) I = 2.0 A | p_fuente = -24.0 W | p_R = 24.0 W | suma = 0.0 W
   nevera                  150 W × 24 h/día × 30 =  108.0 kWh
   TV                      100 W ×  5 h/día × 30 =   15.0 kWh
   computador               65 W ×  8 h/día × 30 =   15.6 kWh
   bombillos LED (6×9 W)    54 W ×  6 h/día × 30 =    9.7 kWh
4) Total = 148.3 kWh/mes → $118,656 a $800/kWh
   En julios: 5.340e+08 J
```

La integral numérica coincide con la exacta hasta el cuarto decimal, y la suma de potencias da exactamente cero. Fíjate en que la nevera sola es más de la mitad del consumo: por eso las etiquetas de eficiencia energética importan.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| `AttributeError: trapezoid` | NumPy anterior a la 2.0 | Cambia `np.trapezoid` por `np.trapz`. |
| La suma de potencias no da 0 | Signo de la fuente al revés | La corriente sale por su + (entra por su −): \(p = -vi\). |
| Factura 1000 veces mayor | Olvidaste dividir entre 1000 | kWh = W × h / 1000. |

### Retos para afianzar

1. Toma la factura real de tu casa y estima qué aparato pesa más.
2. Cambia la corriente por \(i(t) = 2\cos(10t)\ \text{A}\) y calcula la carga entre 0 y \(\pi/20\) s.
3. ¿Cuánto cuesta dejar el computador encendido toda la noche durante un año?

<details>
<summary>Ver las respuestas</summary>

1. Depende de tu casa. El método: potencia de la placa (W) por horas al día, por 30 y entre 1000. Casi siempre ganan los que **calientan o enfrían**: ducha eléctrica, nevera, estufa. Una ducha de 4000 W media hora al día son 60 kWh al mes.
2. \(q = \int_0^{\pi/20}2\cos(10t)\,dt = \frac{2}{10}\operatorname{sen}\frac{\pi}{2} = 0{,}2\) C.
3. Con los datos del taller, 65 W y 8 horas: \(65\cdot8\cdot365 = 190\) kWh al año. A 800 pesos cada uno son unos \$152.000. En suspensión consume cerca de 2 W: unos \$5.000.

</details>

## Problemas de tu libro

Alexander y Sadiku, capítulo 1: problemas desde la **página 43 del PDF**. Respuestas de los impares desde la **829**.

| Sección | Problemas | Te recomiendo |
|---|---|---|
| 1.3 Carga y corriente | 1.1–1.9 | 1.1, 1.3, 1.5, 1.7 |
| 1.4 y 1.5 Tensión, potencia y energía | 1.10–1.15 | 1.11, 1.13, 1.15 |
| 1.6 Elementos de circuito | 1.16–1.20 | 1.17, 1.19 |
| 1.7 Aplicaciones | 1.21 en adelante | 1.21, 1.23, 1.25 |
