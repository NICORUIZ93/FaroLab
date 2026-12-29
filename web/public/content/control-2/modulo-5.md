# Módulo 5: Solución temporal y matriz de transición de estados e^(At)

**Objetivo:** calcular la matriz de transición \(\Phi(t) = e^{At} = \mathcal{L}^{-1}\{(sI-A)^{-1}\}\), usar sus propiedades y aplicar la discretización exacta \(\Phi = e^{AT_s}\).

**Vienes de:** [Módulo 4: Espacio de estados](/curso/control-2/4).

**Sigues con:** [Módulo 6: Controlabilidad, observabilidad y ubicación de polos](/curso/control-2/6).

**Necesitas:** el [módulo 4](/curso/control-2/4) (matrices A, B, C, D), la Transformada inversa de Laplace ([Señales y Sistemas](/curso/senales-sistemas/0)) y la inversa de una matriz ([Álgebra Lineal](/curso/algebra-lineal/1)).

**Al terminar podrás:**
- Definir la matriz de transición \(e^{At}\) y sus propiedades básicas.
- Calcularla para una matriz diagonal y para una no diagonal (por Laplace o por serie).
- Escribir la solución temporal completa del sistema.
- Obtener la matriz de transición discreta \(\Phi = e^{AT_s}\).

**Diagrama del tema:**

![Descomposición de la trayectoria x(t) en respuesta libre e^(At)x(0) y respuesta forzada por convolución matricial](/content/figures/eng-editorial/c2-m5-solucion-transicion-estados.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

Con una sola variable, \(\dot x = ax\) se resuelve con \(x(t) = e^{at}x(0)\): el número \(e^{at}\) dice cuánto queda del valor inicial al cabo de \(t\) segundos. Con varias variables pasa lo mismo, pero el «número» es una matriz que además las mezcla. Esa matriz es \(e^{At}\).

| Símbolo | Qué es |
|---|---|
| \(\Phi(t) = e^{At}\) | Matriz que lleva el estado de hoy al estado dentro de \(t\) segundos |
| \(\mathbf{x}(0)\) | Estado inicial |
| \(I\) | Matriz identidad: deja todo igual |
| \(\lambda\) | Autovalor de \(A\): el ritmo de cada modo |
| \(\mathcal{L}^{-1}\) | Transformada inversa de Laplace: vuelve de \(s\) al tiempo |

### Tema 1: Qué es la matriz de transición · Integración · 40 min

#### Explicación

**Marco teórico**

La **matriz de transición de estados** \(\Phi(t) = e^{At}\) propaga el estado en el tiempo. La solución completa del sistema \(\dot{\mathbf{x}} = A\mathbf{x} + B\mathbf{u}\) es

\[
\boxed{\mathbf{x}(t) = e^{At}\mathbf{x}(0) + \int_0^t e^{A(t-\tau)}B\,\mathbf{u}(\tau)\,d\tau}
\]

El primer término es la **respuesta natural** (desde el estado inicial) y el segundo la **forzada** (por la entrada). La exponencial matricial se define por la serie

\[
e^{At} = \sum_{k=0}^{\infty} \frac{(At)^k}{k!} = I + At + \frac{(At)^2}{2!} + \dots
\]

**Propiedades clave:** \(\Phi(0) = I\); \(\Phi(t_1+t_2) = \Phi(t_1)\Phi(t_2)\); \(\Phi(t)^{-1} = \Phi(-t)\); y \(\dfrac{d}{dt}\Phi(t) = A\,\Phi(t)\).

![Propagación del estado x(t) mediante la matriz de transición Φ(t) = e^(At): respuesta libre más forzada](/content/figures/eng-editorial/c2-m5-matriz-transicion.svg)

#### Ejemplos

**Ejemplo numérico (matriz diagonal \(e^{At}\)):**
Para \(A = \operatorname{diag}(-1,\,-3)\) y estado inicial \(\mathbf{x}(0) = [2,\,4]^T\):
1. Matriz de transición: \(\Phi(t) = e^{At} = \operatorname{diag}(e^{-t},\,e^{-3t})\).
2. En \(t = 1\,\text{s}\): \(\mathbf{x}(1) = [2e^{-1},\,4e^{-3}]^T \approx [0{,}736,\,0{,}199]^T\).

#### Comprueba que funciona

**Práctica guiada**

¿Cuánto vale \(\Phi(0) = e^{A\cdot 0}\) para cualquier matriz \(A\)?

<details>
<summary>Comprobar</summary>

La identidad \(I\): en la serie, todos los términos con \(t^k\) para \(k\ge 1\) se anulan en \(t=0\). Tiene sentido físico: en \(t=0\) el estado es el inicial, \(\mathbf{x}(0)=I\,\mathbf{x}(0)\).

</details>

### Tema 2: Calcular e^(At) · Integración · 50 min

#### Explicación

**Marco teórico**

Dos caminos habituales:
1. **Por Laplace:** \(e^{At} = \mathcal{L}^{-1}\big\{(sI-A)^{-1}\big\}\). Sirve para cualquier \(A\).
2. **Por serie (si se trunca o si \(A^k=0\)):** útil cuando \(A\) es nilpotente.

Si \(A\) es **diagonal**, la exponencial se aplica a cada elemento de la diagonal; si **no** lo es, no se puede ir elemento por elemento.

![Tres métodos para calcular e^(At): Laplace, diagonalización espectral y serie de potencias](/content/figures/eng-editorial/c2-m5-calcular-eat.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: \(A\) diagonal: \(A = \begin{pmatrix}-1 & 0\\ 0 & -3\end{pmatrix}\)
paso: **Por ser diagonal,** \((sI-A)^{-1} = \operatorname{diag}\!\left(\tfrac{1}{s+1}, \tfrac{1}{s+3}\right)\).
paso: **Antitransformar cada entrada.** \(\mathcal{L}^{-1}\{1/(s+1)\} = e^{-t}\), \(\mathcal{L}^{-1}\{1/(s+3)\} = e^{-3t}\).
paso: **Resultado.** \(e^{At} = \operatorname{diag}(e^{-t},\ e^{-3t})\).
```

```pasos
titulo: \(A\) nilpotente (doble integrador): \(A = \begin{pmatrix}0 & 1\\ 0 & 0\end{pmatrix}\)
paso: **Calcular \(A^2\).** \(A^2 = \begin{pmatrix}0&0\\0&0\end{pmatrix}\): la serie se corta.
paso: **Usar la serie.** \(e^{At} = I + At = \begin{pmatrix}1 & 0\\ 0 & 1\end{pmatrix} + \begin{pmatrix}0 & t\\ 0 & 0\end{pmatrix}\).
paso: **Resultado.** \(e^{At} = \begin{pmatrix}1 & t\\ 0 & 1\end{pmatrix}\). (No es \(e^{0}=1\) elemento a elemento: la entrada (1,2) vale \(t\).)
```

**Detecta el error**

Aplicar la exponencial **elemento por elemento** a una matriz no diagonal. En el doble integrador eso daría \(\begin{pmatrix}1&1\\1&1\end{pmatrix}\), que es falso: lo correcto es \(\begin{pmatrix}1&t\\0&1\end{pmatrix}\).

#### Comprueba que funciona

```practica
id: ap-control-2-5-2
pregunta: Para \(A=\begin{bmatrix}-2&0\\0&-4\end{bmatrix}\), ¿cuánto vale el elemento \((1,1)\) de \(e^{At}\) en \(t=0{,}5\)?
respuesta: 0,3679
tolerancia: 1%
pista: En una matriz diagonal se exponencia cada entrada de la diagonal.
solucion: \(e^{-2\cdot0{,}5}=e^{-1}\approx 0{,}3679\).
paso: En una matriz diagonal se exponencia cada entrada de la diagonal.
paso: \(e^{-2\cdot0{,}5}=e^{-1}\approx 0{,}3679\).
```

### Tema 3: La matriz de transición discreta · Integración · 30 min

#### Explicación

La matriz de transición discreta \(\Phi = A_d = e^{A T_s}\) indica cómo evoluciona el vector de estado de una muestra \(x[k]\) a la siguiente \(x[k+1]\) cuando la entrada es nula. Sus autovalores son exactamente \(e^{\lambda_i T_s}\), por lo que conectan de forma directa los polos continuos con la estabilidad discreta.

**Marco teórico**

Para el modelo discreto del módulo 4, la matriz de transición en un periodo es

\[
\boxed{\Phi = A_d = e^{A T_s}}
\]

![Evolución paso a paso del estado discreto x(k) = Ad^k x(0) en cada muestra k](/content/figures/eng-editorial/c2-m5-transicion-discreta.svg)

#### Ejemplos

y el estado avanza muestra a muestra con \(\mathbf{x}[k+1] = \Phi\,\mathbf{x}[k] + B_d\,\mathbf{u}[k]\). Para \(A\) diagonal, \(\Phi = \operatorname{diag}(e^{\lambda_i T_s})\): cada autovalor continuo \(\lambda_i\) se mapea a \(e^{\lambda_i T_s}\), justo el mapeo \(z = e^{sT_s}\) del módulo 1, ahora para cada modo.

#### Comprueba que funciona

```practica
id: ap-control-2-5-3
pregunta: Un autovalor continuo \(\lambda=-10\) se muestrea con \(T_s=0{,}1\) s. ¿Cuál es el autovalor discreto?
respuesta: 0,3679
tolerancia: 1%
pista: El mapeo es \(e^{\lambda T_s}\).
solucion: \(e^{-1}\approx 0{,}3679\).
paso: El mapeo es \(e^{\lambda T_s}\).
paso: \(e^{-1}\approx 0{,}3679\).
```

## Taller 5: Una matriz de transición completa, sin saltar pasos

> **Qué vas a resolver:** \(e^{At}\) para \(A = \begin{pmatrix}0 & 1\\ -6 & -5\end{pmatrix}\) (el sistema del módulo 4), con las cuatro casillas a mano. Luego la usas para predecir cómo vuelve a cero un sistema que arranca desplazado.

### Paso 1. Invertir \(sI - A\)

\[
sI-A = \begin{pmatrix}s & -1\\ 6 & s+5\end{pmatrix}, \quad \det = s(s+5)+6 = s^2+5s+6 = (s+2)(s+3)
\]

\[
(sI-A)^{-1} = \frac{1}{(s+2)(s+3)}\begin{pmatrix}s+5 & 1\\ -6 & s\end{pmatrix}
\]

### Paso 2. Separar cada casilla en fracciones

Todas tienen la forma \(\frac{N(s)}{(s+2)(s+3)} = \frac{P}{s+2} + \frac{Q}{s+3}\), con \(P = \frac{N(-2)}{-2+3} = N(-2)\) y \(Q = \frac{N(-3)}{-3+2} = -N(-3)\):

| Casilla | \(N(s)\) | \(P = N(-2)\) | \(Q = -N(-3)\) | En el tiempo |
|---|---|---|---|---|
| (1,1) | \(s+5\) | 3 | −2 | \(3e^{-2t} - 2e^{-3t}\) |
| (1,2) | 1 | 1 | −1 | \(e^{-2t} - e^{-3t}\) |
| (2,1) | −6 | −6 | 6 | \(-6e^{-2t} + 6e^{-3t}\) |
| (2,2) | \(s\) | −2 | 3 | \(-2e^{-2t} + 3e^{-3t}\) |

### Paso 3. Dos comprobaciones rápidas

- **En \(t = 0\) debe dar la identidad.** (1,1): \(3-2 = 1\). (1,2): \(1-1 = 0\). (2,1): \(-6+6 = 0\). (2,2): \(-2+3 = 1\). Correcto.
- **La segunda fila es la derivada de la primera.** La derivada de \(3e^{-2t}-2e^{-3t}\) es \(-6e^{-2t}+6e^{-3t}\): es la casilla (2,1). Tiene que ser así, porque \(x_2\) es la velocidad de \(x_1\).

### Paso 4. Usarla

El sistema arranca en \(\mathbf{x}(0) = (1, 0)\): desplazado y quieto. Multiplicar por ese vector toma la primera columna. En \(t = 0{,}5\):

\[
x_1(0{,}5) = 3e^{-1} - 2e^{-1{,}5} = 1{,}1036 - 0{,}4463 = 0{,}6574
\]

### Paso 5. Compruébalo

`taller5.py`

```python
import numpy as np
from scipy.linalg import expm
import matplotlib.pyplot as plt

A = np.array([[0.0, 1.0], [-6.0, -5.0]])

def a_mano(t):
    p, q = np.exp(-2 * t), np.exp(-3 * t)
    return np.array([[3 * p - 2 * q, p - q], [-6 * p + 6 * q, -2 * p + 3 * q]])

print("a mano en 0,5 s :", np.round(a_mano(0.5), 4).tolist())
print("expm de SciPy   :", np.round(expm(A * 0.5), 4).tolist())
print("Φ(0,2)·Φ(0,3) = Φ(0,5):", np.allclose(expm(A * 0.2) @ expm(A * 0.3), expm(A * 0.5)))

t = np.linspace(0, 3, 200)
x = np.array([a_mano(s) @ [1.0, 0.0] for s in t])
plt.plot(t, x[:, 0], label="posición $x_1$")
plt.plot(t, x[:, 1], label="velocidad $x_2$")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m5-transicion.png")
```

```bash
python3 taller5.py
```

```salida
a mano en 0,5 s : [[0.6574, 0.1447], [-0.8685, -0.0664]]
expm de SciPy   : [[0.6574, 0.1447], [-0.8685, -0.0664]]
Φ(0,2)·Φ(0,3) = Φ(0,5): True
```

![La posición vuelve a cero sin oscilar; la velocidad es negativa mientras regresa](./figures/m5-transicion.png)

La tercera línea de la salida es la propiedad que hace útil a \(\Phi\): avanzar 0,2 s y después 0,3 s es lo mismo que avanzar 0,5 s de una vez. Por eso un programa puede avanzar muestra a muestra sin perder exactitud.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\Phi(0)\) no es la identidad | Un signo en \(Q\) | \(Q\) se divide entre \(-3+2 = -1\): cambia de signo. |
| (2,1) \(= 6e^{-2t} - 6e^{-3t}\) | No cambiaste el signo de los elementos fuera de la diagonal | El \(6\) de \(sI-A\) pasa a \(-6\) en la inversa. |
| \(x_1(0{,}5) = 1\) | Aplicaste \(e^x\) a la casilla (1,1), que vale 0 | La exponencial de una matriz no va casilla por casilla. |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Aplicación)**
Halla \(e^{At}\) para \(A = \begin{pmatrix}-2 & 0\\ 0 & -5\end{pmatrix}\) y luego \(\Phi = e^{AT_s}\) con \(T_s = 0{,}1\).

<details>
<summary>Ver solución</summary>

- **Continua:** \(e^{At} = \operatorname{diag}(e^{-2t}, e^{-5t})\).
- **Discreta:** \(\Phi = \operatorname{diag}(e^{-0{,}2}, e^{-0{,}5}) \approx \operatorname{diag}(0{,}8187,\ 0{,}6065)\). Ambos dentro del círculo unitario → estable. \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 2 · Aplicación)**
Para \(A = \begin{pmatrix}0 & 1\\ 0 & 0\end{pmatrix}\), verifica que \(\Phi(t)\Phi(-t) = I\).

<details>
<summary>Ver solución</summary>

\(\Phi(t)=\begin{pmatrix}1&t\\0&1\end{pmatrix}\), \(\Phi(-t)=\begin{pmatrix}1&-t\\0&1\end{pmatrix}\). Su producto: \(\begin{pmatrix}1 & t-t\\ 0 & 1\end{pmatrix} = I\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-traza
pregunta: Una matriz de estados \(A=\text{diag}(-2,-5)\). La traza (suma de la diagonal) es...
respuesta: -7
unidad: 
tolerancia: 1%
pista: Traza \(=\) suma de la diagonal.
solucion: \(-2+(-5)=-7\) (y es la suma de autovalores).
paso: \(-2+(-5)=-7\) (y es la suma de autovalores).
paso: Resultado comprobado: -7.
```

```practica
id: c2-eat0
pregunta: La matriz de transición \(e^{At}\) en \(t=0\) es la matriz identidad. ¿Cuánto vale su entrada \((1,1)\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: \(e^{A\cdot0}=I\).
solucion: La identidad tiene \(1\) en la diagonal.
paso: La identidad tiene \(1\) en la diagonal.
paso: Resultado comprobado: 1.
```
