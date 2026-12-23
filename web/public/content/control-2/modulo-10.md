# Módulo 10: Método algebraico y asignación polinomial (ecuación diofántica)

**Objetivo:** diseñar un controlador \(C(s) = B_c(s)/A_c(s)\) resolviendo la ecuación diofántica \(A(s)A_c(s) + B(s)B_c(s) = A_{\text{des}}(s)\) para fijar todos los polos de lazo cerrado.

**Vienes de:** [Módulo 9: Filtro de Kalman](/curso/control-2/9).

**Sigues con:** [Módulo 11: Proyecto integrador de control digital y moderno](/curso/control-2/11).

**Necesitas:** el [módulo 6](/curso/control-2/6) (ubicación de polos) y operar con polinomios ([Matemáticas Base](/curso/matematicas-base/2)).

**Al terminar podrás:**
- Plantear la ecuación diofántica para una planta \(B(s)/A(s)\).
- Igualar coeficientes con un polinomio deseado y despejar el controlador.
- Explicar la condición de coprimalidad.
- Reconocer por qué no se cancela un polo inestable con un cero.


**Diagrama del tema:**

```mermaid
flowchart LR
  R["r"] --> T["T(z)"]
  T --> SUM["suma +/-"]
  SUM --> INV["1/R(z)"]
  INV --> P["Planta B/A"]
  P --> Y["y"]
  Y --> S["S(z)"]
  S --> SUM
```

## Aprende construyendo

### Tema 1: La ecuación diofántica · Experto · 45 min

#### Marco teórico

Para una planta \(G(s) = B(s)/A(s)\) y un controlador \(C(s)=B_c(s)/A_c(s)\) en realimentación, el denominador de lazo cerrado es \(A(s)A_c(s) + B(s)B_c(s)\). Para colocar **todos** los polos donde se quiera, se iguala a un polinomio deseado \(A_{\text{des}}(s)\):

\[
\boxed{A(s)\,A_c(s) + B(s)\,B_c(s) = A_{\text{des}}(s)}
\]

Esta **ecuación diofántica** (o de Bézout) tiene solución siempre que \(A(s)\) y \(B(s)\) sean **coprimos** (sin raíces comunes). Se resuelve igualando coeficientes de cada potencia de \(s\).

#### Ejemplos

```pasos
titulo: Diseñar un controlador PI para \(G(s) = 1/(s+2)\) con polos deseados en \(-2 \pm 2j\)
paso: **Planta.** \(A(s) = s+2\), \(B(s) = 1\).
paso: **Elegir estructura del controlador.** PI: \(C(s) = \dfrac{k_p s + k_i}{s}\), es decir \(A_c = s\), \(B_c = k_p s + k_i\).
paso: **Polinomio deseado.** \((s+2)^2 + 2^2 = s^2 + 4s + 8\) (polos \(-2\pm 2j\)).
paso: **Diofántica.** \((s+2)\,s + 1\,(k_p s + k_i) = s^2 + (2+k_p)s + k_i\).
paso: **Igualar coeficientes.** \(2 + k_p = 4 \Rightarrow k_p = 2\); \(k_i = 8\).
paso: **Controlador.** \(C(s) = \dfrac{2s + 8}{s}\). ✓
```

### Tema 2: Coprimalidad y estabilidad interna · Experto · 40 min

#### Marco teórico

La solución existe solo si planta y controlador no comparten factores. Y hay una trampa: **nunca** cancelar un polo inestable de la planta con un cero del controlador. Aunque la transferencia entrada-salida \(Y/R\) parezca estable, el modo inestable queda **oculto** y diverge ante cualquier perturbación o ruido (inestabilidad interna).

#### Práctica guiada

¿Qué pasa si intentas cancelar un polo inestable de la planta con un cero del controlador?

<details>
<summary>Comprobar</summary>

El modo inestable desaparece de \(Y/R\) pero sigue vivo en las transferencias internas (desde perturbaciones o ruido hacia \(U\)): el sistema es **internamente inestable** y diverge ante cualquier perturbación.

</details>

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 3 · Integración)
Diseña un PI para \(G(s)=1/(s+1)\) con polos deseados en \(-3\pm j\).

<details>
<summary>Ver solución</summary>

- **Deseado:** \((s+3)^2 + 1 = s^2 + 6s + 10\).
- **Diofántica:** \((s+1)s + (k_p s + k_i) = s^2 + (1+k_p)s + k_i\).
- **Igualar:** \(1+k_p = 6 \Rightarrow k_p = 5\); \(k_i = 10\). Controlador \(C(s) = (5s+10)/s\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-diofantica
pregunta: Para ubicar los polos de una planta de orden 2 por el método polinomial, el polinomio característico deseado tiene grado...
respuesta: 2
unidad: 
tolerancia: 0
pista: El grado del característico iguala el orden del sistema (más el del controlador, si lo hay).
solucion: Grado 2 para la parte de la planta.
```
