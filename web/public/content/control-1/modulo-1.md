# Módulo 1: Ecuaciones diferenciales y función de transferencia

Vas a pasar de una ecuación diferencial a \(G(s)\), entender por qué \(G(s)\) no depende de la entrada, y resolver respuestas con y sin condiciones iniciales.

**Objetivo:** Deducir la función de transferencia \(G(s)=Y(s)/U(s)\) a partir de una ecuación diferencial lineal e identificar polos, ceros y ganancia DC.

#### Problema de apertura
Dos ingenieros modelan la misma suspensión automotriz con distintas condiciones iniciales: uno parte en reposo y otro con desplazamiento previo. ¿Por qué ambos obtienen exactamente la misma función de transferencia \(G(s)\)?

#### Marco teórico y modelo mental
Un sistema lineal e invariante en el tiempo (LTI) se modela en el dominio de Laplace mediante la razón \(G(s)=Y(s)/U(s)\) con condiciones iniciales nulas. Esta representación encapsula la dinámica interna (polos y ceros) independientemente de la señal de entrada aplicada.

**Vienes de:** [Módulo 0: Cómo estudiar Control 1](/curso/control-1/0).

**Sigues con:** [Módulo 2: Sistemas de control y diagramas de bloques](/curso/control-1/2).

**Diagrama del tema:**

```mermaid
flowchart LR
  EDO["Ecuacion diferencial"] --> L["Transformada de Laplace (c.i. = 0)"]
  L --> TF["G(s) = Y(s) / U(s)"]
  TF --> PZ["Polos y ceros"]
```

### Tema 1: Qué es la función de transferencia

**De la ecuación diferencial a \(G(s)\).** Un sistema lineal e invariante en el tiempo (LTI) se describe por una ecuación diferencial con coeficientes constantes:

\[
\begin{aligned}
a_n y^{(n)} + \cdots + a_1\dot y + a_0 y &= b_m u^{(m)} + \cdots + b_1\dot u + b_0 u
\end{aligned}
\]

Aplicando Laplace con **condiciones iniciales nulas** (el pasado no cuenta: solo estudiamos cómo responde el sistema a la entrada):

\[
\begin{aligned}
\left(a_n s^n + \cdots + a_1 s + a_0\right)Y(s) &= \left(b_m s^m + \cdots + b_1 s + b_0\right)U(s)
\end{aligned}
\]

Despejando la razón salida/entrada:

\[
\begin{aligned}
G(s) &= \frac{Y(s)}{U(s)} = \frac{b_m s^m + \cdots + b_1 s + b_0}{a_n s^n + \cdots + a_1 s + a_0}
\end{aligned}
\]

**Por qué \(G(s)\) no depende de la entrada.** Porque es el cociente entre la transformada de la salida y la de la entrada; la entrada se cancela. \(G(s)\) describe solo el sistema: su dinámica interna.

**Polos, ceros y ganancia de continua.**
- **Polos:** raíces del denominador (modos naturales del sistema).
- **Ceros:** raíces del numerador (frecuencias que bloquean la transmisión).
- **Ganancia de continua:** \(G(0)\) si no hay polo en el origen.

**Respuesta al impulso.** Si \(u(t)=\delta(t)\), \(U(s)=1\), entonces \(Y(s)=G(s)\). La antitransformada de \(G(s)\) es la respuesta al impulso \(g(t)\). Por eso \(G(s)\) y \(g(t)\) contienen la misma información.

**Ejemplo 1: obtener \(G(s)\).** Para \(5\dot y + y = 3u\):

\[
\begin{aligned}
(5s+1)Y(s) &= 3U(s) \implies G(s) = \frac{3}{5s+1} = \frac{0.6}{s+0.2}
\end{aligned}
\]

Polo en \(s=-0.2\) (estable), ganancia de continua \(G(0)=3\).

**Ejemplo 2: respuesta al escalón.** Para \(\dot y + 4y = 8\) con \(y(0)=0\) y \(u(t)=1\) (escalón unitario, \(U(s)=1/s\)):

\[
\begin{aligned}
(s+4)Y(s) &= \frac{8}{s} \implies Y(s) = \frac{8}{s(s+4)} = \frac{2}{s} - \frac{2}{s+4} \\
y(t) &= 2\left(1-e^{-4t}\right), \qquad t\ge0
\end{aligned}
\]

Valor final: \(y(\infty)=2\). Comprobación por el teorema del valor final: \(\lim_{s\to0}sY(s)=8/4=2\). \(\checkmark\)

**Ejemplo 3: con condiciones iniciales.** Para \(\dot y + 4y = 8\), \(y(0)=1\):

\[
\begin{aligned}
sY(s)-1 + 4Y(s) &= \frac{8}{s} \\
(s+4)Y(s) &= \frac{8}{s}+1 = \frac{8+s}{s} \\
Y(s) &= \frac{s+8}{s(s+4)} = \frac{2}{s} + \frac{-1}{s+4} \\
y(t) &= 2 - e^{-4t}
\end{aligned}
\]

La condición inicial agrega un término transitorio \(e^{-4t}\); el valor final sigue siendo 2.

#### Ejercicio 1 (Nivel 1 · Básico)

Obtén \(G(s)\) de \(5\dot y + y = 3u\) e identifica polo y ganancia de continua.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
5sY + Y &= 3U \implies (5s+1)Y = 3U \\
G(s) &= \frac{3}{5s+1} = \frac{0.6}{s+0.2} \\
\text{Polo: } &s=-0.2, \qquad G(0)=3
\end{aligned}
\]
- **Comprobación:** El polo \(s=-0.2\) está en el semiplano izquierdo (sistema estable) y \(G(0)=3\) coincide con \(y/u\) en régimen permanente (\(\dot y=0\)).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

Resuelve \(\dot y + 4y = 8\) con \(y(0)=0\) y entrada escalón unitario.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
(s+4)Y &= \frac{8}{s} \implies Y = \frac{8}{s(s+4)} = \frac{2}{s}-\frac{2}{s+4} \\
y(t) &= 2 - 2e^{-4t} = 2(1-e^{-4t})
\end{aligned}
\]
- **Comprobación:** En \(t=0\), \(y(0)=2-2=0\) \(\checkmark\); en \(t\to\infty\), \(y(\infty)=2\), que coincide con \(\lim_{s\to 0} sY(s)=8/4=2\).

</details>

#### Ejercicio 3 (Nivel 2 · Aplicación)

Halla \(G(s)\) y los polos de \(\ddot y + 6\dot y + 25y = 50u\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Transformada de Laplace con condiciones iniciales nulas (\(\mathcal{L}\{y^{(n)}\}=s^n Y(s)\)) y fórmula cuadrática para hallar las raíces del denominador.
- **Desarrollo paso a paso:**
\[
\begin{aligned}
(s^2+6s+25)Y &= 50U \implies G(s) = \frac{50}{s^2+6s+25} \\
s &= \frac{-6\pm\sqrt{36-100}}{2} = \frac{-6\pm j8}{2} = -3\pm j4
\end{aligned}
\]
Polos complejos conjugados: sistema estable (\(\operatorname{Re}(s)=-3<0\)) y subamortiguado.
- **Comprobación:** La suma de raíces es \(-3+j4-3-j4=-6\) (coincide con \(-b/a\)) y el producto es \((-3)^2+4^2=25\) (coincide con \(c/a\)).

</details>

#### Ejercicio 4 (Nivel 2 · Aplicación)

Para \(\dot y + 4y = 8\) con \(y(0)=1\), halla \(y(t)\) y verifica \(y(\infty)=2\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Propiedad de la derivada en Laplace con condición inicial no nula: \(\mathcal{L}\{\dot y\}=sY(s)-y(0)\), seguida de descomposición en fracciones parciales.
- **Desarrollo paso a paso:**
\[
\begin{aligned}
(s+4)Y - 1 &= \frac{8}{s} \implies Y = \frac{s+8}{s(s+4)} = \frac{2}{s}-\frac{1}{s+4} \\
y(t) &= 2 - e^{-4t} \\
y(0) &= 2-1=1 \;\checkmark, \qquad y(\infty)=2 \;\checkmark
\end{aligned}
\]
- **Comprobación:** Sustituyendo en la EDO original: \(\dot y + 4y = 4e^{-4t} + 4(2-e^{-4t}) = 8\) \(\checkmark\).

</details>

#### Ejercicio 5 (Nivel 3 · Tipo Parcial)

Un sistema tiene \(G(s)=\frac{10}{s^2+3s+2}\). Halla la respuesta al escalón unitario y su valor final.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Respuesta al escalón unitario \(Y(s)=G(s)\frac{1}{s}\), expansión en fracciones parciales mediante el método de residuos (Heaviside) y Teorema del Valor Final.
- **Mapa de la pregunta — TE DAN:** Un sistema tiene \(G(s)=\frac{10}{s^2+3s+2}\). Halla la respuesta al escalón unitario y su valor final.
- **Mapa de la pregunta — TE PIDEN:** La respuesta temporal \(y(t)\) y \(y(\infty)\).
\[
\begin{aligned}
Y(s) &= \frac{10}{s(s+1)(s+2)} = \frac{A}{s}+\frac{B}{s+1}+\frac{C}{s+2} \\
A &= \left.\frac{10}{(s+1)(s+2)}\right|_{s=0} = \frac{10}{2}=5 \\
B &= \left.\frac{10}{s(s+2)}\right|_{s=-1} = \frac{10}{(-1)(1)}=-10 \\
C &= \left.\frac{10}{s(s+1)}\right|_{s=-2} = \frac{10}{(-2)(-1)}=5 \\
y(t) &= 5 - 10e^{-t} + 5e^{-2t} \\
y(\infty) &= 5 \quad (\text{coincide con }G(0)=10/2=5)
\end{aligned}
\]
- **Comprobación:** En \(t=0\), \(y(0)=5-10+5=0\) y \(\dot y(0)=10-10=0\), coherente con un sistema de segundo orden sin ceros y condiciones iniciales nulas.

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 2; Nise, *Sistemas de control moderno*, Cap. 2.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: c1m1-dc
pregunta: Un sistema cumple \(\dot y + 3y = 6u\), con función de transferencia \(G(s)=\dfrac{6}{s+3}\). ¿Cuál es su ganancia en continua \(G(0)\)?
respuesta: 2
tolerancia: 2%
pista: La ganancia DC es \(G(0)\): sustituye \(s=0\).
solucion: \(G(0)=6/3=2\).
```

```practica
id: c1m1-polo
pregunta: ¿En qué valor de \(s\) está el polo de \(G(s)=\dfrac{6}{s+3}\)?
respuesta: -3
pista: El polo anula el denominador.
solucion: \(s+3=0 \Rightarrow s=-3\).
```
