# Módulo 6: Controlabilidad, observabilidad y ubicación de polos

**Objetivo:** aplicar los criterios de Kalman de controlabilidad y observabilidad, y diseñar una realimentación de estados \(u = -K\mathbf{x}\) que ubique los polos de lazo cerrado donde se quiera.

**Vienes de:** [Módulo 5: Matriz de transición](/curso/control-2/5).

**Sigues con:** [Módulo 7: Observadores de estado y principio de separación](/curso/control-2/7).

**Necesitas:** el [módulo 4](/curso/control-2/4) (espacio de estados), rango y determinante de matrices ([Álgebra Lineal](/curso/algebra-lineal/2)).

**Al terminar podrás:**
- Construir la matriz de controlabilidad y decidir si el sistema es controlable.
- Construir la matriz de observabilidad y decidir si es observable.
- Diseñar \(K\) para ubicar los polos de \((A-BK)\) en un polinomio deseado.
- Explicar qué modos no se pueden mover si el sistema no es controlable.

**Diagrama del tema:**

![Realimentación completa de estados u = r - Kx con ganancia K calculada por Ackermann](/content/figures/eng-editorial/c2-m6-realimentacion-estados-ackermann.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

Dos preguntas antes de diseñar nada. **¿Puedo moverlo?** Si la orden no llega a una parte del sistema, ningún control la arregla: eso es controlabilidad. **¿Puedo verlo?** Si lo que mides no delata lo que pasa por dentro, no puedes corregirlo: eso es observabilidad. Con las dos respuestas en «sí», eliges los polos que quieras.

| Símbolo | Qué es |
|---|---|
| \(\mathcal{C}\) | Matriz de controlabilidad: columnas \(B, AB, \dots\) |
| \(\mathcal{O}\) | Matriz de observabilidad: filas \(C, CA, \dots\) |
| Rango | Cuántas columnas (o filas) aportan algo nuevo |
| \(K = [k_1\ k_2]\) | Ganancias: cuánto pesa cada estado en la orden |
| \(u = -K\mathbf{x}\) | La orden se calcula con todo el estado, no solo con la salida |

### Tema 1: Controlabilidad · Integración · 45 min

#### Explicación

**Marco teórico**

Un sistema es **controlable** si la entrada puede llevar el estado desde cualquier punto a cualquier otro en tiempo finito. El criterio de **Kalman**: se forma la matriz de controlabilidad

\[
\boxed{\mathcal{C} = \big[\,B \;\; AB \;\; A^{2}B \;\; \dots \;\; A^{n-1}B\,\big]}
\]

y el sistema es controlable **si y solo si \(\mathcal{C}\) tiene rango completo \(n\)** (para una entrada, equivale a \(\det\mathcal{C}\neq 0\)).

![Criterio de controlabilidad de Kalman: matriz C = (B AB ... A^(n-1)B) de rango completo vs modo incontrolable](/content/figures/eng-editorial/c2-m6-controlabilidad-kalman.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: ¿Es controlable \(A=\begin{pmatrix}0&1\\0&-2\end{pmatrix}\), \(B=\begin{pmatrix}0\\1\end{pmatrix}\)?
paso: **Calcular \(AB\).** \(AB = \begin{pmatrix}0&1\\0&-2\end{pmatrix}\begin{pmatrix}0\\1\end{pmatrix} = \begin{pmatrix}1\\-2\end{pmatrix}\).
paso: **Formar \(\mathcal{C}\).** \(\mathcal{C} = [B\ \ AB] = \begin{pmatrix}0 & 1\\ 1 & -2\end{pmatrix}\).
paso: **Rango.** \(\det\mathcal{C} = (0)(-2)-(1)(1) = -1 \neq 0\): rango 2 = \(n\).
paso: **Conclusión.** **Controlable.** ✓
```

#### Comprueba que funciona

```practica
id: ap-control-2-6-1
pregunta: Con \(A=\begin{bmatrix}0&1\\-2&-3\end{bmatrix}\) y \(B=\begin{bmatrix}0\\1\end{bmatrix}\), ¿cuánto vale el determinante de la matriz de controlabilidad?
respuesta: -1
tolerancia: 1%
pista: Arma \([B\;AB]\).
solucion: \([B\;AB]=\begin{bmatrix}0&1\\1&-3\end{bmatrix}\), determinante \(-1\neq 0\): es controlable.
paso: Arma \([B\;AB]\).
paso: \([B\;AB]=\begin{bmatrix}0&1\\1&-3\end{bmatrix}\), determinante \(-1\neq 0\): es controlable.
```

### Tema 2: Observabilidad · Integración · 40 min

#### Explicación

**Marco teórico**

Un sistema es **observable** si, midiendo solo la salida \(y\) durante un rato, se puede reconstruir todo el estado interno. La matriz de observabilidad es

\[
\boxed{\mathcal{O} = \begin{pmatrix} C \\ CA \\ CA^{2} \\ \vdots \\ CA^{n-1}\end{pmatrix}}
\]

y el sistema es observable si y solo si \(\mathcal{O}\) tiene rango completo \(n\). Es el concepto **dual** de la controlabilidad (cambiando \(A\to A^T\), \(B\to C^T\)).

![Observabilidad: reconstrucción del estado interno x(0) desde y(t) mediante la matriz O y dualidad con controlabilidad](/content/figures/eng-editorial/c2-m6-observabilidad-dualidad.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: ¿Es observable el mismo sistema con \(C=\begin{pmatrix}1&0\end{pmatrix}\)?
paso: **Calcular \(CA\).** \(CA = \begin{pmatrix}1&0\end{pmatrix}\begin{pmatrix}0&1\\0&-2\end{pmatrix} = \begin{pmatrix}0&1\end{pmatrix}\).
paso: **Formar \(\mathcal{O}\).** \(\mathcal{O} = \begin{pmatrix}C\\ CA\end{pmatrix} = \begin{pmatrix}1&0\\0&1\end{pmatrix} = I\).
paso: **Rango.** \(\det\mathcal{O} = 1 \neq 0\): rango 2.
paso: **Conclusión.** **Observable.** ✓
```

#### Comprueba que funciona

```practica
id: ap-control-2-6-2
pregunta: Con \(A=\begin{bmatrix}-1&0\\0&-2\end{bmatrix}\) y \(C=\begin{bmatrix}1&0\end{bmatrix}\), ¿cuál es el rango de la matriz de observabilidad?
respuesta: 1
tolerancia: 1%
pista: Apila \(C\) y \(CA\).
solucion: \(\begin{bmatrix}1&0\\-1&0\end{bmatrix}\) tiene rango 1: no es observable.
paso: Apila \(C\) y \(CA\).
paso: \(\begin{bmatrix}1&0\\-1&0\end{bmatrix}\) tiene rango 1: no es observable.
```

### Tema 3: Ubicación de polos por realimentación de estados · Integración · 50 min

#### Explicación

**Marco teórico**

Si el sistema es controlable, la realimentación \(u = -K\mathbf{x}\) cambia la dinámica a \(\dot{\mathbf{x}} = (A - BK)\mathbf{x}\), y se pueden poner los polos de \((A-BK)\) **donde se quiera**. El método: igualar \(\det(sI - (A-BK))\) al polinomio deseado y despejar \(K\) (fórmula de Ackermann para el caso general).

> **Error común:** pedir polos extremadamente rápidos (p. ej. \(s=-200\)). El actuador real se satura de inmediato; hay que elegir polos realistas según el ancho de banda físico.

![Realimentación de estados u = -Kx que traslada los autovalores de A a los polos deseados de A - BK](/content/figures/eng-editorial/c2-m6-ubicacion-polos-kx.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: Diseñar \(K\) para polos en \(-3\) y \(-4\)
paso: **Polinomio deseado.** \((s+3)(s+4) = s^{2} + 7s + 12\).
paso: **Forma de \(A-BK\).** Con \(K=[k_1\ k_2]\): \(A-BK = \begin{pmatrix}0 & 1\\ -k_1 & -2-k_2\end{pmatrix}\).
paso: **Polinomio característico.** \(\det(sI-(A-BK)) = s^{2} + (2+k_2)s + k_1\).
paso: **Igualar coeficientes.** \(2 + k_2 = 7 \Rightarrow k_2 = 5\); \(k_1 = 12\).
paso: **Resultado.** \(K = [\,12 \quad 5\,]\). ✓
```

**Práctica guiada**

Si un sistema es **no** controlable, ¿qué modos no puedes mover con \(u=-K\mathbf{x}\)?

<details>
<summary>Comprobar</summary>

Los autovalores asociados al subespacio **no controlable**: por el test PBH, si un autovector izquierdo \(\mathbf{v}^T\) cumple \(\mathbf{v}^T B = 0\), entonces \(\mathbf{v}^T(A-BK)=\lambda\mathbf{v}^T\) sin importar \(K\): ese polo no se mueve.

</details>

## Taller 6: Frenar el motor donde quieres, y lo que cuesta

> **Qué vas a resolver:** el motor del módulo 4 arranca a 1 m de su sitio. Diseñas \(K\) para dos velocidades de regreso y comparas cuánta orden pide cada una. También ves un sistema que **no** se puede controlar.

### Paso 1. ¿Se puede controlar?

Con \(A = \begin{pmatrix}0&1\\0&-2\end{pmatrix}\) y \(B = \begin{pmatrix}0\\1\end{pmatrix}\), el Tema 1 dio \(\det\mathcal{C} = -1\). No es cero: sí.

Para ver el caso contrario, cambia a \(A = \begin{pmatrix}-1&0\\0&-3\end{pmatrix}\) con el mismo \(B\). Ahora \(AB = \begin{pmatrix}0\\-3\end{pmatrix}\) y \(\mathcal{C} = \begin{pmatrix}0&0\\1&-3\end{pmatrix}\), con determinante 0. La primera fila es cero: la orden nunca toca a \(x_1\).

### Paso 2. Diseño suave: polos en \(-3\) y \(-4\)

Es el ejemplo del Tema 3: \(K = [12\ \ 5]\). Al arrancar, \(\mathbf{x} = (1, 0)\) y la orden vale \(u = -(12\cdot 1 + 5\cdot 0) = -12\).

### Paso 3. Diseño rápido: polos en \(-15\) y \(-20\)

- Deseado: \((s+15)(s+20) = s^2 + 35s + 300\).
- El lazo cerrado es \(s^2 + (2+k_2)s + k_1\).
- Igualas: \(k_1 = 300\) y \(k_2 = 35 - 2 = 33\).
- Orden al arrancar: \(u = -300\). Es **25 veces** la anterior.

### Paso 4. Compruébalo

`taller6.py`

```python
import numpy as np
from scipy.signal import place_poles
from scipy.linalg import expm
import matplotlib.pyplot as plt

A = np.array([[0.0, 1.0], [0.0, -2.0]])
B = np.array([[0.0], [1.0]])
print("det C (motor)     =", round(np.linalg.det(np.hstack([B, A @ B])), 3))
A2 = np.diag([-1.0, -3.0])
print("det C (el que no) =", round(abs(np.linalg.det(np.hstack([B, A2 @ B]))), 3))

t = np.linspace(0, 2.5, 400)
for nombre, polos in (("suave", [-3, -4]), ("rápido", [-15, -20])):
    K = place_poles(A, B, polos).gain_matrix
    x = np.array([expm((A - B @ K) * s) @ [1.0, 0.0] for s in t])
    u = -(x @ K.T).ravel()
    fuera = np.where(abs(x[:, 0]) > 0.02)[0][-1]
    print(f"{nombre}: K = {np.round(K[0], 2)}  llega (2 %) en {t[fuera + 1]:.2f} s  orden máxima = {abs(u).max():.0f}")
    plt.plot(t, x[:, 0], label=f"{nombre}: polos {polos}")
plt.xlabel("tiempo (s)")
plt.ylabel("posición (m)")
plt.legend()
plt.savefig("m6-polos.png")
```

```bash
python3 taller6.py
```

```salida
det C (motor)     = -1.0
det C (el que no) = 0.0
suave: K = [12.  5.]  llega (2 %) en 1.72 s  orden máxima = 12
rápido: K = [300.  33.]  llega (2 %) en 0.34 s  orden máxima = 300
```

![El diseño rápido llega antes, pero pide una orden 25 veces mayor](./figures/m6-polos.png)

Los polos no son gratis. Si el motor acepta como máximo 24 V, el diseño rápido se queda saturado y no se comporta como en la gráfica. Primero mira cuánta orden tienes; después elige los polos.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K = [12\ \ 7]\) | Olvidaste restar el 2 que la planta ya tiene | \(2 + k_2 = 7\), entonces \(k_2 = 5\). |
| \(K = [-12\ \ {-5}]\) | Usaste \(A + BK\) | Con \(u = -K\mathbf{x}\) el lazo es \(A - BK\) y \(K\) sale positiva. |
| `place_poles` protesta con polos iguales | Con una entrada no acepta polos repetidos | Sepáralos un poco: \(-5\) y \(-5{,}01\). |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 3 · Integración)**
Para el mismo \((A,B)\), diseña \(K\) para polos en \(-5\) y \(-5\) (dobles).

<details>
<summary>Ver solución</summary>

- **Deseado:** \((s+5)^2 = s^2 + 10s + 25\).
- **Igualar** a \(s^2+(2+k_2)s+k_1\): \(2+k_2=10\Rightarrow k_2=8\); \(k_1=25\).
- **Resultado:** \(K=[25\ \ 8]\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-K
pregunta: Planta \(A=\begin{pmatrix}0&1\\0&0\end{pmatrix}\), \(B=\begin{pmatrix}0\\1\end{pmatrix}\). Para polos deseados \(-2,-3\), \(u=-Kx\) con \(K=[k_1\ k_2]\). ¿Cuánto vale \(k_1\)?
respuesta: 6
unidad: 
tolerancia: 1%
pista: El lazo cerrado da \(s^2+k_2 s+k_1=(s+2)(s+3)=s^2+5s+6\).
solucion: \(k_1=6\) (y \(k_2=5\)).
paso: \(k_1=6\) (y \(k_2=5\)).
paso: Resultado comprobado: 6.
```

```practica
id: c2-k2
pregunta: En ese mismo problema, ¿cuánto vale \(k_2\)?
respuesta: 5
unidad: 
tolerancia: 1%
pista: Compara coeficientes: \(k_2\) es el término en \(s\).
solucion: \(k_2=5\).
paso: \(k_2=5\).
paso: Resultado comprobado: 5.
```
