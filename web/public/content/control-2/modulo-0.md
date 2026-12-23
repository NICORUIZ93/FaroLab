# Módulo 0: Orientación y Puerta de Entrada (Control Digital y Moderno)

**Sigues con:** [Módulo 1: Muestreo, retención ZOH y función de transferencia discreta G(z)](/curso/control-2/1).


**Diagrama del tema:**

```mermaid
flowchart LR
  M1["M1 Muestreo y G(z)"] --> M2["M2 Estabilidad z y Jury"]
  M2 --> M3["M3 PID digital"]
  M3 --> M4["M4 Espacio de estados"]
  M4 --> M5["M5 Transicion e^(At)"]
  M5 --> M6["M6 Controlab. y Observab."]
  M6 --> M7["M7 Observadores"]
  M7 --> M8["M8 LQR"]
  M8 --> M9["M9 Kalman"]
  M9 --> M10["M10 Diofantica"]
  M10 --> M11["M11 Proyecto"]
```

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**: aquí no se programa. La guía de arriba te servirá en los cursos que sí usan código.


> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No re-enseña álgebra matricial (`algebra-lineal`) ni Bode/Nyquist continuo (`control-1`).

**Objetivo:** Módulo 0 de orientación, mapa de dependencias y test diagnóstico de 10 preguntas.

#### Problema de apertura
¿Por qué un PID continuo perfecto en papel oscila cuando lo corres en un microcontrolador a frecuencia de muestreo baja?

#### Marco teórico y modelo mental
Control 2 une el control en tiempo discreto (microcontroladores, plano \(z\)) con el control moderno en espacio de estados (LQR, observadores y Kalman).

### Tema 1: Orientación y Puerta de Entrada (Control Digital y Moderno) · Fundamentos · 0,5 h

Control 2 une el control en tiempo discreto (microcontroladores, plano \(z\)) con el control moderno en espacio de estados (LQR, observadores y Kalman).

#### Procedimiento y ejemplo resuelto paso a paso

Completa el diagnóstico de 10 preguntas sobre polos/ceros, margen de fase, Transformada Z, matrices y autovalores antes del Módulo 1.

#### Práctica guiada (predice antes de desplegar)
¿Cuál es la condición de estabilidad en el plano \(z\) frente al plano \(s\)?

<details>
<summary>Comprobar predicción</summary>

En el plano \(s\), \(\operatorname{Re}(s) < 0\); en el plano \(z\), los polos deben quedar **dentro del círculo unitario** \(|z| < 1\).

</details>

#### Detecta el error
Un ingeniero usa un modelo continuo sin retención ni periodo de muestreo para programar un lazo lento en MCU.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 2 · Aplicación)
Resuelve el caso planteado en *Práctica guiada* para **Orientación y Puerta de Entrada (Control Digital y Moderno)**.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Mapeo exponencial \(z = e^{sT_s}\) entre el plano \(s\) y el plano \(z\).
- **Desarrollo paso a paso:** En el plano \(s\), \(\operatorname{Re}(s) < 0\); al aplicar \(|z| = |e^{(\sigma+j\omega)T_s}| = e^{\sigma T_s}\), los polos estables (\(\sigma < 0\)) quedan **dentro del círculo unitario** \(|z| < 1\).
- **Comprobación:** Si \(\sigma = 0\), \(|z|=1\) (estabilidad marginal); si \(\sigma > 0\), \(|z|>1\) (inestable). \(\checkmark\)

</details>

