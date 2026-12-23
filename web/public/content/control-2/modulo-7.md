# Módulo 7: Observadores de estado y principio de separación

**Objetivo:** diseñar un observador de Luenberger \(\dot{\hat{\mathbf{x}}} = A\hat{\mathbf{x}} + Bu + L(y - C\hat{\mathbf{x}})\) para estimar el estado cuando solo se mide la salida, y combinarlo con la realimentación por el principio de separación.

**Vienes de:** [Módulo 6: Controlabilidad y ubicación de polos](/curso/control-2/6).

**Sigues con:** [Módulo 8: Control óptimo cuadrático (LQR)](/curso/control-2/8).

**Necesitas:** el [módulo 6](/curso/control-2/6) (ubicación de polos y observabilidad).

**Al terminar podrás:**
- Explicar qué hace el término de innovación \(L(y - C\hat{\mathbf{x}})\).
- Diseñar \(L\) ubicando los polos del error \((A-LC)\).
- Elegir la rapidez del observador respecto al controlador.
- Enunciar y usar el principio de separación.


**Diagrama del tema:**

```mermaid
flowchart LR
  U["u"] --> P["Planta (A,B,C)"]
  P --> Y["y"]
  U --> OBS["Observador (A,B,C,L)"]
  Y --> OBS
  OBS --> XH["x estimado"]
  XH --> K["-K"]
  K --> U
```

## Aprende construyendo

### Tema 1: El observador de Luenberger · Integración · 45 min

#### Marco teórico

La realimentación \(u=-K\mathbf{x}\) necesita **todo** el estado, pero normalmente solo se mide la salida \(y\). El **observador** mantiene una copia del modelo y la corrige con la diferencia entre lo medido y lo estimado (la **innovación**):

\[
\dot{\hat{\mathbf{x}}} = A\hat{\mathbf{x}} + Bu + L\,(y - C\hat{\mathbf{x}}).
\]

El **error de estimación** \(\mathbf{e} = \mathbf{x} - \hat{\mathbf{x}}\) evoluciona como

\[
\boxed{\dot{\mathbf{e}} = (A - LC)\,\mathbf{e}}
\]

así que si los autovalores de \((A-LC)\) tienen parte real negativa, el error tiende a cero: el estimado alcanza al real.

### Tema 2: Diseñar L · Integración · 45 min

#### Marco teórico

Ubicar los polos de \((A-LC)\) es el **dual** de ubicar los de \((A-BK)\): mismo método, cambiando \(A\to A^T\) y \(B\to C^T\). Se requiere que el sistema sea **observable**.

**Qué tan rápido:** el observador se elige **de 2 a 5 veces más rápido** (polos más a la izquierda) que el controlador, para que el error se extinga pronto sin amplificar demasiado el ruido de medición.

> **Error común:** diseñar el observador más lento que el controlador. Entonces el control actúa sobre un estado estimado que aún no ha convergido, y el desempeño se degrada.

#### Ejemplos

```pasos
titulo: Diseñar \(L\) para polos del observador en \(-10\) y \(-12\)
paso: **Sistema.** \(A=\begin{pmatrix}0&1\\0&-2\end{pmatrix}\), \(C=\begin{pmatrix}1&0\end{pmatrix}\) (observable, módulo 6).
paso: **Forma de \(A-LC\).** Con \(L=\begin{pmatrix}l_1\\ l_2\end{pmatrix}\): \(A-LC = \begin{pmatrix}-l_1 & 1\\ -l_2 & -2\end{pmatrix}\).
paso: **Polinomio característico.** \(\det(sI-(A-LC)) = s^{2} + (l_1+2)s + (2l_1 + l_2)\).
paso: **Polinomio deseado.** \((s+10)(s+12) = s^{2} + 22s + 120\).
paso: **Igualar.** \(l_1 + 2 = 22 \Rightarrow l_1 = 20\); \(2(20) + l_2 = 120 \Rightarrow l_2 = 80\).
paso: **Resultado.** \(L = \begin{pmatrix}20\\ 80\end{pmatrix}\). ✓
```

### Tema 3: El principio de separación · Integración · 30 min

#### Marco teórico

Al unir controlador y observador (se usa \(u = -K\hat{\mathbf{x}}\) con el estado **estimado**), el sistema aumentado \([\mathbf{x},\,\mathbf{e}]^T\) resulta triangular por bloques, y sus autovalores son la **unión** de los dos diseños:

\[
\boxed{\operatorname{eig}(\text{total}) = \operatorname{eig}(A-BK)\ \cup\ \operatorname{eig}(A-LC)}
\]

Esto es el **principio de separación**: se diseñan \(K\) y \(L\) **por separado** y al juntarlos cada uno conserva sus polos.

#### Práctica guiada

¿Cambia el diseño de \(K\) si cambias la matriz \(L\) del observador?

<details>
<summary>Comprobar</summary>

**No.** En sistemas lineales, el error \(\dot{\mathbf{e}} = (A-LC)\mathbf{e}\) no depende de \(K\) ni de \(u\), y los polos totales son la unión de \(\operatorname{eig}(A-BK)\) y \(\operatorname{eig}(A-LC)\): controlador y observador se diseñan por separado.

</details>

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 3 · Integración)
Para el mismo \((A,C)\), diseña \(L\) para polos del observador en \(-6\) y \(-8\).

<details>
<summary>Ver solución</summary>

- **Deseado:** \((s+6)(s+8) = s^2 + 14s + 48\).
- **Igualar** a \(s^2+(l_1+2)s+(2l_1+l_2)\): \(l_1+2=14\Rightarrow l_1=12\); \(2(12)+l_2=48\Rightarrow l_2=24\).
- **Resultado:** \(L=\begin{pmatrix}12\\24\end{pmatrix}\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-observador
pregunta: Para un sistema de orden \(n=2\) observable, ¿cuántos autovalores del observador \((A-LC)\) puedes ubicar libremente?
respuesta: 2
unidad: 
tolerancia: 0
pista: Tantos como el orden del sistema.
solucion: \(n=2\Rightarrow 2\) autovalores.
```

```practica
id: c2-separacion
pregunta: El principio de separación permite diseñar controlador y observador... (1 = por separado, 0 = solo juntos)
respuesta: 1
unidad: 
tolerancia: 0
pista: Los polos del controlador y del observador no se afectan entre sí.
solucion: Por separado (1).
```
