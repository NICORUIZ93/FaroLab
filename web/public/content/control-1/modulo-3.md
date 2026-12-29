# Módulo 3: Reducción de diagramas de bloques y regla de Mason

Vas a mover bloques sin cambiar la función de transferencia y a resolver cualquier diagrama con la regla de Mason, incluidos los lazos que no se tocan.

**Objetivo:** Simplificar diagramas de bloques acoplados y aplicar la fórmula de ganancia de Mason en gráficos de flujo de señal sin errores de signo.

#### Problema de apertura
Cuando un diagrama tiene tres lazos traslapados y dos trayectorias directas, mover puntos de suma a mano se vuelve propenso a errores. ¿Cómo garantizas que ningún lazo ni término de acoplamiento quede fuera del denominador?

#### Marco teórico y modelo mental
Cuando un diagrama tiene múltiples lazos acoplados, el álgebra de bloques (mover puntos de suma o derivación) y la fórmula de ganancia de Mason en grafos de flujo permiten hallar la función de transferencia equivalente sin omitir acoplamientos ni cometer errores de signo.

**Vienes de:** [Módulo 2: Sistemas de control y diagramas de bloques](/curso/control-1/2).

**Sigues con:** [Módulo 4: Circuitos y amplificadores operacionales](/curso/control-1/4).

### Antes de empezar: el problema en palabras y los símbolos

Un diagrama con varios lazos se puede simplificar moviendo bloques, pero es fácil perder un signo. Mason es una fórmula que lo resuelve de una vez: solo hay que hacer una **lista completa** de caminos y lazos. El error casi nunca está en la fórmula, sino en que faltó un lazo en la lista.

| Símbolo | Qué es |
|---|---|
| \(P_k\) | Producto de los bloques de un camino directo de entrada a salida |
| \(L_i\) | Producto de los bloques de un lazo, **con su signo** |
| No se tocan | Dos lazos que no comparten ningún nodo |
| \(\Delta\) | 1 − (suma de lazos) + (productos de parejas que no se tocan) − … |
| \(\Delta_k\) | Lo mismo, pero solo con los lazos que no tocan el camino \(k\) |

### Tema 1: Reglas para mover bloques

#### Explicación

Mover un bloque cambia el dibujo, no la relación entre señales. Las dos reglas que más se usan:

**Mover un punto de derivación (takeoff).** Si la señal se toma antes de \(G\) y se quiere tomar después, hay que dividir por \(G\) en la rama derivada:

\[
\begin{aligned}
Y &= GX, \qquad \text{rama derivada antes: } X = \frac{Y}{G}
\end{aligned}
\]

**Mover un punto de suma.** Si una suma está antes de \(G\) y se quiere después, hay que multiplicar la entrada sumada por \(G\):

\[
\begin{aligned}
G(X+Z) &= GX+GZ
\end{aligned}
\]

**Regla de signos en lazos.** La realimentación negativa aporta un signo menos al lazo: \(L=-GH\). Si se invierte una resta por una suma, cambia el signo del lazo y con él todo el denominador.

#### Ejemplos

![Diagrama de bloques de un lazo cerrado](/content/figures/control-1/lazo-cerrado.svg)

**Ejemplo resuelto.** Un bloque \(G = 5\) y después una suma: \(Y = 5X + Z\). Quieres pasar la suma antes del bloque.

1. Lo que entre antes del bloque saldrá multiplicado por 5.
2. Para que \(Z\) llegue igual, divídela: entra \(Z/5\).
3. Queda \(Y = 5\,(X + Z/5) = 5X + Z\).
4. Con números, \(X = 2\) y \(Z = 10\): antes daba \(5\cdot 2 + 10 = 20\); ahora da \(5\cdot(2 + 2) = 20\).

#### Comprueba que funciona

```practica
id: ap-control-1-3-1
pregunta: Mueves un punto de suma desde la salida de un bloque \(G=4\) hacia su entrada. ¿Por qué ganancia debes multiplicar la señal que se sumaba?
respuesta: 0,25
tolerancia: 1%
pista: La señal ahora atraviesa \(G\), así que hay que compensarlo.
solucion: Se multiplica por \(1/G=1/4=0{,}25\).
paso: La señal ahora atraviesa \(G\), así que hay que compensarlo.
paso: Se multiplica por \(1/G=1/4=0{,}25\).
```

### Tema 2: Grafos de flujo de señal

#### Explicación

Un grafo de flujo representa las mismas ecuaciones que el diagrama, pero sin bloques: nodos (señales) y ramas (transmitancias).

- **Camino directo \(P_k\):** va de la entrada a la salida sin repetir nodos.
- **Lazo \(L_i\):** camino cerrado que no repite nodos.
- **Lazos que se tocan:** comparten al menos un nodo. Si no comparten ninguno, son **no tocantes**.

![Grafo de flujo de señal con nodos de variables, camino directo y lazo de realimentación](/content/figures/eng-editorial/c1-m3-grafo-flujo.svg)

#### Ejemplos

**Ejemplo.** Un lazo \(L_1=-G_2H_1\) alrededor de \(G_2\) y un lazo \(L_2=-G_1G_2H_2\) alrededor de toda la cadena comparten el nodo de salida de \(G_2\): se tocan.

#### Comprueba que funciona

```practica
id: ap-control-1-3-2
pregunta: Un grafo tiene un camino directo de ganancia 12 y un solo lazo de ganancia \(-2\) que lo toca. ¿Cuál es la ganancia total?
respuesta: 4
tolerancia: 1%
pista: Con un lazo, \(\Delta=1-L_1\) y \(\Delta_1=1\).
solucion: \(T=12/(1-(-2))=4\).
paso: Con un lazo, \(\Delta=1-L_1\) y \(\Delta_1=1\).
paso: \(T=12/(1-(-2))=4\).
```

### Tema 3: Regla de Mason

#### Explicación

La ganancia de entrada a salida es

\[
\begin{aligned}
T &= \frac{1}{\Delta}\sum_k P_k\Delta_k \\
\Delta &= 1-\sum_i L_i+\sum_{i<j}L_iL_j-\sum_{i<j<k}L_iL_jL_k+\cdots
\end{aligned}
\]

**De dónde sale.** Es la solución de Cramer del sistema lineal de nodos. El determinante \(\Delta\) acumula todos los caminos cerrados; el signo alterna porque cada lazo aporta un signo menos. \(\Delta_k\) es el determinante que queda al eliminar los lazos que tocan el camino \(P_k\).

![Desglose de la regla de Mason T = (1/Δ) Σ Pk Δk con determinante del grafo y cofactores de lazos disjuntos](/content/figures/eng-editorial/c1-m3-regla-mason.svg)

#### Ejemplos

**Ejemplo resuelto.** Cadena \(G_1\to G_2\), con realimentación interna \(H_1\) alrededor de \(G_2\) y realimentación externa \(H_2\) alrededor de \(G_1G_2\).

\[
\begin{aligned}
P_1 &= G_1G_2 \\
L_1 &= -G_2H_1, \qquad L_2 = -G_1G_2H_2 \\
\Delta &= 1+G_2H_1+G_1G_2H_2 \quad (\text{se tocan: no hay producto}) \\
\Delta_1 &= 1 \\
T &= \frac{G_1G_2}{1+G_2H_1+G_1G_2H_2}
\end{aligned}
\]

Con \(G_1=2\), \(G_2=\frac{1}{s}\), \(H_1=H_2=1\):

\[
\begin{aligned}
T &= \frac{\frac{2}{s}}{1+\frac{1}{s}+\frac{2}{s}} = \frac{2}{s+3}
\end{aligned}
\]

Comprobación por reducción: el lazo interno da \(\frac{1/s}{1+1/s}=\frac{1}{s+1}\); el externo, \(\frac{2/(s+1)}{1+2/(s+1)}=\frac{2}{s+3}\). \(\checkmark\)

**Ejercicio 1 (Nivel 1 · Básico)**

¿Qué bloque hay que añadir al mover un punto de derivación de antes a después de \(G\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Regla de desplazamiento de un punto de derivación (takeoff) manteniendo inalterada la señal original de la rama derivada.
- **Paso 1 · Planteamiento:** Hay que añadir \(1/G\) en la rama derivada.
- **Paso 2 · Despeje y cálculo:** Antes de mover, la rama lleva \(X\); después del bloque la señal es \(GX\), así que para recuperar \(X\) se multiplica por \(1/G\).
- **Comprobación:** El producto en serie \(G \cdot (1/G) = 1\) garantiza que la señal en la rama derivada siga siendo \(X\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Escribe \(\Delta\) para dos lazos no tocantes \(L_1=-2/(s+1)\) y \(L_2=-3/(s+2)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Determinante del grafo en la fórmula de Mason: \(\Delta = 1 - \sum L_i + \sum_{i<j} L_i L_j - \cdots\), incluyendo productos de pares de lazos no tocantes.
- **Desarrollo paso a paso:**
\[
\begin{aligned}
\Delta &= 1-(L_1+L_2)+L_1L_2 \\
&= 1+\frac{2}{s+1}+\frac{3}{s+2}+\frac{6}{(s+1)(s+2)}
\end{aligned}
\]
El producto aparece porque los lazos no comparten ningún nodo.
- **Comprobación:** Al multiplicar por \((s+1)(s+2)\), \(\Delta\) equivale a \(\frac{(s+1+2)(s+2+3)}{(s+1)(s+2)} = \frac{(s+3)(s+5)}{(s+1)(s+2)}\), producto de ambos lazos independientes.

</details>

**Ejercicio 3 (Nivel 2 · Aplicación)**

En el ejemplo resuelto, cambia \(H_2\) por \(3\). Calcula \(T(s)\) y sus polos.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
T &= \frac{2/s}{1+1/s+6/s} = \frac{2}{s+7}
\end{aligned}
\]

Polo en \(s=-7\): más rápida que antes (el polo estaba en \(-3\)) y sin sobrepico.
- **Comprobación:** Al aumentar \(H_2\) de 1 a 3 aumenta la realimentación negativa, desplazando el polo hacia la izquierda de \(-3\) a \(-7\) y reduciendo la ganancia en continua de \(2/3\) a \(2/7\).

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

Para el lazo del ejemplo, añade una perturbación \(D\) que entra justo antes de \(G_2\). Halla \(Y/D\) con \(R=0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Fórmula de Mason aplicada desde la entrada de perturbación \(D\) hasta \(Y\) con \(R=0\): el camino directo es \(P_D=G_2\) y el determinante \(\Delta\) es el mismo del sistema completo.
- **Desarrollo paso a paso:** Con \(R=0\), el camino de \(D\) a \(Y\) es \(P_D=G_2\), y ningún lazo queda desconectado de ese camino (\(\Delta_D=1\)):
\[
\begin{aligned}
\frac{Y}{D} &= \frac{G_2}{1+G_2H_1+G_1G_2H_2}
\end{aligned}
\]
La perturbación se atenúa por el mismo denominador que la referencia.
- **Comprobación:** Si \(G_1=0\) (sin lazo externo), se reduce a \(\frac{G_2}{1+G_2H_1}\), el lazo interno aislado. \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un diagrama tiene \(P_1=G_1G_2G_3\), \(L_1=-G_2H_1\), \(L_2=-G_3H_2\), y \(L_1,L_2\) no se tocan. Escribe \(T(s)\) y explica por qué aparece \(L_1L_2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Fórmula de ganancia de Mason \(T = \frac{\sum P_k \Delta_k}{\Delta}\) para lazos no tocantes.
- **Mapa de la pregunta — TE PIDEN:** La función de transferencia \(T(s)\) y la justificación del término \(L_1L_2\).
\[
\begin{aligned}
\Delta &= 1+G_2H_1+G_3H_2+G_2G_3H_1H_2 \\
T &= \frac{G_1G_2G_3}{\Delta}
\end{aligned}
\]

\(L_1L_2\) aparece porque los dos lazos no comparten nodos: se pueden recorrer simultáneamente sin conflicto, y el determinante incluye ese producto con signo positivo.
- **Comprobación:** Factorizando \(\Delta = (1+G_2H_1)(1+G_3H_2)\), se verifica que \(T = G_1 \cdot \frac{G_2}{1+G_2H_1} \cdot \frac{G_3}{1+G_3H_2}\), es decir, \(G_1\) en serie con dos lazos independientes. \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 3; Nise, *Sistemas de control moderno*, Cap. 5.

## Taller 3: Un diagrama con dos lazos que no se tocan

> **Qué vas a resolver:** dos etapas en serie, cada una con su propio lazo interno. Aplicas Mason, lo repites reduciendo bloques y dejas que la computadora resuelva las ecuaciones para confirmar.

### Paso 1. El sistema

- Etapa 1: \(a = G_1(r - H_1a)\), con \(G_1 = \frac{2}{s+1}\) y \(H_1 = 1\).
- Etapa 2: \(y = G_2(a - H_2y)\), con \(G_2 = \frac{3}{s}\) y \(H_2 = 2\).

### Paso 2. Las listas

- Caminos: uno, \(P_1 = G_1G_2\).
- Lazos: \(L_1 = -G_1H_1\) y \(L_2 = -G_2H_2\).
- ¿Se tocan? El primero pasa solo por \(a\); el segundo, solo por \(y\). **No** se tocan: hay que sumar su producto.

### Paso 3. Mason

\[
\Delta = 1 + G_1H_1 + G_2H_2 + G_1H_1G_2H_2 = (1+G_1H_1)(1+G_2H_2)
\]

Los dos lazos tocan el camino, así que \(\Delta_1 = 1\). Con los números:

\[
1+G_1H_1 = \frac{s+3}{s+1}, \qquad 1+G_2H_2 = \frac{s+6}{s}, \qquad
T = \frac{\frac{6}{s(s+1)}}{\frac{(s+3)(s+6)}{s(s+1)}} = \frac{6}{(s+3)(s+6)}
\]

### Paso 4. Por reducción debe dar igual

Cada etapa por separado: \(\frac{G_1}{1+G_1H_1} = \frac{2}{s+3}\) y \(\frac{G_2}{1+G_2H_2} = \frac{3}{s+6}\). El producto es \(\frac{6}{(s+3)(s+6)}\). Igual.

### Paso 5. Compruébalo

`taller3.py`

```python
import sympy as sp

s, r, a, y = sp.symbols("s r a y")
G1, H1, G2, H2 = 2 / (s + 1), 1, 3 / s, 2

sol = sp.solve([a - G1 * (r - H1 * a), y - G2 * (a - H2 * y)], [a, y])
print("resolviendo las ecuaciones:", sp.factor(sol[y] / r))

completo = 1 + G1 * H1 + G2 * H2 + G1 * H1 * G2 * H2
sin_pareja = 1 + G1 * H1 + G2 * H2
print("Mason completo            :", sp.factor(sp.simplify(G1 * G2 / completo)))
print("Mason sin la pareja (mal) :", sp.factor(sp.simplify(G1 * G2 / sin_pareja)))
```

```bash
python3 taller3.py
```

```salida
resolviendo las ecuaciones: 6/((s + 3)*(s + 6))
Mason completo            : 6/((s + 3)*(s + 6))
Mason sin la pareja (mal) : 6/(s**2 + 9*s + 6)
```

Este método sirve con cualquier diagrama: escribe una ecuación por cada punto de suma y deja que `solve` despeje. Úsalo para revisar tus ejercicios.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\frac{6}{s^2+9s+6}\) | Olvidaste el producto de los lazos que no se tocan | Suma \(L_1L_2\) a \(\Delta\). |
| Denominador con signos menos | Pusiste los lazos positivos | \(L\) lleva el signo del sumador: \(-GH\), y \(\Delta = 1 - L\). |
| Numerador con \(H_1\) | Un camino directo no pasa por la realimentación | \(P_1\) solo lleva bloques hacia adelante. |

## Autoevaluación interactiva

```practica
id: c1m3-serie
pregunta: Dos bloques en serie con \(G_1=2\) y \(G_2=3\). ¿Ganancia equivalente?
respuesta: 6
pista: En serie se multiplican.
solucion: \(2\times 3 = 6\).
paso: \(2\times 3 = 6\).
```

```practica
id: c1m3-par
pregunta: Dos bloques en paralelo que se suman, \(G_1=2\) y \(G_2=3\). ¿Equivalente?
respuesta: 5
pista: En paralelo (suma) se suman.
solucion: \(2+3=5\).
paso: \(2+3=5\).
```
