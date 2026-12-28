# Módulo 4: Espacio de estados continuo y discreto (A, B, C, D)

**Objetivo:** representar un sistema con variables de estado, pasar de una ecuación diferencial a la forma canónica controlable, recuperar \(G(s) = C(sI-A)^{-1}B + D\) y discretizar el modelo.

**Vienes de:** [Módulo 3: Discretización y PID digital](/curso/control-2/3).

**Sigues con:** [Módulo 5: Solución temporal y matriz de transición de estados \(e^{At}\)](/curso/control-2/5).

**Necesitas:** matrices, determinante e inversa y autovalores ([Álgebra Lineal](/curso/algebra-lineal/0)), y la Transformada de Laplace ([Señales y Sistemas](/curso/senales-sistemas/0)).

**Al terminar podrás:**
- Elegir variables de estado y escribir \(\dot{\mathbf{x}} = A\mathbf{x} + B\mathbf{u}\), \(\mathbf{y} = C\mathbf{x} + D\mathbf{u}\).
- Reconocer la forma canónica controlable.
- Recuperar \(G(s)\) desde \((A,B,C,D)\) y ligar autovalores con polos.
- Escribir el modelo discreto \((A_d, B_d)\) con el periodo de muestreo.

**Diagrama del tema:**

```mermaid
flowchart LR
  U["u"] --> B["B"]
  B --> SUM["suma"]
  SUM --> INT["integrador"]
  INT --> X["x"]
  X --> C["C"]
  C --> Y["y"]
  X --> A["A"]
  A --> SUM
```

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

Una función de transferencia responde «si entra esto, sale esto». El **estado** responde algo más: «¿cómo está el sistema por dentro ahora mismo?». Para un carro, saber dónde está no alcanza para predecir dónde estará en un segundo; también hace falta su velocidad. Posición y velocidad juntas son su estado.

| Símbolo | Qué es | Tamaño con 2 estados y 1 entrada |
|---|---|---|
| \(\mathbf{x}\) | Lista de variables internas (el estado) | 2×1 |
| \(\dot{\mathbf{x}}\) | Qué tan rápido cambia cada una | 2×1 |
| \(A\) | Cómo influyen los estados entre sí | 2×2 |
| \(B\) | Cómo entra la orden \(u\) | 2×1 |
| \(C\) | Qué estados se miden | 1×2 |
| \(D\) | Paso directo de la entrada a la salida (casi siempre 0) | 1×1 |

### Tema 1: Variables de estado · Aplicación · 40 min

#### Explicación

**Marco teórico**

Mientras \(G(s)\) solo describe entrada-salida con condiciones iniciales nulas, el **espacio de estados** captura todo el estado interno del sistema:

\[
\dot{\mathbf{x}} = A\mathbf{x} + B\mathbf{u}, \qquad \mathbf{y} = C\mathbf{x} + D\mathbf{u}.
\]

El **estado** \(\mathbf{x}\) es el conjunto mínimo de variables (posiciones, velocidades, cargas…) que, junto con la entrada futura, determina todo el comportamiento. Para una EDO de orden \(n\) se eligen \(n\) estados, típicamente la salida y sus derivadas. Esta forma sirve también para sistemas con varias entradas y salidas (MIMO).

#### Ejemplos

**Ejemplos**

```pasos
titulo: Pasar \(\ddot{y} + 5\dot{y} + 6y = u\) a espacio de estados
paso: **Elegir estados.** \(x_1 = y\) y \(x_2 = \dot{y}\).
paso: **Primera ecuación.** \(\dot{x}_1 = \dot{y} = x_2\).
paso: **Despejar la derivada mayor.** \(\ddot{y} = -6y - 5\dot{y} + u\), es decir \(\dot{x}_2 = -6x_1 - 5x_2 + u\).
paso: **Escribir las matrices.** \(A = \begin{pmatrix}0 & 1\\ -6 & -5\end{pmatrix},\ B = \begin{pmatrix}0\\ 1\end{pmatrix},\ C = \begin{pmatrix}1 & 0\end{pmatrix},\ D = 0\).
paso: **Reconocer.** Es la **forma canónica controlable**: la última fila de \(A\) lleva los coeficientes de la EDO con signo cambiado.
```

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Variables de estado»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: De (A,B,C,D) a G(s) y los autovalores · Aplicación · 45 min

#### Explicación

**Marco teórico**

La función de transferencia se recupera con

\[
\boxed{G(s) = C\,(sI - A)^{-1}B + D}
\]

El denominador de \(G(s)\) es \(\det(sI - A)\), la **ecuación característica**. Por eso **los autovalores de \(A\) son los polos de \(G(s)\)** (salvo cancelaciones polo-cero en modos no controlables o no observables).

> **Error común:** usar \((sI + A)^{-1}\) en vez de \((sI - A)^{-1}\). El signo correcto sale de despejar \(\mathbf{x}\) en \(s\mathbf{x} = A\mathbf{x} + B\mathbf{u}\).

#### Ejemplos

**Ejemplos**

```pasos
titulo: Recuperar \(G(s)\) del ejemplo anterior
paso: **Ecuación característica.** \(\det(sI - A) = \det\begin{pmatrix}s & -1\\ 6 & s+5\end{pmatrix} = s(s+5) + 6 = s^2 + 5s + 6\).
paso: **Factorizar.** \((s+2)(s+3)\): autovalores \(-2\) y \(-3\).
paso: **Función de transferencia.** \(G(s) = \dfrac{1}{s^2 + 5s + 6}\); sus polos son \(-2\) y \(-3\), iguales a los autovalores. ✓
```

**Práctica guiada**

¿Qué polinomio determinan los autovalores de \(A\)?

<details>
<summary>Comprobar</summary>

Exactamente la ecuación característica \(\det(sI-A)=0\), cuyo polinomio es el denominador de \(G(s)\): los autovalores son los polos.

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «De (A,B,C,D) a G(s) y los autovalores»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: El modelo discreto · Aplicación · 40 min

#### Explicación

**Marco teórico**

Para controlar por computadora se discretiza el modelo con el periodo \(T_s\). La discretización **exacta** (con ZOH) da

\[
\boxed{A_d = e^{A T_s}, \qquad B_d = \left(\int_0^{T_s} e^{A\tau}\,d\tau\right) B}
\]

y el modelo discreto es \(\mathbf{x}[k+1] = A_d\,\mathbf{x}[k] + B_d\,\mathbf{u}[k]\). (El cálculo de \(e^{A T_s}\) es el tema del próximo módulo.) Si \(A\) es invertible, \(B_d = A^{-1}(A_d - I)B\).

**Detecta el error**

#### Ejemplos

Un estudiante discretiza aplicando \(e^{A T_s}\) **elemento por elemento**. La exponencial matricial no es la exponencial de cada entrada (salvo que \(A\) sea diagonal); se calcula como en el módulo 5.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «El modelo discreto»:** revisa signos, unidades y cada paso algebraico.

## Taller 4: El motor en espacio de estados, de la ecuación al programa

> **Qué vas a resolver:** el motor de posición \(\ddot y + 2\dot y = u\). Vas a escribir \(A, B, C\), recuperar \(G(s)\) para comprobar que no te equivocaste, y obtener las matrices discretas \(A_d, B_d\) a mano. Este mismo motor te acompaña hasta el módulo 8.

### Paso 1. Elegir los estados

\(x_1 = y\) (posición) y \(x_2 = \dot y\) (velocidad). Entonces \(\dot x_1 = x_2\). De la ecuación, \(\ddot y = -2\dot y + u\), o sea \(\dot x_2 = -2x_2 + u\).

\[
A = \begin{pmatrix}0 & 1\\ 0 & -2\end{pmatrix},\quad B = \begin{pmatrix}0\\ 1\end{pmatrix},\quad C = \begin{pmatrix}1 & 0\end{pmatrix}
\]

Cada fila es una ecuación. La primera dice «la posición cambia según la velocidad». La segunda dice «la velocidad se frena sola y la orden la empuja».

### Paso 2. Recuperar \(G(s)\) sin saltar pasos

\[
sI - A = \begin{pmatrix}s & -1\\ 0 & s+2\end{pmatrix}, \qquad \det = s(s+2) - (-1)(0) = s(s+2)
\]

La inversa de una matriz 2×2 intercambia la diagonal, cambia el signo de los otros dos y divide por el determinante:

\[
(sI-A)^{-1} = \frac{1}{s(s+2)}\begin{pmatrix}s+2 & 1\\ 0 & s\end{pmatrix}
\]

Multiplicar por \(B\) toma la segunda columna: \(\frac{1}{s(s+2)}\begin{pmatrix}1\\ s\end{pmatrix}\). Multiplicar por \(C\) toma la primera fila: \(G(s) = \frac{1}{s(s+2)}\). Es la planta original.

### Paso 3. Discretizar a mano, \(T_s = 0{,}1\)

\(A_d = e^{AT_s}\) se obtiene devolviendo al tiempo cada casilla de \((sI-A)^{-1}\):

- \(\frac{s+2}{s(s+2)} = \frac1s \to 1\)
- \(\frac{1}{s(s+2)} \to 0{,}5(1-e^{-2t})\)
- \(\frac{s}{s(s+2)} = \frac{1}{s+2} \to e^{-2t}\)

En \(t = 0{,}1\):

\[
A_d = \begin{pmatrix}1 & 0{,}0906\\ 0 & 0{,}8187\end{pmatrix}
\]

\(B_d\) es la integral de la segunda columna entre 0 y \(T_s\):

- Arriba: \(\int_0^{0{,}1}0{,}5(1-e^{-2\tau})d\tau = 0{,}5\left[0{,}1 - \frac{1-e^{-0{,}2}}{2}\right] = 0{,}00468\)
- Abajo: \(\int_0^{0{,}1}e^{-2\tau}d\tau = \frac{1-e^{-0{,}2}}{2} = 0{,}09063\)

### Paso 4. Compruébalo contra SciPy

`taller4.py`

```python
import numpy as np
from scipy.signal import cont2discrete

A = np.array([[0.0, 1.0], [0.0, -2.0]])
B = np.array([[0.0], [1.0]])
C = np.array([[1.0, 0.0]])
Ts = 0.1

Ad, Bd, *_ = cont2discrete((A, B, C, np.zeros((1, 1))), Ts, method="zoh")
print("Ad =", np.round(Ad, 4).tolist())
print("Bd =", np.round(Bd, 5).tolist())
print("autovalores de A :", np.round(np.linalg.eigvals(A).real, 4))
print("autovalores de Ad:", np.round(np.linalg.eigvals(Ad).real, 4), " e^(λ·Ts):", np.round(np.exp([0, -2 * Ts]), 4))

# Un segundo empujando con u = 1, muestra a muestra
x = np.zeros((2, 1))
aprox = np.zeros((2, 1))
for k in range(10):
    x = Ad @ x + Bd * 1.0
    aprox = aprox + Ts * (A @ aprox + B * 1.0)     # Euler: «avanza en línea recta»
t = 1.0
print(f"posición en 1 s: exacta = {t / 2 - (1 - np.exp(-2 * t)) / 4:.4f}   Ad,Bd = {x[0, 0]:.4f}   Euler = {aprox[0, 0]:.4f}")
```

```bash
python3 taller4.py
```

```salida
Ad = [[1.0, 0.0906], [0.0, 0.8187]]
Bd = [[0.00468], [0.09063]]
autovalores de A : [ 0. -2.]
autovalores de Ad: [1.     0.8187]  e^(λ·Ts): [1.     0.8187]
posición en 1 s: exacta = 0.2838   Ad,Bd = 0.2838   Euler = 0.2768
```

`cont2discrete` da las mismas matrices que sacaste a mano. Con \(A_d, B_d\) la posición sale exacta. Con Euler, que supone velocidad constante durante cada paso, queda un 2 % de error.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(A_d = \begin{pmatrix}1 & 1{,}1052\\ 1 & 0{,}8187\end{pmatrix}\) | Aplicaste \(e^x\) casilla por casilla | \(e^{AT_s}\) es una serie de matrices: usa Laplace o `expm`. |
| \(G(s) = \frac{1}{s(s-2)}\) | Usaste \(sI + A\) | Es \(sI - A\): el \(-2\) pasa a \(+2\). |
| \(B_d = \begin{pmatrix}0\\ 0{,}1\end{pmatrix}\) | Multiplicaste \(B\) por \(T_s\) | Eso es Euler. La exacta integra \(e^{A\tau}\). |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Aplicación)**
Pasa \(\ddot{y} + 3\dot{y} + 2y = u\) a espacio de estados y halla sus autovalores.

<details>
<summary>Ver solución</summary>

- **Estados:** \(x_1=y,\ x_2=\dot{y}\). \(A = \begin{pmatrix}0&1\\-2&-3\end{pmatrix}\), \(B=\begin{pmatrix}0\\1\end{pmatrix}\), \(C=\begin{pmatrix}1&0\end{pmatrix}\).
- **Característica:** \(\det(sI-A)=s^2+3s+2=(s+1)(s+2)\).
- **Autovalores:** \(-1\) y \(-2\) (= polos de \(G(s)=1/(s^2+3s+2)\)). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-companion
pregunta: Para \(G(s)=\dfrac{1}{s^2+3s+2}\), la matriz \(A\) en forma canónica tiene autovalores iguales a los polos. Uno es \(-1\). ¿El otro?
respuesta: -2
unidad: 
tolerancia: 0
pista: Los polos son las raíces de \(s^2+3s+2=(s+1)(s+2)\).
solucion: \(-1\) y \(-2\).
paso: \(-1\) y \(-2\).
paso: Resultado comprobado: -2.
```

```practica
id: c2-estable-cont
pregunta: Un sistema continuo con autovalores \(-2\) y \(-5\). ¿Es estable? (1 = sí, 0 = no)
respuesta: 1
unidad: 
tolerancia: 0
pista: Estable si todos tienen parte real negativa.
solucion: Ambos negativos: estable.
paso: Ambos negativos: estable.
paso: Resultado comprobado: 1.
```
