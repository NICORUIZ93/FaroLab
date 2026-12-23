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

### Tema 1: Variables de estado · Aplicación · 40 min

#### Marco teórico

Mientras \(G(s)\) solo describe entrada-salida con condiciones iniciales nulas, el **espacio de estados** captura todo el estado interno del sistema:

\[
\dot{\mathbf{x}} = A\mathbf{x} + B\mathbf{u}, \qquad \mathbf{y} = C\mathbf{x} + D\mathbf{u}.
\]

El **estado** \(\mathbf{x}\) es el conjunto mínimo de variables (posiciones, velocidades, cargas…) que, junto con la entrada futura, determina todo el comportamiento. Para una EDO de orden \(n\) se eligen \(n\) estados, típicamente la salida y sus derivadas. Esta forma sirve también para sistemas con varias entradas y salidas (MIMO).

#### Ejemplos

```pasos
titulo: Pasar \(\ddot{y} + 5\dot{y} + 6y = u\) a espacio de estados
paso: **Elegir estados.** \(x_1 = y\) y \(x_2 = \dot{y}\).
paso: **Primera ecuación.** \(\dot{x}_1 = \dot{y} = x_2\).
paso: **Despejar la derivada mayor.** \(\ddot{y} = -6y - 5\dot{y} + u\), es decir \(\dot{x}_2 = -6x_1 - 5x_2 + u\).
paso: **Escribir las matrices.** \(A = \begin{pmatrix}0 & 1\\ -6 & -5\end{pmatrix},\ B = \begin{pmatrix}0\\ 1\end{pmatrix},\ C = \begin{pmatrix}1 & 0\end{pmatrix},\ D = 0\).
paso: **Reconocer.** Es la **forma canónica controlable**: la última fila de \(A\) lleva los coeficientes de la EDO con signo cambiado.
```

### Tema 2: De (A,B,C,D) a G(s) y los autovalores · Aplicación · 45 min

#### Marco teórico

La función de transferencia se recupera con

\[
\boxed{G(s) = C\,(sI - A)^{-1}B + D}
\]

El denominador de \(G(s)\) es \(\det(sI - A)\), la **ecuación característica**. Por eso **los autovalores de \(A\) son los polos de \(G(s)\)** (salvo cancelaciones polo-cero en modos no controlables o no observables).

> **Error común:** usar \((sI + A)^{-1}\) en vez de \((sI - A)^{-1}\). El signo correcto sale de despejar \(\mathbf{x}\) en \(s\mathbf{x} = A\mathbf{x} + B\mathbf{u}\).

#### Ejemplos

```pasos
titulo: Recuperar \(G(s)\) del ejemplo anterior
paso: **Ecuación característica.** \(\det(sI - A) = \det\begin{pmatrix}s & -1\\ 6 & s+5\end{pmatrix} = s(s+5) + 6 = s^2 + 5s + 6\).
paso: **Factorizar.** \((s+2)(s+3)\): autovalores \(-2\) y \(-3\).
paso: **Función de transferencia.** \(G(s) = \dfrac{1}{s^2 + 5s + 6}\); sus polos son \(-2\) y \(-3\), iguales a los autovalores. ✓
```

#### Práctica guiada

¿Qué polinomio determinan los autovalores de \(A\)?

<details>
<summary>Comprobar</summary>

Exactamente la ecuación característica \(\det(sI-A)=0\), cuyo polinomio es el denominador de \(G(s)\): los autovalores son los polos.

</details>

### Tema 3: El modelo discreto · Aplicación · 40 min

#### Marco teórico

Para controlar por computadora se discretiza el modelo con el periodo \(T_s\). La discretización **exacta** (con ZOH) da

\[
\boxed{A_d = e^{A T_s}, \qquad B_d = \left(\int_0^{T_s} e^{A\tau}\,d\tau\right) B}
\]

y el modelo discreto es \(\mathbf{x}[k+1] = A_d\,\mathbf{x}[k] + B_d\,\mathbf{u}[k]\). (El cálculo de \(e^{A T_s}\) es el tema del próximo módulo.) Si \(A\) es invertible, \(B_d = A^{-1}(A_d - I)B\).

#### Detecta el error

Un estudiante discretiza aplicando \(e^{A T_s}\) **elemento por elemento**. La exponencial matricial no es la exponencial de cada entrada (salvo que \(A\) sea diagonal); se calcula como en el módulo 5.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Pasa \(\ddot{y} + 3\dot{y} + 2y = u\) a espacio de estados y halla sus autovalores.

<details>
<summary>Ver solución</summary>

- **Estados:** \(x_1=y,\ x_2=\dot{y}\). \(A = \begin{pmatrix}0&1\\-2&-3\end{pmatrix}\), \(B=\begin{pmatrix}0\\1\end{pmatrix}\), \(C=\begin{pmatrix}1&0\end{pmatrix}\).
- **Característica:** \(\det(sI-A)=s^2+3s+2=(s+1)(s+2)\).
- **Autovalores:** \(-1\) y \(-2\) (= polos de \(G(s)=1/(s^2+3s+2)\)). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-companion
pregunta: Para \(G(s)=\dfrac{1}{s^2+3s+2}\), la matriz \(A\) en forma canónica tiene autovalores iguales a los polos. Uno es \(-1\). ¿El otro?
respuesta: -2
unidad: 
tolerancia: 0
pista: Los polos son las raíces de \(s^2+3s+2=(s+1)(s+2)\).
solucion: \(-1\) y \(-2\).
```

```practica
id: c2-estable-cont
pregunta: Un sistema continuo con autovalores \(-2\) y \(-5\). ¿Es estable? (1 = sí, 0 = no)
respuesta: 1
unidad: 
tolerancia: 0
pista: Estable si todos tienen parte real negativa.
solucion: Ambos negativos: estable.
```
