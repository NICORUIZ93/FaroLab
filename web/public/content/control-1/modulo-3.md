# Módulo 3: Reducción de diagramas de bloques y regla de Mason

Vas a mover bloques sin cambiar la función de transferencia y a resolver cualquier diagrama con la regla de Mason, incluidos los lazos que no se tocan.

**Objetivo:** Simplificar diagramas de bloques acoplados y aplicar la fórmula de ganancia de Mason en gráficos de flujo de señal sin errores de signo.

#### Problema de apertura
Cuando un diagrama tiene tres lazos traslapados y dos trayectorias directas, mover puntos de suma a mano se vuelve propenso a errores. ¿Cómo garantizas que ningún lazo ni término de acoplamiento quede fuera del denominador?

#### Marco teórico y modelo mental
Cuando un diagrama tiene múltiples lazos acoplados, el álgebra de bloques (mover puntos de suma o derivación) y la fórmula de ganancia de Mason en grafos de flujo permiten hallar la función de transferencia equivalente sin omitir acoplamientos ni cometer errores de signo.

**Vienes de:** [Módulo 2: Sistemas de control y diagramas de bloques](/curso/control-1/2).

**Sigues con:** [Módulo 4: Circuitos y amplificadores operacionales](/curso/control-1/4).

### Tema 1: Reglas para mover bloques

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

![Diagrama de bloques de un lazo cerrado](/content/figures/control-1/lazo-cerrado.svg)

### Tema 2: Grafos de flujo de señal

Un grafo de flujo representa las mismas ecuaciones que el diagrama, pero sin bloques: nodos (señales) y ramas (transmitancias).

- **Camino directo \(P_k\):** va de la entrada a la salida sin repetir nodos.
- **Lazo \(L_i\):** camino cerrado que no repite nodos.
- **Lazos que se tocan:** comparten al menos un nodo. Si no comparten ninguno, son **no tocantes**.

**Ejemplo.** Un lazo \(L_1=-G_2H_1\) alrededor de \(G_2\) y un lazo \(L_2=-G_1G_2H_2\) alrededor de toda la cadena comparten el nodo de salida de \(G_2\): se tocan.

### Tema 3: Regla de Mason

La ganancia de entrada a salida es

\[
\begin{aligned}
T &= \frac{1}{\Delta}\sum_k P_k\Delta_k \\
\Delta &= 1-\sum_i L_i+\sum_{i<j}L_iL_j-\sum_{i<j<k}L_iL_jL_k+\cdots
\end{aligned}
\]

**De dónde sale.** Es la solución de Cramer del sistema lineal de nodos. El determinante \(\Delta\) acumula todos los caminos cerrados; el signo alterna porque cada lazo aporta un signo menos. \(\Delta_k\) es el determinante que queda al eliminar los lazos que tocan el camino \(P_k\).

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

#### Ejercicio 1 (Nivel 1 · Básico)

¿Qué bloque hay que añadir al mover un punto de derivación de antes a después de \(G\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Regla de desplazamiento de un punto de derivación (takeoff) manteniendo inalterada la señal original de la rama derivada.
- **Paso 1 · Planteamiento:** Hay que añadir \(1/G\) en la rama derivada.
- **Paso 2 · Despeje y cálculo:** Antes de mover, la rama lleva \(X\); después del bloque la señal es \(GX\), así que para recuperar \(X\) se multiplica por \(1/G\).
- **Comprobación:** El producto en serie \(G \cdot (1/G) = 1\) garantiza que la señal en la rama derivada siga siendo \(X\).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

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

#### Ejercicio 3 (Nivel 2 · Aplicación)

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

#### Ejercicio 4 (Nivel 2 · Aplicación)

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

#### Ejercicio 5 (Nivel 3 · Tipo Parcial)

Un diagrama tiene \(P_1=G_1G_2G_3\), \(L_1=-G_2H_1\), \(L_2=-G_3H_2\), y \(L_1,L_2\) no se tocan. Escribe \(T(s)\) y explica por qué aparece \(L_1L_2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Fórmula de ganancia de Mason \(T = \frac{\sum P_k \Delta_k}{\Delta}\) para lazos no tocantes.
- **Mapa de la pregunta — TE DAN:** Un diagrama tiene \(P_1=G_1G_2G_3\), \(L_1=-G_2H_1\), \(L_2=-G_3H_2\), y \(L_1,L_2\) no se tocan. Escribe \(T(s)\) y explica por qué aparece \(L_1L_2\).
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

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: c1m3-serie
pregunta: Dos bloques en serie con \(G_1=2\) y \(G_2=3\). ¿Ganancia equivalente?
respuesta: 6
pista: En serie se multiplican.
solucion: \(2\times 3 = 6\).
```

```practica
id: c1m3-par
pregunta: Dos bloques en paralelo que se suman, \(G_1=2\) y \(G_2=3\). ¿Equivalente?
respuesta: 5
pista: En paralelo (suma) se suman.
solucion: \(2+3=5\).
```
