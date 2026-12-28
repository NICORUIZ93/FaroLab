# Módulo 6: Amplificadores operacionales (op-amps)

> 📖 **Tu libro:** Alexander y Sadiku, *Fundamentos de circuitos eléctricos* (5.ª ed.), capítulo 5 «Amplificadores operacionales». (Los valores numéricos de abajo están verificados con cálculo.)

**Vienes de:** [Módulo 5: Circuitos de primer orden RC y RL](/curso/circuitos-i/5).

**Sigues con:** [Módulo 7: Circuitos de segundo orden (RLC): respuesta natural y al escalón](/curso/circuitos-i/7).

**Necesitas:** la ley de Ohm y las de Kirchhoff ([capítulo 1](/curso/circuitos-i/1)) y los divisores de tensión ([capítulo 1](/curso/circuitos-i/1)).

**Al terminar podrás:**
- Usar las dos reglas del op-amp ideal para analizar cualquier circuito con él.
- Calcular la ganancia de las configuraciones inversora y no inversora.
- Reconocer el seguidor de tensión y para qué sirve.
- Analizar el sumador y el amplificador de diferencia.

## Aprende construyendo

### Tema 1: El op-amp ideal y sus dos reglas · Fundamentos · 35 min

#### Explicación

> 📖 Alexander y Sadiku, secciones 5.2 a 5.4.

**Para qué sirve:** el amplificador operacional es el bloque más usado de la electrónica analógica: amplifica, suma, resta, filtra y acondiciona señales de sensores.

**La idea:** con realimentación negativa, el op-amp **ideal** cumple dos reglas de oro que resuelven casi todo:

\[
\boxed{\text{(1) No entra corriente por las entradas: } i_+ = i_- = 0}
\]
\[
\boxed{\text{(2) Las dos entradas quedan a la misma tensión: } v_+ = v_-}
\]

La regla (1) viene de la impedancia de entrada infinita; la (2) (el «cortocircuito virtual») viene de la ganancia enorme más la realimentación negativa. Con ellas, se aplica LCK en el nodo de la entrada inversora y sale la ganancia.

> **Error común:** aplicar \(v_+ = v_-\) sin realimentación negativa. Las reglas valen solo cuando hay realimentación del salida a la entrada \(-\) (en lazo abierto, el op-amp se satura).

#### Ejemplos

```practica
id: opamp-reglas
pregunta: En un op-amp ideal con realimentación negativa, ¿cuánta corriente entra por la entrada inversora?
respuesta: 0
unidad: A
tolerancia: 1%
pista: Regla (1): impedancia de entrada infinita.
solucion: \(i_- = 0\): no entra corriente por las entradas del op-amp ideal.
paso: \(i_- = 0\): no entra corriente por las entradas del op-amp ideal.
paso: Resultado comprobado: 0.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «El op-amp ideal y sus dos reglas»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Amplificador inversor · Fundamentos · 35 min

#### Explicación

> 📖 Alexander y Sadiku, sección 5.5.

**La idea:** con la entrada \(+\) a tierra, el cortocircuito virtual pone la entrada \(-\) también a \(0\) V («tierra virtual»). Aplicando LCK ahí sale

\[
\boxed{V_{out} = -\frac{R_f}{R_{in}}\,V_{in}}
\]

El signo menos **invierte** la señal; la ganancia la fijan solo las dos resistencias.

![Amplificador inversor: Rin de la señal al nodo −, Rf de realimentación, entrada + a tierra; la ganancia es −Rf/Rin](/content/figures/circuitos/c09-opamp-inversor.svg)

#### Ejemplos

```practica
id: opamp-inversor
pregunta: Inversor con \(R_f = 100\ \text{k}\Omega\), \(R_{in} = 10\ \text{k}\Omega\) y \(V_{in} = 0{,}5\ \text{V}\). ¿Cuál es \(V_{out}\)?
respuesta: -5
unidad: V
tolerancia: 1%
pista: \(V_{out} = -(R_f/R_{in})V_{in}\).
solucion: Ganancia \(-100/10 = -10\); \(V_{out} = -10 \times 0{,}5 = -5\ \text{V}\).
paso: Ganancia \(-100/10 = -10\); \(V_{out} = -10 \times 0{,}5 = -5\ \text{V}\).
paso: Resultado comprobado: -5.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Amplificador inversor»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Amplificador no inversor y seguidor · Fundamentos · 35 min

#### Explicación

> 📖 Alexander y Sadiku, sección 5.6.

**La idea:** si la señal entra por la terminal \(+\), la ganancia es

\[
\boxed{V_{out} = \left(1 + \frac{R_f}{R_{in}}\right)V_{in}}
\]

siempre positiva y nunca menor que 1. Caso especial: si \(R_f = 0\) (o \(R_{in}=\infty\)), la ganancia es **1**: es el **seguidor de tensión** (buffer), que no amplifica pero aísla etapas (impedancia de entrada altísima, de salida baja).

![Amplificador no inversor: la señal entra por la terminal +, con Rf y Rin formando el divisor de realimentación; la ganancia es 1 + Rf/Rin](/content/figures/circuitos/c09-ej2-no-inversor.svg)

#### Ejemplos

```practica
id: opamp-noinv
pregunta: No inversor con \(R_f = 100\ \text{k}\Omega\), \(R_{in} = 10\ \text{k}\Omega\), \(V_{in} = 0{,}5\ \text{V}\). ¿\(V_{out}\)?
respuesta: 5.5
unidad: V
tolerancia: 1%
pista: \(V_{out} = (1 + R_f/R_{in})V_{in}\).
solucion: Ganancia \(1 + 100/10 = 11\); \(V_{out} = 11 \times 0{,}5 = 5{,}5\ \text{V}\).
paso: Ganancia \(1 + 100/10 = 11\); \(V_{out} = 11 \times 0{,}5 = 5{,}5\ \text{V}\).
paso: Resultado comprobado: 5.5.
```

```practica
id: opamp-seguidor
pregunta: Un seguidor de tensión recibe \(V_{in} = 2{,}5\ \text{V}\). ¿Cuánto vale \(V_{out}\)?
respuesta: 2.5
unidad: V
tolerancia: 1%
pista: La ganancia del seguidor es 1.
solucion: \(V_{out} = V_{in} = 2{,}5\ \text{V}\); sirve para aislar, no para amplificar.
paso: \(V_{out} = V_{in} = 2{,}5\ \text{V}\); sirve para aislar, no para amplificar.
paso: Resultado comprobado: 2.5.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Amplificador no inversor y seguidor»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Sumador y amplificador de diferencia · Aplicación · 40 min

#### Explicación

> 📖 Alexander y Sadiku, secciones 5.7 y 5.8.

**El sumador** (inversor con varias entradas) combina señales:

\[
\boxed{V_{out} = -\left(\frac{R_f}{R_1}V_1 + \frac{R_f}{R_2}V_2 + \dots\right)}
\]

Si todas las resistencias son iguales, \(V_{out} = -(V_1 + V_2 + \dots)\). **El amplificador de diferencia** (resistencias balanceadas \(R_2/R_1 = R_4/R_3\)) da

\[
V_{out} = \frac{R_2}{R_1}\,(V_2 - V_1),
\]

base de los amplificadores de instrumentación para sensores.

#### Ejemplos

```practica
id: opamp-sumador
pregunta: Sumador con \(R_f = R_1 = R_2 = 10\ \text{k}\Omega\), \(V_1 = 1\ \text{V}\), \(V_2 = 2\ \text{V}\). ¿\(V_{out}\)?
respuesta: -3
unidad: V
tolerancia: 1%
pista: Con todas iguales, \(V_{out} = -(V_1 + V_2)\).
solucion: \(V_{out} = -(1 + 2) = -3\ \text{V}\).
paso: \(V_{out} = -(1 + 2) = -3\ \text{V}\).
paso: Resultado comprobado: -3.
```

```practica
id: opamp-resta
pregunta: Amplificador de diferencia con \(R_2/R_1 = 2\), \(V_1 = 1\ \text{V}\), \(V_2 = 3\ \text{V}\). ¿\(V_{out}\)?
respuesta: 4
unidad: V
tolerancia: 1%
pista: \(V_{out} = (R_2/R_1)(V_2 - V_1)\).
solucion: \(V_{out} = 2\,(3 - 1) = 4\ \text{V}\).
paso: \(V_{out} = 2\,(3 - 1) = 4\ \text{V}\).
paso: Resultado comprobado: 4.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Sumador y amplificador de diferencia»:** revisa signos, unidades y cada paso algebraico.

## Taller 6: Las cuatro configuraciones básicas

> **Qué vas a hacer:** calcular a mano las ganancias de las cuatro configuraciones con las dos reglas de oro, y comprobarlas con Python.
> **Tiempo:** 40 min · **Probado con:** Python 3. Las salidas son reales.

### Paso 1. Inversor y no inversor (a mano)

Con \(R_f = 100\ \text{k}\Omega\), \(R_{in} = 10\ \text{k}\Omega\), \(V_{in} = 0{,}5\ \text{V}\): el **inversor** da \(-\frac{R_f}{R_{in}}V_{in} = -10 \times 0{,}5 = -5\ \text{V}\); el **no inversor** da \((1+\frac{R_f}{R_{in}})V_{in} = 11 \times 0{,}5 = 5{,}5\ \text{V}\).

### Paso 2. Sumador y diferencia (a mano)

Sumador con resistencias iguales y \(V_1=1\), \(V_2=2\): \(V_{out} = -(1+2) = -3\ \text{V}\). Diferencia con \(R_2/R_1 = 2\), \(V_1=1\), \(V_2=3\): \(V_{out} = 2(3-1) = 4\ \text{V}\).

### Paso 3. Comprueba con Python

**Archivo:** `taller6.py`

```python
# Taller 6 · Circuitos I: ganancias de las configuraciones básicas del op-amp
Rf, Rin = 100e3, 10e3
Vin = 0.5
print(f"inversor:    {-Rf/Rin * Vin:.1f} V")
print(f"no inversor: {(1 + Rf/Rin) * Vin:.1f} V")
print(f"sumador:     {-(1 + 2):.1f} V")   # R iguales, V1=1, V2=2
print(f"diferencia:  {2*(3 - 1):.1f} V")  # R2/R1=2, V1=1, V2=3
```

```bash
python3 taller6.py
```

**Salida real:**
```text
inversor:    -5.0 V
no inversor: 5.5 V
sumador:     -3.0 V
diferencia:  4.0 V
```

Las cuatro salen de aplicar las mismas dos reglas (no entra corriente, \(v_+ = v_-\)) y LCK en el nodo inversor.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| El inversor te da positivo | Olvidaste el signo menos | El inversor siempre invierte: \(V_{out} = -\frac{R_f}{R_{in}}V_{in}\). |
| El no inversor te da menos de 1× | Usaste la fórmula del inversor | No inversor: \(1 + \frac{R_f}{R_{in}}\), nunca menor que 1. |
| La salida se «pega» en ±Vcc | Pediste más ganancia de la que da la alimentación | El op-amp satura cerca de \(\pm V_{cc}\); baja la ganancia o la señal. |

### Retos para afianzar

1. Diseña un inversor de ganancia exacta \(-4\) con resistencias comerciales (serie E12).
2. ¿Qué pasa con el seguidor de tensión si le conectas una carga de \(1\ \text{k}\Omega\)? ¿Por qué sirve para «aislar» etapas?
3. Convierte el sumador en un mezclador de audio de 3 canales: ¿cómo ajustas el volumen de cada entrada por separado?

<details>
<summary>Ver las respuestas</summary>

1. En E12 no hay dos valores cuyo cociente sea exactamente 4. Se combinan: \(R_{in} = 10\) kΩ y \(R_f = 18+22 = 40\) kΩ en serie. Recuerda la tolerancia: con resistencias del 1 % la ganancia real queda entre \(-3{,}92\) y \(-4{,}08\).
2. La salida no cambia: el amplificador pone la corriente (10 mA con 10 V) y a la etapa anterior no le pide casi nada. Un divisor de 10 kΩ conectado directo a 1 kΩ se hundiría. El límite es la corriente máxima del chip, unos 20 mA.
3. Pon un potenciómetro antes de cada entrada, como divisor, seguido de su resistencia fija \(R_i\). La entrada inversora es una tierra virtual, así que mover un canal no altera los otros. Un control común de volumen va en \(R_f\).

</details>
