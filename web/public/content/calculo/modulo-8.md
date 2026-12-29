# Módulo 8: Sistemas de ecuaciones diferenciales y taller integrador

Un sistema de orden alto se convierte en varias ecuaciones de primer orden escritas con matrices: la forma de variables de estado de Ogata. Este capítulo une todo el curso y cierra con el **Taller 8**: modelar y simular un motor de corriente continua, seguido de problemas combinados y un simulacro de examen.

**Al terminar podrás:**
- Convertir cualquier EDO de orden \(n\) en un sistema de \(n\) EDO de primer orden.
- Escribir sistemas lineales en forma de espacio de estados \(\dot{\mathbf{x}} = A\mathbf{x} + B u\).
- Resolver sistemas \(2 \times 2\) homogéneos usando autovalores y autovectores.
- Resolver con agilidad problemas de examen de límites, derivación, optimización, integración y EDO.
- Pasar directamente a [Circuitos Eléctricos I](/curso/circuitos-i/0).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), capítulo 8, secciones 8.1 y 8.2 (PDF 320–341), y el RLC de la sección 5.1 (PDF 208–209).

**Vienes de:** [Módulo 7: Ecuaciones diferenciales de primer y segundo orden](/curso/calculo/7).

## Aprende construyendo

### Tema 1: Convertir una EDO de orden n en un sistema de primer orden · Fundamentos · 30 min

#### Explicación

> 📖 Zill EDO 8.1 (PDF 320–322). Estudia el **Ejemplo 8.1.1** (sistema escrito en notación matricial); la reducción de una ED de orden n a un sistema está en el texto de la sección.

**Problema de apertura**
Tienes una EDO de 2.º orden \(\ddot{y} + 5\dot{y} + 6y = u\). ¿Cómo la reescribes como sistema matricial de 1.er orden para resolverla con autovalores?

Definimos **variables de estado** para las derivadas sucesivas: \(x_1 = y\) y \(x_2 = \dot{y}\). Entonces \(\dot{x}_1 = x_2\) y \(\dot{x}_2 = \ddot{y}\), que despejamos directamente de la EDO.

![Conversión de una EDO escalar de orden n en un sistema matricial de primer orden ẋ = Ax + Bu mediante variables de estado](/content/figures/math-editorial/calc-m8-edo-a-sistema-estados.svg)

#### Ejemplos

**Ejemplo resuelto 1.1: De EDO de 2.º orden a \(\dot{\mathbf{x}} = A\mathbf{x} + B u\)**
Convierte \(\ddot{y} + 5\dot{y} + 6y = u(t)\) a forma matricial.

**Solución paso a paso:** Con \(x_1 = y\) y \(x_2 = \dot{y}\), se tiene \(\dot{x}_1 = x_2\) y \(\dot{x}_2 = -6x_1 - 5x_2 + u\):

\[
\begin{pmatrix} \dot{x}_1 \\ \dot{x}_2 \end{pmatrix} = \begin{pmatrix} 0 & 1 \\ -6 & -5 \end{pmatrix} \begin{pmatrix} x_1 \\ x_2 \end{pmatrix} + \begin{pmatrix} 0 \\ 1 \end{pmatrix} u(t)
\]

#### Comprueba que funciona

```practica
id: ap-calculo-8-1
pregunta: Convierte \(\ddot y+4\dot y+7y=u\) al sistema \(\dot x=Ax+Bu\) con \(x_1=y\), \(x_2=\dot y\). ¿Cuánto vale el elemento \(a_{21}\) de \(A\)?
respuesta: -7
tolerancia: 1%
pista: Despeja \(\dot x_2=\ddot y\) en función de \(x_1\), \(x_2\) y \(u\).
solucion: \(\dot x_2=-7x_1-4x_2+u\), así que \(a_{21}=-7\).
paso: Despeja \(\dot x_2=\ddot y\) en función de \(x_1\), \(x_2\) y \(u\).
paso: \(\dot x_2=-7x_1-4x_2+u\), así que \(a_{21}=-7\).
```

### Tema 2: Solución con autovalores y autovectores (2×2) · Aplicación · 35 min

#### Explicación

> 📖 Zill EDO 8.2 (PDF 327–339). Estudia los **Ejemplos 8.2.1–8.2.2** (valores propios distintos), **8.2.3** (repetidos) y **8.2.6** (complejos). En Lay 5.7 tienes lo mismo desde el álgebra lineal.

**Fundamento teórico:** Un sistema acoplado \(\mathbf{x}' = A\mathbf{x}\) mezcla todas las variables entre sí. Encontrar los autovalores \(\lambda\) y autovectores \(\mathbf{v}\) de \(A\) equivale a encontrar las direcciones privilegiadas donde el sistema actúa como simples ecuaciones escalares desacopladas \(\mathbf{x}(t) = c_1 e^{\lambda_1 t}\mathbf{v}_1 + c_2 e^{\lambda_2 t}\mathbf{v}_2\).

Proponiendo \(\mathbf{x}(t) = \mathbf{v} e^{\lambda t}\) en \(\dot{\mathbf{x}} = A\mathbf{x}\) resulta \(\lambda \mathbf{v} e^{\lambda t} = A\mathbf{v} e^{\lambda t}\), es decir, \(A\mathbf{v} = \lambda\mathbf{v}\): ¡\(\lambda\) y \(\mathbf{v}\) son exactamente los **autovalores y autovectores** del [Capítulo 5 de Álgebra Lineal](/curso/algebra-lineal/5)! Por tanto:

![Solución de sistemas lineales 2×2 ẋ = Ax con autovalores y autovectores: nodo estable, punto silla y espiral estable](/content/figures/math-editorial/calc-m8-autovalores-plano-fase.svg)

#### Ejemplos

\[
\boxed{\,\mathbf{x}(t) = c_1 \mathbf{v}_1 e^{\lambda_1 t} + c_2 \mathbf{v}_2 e^{\lambda_2 t}\,}
\]

#### Comprueba que funciona

```practica
id: ap-calculo-8-2
pregunta: La matriz \(A=\begin{bmatrix}0&1\\-2&-3\end{bmatrix}\) tiene dos autovalores. ¿Cuál es el más negativo?
respuesta: -2
tolerancia: 1%
pista: Resuelve \(\det(\lambda I-A)=0\).
solucion: \(\lambda^2+3\lambda+2=0\) da \(\lambda=-1\) y \(\lambda=-2\).
paso: Resuelve \(\det(\lambda I-A)=0\).
paso: \(\lambda^2+3\lambda+2=0\) da \(\lambda=-1\) y \(\lambda=-2\).
```

## Taller 8: Un motor de corriente continua en variables de estado

> **Qué vas a resolver:** el modelo de un motor DC tiene dos ecuaciones diferenciales acopladas (una mecánica y una eléctrica). Vas a escribirlas como \(\dot{\mathbf{x}} = A\mathbf{x} + B\mathbf{u}\), calcular sus constantes de tiempo con autovalores, predecir la velocidad final y simular la respuesta. Es el ejemplo con que empiezan casi todos los cursos de Control.
> **Tiempo:** 75 min · **Probado con:** Python 3, NumPy y SciPy. Las salidas son reales.

### Paso 0. Las ecuaciones del motor

Con velocidad \(\omega\) y corriente \(i\):

\[
J\dot\omega = Ki - b\omega \quad(\text{mecánica}), \qquad L\dot i = V - Ri - K\omega \quad(\text{eléctrica})
\]

Datos: \(J = 0{,}01\), \(b = 0{,}1\), \(K = 0{,}01\), \(R = 1\ \Omega\), \(L = 0{,}5\ \text{H}\). El término \(K\omega\) es la fuerza contraelectromotriz: al girar, el motor genera una tensión que se opone a la de entrada.

### Paso 1. Forma matricial (a mano)

Despeja las derivadas:

\[
\begin{pmatrix} \dot\omega \\ \dot i \end{pmatrix} =
\underbrace{\begin{pmatrix} -b/J & K/J \\ -K/L & -R/L \end{pmatrix}}_{A}
\begin{pmatrix} \omega \\ i \end{pmatrix} +
\underbrace{\begin{pmatrix} 0 \\ 1/L \end{pmatrix}}_{B} V
= \begin{pmatrix} -10 & 1 \\ -0{,}02 & -2 \end{pmatrix}\begin{pmatrix} \omega \\ i \end{pmatrix} + \begin{pmatrix} 0 \\ 2 \end{pmatrix}V
\]

### Paso 2. Régimen permanente (a mano)

En estado estable las derivadas son cero. De la mecánica: \(Ki = b\omega\). De la eléctrica: \(V = Ri + K\omega\). Sustituyendo \(i = \frac{b\omega}{K}\):

\[
\omega(\infty) = \frac{KV}{bR + K^2} = \frac{0{,}01}{0{,}1 + 0{,}0001} \approx 0{,}0999\ \text{rad/s}
\]

### Paso 3. Autovalores y constantes de tiempo

Los autovalores de \(A\) (Álgebra Lineal, Capítulo 5) son las raíces de \(\lambda^2 + 12\lambda + 20{,}02 = 0\): \(\lambda \approx -10\) y \(\lambda \approx -2\). Constantes de tiempo \(\tau = -\frac{1}{\lambda}\): 0,1 s (mecánica rápida) y 0,5 s (eléctrica, la que domina). El motor tarda unos \(5\cdot 0{,}5 = 2{,}5\ \text{s}\) en llegar a su velocidad final.

### Paso 4. Simula y compara

**Archivo:** `taller8.py`

```python
import numpy as np
from scipy.integrate import solve_ivp

J, b, K, R, L = 0.01, 0.1, 0.01, 1.0, 0.5
A = np.array([[-b / J, K / J],
              [-K / L, -R / L]])
B = np.array([0.0, 1.0 / L])
print("1) A =\n", A)
lam = np.linalg.eigvals(A)
print("2) autovalores:", np.round(lam.real, 4), " -> constantes de tiempo:", np.round(-1 / lam.real, 4), "s")

V = 1.0
w_inf = K * V / (b * R + K**2)
print(f"3) velocidad final teórica ω(∞) = K·V/(bR + K²) = {w_inf:.5f} rad/s")
sol = solve_ivp(lambda t, x: A @ x + B * V, [0, 3], [0.0, 0.0], t_eval=[0.5, 1, 2, 3], rtol=1e-10)
for t, w, i in zip(sol.t, sol.y[0], sol.y[1]):
    print(f"   t = {t:.1f} s: ω = {w:.5f} rad/s   i = {i:.5f} A")
```

```bash
python3 taller8.py
```

**Salida real:**
```text
1) A =
 [[-10.     1.  ]
 [ -0.02  -2.  ]]
2) autovalores: [-9.9975 -2.0025]  -> constantes de tiempo: [0.1    0.4994] s
3) velocidad final teórica ω(∞) = K·V/(bR + K²) = 0.09990 rad/s
   t = 0.5 s: ω = 0.05417 rad/s   i = 0.63193 A
   t = 1.0 s: ω = 0.08304 rad/s   i = 0.86413 A
   t = 2.0 s: ω = 0.09762 rad/s   i = 0.98079 A
   t = 3.0 s: ω = 0.09959 rad/s   i = 0.99654 A
```

A los 3 s la velocidad ya es 0,0996, el 99,7 % del valor final que predijiste a mano. Las constantes de tiempo de los autovalores explican ese ritmo.

### Si algo falla

| Síntoma | Causa | Solución |
|---|---|---|
| \(A\) con signos positivos en la diagonal | Despejaste mal | Las pérdidas (\(b\), \(R\)) siempre frenan: diagonal negativa. |
| La velocidad crece sin límite | Algún autovalor positivo por error de signo | Revisa \(-K/L\): la contraelectromotriz se opone. |
| `ω(∞) = 0.1` exacto | Ignoraste \(K^2\) | Es pequeño pero existe: \(bR + K^2 = 0{,}1001\). |

### Retos para afianzar

1. Duplica la tensión (\(V = 2\)). ¿Cambian las constantes de tiempo? ¿Y la velocidad final? (Pista: el sistema es lineal).
2. Aumenta \(L\) a 5 H. ¿Qué autovalor se mueve y cómo cambia el tiempo de respuesta?
3. Comprueba con la prueba del Capítulo 4 de Álgebra Lineal que este sistema es **controlable** con la entrada \(V\).

<details>
<summary>Ver las respuestas</summary>

1. Las constantes de tiempo no cambian: dependen de \(A\), no de la entrada. La velocidad final sí se duplica, a 0,1998 rad/s.
2. El eléctrico: \(-\frac RL\) pasa de \(-2\) a \(-0{,}2\) (exacto, \(-0{,}202\)). Su constante de tiempo sube de 0,5 a 4,95 s, y el motor tarda unas 10 veces más. El mecánico sigue en \(-10\).
3. \(B = (0,\ 2)^T\) y \(AB = (2,\ -4)^T\). \(\det\begin{pmatrix}0&2\\2&-4\end{pmatrix} = -4\neq0\): **es controlable**.

</details>

## Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 1 · Básico)**

Escribe \(\ddot{y} + 3\dot{y} + 7y = 2u(t)\) en la forma \(\dot{\mathbf{x}} = A\mathbf{x} + B u\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(x_1 = y,\; x_2 = \dot{y}\):
\[A = \begin{pmatrix} 0 & 1 \\ -7 & -3 \end{pmatrix}, \qquad B = \begin{pmatrix} 0 \\ 2 \end{pmatrix}\]

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Resuelve \(\dot{\mathbf{x}} = \begin{pmatrix} -2 & 0 \\ 0 & -5 \end{pmatrix}\mathbf{x}\) con \(\mathbf{x}(0) = \begin{pmatrix} 3 \\ 4 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Las ecuaciones están desacopladas: \(\mathbf{x}(t) = \begin{pmatrix} 3e^{-2t} \\ 4e^{-5t} \end{pmatrix}\).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

Resuelve \(\dot{\mathbf{x}} = \begin{pmatrix} 0 & 1 \\ -6 & -5 \end{pmatrix}\mathbf{x}\) con \(\mathbf{x}(0) = \begin{pmatrix} 1 \\ 0 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Autovalores \(\lambda_1 = -2, \lambda_2 = -3\) y autovectores \(\mathbf{v}_1 = (1, -2)^T, \mathbf{v}_2 = (1, -3)^T\).\nDe \(c_1 + c_2 = 1\) y \(-2c_1 - 3c_2 = 0\): \(c_1 = 3,\; c_2 = -2\).
**Respuesta:** \(\mathbf{x(t) = 3\begin{pmatrix} 1 \\ -2 \end{pmatrix}e^{-2t} - 2\begin{pmatrix} 1 \\ -3 \end{pmatrix}e^{-3t}}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

Resuelve \(\dot{\mathbf{x}} = \begin{pmatrix} -2 & 1 \\ 1 & -2 \end{pmatrix}\mathbf{x}\) con \(\mathbf{x}(0) = \begin{pmatrix} 4 \\ 2 \end{pmatrix}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Autovalores \(\lambda_1 = -1\) (\(\mathbf{v}_1=(1,1)^T\)) y \(\lambda_2 = -3\) (\(\mathbf{v}_2=(1,-1)^T\)).
\(c_1 + c_2 = 4\) y \(c_1 - c_2 = 2 \implies c_1 = 3, c_2 = 1\). **Respuesta:** \(\mathbf{x(t) = 3(1,1)^T e^{-t} + (1,-1)^T e^{-3t}}\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

Convierte \(y''' + 6y'' + 11y' + 6y = u\) a forma matricial \(3\times 3\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Con \(x_1=y, x_2=y', x_3=y''\):
\[A = \begin{pmatrix} 0 & 1 & 0 \\ 0 & 0 & 1 \\ -6 & -11 & -6 \end{pmatrix}, \qquad B = \begin{pmatrix} 0 \\ 0 \\ 1 \end{pmatrix}\]

</details>

**Ejercicio 6 (Nivel 3 · Examen)**

¿Para qué valores de \(a\) es estable el sistema \(\dot{\mathbf{x}} = \begin{pmatrix} -1 & 2 \\ 0 & a \end{pmatrix}\mathbf{x}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Autovalores: \(-1\) y \(a\). Para que todas las exponenciales decrezcan a cero se requiere \(\mathbf{a < 0}\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice los autovalores de \(\begin{pmatrix} 0 & 1 \\ -6 & -5 \end{pmatrix}\) comparando con las raíces de \(r^2+5r+6=0\).

<details>
<summary>Comprobar predicción</summary>

\(\mathbf{-2}\) y \(\mathbf{-3}\).

</details>

**Detecta el error**

Un compañero convirtió \(\ddot{y} + 5\dot{y} + 6y = u\) a estados y puso \([+6,\ +5]\) en la segunda fila de \(A\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Al despejar, los términos cambian de lado y de signo: \(\ddot y = -6y-5\dot y+u\). La fila es \([-6,\ -5]\). Con signos positivos aparece un polo en \(+6\), y el modelo diría que el sistema explota.

</details>

### Problemas combinados de límites y derivadas

**Fundamento teórico:** En problemas integradores de análisis de curvas y optimización, primero determinas el dominio y asíntotas (límites), luego hallas puntos críticos donde \(f'(x)=0\) o no existe, y clasificas máximos, mínimos y concavidad mediante \(f'(x)\) y \(f''(x)\).

**Problema de apertura**
Integra todo lo aprendido en Cálculo en problemas combinados de nivel parcial antes de entrar a Circuitos.

**Ejercicio 7 (Examen · Límites)**

Calcula \(\lim_{x \to 0} \dfrac{\operatorname{sen}(6x)}{\tan(2x)}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\lim_{x\to 0}\frac{\operatorname{sen}(6x)}{6x}\cdot\frac{2x}{\operatorname{sen}(2x)}\cdot 3\cos(2x) = \mathbf{3}\).

</details>

**Ejercicio 8 (Examen · L'Hôpital)**

Calcula \(\lim_{x \to 0} \dfrac{e^{3x} - 1 - 3x}{x^2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** L'Hôpital dos veces: \(\lim_{x\to 0}\frac{3e^{3x}-3}{2x} = \lim_{x\to 0}\frac{9e^{3x}}{2} = \mathbf{\frac{9}{2}}\).

</details>

**Ejercicio 9 (Examen · Optimización)**

Para \(P(R) = \dfrac{100 R}{(R + 4)^2}\), halla el valor de \(R\) que maximiza \(P\) y su valor máximo.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(P'(R) = 0 \implies R = \mathbf{4\,\Omega}\), \(P_{\max} = \frac{400}{64} = \mathbf{6.25\,\text{W}}\).

</details>

**Ejercicio 10 (Examen · Linealización)**

Linealiza \(f(x, u) = \operatorname{sen}(x) + u^2\) alrededor de \((0, 1)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(f(0,1)=1,\; f_x(0,1)=\cos 0 = 1,\; f_u(0,1)=2(1)=2 \implies \mathbf{f(x, u) \approx 1 + x + 2(u - 1)}\).

</details>

### Problemas combinados de integración

**Fundamento teórico:** Antes de elegir una técnica de integración, clasifica la estructura del integrando: ¿simplificación algebraica directa?, ¿derivada interna visible (sustitución)?, ¿producto de funciones de familias distintas (partes)?, ¿radical cuadrático (sustitución trigonométrica)? o ¿función racional propia (fracciones parciales)?

**Ejercicio 11 (Examen · Por partes)**

Calcula \(\int_0^\infty t e^{-4t}\,dt\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Por la fórmula deducida en el capítulo 5 (convergencia de Laplace) (con \(s = 4\)): \(\frac{1}{4^2} = \mathbf{\frac{1}{16}}\).

</details>

**Ejercicio 12 (Examen · Fracciones parciales)**

Calcula \(\int \dfrac{4s + 10}{(s + 1)(s + 3)}\,ds\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Por cubrimiento: \(A = \frac{6}{2} = 3\), \(B = \frac{-2}{-2} = 1\). **Respuesta:** \(\mathbf{3\ln\lvert s+1\rvert + \ln\lvert s+3\rvert + C}\).

</details>

**Ejercicio 13 (Examen · Valor RMS)**

Una onda de periodo \(T = 4\,\text{ms}\) vale \(12\,\text{V}\) durante \(1\,\text{ms}\) y \(0\,\text{V}\) el resto. Halla \(V_{\text{rms}}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(V_{\text{rms}} = \sqrt{\frac{1}{4}\int_0^1 12^2\,dt} = \sqrt{\frac{144}{4}} = \mathbf{6\,\text{V}}\).

</details>

**Ejercicio 14 (Examen · Series)**

Usa la serie de \(e^x\) para verificar los tres primeros términos de \(e^{-0.2}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(1 - 0.2 + \frac{0.04}{2} = \mathbf{0.82}\) (valor real \(0.8187\)).

</details>

### Problemas combinados de ecuaciones diferenciales

**Fundamento teórico:** Al modelar sistemas físicos con EDO de 1.º y 2.º orden, recuerda separar tres etapas limpias: (1) plantear la ecuación según la ley física, (2) hallar la solución general \(y_h + y_p\) y (3) imponer las condiciones iniciales al final sobre la solución completa (nunca solo sobre \(y_h\)).

**Ejercicio 15 (Examen · EDO 1.er orden)**

Resuelve \(y' + 2y = 6e^{-t}\) con \(y(0) = 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(\mu = e^{2t}\): \((e^{2t}y)' = 6e^t \implies e^{2t}y = 6e^t + C\). Con \(y(0)=0\), \(C=-6\): \(\mathbf{y(t) = 6(e^{-t} - e^{-2t})}\).

</details>

**Ejercicio 16 (Examen · EDO 1.er orden)**

Un circuito cumple \(0.2 v' + v = 15\) con \(v(0) = 5\). Halla \(v(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(v(\infty)=15,\; \tau = 0.2 \implies \mathbf{v(t) = 15 - 10e^{-5t}}\).

</details>

**Ejercicio 17 (Examen · EDO 2.º orden)**

Resuelve \(y'' + 4y' + 13y = 26\) con \(y(0) = 0,\; y'(0) = 0\).

<details>
<summary>Ver solución paso a paso</summary>

\(y_p = 2\); raíces \(-2 \pm j3\). \(y(t) = 2 + e^{-2t}(A\cos 3t + B\operatorname{sen} 3t)\).
\(A = -2\); \(y'(0) = -2A + 3B = 0 \implies B = -4/3\).
**Respuesta:** \(\mathbf{y(t) = 2 - e^{-2t}(2\cos 3t + \frac{4}{3}\operatorname{sen} 3t)}\).

</details>

**Ejercicio 18 (Examen · Sistemas)**

Halla los autovalores del sistema asociado a \(\ddot{y} + 7\dot{y} + 10y = u\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(r^2 + 7r + 10 = (r+2)(r+5) = 0 \implies \mathbf{\lambda_1 = -2,\; \lambda_2 = -5}\).

</details>

### Simulacro de examen

**Ejercicio 19 (Simulacro · Punto 1)**

Calcula \(\lim_{x\to 0} \dfrac{1 - \cos x}{x\operatorname{sen} x}\).

<details>
<summary>Ver solución paso a paso</summary>

Multiplicando por \(1+\cos x\): \(\lim_{x\to 0}\frac{\operatorname{sen}^2 x}{x\operatorname{sen} x(1+\cos x)} = \lim_{x\to 0}\frac{\operatorname{sen} x}{x}\cdot\frac{1}{1+\cos x} = \mathbf{\frac{1}{2}}\).

</details>

**Ejercicio 20 (Simulacro · Punto 2)**

Halla \(y'\) en \(x^2 + xy + y^2 = 7\) en \((1, 2)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \(2x + y + xy' + 2yy' = 0 \implies 2 + 2 + y' + 4y' = 0 \implies \mathbf{y' = -\frac{4}{5}}\).

</details>

**Ejercicio 21 (Simulacro · Punto 3)**

Calcula el área encerrada entre \(y = 4 - x^2\) e \(y = x + 2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Cortes: \(4-x^2 = x+2 \implies x^2+x-2=0 \implies x=-2, 1\). \(A = \int_{-2}^1 (2 - x - x^2)\,dx = \mathbf{\frac{9}{2}}\).

</details>

**Ejercicio 22 (Simulacro · Punto 4)**

Resuelve \(y'' + 6y' + 9y = 0\) con \(y(0) = 1,\; y'(0) = 2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \((r+3)^2 = 0 \implies y(t) = (1 + C_2 t)e^{-3t}\). \(y'(0) = C_2 - 3 = 2 \implies C_2 = 5\). **Respuesta:** \(\mathbf{y(t) = (1 + 5t)e^{-3t}}\).

</details>

**Práctica guiada (predice antes de desplegar)**
Predice el orden de técnicas al ver una integral racional impropia.

<details>
<summary>Comprobar predicción</summary>

Fracciones parciales + límite cuando \(b \to \infty\).

</details>

**Detecta el error**

Un alumno halló el valor eficaz de \(v(t) = 10\operatorname{sen}(\omega t)\) promediando la onda en un periodo, y obtuvo \(0\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Saltó el primer paso. RMS se lee al revés: primero **cuadrado**, luego **promedio**, al final **raíz**. El cuadrado promedia \(\frac{10^2}{2} = 50\), y \(\sqrt{50} = 7{,}07\) V.

</details>

## Resumen de fórmulas

| Regla | Significado | Dónde se dedujo |
|---|---|---|
| \(\mathbf{x}(t) = \sum c_k \mathbf{v}_k e^{\lambda_k t}\) | Solución modal de \(\dot{\mathbf{x}} = A\mathbf{x}\) | Tema 2 |

## Bibliografía

- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.5 y Cap. 9.
- Stewart, J. *Cálculo de una variable*, Cengage.
- Zill, D. *Ecuaciones diferenciales*, Cengage.

## Problemas de tu libro

Resuélvelos en tu cuaderno **después** de los ejercicios propuestos. Los impares tienen la respuesta al final de cada libro.

| Sección del libro | Página PDF | Qué practicas | Te recomiendo | Respuestas (PDF) |
|---|---|---|---|---|
| Zill EDO 8.1 Teoría de sistemas lineales | 326 | 1–10 entre notación matricial y escalar · 11–16 comprobar soluciones | 1–15 impares | 415 |
| Zill EDO 8.2 Sistemas homogéneos | 340 | 1–14 valores propios distintos · 19–30 repetidos · 33–46 complejos | 1–13, 19–27 y 33–43 impares | 415 |
| Zill EDO 5.1 Modelos lineales (RLC) | 210 | 47–48 carga en el capacitor de un RLC | 47 | 409 |

## Autoevaluación del capítulo

Resuelve y comprueba tu respuesta al instante. Si fallas, la pista y la solución paso a paso te guían.

```practica
id: autoval
pregunta: La matriz \(A=\begin{pmatrix}0&1\\-2&-3\end{pmatrix}\) tiene un autovalor \(\lambda=-1\). ¿Cuál es el otro?
respuesta: -2
unidad: 
tolerancia: 0
pista: Resuelve \(\det(A-\lambda I)=\lambda^2+3\lambda+2=0\).
solucion: \((\lambda+1)(\lambda+2)=0\Rightarrow\lambda=-1,-2\).
paso: \((\lambda+1)(\lambda+2)=0\Rightarrow\lambda=-1,-2\).
paso: Resultado comprobado: -2.
```

```practica
id: sistema-orden
pregunta: Para convertir \(y''+3y'+2y=0\) en un sistema de primer orden se define \(x_1=y\) y \(x_2=y'\). ¿Cuántas ecuaciones de primer orden resultan?
respuesta: 2
unidad: 
tolerancia: 0
pista: Una por cada variable de estado.
solucion: \(x_1'=x_2\) y \(x_2'=-2x_1-3x_2\): 2 ecuaciones.
paso: \(x_1'=x_2\) y \(x_2'=-2x_1-3x_2\): 2 ecuaciones.
paso: Resultado comprobado: 2.
```
