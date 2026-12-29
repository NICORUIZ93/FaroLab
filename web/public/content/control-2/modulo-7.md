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

![Principio de separación: planta, observador de Luenberger (A, B, C, L) y control u = -K x̂](/content/figures/eng-editorial/c2-m7-observador-principio-separacion.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

Para controlar necesitas la posición y la velocidad, pero solo compraste un sensor de posición. El **observador** es un programa que simula el motor en paralelo y se corrige con lo que el sensor dice. Es como seguir a alguien por un túnel: calculas dónde debe ir y te corriges cada vez que lo ves por una ventana.

| Símbolo | Qué es |
|---|---|
| \(\hat{\mathbf{x}}\) | Estado **estimado** (el sombrero significa «calculado, no medido») |
| \(y - C\hat{\mathbf{x}}\) | Innovación: lo que midió el sensor menos lo que se esperaba |
| \(L\) | Cuánto se corrige la estimación por cada unidad de innovación |
| \(\mathbf{e}\) | Error de estimación: \(\mathbf{x} - \hat{\mathbf{x}}\) |

### Tema 1: El observador de Luenberger · Integración · 45 min

#### Explicación

**Marco teórico**

La realimentación \(u=-K\mathbf{x}\) necesita **todo** el estado, pero normalmente solo se mide la salida \(y\). El **observador** mantiene una copia del modelo y la corrige con la diferencia entre lo medido y lo estimado (la **innovación**):

\[
\dot{\hat{\mathbf{x}}} = A\hat{\mathbf{x}} + Bu + L\,(y - C\hat{\mathbf{x}}).
\]

El **error de estimación** \(\mathbf{e} = \mathbf{x} - \hat{\mathbf{x}}\) evoluciona como

\[
\boxed{\dot{\mathbf{e}} = (A - LC)\,\mathbf{e}}
\]

![Observador de Luenberger: copia del modelo interno corregida por la ganancia L y el error de salida y - ŷ](/content/figures/eng-editorial/c2-m7-observador-luenberger.svg)

#### Ejemplos

así que si los autovalores de \((A-LC)\) tienen parte real negativa, el error tiende a cero: el estimado alcanza al real.

#### Comprueba que funciona

```practica
id: ap-control-2-7-1
pregunta: Un observador escalar tiene \(A=2\), \(C=1\) y \(L=7\). ¿Cuál es el polo de la dinámica del error?
respuesta: -5
tolerancia: 1%
pista: El error evoluciona con \(A-LC\).
solucion: \(2-7=-5\): el error tiende a cero.
paso: El error evoluciona con \(A-LC\).
paso: \(2-7=-5\): el error tiende a cero.
```

### Tema 2: Diseñar L · Integración · 45 min

#### Explicación

**Marco teórico**

Ubicar los polos de \((A-LC)\) es el **dual** de ubicar los de \((A-BK)\): mismo método, cambiando \(A\to A^T\) y \(B\to C^T\). Se requiere que el sistema sea **observable**.

**Qué tan rápido:** el observador se elige **de 2 a 5 veces más rápido** (polos más a la izquierda) que el controlador, para que el error se extinga pronto sin amplificar demasiado el ruido de medición.

> **Error común:** diseñar el observador más lento que el controlador. Entonces el control actúa sobre un estado estimado que aún no ha convergido, y el desempeño se degrada.

![Ubicación de polos del observador (A - LC) entre 2 y 5 veces más rápidos que los polos del controlador (A - BK)](/content/figures/eng-editorial/c2-m7-diseno-l-polos.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: Diseñar \(L\) para polos del observador en \(-10\) y \(-12\)
paso: **Sistema.** \(A=\begin{pmatrix}0&1\\0&-2\end{pmatrix}\), \(C=\begin{pmatrix}1&0\end{pmatrix}\) (observable, módulo 6).
paso: **Forma de \(A-LC\).** Con \(L=\begin{pmatrix}l_1\\ l_2\end{pmatrix}\): \(A-LC = \begin{pmatrix}-l_1 & 1\\ -l_2 & -2\end{pmatrix}\).
paso: **Polinomio característico.** \(\det(sI-(A-LC)) = s^{2} + (l_1+2)s + (2l_1 + l_2)\).
paso: **Polinomio deseado.** \((s+10)(s+12) = s^{2} + 22s + 120\).
paso: **Igualar.** \(l_1 + 2 = 22 \Rightarrow l_1 = 20\); \(2(20) + l_2 = 120 \Rightarrow l_2 = 80\).
paso: **Resultado.** \(L = \begin{pmatrix}20\\ 80\end{pmatrix}\). ✓
```

#### Comprueba que funciona

```practica
id: ap-control-2-7-2
pregunta: Para \(A=\begin{bmatrix}0&1\\0&-2\end{bmatrix}\), \(C=\begin{bmatrix}1&0\end{bmatrix}\), quieres los polos del observador en \(-6\) y \(-6\). ¿Cuánto vale \(l_1\)?
respuesta: 10
tolerancia: 1%
pista: Iguala \(s^2+(2+l_1)s+2l_1+l_2\) con \((s+6)^2\).
solucion: \(2+l_1=12\), así que \(l_1=10\).
paso: Iguala \(s^2+(2+l_1)s+2l_1+l_2\) con \((s+6)^2\).
paso: \(2+l_1=12\), así que \(l_1=10\).
```

### Tema 3: El principio de separación · Integración · 30 min

#### Explicación

**Marco teórico**

Al unir controlador y observador (se usa \(u = -K\hat{\mathbf{x}}\) con el estado **estimado**), el sistema aumentado \([\mathbf{x},\,\mathbf{e}]^T\) resulta triangular por bloques, y sus autovalores son la **unión** de los dos diseños:

\[
\boxed{\operatorname{eig}(\text{total}) = \operatorname{eig}(A-BK)\ \cup\ \operatorname{eig}(A-LC)}
\]

Esto es el **principio de separación**: se diseñan \(K\) y \(L\) **por separado** y al juntarlos cada uno conserva sus polos.

![Principio de separación: matriz aumentada triangular por bloques cuyos polos son la unión de A-BK y A-LC](/content/figures/eng-editorial/c2-m7-principio-separacion.svg)

#### Ejemplos

**Ejemplo numérico (autovalores combinados):**
Si el regulador \(A - BK\) ubica sus polos en \(\{-2,\,-3\}\) y el observador \(A - LC\) ubica los suyos 4 veces más rápidos en \(\{-8,\,-12\}\):
- El sistema acoplado planta + observador + realimentación tiene exactamente los 4 autovalores \(\{-2,\,-3,\,-8,\,-12\}\) sin interferencia mutua.

#### Comprueba que funciona

**Práctica guiada**

¿Cambia el diseño de \(K\) si cambias la matriz \(L\) del observador?

<details>
<summary>Comprobar</summary>

**No.** En sistemas lineales, el error \(\dot{\mathbf{e}} = (A-LC)\mathbf{e}\) no depende de \(K\) ni de \(u\), y los polos totales son la unión de \(\operatorname{eig}(A-BK)\) y \(\operatorname{eig}(A-LC)\): controlador y observador se diseñan por separado.

</details>

## Taller 7: Adivinar la velocidad con un sensor de posición

> **Qué vas a resolver:** de dónde sale \(\dot{\mathbf{e}} = (A-LC)\mathbf{e}\), y qué pasa al elegir un observador lento, uno medio y uno muy rápido cuando el sensor tiene ruido.

### Paso 1. Por qué el error se apaga solo

Resta las dos ecuaciones, la del motor real y la del observador:

\[
\dot{\mathbf{x}} - \dot{\hat{\mathbf{x}}} = (A\mathbf{x} + Bu) - (A\hat{\mathbf{x}} + Bu + L(C\mathbf{x} - C\hat{\mathbf{x}}))
\]

\(Bu\) se cancela: la orden se conoce y va en las dos. Lo que queda es \(A(\mathbf{x}-\hat{\mathbf{x}}) - LC(\mathbf{x}-\hat{\mathbf{x}}) = (A-LC)\mathbf{e}\). El error no depende de lo que hagas con el motor; solo de \(L\).

### Paso 2. Tres diseños

Del Tema 2: \(l_1 = \text{suma} - 2\) y \(l_2 = \text{producto} - 2l_1\), donde suma y producto son los del polinomio deseado.

| Polos | Suma | Producto | \(l_1\) | \(l_2\) |
|---|---|---|---|---|
| −3 y −4 | 7 | 12 | 5 | 2 |
| −10 y −12 | 22 | 120 | 20 | 80 |
| −60 y −80 | 140 | 4800 | 138 | 4524 |

### Paso 3. Compruébalo con un sensor ruidoso

`taller7.py`

```python
import numpy as np
import matplotlib.pyplot as plt

A = np.array([[0.0, 1.0], [0.0, -2.0]])
B = np.array([0.0, 1.0])
dt, N = 0.001, 4000
t = np.arange(N) * dt
azar = np.random.default_rng(1)
ruido = 0.005 * azar.standard_normal(N)          # 5 mm de ruido en el sensor
fig, (izq, der) = plt.subplots(1, 2, figsize=(9, 3.6))

for nombre, L in (("lento", [5, 2]), ("medio", [20, 80]), ("muy rápido", [138, 4524])):
    L = np.array(L, float)
    x, xe = np.array([1.0, 0.5]), np.zeros(2)    # el observador empieza sin saber nada
    real, est = [], []
    for k in range(N):
        u = np.sin(2 * t[k])
        y = x[0] + ruido[k]
        real.append(x)
        est.append(xe)
        xe = xe + dt * (A @ xe + B * u + L * (y - xe[0]))
        x = x + dt * (A @ x + B * u)
    real, est = np.array(real), np.array(est)
    error = abs(est - real)
    lista = t[np.where(error[:, 0] > 0.02)[0][-1] + 1]
    print(f"{nombre:>10}: posición a menos de 2 cm en {lista:.2f} s   ruido en la velocidad = {error[2500:, 1].std():.4f} m/s")
    izq.plot(t[:2000], est[:2000, 0], label=nombre)
    der.plot(t[2500:], est[2500:, 1], lw=1)
izq.plot(t[:2000], real[:2000, 0], "k--", label="real")
der.plot(t[2500:], real[2500:, 1], "k--")
izq.set_title("posición al arrancar")
der.set_title("velocidad, ya enganchado")
izq.set_xlabel("tiempo (s)")
der.set_xlabel("tiempo (s)")
izq.legend()
plt.savefig("m7-observador.png")
```

```bash
python3 taller7.py
```

```salida
     lento: posición a menos de 2 cm en 0.77 s   ruido en la velocidad = 0.0001 m/s
     medio: posición a menos de 2 cm en 0.45 s   ruido en la velocidad = 0.0012 m/s
muy rápido: posición a menos de 2 cm en 0.08 s   ruido en la velocidad = 0.0279 m/s
```

![Al arrancar, el observador lento tarda en alcanzar la posición real; ya enganchado, el muy rápido copia el ruido en la velocidad](./figures/m7-observador.png)

El lento es el último en alcanzar la posición real. El muy rápido la alcanza casi enseguida, pero amplifica el ruido: para estimar velocidad está, en el fondo, derivando la medición. El medio es el compromiso, y de ahí sale la regla de 2 a 5 veces más rápido que el control.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(l_2 = 120\) | Olvidaste el \(2l_1\) del determinante | \(\det = s^2 + (l_1+2)s + (2l_1+l_2)\): \(l_2 = 120 - 40 = 80\). |
| La estimación se va al infinito | Sumaste \(L(C\hat{\mathbf{x}} - y)\) | La innovación es medición **menos** estimación. |
| Funciona en papel y vibra en el equipo | Observador demasiado rápido para el ruido | Acerca sus polos a 2–5 veces los del control. |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 3 · Integración)**
Para el mismo \((A,C)\), diseña \(L\) para polos del observador en \(-6\) y \(-8\).

<details>
<summary>Ver solución</summary>

- **Deseado:** \((s+6)(s+8) = s^2 + 14s + 48\).
- **Igualar** a \(s^2+(l_1+2)s+(2l_1+l_2)\): \(l_1+2=14\Rightarrow l_1=12\); \(2(12)+l_2=48\Rightarrow l_2=24\).
- **Resultado:** \(L=\begin{pmatrix}12\\24\end{pmatrix}\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-observador
pregunta: Para un sistema de orden \(n=2\) observable, ¿cuántos autovalores del observador \((A-LC)\) puedes ubicar libremente?
respuesta: 2
unidad: 
tolerancia: 0
pista: Tantos como el orden del sistema.
solucion: \(n=2\Rightarrow 2\) autovalores.
paso: \(n=2\Rightarrow 2\) autovalores.
paso: Resultado comprobado: 2.
```

```practica
id: c2-separacion
pregunta: El principio de separación permite diseñar controlador y observador... (1 = por separado, 0 = solo juntos)
respuesta: 1
unidad: 
tolerancia: 0
pista: Los polos del controlador y del observador no se afectan entre sí.
solucion: Por separado (1).
paso: Por separado (1).
paso: Resultado comprobado: 1.
```
