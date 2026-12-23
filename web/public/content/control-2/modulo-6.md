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

```mermaid
flowchart LR
  R["r"] --> SUM["suma +/-"]
  SUM --> P["Planta: x' = Ax + Bu"]
  P --> Y["y = Cx"]
  P --> X["x"]
  X --> K["-K (Ackermann)"]
  K --> SUM
```

## Aprende construyendo

### Tema 1: Controlabilidad · Integración · 45 min

#### Marco teórico

Un sistema es **controlable** si la entrada puede llevar el estado desde cualquier punto a cualquier otro en tiempo finito. El criterio de **Kalman**: se forma la matriz de controlabilidad

\[
\boxed{\mathcal{C} = \big[\,B \;\; AB \;\; A^{2}B \;\; \dots \;\; A^{n-1}B\,\big]}
\]

y el sistema es controlable **si y solo si \(\mathcal{C}\) tiene rango completo \(n\)** (para una entrada, equivale a \(\det\mathcal{C}\neq 0\)).

#### Ejemplos

```pasos
titulo: ¿Es controlable \(A=\begin{pmatrix}0&1\\0&-2\end{pmatrix}\), \(B=\begin{pmatrix}0\\1\end{pmatrix}\)?
paso: **Calcular \(AB\).** \(AB = \begin{pmatrix}0&1\\0&-2\end{pmatrix}\begin{pmatrix}0\\1\end{pmatrix} = \begin{pmatrix}1\\-2\end{pmatrix}\).
paso: **Formar \(\mathcal{C}\).** \(\mathcal{C} = [B\ \ AB] = \begin{pmatrix}0 & 1\\ 1 & -2\end{pmatrix}\).
paso: **Rango.** \(\det\mathcal{C} = (0)(-2)-(1)(1) = -1 \neq 0\): rango 2 = \(n\).
paso: **Conclusión.** **Controlable.** ✓
```

### Tema 2: Observabilidad · Integración · 40 min

#### Marco teórico

Un sistema es **observable** si, midiendo solo la salida \(y\) durante un rato, se puede reconstruir todo el estado interno. La matriz de observabilidad es

\[
\boxed{\mathcal{O} = \begin{pmatrix} C \\ CA \\ CA^{2} \\ \vdots \\ CA^{n-1}\end{pmatrix}}
\]

y el sistema es observable si y solo si \(\mathcal{O}\) tiene rango completo \(n\). Es el concepto **dual** de la controlabilidad (cambiando \(A\to A^T\), \(B\to C^T\)).

#### Ejemplos

```pasos
titulo: ¿Es observable el mismo sistema con \(C=\begin{pmatrix}1&0\end{pmatrix}\)?
paso: **Calcular \(CA\).** \(CA = \begin{pmatrix}1&0\end{pmatrix}\begin{pmatrix}0&1\\0&-2\end{pmatrix} = \begin{pmatrix}0&1\end{pmatrix}\).
paso: **Formar \(\mathcal{O}\).** \(\mathcal{O} = \begin{pmatrix}C\\ CA\end{pmatrix} = \begin{pmatrix}1&0\\0&1\end{pmatrix} = I\).
paso: **Rango.** \(\det\mathcal{O} = 1 \neq 0\): rango 2.
paso: **Conclusión.** **Observable.** ✓
```

### Tema 3: Ubicación de polos por realimentación de estados · Integración · 50 min

#### Marco teórico

Si el sistema es controlable, la realimentación \(u = -K\mathbf{x}\) cambia la dinámica a \(\dot{\mathbf{x}} = (A - BK)\mathbf{x}\), y se pueden poner los polos de \((A-BK)\) **donde se quiera**. El método: igualar \(\det(sI - (A-BK))\) al polinomio deseado y despejar \(K\) (fórmula de Ackermann para el caso general).

> **Error común:** pedir polos extremadamente rápidos (p. ej. \(s=-200\)). El actuador real se satura de inmediato; hay que elegir polos realistas según el ancho de banda físico.

#### Ejemplos

```pasos
titulo: Diseñar \(K\) para polos en \(-3\) y \(-4\)
paso: **Polinomio deseado.** \((s+3)(s+4) = s^{2} + 7s + 12\).
paso: **Forma de \(A-BK\).** Con \(K=[k_1\ k_2]\): \(A-BK = \begin{pmatrix}0 & 1\\ -k_1 & -2-k_2\end{pmatrix}\).
paso: **Polinomio característico.** \(\det(sI-(A-BK)) = s^{2} + (2+k_2)s + k_1\).
paso: **Igualar coeficientes.** \(2 + k_2 = 7 \Rightarrow k_2 = 5\); \(k_1 = 12\).
paso: **Resultado.** \(K = [\,12 \quad 5\,]\). ✓
```

#### Práctica guiada

Si un sistema es **no** controlable, ¿qué modos no puedes mover con \(u=-K\mathbf{x}\)?

<details>
<summary>Comprobar</summary>

Los autovalores asociados al subespacio **no controlable**: por el test PBH, si un autovector izquierdo \(\mathbf{v}^T\) cumple \(\mathbf{v}^T B = 0\), entonces \(\mathbf{v}^T(A-BK)=\lambda\mathbf{v}^T\) sin importar \(K\): ese polo no se mueve.

</details>

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 3 · Integración)
Para el mismo \((A,B)\), diseña \(K\) para polos en \(-5\) y \(-5\) (dobles).

<details>
<summary>Ver solución</summary>

- **Deseado:** \((s+5)^2 = s^2 + 10s + 25\).
- **Igualar** a \(s^2+(2+k_2)s+k_1\): \(2+k_2=10\Rightarrow k_2=8\); \(k_1=25\).
- **Resultado:** \(K=[25\ \ 8]\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-K
pregunta: Planta \(A=\begin{pmatrix}0&1\\0&0\end{pmatrix}\), \(B=\begin{pmatrix}0\\1\end{pmatrix}\). Para polos deseados \(-2,-3\), \(u=-Kx\) con \(K=[k_1\ k_2]\). ¿Cuánto vale \(k_1\)?
respuesta: 6
unidad: 
tolerancia: 1%
pista: El lazo cerrado da \(s^2+k_2 s+k_1=(s+2)(s+3)=s^2+5s+6\).
solucion: \(k_1=6\) (y \(k_2=5\)).
```

```practica
id: c2-k2
pregunta: En ese mismo problema, ¿cuánto vale \(k_2\)?
respuesta: 5
unidad: 
tolerancia: 1%
pista: Compara coeficientes: \(k_2\) es el término en \(s\).
solucion: \(k_2=5\).
```
