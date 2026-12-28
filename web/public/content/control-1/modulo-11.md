# Módulo 11: Estabilidad y criterio de Routh-Hurwitz

Vas a decidir si un lazo es estable sin calcular sus raíces, y a encontrar el rango de ganancia \(K\) que lo mantiene estable.

**Objetivo:** Aplicar el criterio de Routh-Hurwitz (incluidos los casos especiales de cero en primera columna y fila completa de ceros) para acotar ganancias estables.

#### Problema de apertura
Tienes un polinomio característico de grado 5 con una ganancia variable \(K\). No puedes factorizar raíces de grado 5 a mano, pero necesitas el rango exacto de \(K\) para que no haya polos en el semiplano derecho.

#### Marco teórico y modelo mental
Un sistema LTI es BIBO estable si todos los polos de su función de transferencia en lazo cerrado tienen parte real estrictamente negativa. El criterio de Routh-Hurwitz determina cuántas raíces hay en el semiplano derecho a partir de los cambios de signo en la primera columna de la tabla, sin necesidad de factorizar polinomios de grado alto.

**Vienes de:** [Módulo 10: Error en estado estacionario](/curso/control-1/10).

**Sigues con:** [Módulo 12: Plano s, estabilidad y zona de diseño](/curso/control-1/12).

**Diagrama del tema:**

```mermaid
flowchart TD
  D["Denominador de T(s)"] --> RA["Arreglo de Routh"]
  RA --> Q{"Cambios de signo en 1a columna?"}
  Q -->|No| EST["Estable"]
  Q -->|Si| INE["Inestable: n cambios = n polos en RHP"]
```

### Antes de empezar: el problema en palabras y los símbolos

Para saber si un sistema es estable basta saber si algún polo está a la derecha. Con grado 2 usas la fórmula cuadrática. Con grado 4 o con una ganancia desconocida, no hay fórmula cómoda. Routh es una tabla de sumas y productos que responde **cuántos** polos hay a la derecha, sin decir dónde están.

| Símbolo | Qué es |
|---|---|
| \(a_n,\dots,a_0\) | Coeficientes del denominador del lazo cerrado |
| Primera columna | La única que se mira al final |
| Cambio de signo | Cada uno es un polo inestable |
| \(\varepsilon\) | Un número positivo diminuto, para cuando sale un cero |

### Tema 1: Estabilidad BIBO y polos

#### Explicación

Un sistema es **BIBO estable** si toda entrada acotada produce una salida acotada. Para un sistema LTI con función de transferencia propia, eso equivale a que todos los polos estén en el semiplano izquierdo:

\[
\begin{aligned}
\operatorname{Re}(s_i)<0 \quad \forall i &\iff \text{BIBO estable}
\end{aligned}
\]

**Por qué.** Cada polo aporta \(e^{s_i t}=e^{\sigma_i t}e^{j\omega_i t}\). Si \(\sigma_i<0\), el término decae; si \(\sigma_i>0\), crece sin límite; si \(\sigma_i=0\), no decae (marginal).

#### Ejemplos

**Coeficientes positivos no bastan.** \(s^3+s^2+s+6\) tiene todos los coeficientes positivos y es inestable: se factoriza \((s+2)(s^2-s+3)\) y las dos raíces de \(s^2-s+3\) tienen parte real \(+0.5\). Hay que examinar las raíces o usar Routh.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Estabilidad BIBO y polos»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: El arreglo de Routh

#### Explicación

Para el polinomio

\[
\begin{aligned}
a_n s^n+a_{n-1}s^{n-1}+\cdots+a_0
\end{aligned}
\]

se construye la tabla:

\[
\begin{aligned}
s^n &: a_n \quad a_{n-2} \quad a_{n-4} \quad \cdots \\
s^{n-1} &: a_{n-1} \quad a_{n-3} \quad a_{n-5} \quad \cdots \\
s^{n-2} &: b_1 \quad b_2 \quad \cdots \\
s^{n-3} &: c_1 \quad c_2 \quad \cdots \\
\vdots & \\
s^0 &: a_0
\end{aligned}
\]

con

\[
\begin{aligned}
b_1 &= \frac{a_{n-1}a_{n-2}-a_n a_{n-3}}{a_{n-1}}, \qquad
b_2 = \frac{a_{n-1}a_{n-4}-a_n a_{n-5}}{a_{n-1}}
\end{aligned}
\]

**Criterio.** El número de raíces en el semiplano derecho es igual al número de cambios de signo en la primera columna. Estable si no hay ningún cambio.

#### Ejemplos

**Ejemplo resuelto.** \(s^3+4s^2+5s+2\):

\[
\begin{aligned}
s^3 &: 1 \quad 5 \\
s^2 &: 4 \quad 2 \\
s^1 &: \frac{4(5)-1(2)}{4}=4.5 \quad 0 \\
s^0 &: 2
\end{aligned}
\]

Primera columna: \(1,4,4.5,2\), todos positivos. **Estable.** De hecho \(s^3+4s^2+5s+2=(s+1)^2(s+2)\).

**Ejercicio 1 (Nivel 1 · Básico)**

Aplica Routh a \(s^3+3s^2+2s+1\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
s^3 &: 1 \quad 2 \\
s^2 &: 3 \quad 1 \\
s^1 &: \frac{6-1}{3}=1.667 \\
s^0 &: 1
\end{aligned}
\]

Sin cambios de signo: estable.
- **Comprobación:** Para grado 3 con coeficientes positivos \(a_3 s^3+a_2 s^2+a_1 s+a_0\), la estabilidad exige \(a_2 a_1 > a_3 a_0\); aquí \(3\cdot 2 = 6 > 1\cdot 1 = 1\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «El arreglo de Routh»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Casos especiales

#### Explicación

**Fila de ceros.** Si una fila se anula completa, hay raíces simétricas respecto al origen (sobre el eje \(j\omega\) o pares \(\pm\sigma\)). Se reemplaza la fila por la derivada del polinomio auxiliar de la fila anterior.

#### Ejemplos

**Ejemplo resuelto.** \(s^4+2s^3+3s^2+4s+2\):

\[
\begin{aligned}
s^4 &: 1 \quad 3 \quad 2 \\
s^3 &: 2 \quad 4 \quad 0 \\
s^2 &: 1 \quad 2 \\
s^1 &: 0 \quad 0
\end{aligned}
\]

Polinomio auxiliar de \(s^2\): \(s^2+2\). Su derivada: \(2s\). Se reemplaza la fila \(s^1\) por \(2\):

\[
\begin{aligned}
s^1 &: 2 \\
s^0 &: 2
\end{aligned}
\]

No hay cambios de signo, pero la fila de ceros delata raíces en \(\pm j\sqrt2\): el sistema es **marginal**, no asintóticamente estable. Factorizando: \((s^2+2)(s+1)^2\).

**Primer elemento cero.** Se sustituye por un \(\varepsilon>0\) pequeño y se toma el límite. Si el signo no cambia al pasar por \(\varepsilon\), no hay raíces en el semiplano derecho.

**Ejercicio 2 (Nivel 2 · Aplicación)**

¿Qué indica una fila completa de ceros?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La dinámica de un sistema LTI está gobernada por los polos de su función de transferencia en lazo cerrado: la parte real \(-\sigma\) fija la rapidez de decaimiento (\(t_s \approx 4/\sigma\)) y la parte imaginaria \(\omega_d\) fija la oscilación. Todos los polos deben tener \(\operatorname{Re}(s) < 0\) para estabilidad.
- **Paso 1 · Planteamiento:** Que existen raíces en el eje imaginario o pares simétricos \(\pm\sigma\).
- **Paso 2 · Despeje y cálculo:** El sistema no es asintóticamente estable; puede ser marginal o inestable.
- **Paso 3 · Despeje y cálculo:** Hay que examinar el polinomio auxiliar.
- **Comprobación:** En el ejemplo \(s^4+2s^3+3s^2+4s+2\), el polinomio auxiliar \(s^2+2=0\) dio directamente las raíces imaginarias \(s=\pm j\sqrt{2}\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Casos especiales»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Rango de K para estabilidad

#### Explicación

**Ejemplo resuelto.** Lazo con \(G(s)=\dfrac{K}{s(s+1)(s+5)}\), realimentación unitaria.

\[
\begin{aligned}
1+G &= 1+\frac{K}{s(s+1)(s+5)} = \frac{s^3+6s^2+5s+K}{s(s+1)(s+5)}
\end{aligned}
\]

Routh sobre \(s^3+6s^2+5s+K\):

\[
\begin{aligned}
s^3 &: 1 \quad 5 \\
s^2 &: 6 \quad K \\
s^1 &: \frac{30-K}{6} \\
s^0 &: K
\end{aligned}
\]

Condiciones: \(K>0\) y \(30-K>0\). Por tanto,

\[
\begin{aligned}
0<K<30
\end{aligned}
\]

En \(K=30\) el sistema es marginal (oscila); para \(K>30\), inestable.

**Ejercicio 3 (Nivel 2 · Aplicación)**

Halla el rango de \(K\) para \(s^3+2s^2+4s+K\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
s^3 &: 1 \quad 4 \\
s^2 &: 2 \quad K \\
s^1 &: \frac{8-K}{2} \\
s^0 &: K
\end{aligned}
\]

Estable si \(0<K<8\).
- **Comprobación:** En \(K=8\), el polinomio \(s^3+2s^2+4s+8=(s+2)(s^2+4)\) tiene polos en \(s=\pm j2\) (oscilación sostenida). \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 3 · Tipo Parcial)**

Un lazo tiene \(G(s)=\dfrac{K(s+1)}{s(s+2)(s+3)}\). Halla el rango de \(K\) para estabilidad.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Ecuación característica en lazo cerrado \(1+G(s)=0\) y criterio de Routh-Hurwitz sobre el polinomio resultante.
- **Mapa de la pregunta — TE PIDEN:** El rango de \(K\) que mantiene todas las raíces en el semiplano izquierdo.
\[
\begin{aligned}
1+G &= \frac{s(s+2)(s+3)+K(s+1)}{s(s+2)(s+3)} \\
&= \frac{s^3+5s^2+(6+K)s+K}{s(s+2)(s+3)}
\end{aligned}
\]

Routh:

\[
\begin{aligned}
s^3 &: 1 \quad 6+K \\
s^2 &: 5 \quad K \\
s^1 &: \frac{5(6+K)-K}{5}=\frac{30+4K}{5} \\
s^0 &: K
\end{aligned}
\]

Condiciones: \(K>0\) y \(30+4K>0\). El segundo se cumple para todo \(K>0\). Rango: \(K>0\). El cero en \(-1\) estabiliza el lazo para cualquier ganancia positiva.
- **Comprobación:** Probando \(K=10\): \(s^3+5s^2+16s+10\), donde \(5\cdot 16=80 > 10\), todos en el semiplano izquierdo. \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

¿Puede ser estable \(s^4+2s^3+3s^2+4s+5\)? Usa Routh.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Criterio de Routh-Hurwitz para un polinomio de cuarto grado: el número de cambios de signo en la primera columna es igual al número de raíces en el semiplano derecho.
- **Mapa de la pregunta — TE PIDEN:** Determinar si es estable y cuántas raíces hay en el semiplano derecho.
\[
\begin{aligned}
s^4 &: 1 \quad 3 \quad 5 \\
s^3 &: 2 \quad 4 \quad 0 \\
s^2 &: \frac{6-4}{2}=1 \quad 5 \\
s^1 &: \frac{4-10}{1}=-6 \\
s^0 &: 5
\end{aligned}
\]

La primera columna cambia de signo dos veces (\(1,2,1,-6,5\)): dos raíces en el semiplano derecho. **Inestable.**
- **Comprobación:** A pesar de tener todos los coeficientes positivos, aparece un término negativo (\(-6\)) en la fila \(s^1\), demostrando que coeficientes positivos es condición necesaria pero no suficiente para grado \(\ge 3\). \(\checkmark\)

</details>

#### Ejemplos

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 5; Nise, *Sistemas de control moderno*, Cap. 6.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Rango de K para estabilidad»:** revisa signos, unidades y cada paso algebraico.

## Taller 11: Hasta dónde puedes girar la perilla

> **Qué vas a resolver:** el rango de ganancia de \(G(s) = \frac{K}{s(s+2)(s+5)}\), a qué frecuencia oscila en el límite y qué tan cerca conviene trabajar.

### Paso 1. El polinomio

\(s(s+2)(s+5) + K = s^3+7s^2+10s+K\).

### Paso 2. La tabla

| Fila | | | De dónde sale |
|---|---|---|---|
| \(s^3\) | 1 | 10 | Coeficientes |
| \(s^2\) | 7 | \(K\) | Coeficientes |
| \(s^1\) | \(\frac{70-K}{7}\) | 0 | \(\frac{7\cdot10-1\cdot K}{7}\) |
| \(s^0\) | \(K\) | | Se baja |

Todo positivo si \(0 < K < 70\).

### Paso 3. En el límite

Con \(K=70\) la fila \(s^1\) es cero. La fila de arriba da \(7s^2+70 = 0\), o sea \(s = \pm j\sqrt{10}\): oscila a 3.16 rad/s, una vuelta cada 1.99 s.

### Paso 4. Un programa que hace la tabla

`taller11.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

def routh(coef):
    n = len(coef)
    T = np.zeros((n, (n + 1) // 2))
    T[0, : len(coef[0::2])], T[1, : len(coef[1::2])] = coef[0::2], coef[1::2]
    for i in range(2, n):
        if T[i - 1, 0] == 0:
            T[i - 1, 0] = 1e-9                     # el truco del épsilon
        for j in range(T.shape[1] - 1):
            T[i, j] = (T[i - 1, 0] * T[i - 2, j + 1] - T[i - 2, 0] * T[i - 1, j + 1]) / T[i - 1, 0]
    return T[:, 0]

t = np.linspace(0, 12, 3000)
for K in (15, 60, 80):
    P = [1, 7, 10, K]
    col = routh(P)
    cambios = int(np.sum(np.diff(np.sign(col)) != 0))
    derecha = int(np.sum(np.roots(P).real > 0))
    print(f"K = {K}: primera columna = {np.round(col, 2)}   cambios = {cambios}   polos a la derecha = {derecha}")
    plt.plot(t, step(lti([K], P), T=t)[1], label=f"K = {K}")
plt.ylim(-2, 4)
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m11-ganancia.png")
```

```bash
python3 taller11.py
```

```salida
K = 15: primera columna = [ 1.    7.    7.86 15.  ]   cambios = 0   polos a la derecha = 0
K = 60: primera columna = [ 1.    7.    1.43 60.  ]   cambios = 0   polos a la derecha = 0
K = 80: primera columna = [ 1.    7.   -1.43 80.  ]   cambios = 2   polos a la derecha = 2
```

![Con 15 llega tranquilo, con 60 oscila mucho y con 80 la oscilación crece](./figures/m11-ganancia.png)

Con \(K=60\) Routh dice «estable», y es verdad, pero tarda muchísimo en calmarse. Routh no mide calidad, solo si cae o no cae. Para la calidad hacen falta los módulos 12 y 16.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K < 10\) | Restaste sin multiplicar por 7 | El producto cruzado es \(7\cdot10 - 1\cdot K\). |
| Estable con \(K = -5\) | Miraste solo la fila \(s^1\) | La última fila pide \(K>0\). |
| Un polo inestable de más | Contaste signos negativos | Se cuentan **cambios** de signo: + − + son dos. |

## Autoevaluación interactiva

```practica
id: c1m11-routh
pregunta: Con Routh-Hurwitz, el sistema es estable si en la primera columna…
opciones:
- [x] todos los términos tienen el mismo signo (sin cambios)
- hay exactamente un cero
- el último término es negativo
- hay dos cambios de signo
pista: Los cambios de signo cuentan polos inestables.
solucion: Sin cambios de signo en la primera columna ⇒ todos los polos en el semiplano izquierdo.
paso: Sin cambios de signo en la primera columna ⇒ todos los polos en el semiplano izquierdo.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: c1m11-est
pregunta: \(s^2+3s+2\) tiene raíces \(-1\) y \(-2\). ¿Es estable?
opciones:
- [x] Sí, ambos polos están en el semiplano izquierdo
- No, hay un polo a la derecha
- Es marginalmente estable
- No se puede saber
pista: Mira el signo de las partes reales.
solucion: Partes reales negativas ⇒ estable.
paso: Partes reales negativas ⇒ estable.
paso: Verifica unidades y consistencia del resultado.
```
