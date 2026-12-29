# Módulo 9: Estimación óptima y filtro de Kalman

**Objetivo:** fusionar un modelo dinámico con mediciones ruidosas mediante las covarianzas de proceso \(Q_k\) y de medición \(R_k\), el ciclo predicción-actualización y la ganancia de Kalman.

**Vienes de:** [Módulo 8: Control óptimo LQR](/curso/control-2/8).

**Sigues con:** [Módulo 10: Método algebraico y asignación polinomial (ecuación diofántica)](/curso/control-2/10).

**Necesitas:** el [módulo 7](/curso/control-2/7) (observadores) y nociones de media y varianza ([Matemáticas Base](/curso/matematicas-base/0)).

**Al terminar podrás:**
- Describir el ciclo de predicción y actualización del filtro.
- Interpretar la ganancia de Kalman como un balance entre modelo y sensor.
- Predecir el efecto de \(R_k\) grande o pequeño.
- Reconocer la estructura LQG (LQR + Kalman).

**Diagrama del tema:**

![Ciclo recursivo del filtro de Kalman: predicción de estado y covarianza seguida de corrección con ganancia K(k)](/content/figures/eng-editorial/c2-m9-ciclo-filtro-kalman.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

Tienes un termómetro que se equivoca y una idea de cómo cambia la temperatura, que tampoco es perfecta. El filtro de Kalman mezcla las dos según cuánto confíes en cada una, y **recalcula esa confianza** en cada medición. Al principio cree casi todo lo que dice el sensor; cuando ya ha visto bastante, se deja mover menos.

| Símbolo | Qué es |
|---|---|
| Varianza | Tamaño típico del error al cuadrado. Error de 2 °C → varianza 4 |
| \(\hat x\) | Lo que el filtro cree que vale la temperatura |
| \(P\) | Varianza de esa creencia: qué tan inseguro está |
| \(Q_k\) | Cuánta inseguridad se agrega en cada paso porque el modelo no es exacto |
| \(R_k\) | Varianza del ruido del sensor |
| \(K_k\) | Qué parte de la sorpresa se acepta, entre 0 y 1 |

### Tema 1: El ciclo predicción-actualización · Experto · 50 min

#### Explicación

**Marco teórico**

El **filtro de Kalman** es el observador óptimo cuando el ruido es gaussiano. Alterna dos fases en cada muestra:
- **Predicción:** propaga el estado y su incertidumbre (covarianza \(P\)) con el modelo, usando la covarianza del ruido de proceso \(Q_k\).
- **Actualización:** corrige con la medición, ponderando predicción y sensor mediante la **ganancia de Kalman** \(K_k\), que crece o decrece según la covarianza del ruido de medición \(R_k\).

En forma escalar, la ganancia es

\[
\boxed{K_k = \frac{P}{P + R_k}}
\]

![Ciclo predicción-actualización del filtro de Kalman y reducción de incertidumbre gaussiana al fusionar modelo y sensor](/content/figures/eng-editorial/c2-m9-kalman-ciclo.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: ¿En quién confía el filtro según \(R_k\)? (con \(P = 1\))
paso: **Sensor tan bueno como el modelo (\(R_k = 1\)).** \(K_k = 1/(1+1) = 0{,}5\): mitad y mitad.
paso: **Sensor muy ruidoso (\(R_k = 9\)).** \(K_k = 1/(1+9) = 0{,}1\): confía casi todo en la predicción del modelo.
paso: **Sensor muy preciso (\(R_k = 0{,}01\)).** \(K_k = 1/(1+0{,}01) \approx 0{,}99\): confía casi todo en la medición.
paso: **Conclusión.** \(R_k\) grande → \(K_k\) pequeño (fía del modelo); \(R_k\) pequeño → \(K_k\) cercano a 1 (fía del sensor).
```

**Práctica guiada**

Si el ruido de medición \(R_k\) es enorme comparado con \(Q_k\), ¿en quién confía más el filtro?

<details>
<summary>Comprobar</summary>

En la **predicción del modelo**: al crecer \(R_k\), \(K_k \to 0\), así que la medición ruidosa casi no corrige el estado estimado.

</details>

> **Error común:** fijar \(R_k = 0\). La ganancia queda en \(K_k = P/P = 1\) y el filtro copia el ruido del sensor; si además \(P\) llega a 0, el cálculo es \(0/0\).

### Tema 2: LQG = LQR + Kalman · Experto · 40 min

#### Explicación

En la práctica nunca mides todos los estados sin ruido. El control **LQG** combina dos piezas óptimas: un **filtro de Kalman** estima el vector de estado \(\hat{x}[k]\) minimizando la varianza del error ante ruido de proceso y sensor, y un regulador **LQR** calcula la acción de control \(u[k] = -K\hat{x}[k]\). Gracias al principio de separación, ambos diseños pueden hacerse de forma independiente.

**Marco teórico**

![Arquitectura completa LQG: planta con ruido de proceso y medición conectada a filtro de Kalman y regulador LQR](/content/figures/eng-editorial/c2-m9-arquitectura-lqg.svg)

#### Ejemplos

Juntar un **LQR** (control óptimo, módulo 8) con un **filtro de Kalman** (estimación óptima) da un controlador **LQG**. Por el **principio de separación estocástico**, el diseño de la ganancia de control \(K\) (con \(Q,R\)) y el de la ganancia del filtro \(K_k\) (con \(Q_k,R_k\)) se resuelven por **ecuaciones de Riccati independientes**: es el análogo óptimo del principio de separación del módulo 7.

#### Comprueba que funciona

```practica
id: ap-control-2-9-2
pregunta: En un LQG, el control sitúa polos en \(-2\) y \(-3\) y el filtro en \(-8\) y \(-9\). ¿Cuál es la suma de los cuatro polos de lazo cerrado?
respuesta: -22
tolerancia: 1%
pista: Por el principio de separación, los polos son la unión de ambos conjuntos.
solucion: \(-2-3-8-9=-22\).
paso: Por el principio de separación, los polos son la unión de ambos conjuntos.
paso: \(-2-3-8-9=-22\).
```

## Taller 9: Tres vueltas del filtro con lápiz

> **Qué vas a resolver:** un cuarto a temperatura casi constante y un termómetro con error de 2 °C. Haces tres vueltas completas del filtro a mano y después compruebas con 100 mediciones cuánto mejora.

### Paso 1. Las cinco cuentas de cada vuelta

1. Predecir el valor: \(\hat x^- = \hat x\) (la temperatura casi no cambia).
2. Predecir la inseguridad: \(P^- = P + Q_k\).
3. Ganancia: \(K_k = \frac{P^-}{P^- + R_k}\).
4. Corregir: \(\hat x = \hat x^- + K_k\,(z - \hat x^-)\), donde \(z\) es la medición.
5. Actualizar la inseguridad: \(P = (1-K_k)\,P^-\).

El signo \(^-\) quiere decir «antes de mirar el sensor».

### Paso 2. Tres vueltas a mano

Datos: \(Q_k = 0{,}01\), \(R_k = 4\). Empiezas sin saber casi nada: \(\hat x = 20\), \(P = 100\). Las mediciones son 25,3; 22,1 y 24,8.

| Medición | \(P^-\) | \(K_k\) | \(\hat x\) | \(P\) |
|---|---|---|---|---|
| 25,3 | 100,01 | 0,962 | \(20 + 0{,}962(25{,}3-20) = 25{,}10\) | 3,846 |
| 22,1 | 3,856 | 0,491 | \(25{,}10 + 0{,}491(22{,}1-25{,}10) = 23{,}63\) | 1,963 |
| 24,8 | 1,973 | 0,330 | \(23{,}63 + 0{,}330(24{,}8-23{,}63) = 24{,}01\) | 1,321 |

La ganancia baja de 0,96 a 0,49 y a 0,33: casi \(1, \frac12, \frac13\). Son los pesos con que se calcula un promedio que se va actualizando. Cuando el modelo es «no cambia», Kalman empieza siendo un promedio.

### Paso 3. Compruébalo con 100 mediciones

`taller9.py`

```python
import numpy as np
import matplotlib.pyplot as plt

def kalman(medidas, Q, R, x=20.0, P=100.0):
    vueltas = []
    for z in medidas:
        Pm = P + Q                      # predecir
        K = Pm / (Pm + R)               # cuánto creer
        x = x + K * (z - x)             # corregir
        P = (1 - K) * Pm
        vueltas.append((Pm, K, x, P))
    return vueltas

h = kalman([25.3, 22.1, 24.8], 0.01, 4.0)
for Pm, K, x, P in h:
    print(f"P- = {Pm:7.3f}   K = {K:.3f}   x = {x:.2f}   P = {P:.3f}")

azar = np.random.default_rng(3)
real = 24 + np.cumsum(0.1 * azar.standard_normal(100))      # deriva lenta: varianza 0,01 por paso
z = real + 2 * azar.standard_normal(100)
for nombre, Q in (("Q correcto (0,01)", 0.01), ("Q = 0", 0.0), ("Q = 10", 10.0)):
    est = np.array([v[2] for v in kalman(z, Q, 4.0)])
    print(f"{nombre:>18}: error típico = {np.sqrt(np.mean((est - real)[20:] ** 2)):.2f} °C")
    if Q == 0.01:
        plt.plot(est, label="Kalman")
print(f"{'solo el sensor':>18}: error típico = {np.sqrt(np.mean((z - real)[20:] ** 2)):.2f} °C")
plt.plot(z, ".", alpha=0.5, label="sensor")
plt.plot(real, "k--", label="real")
plt.xlabel("medición")
plt.ylabel("temperatura (°C)")
plt.legend()
plt.savefig("m9-kalman.png")
```

```bash
python3 taller9.py
```

```salida
P- = 100.010   K = 0.962   x = 25.10   P = 3.846
P- =   3.856   K = 0.491   x = 23.63   P = 1.963
P- =   1.973   K = 0.330   x = 24.01   P = 1.321
 Q correcto (0,01): error típico = 0.47 °C
             Q = 0: error típico = 0.49 °C
            Q = 10: error típico = 1.53 °C
    solo el sensor: error típico = 1.89 °C
```

![El filtro sigue la temperatura real mientras los puntos del sensor se dispersan alrededor](./figures/m9-kalman.png)

Con \(Q_k\) enorme el filtro no confía en el modelo y copia al sensor. Con \(Q_k = 0\) cree que nada cambia, y a la larga deja de escuchar. El valor correcto sale de saber cuánto varía de verdad lo que mides.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K_k = 0{,}980\) en la primera vuelta | Usaste el error (2) en lugar de la varianza (4) | \(R_k = 2^2 = 4\). |
| \(\hat x\) no se mueve | \(P\) quedó en 0 | Empieza con \(P\) grande y no uses \(Q_k = 0\) si la magnitud cambia. |
| \(P\) crece sin parar | Omitiste el paso 5 | Cada medición **reduce** la inseguridad: \(P = (1-K_k)P^-\). |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Aplicación)**
Con \(P=2\) y \(R_k=2\), halla \(K_k\) e interpreta.

<details>
<summary>Ver solución</summary>

\(K_k = 2/(2+2) = 0{,}5\): la incertidumbre del modelo y la del sensor son iguales, así que el filtro pondera ambos por igual. \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-kalman
pregunta: El filtro de Kalman combina el modelo y la medición. Si la medición es muy ruidosa, la ganancia de Kalman... (1 = baja y confía en el modelo, 0 = sube)
respuesta: 1
unidad: 
tolerancia: 0
pista: Con medición ruidosa conviene confiar más en la predicción del modelo.
solucion: La ganancia baja (1).
paso: La ganancia baja (1).
paso: Resultado comprobado: 1.
```
```practica
id: c2m9-sep
pregunta: ¿Qué afirma el principio de separación en el diseño LQG?
opciones:
- Que LQR y Kalman no pueden usarse juntos
- [x] Que los polos del regulador LQR y los del observador de Kalman se pueden diseñar por separado sin alterarse entre sí
- Que el sensor no introduce ruido
- Que solo aplica a sistemas de orden 1
pista: El polinomio característico del conjunto se factoriza en dos bloques independientes.
paso: En lazo cerrado, los autovalores totales son la unión de los de (A−BK) y los de (A−LC).
paso: Por eso se diseñan K (LQR) y L (Kalman) de forma independiente.
```
