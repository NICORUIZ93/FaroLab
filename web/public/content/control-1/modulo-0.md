# Módulo 0: Cómo estudiar Control 1

**Sigues con:** [Módulo 1: Ecuaciones diferenciales y función de transferencia](/curso/control-1/1).

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**. Los talleres traen además un programa corto de **Python** para comprobar tu cuenta: es opcional. Para usarlo, instala una sola vez las librerías con `python3 -m pip install numpy scipy matplotlib sympy`.

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** No re-enseña Laplace (`senales-sistemas` M5–M8), complejos (`matematicas-base` M7) ni álgebra matricial (`algebra-lineal`). Las evaluaciones y parciales van al final como anexos (M19–M20).

Este curso empieza en cero y termina en el nivel de Ogata: cada fórmula se deduce antes de usarse. Aquí tienes el mapa, el método de estudio y el plan para llegar al examen.

**Objetivo:** Trazar la ruta de modelado, análisis de estabilidad y diseño de controladores para un sistema físico dado su diagrama o ecuación.

#### Problema de apertura
Tienes un motor de corriente continua cuya velocidad cae cada vez que aplicas una carga mecánica. ¿Por qué medir solo la entrada no basta para mantener la velocidad constante, y qué bloque matemático necesitas construir antes de diseñar un compensador?

#### Marco teórico y modelo mental
Un sistema de control en lazo cerrado mide la salida real, la compara con la referencia deseada y calcula una acción correctiva para reducir el error y rechazar perturbaciones sin volverse inestable. Modelar en \(s\) permite ubicar polos y márgenes de estabilidad con precisión matemática antes de implementar el controlador.

**Diagrama del tema:**

```mermaid
flowchart LR
  M1["M1 EDO y G(s)"] --> M2["M2 Diagramas de bloques"]
  M2 --> M5["M5 Modelado fisico"]
  M5 --> M8["M8 Segundo orden"]
  M8 --> M11["M11 Routh"]
  M11 --> M13["M13 Lugar de raices"]
  M13 --> M14["M14 PID"]
  M14 --> M16["M16 Bode"]
  M16 --> M17["M17 Nyquist"]
  M17 --> M18["M18 Compensacion"]
```

### Repaso previo por enlace (Fuente Única de Verdad)
- **Números complejos y forma polar/Euler:** consulta `matematicas-base` (Módulo 7).
- **Transformada de Laplace e inversa por fracciones parciales:** consulta `senales-sistemas` (Módulos 5–8).
- **Espacio de estados, controlabilidad, LQR y control digital:** continúa después en `control-2`.

### Tema 1: El mapa del curso

#### Explicación

El curso está ordenado por dependencia matemática, no por capítulos del libro:

| Bloque | Módulos | Qué resuelves |
|---|---|---|
| Fundamentos y bloques | 1–3 | Ecuaciones diferenciales, \(G(s)\), álgebra de bloques y regla de Mason |
| Modelado físico | 4–6 | Circuitos/op-amps, sistemas mecánicos/térmicos/hidráulicos y linealización |
| Respuesta temporal y error | 7–10 | Primer y segundo orden, polos dominantes y error en estado estacionario |
| Estabilidad y diseño clásico | 11–15 | Routh-Hurwitz, plano \(s\), lugar de raíces, PID y compensadores |
| Respuesta en frecuencia | 16–18 | Diagramas de Bode, criterio de Nyquist y compensación en frecuencia |
| Evaluación | 19–20 | Parciales resueltos y simulacro de examen final |

*Nota:* El modelado en espacio de estados, observadores, LQR y control digital se desarrollan en [Control 2](/curso/control-2/4); los ejercicios de espacio de estados que aparecen en los anexos de examen (M19–M20) son opcionales como puente hacia ese curso.

#### Ejemplos

**Por qué este orden.** No se puede analizar estabilidad sin polos, ni calcular polos sin resolver \(s^2+bs+c=0\), ni obtener \(G(s)\) sin Laplace. Cada módulo usa solo lo anterior.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «El mapa del curso»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Cómo está armado cada módulo

#### Explicación

Cada tema sigue tres pasos:

1. **De dónde sale la fórmula.** Se parte de la ley física o de la definición matemática y se llega a la expresión. No se enuncia nada "por sabido".
2. **Ejemplo resuelto.** Un caso numérico completo, con unidades y comprobación.
3. **Ejercicios graduados.** Nivel 1 (mecánico), Nivel 2 (aplicación) y Nivel 3 (tipo parcial), con solución plegable.

**Cómo estudiar una fórmula.** No la memoricen: reprodúzcanla en papel desde el paso anterior. Después cambien un dato y predigan qué pasa antes de calcular. Si la predicción falla, el concepto aún no está claro.

#### Ejemplos

**Qué NO hacer.** Copiar la solución y decir "entiendo". El examen pide producir el desarrollo, no reconocerlo. Tapa la solución, resuelve, y solo entonces compara.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Cómo está armado cada módulo»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Plan de estudio y diagnóstico

#### Explicación

**Plan de seis semanas** (una hora diaria):

| Semana | Módulos | Meta |
|---|---|---|
| 1 | 1–3 | Obtener \(G(s)\), reducir bloques y aplicar la regla de Mason |
| 2 | 4–6 | Modelar circuitos, sistemas físicos y linealizar alrededor de un equilibrio |
| 3 | 7–10 | Leer \(\tau\), \(\zeta\), \(\omega_n\), \(M_p\), \(t_s\) y calcular error estacionario |
| 4 | 11–15 | Aplicar Routh-Hurwitz, lugar de raíces, PID y compensadores |
| 5 | 16–18 | Trazar Bode, evaluar Nyquist y compensar en frecuencia |
| 6 | 19–20 | Resolver parciales cronometrados y simulacro final |

**Los cuatro errores que más cuestan en el Parcial 1:**

- resolver un circuito en el tiempo en vez de usar impedancias en \(s\);
- olvidar el retardo \(e^{-Ts}\) al escribir la respuesta;
- confundir la constante de tiempo \(\tau\) con el tiempo de establecimiento;
- repetir "I elimina el error" sin demostrarlo con la función de transferencia.

#### Ejemplos

**La regla de oro del curso.** Toda respuesta numérica se comprueba con un caso límite: \(s=0\) (continua), \(t\to\infty\) (valor final), \(\omega\to0\) o \(\omega\to\infty\) (Bode). Si el límite no coincide, hay un error antes de seguir.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Plan de estudio y diagnóstico»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Entorno de trabajo (opcional)

#### Explicación

El curso se resuelve a mano. Para verificar resultados o trazar una respuesta puedes usar Python; no es obligatorio y ningún ejercicio depende de él.

| Sistema | Instalación |
|---|---|
| Windows 11/10 | `winget install -e --id Python.Python.3.12` |
| macOS | `brew install python` (o verifica con `python3 --version`) |
| Linux (Ubuntu/Debian) | `sudo apt update && sudo apt install -y python3 python3-pip` |

Librerías útiles: `python3 -m pip install numpy scipy control sympy matplotlib`. Si el comando falla por permisos, usa un entorno virtual (`python3 -m venv .venv`).

**Regla del curso.** La herramienta verifica, no sustituye el desarrollo. Si no puedes explicar el resultado sin mirar la pantalla, todavía no lo dominas.

**Ejercicio 1 (Nivel 1 · Básico)**

¿Por qué no se puede calcular la respuesta de un sistema antes de conocer su función de transferencia?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La dinámica de un sistema LTI está gobernada por los polos de su función de transferencia en lazo cerrado: la parte real \(-\sigma\) fija la rapidez de decaimiento (\(t_s \approx 4/\sigma\)) y la parte imaginaria \(\omega_d\) fija la oscilación. Todos los polos deben tener \(\operatorname{Re}(s) < 0\) para estabilidad.
- **Paso 1 · Planteamiento:** La función de transferencia contiene la dinámica del sistema (polos y ceros).
- **Paso 2 · Despeje y cálculo:** La salida es \(Y(s)=G(s)U(s)\): sin \(G(s)\) no hay relación entre entrada y salida.
- **Paso 3 · Despeje y cálculo:** Conocer solo la ganancia de continua no alcanza, porque no dice cómo llega el sistema a ese valor.
- **Comprobación:** Sin \(G(s)\) solo podrías estimar valores finales estáticos en casos simples, pero nunca la trayectoria temporal ni si el sistema oscila o es inestable.

</details>

**Ejercicio 2 (Nivel 2 · Aplicación)**

Un compañero memorizó \(M_p=e^{-\pi\zeta/\sqrt{1-\zeta^2}}\) pero no sabe qué es \(\zeta\). ¿Qué debería estudiar primero y por qué?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La fórmula de sobrepico \(M_p = e^{-\pi\zeta/\sqrt{1-\zeta^2}}\) solo aplica a la forma estándar de segundo orden \(\frac{\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}\) sin ceros finitos.
- **Paso 1 · Planteamiento:** Debe estudiar la forma estándar de segundo orden:
\[
\begin{aligned}
G(s) &= \frac{\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}
\end{aligned}
\]
- **Paso 2 · Interpretación:** \(\zeta\) es el factor de amortiguamiento y sale de comparar el denominador real con la forma estándar. Sin ese paso, la fórmula de \(M_p\) es un símbolo sin significado y no se puede aplicar a un denominador que no esté normalizado.
- **Comprobación:** Verifica que para \(0<\zeta<1\) los polos sean complejos conjugados en el semiplano izquierdo y \(0<M_p<1\).

</details>

#### Ejemplos

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), caps. 1–2; Nise, *Sistemas de control moderno*, cap. 1.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Entorno de trabajo (opcional)»:** revisa signos, unidades y cada paso algebraico.
