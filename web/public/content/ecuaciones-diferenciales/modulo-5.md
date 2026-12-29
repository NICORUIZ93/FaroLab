# Módulo 5: Ecuaciones lineales homogéneas de segundo orden con coeficientes constantes

**Objetivo:** resolver \(a y'' + b y' + c y = 0\) con la ecuación característica \(a r^{2} + b r + c = 0\), distinguiendo los tres casos (raíces reales distintas, raíz repetida y raíces complejas) y aplicando dos condiciones iniciales.

**Vienes de:** [Módulo 4: Ecuaciones exactas](/curso/ecuaciones-diferenciales/4).

**Sigues con:** [Módulo 6: Ecuaciones no homogéneas y coeficientes indeterminados](/curso/ecuaciones-diferenciales/6).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), secciones 4.1 «Teoría preliminar» y 4.3 «Ecuaciones lineales homogéneas con coeficientes constantes». (Los ejemplos de abajo están verificados con cálculo simbólico.)

**Necesitas:** derivar exponenciales, senos y cosenos, y resolver ecuaciones cuadráticas ([Cálculo](/curso/calculo/0) y [Matemáticas Base](/curso/matematicas-base/0)); el factor integrante del [capítulo 3](/curso/ecuaciones-diferenciales/3).

**Al terminar podrás:**
- Escribir la ecuación característica de una EDO homogénea de segundo orden.
- Reconocer el caso según el discriminante y escribir la solución general correcta.
- Combinar dos soluciones independientes con constantes \(C_1\) y \(C_2\).
- Fijar \(C_1\) y \(C_2\) con dos condiciones iniciales.

## Aprende construyendo

### Tema 1: La ecuación característica · Aplicación · 25 min

#### Explicación

Una EDO lineal homogénea de segundo orden con coeficientes constantes es

\[
a y'' + b y' + c y = 0 .
\]

La clave: se prueba una solución de la forma \(y = e^{rx}\). Como \(y' = r e^{rx}\) y \(y'' = r^{2} e^{rx}\), al sustituir y factorizar \(e^{rx}\) (que nunca es cero) queda la **ecuación característica**

\[
a r^{2} + b r + c = 0 .
\]

Sus raíces \(r\) deciden la forma de la solución. Hay **tres casos** según el discriminante \(b^{2}-4ac\): dos raíces reales distintas, una raíz real repetida, o dos raíces complejas conjugadas.

![Paso de la EDO homogénea a y″ + b y′ + c y = 0 a la ecuación característica a r² + b r + c = 0 sustituyendo y = e^(rx)](/content/figures/math-editorial/ed-m5-ecuacion-caracteristica.svg)

#### Ejemplos

```pasos
titulo: Escribir la ecuación característica
paso: \(y'' - 5y' + 6y = 0 \;\to\; r^{2} - 5r + 6 = 0\).
paso: \(y'' + 4y = 0 \;\to\; r^{2} + 4 = 0\).
```

#### Comprueba que funciona

Para \(y'' - 5y' + 6y = 0\), escribe la característica \(r^{2} - 5r + 6 = 0\). Para \(y'' + 4y = 0\), es \(r^{2} + 4 = 0\).

### Tema 2: Caso 1 — raíces reales distintas · Aplicación · 30 min

#### Explicación

Al resolver una EDO lineal homogénea con coeficientes constantes \(ay'' + by' + cy = 0\), propones \(y = e^{rx}\) y obtienes la ecuación característica \(ar^2 + br + c = 0\). Cuando el discriminante \(b^2 - 4ac > 0\), existen dos raíces reales distintas \(r_1 \neq r_2\) que generan dos exponenciales linealmente independientes.

Si \(b^{2}-4ac > 0\), hay dos raíces reales distintas \(r_1 \ne r_2\), y la solución general es

\[
y = C_1 e^{r_1 x} + C_2 e^{r_2 x}.
\]

![Comportamiento temporal de y = c1 e^(r1 x) + c2 e^(r2 x) cuando ambas raíces reales son negativas (decaimiento) frente a una positiva (crecimiento)](/content/figures/math-editorial/ed-m5-raices-reales-distintas.svg)

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 5y' + 6y = 0\)
paso: **Ecuación característica.** \(r^{2} - 5r + 6 = 0\).
paso: **Factorizar.** \((r-2)(r-3) = 0\), de donde \(r_1 = 2\) y \(r_2 = 3\).
paso: **Caso.** Dos raíces reales distintas.
paso: **Solución general.** \(y = C_1 e^{2x} + C_2 e^{3x}\).
paso: **Comprobar.** \(y' = 2C_1 e^{2x} + 3C_2 e^{3x}\), \(y'' = 4C_1 e^{2x} + 9C_2 e^{3x}\); al sustituir, \(y'' - 5y' + 6y = 0\). ✓
```

#### Comprueba que funciona

Resuelve \(y'' - y = 0\). La característica \(r^{2}-1=0\) da \(r = \pm 1\), así que \(y = C_1 e^{x} + C_2 e^{-x}\).

### Tema 3: Caso 2 — raíz real repetida · Aplicación · 30 min

#### Explicación

Cuando el discriminante \(b^2 - 4ac = 0\), la ecuación característica produce una única raíz real repetida \(r\). Como una EDO de segundo orden necesita dos soluciones linealmente independientes, la segunda se obtiene multiplicando por \(x\): \(y = (C_1 + C_2 x)e^{rx}\), lo que corresponde al amortiguamiento crítico.

Si \(b^{2}-4ac = 0\), hay una sola raíz real \(r\) (doble). Una solución es \(e^{rx}\); la segunda, independiente, se obtiene multiplicando por \(x\):

\[
y = (C_1 + C_2 x)\,e^{rx}.
\]

![Curva x·e^(rx) para raíz característica repetida mostrando el pico inicial antes de decaer (amortiguamiento crítico)](/content/figures/math-editorial/ed-m5-raiz-repetida.svg)

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 4y' + 4y = 0\)
paso: **Ecuación característica.** \(r^{2} - 4r + 4 = 0\).
paso: **Factorizar.** \((r-2)^{2} = 0\), raíz doble \(r = 2\).
paso: **Caso.** Raíz real repetida: se añade el factor \(x\) a la segunda solución.
paso: **Solución general.** \(y = (C_1 + C_2 x)\,e^{2x}\).
paso: **Comprobar.** Con \(y = (C_1 + C_2 x)e^{2x}\) se obtiene \(y'' - 4y' + 4y = 0\). ✓
```

#### Comprueba que funciona

Resuelve \(y'' + 6y' + 9y = 0\). La característica \((r+3)^{2}=0\) da \(r=-3\) doble, así que \(y = (C_1 + C_2 x)e^{-3x}\).

### Tema 4: Caso 3 — raíces complejas conjugadas · Aplicación · 35 min

#### Explicación

![Respuestas de EDO de segundo orden: sobreamortiguada, crítica y subamortiguada](/content/figures/math-editorial/edo-casos-raices.svg)

Observa cómo solo las raíces complejas producen oscilaciones amortiguadas alrededor de cero.

Si \(b^{2}-4ac < 0\), las raíces son complejas \(r = \alpha \pm \beta i\). Usando la fórmula de Euler, la solución general se escribe con senos y cosenos reales:

\[
y = e^{\alpha x}\big(C_1 \cos \beta x + C_2 \sin \beta x\big).
\]

```animacion
edo-segundo-orden-simulador
```

#### Ejemplos

```pasos
titulo: Resolver \(y'' + 4y = 0\)
paso: **Ecuación característica.** \(r^{2} + 4 = 0\), es decir \(r^{2} = -4\).
paso: **Raíces.** \(r = \pm 2i\), o sea \(\alpha = 0\) y \(\beta = 2\).
paso: **Solución general.** \(y = C_1 \cos 2x + C_2 \sin 2x\).
paso: **Comprobar.** \(y'' = -4C_1\cos 2x - 4C_2\sin 2x = -4y\), así \(y'' + 4y = 0\). ✓
```

```pasos
titulo: Resolver \(y'' - 2y' + 5y = 0\)
paso: **Ecuación característica.** \(r^{2} - 2r + 5 = 0\).
paso: **Fórmula general.** \(r = \dfrac{2 \pm \sqrt{4 - 20}}{2} = 1 \pm 2i\), así \(\alpha = 1\), \(\beta = 2\).
paso: **Solución general.** \(y = e^{x}\big(C_1 \cos 2x + C_2 \sin 2x\big)\).
paso: **Comprobar.** Sustituyendo, \(y'' - 2y' + 5y = 0\). ✓
```

#### Comprueba que funciona

Resuelve \(y'' + y = 0\): raíces \(\pm i\) (\(\alpha=0,\beta=1\)), solución \(y = C_1 \cos x + C_2 \sin x\).

### Tema 5: Problemas con dos condiciones iniciales · Aplicación · 35 min

#### Explicación

Una EDO de segundo orden contiene dos constantes arbitrarias \(C_1\) y \(C_2\), por lo que requiere **dos condiciones iniciales** (típicamente posición \(y(x_0)\) y velocidad \(y'(x_0)\)). Deriva la solución general, evalúa ambas expresiones en \(x_0\) y resuelve el sistema lineal \(2\times 2\) resultante.

Una EDO de segundo orden necesita **dos** condiciones (típicamente \(y(x_0)\) y \(y'(x_0)\)) para fijar \(C_1\) y \(C_2\). Se deriva la solución general, se arma un sistema de dos ecuaciones y se despeja.

![Uso de las dos condiciones iniciales y(x0) = y0 y y′(x0) = v0 para formar un sistema 2×2 que determina c1 y c2](/content/figures/math-editorial/ed-m5-dos-condiciones-iniciales.svg)

#### Ejemplos

```pasos
titulo: Resolver \(y'' - 5y' + 6y = 0\) con \(y(0)=1\), \(y'(0)=0\)
paso: **Solución general** (del Tema 2): \(y = C_1 e^{2x} + C_2 e^{3x}\).
paso: **Derivar.** \(y' = 2C_1 e^{2x} + 3C_2 e^{3x}\).
paso: **Aplicar \(y(0)=1\).** \(C_1 + C_2 = 1\).
paso: **Aplicar \(y'(0)=0\).** \(2C_1 + 3C_2 = 0\).
paso: **Resolver el sistema.** De la primera, \(C_1 = 1 - C_2\); sustituyendo: \(2(1-C_2) + 3C_2 = 0 \Rightarrow 2 + C_2 = 0 \Rightarrow C_2 = -2\), \(C_1 = 3\).
paso: **Solución particular.** \(y = 3e^{2x} - 2e^{3x}\).
paso: **Comprobar.** \(y(0) = 3 - 2 = 1\) ✓ y \(y'(0) = 6 - 6 = 0\) ✓.
```

#### Comprueba que funciona

Con \(y = C_1 \cos 2x + C_2 \sin 2x\) (de \(y''+4y=0\)) y las condiciones \(y(0)=0\), \(y'(0)=2\): de \(y(0)=0\) sale \(C_1=0\); como \(y'=-2C_1\sin 2x + 2C_2\cos 2x\), \(y'(0)=2C_2=2\Rightarrow C_2=1\). Solución: \(y = \sin 2x\).

### Tema 6: Wronskiano y reducción de orden · Integración · 45 min

#### Explicación

**Para qué sirve:** asegura que tienes dos soluciones realmente distintas y permite hallar la segunda cuando solo conoces una.

**Wronskiano.**

\[
W = y_1 y_2' - y_1' y_2
\]

Si \(W \ne 0\), las soluciones son independientes y la general es \(y = c_1y_1 + c_2y_2\).

![Determinante Wronskiano W(y1, y2) para comprobar independencia lineal y fórmula de reducción de orden para hallar y2 desde y1](/content/figures/math-editorial/ed-m5-wronskiano-reduccion-orden.svg)

#### Ejemplos

**Ejemplo resuelto 1.** \(y_1 = e^{x}\), \(y_2 = e^{2x}\): \(W = e^{x}\cdot 2e^{2x} - e^{x}e^{2x} = e^{3x} \ne 0\). ✓

**Reducción de orden.** Si conoces \(y_1\), busca \(y_2 = u(x)\,y_1\).

**Ejemplo resuelto 2.** \(y'' - 2y' + y = 0\) con \(y_1 = e^{x}\).

1. \(y = u e^{x}\), \(y' = (u' + u)e^{x}\), \(y'' = (u'' + 2u' + u)e^{x}\).
2. Sustituye: todo se cancela menos \(u'' e^{x} = 0\).
3. \(u'' = 0\), así que \(u = x\) (la parte nueva) y \(y_2 = x e^{x}\).

Este es el origen de la \(x\) en el caso de raíz repetida.

> **Error común:** tomar \(y_2 = 3y_1\). Es la misma solución y da \(W = 0\).

#### Comprueba que funciona

Calcula \(W\) para \(\cos x\) y \(\operatorname{sen} x\).

<details>
<summary>Ver solución</summary>

\(W = \cos x\cos x - (-\operatorname{sen} x)\operatorname{sen} x = 1\). Son independientes.

</details>

### Tema 7: La ecuación de Cauchy-Euler · Integración · 35 min

#### Explicación

**Para qué sirve:** aparece en problemas con simetría cilíndrica o esférica, donde los coeficientes crecen con el radio.

**Forma.** \(a x^2 y'' + b x y' + c y = 0\), para \(x > 0\).

**Método.** Prueba \(y = x^m\). Queda la ecuación \(a\,m(m-1) + b\,m + c = 0\).

| Raíces | Solución |
|---|---|
| reales distintas | \(c_1x^{m_1} + c_2x^{m_2}\) |
| repetida | \(x^{m}(c_1 + c_2\ln x)\) |
| \(\alpha \pm i\beta\) | \(x^{\alpha}(c_1\cos(\beta\ln x) + c_2 \operatorname{sen}(\beta\ln x))\) |

![Ecuación de Cauchy-Euler a x² y″ + b x y′ + c y = 0 resuelta probando y = x^m con sus tres casos](/content/figures/math-editorial/ed-m5-cauchy-euler.svg)

#### Ejemplos

**Ejemplo resuelto.** \(x^2y'' - 2xy' - 4y = 0\).

1. \(m(m-1) - 2m - 4 = 0\), o sea \(m^2 - 3m - 4 = 0\).
2. \(m = 4\) y \(m = -1\).
3. \(y = c_1x^4 + c_2x^{-1}\).

**Por qué \(x^m\).** Cada derivada baja un grado y el factor \(x\) lo recupera, así que todos los términos quedan con la misma potencia.

> **Error común:** usar la ecuación característica de coeficientes constantes. El término es \(m(m-1)\), no \(m^2\).

#### Comprueba que funciona

Resuelve \(x^2y'' - xy' + y = 0\).

<details>
<summary>Ver solución</summary>

\(m^2 - 2m + 1 = 0\), raíz doble 1: \(y = x(c_1 + c_2\ln x)\).

</details>

## Taller 5: El amortiguador de una moto

> **Qué vas a resolver:** una masa de 100 kg sobre un resorte de 10 000 N/m. Pruebas tres amortiguadores y ves los tres casos del capítulo en la misma gráfica.

### Paso 1. La ecuación

\(100y''+by'+10\,000y = 0\), dividida entre 100: \(y''+\frac{b}{100}y'+100y = 0\). Se suelta a 5 cm, quieta: \(y(0)=5\), \(y'(0)=0\).

### Paso 2. El caso límite

Raíz doble cuando \(\left(\frac{b}{100}\right)^2 = 4\cdot100\), es decir \(\frac{b}{100} = 20\): \(b = 2000\).

### Paso 3. Los tres casos resueltos

**\(b = 2000\) (crítico).** \(r = -10\) doble: \(y = (C_1+C_2t)e^{-10t}\). De \(y(0)=5\): \(C_1=5\). De \(y'(0) = C_2-10C_1 = 0\): \(C_2=50\).

\[
y = (5+50t)\,e^{-10t}
\]

**\(b = 400\) (poco freno).** \(r^2+4r+100=0\): \(r = -2\pm9{,}798j\). Con \(y(0)=5\): \(A=5\). De \(y'(0) = -2A+9{,}798B = 0\): \(B = 1{,}021\).

\[
y = e^{-2t}(5\cos9{,}798t + 1{,}021\operatorname{sen}9{,}798t)
\]

**\(b = 5000\) (mucho freno).** \(r^2+50r+100=0\): \(r = -2{,}087\) y \(-47{,}91\). Con \(C_1+C_2=5\) y \(2{,}087C_1+47{,}91C_2=0\): \(C_1 = 5{,}228\) y \(C_2 = -0{,}228\).

### Paso 4. Compruébalo

`taller5.py`

```python
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

t = np.linspace(0, 2, 2001)
formulas = {
    400: np.exp(-2 * t) * (5 * np.cos(np.sqrt(96) * t) + 10 / np.sqrt(96) * np.sin(np.sqrt(96) * t)),
    2000: (5 + 50 * t) * np.exp(-10 * t),
    5000: 5.2277 * np.exp(-2.0871 * t) - 0.2277 * np.exp(-47.9129 * t),
}
for b, y in formulas.items():
    num = solve_ivp(lambda s, v: [v[1], -b / 100 * v[1] - 100 * v[0]], (0, 2), [5, 0], t_eval=t, rtol=1e-9, atol=1e-11).y[0]
    calma = t[np.where(abs(y) > 0.25)[0][-1]]
    print(f"b = {b}: diferencia con la simulación = {abs(num - y).max():.0e} cm   queda bajo 0,25 cm desde {calma:.2f} s")
    plt.plot(t, y, label=f"b = {b}")
plt.xlabel("tiempo (s)")
plt.ylabel("altura (cm)")
plt.legend()
plt.savefig("m5-moto.png")
```

```bash
python3 taller5.py
```

```salida
b = 400: diferencia con la simulación = 2e-09 cm   queda bajo 0,25 cm desde 1.37 s
b = 2000: diferencia con la simulación = 3e-10 cm   queda bajo 0,25 cm desde 0.47 s
b = 5000: diferencia con la simulación = 1e-05 cm   queda bajo 0,25 cm desde 1.46 s
```

![Con poco freno rebota, con mucho freno tarda en volver y con el crítico vuelve antes sin rebotar](./figures/m5-moto.png)

Más freno no es mejor: con 5000 la moto **tarda más** en volver que con 2000.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(C_2 = 0\) en el caso doble | Tomaste \(y'(0) = C_2\) | Es \(y'(0) = C_2 - 10C_1\), por la regla del producto. |
| \(r = -2\pm96j\) | Olvidaste la raíz | \(\sqrt{100-4} = 9{,}798\). |
| \(b = 200\) como crítico | No volviste a multiplicar por la masa | \(\frac{b}{100} = 20\), entonces \(b = 2000\). |

## Problemas de tu libro

Practica con Zill (9.ª ed.), sección 4.3, resolviendo ecuaciones homogéneas en los tres casos y los problemas con valores iniciales. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).

## Autoevaluación del capítulo

```practica
id: edo5-raices
pregunta: Para \(y''-5y'+6y=0\), ¿cuál es el PRODUCTO de las raíces de su ecuación característica?
respuesta: 6
tolerancia: 0
pista: La característica es \(r^{2}-5r+6=0\); el producto es el término independiente.
paso: La ecuación característica es \(r^{2}-5r+6=0\), con raíces \(2\) y \(3\).
paso: Su producto es \(2\cdot 3 = 6\).
```

```practica
id: edo5-suma
pregunta: Para esa misma ecuación, ¿cuál es la SUMA de las raíces características?
respuesta: 5
tolerancia: 0
pista: La suma de raíces de \(r^2-5r+6\) es el opuesto del coeficiente de \(r\).
paso: Las raíces son \(2\) y \(3\).
paso: Su suma es \(5\).
```
