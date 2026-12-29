# Módulo 5: Autovalores, autovectores y diagonalización

Casi todos los vectores cambian de dirección al aplicarles una matriz. Unos pocos, los **autovectores**, solo se estiran o se encogen; el factor es su **autovalor**. Esa idea, que parece una curiosidad, es la herramienta central del Control Moderno: los autovalores de la matriz de un sistema son sus **polos**, y deciden si es estable, si oscila y qué tan rápido responde.

Cierra con el **Taller 5**: encontrar los polos de un circuito RLC escrito en variables de estado y predecir su respuesta sin resolver ninguna ecuación diferencial.

> 📖 **Lee en tu libro:** Lay, capítulo 5, secciones 5.1 a 5.3, 5.5 y 5.7 (PDF 284–305, 313–318 y 329–336).

**Vienes de:** [Módulo 4: Rango, independencia lineal y bases](/curso/algebra-lineal/4).

## Aprende construyendo

### Tema 1: Autovalores y autovectores · Aplicación · 50 min

#### Explicación

> 📖 Lay 5.1 y 5.2 (PDF 284–298). Estudia los **Ejemplos 5.1.1–5.1.4** (comprobar y hallar vectores propios) y **5.2.1** y **5.2.3** (ecuación característica). Lay dice «valores y vectores propios»: es lo mismo que autovalores y autovectores.

**Para qué sirve:** encontrar las direcciones «naturales» de un sistema, en las que su comportamiento es simple (solo crece o decae), y sus ritmos propios.

**Definición.** \(\mathbf{v} \neq \mathbf{0}\) es autovector de \(A\) con autovalor \(\lambda\) si:

\[
\boxed{A\mathbf{v} = \lambda\mathbf{v}}
\]

La matriz no cambia la dirección de \(\mathbf{v}\); solo la multiplica por \(\lambda\).

![Autovectores: las direcciones que la matriz no gira](/content/figures/matematicas-base/m13-autovectores.svg)

**Cómo encontrarlos.** Reescribe \(A\mathbf{v} = \lambda\mathbf{v}\) como \((A - \lambda I)\mathbf{v} = \mathbf{0}\). Para que haya una solución \(\mathbf{v}\) distinta de cero, la matriz \(A - \lambda I\) debe aplastar alguna dirección, es decir, ser singular:

\[
\boxed{\det(A - \lambda I) = 0} \qquad \text{(ecuación característica)}
\]

Es un polinomio en \(\lambda\); sus raíces son los autovalores. Para cada uno, resuelves \((A - \lambda I)\mathbf{v} = \mathbf{0}\) y obtienes su autovector (una dirección: cualquier múltiplo sirve).

```animacion
matriz-2d-simulador
```

#### Ejemplos

**Ejemplo resuelto.** \(A = \begin{pmatrix} 4 & 1 \\ 2 & 3 \end{pmatrix}\).

1. \(\det\begin{pmatrix} 4 - \lambda & 1 \\ 2 & 3 - \lambda \end{pmatrix} = (4 - \lambda)(3 - \lambda) - 2 = \lambda^2 - 7\lambda + 10 = 0\).
2. Factoriza (producto 10, suma \(-7\)): \((\lambda - 2)(\lambda - 5) = 0\). Autovalores: **2 y 5**.
3. Para \(\lambda = 5\): \(A - 5I = \begin{pmatrix} -1 & 1 \\ 2 & -2 \end{pmatrix}\). La ecuación \(-v_1 + v_2 = 0\) da \(\mathbf{v} = (1, 1)\).
4. Para \(\lambda = 2\): \(A - 2I = \begin{pmatrix} 2 & 1 \\ 2 & 1 \end{pmatrix}\). \(2v_1 + v_2 = 0\) da \(\mathbf{v} = (-1, 2)\).
5. **Comprueba:** \(A(1, 1) = (5, 5) = 5(1, 1)\). ✓ \(A(-1, 2) = (-2, 4) = 2(-1, 2)\). ✓

**Atajos de verificación** para 2×2: la suma de los autovalores es la **traza** (\(4 + 3 = 7 = 2 + 5\)) y su producto es el **determinante** (\(12 - 2 = 10 = 2\cdot 5\)).

> **Error común:** restar \(\lambda\) a **todos** los elementos de la matriz. Solo se resta en la **diagonal**: \(A - \lambda I\).

#### Comprueba que funciona

Halla los autovalores de \(\begin{pmatrix} 2 & 0 \\ 0 & -3 \end{pmatrix}\).

<details>
<summary>Ver solución</summary>

\((2 - \lambda)(-3 - \lambda) = 0\): **2 y −3**. En una matriz diagonal (o triangular) los autovalores son los elementos de la diagonal; sus autovectores son los ejes.

</details>

### Tema 2: Diagonalización y potencias de una matriz · Aplicación · 40 min

#### Explicación

![Diagonalización A = PDP⁻¹: elevar A a la potencia k se reduce a elevar cada autovalor en la diagonal D^k](/content/figures/math-editorial/al-m5-diagonalizacion-potencias.svg)

> 📖 Lay 5.3 (PDF 299–305). Estudia los **Ejemplos 5.3.2** (potencias con \(PDP^{-1}\)) y **5.3.3–5.3.6** (diagonalizar o descubrir que no se puede). Los autovalores complejos están en 5.5 (PDF 313–318).

**Para qué sirve:** cambiar a la base de autovectores convierte una matriz complicada en una diagonal, donde todo es fácil: potencias, exponenciales, sistemas desacoplados. Es lo que se hace en Control al pasar a la **forma modal**.

**La fórmula.** Si \(A\) tiene \(n\) autovectores independientes, ponlos como columnas de \(P\) y los autovalores en la diagonal de \(D\):

\[
\boxed{A = PDP^{-1}} \qquad \Longleftrightarrow \qquad D = P^{-1}AP
\]

**Por qué funciona:** \(AP\) multiplica cada columna (autovector) por \(A\), que es lo mismo que multiplicarla por su autovalor: \(AP = PD\). Multiplica por \(P^{-1}\) y listo.

**Potencias sin multiplicar mil veces:**

\[
A^k = PD^kP^{-1}, \qquad D^k = \begin{pmatrix} \lambda_1^k & 0 \\ 0 & \lambda_2^k \end{pmatrix}
\]

Los \(P\) y \(P^{-1}\) intermedios se cancelan: \(A^2 = PDP^{-1}PDP^{-1} = PD^2P^{-1}\).

#### Ejemplos

**Ejemplo.** Con la matriz del Tema 1, \(P = \begin{pmatrix} -1 & 1 \\ 2 & 1 \end{pmatrix}\), \(D = \begin{pmatrix} 2 & 0 \\ 0 & 5 \end{pmatrix}\). Entonces \(A^5 = P\begin{pmatrix} 32 & 0 \\ 0 & 3125 \end{pmatrix}P^{-1} = \begin{pmatrix} 2094 & 1031 \\ 2062 & 1063 \end{pmatrix}\). Para \(k\) grande, manda el autovalor más grande (5): el sistema se alinea con su autovector \((1, 1)\).

> **Error común:** poner los autovalores en \(D\) en distinto orden que los autovectores en \(P\). La columna \(i\) de \(P\) debe corresponder al \(i\)-ésimo elemento de \(D\).

#### Comprueba que funciona

Si \(A\) tiene autovalores \(0{,}5\) y \(0{,}9\), ¿qué le pasa a \(A^k\mathbf{x}\) cuando \(k\) crece?

<details>
<summary>Ver solución</summary>

\(0{,}5^k\) y \(0{,}9^k\) tienden a 0: \(A^k\mathbf{x} \to \mathbf{0}\). Es un sistema discreto **estable** (todos los autovalores con \(|\lambda| < 1\)); lo verás en Control Digital.

</details>

### Tema 3: Sistemas ẋ = Ax: los autovalores son los polos · Experto · 50 min

#### Explicación

![Regiones estable e inestable de autovalores en el plano complejo](/content/figures/math-editorial/al-autovalores-estabilidad.svg)

Observa que todo autovalor en el semiplano izquierdo decae a cero, mientras que uno a la derecha diverge.

> 📖 Lay 5.7 (PDF 329–336): **aplicaciones a ecuaciones diferenciales**. Estudia los **Ejemplos 5.7.1** y **5.7.3**: son circuitos, igual que en este capítulo.

**Para qué sirve:** es la puerta de entrada a Ogata. Todo sistema lineal se puede escribir como \(\dot{\mathbf{x}} = A\mathbf{x}\) (sin entrada) y su comportamiento queda decidido por los autovalores de \(A\).

**La idea.** Prueba una solución de la forma \(\mathbf{x}(t) = e^{\lambda t}\mathbf{v}\). Su derivada es \(\lambda e^{\lambda t}\mathbf{v}\). Sustituyendo en \(\dot{\mathbf{x}} = A\mathbf{x}\):

\[
\lambda e^{\lambda t}\mathbf{v} = A\,e^{\lambda t}\mathbf{v} \;\Longrightarrow\; A\mathbf{v} = \lambda\mathbf{v}
\]

¡Es la ecuación de autovalores! Cada par \((\lambda, \mathbf{v})\) da una solución llamada **modo**. La solución general es una combinación de modos:

\[
\mathbf{x}(t) = c_1e^{\lambda_1 t}\mathbf{v}_1 + c_2e^{\lambda_2 t}\mathbf{v}_2
\]

Los \(c_i\) salen de la condición inicial: \(\mathbf{x}(0) = c_1\mathbf{v}_1 + c_2\mathbf{v}_2\) (escribir \(\mathbf{x}(0)\) en la base de autovectores, Capítulo 4).

**Estabilidad, leída en los autovalores:**

| Autovalores de \(A\) | Comportamiento |
|---|---|
| todos con parte real negativa | **estable**: vuelve a cero |
| alguno con parte real positiva | **inestable**: crece sin límite |
| complejos \(\sigma \pm j\omega\) | oscila a \(\omega\) rad/s, con envolvente \(e^{\sigma t}\) |
| parte real cero, sin repetirse | ni crece ni se apaga: \(\pm j\omega\) oscila para siempre y \(\lambda = 0\) se queda quieto |

Es la misma tabla de los polos de Matemáticas Base (Capítulo 5): **los autovalores de \(A\) son los polos del sistema**. Esa es la conexión entre la representación en función de transferencia y la de variables de estado.

#### Ejemplos

> **Error común:** concluir estabilidad mirando los elementos de \(A\) (por ejemplo, «todos son negativos»). \(\begin{pmatrix} -1 & 10 \\ 0 & 1 \end{pmatrix}\) tiene un autovalor \(+1\): inestable. Solo los autovalores deciden.

#### Comprueba que funciona

¿Es estable \(\dot{\mathbf{x}} = \begin{pmatrix} -3 & 1 \\ 0 & -2 \end{pmatrix}\mathbf{x}\)?

<details>
<summary>Ver solución</summary>

Es triangular: autovalores \(-3\) y \(-2\), ambos negativos. **Estable**, y sin oscilar (son reales).

</details>

### Tema 4: La exponencial de una matriz · Experto · 45 min

#### Explicación

![Cálculo de la exponencial matricial e^(At) mediante serie de potencias y mediante diagonalización P·diag(e^(λt))·P⁻¹](/content/figures/math-editorial/al-m5-exponencial-matriz.svg)

**Para qué sirve:** es la solución de \(\dot{\mathbf{x}} = A\mathbf{x}\), la ecuación de estado que usarás en control moderno.

**Definición.** La misma serie de \(e^{x}\), con matrices:

\[
e^{At} = I + At + \frac{(At)^2}{2!} + \frac{(At)^3}{3!} + \cdots
\]

y la solución es \(\mathbf{x}(t) = e^{At}\mathbf{x}(0)\).

**Cómo calcularla.** Si \(A = PDP^{-1}\) con \(D\) diagonal, entonces \(e^{At} = P\,e^{Dt}P^{-1}\), y \(e^{Dt}\) tiene \(e^{\lambda t}\) en la diagonal.

#### Ejemplos

**Ejemplo resuelto.** \(A = \begin{pmatrix} 0 & 1 \\ -2 & -3 \end{pmatrix}\).

1. Autovalores: \(\lambda^2 + 3\lambda + 2 = 0\), o sea \(-1\) y \(-2\).
2. Autovectores: \((1,-1)\) y \((1,-2)\).
3. Al multiplicar \(P\,e^{Dt}P^{-1}\):

\[
e^{At} = \begin{pmatrix} 2e^{-t} - e^{-2t} & e^{-t} - e^{-2t} \\ -2e^{-t} + 2e^{-2t} & -e^{-t} + 2e^{-2t} \end{pmatrix}
\]

4. Comprueba en \(t = 0\): sale la identidad. ✓

**Por qué funciona.** \((PDP^{-1})^n = PD^nP^{-1}\) porque los \(P^{-1}P\) intermedios se cancelan, así que la serie entera queda entre \(P\) y \(P^{-1}\).

> **Error común:** aplicar la exponencial elemento por elemento. \(e^{A}\) no es la matriz de las \(e^{a_{ij}}\).

#### Comprueba que funciona

Calcula \(e^{At}\) para \(A = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix}\).

<details>
<summary>Ver solución</summary>

\(A^2 = 0\), así que la serie se corta: \(e^{At} = I + At = \begin{pmatrix} 1 & t \\ 0 & 1 \end{pmatrix}\). Es la posición de algo que se mueve a velocidad constante.

</details>

### Tema 5: Descomposición en valores singulares (SVD) · Experto · 45 min

#### Explicación

![Geometría de la descomposición SVD A = UΣVᵀ: rotación Vᵀ del círculo unitario, estiramiento por valores singulares σ₁, σ₂ y rotación U](/content/figures/math-editorial/al-m5-svd-geometria.svg)

**Para qué sirve:** dice cuánto estira una matriz en cada dirección. Con eso se mide si un sistema está mal condicionado y se comprimen datos. Funciona con **cualquier** matriz, también rectangular.

**La idea.** Toda matriz se escribe como girar, estirar y volver a girar:

\[
A = U\,\Sigma\,V^{T}
\]

\(U\) y \(V\) tienen columnas perpendiculares de longitud 1, y \(\Sigma\) es diagonal con los **valores singulares** \(\sigma_i \ge 0\).

**Cómo se calculan.** Los \(\sigma_i\) son las raíces de los autovalores de \(A^{T}A\), y las columnas de \(V\) son sus autovectores. Luego \(\mathbf{u}_i = A\mathbf{v}_i / \sigma_i\).

#### Ejemplos

**Ejemplo resuelto.** \(A = \begin{pmatrix} 3 & 0 \\ 4 & 5 \end{pmatrix}\).

1. \(A^{T}A = \begin{pmatrix} 25 & 20 \\ 20 & 25 \end{pmatrix}\), con autovalores 45 y 5.
2. \(\sigma_1 = \sqrt{45} \approx 6{,}708\) y \(\sigma_2 = \sqrt{5} \approx 2{,}236\).
3. \(\mathbf{v}_1 = \tfrac{1}{\sqrt2}(1,1)\) y \(\mathbf{v}_2 = \tfrac{1}{\sqrt2}(1,-1)\).
4. Comprueba: \(\sigma_1\sigma_2 = 15 = |\det A|\). ✓

**Número de condición.** \(\kappa = \sigma_1/\sigma_2 = 3\). Cerca de 1 es un sistema sano; muy grande indica que un error pequeño en los datos se amplifica.

> **Error común:** confundir valores singulares con autovalores. Los autovalores de esta \(A\) son 3 y 5, no 6,708 y 2,236.

#### Comprueba que funciona

¿Cuáles son los valores singulares de \(\begin{pmatrix} 2 & 0 \\ 0 & -7 \end{pmatrix}\)?

<details>
<summary>Ver solución</summary>

\(A^{T}A\) es diagonal con 4 y 49, así que \(\sigma_1 = 7\) y \(\sigma_2 = 2\). Nunca son negativos.

</details>

## Taller 5: Los polos de un RLC en variables de estado

> **Qué vas a resolver:** el circuito RLC del Taller 5 de Matemáticas Base, ahora escrito como \(\dot{\mathbf{x}} = A\mathbf{x}\). Calcularás sus autovalores para cuatro resistencias, comprobarás que coinciden con las raíces de \(s^2 + Rs + 4\), diagonalizarás la matriz y predecirás el estado en \(t = 1\ \text{s}\) sin resolver la ecuación diferencial. Después NumPy lo comprobará simulando paso a paso.
> **Tiempo:** 75 min · **Probado con:** Python 3 y NumPy 2. Las salidas son reales.

[Laboratorio interactivo: autovectores y retrato de fase (Pestaña 5)](/visuals/temas/ingenieria/algebra-lineal-lab.html#autovectores)

### Paso 0. El RLC como sistema de estado

Con \(L = 1\ \text{H}\) y \(C = 0{,}25\ \text{F}\), tomando como estado \(\mathbf{x} = (x_1, x_2)\) la carga y su derivada (la corriente), el circuito cumple:

\[
\dot{\mathbf{x}} = \underbrace{\begin{pmatrix} 0 & 1 \\ -4 & -R \end{pmatrix}}_{A}\mathbf{x}
\]

La primera fila dice «la derivada de la carga es la corriente»; la segunda es la ley de Kirchhoff de la malla.

### Paso 1. Ecuación característica (a mano)

\[
\det(A - \lambda I) = \det\begin{pmatrix} -\lambda & 1 \\ -4 & -R - \lambda \end{pmatrix} = \lambda(R + \lambda) + 4 = \lambda^2 + R\lambda + 4
\]

Es **exactamente** el polinomio \(s^2 + Rs + 4\) del Taller 5 de Matemáticas Base. Por eso los autovalores son los polos, y la tabla que hiciste allí vale aquí:

| R | Autovalores | Comportamiento |
|---|---|---|
| 5 Ω | \(-1,\ -4\) | sobreamortiguado |
| 4 Ω | \(-2\) doble | crítico |
| 2 Ω | \(-1 \pm 1{,}73j\) | subamortiguado |
| 0 Ω | \(\pm 2j\) | oscilación sin fin |

### Paso 2. Autovectores para R = 5 (a mano)

\(A = \begin{pmatrix} 0 & 1 \\ -4 & -5 \end{pmatrix}\).

- \(\lambda_1 = -1\): \(A + I = \begin{pmatrix} 1 & 1 \\ -4 & -4 \end{pmatrix}\) → \(v_1 + v_2 = 0\) → \(\mathbf{v}_1 = (1, -1)\).
- \(\lambda_2 = -4\): \(A + 4I = \begin{pmatrix} 4 & 1 \\ -4 & -1 \end{pmatrix}\) → \(4v_1 + v_2 = 0\) → \(\mathbf{v}_2 = (1, -4)\).

Comprueba: \(A(1, -1) = (-1, 1) = -1\cdot(1, -1)\). ✓

### Paso 3. El estado en t = 1 s, sin ecuaciones diferenciales (a mano)

El condensador empieza cargado y sin corriente: \(\mathbf{x}(0) = (1, 0)\).

1. Escribe \(\mathbf{x}(0)\) en la base de autovectores: \(c_1(1, -1) + c_2(1, -4) = (1, 0)\). De la segunda componente, \(-c_1 - 4c_2 = 0 \Rightarrow c_1 = -4c_2\). En la primera, \(-4c_2 + c_2 = 1 \Rightarrow c_2 = -\frac{1}{3}\), \(c_1 = \frac{4}{3}\).
2. Cada modo evoluciona con su exponencial:

\[
\mathbf{x}(t) = \tfrac{4}{3}e^{-t}\begin{pmatrix} 1 \\ -1 \end{pmatrix} - \tfrac{1}{3}e^{-4t}\begin{pmatrix} 1 \\ -4 \end{pmatrix}
\]

3. En \(t = 1\): \(e^{-1} \approx 0{,}3679\), \(e^{-4} \approx 0{,}0183\).

\[
x_1(1) \approx \tfrac{4}{3}(0{,}3679) - \tfrac{1}{3}(0{,}0183) \approx 0{,}4844, \qquad
x_2(1) \approx -\tfrac{4}{3}(0{,}3679) + \tfrac{4}{3}(0{,}0183) \approx -0{,}4661
\]

**Interpretación:** el modo rápido (\(-4\)) ya casi desapareció (\(e^{-4} \approx 2\,\%\)); lo que queda lo domina el modo lento (\(-1\)). Por eso en Control se dice que el polo más cercano al eje imaginario es el **dominante**.

### Paso 4. Comprueba con NumPy, por dos caminos

**Archivo:** `taller5.py`

```python
import numpy as np
np.set_printoptions(precision=4, suppress=True)

for R in (5.0, 4.0, 2.0, 0.0):
    A = np.array([[0.0, 1.0], [-4.0, -R]])
    lam = np.linalg.eigvals(A)
    print(f"R = {R}: autovalores = {lam}")

A = np.array([[0.0, 1.0], [-4.0, -5.0]])
lam, P = np.linalg.eig(A)
lam, P = lam.real, P.real  # aquí los autovalores son reales
print("autovectores (columnas de P) =\n", P)
D = np.linalg.inv(P) @ A @ P
print("P^-1 A P =\n", D)

x0 = np.array([1.0, 0.0])
t = 1.0
x_t = P @ np.diag(np.exp(lam * t)) @ np.linalg.inv(P) @ x0
print("x(1) con autovalores  =", x_t)

x = x0.copy()
dt = 1e-5
for _ in range(int(t / dt)):
    x = x + dt * (A @ x)
print("x(1) simulando paso a paso =", x)
```

```bash
python3 taller5.py
```

**Salida real:**
```text
R = 5.0: autovalores = [-1.+0.j -4.+0.j]
R = 4.0: autovalores = [-2.+0.j -2.+0.j]
R = 2.0: autovalores = [-1.+1.7321j -1.-1.7321j]
R = 0.0: autovalores = [ 0.+2.j -0.-2.j]
autovectores (columnas de P) =
 [[ 0.7071 -0.2425]
 [-0.7071  0.9701]]
P^-1 A P =
 [[-1. -0.]
 [-0. -4.]]
x(1) con autovalores  = [ 0.4844 -0.4661]
x(1) simulando paso a paso = [ 0.4844 -0.4661]
```

| Línea de la salida | Lo que confirma |
|---|---|
| autovalores para cada R | la tabla del Paso 1 (NumPy los muestra como complejos `+0.j` aunque sean reales) |
| columnas de P | tus autovectores, escalados a norma 1: \(0{,}7071(1, -1)\) y \(-0{,}2425(1, -4)\) |
| \(P^{-1}AP\) | la matriz diagonal \(D\) con los autovalores: diagonalizaste el sistema |
| las dos líneas de \(x(1)\) | tu predicción con autovalores coincide con 100 000 pasos de simulación |

La simulación «a lo bruto» avanza en pasos de \(10^{-5}\ \text{s}\) aplicando \(\mathbf{x} \leftarrow \mathbf{x} + \Delta t\,A\mathbf{x}\) (es el método de Euler, que verás en Métodos Numéricos). Los autovalores dan la respuesta exacta en una línea.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| Polinomio \(\lambda^2 - R\lambda + 4\) | Signo al desarrollar el determinante | \((-\lambda)(-R - \lambda) = \lambda R + \lambda^2\). |
| \(\mathbf{v}_1 = (1, 1)\) | Resolviste \((A - I)\) en vez de \((A + I)\) | Para \(\lambda = -1\), \(A - \lambda I = A + I\). |
| \(c_1, c_2\) no reproducen \(\mathbf{x}(0)\) | Error al resolver el 2×2 | Sustituye y comprueba antes de seguir. |
| La simulación no coincide | `dt` demasiado grande | Con `dt = 0.1`, Euler se aleja; reduce el paso. |
| `x_t` sale con `+0.j` | No pasaste a reales | Usa `lam.real` y `P.real` cuando sepas que son reales. |

### Retos para afianzar

1. Con \(R = 2\) los autovalores son complejos. Usa NumPy (`np.linalg.eig` sin `.real`) para calcular \(\mathbf{x}(1)\) con la fórmula de autovalores y toma `.real` del resultado. Compáralo con la simulación.
2. Cambia el \(-4\) de \(A\) por \(+4\) (un resorte que empuja en vez de recuperar). ¿Qué autovalores salen con \(R = 5\)? ¿Es estable?
3. Para \(A = \begin{pmatrix} 0 & 1 \\ -6 & -5 \end{pmatrix}\), halla a mano los autovalores y comprueba que coinciden con las raíces de \(s^2 + 5s + 6\) (Taller 2 de Matemáticas Base).

<details>
<summary>Ver las respuestas</summary>

1. \(\mathbf x(1) = (0{,}1506;\ -0{,}8386)\). A mano: \(x_1 = e^{-t}\left(\cos\sqrt3\,t+\frac{\operatorname{sen}\sqrt3\,t}{\sqrt3}\right)\). La parte imaginaria sale prácticamente cero, porque los dos modos son conjugados y se cancelan.
2. \(\lambda^2+5\lambda-4 = 0\): \(\lambda = 0{,}70\) y \(\lambda = -5{,}70\). Hay uno positivo: **inestable**. El resorte que empuja aleja cada vez más, y el rozamiento no alcanza a frenarlo.
3. \(-\lambda(-5-\lambda)+6 = \lambda^2+5\lambda+6 = (\lambda+2)(\lambda+3)\). Autovalores \(-2\) y \(-3\), las mismas raíces.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**
Comprueba que \((1, 2)\) es autovector de \(\begin{pmatrix} 3 & 1 \\ 2 & 2 \end{pmatrix}\) y halla su autovalor.

<details>
<summary>Ver solución paso a paso</summary>

\(A(1, 2) = (3 + 2, 2 + 4) = (5, 10) = 5(1, 2)\): **sí, con \(\lambda = 5\)**.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**
Autovalores de \(\begin{pmatrix} -1 & 7 \\ 0 & -3 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

Triangular: los de la diagonal, **−1 y −3**.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**
Halla autovalores y autovectores de \(\begin{pmatrix} 2 & 1 \\ 1 & 2 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

1. \((2 - \lambda)^2 - 1 = 0 \Rightarrow 2 - \lambda = \pm 1 \Rightarrow \lambda = 1, 3\).
2. \(\lambda = 3\): \(-v_1 + v_2 = 0\) → \((1, 1)\). \(\lambda = 1\): \(v_1 + v_2 = 0\) → \((1, -1)\).
3. Verificación rápida: traza \(4 = 1 + 3\); determinante \(3 = 1\cdot 3\). ✓

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**
¿Es estable \(\dot{\mathbf{x}} = \begin{pmatrix} 0 & 1 \\ -2 & -2 \end{pmatrix}\mathbf{x}\)? ¿Oscila?

<details>
<summary>Ver solución paso a paso</summary>

1. \(\lambda^2 + 2\lambda + 2 = 0 \Rightarrow \lambda = \frac{-2 \pm\sqrt{4 - 8}}{2} = -1 \pm j\).
2. Parte real \(-1 < 0\): **estable**. Parte imaginaria \(\pm 1\): **oscila** a 1 rad/s mientras se apaga.

</details>

**Ejercicio 5 (Nivel 3 · Avanzado)**
Usa la diagonalización del Tema 2 para hallar \(A^{10}\mathbf{x}\) aproximado con \(A = \begin{pmatrix} 4 & 1 \\ 2 & 3 \end{pmatrix}\) y \(\mathbf{x} = (1, 1)\).

<details>
<summary>Ver solución paso a paso</summary>

\((1, 1)\) es justamente el autovector de \(\lambda = 5\): \(A^{10}(1, 1) = 5^{10}(1, 1) = \mathbf{(9\,765\,625;\ 9\,765\,625)}\), sin multiplicar ninguna matriz.

</details>

**Ejercicio 6 (Nivel 3 · Avanzado)**
Detecta el error: «Los autovalores de \(A + B\) son la suma de los de \(A\) y los de \(B\)».

<details>
<summary>Ver solución paso a paso</summary>

Falso en general. Con \(A = \begin{pmatrix} 0 & 1 \\ 0 & 0 \end{pmatrix}\) y \(B = \begin{pmatrix} 0 & 0 \\ 1 & 0 \end{pmatrix}\), ambas tienen autovalores \(0, 0\), pero \(A + B = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}\) tiene \(\pm 1\). Solo vale si comparten autovectores.

</details>

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen respuesta al final del libro; los marcados [M] son para hacer con computadora (NumPy te sirve).

| Sección de Lay | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| 5.1 Vectores y valores propios | 289 | 1–8 comprobar · 9–16 bases de espacios propios · 17–18 matrices triangulares | 1–17 impares | 549 |
| 5.2 La ecuación característica | 297 | 1–14 polinomio característico y valores propios | 1–13 impares | 549 |
| 5.3 Diagonalización | 304 | 1–6 usar \(A = PDP^{-1}\) · 7–20 diagonalizar | 1–19 impares | 550 |
| 5.5 Valores propios complejos | 318 | 1–6 valores y vectores complejos · 7–12 rotación y escala | 1–11 impares | 551 |
| 5.7 Aplicaciones a ecuaciones diferenciales | 335 | 1–6 problemas de valor inicial · 9–18 solución general | 1–17 impares | 552 |

## Autoevaluación del capítulo

```practica
id: eig-diag
pregunta: La matriz \(\begin{pmatrix}2&0\\0&5\end{pmatrix}\) tiene autovalores en la diagonal. ¿Cuál es el mayor?
respuesta: 5
unidad: 
tolerancia: 0
pista: En una matriz diagonal los autovalores son las entradas de la diagonal.
solucion: Son 2 y 5; el mayor es 5.
paso: Son 2 y 5; el mayor es 5.
paso: Resultado comprobado: 5.
```

```practica
id: eig-car
pregunta: Para \(\begin{pmatrix}0&1\\-6&-5\end{pmatrix}\), un autovalor es \(-2\). ¿Cuál es el otro?
respuesta: -3
unidad: 
tolerancia: 0
pista: \(\det(A-\lambda I)=\lambda^2+5\lambda+6=0\).
solucion: \((\lambda+2)(\lambda+3)=0\Rightarrow\lambda=-2,-3\).
paso: \((\lambda+2)(\lambda+3)=0\Rightarrow\lambda=-2,-3\).
paso: Resultado comprobado: -3.
```

```practica
id: eig-pot
pregunta: Para \(A=\begin{pmatrix}2&0\\0&3\end{pmatrix}\), ¿cuánto vale la entrada \((1,1)\) de \(A^2\)?
respuesta: 4
unidad: 
tolerancia: 0
pista: En una diagonal, \(A^n\) eleva cada entrada: \(2^2\).
solucion: \(2^2=4\) (y la otra sería \(3^2=9\)).
paso: \(2^2=4\) (y la otra sería \(3^2=9\)).
paso: Resultado comprobado: 4.
```
