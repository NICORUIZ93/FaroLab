# Módulo 8: Control óptimo cuadrático (LQR)

**Objetivo:** plantear el costo cuadrático \(J = \int_0^\infty (\mathbf{x}^T Q\mathbf{x} + \mathbf{u}^T R\mathbf{u})\,dt\), entender la ecuación de Riccati y la ganancia óptima \(K = R^{-1}B^T P\), y el compromiso entre error y esfuerzo de control.

**Vienes de:** [Módulo 7: Observadores](/curso/control-2/7).

**Sigues con:** [Módulo 9: Estimación óptima y filtro de Kalman](/curso/control-2/9).

**Necesitas:** el [módulo 6](/curso/control-2/6) (realimentación de estados) y matrices definidas positivas ([Álgebra Lineal](/curso/algebra-lineal/0)).

**Al terminar podrás:**
- Interpretar las matrices de peso \(Q\) (error) y \(R\) (esfuerzo).
- Escribir la ganancia óptima \(K = R^{-1}B^T P\) con \(P\) de la ecuación de Riccati.
- Predecir el efecto de subir \(R\) o \(Q\).
- Enunciar las garantías de robustez del LQR.


**Diagrama del tema:**

```mermaid
flowchart LR
  P["Planta: x' = Ax + Bu"] --> X["x"]
  X --> K["u = -K x"]
  K --> P
  J["Costo J = integral (x'Qx + u'Ru) dt"] --> K
```

## Aprende construyendo

### Tema 1: El costo cuadrático y la ecuación de Riccati · Experto · 50 min

#### Marco teórico

En vez de adivinar polos a mano (módulo 6), el **LQR** elige la ganancia que minimiza un costo que equilibra dos cosas: que el estado llegue rápido a cero (penalizado por \(Q\)) y que no se gaste demasiado actuador (penalizado por \(R\)):

\[
J = \int_0^\infty \big(\mathbf{x}^T Q\,\mathbf{x} + \mathbf{u}^T R\,\mathbf{u}\big)\,dt .
\]

La solución es \(u = -K\mathbf{x}\) con

\[
\boxed{K = R^{-1}B^T P}
\]

donde \(P\) (simétrica, definida positiva) resuelve la **ecuación algebraica de Riccati**:

\[
A^T P + P A - P B R^{-1} B^T P + Q = 0 .
\]

\(Q\) debe ser semidefinida positiva y \(R\) definida positiva; si no, Riccati no converge.

#### Ejemplos

```pasos
titulo: LQR escalar para el integrador \(\dot{x} = u\) (A=0, B=1), con \(Q=1\)
paso: **Riccati escalar.** \(0 + 0 - P^2/R + 1 = 0 \Rightarrow P = \sqrt{R}\).
paso: **Ganancia.** \(K = P/R = 1/\sqrt{R}\).
paso: **Caso \(R=1\).** \(K = 1\); lazo cerrado \(\dot{x} = -x\) (rápido).
paso: **Caso \(R=4\) (actuador caro).** \(K = 0{,}5\); lazo cerrado \(\dot{x} = -0{,}5x\): más suave y lento.
paso: **Conclusión.** Subir \(R\) baja \(K\): control más suave y respuesta más lenta. ✓
```

#### Práctica guiada

Si aumentas \(R\) manteniendo \(Q\) fijo, ¿qué ocurre con la respuesta y la señal de control?

<details>
<summary>Comprobar</summary>

El LQR produce ganancias \(K\) menores: el actuador se mueve menos (control más suave) y la respuesta es algo más lenta. Subir \(Q\) hace lo contrario: respuesta más rápida a costa de más esfuerzo.

</details>

### Tema 2: Robustez del LQR · Experto · 40 min

#### Marco teórico

El LQR SISO tiene garantías clásicas de robustez: **margen de fase de al menos \(60^\circ\)** y **margen de ganancia infinito** hacia arriba (y hasta \(-6\,\text{dB}\) hacia abajo). Geométricamente, el Nyquist de \(K(sI-A)^{-1}B\) nunca entra en el círculo unitario centrado en \(-1\).

> **Error común:** elegir \(Q\) o \(R\) no definidas positivas; la ecuación de Riccati deja de tener solución estabilizante.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Para \(\dot{x}=u\), \(Q=1\), halla \(K\) con \(R=0{,}25\) e interpreta.

<details>
<summary>Ver solución</summary>

\(P=\sqrt{0{,}25}=0{,}5\); \(K = P/R = 0{,}5/0{,}25 = 2\). Lazo cerrado \(\dot{x}=-2x\): más rápido, porque penalizar poco el actuador (\(R\) pequeño) permite ganancias altas. \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-lqr-estable
pregunta: Si \((A,B)\) es controlable, el LQR da un lazo cerrado... (1 = siempre estable, 0 = puede ser inestable)
respuesta: 1
unidad: 
tolerancia: 0
pista: El LQR minimiza un costo cuadrático y garantiza estabilidad bajo controlabilidad.
solucion: Siempre estable (1).
```

```practica
id: c2-lqr-R
pregunta: En LQR, si aumentas el peso \(R\) (que penaliza el esfuerzo de control), el control se vuelve... (1 = más suave/pequeño, 0 = más agresivo)
respuesta: 1
unidad: 
tolerancia: 0
pista: Penalizar más el control lo encarece, así que el óptimo usa menos.
solucion: Más suave (1).
```
