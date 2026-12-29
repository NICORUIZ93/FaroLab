# Módulo 4: Ecuaciones exactas y la función potencial

**Objetivo:** reconocer una ecuación de la forma \(M(x,y)\,dx + N(x,y)\,dy = 0\) que sea exacta mediante la prueba \(\partial M/\partial y = \partial N/\partial x\), reconstruir la función potencial \(F(x,y)\) y escribir la solución \(F(x,y)=C\).

**Vienes de:** [Módulo 3: Ecuaciones lineales de primer orden](/curso/ecuaciones-diferenciales/3).

**Sigues con:** [Módulo 5: Ecuaciones lineales homogéneas de segundo orden con coeficientes constantes](/curso/ecuaciones-diferenciales/5).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), sección 2.4 «Ecuaciones exactas». (Los ejemplos de abajo están verificados con cálculo simbólico.)

**Necesitas:** derivadas parciales e integración ([Cálculo](/curso/calculo/0)), y los métodos de los capítulos [2](/curso/ecuaciones-diferenciales/2) y [3](/curso/ecuaciones-diferenciales/3).

**Al terminar podrás:**
- Escribir una ecuación en la forma \(M\,dx + N\,dy = 0\) y aplicar la prueba de exactitud.
- Reconstruir la función potencial \(F\) integrando \(M\) respecto a \(x\) y ajustando con \(N\).
- Resolver un problema con valor inicial exacto.
- Distinguir una ecuación exacta de una que no lo es.

## Aprende construyendo

### Tema 1: Qué es una ecuación exacta y la prueba de exactitud · Aplicación · 25 min

#### Explicación

Muchas ecuaciones se escriben en la forma diferencial

\[
M(x,y)\,dx + N(x,y)\,dy = 0 .
\]

Se dice que es **exacta** (Zill, sección 2.4) cuando el lado izquierdo es exactamente la diferencial total de una función \(F(x,y)\), es decir \(dF = F_x\,dx + F_y\,dy\) con \(F_x = M\) y \(F_y = N\). Si eso ocurre, la solución es simplemente

\[
F(x,y) = C .
\]

**Prueba de exactitud:** como las derivadas parciales mixtas de \(F\) son iguales (\(F_{xy}=F_{yx}\)), una ecuación es exacta **si y solo si**

\[
\frac{\partial M}{\partial y} = \frac{\partial N}{\partial x}.
\]

![Prueba de exactitud ∂M/∂y = ∂N/∂x para M(x,y)dx + N(x,y)dy = 0 basada en la simetría de derivadas mixtas de F(x,y) = C](/content/figures/math-editorial/ed-m4-prueba-exactitud.svg)

#### Ejemplos

```pasos
titulo: Aplicar la prueba \(M_y = N_x\)
paso: Para \((2xy+3)\,dx+(x^{2}-1)\,dy=0\): \(M_y = 2x\), \(N_x = 2x\). Iguales → exacta.
paso: Para \(y\,dx + 2x\,dy = 0\): \(M_y = 1\), \(N_x = 2\). Distintos → no exacta.
```

#### Comprueba que funciona

Para \((2xy+3)\,dx + (x^{2}-1)\,dy = 0\): calcula \(\partial M/\partial y = 2x\) y \(\partial N/\partial x = 2x\). Son iguales, así que es exacta.

### Tema 2: Construir la función potencial paso a paso · Aplicación · 45 min

#### Explicación

Una vez confirmada la exactitud, se reconstruye \(F\): se integra \(M\) respecto a \(x\) (tratando \(y\) como constante), lo que deja una «constante de integración» que en realidad puede depender de \(y\), llamada \(g(y)\); luego se deriva ese \(F\) respecto a \(y\), se iguala a \(N\) y se despeja \(g'(y)\).

![Construcción paso a paso de la función potencial F(x, y) = C integrando M respecto a x y determinando g(y) con N](/content/figures/math-editorial/ed-m4-funcion-potencial-pasos.svg)

#### Ejemplos

```pasos
titulo: Resolver \((2xy+3)\,dx + (x^{2}-1)\,dy = 0\)
paso: **Identificar.** \(M = 2xy+3\) y \(N = x^{2}-1\).
paso: **Prueba de exactitud.** \(M_y = 2x\) y \(N_x = 2x\). Iguales: es exacta.
paso: **Integrar \(M\) respecto a \(x\).** \(F = \displaystyle\int (2xy+3)\,dx = x^{2}y + 3x + g(y)\). (La constante puede depender de \(y\): es \(g(y)\).)
paso: **Derivar ese \(F\) respecto a \(y\).** \(F_y = x^{2} + g'(y)\).
paso: **Igualar a \(N\).** \(x^{2} + g'(y) = x^{2} - 1\), de donde \(g'(y) = -1\).
paso: **Integrar \(g'\).** \(g(y) = -y\) (la constante se absorbe en la \(C\) final).
paso: **Escribir \(F\).** \(F = x^{2}y + 3x - y\).
paso: **Solución.** \(x^{2}y + 3x - y = C\).
paso: **Comprobar.** \(F_x = 2xy+3 = M\) y \(F_y = x^{2}-1 = N\). ✓
```

#### Comprueba que funciona

Resuelve \((3x^{2}y+2)\,dx + (x^{3}+4y)\,dy = 0\). Debes verificar \(M_y = N_x = 3x^{2}\), integrar \(M\) para obtener \(F = x^{3}y + 2x + g(y)\), y ajustar con \(N\) hasta \(g(y) = 2y^{2}\). Solución: \(x^{3}y + 2x + 2y^{2} = C\).

### Tema 3: Problemas con valor inicial exactos · Aplicación · 30 min

#### Explicación

Cuando una ecuación exacta \(M(x,y)\,dx + N(x,y)\,dy = 0\) ya está resuelta como curva de nivel \(F(x,y) = C\), imponer una condición inicial \(y(x_0) = y_0\) consiste simplemente en evaluar \(C = F(x_0, y_0)\). La curva implícita resultante pasa exactamente por ese punto.

Como en los capítulos anteriores, una condición \(y(x_0)=y_0\) fija el valor de \(C\): se sustituye el punto en \(F(x,y)=C\).

![Curvas de nivel F(x, y) = C de una ecuación exacta donde el punto inicial (x0, y0) selecciona una única curva F(x0, y0) = C](/content/figures/math-editorial/ed-m4-pvi-curva-nivel.svg)

#### Ejemplos

```pasos
titulo: Resolver \((3x^{2}y+2)\,dx + (x^{3}+4y)\,dy = 0\) con \(y(0)=1\)
paso: **Solución general** (del tema anterior): \(x^{3}y + 2x + 2y^{2} = C\).
paso: **Sustituir el punto \((0,1)\).** \(0^{3}\cdot 1 + 2\cdot 0 + 2\cdot 1^{2} = 2\).
paso: **Fijar \(C\).** \(C = 2\).
paso: **Solución particular.** \(x^{3}y + 2x + 2y^{2} = 2\).
paso: **Comprobar la condición.** En \((0,1)\): \(0 + 0 + 2 = 2\). ✓
```

#### Comprueba que funciona

Con \(x^{2}y + 3x - y = C\) (ecuación del Tema 2) y la condición \(y(1)=0\): sustituye \((1,0)\) para obtener \(0 + 3 - 0 = 3\), así que \(C = 3\) y la solución es \(x^{2}y + 3x - y = 3\).

### Tema 4: Reconocer cuándo NO es exacta · Aplicación · 20 min

#### Explicación

Si \(\partial M/\partial y \ne \partial N/\partial x\), la ecuación **no** es exacta y no existe un \(F\) directo. (En ese caso se busca un factor integrante que la vuelva exacta, tema que amplía Zill en la misma sección; aquí basta con reconocer el caso.)

![Árbol de decisión cuando ∂M/∂y ≠ ∂N/∂x para encontrar un factor integrante μ(x) o μ(y) que vuelva exacta la EDO](/content/figures/math-editorial/ed-m4-no-exacta-factor-integrante.svg)

#### Ejemplos

```pasos
titulo: Probar si \(y\,dx + 2x\,dy = 0\) es exacta
paso: **Identificar.** \(M = y\) y \(N = 2x\).
paso: **Prueba.** \(M_y = 1\) y \(N_x = 2\).
paso: **Comparar.** \(1 \ne 2\): **no es exacta**. (Sí es separable: \(\dfrac{dy}{y} = -\dfrac{dx}{2x}\).)
```

#### Comprueba que funciona

Antes de intentar reconstruir \(F\), siempre aplica primero la prueba \(M_y = N_x\). Si falla, no pierdas tiempo integrando: revisa si la ecuación es separable o lineal.

## Taller 4: Arreglar una ecuación que no es exacta

> **Qué vas a resolver:** \((3xy + y^2)\,dx + (x^2+xy)\,dy = 0\) con \(y(1) = 1\). No pasa la prueba, pero multiplicándola por algo sí. Después compruebas que la solución vive sobre una curva de nivel.

### Paso 1. La prueba

\(M_y = 3x+2y\) y \(N_x = 2x+y\). No son iguales.

### Paso 2. Buscar el multiplicador

Si \(\frac{M_y-N_x}{N}\) depende solo de \(x\), el factor es \(\mu = e^{\int(\cdot)dx}\):

\[
\frac{(3x+2y)-(2x+y)}{x^2+xy} = \frac{x+y}{x(x+y)} = \frac1x \;\Rightarrow\; \mu = e^{\ln x} = x
\]

### Paso 3. Ahora sí es exacta

Multiplicada por \(x\): \(M = 3x^2y+xy^2\) y \(N = x^3+x^2y\). Prueba: \(M_y = 3x^2+2xy\) y \(N_x = 3x^2+2xy\). Iguales.

### Paso 4. La función potencial

- Integra \(M\) en \(x\): \(F = x^3y + \frac{x^2y^2}{2} + g(y)\).
- Deriva en \(y\): \(F_y = x^3+x^2y+g'(y)\). Debe ser \(N\), entonces \(g' = 0\).
- Con \(y(1)=1\): \(C = 1+\frac12 = \frac32\).

\[
x^3y + \tfrac12x^2y^2 = \tfrac32
\]

### Paso 5. Compruébalo

`taller4.py`

```python
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

F = lambda x, y: x**3 * y + x**2 * y**2 / 2
dy = lambda x, y: -(3 * x * y + y**2) / (x**2 + x * y)
x = np.linspace(1, 3, 5)
y = solve_ivp(dy, (1, 3), [1.0], t_eval=x, rtol=1e-10).y[0]
for a, b in zip(x, y):
    print(f"x = {a:.1f}   y = {b:.4f}   F(x, y) = {F(a, b):.6f}")

X, Y = np.meshgrid(np.linspace(0.6, 3, 300), np.linspace(0, 2, 300))
niveles = plt.contour(X, Y, F(X, Y), levels=[0.5, 1.5, 4, 8, 14], colors="#94a3b8", linewidths=1)
plt.clabel(niveles)
fina = np.linspace(1, 3, 200)
sol = solve_ivp(dy, (1, 3), [1.0], t_eval=fina, rtol=1e-10).y[0]
plt.plot(fina, sol, lw=3, label="solución con y(1) = 1")
plt.xlabel("x")
plt.ylabel("y")
plt.legend()
plt.savefig("m4-niveles.png")
```

```bash
python3 taller4.py
```

```salida
x = 1.0   y = 1.0000   F(x, y) = 1.500000
x = 1.5   y = 0.3930   F(x, y) = 1.499999
x = 2.0   y = 0.1794   F(x, y) = 1.499998
x = 2.5   y = 0.0942   F(x, y) = 1.500000
x = 3.0   y = 0.0551   F(x, y) = 1.500000
```

![La solución recorre la curva de nivel de valor 1,5](./figures/m4-niveles.png)

\(F\) no cambia a lo largo de la solución. Es como caminar por una montaña sin subir ni bajar: la solución **es** una curva de nivel.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| El cociente tiene \(y\) | Prueba el otro camino | \(\frac{N_x-M_y}{M}\), si depende solo de \(y\), da \(\mu(y)\). |
| \(g(y)\) depende de \(x\) | La ecuación no era exacta | Repite la prueba después de multiplicar. |
| \(C = 2\) | Olvidaste el \(\frac12\) | \(F(1,1) = 1+\frac12\). |

## Problemas de tu libro

Practica con Zill (9.ª ed.), sección 2.4, los ejercicios de verificación de exactitud y de solución por función potencial. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).

## Autoevaluación del capítulo

```practica
id: edo4-exacta
pregunta: ¿Es exacta la ecuación \((2xy)\,dx + (x^{2}+1)\,dy = 0\)?
opciones:
- No
- [x] Sí, porque \(\partial M/\partial y = \partial N/\partial x = 2x\)
- Solo si \(x=0\)
- Faltan datos
pista: Una ecuación es exacta si \(\partial M/\partial y = \partial N/\partial x\).
paso: \(M=2xy\Rightarrow \partial M/\partial y = 2x\).
paso: \(N=x^{2}+1\Rightarrow \partial N/\partial x = 2x\); coinciden, es exacta.
```

```practica
id: edo4-potencial
pregunta: Para esa ecuación exacta, la función potencial es \(F(x,y)=x^{2}y+y+C\). ¿Cuánto vale \(F(1,2)\) con \(C=0\)?
respuesta: 4
tolerancia: 0
pista: Sustituye \(x=1,\ y=2\).
paso: \(F=x^{2}y+y = (1)(2)+2\).
paso: \(=2+2=4\).
```
