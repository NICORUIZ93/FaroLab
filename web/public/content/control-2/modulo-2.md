# Módulo 2: Estabilidad en el plano z y criterio de Jury

**Objetivo:** interpretar la posición de los polos en el plano \(z\) (amortiguamiento y rapidez) y decidir la estabilidad de un sistema discreto con el criterio algebraico de Jury, sin calcular las raíces.

**Vienes de:** [Módulo 1: Muestreo, ZOH y G(z)](/curso/control-2/1).

**Sigues con:** [Módulo 3: Discretización (Euler, Tustin) y PID digital con anti-windup](/curso/control-2/3).

**Necesitas:** el [módulo 1](/curso/control-2/1) (plano z y mapeo \(z=e^{sT_s}\)) y resolver ecuaciones cuadráticas ([Matemáticas Base](/curso/matematicas-base/3)).

**Al terminar podrás:**
- Relacionar la posición de un polo discreto con su respuesta en el tiempo.
- Aplicar el criterio de Jury para grado 2 sin hallar las raíces.
- Distinguir un sistema estable de uno inestable por el signo de \(P(1)\), \(P(-1)\) y \(|a_0|\).
- Explicar por qué un polo real negativo oscila a la frecuencia de Nyquist.


**Diagrama del tema:**

```mermaid
flowchart TD
  P["Polos de G(z)"] --> Q{"Todos con |z| < 1 ?"}
  J["Criterio de Jury"] --> Q
  Q -->|Si| S["Sistema estable"]
  Q -->|No| U["Inestable o marginal"]
```

## Aprende construyendo

### Tema 1: Qué dice la posición de un polo discreto · Aplicación · 40 min

#### Marco teórico

La respuesta natural de un polo discreto real \(z = p\) es la secuencia \(y[k] = c\,p^{k}\). Según dónde esté \(p\):
- \(|p| < 1\): la secuencia **decae** a cero (estable). Más cerca de 0 → más rápido.
- \(|p| = 1\): **oscila o se mantiene** sin decaer (marginal).
- \(|p| > 1\): **crece** sin límite (inestable).
- \(p\) **real positivo**: decae (o crece) sin cambiar de signo.
- \(p\) **real negativo**: alterna de signo en cada muestra, es decir oscila a la **frecuencia de Nyquist**.
- \(p\) **complejo**: oscila con una frecuencia intermedia; el módulo \(|p|\) fija el amortiguamiento.

La condición de estabilidad discreta: **todos los polos con \(|z| < 1\)** (dentro del círculo unitario).

#### Práctica guiada

¿Qué ocurre en el tiempo si un polo discreto está en \(z = -0{,}8\)?

<details>
<summary>Comprobar</summary>

Oscila alternando signo cada muestra (frecuencia de Nyquist) mientras decae como \((-0{,}8)^{k}\): \(1,\ -0{,}8,\ 0{,}64,\ -0{,}512,\dots \to 0\). Como \(|-0{,}8|<1\), es estable.

</details>

### Tema 2: El criterio de Jury para grado 2 · Aplicación · 50 min

#### Marco teórico

El criterio de **Jury** decide la estabilidad de \(P(z)=a_2 z^2 + a_1 z + a_0\) (con \(a_2>0\)) **sin calcular las raíces**. Para grado 2, el sistema es estable si y solo si se cumplen las tres condiciones:

\[
\boxed{P(1) > 0 \qquad P(-1) > 0 \qquad |a_0| < a_2}
\]

Son el equivalente discreto del criterio de Routh del mundo continuo. La tercera condición dice que el producto de las raíces (\(a_0/a_2\)) tiene módulo menor que 1.

> **Error común:** aplicar Routh-Hurwitz directamente sobre un polinomio en \(z\). Routh es para el plano \(s\); en \(z\) se usa Jury (o primero la transformación bilineal y luego Routh).

#### Ejemplos

```pasos
titulo: ¿Es estable \(P(z) = z^2 - 1{,}2z + 0{,}35\)?
paso: **Coeficientes.** \(a_2 = 1\), \(a_1 = -1{,}2\), \(a_0 = 0{,}35\).
paso: **Condición \(P(1)>0\).** \(1 - 1{,}2 + 0{,}35 = 0{,}15 > 0\). ✓
paso: **Condición \(P(-1)>0\).** \(1 + 1{,}2 + 0{,}35 = 2{,}55 > 0\). ✓
paso: **Condición \(|a_0|<a_2\).** \(|0{,}35| < 1\). ✓
paso: **Conclusión.** Cumple las tres: **estable**. (Las raíces son \(0{,}5\) y \(0{,}7\), ambas dentro del círculo.)
```

```pasos
titulo: ¿Es estable \(P(z) = z^2 - 0{,}5z - 0{,}6\)?
paso: **Condición \(P(1)>0\).** \(1 - 0{,}5 - 0{,}6 = -0{,}1 < 0\). ✗
paso: **Conclusión.** Falla la primera condición: **inestable**, sin necesidad de seguir. (Una raíz es \(1{,}064 > 1\).)
```

#### Práctica guiada

Antes de calcular raíces, evalúa siempre \(P(1)\) y \(P(-1)\): si cualquiera sale \(\le 0\), ya sabes que no es estable.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Decide con Jury si \(P(z) = z^2 - 0{,}3z - 0{,}1\) es estable.

<details>
<summary>Ver solución</summary>

- \(P(1) = 1 - 0{,}3 - 0{,}1 = 0{,}6 > 0\) ✓
- \(P(-1) = 1 + 0{,}3 - 0{,}1 = 1{,}2 > 0\) ✓
- \(|a_0| = 0{,}1 < 1\) ✓
- **Estable.** (Raíces reales \(\approx 0{,}5\) y \(-0{,}2\), ambas con \(|z|<1\).) \(\checkmark\)

</details>

#### Ejercicio 2 (Nivel 2 · Aplicación)
Un polo discreto está en \(z = -0{,}8\). Escribe los primeros cuatro valores de su respuesta natural \((-0{,}8)^k\) y di si es estable.

<details>
<summary>Ver solución</summary>

\(1,\ -0{,}8,\ 0{,}64,\ -0{,}512\). Alterna de signo y la amplitud baja; como \(|-0{,}8|<1\), tiende a 0: **estable** (con oscilación a frecuencia de Nyquist). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-estable-z
pregunta: Un sistema discreto tiene un polo en \(z=0{,}5\). ¿Es estable? (1 = sí, 0 = no)
respuesta: 1
unidad: 
tolerancia: 0
pista: Estable si todos los polos están dentro del círculo unitario \(|z|<1\).
solucion: \(|0{,}5|<1\): estable.
```

```practica
id: c2-inestable-z
pregunta: Otro sistema tiene un polo en \(z=1{,}2\). ¿Es estable? (1 = sí, 0 = no)
respuesta: 0
unidad: 
tolerancia: 0
pista: \(|z|>1\) está fuera del círculo unitario.
solucion: \(|1{,}2|>1\): inestable.
```
