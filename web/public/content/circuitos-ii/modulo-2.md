# Módulo 2: Análisis de circuitos AC en estado estacionario

**Vienes de:** [Módulo 1](/curso/circuitos-ii/1) — ya dominas fasores e impedancias.

**Sigues con:** [Módulo 3: Potencia en AC: media, eficaz, compleja y factor de potencia](/curso/circuitos-ii/3).
**Necesitas:** Nodos, mallas, superposición y Thévenin ([capítulo 2](/curso/circuitos-i/2)) con números complejos.
**Al terminar podrás:**
- Aplicar nodos, mallas, Thévenin y op-amps directamente sobre impedancias complejas \(Z(j\omega)\).
- Usar superposición correctamente cuando hay fuentes a distintas frecuencias.

### Antes de empezar: el problema en palabras y los símbolos

Todo lo que aprendiste en Circuitos I sigue valiendo. Nodos, mallas, divisores y Thévenin no cambian; solo que ahora cada «resistencia» es un número complejo. La dificultad es de aritmética, no de ideas. Por eso conviene ir paso a paso y comprobar.

| Símbolo | Qué es |
|---|---|
| \(j\omega L\) | Impedancia de la bobina: crece con la frecuencia |
| \(-\frac{j}{\omega C}\) | Impedancia del capacitor: baja con la frecuencia |
| \(Y = \frac1Z\) | Admitancia: qué tan fácil pasa la corriente. En paralelo se suman |
| \(\parallel\) | En paralelo |

### Tema 1: Nodos, mallas y Thévenin con fasores · Integración · 35 min

#### Explicación

**Problema de apertura**
Tienes un circuito AC con resistores, bobinas, capacitores y fuentes dependientes a \(60\,\text{Hz}\). ¿Cómo aplicas nodos y mallas sin volver a las EDO?

Todas las leyes de Kirchhoff y teoremas de red que aprendiste en DC (nodos, mallas, superposición, Thévenin, op-amp ideal) son **100 % válidos en AC**: solo reemplaza cada resistencia \(R\) por su impedancia compleja \(Z(j\omega)\) y opera con aritmética compleja ([Matemáticas Base, capítulo 5](/curso/matematicas-base/5)).

**Regla crucial para superposición multifrecuencia:** si dos fuentes oscilan a frecuencias distintas (p. ej. \(\omega_1 = 0\,\text{rad/s}\) DC y \(\omega_2 = 100\,\text{rad/s}\) AC), **no puedes sumar sus fasores**; calcula la respuesta temporal \(v_1(t)\) y \(v_2(t)\) por separado (recalculando \(Z(j\omega)\) para cada frecuencia) y suma en el tiempo: \(v(t) = v_1(t) + v_2(t)\).

#### Ejemplos

![Circuito AC para análisis nodal y de mallas](/content/figures/circuitos/c14-fasor-rlc.svg)

**Ejemplo resuelto.** Una fuente de \(10\angle 0^\circ\) V alimenta en serie \(4\ \Omega\) y un capacitor de \(-j3\ \Omega\).

1. Impedancia total: \(Z = 4 - j3 = 5\angle{-36{,}87^\circ}\ \Omega\).
2. Corriente: \(I = \dfrac{10\angle 0^\circ}{5\angle{-36{,}87^\circ}} = 2\angle 36{,}87^\circ\) A.
3. Tensión en la resistencia: \(V_R = 4I = 8\angle 36{,}87^\circ\) V.
4. Tensión en el capacitor: \(V_C = (-j3)\,I = 6\angle{-53{,}13^\circ}\) V.

Comprobación: 8 V y 6 V están a 90° entre sí, y \(\sqrt{8^2 + 6^2} = 10\) V. No se suman como números corrientes.

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-2-1
pregunta: Un divisor fasorial tiene \(3\ \Omega\) en serie con \(j4\ \Omega\) y 10 V. ¿Cuál es el módulo de la tensión en la bobina?
respuesta: 8
unidad: V
tolerancia: 1%
pista: El módulo de la impedancia total es \(\sqrt{3^2+4^2}\).
solucion: \(10\cdot4/5=8\) V.
paso: El módulo de la impedancia total es \(\sqrt{3^2+4^2}\).
paso: \(10\cdot4/5=8\) V.
```

### Tema 2: Impedancia equivalente y divisores con fasores · Integración · 30 min

#### Explicación

**Idea clave**
Antes de aplicar nodos o mallas conviene **simplificar la red**: combinar impedancias en serie y en paralelo, igual que resistencias en DC, pero con aritmética compleja. En serie se suman, \(Z_{eq}=Z_1+Z_2+\dots\); en paralelo se suma el inverso, \(1/Z_{eq}=\sum 1/Z_k\), o para dos ramas \(Z_{eq}=Z_1 Z_2/(Z_1+Z_2)\).

Con la red reducida, los **divisores** dan una tensión o una corriente sin resolver todo el sistema. Divisor de tensión: \(\mathbf{V}_k=\mathbf{V}\,Z_k/\sum Z\). Divisor de corriente de dos ramas: \(\mathbf{I}_1=\mathbf{I}\,Z_2/(Z_1+Z_2)\); la corriente se va más por la rama de **menor** impedancia.

#### Ejemplos

**Ejemplo resuelto**
Reduce \(Z_1=4+j3\,\Omega\) en serie con el paralelo de \(6\,\Omega\) y \(-j8\,\Omega\); luego reparte una corriente de \(5\angle 0^\circ\,\text{A}\) que entra a ese paralelo.

<details>
<summary>Ver solución paso a paso</summary>

- **Paso 1 · Paralelo:** \(Z_p=\dfrac{6\cdot(-j8)}{6-j8}=3.84-j2.88\,\Omega=4.8\angle -36.87^\circ\,\Omega\).
- **Paso 2 · Serie:** \(Z_{eq}=(4+j3)+(3.84-j2.88)=\mathbf{7.84+j0.12\,\Omega}\) (casi resistiva).
- **Paso 3 · Divisor de corriente:** por \(6\,\Omega\): \(\mathbf{I}_R=5\cdot\dfrac{-j8}{6-j8}\Rightarrow|\mathbf{I}_R|=4\,\text{A}\); por \(-j8\,\Omega\): \(|\mathbf{I}_C|=3\,\text{A}\).
- **Comprobación:** \(|\mathbf{I}_R|^2+|\mathbf{I}_C|^2=4^2+3^2=5^2\), porque las dos ramas (R y C) están a \(90^\circ\).

</details>

![Red RLC para reducir y repartir](/content/figures/circuitos/c14-fasor-rlc.svg)

Resuelve y comprueba al instante:


#### Comprueba que funciona
```practica
id: ac-zeq-serie
pregunta: Dos impedancias en serie, \(Z_1=4+j3\ \Omega\) y \(Z_2=2-j7\ \Omega\). ¿Cuánto vale \(|Z_{eq}|\)?
respuesta: 7.211
unidad: Ω
tolerancia: 2%
pista: En serie se suman: \(Z_{eq}=(4+2)+j(3-7)=6-j4\). Luego \(|Z_{eq}|=\sqrt{6^2+4^2}\).
solucion: \(Z_{eq}=6-j4\Rightarrow|Z_{eq}|=\sqrt{52}=7.21\ \Omega\).
paso: \(Z_{eq}=6-j4\Rightarrow|Z_{eq}|=\sqrt{52}=7.21\ \Omega\).
```

```practica
id: ac-zeq-paralelo
pregunta: Un resistor de \(10\ \Omega\) en paralelo con \(Z_C=-j10\ \Omega\). ¿Cuánto vale \(|Z_{eq}|\)?
respuesta: 7.071
unidad: Ω
tolerancia: 2%
pista: Dos ramas: \(Z_{eq}=\dfrac{Z_1 Z_2}{Z_1+Z_2}=\dfrac{10\cdot(-j10)}{10-j10}\).
solucion: \(Z_{eq}=5-j5\ \Omega\Rightarrow|Z_{eq}|=\sqrt{50}=7.07\ \Omega\).
paso: \(Z_{eq}=5-j5\ \Omega\Rightarrow|Z_{eq}|=\sqrt{50}=7.07\ \Omega\).
```

### Tema 3: Práctica de nodos, mallas y Thévenin en régimen AC · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Análisis nodal en AC](/content/figures/circuitos/circuitos-ii-m2-fig2-510.svg)

Al nodo \(\mathbf{V}_1\) entra \(2\angle 0^\circ\,\text{A}\) y se conectan a tierra \(R = 4\,\Omega\) y \(Z_C = -j4\,\Omega\). Halla \(\mathbf{V}_1\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En régimen sinusoidal permanente, aplicamos LKC en el nodo usando admitancias complejas (\(Y = 1/R + 1/Z_C\)) y obtenemos \(\mathbf{V}_1 = \mathbf{I}_s / Y\).
- **Paso 2 · Planteamiento y cálculo:** \(Y = \frac{1}{4} + \frac{1}{-j4} = 0.25 + j0.25 = 0.3536\angle 45^\circ\,\text{S}\). \(\mathbf{V}_1 = \frac{2\angle 0^\circ}{0.3536\angle 45^\circ} = \mathbf{5.657\angle -45^\circ\,\text{V}}\).
- **Comprobación:** Verifica LKC en el nodo (\(\mathbf{V}_1/4 + \mathbf{V}_1/(-j4) = 2\angle 0^\circ\,\text{A}\)) y el ángulo negativo típico de una carga RC.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Malla única AC](/content/figures/circuitos/circuitos-ii-m2-fig3-510.svg)

Halla \(\mathbf{I}\) si \(\mathbf{V}_s = 24\angle 30^\circ\,\text{V}\) alimenta \(6\,\Omega\) en serie con \(j8\,\Omega\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** En un lazo serie AC la ley de Ohm fasorial establece \(\mathbf{I} = \frac{\mathbf{V}_s}{Z_{\text{eq}}}\): en forma polar se dividen las magnitudes y se restan los ángulos.
- **Desarrollo paso a paso:** \(Z = 6+j8 = 10\angle 53.13^\circ\,\Omega \implies \mathbf{I} = 2.4\angle -23.13^\circ\,\text{A}\).
- **Comprobación:** Comprueba magnitud, fase (en grados o radianes) y que se cumplan KVL/KCL o la condición de equilibrio en forma compleja.

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Thévenin en AC](/content/figures/circuitos/c08-thevenin.svg)

Una fuente \(10\angle 0^\circ\,\text{V}\) en serie con \(j5\,\Omega\) y \(5\,\Omega\) a tierra (salida en el paralelo sobre \(5\,\Omega\)). Halla \(\mathbf{V}_{\text{th}}\) y \(Z_{\text{th}}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** El equivalente de Thévenin en AC usa la misma regla que en DC pero con impedancias complejas: \(\mathbf{V}_{\text{th}}\) por divisor de tensión y \(Z_{\text{th}}\) con la fuente de voltaje en cortocircuito.
- **Desarrollo paso a paso:** \(\mathbf{V}_{\text{th}} = 10\frac{5}{5+j5} = \mathbf{7.071\angle -45^\circ\,\text{V}}\), \(Z_{\text{th}} = 5\parallel j5 = \mathbf{2.5 + j2.5\,\Omega}\).
- **Comprobación:** Comprueba magnitud, fase (en grados o radianes) y que se cumplan KVL/KCL o la condición de equilibrio en forma compleja.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Superposición DC + AC](/content/figures/circuitos/c10-capacitor.svg)

Una fuente \(v_s(t) = 10 + 10\cos(100t)\,\text{V}\) alimenta \(R = 10\,\Omega\) en serie con \(C = 1\,\text{mF}\). Halla \(v_C(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En superposición multifrecuencia (\(\omega_1 = 0\,\text{rad/s}\) DC y \(\omega_2 = 100\,\text{rad/s}\) AC), no se pueden sumar fasores de frecuencias distintas: se resuelve cada frecuencia por separado recalculando \(Z(j\omega)\) y se suma en el tiempo.
- **Paso 2 · Planteamiento:** Separar el análisis en componente DC (\(\omega = 0\)) y componente AC (\(\omega = 100\,\text{rad/s}\)).
- **Paso 3 · Despeje y cálculo:** En DC (\(\omega=0\)): \(C\) abierto \(\implies V_{C,1} = 10\,\text{V}\). En AC (\(\omega=100\)): \(Z_C = -j10\,\Omega\), divisor \(\mathbf{V}_{C,2} = 7.071\angle -45^\circ\,\text{V}\).
- **Paso 4 · Resultado final:** \(\mathbf{v_C(t) = 10 + 7.071\cos(100t - 45^\circ)\,\text{V}}\).
- **Comprobación:** Comprueba ambos límites de frecuencia: en DC el capacitor bloquea corriente (\(V_C = 10\,\text{V}\)) y en AC el divisor complejo da magnitud \(1/\sqrt{2}\) de \(10\,\text{V}\) con atraso de \(45^\circ\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Op-amp integrador/filtro en AC](/content/figures/circuitos/c09-opamp-inversor.svg)

Un op-amp inversor tiene \(R_1 = 10\,\text{k}\Omega\) y en la realimentación \(R_f = 10\,\text{k}\Omega \parallel C_f = 10\,\text{nF}\). Calcula la ganancia \(\mathbf{V}_o/\mathbf{V}_i\) a \(\omega = 10\,000\,\text{rad/s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Con realimentación negativa, el Op-Amp ideal cumple dos reglas físicas: no entra corriente por sus entradas (\(i_+ = i_- = 0\)) y las iguala en tensión (\(v_+ = v_-\), cortocircuito virtual). En Op-Amp reales se añaden límites de rieles (\(\pm V_{CC}\)), ancho de banda (\(f_c = \text{GBWP}/|A_v|\)) y Slew Rate.
- **Paso 2 · Planteamiento:** \(Z_C = -j10\,\text{k}\Omega\); \(Z_f = 10\,\text{k}\parallel(-j10\,\text{k}) = 5 - j5\,\text{k}\Omega\).
- **Paso 3 · Despeje y cálculo:** Ganancia \(-Z_f/R_1 = \mathbf{-0.5 + j0.5 = 0.707\angle 135^\circ}\).
- **Comprobación:** Comprueba \(|V_o| < V_{\text{sat}}\) (sin recorte contra rieles) y la LKC en el nodo inversor.

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Dos mallas AC](/content/figures/circuitos/c06-mallas.svg)

Malla 1: \(10\angle 0^\circ\,\text{V}\), \(4\,\Omega\) y \(j4\,\Omega\) compartida con Malla 2; Malla 2 tiene \(-j4\,\Omega\) y \(4\,\Omega\). Halla \(\mathbf{I}_2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** El análisis de mallas en AC aplica LKV exactamente igual que en DC sustituyendo cada resistencia por su impedancia compleja \(Z(j\omega)\).
- **Paso 2 · Planteamiento:** \((4+j4)\mathbf{I}_1 - j4\mathbf{I}_2 = 10\); \(-j4\mathbf{I}_1 + 4\mathbf{I}_2 = 0 \implies \mathbf{I}_1 = -j\mathbf{I}_2\).
- **Paso 3 · Despeje y cálculo:** Sustituyendo: \((-j4+4)\mathbf{I}_2 - j4\mathbf{I}_2 = (4-j8)\mathbf{I}_2 = 10 \implies \mathbf{I}_2 = \frac{10}{4-j8} = \mathbf{0.5 + j1\,\text{A}}\).
- **Comprobación:** Sustituye \(\mathbf{I}_1 = 1 - j0.5\,\text{A}\) e \(\mathbf{I}_2 = 0.5 + j1\,\text{A}\) en la Malla 1: \((4+j4)(1-j0.5) - j4(0.5+j1) = 6 + j2 + 4 - j2 = 10\,\text{V}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Fuente dependiente en AC](/content/figures/circuitos/c05-nodal.svg)

Un circuito tiene nodo \(\mathbf{V}_o\) con \(5\,\Omega\) y \(-j5\,\Omega\) a tierra, alimentado por \(10\angle 0^\circ\,\text{V}\) vía \(5\,\Omega\) y una fuente de corriente dependiente \(0.1\mathbf{V}_o\) entrando al nodo. Halla \(\mathbf{V}_o\).

<details>
<summary>Ver solución paso a paso</summary>

LKC: \(\frac{10 - \mathbf{V}_o}{5} + 0.1\mathbf{V}_o = \frac{\mathbf{V}_o}{5} + \frac{\mathbf{V}_o}{-j5} \implies 2 = \mathbf{V}_o(0.4 - 0.1 + j0.2) = \mathbf{V}_o(0.3 + j0.2) \implies \mathbf{V}_o = \frac{2}{0.3+j0.2} = \mathbf{5.547\angle -33.69^\circ\,\text{V}}\).

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Puente de impedancias equilibrado](/content/figures/circuitos/circuitos-ii-m2-fig4-510.svg)

Un puente de Wheatstone AC tiene en sus 4 brazos \(Z_1 = 10\,\Omega\), \(Z_2 = 20\,\Omega\), \(Z_3 = 5 - j5\,\Omega\). ¿Qué \(Z_4\) anula la corriente central (\(Z_1 Z_4 = Z_2 Z_3\))?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Un puente de Wheatstone AC está equilibrado (\(\mathbf{V}_{ab} = 0\)) cuando los productos cruzados de impedancias son iguales: \(Z_1 Z_4 = Z_2 Z_3\), tanto en parte real como en imaginaria.
- **Desarrollo paso a paso:** \[Z_4 = \frac{Z_2 Z_3}{Z_1} = \frac{20(5 - j5)}{10} = \mathbf{10 - j10\,\Omega}\]
- **Comprobación:** Comprueba magnitud, fase (en grados o radianes) y que se cumplan KVL/KCL o la condición de equilibrio en forma compleja.

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice si puedes sumar directamente los fasores de una fuente DC y una fuente AC de \(60\,\text{Hz}\).

<details>
<summary>Comprobar predicción</summary>

No: en superposición multifrecuencia se resuelve cada frecuencia aparte y se suma en el tiempo.

</details>

**Detecta el error**

Un compañero calculó la admitancia de un capacitor con \(X_C = 20\ \Omega\) y escribió \(Y_C = -j0.05\) S. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Falta invertir también la \(j\). \(\frac{1}{-j20} = \frac{j}{20} = +j0.05\) S, porque \(\frac{1}{-j} = \frac{j}{-j\cdot j} = \frac{j}{1} = j\). Regla rápida: la impedancia del capacitor es negativa y su admitancia, positiva.

</details>

## Taller 2: Un circuito de dos nodos, con comprobación

> **Qué vas a resolver:** una fuente \(20\angle0^\circ\) V alimenta 4 Ω hasta el nodo 1; de ahí a tierra hay \(j4\) Ω; al nodo 2 va \(-j2\) Ω; y del nodo 2 a tierra, 2 Ω. Hallas las dos tensiones.

### Paso 1. Una ecuación por nodo

Corrientes que salen, igual a cero:

\[
\frac{V_1-20}{4}+\frac{V_1}{j4}+\frac{V_1-V_2}{-j2} = 0, \qquad \frac{V_2-V_1}{-j2}+\frac{V_2}{2} = 0
\]

### Paso 2. Quitar denominadores

Recuerda \(\frac1j=-j\). La primera por 4: \(V_1-20-jV_1+2j(V_1-V_2) = 0\), o sea \((1+j)V_1-2jV_2 = 20\).

La segunda por 2: \(j(V_2-V_1)+V_2 = 0\), o sea \((1+j)V_2 = jV_1\), y \(V_1 = \frac{1+j}{j}V_2 = (1-j)V_2\).

### Paso 3. Sustituir

\((1+j)(1-j)V_2-2jV_2 = 20\). Como \((1+j)(1-j)=2\):

\[
V_2 = \frac{20}{2-2j} = \frac{20(2+2j)}{8} = 5+5j = 7.07\angle45^\circ\ \text{V}
\]

\(V_1 = (1-j)(5+5j) = 10\angle0^\circ\) V.

### Paso 4. Comprobar con corrientes

Entran por 4 Ω: \(\frac{20-10}{4} = 2.5\) A. Se van por la bobina \(\frac{10}{j4} = -2.5j\) y por el capacitor \(\frac{10-(5+5j)}{-j2} = 2.5+2.5j\). Suman 2.5. Cuadra.

### Paso 5. Compruébalo

`taller2.py`

```python
import numpy as np

# Matriz de admitancias: diagonal = suma de lo que toca el nodo; fuera = lo que los une, con signo menos
Y = np.array([[1 / 4 + 1 / 4j + 1 / -2j, -1 / -2j], [-1 / -2j, 1 / -2j + 1 / 2]])
V1, V2 = np.linalg.solve(Y, [20 / 4, 0])
for nombre, v in (("V1", V1), ("V2", V2)):
    print(f"{nombre} = {v:.3f}  ->  {abs(v):.3f} con ángulo {np.degrees(np.angle(v)):.2f} grados")

entregada = (20 * np.conj((20 - V1) / 4)).real / 2
gastada = abs((20 - V1) / 4) ** 2 * 4 / 2 + abs(V2) ** 2 / 2 / 2
print(f"potencia entregada = {entregada:.2f} W   gastada en las dos resistencias = {gastada:.2f} W")
```

```bash
python3 taller2.py
```

```salida
V1 = 10.000+0.000j  ->  10.000 con ángulo 0.00 grados
V2 = 5.000+5.000j  ->  7.071 con ángulo 45.00 grados
potencia entregada = 25.00 W   gastada en las dos resistencias = 25.00 W
```

El balance de potencia es la mejor revisión en cualquier circuito: lo que entrega la fuente debe ser igual a lo que gastan las resistencias. Bobinas y capacitores no gastan.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\frac{1}{-j2} = -0.5j\) | Signo al invertir \(j\) | \(\frac{1}{-j2} = \frac{j}{2} = +0.5j\). |
| \(V_2 = 5-5j\) | No conjugaste al dividir | Multiplica arriba y abajo por \(2+2j\). |
| La potencia no cuadra | Algún nodo tiene un término de menos | Cuenta los elementos que tocan cada nodo: ese es el número de términos. |

## Resumen de fórmulas
En régimen senoidal permanente a una sola frecuencia \(\omega\), toda ecuación DC se mantiene reemplazando \(R \to Z(j\omega)\).

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 10.

## Autoevaluación del capítulo

```practica
id: ac-zmag
pregunta: Una impedancia \(Z=3+j4\ \Omega\). ¿Cuál es \(|Z|\)?
respuesta: 5
unidad: Ω
tolerancia: 1%
pista: \(|Z|=\sqrt{R^2+X^2}\).
solucion: \(\sqrt{9+16}=5\ \Omega\).
paso: \(\sqrt{9+16}=5\ \Omega\).
```

```practica
id: ac-imag
pregunta: Con \(|V|=10\ \text{V}\) y \(|Z|=5\ \Omega\), ¿cuál es \(|I|\)?
respuesta: 2
unidad: A
tolerancia: 1%
pista: Ley de Ohm fasorial: \(|I|=|V|/|Z|\).
solucion: \(10/5=2\ \text{A}\).
paso: \(10/5=2\ \text{A}\).
```

```practica
id: ac-divisor-tension
pregunta: Divisor de tensión: \(\mathbf{V}_s=20\angle 0^\circ\,\text{V}\) sobre \(Z_1=6\ \Omega\) en serie con la carga \(Z_2=-j8\ \Omega\). ¿Cuánto vale \(|\mathbf{V}_{Z_2}|\)?
respuesta: 16
unidad: V
tolerancia: 2%
pista: \(\mathbf{V}_{Z_2}=\mathbf{V}_s\,Z_2/(Z_1+Z_2)\); usa magnitudes: \(8/10\times 20\).
solucion: \(|\mathbf{V}_{Z_2}|=20\cdot\dfrac{8}{\sqrt{6^2+8^2}}=20\cdot 0.8=16\ \text{V}\).
paso: \(|\mathbf{V}_{Z_2}|=20\cdot\dfrac{8}{\sqrt{6^2+8^2}}=20\cdot 0.8=16\ \text{V}\).
```

```practica
id: ac-divisor-corriente
pregunta: Divisor de corriente: \(\mathbf{I}=10\angle 0^\circ\,\text{A}\) entra a \(8\ \Omega\) en paralelo con \(-j6\ \Omega\). ¿Cuánto vale la corriente por la rama de \(8\ \Omega\)?
respuesta: 6
unidad: A
tolerancia: 2%
pista: \(\mathbf{I}_8=\mathbf{I}\,\dfrac{Z_C}{Z_8+Z_C}\); en magnitud \(6/\sqrt{8^2+6^2}\times 10\).
solucion: \(|\mathbf{I}_8|=10\cdot\dfrac{6}{\sqrt{8^2+6^2}}=10\cdot 0.6=6\ \text{A}\).
paso: \(|\mathbf{I}_8|=10\cdot\dfrac{6}{\sqrt{8^2+6^2}}=10\cdot 0.6=6\ \text{A}\).
```
