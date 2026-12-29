# Módulo 11: Métodos numéricos (Euler y Runge-Kutta)

**Objetivo:** aproximar la solución de un problema de valor inicial paso a paso cuando no hay fórmula cerrada, usando el método de Euler, Euler mejorado y Runge-Kutta de cuarto orden.

**Vienes de:** [Módulo 10: Soluciones en serie de potencias](/curso/ecuaciones-diferenciales/10).

> 📖 **Lee en tu libro:** Zill, *Ecuaciones diferenciales con aplicaciones de modelado* (9.ª ed.), capítulo 9 «Soluciones numéricas de ecuaciones diferenciales ordinarias». (Todos los valores de abajo están verificados con cálculo.)

**Necesitas:** la idea de pendiente como derivada ([Cálculo, capítulo 1](/curso/calculo/1)). Muchas ecuaciones reales no tienen solución elemental: los métodos numéricos las resuelven de forma aproximada, y son los que corren dentro de todo simulador.

**Al terminar podrás:**
- Avanzar la solución un paso con el método de Euler.
- Mejorar la estimación promediando pendientes (Euler mejorado).
- Aplicar Runge-Kutta de cuarto orden, el estándar práctico.
- Entender cómo el tamaño del paso afecta el error.

## Aprende construyendo

### Tema 1: El método de Euler · Aplicación · 40 min

#### Explicación

Dado \(y'=f(t,y)\) con \(y(t_0)=y_0\), el **método de Euler** avanza en pasos de tamaño \(h\) usando la pendiente en el punto actual (Zill, sección 9.1):

\[
\boxed{y_{n+1}=y_n+h\,f(t_n,y_n)}
\]

La idea es geométrica: sigues la recta tangente durante un tramo corto \(h\), llegas a un punto nuevo, y desde ahí vuelves a calcular la pendiente. Es rápido y simple, pero acumula error: la tangente se aleja de la curva real en cada paso.

![Método numérico de Euler: aproximación poligonal avanzando por la tangente y_(n+1) = y_n + h f(x_n, y_n) y acumulación de error](/content/figures/math-editorial/ed-m11-metodo-euler.svg)

#### Ejemplos

```pasos
titulo: Un paso de Euler para y' = y, y(0)=1, h=0.1
paso: La pendiente en el punto inicial es \(f=y_0=1\).
paso: Avanza: \(y_1=y_0+h\cdot f=1+0{,}1\cdot 1\).
paso: Resulta \(y_1=1{,}1\).
paso: El valor exacto es \(e^{0{,}1}=1{,}10517\): el error es pequeño pero no nulo.
```

```practica
id: num-euler
pregunta: Un paso de Euler para \(y'=-2y\), con \(y(0)=1\) y \(h=0{,}1\). ¿Cuánto vale \(y_1\)?
respuesta: 0.8
unidad:
tolerancia: 1%
pista: \(y_1=y_0+h\,f\) con \(f=-2y_0\).
paso: La pendiente inicial es \(f=-2\cdot 1=-2\).
paso: Avanza: \(y_1=1+0{,}1\cdot(-2)=0{,}8\).
```

#### Comprueba que funciona

Para \(y'=y\) con \(h=0{,}1\), Euler da \(y_1=1{,}1\) frente al exacto \(1{,}10517\). El error viene de seguir la tangente en vez de la curva; con un paso más pequeño, el error baja.

### Tema 2: El método de Euler mejorado · Integración · 40 min

#### Explicación

El **método de Euler mejorado** (o de Heun) corrige el defecto de Euler usando el promedio de dos pendientes: la del punto inicial y la del punto al que Euler apuntaba (Zill, sección 9.1):

\[
\boxed{y_{n+1}=y_n+\frac{h}{2}\big(k_1+k_2\big)}
\]

donde \(k_1=f(t_n,y_n)\) es la pendiente inicial y \(k_2=f(t_n+h,\;y_n+h\,k_1)\) es la pendiente en el punto predicho por Euler. Promediar las dos captura mejor la curvatura, así que el error cae mucho más rápido que en Euler simple.

![Método de Euler mejorado (Heun): predictor-corrector promediando las pendientes inicial k1 y predicha k2 para lograr error O(h²)](/content/figures/math-editorial/ed-m11-euler-mejorado-heun.svg)

#### Ejemplos

```pasos
titulo: Un paso de Euler mejorado para y' = y, y(0)=1, h=0.1
paso: La pendiente inicial es \(k_1=1\).
paso: El punto predicho por Euler es \(y_0+h k_1=1{,}1\).
paso: La pendiente allí es \(k_2=1{,}1\).
paso: Promedia: \(y_1=1+\tfrac{0{,}1}{2}(1+1{,}1)=1{,}105\).
paso: El exacto es \(1{,}10517\): mucho más cerca que el \(1{,}1\) de Euler.
```

```practica
id: num-heun
pregunta: En Euler mejorado para \(y'=y\), \(y(0)=1\), \(h=0{,}1\): las pendientes son \(k_1=1\) y \(k_2=1{,}1\). ¿Cuánto vale \(y_1=y_0+\tfrac{h}{2}(k_1+k_2)\)?
respuesta: 1.105
unidad:
tolerancia: 0.5%
pista: Promedia las pendientes y multiplica por \(h\).
paso: La media por el paso es \(\tfrac{0{,}1}{2}(1+1{,}1)=0{,}105\).
paso: Suma al valor inicial: \(y_1=1+0{,}105=1{,}105\).
```

#### Comprueba que funciona

Euler dio \(1{,}1\) y Euler mejorado da \(1{,}105\), frente al exacto \(1{,}10517\). Promediar dos pendientes acercó la estimación casi al valor real con el mismo paso.

### Tema 3: Runge-Kutta de cuarto orden · Integración · 45 min

#### Explicación

![Comparación numérica entre solución exacta, Euler y Runge-Kutta 4](/content/figures/math-editorial/edo-euler-rk4.svg)

Observa que con el mismo paso `h = 0.5`, Euler se queda corto en `5.06` mientras RK4 casi toca la curva exacta `7.39`.

El método de **Runge-Kutta de cuarto orden (RK4)** es el estándar práctico: combina cuatro pendientes por paso con pesos cuidadosos (Zill, sección 9.2):

\[
\boxed{y_{n+1}=y_n+\frac{h}{6}\big(k_1+2k_2+2k_3+k_4\big)}
\]

Las cuatro pendientes se evalúan al inicio, dos veces en el medio y una al final del intervalo. El resultado es muy preciso: con el mismo paso \(h\), RK4 suele dar varios decimales correctos donde Euler apenas acierta uno. Por eso es el motor de la mayoría de los simuladores.

#### Ejemplos

```pasos
titulo: Un paso de RK4 para y' = y, y(0)=1, h=0.1
paso: Evalúa la pendiente inicial \(k_1=1\).
paso: Evalúa dos pendientes intermedias \(k_2\approx 1{,}05\) y \(k_3\approx 1{,}0525\).
paso: Evalúa la pendiente final \(k_4\approx 1{,}1053\).
paso: Combina con pesos \(1,2,2,1\): \(y_1=1{,}105171\).
paso: El exacto es \(e^{0{,}1}=1{,}105171\): coincide en seis decimales.
```

```practica
id: num-rk4
pregunta: Para \(y'=y\), \(y(0)=1\), \(h=0{,}1\), RK4 da \(y_1=1{,}105171\). El valor exacto es \(e^{0{,}1}\). ¿Cuánto es \(e^{0{,}1}\) redondeado a 4 decimales?
respuesta: 1.1052
unidad:
tolerancia: 0.1%
pista: \(e^{0{,}1}\) con calculadora.
paso: \(e^{0{,}1}=1{,}10517\ldots\)
paso: Redondeado a 4 decimales es \(1{,}1052\), que coincide con RK4.
```

#### Comprueba que funciona

Para el mismo problema y el mismo paso, Euler da \(1{,}1\), Euler mejorado \(1{,}105\) y RK4 \(1{,}105171\): cada método añade precisión a costa de más cálculo por paso. RK4 acierta seis decimales donde Euler acierta uno.

## Taller 11: Tres métodos, el mismo problema

> **Qué vas a resolver:** \(y' = -2y+t\), \(y(0)=1\), un paso a mano con cada método, y una medición de cuánto mejora cada uno al achicar el paso.

### Paso 1. La solución exacta, para comparar

Por factor integrante: \(y = \frac t2-\frac14+\frac54e^{-2t}\). En \(t=0{,}2\): \(0{,}1-0{,}25+0{,}83790 = 0{,}68790\).

### Paso 2. Un paso con \(h=0{,}2\)

**Euler.** \(k_1 = -2(1)+0 = -2\). \(y = 1+0{,}2(-2) = 0{,}6\).

**Euler mejorado.** \(k_2 = -2(0{,}6)+0{,}2 = -1\). Promedio: \(-1{,}5\). \(y = 1-0{,}3 = 0{,}7\).

**RK4.**

- \(k_1 = -2\)
- \(k_2\) a medio paso: \(y = 1-0{,}2 = 0{,}8\); \(-1{,}6+0{,}1 = -1{,}5\)
- \(k_3\) otra vez a medio paso: \(y = 1-0{,}15 = 0{,}85\); \(-1{,}7+0{,}1 = -1{,}6\)
- \(k_4\) al final: \(y = 1-0{,}32 = 0{,}68\); \(-1{,}36+0{,}2 = -1{,}16\)
- \(y = 1+\frac{0{,}2}{6}(-2-3-3{,}2-1{,}16) = 1-0{,}312 = 0{,}688\)

### Paso 3. Compruébalo

`taller11.py`

```python
import numpy as np
import matplotlib.pyplot as plt

f = lambda t, y: -2 * y + t
exacta = lambda t: t / 2 - 0.25 + 1.25 * np.exp(-2 * t)

def euler(t, y, h):
    return y + h * f(t, y)
def mejorado(t, y, h):
    k1 = f(t, y)
    return y + h / 2 * (k1 + f(t + h, y + h * k1))
def rk4(t, y, h):
    k1 = f(t, y)
    k2 = f(t + h / 2, y + h / 2 * k1)
    k3 = f(t + h / 2, y + h / 2 * k2)
    k4 = f(t + h, y + h * k3)
    return y + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)

pasos = [0.2, 0.1, 0.05, 0.025]
for nombre, metodo in (("Euler", euler), ("mejorado", mejorado), ("RK4", rk4)):
    errores = []
    for h in pasos:
        y = 1.0
        for k in range(round(2 / h)):
            y = metodo(k * h, y, h)
        errores.append(abs(y - exacta(2)))
    print(f"{nombre:>8}: un paso = {metodo(0, 1.0, 0.2):.5f}   error en t=2: " + "  ".join(f"{e:.1e}" for e in errores) + f"   al partir h: ÷{errores[2] / errores[3]:.0f}")
    plt.loglog(pasos, errores, "o-", label=nombre)
plt.xlabel("tamaño del paso h")
plt.ylabel("error")
plt.legend()
plt.savefig("m11-errores.png")
```

```bash
python3 taller11.py
```

```salida
   Euler: un paso = 0.60000   error en t=2: 1.5e-02  8.5e-03  4.4e-03  2.3e-03   al partir h: ÷2
mejorado: un paso = 0.70000   error en t=2: 3.5e-03  7.2e-04  1.7e-04  4.0e-05   al partir h: ÷4
     RK4: un paso = 0.68800   error en t=2: 2.7e-05  1.4e-06  8.3e-08  5.0e-09   al partir h: ÷17
```

![Al achicar el paso, el error de RK4 baja mucho más rápido que el de Euler](./figures/m11-errores.png)

La última columna es la clave. Al partir \(h\) por la mitad, el error de Euler se divide entre 2, el del mejorado entre 4 y el de RK4 entre cerca de 16. Por eso RK4 gana aunque cada paso cueste cuatro cuentas.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(k_2 = -1{,}5\) en Euler mejorado | Usaste medio paso | \(k_2\) se evalúa al **final** del paso, con \(y=0{,}6\). |
| RK4 da 0,69 | Sumaste sin los pesos 1-2-2-1 | Divide entre 6 después de aplicar los pesos. |
| Los valores oscilan y crecen | \(h\) demasiado grande | Aquí Euler se vuelve inestable con \(h>1\): achica el paso. |

## Problemas de tu libro

Practica con Zill (9.ª ed.), capítulo 9: avanzar varios pasos con Euler, Euler mejorado y RK4, y comparar con la solución exacta para medir el error. Las respuestas de los impares están en el solucionario de tu biblioteca (`53_Libros/Matemáticas`, en Drive o el disco Toshiba).
