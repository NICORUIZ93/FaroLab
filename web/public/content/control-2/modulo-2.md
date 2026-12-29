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

![Decisión de estabilidad discreta mediante el círculo unitario |z| < 1 y el criterio de Jury](/content/figures/eng-editorial/c2-m2-decision-estabilidad-z.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

En un sistema continuo, estable quiere decir «los polos están a la izquierda». En uno digital la regla cambia de forma: los polos deben quedar **dentro de un círculo de radio 1**. La razón es sencilla: cada muestra multiplica a la anterior por el polo. Si multiplicas muchas veces por 0,9, el resultado se apaga; si multiplicas por 1,1, crece sin parar.

| Símbolo | Qué es |
|---|---|
| \(p\) | Un polo discreto: el número por el que se multiplica en cada muestra |
| \(\lvert z\rvert\) | Distancia de \(z\) al origen; para \(z = a+jb\) es \(\sqrt{a^2+b^2}\) |
| \(P(z)\) | Polinomio característico: el denominador del lazo cerrado |
| \(a_2, a_1, a_0\) | Coeficientes de \(z^2\), de \(z\) y el término suelto |
| \(P(1),\ P(-1)\) | El polinomio evaluado en \(z=1\) y en \(z=-1\) |

### Tema 1: Qué dice la posición de un polo discreto · Aplicación · 40 min

#### Explicación

![Efecto de la ubicación de polos discretos en el plano z](/content/figures/eng-editorial/ctrl2-polos-z.svg)

Observa cómo cambia la respuesta al cruzar de real positivo a negativo, a complejos o fuera de `|z| = 1`.

**Marco teórico**

La respuesta natural de un polo discreto real \(z = p\) es la secuencia \(y[k] = c\,p^{k}\). Según dónde esté \(p\):
- \(|p| < 1\): la secuencia **decae** a cero (estable).

Más cerca de 0 → más rápido.
- \(|p| = 1\): **oscila o se mantiene** sin decaer (marginal).
- \(|p| > 1\): **crece** sin límite (inestable).
- \(p\) **real positivo**: decae (o crece) sin cambiar de signo.
- \(p\) **real negativo**: alterna de signo en cada muestra, es decir oscila a la **frecuencia de Nyquist**.
- \(p\) **complejo**: oscila con una frecuencia intermedia; el módulo \(|p|\) fija el amortiguamiento.

La condición de estabilidad discreta: **todos los polos con \(|z| < 1\)** (dentro del círculo unitario).

```animacion
polos-z-simulador
```


#### Ejemplos

**Ejemplo numérico (comparación de polos reales):**
Comparemos \(p_1 = 0{,}5\) frente a \(p_2 = -0{,}8\) con condición inicial \(y[0] = 1\):
- Para \(p_1 = 0{,}5\): \(y[k] = 1,\, 0{,}5,\, 0{,}25,\, 0{,}125\dots\) decae rápido sin oscilar.
- Para \(p_2 = -0{,}8\): \(y[k] = 1,\, -0{,}8,\, 0{,}64,\, -0{,}512\dots\) alterna signo en cada muestra (oscilación a la frecuencia de Nyquist) y tarda más en extinguirse.

#### Comprueba que funciona

**Práctica guiada**

¿Qué ocurre en el tiempo si un polo discreto está en \(z = -0{,}8\)?

<details>
<summary>Comprobar</summary>

Oscila alternando signo cada muestra (frecuencia de Nyquist) mientras decae como \((-0{,}8)^{k}\): \(1,\ -0{,}8,\ 0{,}64,\ -0{,}512,\dots \to 0\). Como \(|-0{,}8|<1\), es estable.

</details>

### Tema 2: El criterio de Jury para grado 2 · Aplicación · 50 min

#### Explicación

**Marco teórico**

El criterio de **Jury** decide la estabilidad de \(P(z)=a_2 z^2 + a_1 z + a_0\) (con \(a_2>0\)) **sin calcular las raíces**. Para grado 2, el sistema es estable si y solo si se cumplen las tres condiciones:

\[
\boxed{P(1) > 0 \qquad P(-1) > 0 \qquad |a_0| < a_2}
\]

Son el equivalente discreto del criterio de Routh del mundo continuo. La tercera condición dice que el producto de las raíces (\(a_0/a_2\)) tiene módulo menor que 1.

> **Error común:** aplicar Routh-Hurwitz directamente sobre un polinomio en \(z\). Routh es para el plano \(s\); en \(z\) se usa Jury (o primero la transformación bilineal y luego Routh).

![Triángulo de estabilidad de Jury en el plano (a1, a0) para polinomio cuadrático P(z) = z² + a1 z + a0](/content/figures/eng-editorial/c2-m2-triangulo-jury.svg)

#### Ejemplos

**Ejemplos**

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

**Práctica guiada**

Antes de calcular raíces, evalúa siempre \(P(1)\) y \(P(-1)\): si cualquiera sale \(\le 0\), ya sabes que no es estable.

#### Comprueba que funciona

```practica
id: ap-control-2-2-2
pregunta: En \(P(z)=z^2-0{,}5z+0{,}8\), ¿cuánto vale \(P(1)\), la primera condición de Jury?
respuesta: 1,3
tolerancia: 1%
pista: Sustituye \(z=1\).
solucion: \(1-0{,}5+0{,}8=1{,}3>0\): se cumple.
paso: Sustituye \(z=1\).
paso: \(1-0{,}5+0{,}8=1{,}3>0\): se cumple.
```

## Taller 2: ¿Cuánta ganancia aguanta un lazo digital?

> **Qué vas a resolver:** el motor del Taller 1 con un control proporcional. En papel continuo aguanta cualquier ganancia. Vas a demostrar que el lazo digital tiene un límite y a calcularlo. Después repites con el motor de posición, que es de segundo orden, usando Jury.

### Paso 1. El lazo continuo nunca se desestabiliza

Planta \(\frac{1}{s+2}\) con ganancia \(K\): el lazo cerrado tiene \(s + 2 + K = 0\), o sea \(s = -(2+K)\). Con \(K\) positiva siempre es negativo: estable con cualquier ganancia.

### Paso 2. El mismo lazo, digital

La planta es \(G(z) = \frac{0{,}0906}{z - 0{,}8187}\). El lazo cerrado cumple \(1 + K\,G(z) = 0\):

\[
z - 0{,}8187 + 0{,}0906K = 0 \;\Rightarrow\; z = 0{,}8187 - 0{,}0906K
\]

El polo **se mueve hacia la izquierda** al subir \(K\). Es estable mientras \(-1 < z < 1\). El borde que se alcanza es \(z=-1\):

\[
0{,}8187 - 0{,}0906K = -1 \;\Rightarrow\; K_{\max} = \frac{1{,}8187}{0{,}0906} = 20{,}07
\]

### Paso 3. El motor de posición, con Jury

La posición es la integral de la velocidad: \(G_p(s) = \frac{1}{s(s+2)}\). Con el procedimiento del Taller 1 y \(T_s = 0{,}1\) sale:

\[
G(z) = \frac{ 0{,}00468\,z + 0{,}00438 }{z^2 - 1{,}8187\,z + 0{,}8187 }
\]

El polinomio del lazo cerrado es denominador + \(K\cdot\)numerador:

\[
P(z) = z^2 + (0{,}00468K - 1{,}8187)\,z + (0{,}00438K + 0{,}8187)
\]

Aplica las tres condiciones de Jury:

- \(P(1) > 0\): \((0{,}00468 + 0{,}00438)K > 0\). Se cumple con cualquier \(K\) positiva.
- \(P(-1) > 0\): \(3{,}6375 - 0{,}00030K > 0\), o sea \(K < 12048\).
- \(\lvert a_0\rvert < 1\): \(0{,}00438K + 0{,}8187 < 1\), o sea \(K < 41{,}4\).

Manda la más exigente: \(K < 41{,}4\).

### Paso 4. Compruébalo

`taller2.py`

```python
import numpy as np
import matplotlib.pyplot as plt

a = np.exp(-0.2)
b = 0.5 * (1 - a)
Kmax = (1 + a) / b
print(f"velocidad: K máxima = {Kmax:.2f}")

for K in (2, 20, 21):
    y = [0.0]
    for k in range(30):
        y.append(a * y[-1] + b * K * (1 - y[-1]))    # u = K · (referencia - y)
    plt.plot(np.arange(31) * 0.1, y, "o-", ms=3, label=f"K = {K}, polo z = {a - b * K:.2f}")
    print(f"K = {K:2d}   polo = {a - b * K:+.3f}   última muestra = {y[-1]:.2f}")

# Posición: 1/(s(s+2)) con retenedor
Ts = 0.1
b1 = (2 * Ts - 1 + a) / 4
b0 = (1 - a - 2 * Ts * a) / 4
for K in (20, 40, 50):
    r = np.roots([1, b1 * K - (1 + a), b0 * K + a])
    print(f"posición, K = {K}: |z| = {abs(r[0]):.4f}  ->", "estable" if max(abs(r)) < 1 else "INESTABLE")
plt.ylim(-1, 3)
plt.xlabel("tiempo (s)")
plt.ylabel("velocidad")
plt.legend()
plt.savefig("m2-ganancia.png")
```

```bash
python3 taller2.py
```

```salida
velocidad: K máxima = 20.07
K =  2   polo = +0.637   última muestra = 0.50
K = 20   polo = -0.994   última muestra = 0.15
K = 21   polo = -1.085   última muestra = -9.52
posición, K = 20: |z| = 0.9520  -> estable
posición, K = 40: |z| = 0.9970  -> estable
posición, K = 50: |z| = 1.0187  -> INESTABLE
```

![Con K=2 sube suave, con K=20 oscila y con K=21 la oscilación crece](./figures/m2-ganancia.png)

La oscilación cambia de signo en **cada** muestra: es la firma de un polo real negativo. Si ves ese zigzag en un sistema tuyo, sospecha de la ganancia o de un muestreo lento.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K_{\max} = 2{,}00\) | Igualaste el polo a \(+1\) y cambiaste el signo | El polo baja al subir \(K\): el borde es \(z=-1\). |
| «Estable con cualquier \(K\)» | Usaste la regla \(\operatorname{Re} < 0\) en el plano \(z\) | En \(z\) se mira la distancia al origen, no el signo. |
| Límite \(K < 12048\) en posición | Te quedaste con la segunda condición | Hay que cumplir las tres: vale la más pequeña. |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Aplicación)**
Decide con Jury si \(P(z) = z^2 - 0{,}3z - 0{,}1\) es estable.

<details>
<summary>Ver solución</summary>

- \(P(1) = 1 - 0{,}3 - 0{,}1 = 0{,}6 > 0\) ✓
- \(P(-1) = 1 + 0{,}3 - 0{,}1 = 1{,}2 > 0\) ✓
- \(|a_0| = 0{,}1 < 1\) ✓
- **Estable.** (Raíces reales \(\approx 0{,}5\) y \(-0{,}2\), ambas con \(|z|<1\).) \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 2 · Aplicación)**
Un polo discreto está en \(z = -0{,}8\). Escribe los primeros cuatro valores de su respuesta natural \((-0{,}8)^k\) y di si es estable.

<details>
<summary>Ver solución</summary>

\(1,\ -0{,}8,\ 0{,}64,\ -0{,}512\). Alterna de signo y la amplitud baja; como \(|-0{,}8|<1\), tiende a 0: **estable** (con oscilación a frecuencia de Nyquist). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-estable-z
pregunta: Un sistema discreto tiene un polo en \(z=0{,}5\). ¿Es estable? (1 = sí, 0 = no)
respuesta: 1
unidad: 
tolerancia: 0
pista: Estable si todos los polos están dentro del círculo unitario \(|z|<1\).
solucion: \(|0{,}5|<1\): estable.
paso: \(|0{,}5|<1\): estable.
paso: Resultado comprobado: 1.
```

```practica
id: c2-inestable-z
pregunta: Otro sistema tiene un polo en \(z=1{,}2\). ¿Es estable? (1 = sí, 0 = no)
respuesta: 0
unidad: 
tolerancia: 0
pista: \(|z|>1\) está fuera del círculo unitario.
solucion: \(|1{,}2|>1\): inestable.
paso: \(|1{,}2|>1\): inestable.
paso: Resultado comprobado: 0.
```
