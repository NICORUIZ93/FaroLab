# Módulo 4: Capacitores e inductores

> 📖 **Tu libro:** Alexander y Sadiku, *Fundamentos de circuitos eléctricos* (5.ª ed.), capítulo 6 «Capacitores e inductores». (Los valores numéricos de abajo están verificados con cálculo.)

**Vienes de:** [Módulo 3: Teoremas de circuitos](/curso/circuitos-i/3).

**Sigues con:** [Módulo 5: Circuitos de primer orden (RC y RL): respuesta natural y al escalón](/curso/circuitos-i/5).

**Necesitas:** el [capítulo 0](/curso/circuitos-i/0) (corriente, tensión, energía), la derivada e integral ([Cálculo, capítulos 1 y 3](/curso/calculo/1)) y las reglas de serie/paralelo del [capítulo 1](/curso/circuitos-i/1).

**Al terminar podrás:**
- Relacionar corriente y tensión en un capacitor (\(i = C\,dv/dt\)) y en un inductor (\(v = L\,di/dt\)).
- Calcular la energía almacenada en cada uno.
- Combinar capacitores e inductores en serie y en paralelo.
- Saber qué hacen en corriente continua (CC) en estado estable.

## Aprende construyendo

### Tema 1: El capacitor · Fundamentos · 35 min

#### Explicación

> 📖 Alexander y Sadiku, sección 6.2.

**Para qué sirve:** un capacitor almacena energía en un campo eléctrico; se usa para filtrar, estabilizar tensiones y guardar carga.

**La idea:** la carga almacenada es proporcional a la tensión, con la capacitancia \(C\) (en faradios, F) como constante:

\[
\boxed{q = C\,v}
\]

Como la corriente es la razón de cambio de la carga, derivando:

\[
\boxed{i = C\,\frac{dv}{dt}}
\]

De aquí una consecuencia clave: **la tensión en un capacitor no puede cambiar de golpe** (eso pediría corriente infinita). En **CC en estado estable** \(dv/dt = 0\), así que \(i = 0\): el capacitor se comporta como un **circuito abierto**.

La energía almacenada es

\[
\boxed{w = \tfrac{1}{2}\,C\,v^{2}}
\]

![Capacitor: dos placas conductoras separadas por un dieléctrico; almacena carga en el campo eléctrico entre ellas](/content/figures/circuitos/c10-capacitor.svg)

> **Error común:** confundir faradios con microfaradios. Casi todos los capacitores reales están en µF, nF o pF; un faradio es enorme.

#### Ejemplos

```practica
id: cap-carga
pregunta: Un capacitor de \(2\ \mu\text{F}\) tiene \(10\ \text{V}\). ¿Qué carga almacena?
respuesta: 20
unidad: µC
tolerancia: 1%
pista: \(q = Cv\); cuida las unidades (µF × V = µC).
solucion: \(q = 2\ \mu\text{F} \times 10\ \text{V} = 20\ \mu\text{C}\).
paso: \(q = 2\ \mu\text{F} \times 10\ \text{V} = 20\ \mu\text{C}\).
paso: Resultado comprobado: 20.
```

```practica
id: cap-energia
pregunta: ¿Cuánta energía almacena ese capacitor de \(2\ \mu\text{F}\) a \(10\ \text{V}\)?
respuesta: 100
unidad: µJ
tolerancia: 1%
pista: \(w = \tfrac{1}{2}Cv^2\).
solucion: \(w = \tfrac{1}{2}\,(2\ \mu\text{F})(10)^2 = 100\ \mu\text{J}\).
paso: \(w = \tfrac{1}{2}\,(2\ \mu\text{F})(10)^2 = 100\ \mu\text{J}\).
paso: Resultado comprobado: 100.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «El capacitor»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: El inductor · Fundamentos · 35 min

#### Explicación

> 📖 Alexander y Sadiku, sección 6.3.

**Para qué sirve:** un inductor almacena energía en un campo magnético; aparece en fuentes conmutadas, filtros y motores.

**La idea:** la tensión es proporcional a la razón de cambio de la corriente, con la inductancia \(L\) (en henrios, H):

\[
\boxed{v = L\,\frac{di}{dt}}
\]

Consecuencia dual a la del capacitor: **la corriente en un inductor no puede cambiar de golpe**. En **CC en estado estable** \(di/dt = 0\), así que \(v = 0\): el inductor se comporta como un **cortocircuito**.

La energía almacenada es

\[
\boxed{w = \tfrac{1}{2}\,L\,i^{2}}
\]

![Inductor: bobina de alambre que almacena energía en el campo magnético cuando circula corriente](/content/figures/circuitos/c11-inductor.svg)

#### Ejemplos

```practica
id: ind-energia
pregunta: Un inductor de \(5\ \text{mH}\) lleva \(2\ \text{A}\). ¿Cuánta energía almacena?
respuesta: 10
unidad: mJ
tolerancia: 1%
pista: \(w = \tfrac{1}{2}Li^2\).
solucion: \(w = \tfrac{1}{2}\,(5\ \text{mH})(2)^2 = 10\ \text{mJ}\).
paso: \(w = \tfrac{1}{2}\,(5\ \text{mH})(2)^2 = 10\ \text{mJ}\).
paso: Resultado comprobado: 10.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «El inductor»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Combinaciones en serie y en paralelo · Aplicación · 40 min

#### Explicación

> 📖 Alexander y Sadiku, secciones 6.2 y 6.3.

**La idea:** capacitores e inductores se combinan **al revés que los resistores**.

- **Capacitores en paralelo** se suman: \(C_{eq} = C_1 + C_2 + \dots\)
- **Capacitores en serie** se combinan como resistencias en paralelo: \(\dfrac{1}{C_{eq}} = \dfrac{1}{C_1} + \dfrac{1}{C_2} + \dots\)
- **Inductores en serie** se suman: \(L_{eq} = L_1 + L_2 + \dots\)
- **Inductores en paralelo** se combinan como resistencias en paralelo.

#### Ejemplos

```practica
id: cap-serie
pregunta: Dos capacitores de \(6\ \mu\text{F}\) y \(3\ \mu\text{F}\) en serie. ¿Capacitancia equivalente?
respuesta: 2
unidad: µF
tolerancia: 1%
pista: En serie se combinan como resistencias en paralelo: producto sobre suma.
solucion: \(C_{eq} = \dfrac{6\cdot 3}{6+3} = \dfrac{18}{9} = 2\ \mu\text{F}\).
paso: \(C_{eq} = \dfrac{6\cdot 3}{6+3} = \dfrac{18}{9} = 2\ \mu\text{F}\).
paso: Resultado comprobado: 2.
```

```practica
id: cap-paralelo
pregunta: Los mismos \(6\ \mu\text{F}\) y \(3\ \mu\text{F}\), ahora en paralelo. ¿Equivalente?
respuesta: 9
unidad: µF
tolerancia: 1%
pista: En paralelo, los capacitores se suman.
solucion: \(C_{eq} = 6 + 3 = 9\ \mu\text{F}\).
paso: \(C_{eq} = 6 + 3 = 9\ \mu\text{F}\).
paso: Resultado comprobado: 9.
```

```practica
id: ind-serie
pregunta: Dos inductores de \(4\ \text{mH}\) y \(12\ \text{mH}\) en serie. ¿Inductancia equivalente?
respuesta: 16
unidad: mH
tolerancia: 1%
pista: En serie, los inductores se suman (como resistencias).
solucion: \(L_{eq} = 4 + 12 = 16\ \text{mH}\).
paso: \(L_{eq} = 4 + 12 = 16\ \text{mH}\).
paso: Resultado comprobado: 16.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Combinaciones en serie y en paralelo»:** revisa signos, unidades y cada paso algebraico.

## Taller 4: Capacitores e inductores

> **Qué vas a hacer:** calcular a mano carga, energía y combinaciones serie/paralelo, y comprobarlo con Python.
> **Tiempo:** 35 min · **Probado con:** Python 3. Las salidas son reales.

### Paso 1. Carga y energía (a mano)

Capacitor de \(2\ \mu\text{F}\) a \(10\ \text{V}\): \(q = Cv = 20\ \mu\text{C}\) y \(w = \tfrac12 Cv^2 = 100\ \mu\text{J}\).

### Paso 2. Combinaciones (a mano)

Capacitores \(6\ \mu\text{F}\) y \(3\ \mu\text{F}\): en **serie** \(\frac{6\cdot3}{6+3} = 2\ \mu\text{F}\) (como resistencias en paralelo), en **paralelo** \(6+3 = 9\ \mu\text{F}\). Inductores \(4\ \text{mH}\) y \(12\ \text{mH}\): en **serie** \(16\ \text{mH}\), en **paralelo** \(\frac{4\cdot12}{4+12} = 3\ \text{mH}\).

### Paso 3. Comprueba con Python

**Archivo:** `taller4.py`

```python
# Taller 4 · Circuitos I: capacitores e inductores
# 1) Carga y energía en un capacitor: C = 2 µF, v = 10 V
C, v = 2e-6, 10
print(f"1) q = {C*v*1e6:.0f} µC ; w = {0.5*C*v**2*1e6:.0f} µJ")

# 2) Capacitores 6 µF y 3 µF: serie y paralelo
C1, C2 = 6e-6, 3e-6
print(f"2) C serie = {C1*C2/(C1+C2)*1e6:.1f} µF ; C paralelo = {(C1+C2)*1e6:.1f} µF")

# 3) Inductores 4 mH y 12 mH: serie y paralelo
L1, L2 = 4e-3, 12e-3
print(f"3) L serie = {(L1+L2)*1e3:.1f} mH ; L paralelo = {L1*L2/(L1+L2)*1e3:.1f} mH")
```

```bash
python3 taller4.py
```

**Salida real:**
```text
1) q = 20 µC ; w = 100 µJ
2) C serie = 2.0 µF ; C paralelo = 9.0 µF
3) L serie = 16.0 mH ; L paralelo = 3.0 mH
```

Fíjate en la dualidad: los capacitores en serie se combinan como los inductores (o resistencias) en paralelo, y viceversa.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| La energía sale 10⁶ veces mal | Olvidaste pasar µF a F | \(w = \tfrac12 Cv^2\) con \(C\) en faradios. |
| Capacitores en serie te dan más que cada uno | Los sumaste (como resistencias en serie) | En serie se combinan como paralelo: producto sobre suma. |
| Inductores al revés | Confundiste la regla con la del capacitor | Inductor se comporta como resistencia: serie suma, paralelo producto/suma. |

### Retos para afianzar

1. ¿Cuánta energía guarda un capacitor de \(470\ \mu\text{F}\) cargado a \(5\ \text{V}\)? ¿Y a \(12\ \text{V}\)? (La energía va con \(v^2\).)
2. Combina tres capacitores iguales de \(9\ \mu\text{F}\) en serie: ¿cuánto da? ¿Y en paralelo?
3. En CC estable, ¿qué es un capacitor y qué un inductor? Dibuja el circuito equivalente y comprueba que la fuente «ve» solo las resistencias.

<details>
<summary>Ver las respuestas</summary>

1. \(\frac12\cdot470\cdot10^{-6}\cdot25 = 5{,}9\) mJ a 5 V, y 33,8 mJ a 12 V. La tensión subió 2,4 veces y la energía \(2{,}4^2 = 5{,}76\).
2. En serie \(\frac93 = 3\ \mu\text{F}\). En paralelo \(3\cdot9 = 27\ \mu\text{F}\).
3. El capacitor es un **circuito abierto** (no pasa corriente) y el inductor, un **cable** (no cae tensión). Borra los capacitores, reemplaza las bobinas por cables y resuelve lo que queda con Ohm y Kirchhoff.

</details>
