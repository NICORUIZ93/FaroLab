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

![Lazo polinomial con controlador C(s)=Bc/Ac y planta G(s)=B/A para diseño por ecuación diofántica](/content/figures/eng-editorial/c2-m10-lazo-diofantica.svg)

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

En el módulo 6 colocaste los polos midiendo todos los estados. Aquí los colocas con **una sola medición** y un controlador escrito como cociente de polinomios. No hace falta un observador aparte: queda escondido dentro del controlador. La herramienta es igualar coeficientes, lo mismo que en fracciones parciales.

| Símbolo | Qué es |
|---|---|
| \(A(s), B(s)\) | Denominador y numerador de la **planta** (aquí no son matrices) |
| \(A_c(s), B_c(s)\) | Denominador y numerador del **controlador** |
| \(A_{\text{des}}(s)\) | Polinomio con los polos que quieres |
| Grado | La potencia más alta de \(s\) |
| Coprimos | Sin raíces en común |

### Tema 1: La ecuación diofántica · Experto · 45 min

#### Explicación

**Marco teórico**

Para una planta \(G(s) = B(s)/A(s)\) y un controlador \(C(s)=B_c(s)/A_c(s)\) en realimentación, el denominador de lazo cerrado es \(A(s)A_c(s) + B(s)B_c(s)\). Para colocar **todos** los polos donde se quiera, se iguala a un polinomio deseado \(A_{\text{des}}(s)\):

\[
\boxed{A(s)\,A_c(s) + B(s)\,B_c(s) = A_{\text{des}}(s)}
\]

Esta **ecuación diofántica** (o de Bézout) tiene solución siempre que \(A(s)\) y \(B(s)\) sean **coprimos** (sin raíces comunes). Se resuelve igualando coeficientes de cada potencia de \(s\).

![Diseño polinomial mediante la ecuación diofántica A(s)Ac(s) + B(s)Bc(s) = A_cl(s)](/content/figures/eng-editorial/c2-m10-ecuacion-diofantica.svg)

#### Ejemplos

**Ejemplos**

```pasos
titulo: Diseñar un controlador PI para \(G(s) = 1/(s+2)\) con polos deseados en \(-2 \pm 2j\)
paso: **Planta.** \(A(s) = s+2\), \(B(s) = 1\).
paso: **Elegir estructura del controlador.** PI: \(C(s) = \dfrac{k_p s + k_i}{s}\), es decir \(A_c = s\), \(B_c = k_p s + k_i\).
paso: **Polinomio deseado.** \((s+2)^2 + 2^2 = s^2 + 4s + 8\) (polos \(-2\pm 2j\)).
paso: **Diofántica.** \((s+2)\,s + 1\,(k_p s + k_i) = s^2 + (2+k_p)s + k_i\).
paso: **Igualar coeficientes.** \(2 + k_p = 4 \Rightarrow k_p = 2\); \(k_i = 8\).
paso: **Controlador.** \(C(s) = \dfrac{2s + 8}{s}\). ✓
```

#### Comprueba que funciona

```practica
id: ap-control-2-10-1
pregunta: Para \(G(s)=1/(s+2)\) con un PI, quieres los polos de lazo cerrado en \(-3\pm3j\). ¿Cuánto vale \(k_p\)?
respuesta: 4
tolerancia: 1%
pista: Iguala \(s^2+(2+k_p)s+k_i\) con el polinomio deseado.
solucion: El deseado es \(s^2+6s+18\), así que \(2+k_p=6\) y \(k_p=4\) (con \(k_i=18\)).
paso: Iguala \(s^2+(2+k_p)s+k_i\) con el polinomio deseado.
paso: El deseado es \(s^2+6s+18\), así que \(2+k_p=6\) y \(k_p=4\) (con \(k_i=18\)).
```

### Tema 2: Coprimalidad y estabilidad interna · Experto · 40 min

#### Explicación

**Marco teórico**

La solución existe solo si el numerador \(B(s)\) y el denominador \(A(s)\) de la planta no comparten factores. Y hay una trampa: **nunca** cancelar un polo inestable de la planta con un cero del controlador. Aunque la transferencia entrada-salida \(Y/R\) parezca estable, el modo inestable queda **oculto** y diverge ante cualquier perturbación o ruido (inestabilidad interna).

![Peligro de cancelar un polo inestable en el semiplano derecho: entrada-salida parece estable pero señal interna diverge](/content/figures/eng-editorial/c2-m10-cancelacion-inestable.svg)

#### Ejemplos

**Ejemplo numérico (cancelación peligrosa en RHP):**
Si la planta es \(G(s) = \frac{1}{s - 2}\) (polo inestable en \(s = +2\)) y un controlador incluye el cero \((s - 2)\):
- Aunque \((s - 2)\) se simplifique en \(G(s)C(s)\), la transferencia desde una perturbación a la entrada de la planta conserva el polo en \(s = +2\) y la señal interna crece como \(e^{2t}\).

#### Comprueba que funciona

**Práctica guiada**

¿Qué pasa si intentas cancelar un polo inestable de la planta con un cero del controlador?

<details>
<summary>Comprobar</summary>

El modo inestable desaparece de \(Y/R\) pero sigue vivo en las transferencias internas (desde perturbaciones o ruido hacia \(U\)): el sistema es **internamente inestable** y diverge ante cualquier perturbación.

</details>

### Tema 3: Control difuso · Experto · 45 min

#### Explicación

**Para qué sirve:** convertir la experiencia de un operario («si está muy caliente, baja bastante») en un controlador, sin modelo matemático.

**Pasos.**

1. **Difuminar:** cuánto pertenece la medida a cada etiqueta, de 0 a 1.
2. **Reglas:** «si el error es pequeño, potencia baja».
3. **Concretar:** promediar las salidas según esos pesos.

![Flujo de un controlador difuso: difuminar con funciones de pertenencia, base de reglas Si-Entonces y desdifuminar](/content/figures/eng-editorial/c2-m10-control-difuso.svg)

#### Ejemplos

**Ejemplo resuelto** (tipo Sugeno). El error es 3 °C. «Pequeño» baja de 1 en 0 °C a 0 en 10 °C, y «grande» sube de 0 a 1.

1. Pertenencias: pequeño 0,7 y grande 0,3.
2. Reglas: pequeño → 20 %, grande → 80 %.
3. Salida: \((0{,}7\cdot 20 + 0{,}3\cdot 80)/(0{,}7 + 0{,}3) = 38\%\).

**Cuándo usarlo.** Cuando no hay un buen modelo pero sí reglas claras. No trae garantía de estabilidad por sí solo.

> **Error común:** crear demasiadas reglas que nadie puede revisar.

#### Comprueba que funciona

Con un error de 5 °C, ¿qué salida da?

<details>
<summary>Ver solución</summary>

Pertenencias 0,5 y 0,5: \(50\%\).

</details>

## Taller 10: Colocar tres polos con un controlador de primer orden

> **Qué vas a resolver:** el motor de posición \(\frac{1}{s(s+2)}\) con polos en \(-2\pm 2j\) y \(-4\). Decides de qué grado debe ser el controlador, resuelves la diofántica y descubres por qué la respuesta se pasa más de lo esperado.

### Paso 1. ¿De qué grado?

La planta tiene grado \(n = 2\). Un controlador de grado \(n-1 = 1\) alcanza: \(C(s) = \frac{b_1s + b_0}{s + a_0}\). Tiene **tres** incógnitas, y el lazo cerrado tiene grado \(2+1 = 3\), o sea **tres** coeficientes libres. Las cuentas cuadran.

### Paso 2. El polinomio deseado

- \(-2\pm2j\): \((s+2)^2 + 2^2 = s^2+4s+8\).
- Por \((s+4)\): \(s^3 + 4s^2 + 8s + 4s^2 + 16s + 32 = s^3 + 8s^2 + 24s + 32\).

### Paso 3. Igualar coeficientes

\[
(s^2+2s)(s+a_0) + (b_1s+b_0) = s^3 + (a_0+2)s^2 + (2a_0+b_1)s + b_0
\]

| Potencia | Igualdad | Resultado |
|---|---|---|
| \(s^2\) | \(a_0 + 2 = 8\) | \(a_0 = 6\) |
| \(s^1\) | \(2a_0 + b_1 = 24\) | \(b_1 = 12\) |
| \(s^0\) | \(b_0 = 32\) | \(b_0 = 32\) |

\(C(s) = \frac{12s+32}{s+6}\). Tiene el cero en \(-2{,}67\) y el polo en \(-6\): es un compensador de adelanto, el mismo de Control 1, pero aquí salió de una cuenta y no de tanteo.

### Paso 4. El cero que nadie pidió

La respuesta a la referencia es \(\frac{Y}{R} = \frac{B\,B_c}{A_{\text{des}}} = \frac{12s+32}{s^3+8s^2+24s+32}\). Los polos son los que pediste, pero apareció un cero en \(-2{,}67\). Un cero cercano aumenta el sobrepico. Se arregla pasando la referencia por un prefiltro \(F(s) = \frac{32}{12s+32}\), que lo cancela. Se puede cancelar sin peligro porque es un cero estable.

### Paso 5. Compruébalo

`taller10.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

# Incógnitas a0, b1, b0: una fila por cada potencia de s
M = np.array([[1, 0, 0], [2, 1, 0], [0, 0, 1]], float)
a0, b1, b0 = np.linalg.solve(M, [8 - 2, 24, 32])
print(f"C(s) = ({b1:.0f}s + {b0:.0f}) / (s + {a0:.0f})")

lazo = np.polyadd(np.polymul([1, 2, 0], [1, a0]), [b1, b0])
print("lazo cerrado:", lazo, " polos:", np.round(np.roots(lazo), 3))

t = np.linspace(0, 4, 800)
for nombre, num in (("directo", [b1, b0]), ("con prefiltro", [b0])):
    _, y = step(lti(num, lazo), T=t)
    print(f"{nombre:>13}: valor final = {y[-1]:.3f}   sobrepico = {100 * (y.max() - 1):.1f} %")
    plt.plot(t, y, label=nombre)
plt.xlabel("tiempo (s)")
plt.ylabel("posición")
plt.legend()
plt.savefig("m10-diofantica.png")
```

```bash
python3 taller10.py
```

```salida
C(s) = (12s + 32) / (s + 6)
lazo cerrado: [ 1.  8. 24. 32.]  polos: [-4.+0.j -2.+2.j -2.-2.j]
      directo: valor final = 1.000   sobrepico = 7.9 %
con prefiltro: valor final = 0.999   sobrepico = 2.7 %
```

![Con los mismos polos, el cero del controlador produce más sobrepico; el prefiltro lo reduce](./figures/m10-diofantica.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(a_0 = 8\) | Olvidaste el 2 de la planta | El coeficiente de \(s^2\) es \(a_0 + 2\). |
| \(b_1 = 24\) | No restaste \(2a_0\) | \(b_1 = 24 - 12 = 12\). |
| Sobran ecuaciones | Controlador de grado 0 (solo una ganancia) | Con una ganancia no se colocan tres polos: sube a grado \(n-1\). |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 3 · Integración)**
Diseña un PI para \(G(s)=1/(s+1)\) con polos deseados en \(-3\pm j\).

<details>
<summary>Ver solución</summary>

- **Deseado:** \((s+3)^2 + 1 = s^2 + 6s + 10\).
- **Diofántica:** \((s+1)s + (k_p s + k_i) = s^2 + (1+k_p)s + k_i\).
- **Igualar:** \(1+k_p = 6 \Rightarrow k_p = 5\); \(k_i = 10\). Controlador \(C(s) = (5s+10)/s\). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-diofantica
pregunta: Con una planta de orden 2 y un controlador propio de grado 1 (como en el Taller 10), ¿qué grado tiene el polinomio característico de lazo cerrado?
respuesta: 3
unidad: 
tolerancia: 0
pista: El lazo cerrado es A(s)Ac(s) + B(s)Bc(s): suma el grado de la planta y el grado del controlador.
solucion: Grado 2 + grado 1 = grado 3 (tres polos y tres coeficientes libres que fijan el controlador).
paso: Grado 2 + grado 1 = grado 3 (tres polos y tres coeficientes libres que fijan el controlador).
paso: Resultado comprobado: 3.
```
```practica
id: c2m10-diof
pregunta: ¿Para qué sirve la ecuación diofántica A(z)R(z) + B(z)S(z) = A_cl(z) en asignación polinomial?
opciones:
- Para medir el ruido del sensor
- [x] Para calcular los coeficientes del controlador (R y S) que colocan los polos de lazo cerrado en A_cl(z)
- Para discretizar con Euler
- Para eliminar la planta
pista: A_cl(z) es el polinomio deseado del lazo cerrado.
paso: Igualar coeficientes potencia a potencia en z produce un sistema lineal para R(z) y S(z).
paso: Su solución fija los polos exactos del sistema en lazo cerrado.
```
