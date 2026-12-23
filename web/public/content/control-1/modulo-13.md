# Módulo 13: Lugar geométrico de las raíces

El lugar de las raíces muestra dónde se mueven los polos del lazo cerrado cuando cambia \(K\). Aquí deduces las dos condiciones que lo definen y las reglas para dibujarlo a mano.

**Objetivo:** Trazar las ramas del lugar geométrico de las raíces (asíntotas, puntos de ruptura, ángulos de salida y cruces por \(j\omega\)) y calcular ganancias de diseño.

#### Problema de apertura
Quieres ver cómo se mueven todos los polos del lazo cerrado al variar la ganancia proporcional \(K\) de \(0\) a \(\infty\), sin resolver ecuaciones de grado alto punto por punto.

#### Marco teórico y modelo mental
El lugar geométrico de las raíces (LGR) traza la trayectoria de los polos de lazo cerrado en el plano \(s\) cuando varía una ganancia \(K \ge 0\). Todo punto del lugar satisface simultáneamente la condición de ángulo \(\angle G_0(s) = (2k+1)180^\circ\) y la condición de magnitud \(K = 1/|G_0(s)|\).

**Vienes de:** [Módulo 12: Plano s, estabilidad y zona de diseño](/curso/control-1/12).

**Sigues con:** [Módulo 14: Acciones básicas de control: P, I, D](/curso/control-1/14).

**Diagrama del tema:**

```mermaid
flowchart LR
  POLOS["Polos de lazo abierto"] --> K0["K = 0: ramas salen de los polos"]
  K0 --> KINF["K -> infinito: ramas van a ceros y asintotas"]
  CEROS["Ceros de lazo abierto"] --> KINF
```

### Tema 1: Las dos condiciones

El lazo cerrado con \(G(s)=KG_0(s)\) y realimentación unitaria tiene polinomio característico

\[
\begin{aligned}
1+KG_0(s) &= 0 \implies KG_0(s)=-1
\end{aligned}
\]

Como \(-1=e^{j(2k+1)\pi}\), se separan módulo y ángulo:

\[
\begin{aligned}
|KG_0(s)| &= 1 \qquad \text{(condición de magnitud)} \\
\angle G_0(s) &= (2k+1)180^\circ \qquad \text{(condición de ángulo)}
\end{aligned}
\]

**La condición de ángulo define la forma** del lugar: todos los puntos \(s\) que cumplen el ángulo pertenecen al lugar, sin importar \(K\). **La condición de magnitud elige \(K\)** en cada punto:

\[
\begin{aligned}
K &= \frac{1}{|G_0(s)|}
\end{aligned}
\]

### Tema 2: Reglas de construcción

Para \(G_0=\dfrac{\prod(s+z_i)}{\prod(s+p_j)}\), con \(n\) polos y \(m\) ceros:

1. **Ramas.** Hay \(n\) ramas; empiezan en los polos (\(K=0\)) y terminan en los ceros o en infinito (\(K\to\infty\)).
2. **Eje real.** Pertenece al lugar si a la derecha del punto hay un número **impar** de polos y ceros.
3. **Asíntotas.** Hay \(n-m\) asíntotas con ángulos
\[
\begin{aligned}
\theta_k &= \frac{(2k+1)180^\circ}{n-m}
\end{aligned}
\]
y centro
\[
\begin{aligned}
\sigma_a &= \frac{\sum p_j-\sum z_i}{n-m}
\end{aligned}
\]
4. **Quiebre.** Donde dos ramas se separan del eje real: se resuelve \(\frac{dK}{ds}=0\) con \(K=-\frac{D(s)}{N(s)}\).
5. **Cruce del eje \(j\omega\).** Se sustituye \(s=j\omega\) o se usa Routh con \(K\) como parámetro.

**Por qué la regla del eje real.** Un punto del eje real tiene ángulo \(0^\circ\) o \(180^\circ\) respecto de cada polo o cero real. La suma alterna \(180^\circ\) por cada polo o cero a la derecha; para que el total sea \((2k+1)180^\circ\), el número a la derecha debe ser impar.

**Ejemplo resuelto 1.** \(G_0=\dfrac{1}{s(s+2)}\).

- Ramas: dos, desde \(0\) y \(-2\).
- Eje real: entre \(0\) y \(-2\) (a la derecha de un punto intermedio hay un polo, número impar).
- Quiebre: \(K=-s(s+2)=-s^2-2s\), \(dK/ds=-2s-2=0 \implies s=-1\), \(K=1\).
- Asíntotas: \(n-m=2\), ángulos \(90^\circ\) y \(270^\circ\); el lugar sale vertical desde \(-1\).

Para \(\zeta=0.5\), los polos son \(-1\pm j\sqrt3\). \(K=|s||s+2|=2\cdot2=4\).

**Ejemplo resuelto 2.** \(G_0=\dfrac{1}{s(s+1)(s+2)}\).

- Asíntotas: \(n-m=3\), ángulos \(60^\circ,180^\circ,300^\circ\); centro \((0-1-2)/3=-1\).
- Eje real: entre \(0\) y \(-1\), y a la izquierda de \(-2\).
- Quiebre: \(K=-s(s+1)(s+2)\), \(dK/ds=-(3s^2+6s+2)=0 \implies s=-0.423\) (válido) y \(-1.577\) (fuera del lugar).
- Cruce \(j\omega\): \(s^3+3s^2+2s+K=0\). Routh da \(K=6\); sustituyendo, \(\omega=\sqrt2\).

#### Ejercicio 1 (Nivel 1 · Básico)

¿Cuántas ramas y asíntotas tiene \(G_0=\dfrac{1}{(s+1)(s+3)(s+5)}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Tres polos, ningún cero: 3 ramas y 3 asíntotas, con ángulos \(60^\circ,180^\circ,300^\circ\) y centro \(( -1-3-5)/3=-3\).
- **Comprobación:** Hay \(n-m=3-0=3\) asíntotas simétricas respecto al eje real y \(\sigma_a = (-9)/3 = -3\). \(\checkmark\)

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

¿Qué parte del eje real pertenece al lugar de \(G_0=\dfrac{1}{s(s+2)}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** El segmento entre \(0\) y \(-2\). A la derecha de un punto de ese segmento hay un solo polo (número impar); fuera, hay dos o cero.
- **Comprobación:** Para \(s=-1\), \(\angle G_0(-1) = -\angle(-1) - \angle(1) = -180^\circ - 0^\circ = -180^\circ\) (cumple la condición de ángulo). \(\checkmark\)

</details>

#### Ejercicio 3 (Nivel 2 · Aplicación)

Halla el quiebre de \(G_0=\dfrac{1}{s(s+4)}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
K &= -s(s+4)=-s^2-4s \\
\frac{dK}{ds} &= -2s-4=0 \implies s=-2, \quad K=4
\end{aligned}
\]

Las ramas se separan en \(-2\) con \(K=4\).
- **Comprobación:** En \(K=4\), \(s^2+4s+4=(s+2)^2=0\) tiene raíz doble en \(s=-2\). \(\checkmark\)

</details>

#### Ejercicio 4 (Nivel 2 · Aplicación)

Para \(G_0=\dfrac{1}{s(s+1)(s+2)}\), halla \(K\) en el cruce del eje \(j\omega\) y la frecuencia de oscilación.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Cruce del lugar de las raíces con el eje imaginario mediante el criterio de Routh-Hurwitz y sustitución \(s=j\omega\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
s^3+3s^2+2s+K &= 0 \\
\text{Routh: } s^1&: \frac{6-K}{3} \implies K=6 \\
s=j\omega&: -j\omega^3-3\omega^2+2j\omega+6=0 \\
\text{parte real: } -3\omega^2+6=0 &\implies \omega=\sqrt2
\end{aligned}
\]
En \(K=6\) el lazo es marginal; por encima, inestable.
- **Comprobación:** Igualando la parte imaginaria \(-\omega^3+2\omega=0\) también resulta \(\omega=\sqrt{2}\), y \(|G_0(j\sqrt{2})| = \frac{1}{\sqrt{2}\sqrt{2+1}\sqrt{2+4}} = \frac{1}{6}\), dando \(K=6\). \(\checkmark\)

</details>

#### Ejercicio 5 (Nivel 3 · Tipo Parcial)

Dibuja el lugar de \(G_0=\dfrac{s+2}{s(s+1)}\) e indica si el sistema puede ser inestable para algún \(K>0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Reglas del lugar geométrico de las raíces (eje real, puntos de ruptura/reingreso con \(dK/ds=0\)) y verificación de estabilidad mediante Routh.
- **Mapa de la pregunta — TE DAN:** Dibuja el lugar de \(G_0=\dfrac{s+2}{s(s+1)}\) e indica si el sistema puede ser inestable para algún \(K>0\).
- **Mapa de la pregunta — TE PIDEN:** El trazado del lugar de las raíces y el análisis de estabilidad para \(K>0\).
Polos en \(0\) y \(-1\), cero en \(-2\). El eje real pertenece al lugar entre \(0\) y \(-1\), y a la izquierda de \(-2\) (allí hay tres elementos a la derecha: dos polos y un cero). Entre \(-1\) y \(-2\) no hay lugar, porque a la derecha quedan dos elementos (par).

Quiebres: con \(K=-\dfrac{s(s+1)}{s+2}\),

\[
\begin{aligned}
\frac{dK}{ds} &= -\frac{s^2+4s+2}{(s+2)^2}=0
\implies s=-2\pm\sqrt2
\end{aligned}
\]

Son \(s=-0.586\) (quiebre, \(K=0.172\)) y \(s=-3.414\) (reingreso, \(K=5.828\)). Las ramas salen de \(0\) y \(-1\), se separan hacia el plano complejo, vuelven al eje en \(-3.414\) y entonces una termina en el cero \(-2\) y la otra se va a \(-\infty\). Todo el lugar queda en \(\operatorname{Re}(s)<0\).

Verificación por Routh: el polinomio característico es \(s^2+(1+K)s+2K\). Para \(K>0\), todos los coeficientes son positivos: **estable para todo \(K>0\)**.
- **Comprobación:** El centro de la circunferencia del lugar está en el cero \(-2\) con radio \(\sqrt{2}\approx 1.414\); en \(K=1\), \(s^2+2s+2=0\) da polos en \(-1\pm j1\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 6; Nise, *Sistemas de control moderno*, Cap. 8.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: c1m13-ramas
pregunta: El lugar de las raíces tiene tantas ramas como polos en lazo abierto. Si hay 3 polos, ¿cuántas ramas?
respuesta: 3
pista: Una rama por polo.
solucion: 3 polos ⇒ 3 ramas.
```

```practica
id: c1m13-start
pregunta: ¿Dónde empiezan las ramas del lugar de las raíces (para \(K=0\))?
opciones:
- [x] En los polos de lazo abierto
- En los ceros
- En el origen
- En el infinito
pista: \(K=0\): las raíces son los polos.
solucion: Para \(K=0\) las raíces del lazo cerrado coinciden con los polos de lazo abierto.
```
