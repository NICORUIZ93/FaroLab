# Módulo 3: Ecuaciones lineales de primer orden y el factor integrante

**Objetivo:** reconocer una ecuación diferencial lineal de primer orden, llevarla a su forma estándar, construir el factor integrante \(\mu(x)=e^{\int P(x)\,dx}\) y resolverla, incluyendo problemas con valor inicial.

**Vienes de:** [Módulo 2: Variables separables](/curso/ecuaciones-diferenciales/2).

**Sigues con:** [Módulo 4: Ecuaciones exactas y la función potencial](/curso/ecuaciones-diferenciales/4).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), sección 2.3 «Ecuaciones lineales». (Los ejemplos de abajo están verificados con cálculo simbólico.)

**Necesitas:** integración por partes y de exponenciales ([Cálculo](/curso/calculo/0)), y el método de separables del [capítulo 2](/curso/ecuaciones-diferenciales/2).

**Al terminar podrás:**
- Reconocer cuándo una ecuación de primer orden es lineal y escribirla en forma estándar.
- Construir el factor integrante y explicar por qué convierte el lado izquierdo en una sola derivada.
- Resolver la solución general y aplicar una condición inicial.
- Modelar un circuito RL simple como ecuación lineal.

## Aprende construyendo

### Tema 1: Qué es una ecuación lineal de primer orden · Fundamentos · 20 min

#### Explicación

Una ecuación de primer orden es **lineal** si se puede escribir con la incógnita \(y\) y su derivada \(y'\) elevadas solo a la potencia 1, sin multiplicarse entre sí. Su **forma estándar** (Zill, sección 2.3) es

\[
\frac{dy}{dx} + P(x)\,y = f(x)
\]

donde \(P(x)\) y \(f(x)\) dependen solo de \(x\) (pueden ser constantes). Lo que la hace lineal: \(y\) aparece sola (no \(y^2\), ni \(\sqrt{y}\), ni \(y\cdot y'\)).

| Ecuación | ¿Lineal? | Por qué |
|---|---|---|
| \(y' + y = x\) | Sí | \(P(x)=1\), \(f(x)=x\) |
| \(x\,y' + y = x^2\) | Sí | Se divide entre \(x\): \(y' + \tfrac{1}{x}y = x\) |
| \(y' = x\,y\) | Sí (y también separable) | \(y' - x\,y = 0\), con \(P(x)=-x\), \(f(x)=0\) |
| \(y' + y^2 = x\) | No | aparece \(y^2\) |

![Transformación de una EDO lineal de primer orden a su forma estándar y′ + P(x)y = f(x) dividiendo por a1(x)](/content/figures/math-editorial/ed-m3-forma-estandar-lineal.svg)

#### Ejemplos

```pasos
titulo: Llevar \(x\,y' + y = x^{2}\) a forma estándar
paso: **Dividir entre \(x\).** \(y' + \dfrac{1}{x}y = x\).
paso: **Identificar.** \(P(x) = \dfrac{1}{x}\) y \(f(x) = x\): es lineal.
```

#### Comprueba que funciona

Para cada ecuación, intenta escribirla como \(y' + P(x)y = f(x)\). Si lo logras sin que aparezca \(y^2\), \(y\,y'\) u otra potencia de \(y\), es lineal; identifica \(P(x)\) y \(f(x)\).

### Tema 2: El factor integrante y por qué funciona · Aplicación · 30 min

#### Explicación

La idea: multiplicar toda la ecuación por una función \(\mu(x)\) elegida para que el lado izquierdo se vuelva **la derivada de un producto**. Esa función es el **factor integrante**:

\[
\mu(x) = e^{\int P(x)\,dx}
\]

Al multiplicar \(y' + P(x)y = f(x)\) por \(\mu\), el lado izquierdo se convierte exactamente en \(\dfrac{d}{dx}\big[\mu(x)\,y\big]\), porque por la regla del producto

\[
\frac{d}{dx}\big[\mu y\big] = \mu y' + \mu' y = \mu y' + \mu P y = \mu\big(y' + Py\big).
\]

(Se usó que \(\mu' = P\,\mu\), que es justo lo que cumple \(\mu = e^{\int P\,dx}\).) Entonces la ecuación queda

\[
\frac{d}{dx}\big[\mu(x)\,y\big] = \mu(x)\,f(x),
\]

y se resuelve integrando los dos lados y despejando \(y\).

![Deducción del factor integrante μ(x) = e^(∫ P(x) dx) convirtiendo el lado izquierdo en la derivada de un producto (μ y)′](/content/figures/math-editorial/ed-m3-factor-integrante-por-que.svg)

#### Ejemplos

```pasos
titulo: Calcular el factor integrante
paso: Para \(y' + y = x\): \(\mu = e^{\int 1\,dx} = e^{x}\).
paso: Para \(y' + \tfrac{1}{x}y = x\): \(\mu = e^{\int \frac{1}{x}dx} = e^{\ln x} = x\).
```

#### Comprueba que funciona

Calcula \(\mu\) para \(y' + y = x\) (debe dar \(e^{x}\)) y para \(y' + \tfrac{1}{x}y = x\) (debe dar \(x\), porque \(\int \tfrac{1}{x}dx = \ln x\) y \(e^{\ln x}=x\)).

### Tema 3: Resolver paso a paso · Aplicación · 40 min

#### Explicación

Una ecuación lineal de primer orden en forma estándar \(y' + P(x)y = f(x)\) se resuelve multiplicando ambos lados por el factor integrante \(\mu(x) = e^{\int P(x)\,dx}\). Ese factor convierte el lado izquierdo en la derivada exacta del producto \([\mu(x)y]'\), dejando solo una integración directa para despejar \(y\).

El método completo tiene cinco pasos: (1) forma estándar, (2) identificar \(P\) y \(f\), (3) calcular \(\mu\), (4) escribir \(\frac{d}{dx}[\mu y]=\mu f\) e integrar, (5) despejar \(y\).

![Diagrama de flujo en cuatro pasos para resolver cualquier EDO lineal de primer orden con factor integrante](/content/figures/math-editorial/ed-m3-receta-lineal-4-pasos.svg)

#### Ejemplos

```pasos
titulo: Resolver \(y' + y = x\)
paso: **Forma estándar.** Ya está: \(y' + 1\cdot y = x\).
paso: **Identificar.** \(P(x) = 1\) y \(f(x) = x\).
paso: **Factor integrante.** \(\mu = e^{\int 1\,dx} = e^{x}\).
paso: **Multiplicar y reconocer la derivada del producto.** \(\dfrac{d}{dx}\big[e^{x}y\big] = e^{x}\,x\).
paso: **Integrar los dos lados.** \(e^{x}y = \displaystyle\int x\,e^{x}\,dx\).
paso: **Resolver la integral por partes.** \(\displaystyle\int x\,e^{x}\,dx = (x-1)e^{x} + C\).
paso: **Escribir.** \(e^{x}y = (x-1)e^{x} + C\).
paso: **Despejar \(y\)** dividiendo entre \(e^{x}\): \(y = (x-1) + C\,e^{-x}\).
paso: **Comprobar.** \(y' = 1 - C e^{-x}\); entonces \(y' + y = (1 - Ce^{-x}) + (x - 1 + Ce^{-x}) = x\). ✓
```

```pasos
titulo: Resolver \(x\,y' + y = x^{2}\) (coeficiente variable)
paso: **Forma estándar.** Se divide todo entre \(x\): \(y' + \dfrac{1}{x}y = x\).
paso: **Identificar.** \(P(x) = \dfrac{1}{x}\) y \(f(x) = x\).
paso: **Factor integrante.** \(\mu = e^{\int \frac{1}{x}dx} = e^{\ln\lvert x\rvert} = x\).
paso: **Reconocer la derivada del producto.** \(\dfrac{d}{dx}\big[x\,y\big] = x\cdot x = x^{2}\).
paso: **Integrar.** \(x\,y = \displaystyle\int x^{2}\,dx = \dfrac{x^{3}}{3} + C\).
paso: **Despejar \(y\)** dividiendo entre \(x\): \(y = \dfrac{x^{2}}{3} + \dfrac{C}{x}\).
paso: **Comprobar.** \(y' = \dfrac{2x}{3} - \dfrac{C}{x^{2}}\); entonces \(y' + \dfrac{1}{x}y = \dfrac{2x}{3} - \dfrac{C}{x^2} + \dfrac{x}{3} + \dfrac{C}{x^2} = x\). ✓
```

#### Comprueba que funciona

Resuelve \(y' + 2y = e^{-x}\). Debes obtener \(\mu = e^{2x}\), luego \(e^{2x}y = e^{x} + C\) y finalmente \(y = e^{-x} + C\,e^{-2x}\).

### Tema 4: Problemas con valor inicial · Aplicación · 35 min

#### Explicación

Un **problema con valor inicial** (PVI) añade una condición \(y(x_0) = y_0\) a la ecuación lineal. Primero obtienes la solución general con la constante \(C\) —sin olvidar que \(C\) queda dividida por el factor integrante \(\mu(x)\)— y luego evalúas en \(x_0\) para determinar su valor exacto.

Un **problema con valor inicial** (PVI) añade una condición como \(y(x_0)=y_0\). Primero se halla la solución general (con \(C\)) y después se usa la condición para encontrar el valor concreto de \(C\).

![Descomposición de la solución de un PVI lineal en respuesta transitoria que depende de y(0) y régimen permanente independiente de y(0)](/content/figures/math-editorial/ed-m3-pvi-transitorio-permanente.svg)

#### Ejemplos

```pasos
titulo: Resolver \(y' + y = x\) con \(y(0) = 2\)
paso: **Solución general** (del Tema 3): \(y = x - 1 + C\,e^{-x}\).
paso: **Aplicar la condición.** En \(x = 0\): \(y(0) = 0 - 1 + C\,e^{0} = -1 + C\).
paso: **Igualar a 2.** \(-1 + C = 2 \implies C = 3\).
paso: **Solución particular.** \(y = x - 1 + 3\,e^{-x}\).
paso: **Comprobar la condición.** \(y(0) = 0 - 1 + 3\cdot 1 = 2\). ✓
```

#### Comprueba que funciona

Con la solución general \(y = e^{-x} + C e^{-2x}\) de la ecuación \(y' + 2y = e^{-x}\), halla \(C\) si \(y(0) = 0\). (Respuesta: \(0 = 1 + C \Rightarrow C = -1\), así que \(y = e^{-x} - e^{-2x}\).)

### Tema 5: Aplicación real — circuito RL y reconocer el método · Aplicación · 25 min

#### Explicación

En un circuito con una resistencia \(R\) y una bobina (inductor) \(L\) en serie con una fuente \(E\), la corriente \(i(t)\) cumple (Zill, sección 3.1)

\[
L\frac{di}{dt} + R\,i = E .
\]

Es lineal: dividiendo entre \(L\) queda \(\dfrac{di}{dt} + \dfrac{R}{L}\,i = \dfrac{E}{L}\), con \(P = \dfrac{R}{L}\) constante.

![Circuito serie RL modelado por la EDO lineal L di/dt + R i = E(t) con factor integrante e^(Rt/L)](/content/figures/math-editorial/ed-m3-circuito-rl-edo.svg)

#### Ejemplos

```pasos
titulo: Corriente en un circuito RL con \(L=1\,\text{H}\), \(R=2\,\Omega\), \(E=12\,\text{V}\), \(i(0)=0\)
paso: **Forma estándar.** \(\dfrac{di}{dt} + 2\,i = 12\).
paso: **Factor integrante.** \(\mu = e^{\int 2\,dt} = e^{2t}\).
paso: **Derivada del producto.** \(\dfrac{d}{dt}\big[e^{2t}i\big] = 12\,e^{2t}\).
paso: **Integrar.** \(e^{2t}i = 6\,e^{2t} + C\).
paso: **Despejar.** \(i = 6 + C\,e^{-2t}\).
paso: **Aplicar \(i(0)=0\).** \(0 = 6 + C \implies C = -6\).
paso: **Solución.** \(i(t) = 6 - 6\,e^{-2t}\).
paso: **Interpretar.** Cuando \(t\) crece, \(e^{-2t}\to 0\) y la corriente tiende a \(i = 6\,\text{A} = E/R\): el valor estable que predice la ley de Ohm. ✓
```

**Cómo saber que es lineal y no separable:** si al escribir \(y' + P(x)y = f(x)\) el término \(f(x)\) no es cero y no puedes factorizar el lado derecho como \(g(x)h(y)\), usa factor integrante. Si \(f(x)=0\) (ecuación homogénea), también es separable y puedes usar cualquiera de los dos métodos.

#### Comprueba que funciona

Para el mismo circuito con \(i(0) = 10\,\text{A}\): la solución general es \(i = 6 + C e^{-2t}\); con la condición, \(10 = 6 + C \Rightarrow C = 4\), así \(i(t) = 6 + 4e^{-2t}\). Nota que también tiende a \(6\,\text{A}\).

### Tema 6: Ecuaciones homogéneas por sustitución · Integración · 35 min

#### Explicación

**Para qué sirve:** para ecuaciones que no son separables ni lineales pero solo dependen del cociente \(y/x\).

**Cómo reconocerla.** Se puede escribir como \(y' = F(y/x)\).

**Método.** Haz \(v = y/x\), o sea \(y = vx\) y \(y' = v + x v'\). La ecuación queda separable.

![Transformación de una EDO homogénea de grado 0 dy/dx = F(y/x) en una ecuación separable mediante u = y/x](/content/figures/math-editorial/ed-m3-homogeneas-sustitucion.svg)

#### Ejemplos

**Ejemplo resuelto.** \(y' = \dfrac{x + y}{x} = 1 + \dfrac{y}{x}\), con \(x > 0\).

1. Sustituye: \(v + xv' = 1 + v\).
2. Simplifica: \(x v' = 1\), así que \(v = \ln x + C\).
3. Vuelve a \(y\): \(y = x(\ln x + C)\).
4. Comprueba: \(y' = \ln x + C + 1 = 1 + y/x\). ✓

**Por qué funciona.** Al usar \(v\) como incógnita, la dependencia conjunta de \(x\) e \(y\) se reduce a una sola variable.

> **Error común:** escribir \(y' = v'\) y olvidar la regla del producto.

#### Comprueba que funciona

Resuelve \(y' = 2y/x\).

<details>
<summary>Ver solución</summary>

\(v + xv' = 2v\), así que \(x v' = v\) y \(v = Cx\). Entonces \(y = Cx^2\).

</details>

### Tema 7: La ecuación de Bernoulli · Integración · 35 min

#### Explicación

**Para qué sirve:** modela crecimiento con límite (la curva logística) y algunos circuitos no lineales.

**Forma.** \(y' + P(x)\,y = Q(x)\,y^n\), con \(n \ne 0, 1\).

**Método.** Haz \(u = y^{1-n}\). Resulta una ecuación **lineal**:

\[
u' + (1-n)P\,u = (1-n)Q
\]

![Linealización de la ecuación de Bernoulli y′ + P(x)y = f(x)y^n mediante la sustitución u = y^(1-n)](/content/figures/math-editorial/ed-m3-ecuacion-bernoulli.svg)

#### Ejemplos

**Ejemplo resuelto.** \(y' - y = -y^2\) (logística).

1. Aquí \(n = 2\), \(u = y^{-1}\), \(P = -1\), \(Q = -1\).
2. Queda \(u' + u = 1\).
3. Su solución es \(u = 1 + Ce^{-x}\).
4. Entonces \(y = \dfrac{1}{1 + Ce^{-x}}\). Cuando \(x \to \infty\), \(y \to 1\).

**Por qué funciona.** Al derivar \(u = y^{1-n}\) aparece \(y^{-n}y'\), justo lo que sale al dividir la ecuación entre \(y^n\).

> **Error común:** olvidar el factor \((1-n)\) en la ecuación lineal. También se pierde la solución \(y = 0\), que hay que anotar aparte.

#### Comprueba que funciona

¿Qué sustitución usas en \(y' + y/x = x y^3\)?

<details>
<summary>Ver solución</summary>

\(n = 3\), así que \(u = y^{-2}\).

</details>

## Taller 3: ¿Cuánta sal queda en el tanque?

> **Qué vas a resolver:** un problema de mezclas donde el tanque **se va llenando**. La fórmula de memoria no sirve; el factor integrante sí.

### Paso 1. Escribir la ecuación

Un tanque tiene 100 L con 5 kg de sal. Entran 6 L/min con 0,1 kg/L y salen 4 L/min bien mezclados.

- Volumen en el minuto \(t\): \(V = 100 + 2t\), porque cada minuto quedan 2 L más.
- Sal que entra: \(6\cdot0{,}1 = 0{,}6\) kg/min.
- Sal que sale: 4 L/min por la concentración \(\frac{m}{100+2t}\).

\[
m' + \frac{4}{100+2t}\,m = 0{,}6
\]

### Paso 2. El factor integrante

\(P = \frac{4}{100+2t} = \frac{2}{50+t}\). Entonces \(\int P\,dt = 2\ln(50+t)\) y \(\mu = e^{2\ln(50+t)} = (50+t)^2\).

### Paso 3. Integrar

\[
\left[(50+t)^2m\right]' = 0{,}6(50+t)^2 \;\Rightarrow\; (50+t)^2m = 0{,}2(50+t)^3 + C
\]

Divide entre \((50+t)^2\): \(m = 0{,}2(50+t) + \frac{C}{(50+t)^2}\).

### Paso 4. La condición inicial

En \(t=0\): \(5 = 10 + \frac{C}{2500}\), así que \(C = -12\,500\).

\[
m(t) = 0{,}2(50+t) - \frac{12\,500}{(50+t)^2}
\]

A los 50 minutos: \(20 - \frac{12\,500}{10\,000} = 18{,}75\) kg en 200 L, o sea 0,094 kg/L. Se acerca a los 0,1 que entran, como debe ser.

### Paso 5. Compruébalo

`taller3.py`

```python
import numpy as np
from scipy.integrate import solve_ivp

t = np.array([0, 10, 50, 200])
num = solve_ivp(lambda t, m: 0.6 - 4 * m / (100 + 2 * t), (0, 200), [5], t_eval=t, rtol=1e-10).y[0]
formula = 0.2 * (50 + t) - 12500 / (50 + t) ** 2
print("simulado:", np.round(num, 3))
print("fórmula :", np.round(formula, 3))
print("concentración:", np.round(formula / (100 + 2 * t), 4), "kg/L")
```

```bash
python3 taller3.py
```

```salida
simulado: [ 5.     8.528 18.75  49.8  ]
fórmula : [ 5.     8.528 18.75  49.8  ]
concentración: [0.05   0.0711 0.0938 0.0996] kg/L
```

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(\mu = 2(50+t)\) | \(e^{2\ln u}\) mal simplificado | \(2\ln u = \ln u^2\), así que \(\mu = u^2\). |
| \(m = 0{,}2(50+t) + C\) | No dividiste \(C\) entre \(\mu\) | Al despejar, **todo** el lado derecho se divide. |
| \(m\to15\) | Dejaste el volumen fijo en 100 L | Entran 6 y salen 4: el volumen crece. |

## Problemas de tu libro

Practica con Zill (9.ª ed.), sección 2.3, ejercicios de los primeros bloques (resolver la ecuación lineal y los problemas con valor inicial). Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).

## Autoevaluación del capítulo

```practica
id: edo3-fi
pregunta: Para \(y' + 2y = e^{x}\), el factor integrante es \(\mu = e^{kx}\). ¿Cuánto vale \(k\)?
respuesta: 2
tolerancia: 0
pista: El factor integrante es \(e^{\int P\,dx}\) con \(P\) el coeficiente de \(y\).
paso: La ecuación está en forma estándar con \(P(x)=2\).
paso: \(\mu=e^{\int 2\,dx}=e^{2x}\), así que \(k=2\).
```

```practica
id: edo3-valor
pregunta: La solución de \(y' + y = 0\) con \(y(0)=5\) es \(y=5e^{-x}\). ¿Cuánto vale \(y(\ln 2)\)?
respuesta: 2.5
tolerancia: 1%
pista: \(e^{-\ln 2}=1/2\).
paso: \(y(\ln 2)=5e^{-\ln 2}=5\cdot\tfrac{1}{2}\).
paso: Da \(2.5\).
```
