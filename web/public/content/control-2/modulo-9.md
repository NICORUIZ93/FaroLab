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

```mermaid
flowchart LR
  U["u(k)"] --> PRED["Prediccion: x(-), P(-)"]
  PRED --> CORR["Correccion con ganancia K(k)"]
  Z["medicion y(k)"] --> CORR
  CORR --> XH["x estimado (k)"]
  XH --> PRED
```

## Aprende construyendo

### Tema 1: El ciclo predicción-actualización · Experto · 50 min

#### Marco teórico

El **filtro de Kalman** es el observador óptimo cuando el ruido es gaussiano. Alterna dos fases en cada muestra:
- **Predicción:** propaga el estado y su incertidumbre (covarianza \(P\)) con el modelo, usando la covarianza del ruido de proceso \(Q_k\).
- **Actualización:** corrige con la medición, ponderando predicción y sensor mediante la **ganancia de Kalman** \(K_k\), que crece o decrece según la covarianza del ruido de medición \(R_k\).

En forma escalar, la ganancia es

\[
\boxed{K_k = \frac{P}{P + R_k}}
\]

#### Ejemplos

```pasos
titulo: ¿En quién confía el filtro según \(R_k\)? (con \(P = 1\))
paso: **Sensor tan bueno como el modelo (\(R_k = 1\)).** \(K_k = 1/(1+1) = 0{,}5\): mitad y mitad.
paso: **Sensor muy ruidoso (\(R_k = 9\)).** \(K_k = 1/(1+9) = 0{,}1\): confía casi todo en la predicción del modelo.
paso: **Sensor muy preciso (\(R_k = 0{,}01\)).** \(K_k = 1/(1+0{,}01) \approx 0{,}99\): confía casi todo en la medición.
paso: **Conclusión.** \(R_k\) grande → \(K_k\) pequeño (fía del modelo); \(R_k\) pequeño → \(K_k\) cercano a 1 (fía del sensor).
```

#### Práctica guiada

Si el ruido de medición \(R_k\) es enorme comparado con \(Q_k\), ¿en quién confía más el filtro?

<details>
<summary>Comprobar</summary>

En la **predicción del modelo**: al crecer \(R_k\), \(K_k \to 0\), así que la medición ruidosa casi no corrige el estado estimado.

</details>

> **Error común:** fijar \(R_k = 0\). Da división por cero o hace que el filtro siga ciegamente el ruido del sensor.

### Tema 2: LQG = LQR + Kalman · Experto · 40 min

#### Marco teórico

Juntar un **LQR** (control óptimo, módulo 8) con un **filtro de Kalman** (estimación óptima) da un controlador **LQG**. Por el **principio de separación estocástico**, el diseño de la ganancia de control \(K\) (con \(Q,R\)) y el de la ganancia del filtro \(K_k\) (con \(Q_k,R_k\)) se resuelven por **ecuaciones de Riccati independientes**: es el análogo óptimo del principio de separación del módulo 7.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Con \(P=2\) y \(R_k=2\), halla \(K_k\) e interpreta.

<details>
<summary>Ver solución</summary>

\(K_k = 2/(2+2) = 0{,}5\): la incertidumbre del modelo y la del sensor son iguales, así que el filtro pondera ambos por igual. \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-kalman
pregunta: El filtro de Kalman combina el modelo y la medición. Si la medición es muy ruidosa, la ganancia de Kalman... (1 = baja y confía en el modelo, 0 = sube)
respuesta: 1
unidad: 
tolerancia: 0
pista: Con medición ruidosa conviene confiar más en la predicción del modelo.
solucion: La ganancia baja (1).
```
