# Módulo 5: Solución temporal y matriz de transición de estados \(e^{At}\)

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

```mermaid
flowchart LR
  X0["x(0)"] --> H["e^(At) x(0)"]
  U["u(t)"] --> CONV["integral de e^(A(t-s)) B u(s) ds"]
  H --> ADD["suma"]
  CONV --> ADD
  ADD --> XT["x(t)"]
```

## Aprende construyendo

### Tema 1: Qué es la matriz de transición · Integración · 40 min

#### Marco teórico

La **matriz de transición de estados** \(\Phi(t) = e^{At}\) propaga el estado en el tiempo. La solución completa del sistema \(\dot{\mathbf{x}} = A\mathbf{x} + B\mathbf{u}\) es

\[
\boxed{\mathbf{x}(t) = e^{At}\mathbf{x}(0) + \int_0^t e^{A(t-\tau)}B\,\mathbf{u}(\tau)\,d\tau}
\]

El primer término es la **respuesta natural** (desde el estado inicial) y el segundo la **forzada** (por la entrada). La exponencial matricial se define por la serie

\[
e^{At} = \sum_{k=0}^{\infty} \frac{(At)^k}{k!} = I + At + \frac{(At)^2}{2!} + \dots
\]

**Propiedades clave:** \(\Phi(0) = I\); \(\Phi(t_1+t_2) = \Phi(t_1)\Phi(t_2)\); \(\Phi(t)^{-1} = \Phi(-t)\); y \(\dfrac{d}{dt}\Phi(t) = A\,\Phi(t)\).

#### Práctica guiada

¿Cuánto vale \(\Phi(0) = e^{A\cdot 0}\) para cualquier matriz \(A\)?

<details>
<summary>Comprobar</summary>

La identidad \(I\): en la serie, todos los términos con \(t^k\) para \(k\ge 1\) se anulan en \(t=0\). Tiene sentido físico: en \(t=0\) el estado es el inicial, \(\mathbf{x}(0)=I\,\mathbf{x}(0)\).

</details>

### Tema 2: Calcular \(e^{At}\) · Integración · 50 min

#### Marco teórico

Dos caminos habituales:
1. **Por Laplace:** \(e^{At} = \mathcal{L}^{-1}\big\{(sI-A)^{-1}\big\}\). Sirve para cualquier \(A\).
2. **Por serie (si se trunca o si \(A^k=0\)):** útil cuando \(A\) es nilpotente.

Si \(A\) es **diagonal**, la exponencial se aplica a cada elemento de la diagonal; si **no** lo es, no se puede ir elemento por elemento.

#### Ejemplos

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

#### Detecta el error

Aplicar la exponencial **elemento por elemento** a una matriz no diagonal. En el doble integrador eso daría \(\begin{pmatrix}1&1\\1&1\end{pmatrix}\), que es falso: lo correcto es \(\begin{pmatrix}1&t\\0&1\end{pmatrix}\).

### Tema 3: La matriz de transición discreta · Integración · 30 min

#### Marco teórico

Para el modelo discreto del módulo 4, la matriz de transición en un periodo es

\[
\boxed{\Phi = A_d = e^{A T_s}}
\]

y el estado avanza muestra a muestra con \(\mathbf{x}[k+1] = \Phi\,\mathbf{x}[k] + B_d\,\mathbf{u}[k]\). Para \(A\) diagonal, \(\Phi = \operatorname{diag}(e^{\lambda_i T_s})\): cada autovalor continuo \(\lambda_i\) se mapea a \(e^{\lambda_i T_s}\), justo el mapeo \(z = e^{sT_s}\) del módulo 1, ahora para cada modo.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Halla \(e^{At}\) para \(A = \begin{pmatrix}-2 & 0\\ 0 & -5\end{pmatrix}\) y luego \(\Phi = e^{AT_s}\) con \(T_s = 0{,}1\).

<details>
<summary>Ver solución</summary>

- **Continua:** \(e^{At} = \operatorname{diag}(e^{-2t}, e^{-5t})\).
- **Discreta:** \(\Phi = \operatorname{diag}(e^{-0{,}2}, e^{-0{,}5}) \approx \operatorname{diag}(0{,}8187,\ 0{,}6065)\). Ambos dentro del círculo unitario → estable. \(\checkmark\)

</details>

#### Ejercicio 2 (Nivel 2 · Aplicación)
Para \(A = \begin{pmatrix}0 & 1\\ 0 & 0\end{pmatrix}\), verifica que \(\Phi(t)\Phi(-t) = I\).

<details>
<summary>Ver solución</summary>

\(\Phi(t)=\begin{pmatrix}1&t\\0&1\end{pmatrix}\), \(\Phi(-t)=\begin{pmatrix}1&-t\\0&1\end{pmatrix}\). Su producto: \(\begin{pmatrix}1 & t-t\\ 0 & 1\end{pmatrix} = I\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-traza
pregunta: Una matriz de estados \(A=\text{diag}(-2,-5)\). La traza (suma de la diagonal) es...
respuesta: -7
unidad: 
tolerancia: 1%
pista: Traza \(=\) suma de la diagonal.
solucion: \(-2+(-5)=-7\) (y es la suma de autovalores).
```

```practica
id: c2-eat0
pregunta: La matriz de transición \(e^{At}\) en \(t=0\) es la matriz identidad. ¿Cuánto vale su entrada \((1,1)\)?
respuesta: 1
unidad: 
tolerancia: 0
pista: \(e^{A\cdot0}=I\).
solucion: La identidad tiene \(1\) en la diagonal.
```
