# Módulo 8: Control óptimo cuadrático (LQR)

**Objetivo:** plantear el costo cuadrático \(J = \int_0^\infty (\mathbf{x}^T Q\mathbf{x} + \mathbf{u}^T R\mathbf{u})\,dt\), entender la ecuación de Riccati y la ganancia óptima \(K = R^{-1}B^T P\), y el compromiso entre error y esfuerzo de control.

**Vienes de:** [Módulo 7: Observadores](/curso/control-2/7).

**Sigues con:** [Módulo 9: Estimación óptima y filtro de Kalman](/curso/control-2/9).

**Necesitas:** el [módulo 6](/curso/control-2/6) (realimentación de estados) y matrices definidas positivas ([Álgebra Lineal](/curso/algebra-lineal/0)).

**Al terminar podrás:**
- Interpretar las matrices de peso \(Q\) (error) y \(R\) (esfuerzo).
- Escribir la ganancia óptima \(K = R^{-1}B^T P\) con \(P\) de la ecuación de Riccati.
- Predecir el efecto de subir \(R\) o \(Q\).
- Enunciar las garantías de robustez del LQR.

**Diagrama del tema:**

![Regulador Cuadrático Lineal (LQR): minimización del costo J para calcular la ganancia óptima K](/content/figures/eng-editorial/c2-m8-estructura-lqr.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

En el módulo 6 elegías los polos y descubrías después cuánta orden pedían. El LQR lo hace al revés: tú dices **cuánto te molesta** el error y cuánto te molesta gastar orden, y la matemática encuentra la mejor ganancia. Es como decidir entre llegar rápido y gastar poca gasolina.

| Símbolo | Qué es |
|---|---|
| \(J\) | Costo total: la «multa» acumulada que se quiere hacer mínima |
| \(Q\) | Multa por error en cada estado |
| \(R\) | Multa por usar la orden |
| \(P\) | Matriz auxiliar: \(\mathbf{x}^TP\mathbf{x}\) es la multa que falta por pagar desde \(\mathbf{x}\) |
| Riccati | La ecuación de la que sale \(P\) |

### Tema 1: El costo cuadrático y la ecuación de Riccati · Experto · 50 min

#### Explicación

**Marco teórico**

En vez de adivinar polos a mano (módulo 6), el **LQR** elige la ganancia que minimiza un costo que equilibra dos cosas: que el estado llegue rápido a cero (penalizado por \(Q\)) y que no se gaste demasiado actuador (penalizado por \(R\)):

\[
J = \int_0^\infty \big(\mathbf{x}^T Q\,\mathbf{x} + \mathbf{u}^T R\,\mathbf{u}\big)\,dt .
\]

La solución es \(u = -K\mathbf{x}\) con

\[
\boxed{K = R^{-1}B^T P}
\]

donde \(P\) (simétrica, definida positiva) resuelve la **ecuación algebraica de Riccati**:

\[
A^T P + P A - P B R^{-1} B^T P + Q = 0 .
\]

\(Q\) debe ser semidefinida positiva y \(R\) definida positiva; si no, Riccati no converge.

![Compromiso del costo cuadrático LQR entre Q (precisión del estado) y R (esfuerzo del actuador) vía Riccati](/content/figures/eng-editorial/c2-m8-lqr-compromiso-qr.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: LQR escalar para el integrador \(\dot{x} = u\) (A=0, B=1), con \(Q=1\)
paso: **Riccati escalar.** \(0 + 0 - P^2/R + 1 = 0 \Rightarrow P = \sqrt{R}\).
paso: **Ganancia.** \(K = P/R = 1/\sqrt{R}\).
paso: **Caso \(R=1\).** \(K = 1\); lazo cerrado \(\dot{x} = -x\) (rápido).
paso: **Caso \(R=4\) (actuador caro).** \(K = 0{,}5\); lazo cerrado \(\dot{x} = -0{,}5x\): más suave y lento.
paso: **Conclusión.** Subir \(R\) baja \(K\): control más suave y respuesta más lenta. ✓
```

**Práctica guiada**

Si aumentas \(R\) manteniendo \(Q\) fijo, ¿qué ocurre con la respuesta y la señal de control?

<details>
<summary>Comprobar</summary>

El LQR produce ganancias \(K\) menores: el actuador se mueve menos (control más suave) y la respuesta es algo más lenta. Subir \(Q\) hace lo contrario: respuesta más rápida a costa de más esfuerzo.

</details>

### Tema 2: Robustez del LQR · Experto · 40 min

#### Explicación

**Marco teórico**

El LQR SISO tiene garantías clásicas de robustez: **margen de fase de al menos \(60^\circ\)** y **margen de ganancia infinito** hacia arriba (y hasta \(-6\,\text{dB}\) hacia abajo). Geométricamente, el Nyquist de \(K(sI-A)^{-1}B\) nunca entra en el círculo unitario centrado en \(-1\).

![Garantía geométrica de robustez del LQR en el plano de Nyquist: disco prohibido de radio 1 centrado en (-1, 0)](/content/figures/eng-editorial/c2-m8-lqr-robustez-nyquist.svg)

#### Ejemplos

> **Error común:** elegir \(Q\) o \(R\) no definidas positivas; la ecuación de Riccati deja de tener solución estabilizante.

#### Comprueba que funciona

```practica
id: ap-control-2-8-2
pregunta: El LQR continuo garantiza un margen de ganancia que va desde un factor \(k\) hasta infinito. ¿Cuánto vale \(k\)?
respuesta: 0,5
tolerancia: 1%
pista: Es la garantía clásica de reducción de ganancia.
solucion: El lazo sigue estable si la ganancia se multiplica por cualquier valor mayor que 0,5.
paso: Es la garantía clásica de reducción de ganancia.
paso: El lazo sigue estable si la ganancia se multiplica por cualquier valor mayor que 0,5.
```

### Tema 3: Sistemas no lineales y estabilidad de Lyapunov · Experto · 50 min

#### Explicación

**Para qué sirve:** decidir si un sistema no lineal es estable sin resolver sus ecuaciones.

**Idea.** Busca una función \(V(x)\) que se comporte como la energía:

1. \(V(0) = 0\) y \(V(x) > 0\) en cualquier otro punto.
2. \(\dot V \le 0\) sobre las trayectorias. Entonces es estable.
3. Si \(\dot V < 0\) fuera del origen, además vuelve al origen.

![Estabilidad de Lyapunov: curvas de nivel de la función de energía V(x) y trayectorias entrando hacia el origen con V̇(x) < 0](/content/figures/eng-editorial/c2-m8-lyapunov-energia.svg)

#### Ejemplos

**Ejemplo resuelto.** \(\dot x = -x^3\). Toma \(V = x^2/2\).

1. \(\dot V = x\,\dot x = -x^4\).
2. Es negativa para todo \(x \ne 0\): el origen es asintóticamente estable.
3. Su linealización es \(\dot x = 0\), que no permite decidir nada.

**Caso lineal.** Para \(\dot{\mathbf x} = A\mathbf x\), se resuelve \(A^TP + PA = -Q\) y \(P\) debe ser definida positiva.

> **Error común:** concluir que es inestable porque tu \(V\) no sirvió. Puede existir otra.

#### Comprueba que funciona

Analiza \(\dot x = -2x\) con \(V = x^2\).

<details>
<summary>Ver solución</summary>

\(\dot V = 2x(-2x) = -4x^2 < 0\): asintóticamente estable.

</details>

### Tema 4: Control predictivo (MPC) · Experto · 45 min

#### Explicación

**Para qué sirve:** controlar respetando límites, como una válvula que no abre más del 100 %. Se usa mucho en procesos industriales.

**Ciclo.**

1. Con un modelo, predice los próximos \(N\) pasos.
2. Elige las acciones que minimizan el costo sin violar los límites.
3. Aplica **solo la primera**.
4. Mide y repite.

![Control predictivo MPC con horizonte deslizante: predicción de salida, restricciones u_max y aplicación solo del primer paso](/content/figures/eng-editorial/c2-m8-mpc-horizonte-deslizante.svg)

#### Ejemplos

**Ejemplo resuelto** (un paso). Modelo \(x_{k+1} = x_k + u_k\), con \(x_0 = 10\) y costo \(J = x_1^2 + u_0^2\).

1. \(J = (10 + u)^2 + u^2\).
2. Derivada: \(2(10+u) + 2u = 0\), así que \(u = -5\).
3. Con el límite \(|u| \le 3\), la mejor es \(u = -3\), porque \(J\) crece al alejarse de \(-5\).
4. Entonces \(x_1 = 7\).

**Relación con LQR.** Sin límites y con horizonte muy largo, da el mismo control.

> **Error común:** aplicar toda la secuencia calculada sin volver a medir.

#### Comprueba que funciona

Repite el paso desde \(x = 4\) con el mismo límite.

<details>
<summary>Ver solución</summary>

El óptimo es \(u = -2\), dentro del límite, y \(x\) queda en 2.

</details>

## Taller 8: Resolver una ecuación de Riccati a mano

> **Qué vas a resolver:** el LQR de un carrito sin fricción, \(\ddot y = u\), con multa 1 a la posición y multa \(R\) a la fuerza. Sacas \(P\) y \(K\) con lápiz, y compruebas con SciPy qué cambia al mover \(R\).

### Paso 1. Plantear

\[
A = \begin{pmatrix}0&1\\0&0\end{pmatrix},\; B = \begin{pmatrix}0\\1\end{pmatrix},\; Q = \begin{pmatrix}1&0\\0&0\end{pmatrix},\; R = 1,\; P = \begin{pmatrix}p_1&p_2\\p_2&p_3\end{pmatrix}
\]

\(P\) es simétrica, así que son tres incógnitas y no cuatro.

### Paso 2. Calcular cada término

- \(PA = \begin{pmatrix}0&p_1\\0&p_2\end{pmatrix}\) y \(A^TP\) es su transpuesta, \(\begin{pmatrix}0&0\\p_1&p_2\end{pmatrix}\).
- \(PB = \begin{pmatrix}p_2\\p_3\end{pmatrix}\), entonces \(PBB^TP = \begin{pmatrix}p_2^2&p_2p_3\\p_2p_3&p_3^2\end{pmatrix}\).

### Paso 3. Igualar casilla por casilla

\(A^TP + PA - PBB^TP + Q = 0\) da tres ecuaciones:

| Casilla | Ecuación | Resultado |
|---|---|---|
| (1,1) | \(0 - p_2^2 + 1 = 0\) | \(p_2 = 1\) |
| (2,2) | \(2p_2 - p_3^2 = 0\) | \(p_3 = \sqrt2\) |
| (1,2) | \(p_1 - p_2p_3 = 0\) | \(p_1 = \sqrt2\) |

Se toman las raíces positivas porque \(P\) es una multa y no puede ser negativa.

### Paso 4. La ganancia

\(K = R^{-1}B^TP\) toma la segunda fila de \(P\): \(K = [\,1\ \ \sqrt2\,]\). El lazo cerrado es \(s^2 + \sqrt2\,s + 1\). Su amortiguamiento es \(\zeta = \frac{\sqrt2}{2} = 0{,}707\), el valor que en Control 1 se recomienda como equilibrio. Aquí nadie lo eligió: salió solo.

### Paso 5. Compruébalo

`taller8.py`

```python
import numpy as np
from scipy.linalg import solve_continuous_are, expm
import matplotlib.pyplot as plt

A = np.array([[0.0, 1.0], [0.0, 0.0]])
B = np.array([[0.0], [1.0]])
Q = np.diag([1.0, 0.0])
t = np.linspace(0, 10, 500)

for R in (0.1, 1.0, 10.0):
    P = solve_continuous_are(A, B, Q, [[R]])
    K = (B.T @ P) / R
    x = np.array([expm((A - B @ K) * s) @ [1.0, 0.0] for s in t])
    u = -(x @ K.T).ravel()
    print(f"R = {R:4}: K = {np.round(K[0], 3)}  fuerza inicial = {abs(u[0]):.2f}  costo J = {P[0, 0]:.3f}")
    plt.plot(t, x[:, 0], label=f"R = {R}")
plt.xlabel("tiempo (s)")
plt.ylabel("posición")
plt.legend()
plt.savefig("m8-lqr.png")
```

```bash
python3 taller8.py
```

```salida
R =  0.1: K = [3.162 2.515]  fuerza inicial = 3.16  costo J = 0.795
R =  1.0: K = [1.    1.414]  fuerza inicial = 1.00  costo J = 1.414
R = 10.0: K = [0.316 0.795]  fuerza inicial = 0.32  costo J = 2.515
```

![Con R pequeño el carrito vuelve rápido; con R grande vuelve despacio](./figures/m8-lqr.png)

Compara la línea de \(R = 1\) con tu cuenta: \(K = [1\ \ 1{,}414]\) y \(J = p_1 = 1{,}414\). Multiplicar \(R\) por 10 no divide la fuerza entre 10, sino entre \(\sqrt{10} \approx 3{,}16\).

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K = [1\ \ 2]\) | Usaste \(p_3 = 2p_2\) | La casilla (2,2) es \(p_3^2 = 2p_2\): falta la raíz. |
| \(K = [1\ \ {-1{,}414}]\) | Tomaste la raíz negativa | El lazo quedaría inestable: \(P\) debe ser definida positiva. |
| SciPy dice que no encuentra solución | \(R = 0\) o el sistema no es controlable | \(R\) debe ser mayor que 0; revisa \(\det\mathcal{C}\). |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Aplicación)**
Para \(\dot{x}=u\), \(Q=1\), halla \(K\) con \(R=0{,}25\) e interpreta.

<details>
<summary>Ver solución</summary>

\(P=\sqrt{0{,}25}=0{,}5\); \(K = P/R = 0{,}5/0{,}25 = 2\). Lazo cerrado \(\dot{x}=-2x\): más rápido, porque penalizar poco el actuador (\(R\) pequeño) permite ganancias altas. \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-lqr-estable
pregunta: Si \((A,B)\) es controlable, el LQR da un lazo cerrado... (1 = siempre estable, 0 = puede ser inestable)
respuesta: 1
unidad: 
tolerancia: 0
pista: El LQR minimiza un costo cuadrático y garantiza estabilidad bajo controlabilidad.
solucion: Siempre estable (1).
paso: Siempre estable (1).
paso: Resultado comprobado: 1.
```

```practica
id: c2-lqr-R
pregunta: En LQR, si aumentas el peso \(R\) (que penaliza el esfuerzo de control), el control se vuelve... (1 = más suave/pequeño, 0 = más agresivo)
respuesta: 1
unidad: 
tolerancia: 0
pista: Penalizar más el control lo encarece, así que el óptimo usa menos.
solucion: Más suave (1).
paso: Más suave (1).
paso: Resultado comprobado: 1.
```
