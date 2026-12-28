# Módulo 9: Polos dominantes, polos adicionales y ceros

Un sistema de tercer orden no siempre necesita análisis de tercer orden. Aquí aprendes cuándo se puede aproximar por un segundo orden y cómo un polo o un cero cambian la respuesta.

**Objetivo:** Evaluar cuándo un par de polos complejos es dominante y predecir cualitativamente cómo un polo o cero adicional altera el sobreimpulso y la rapidez.

#### Problema de apertura
Agregaste un compensador que introduce un cero cerca del origen o un tercer polo en \(s = -15\) frente a tus polos dominantes en \(-1 \pm j2\). ¿Cuál de los dos elementos puede disparar el sobreimpulso aunque \(\zeta\) no haya cambiado?

#### Marco teórico y modelo mental
Un sistema de orden superior puede aproximarse por un segundo orden dominante cuando los polos adicionales están al menos 5 veces más lejos del eje imaginario que los polos dominantes. Sin embargo, un polo adicional cercano frena la respuesta y reduce el sobreimpulso, mientras que un cero cercano al origen puede incrementar fuertemente el sobreimpulso (o provocar respuesta inversa si está en el semiplano derecho).

**Vienes de:** [Módulo 8: Sistemas de segundo orden](/curso/control-1/8).

**Sigues con:** [Módulo 10: Error en estado estacionario](/curso/control-1/10).

### Antes de empezar: el problema en palabras y los símbolos

En una fila de personas que caminan juntas, el grupo avanza a la velocidad del más lento. En un sistema con varios polos pasa igual: el que está más cerca del eje imaginario tarda más en apagarse y **manda**. Los demás se pueden ignorar si son bastante más rápidos.

| Símbolo | Qué es |
|---|---|
| \(\operatorname{Re}(s)\) | Parte real del polo: qué tan rápido se apaga |
| Polo dominante | El de parte real más pequeña (en tamaño) |
| Cero | No agrega un modo nuevo, pero cambia cuánto pesa cada uno |

### Tema 1: Polos dominantes

#### Explicación

En la descomposición en fracciones parciales, cada polo aporta un término \(A_i e^{s_i t}\). El que decae más lento domina la respuesta.

**Criterio práctico.** Un polo \(s_1\) domina sobre \(s_2\) si su parte real es al menos 5 veces menor en magnitud:

\[
\begin{aligned}
\frac{|\operatorname{Re}(s_2)|}{|\operatorname{Re}(s_1)|} \ge 5
\end{aligned}
\]

Entonces \(e^{\operatorname{Re}(s_2)t}\) se extingue mucho antes y el sistema se aproxima por el polo dominante.

**Por qué 5 y no 2.** Con una relación de 5, el término rápido decae a \(e^{-5}=0.0067\) cuando el lento aún vale \(e^{-1}=0.368\): aporta menos del 2%. Con relación 2, todavía pesa.

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{100}{(s+10)(s^2+2s+100)}\). Los polos del segundo orden están en \(-1\pm j9.95\); el polo adicional, en \(-10\). Relación \(10/1=10\): el polo de \(-10\) es no dominante.

Aproximación:

\[
\begin{aligned}
G(s) &\approx \frac{100}{10(s^2+2s+100)} = \frac{10}{s^2+2s+100}
\end{aligned}
\]

El factor 10 sale de evaluar el polo adicional en \(s=0\): \((0+10)=10\). La ganancia de continua se conserva.

![Polos dominantes y polo adicional en el plano \(s\)](/content/figures/control-1/polos-dominantes.svg)

**Ejercicio 1 (Nivel 1 · Básico)**

¿Se puede aproximar \(G(s)=\dfrac{20}{(s+2)(s^2+4s+20)}\) por su segundo orden?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Los polos del segundo orden tienen parte real \(-2\), igual que el polo adicional. La relación es 1: el polo adicional no es despreciable. La aproximación fallaría.
- **Comprobación:** La relación \(|\operatorname{Re}(s_{\text{adic}})| / |\operatorname{Re}(s_{\text{dom}})| = 2/2 = 1 < 5\), por lo que el término \(e^{-2t}\) del polo real decae al mismo ritmo que la envolvente oscilatoria. \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 2 · Aplicación)**

Aproxima \(G(s)=\dfrac{50}{(s+20)(s^2+2s+50)}\) y calcula \(M_p\) del modelo reducido.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Criterio de polo dominante (\(|\operatorname{Re}(s_{\text{adic}})| / |\operatorname{Re}(s_{\text{dom}})| \ge 5\)) conservando la ganancia de continua \(G(0)\), seguido de la fórmula de \(M_p\).
- **Paso 1 · Planteamiento:** Relación \(20/1=20 \ge 5\): se desprecia el polo de \(-20\) evaluando \((s+20)|_{s=0}=20\).
\[
\begin{aligned}
G(s) &\approx \frac{50}{20(s^2+2s+50)} = \frac{2.5}{s^2+2s+50} \\
\omega_n &= \sqrt{50}=7.071, \qquad \zeta=\frac{2}{2(7.071)}=0.141 \\
M_p &= e^{-\pi(0.141)/\sqrt{0.98}} = e^{-0.447}=0.639=63.9\%
\end{aligned}
\]
- **Comprobación:** La ganancia DC original es \(G(0)=50/(20\cdot 50)=0.05\), y la del modelo reducido es \(2.5/50=0.05\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Polos dominantes»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Efecto de un polo adicional

#### Explicación

Un polo adicional en \(-p\) agrega una exponencial rápida y **reduce** el sobrepico, porque suaviza el arranque. Su efecto es notable si \(p\) no está mucho más a la izquierda que los polos dominantes.

**Regla de ingeniería.** Si \(p\ge 5|\operatorname{Re}(s_{\text{dom}})|\), el polo se ignora. Si está entre 2 y 5 veces, se nota pero se puede corregir. Si está cerca, hay que analizar el sistema completo.

#### Ejemplos

**Ejemplo resuelto.** Compara el sobrepico de \(G_2=\dfrac{100}{s^2+2s+100}\) con \(G_3=\dfrac{100\cdot10}{(s+10)(s^2+2s+100)}\).

Para \(G_2\): \(\zeta=0.1\), \(M_p=e^{-\pi(0.1)/\sqrt{0.99}}=e^{-0.3157}=72.9\%\).

Para \(G_3\), el polo en \(-10\) reduce el sobrepico real a aproximadamente \(49\%\). No se calcula con la fórmula de segundo orden: se simula o se obtiene la respuesta completa.

**Ejercicio 3 (Nivel 2 · Aplicación)**

¿Qué pasa con el sobrepico si el polo adicional se mueve de \(-10\) a \(-2\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La dinámica de un sistema LTI está gobernada por los polos de su función de transferencia en lazo cerrado: la parte real \(-\sigma\) fija la rapidez de decaimiento (\(t_s \approx 4/\sigma\)) y la parte imaginaria \(\omega_d\) fija la oscilación. Todos los polos deben tener \(\operatorname{Re}(s) < 0\) para estabilidad.
- **Paso 1 · Planteamiento:** Al acercarse a los polos dominantes, el polo adicional pesa más y reduce aún más el sobrepico, pero también hace más lenta la respuesta.
- **Paso 2 · Despeje y cálculo:** Ya no se puede aproximar por segundo orden.
- **Comprobación:** Todos los polos siguen en el semiplano izquierdo, pero el polo en \(-2\) ya tiene magnitud comparable a la de los polos dominantes y atenúa la componente derivativa/oscilatoria.

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Efecto de un polo adicional»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Efecto de un cero

#### Explicación

Un cero en \(-z\) agrega un término derivativo en la respuesta: adelanta y **aumenta** el sobrepico si está cerca del origen.

Forma normalizada con ganancia de continua 1:

\[
\begin{aligned}
G(s) &= \frac{s+z}{z}\cdot\frac{\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}
\end{aligned}
\]

**Por qué aumenta el sobrepico.** El cero aporta \((s+z)/z=1+s/z\): una componente proporcional a la derivada. La derivada de la salida es máxima justo antes del pico, así que el cero refuerza el pico.

**Cero de fase no mínima.** Un cero en el semiplano derecho (\(s=+z\)) produce una respuesta inversa al inicio: la salida primero va en dirección contraria y luego corrige. Es el comportamiento de sistemas con retardo o de algunos procesos térmicos y de nivel.

\[
\begin{aligned}
G_{\text{RHP}}(s) &= \frac{-s+z}{z}\cdot\frac{\omega_n^2}{s^2+2\zeta\omega_n s+\omega_n^2}
\end{aligned}
\]

Ese cero no se puede cancelar con un polo inestable sin perder estabilidad interna; limita la ganancia alcanzable.

![Efecto de un cero en la respuesta al escalón](/content/figures/control-1/efecto-cero.svg)

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{s+1}{1}\cdot\dfrac{100}{s^2+2s+100}\). El cero en \(-1\) está muy cerca del origen comparado con \(\omega_n=10\): el sobrepico supera ampliamente el \(72.9\%\) del segundo orden sin cero.

**Ejercicio 4 (Nivel 2 · Aplicación)**

¿Qué cero produce subrespuesta inicial: \(s+2\) o \(s-2\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Efecto de un cero de fase no mínima (ubicado en el semiplano derecho, \(\operatorname{Re}(s)>0\)) en la respuesta inicial al escalón.
- **Paso 1 · Planteamiento:** El cero \(s-2\) está en el semiplano derecho (\(s=+2\)): es de fase no mínima y produce subrespuesta inicial (respuesta inversa).
- **Paso 2 · Comparación:** El cero \(s+2\), en el semiplano izquierdo (\(s=-2\)), adelanta la respuesta sin invertir el sentido inicial.
- **Comprobación:** Por el teorema del valor inicial, para \(G(s)=\frac{-s+2}{2(s+1)(s+4)}\) (con \(G(0)>0\)), la pendiente inicial del escalón es \(\dot y(0^+)=\lim_{s\to\infty} s^2 \cdot \frac{G(s)}{s} = -\frac{1}{2} < 0\), confirmando el arranque inverso.

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un sistema tiene \(G(s)=\dfrac{10(s+5)}{(s+1)(s+10)}\). Identifica polos, ceros y decide si el polo de \(-10\) es dominante.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Identificación de polos y ceros, criterio de polo dominante y análisis del residuo cuando existe un cero cercano.
- **Mapa de la pregunta — TE PIDEN:** Los polos, ceros y el análisis de dominancia.
Polos en \(-1\) y \(-10\); cero en \(-5\). El polo dominante es \(-1\). El polo de \(-10\) está 10 veces más a la izquierda: es no dominante para la dinámica lenta, pero el cero de \(-5\) está entre ambos y sí modifica la respuesta. La aproximación por primer orden con el polo \(-1\) es válida solo en régimen muy lento.
- **Comprobación:** En fracciones parciales para escalón unitario, \(Y(s)=\frac{10(s+5)}{s(s+1)(s+10)} = \frac{5}{s} - \frac{40/9}{s+1} - \frac{5/9}{s+10}\): el residuo de \(-10\) es \(8\) veces menor y decae \(10\) veces más rápido. \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 5; Nise, *Sistemas de control moderno*, Cap. 4.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Efecto de un cero»:** revisa signos, unidades y cada paso algebraico.

## Taller 9: ¿Cuándo se puede borrar un polo?

> **Qué vas a resolver:** un segundo orden con polos en \(-1\pm2j\) recibe un tercer polo que alejas poco a poco. Mides el error de ignorarlo y ves qué hace un cero en el mismo sitio.

### Paso 1. Borrar bien

\(G(s) = \frac{5p}{(s+p)(s^2+2s+5)}\). Para borrar \((s+p)\), se reemplaza por su valor en \(s=0\), que es \(p\). Queda \(\frac{5}{s^2+2s+5}\), con la misma ganancia: 1. Si solo tachas el factor, la respuesta sale multiplicada por \(p\).

### Paso 2. Lo que debe dar

Para \(s^2+2s+5\): \(\omega_n = 2.236\), \(\zeta = 0.447\) y \(M_p = e^{-\pi\cdot0.447/0.894} = 20.8\ \%\).

### Paso 3. Compruébalo

`taller9.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

t = np.linspace(0, 7, 3000)
base = [1, 2, 5]
_, y0 = step(lti([5], base), T=t)
print(f"solo los dominantes: sobrepico = {100 * (y0.max() - 1):.1f} %")
for p in (1, 2, 5, 10):
    _, y = step(lti([5 * p], np.polymul([1, p], base)), T=t)
    print(f"polo extra en -{p:<2d}: sobrepico = {max(0, 100 * (y.max() - 1)):4.1f} %   error por ignorarlo = {100 * abs(y - y0).max():.0f} %")
    if p in (1, 5):
        plt.plot(t, y, label=f"polo extra en −{p}")
for c in (1, 5):
    _, y = step(lti([5 / c, 5], base), T=t)
    print(f"cero en -{c}: sobrepico = {100 * (y.max() - 1):.1f} %")
    if c == 1:
        plt.plot(t, y, label="cero en −1")
plt.plot(t, y0, "k--", label="solo los dominantes")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m9-polos.png")
```

```bash
python3 taller9.py
```

```salida
solo los dominantes: sobrepico = 20.8 %
polo extra en -1 : sobrepico =  0.0 %   error por ignorarlo = 66 %
polo extra en -2 : sobrepico =  9.3 %   error por ignorarlo = 46 %
polo extra en -5 : sobrepico = 18.4 %   error por ignorarlo = 23 %
polo extra en -10: sobrepico = 20.2 %   error por ignorarlo = 13 %
cero en -1: sobrepico = 91.2 %
cero en -5: sobrepico = 23.4 %
```

![Un polo cercano frena la respuesta; un cero en el mismo lugar la dispara](./figures/m9-polos.png)

Mira las columnas de la salida. A 5 veces de distancia, el sobrepico casi no cambia, pero durante la subida la diferencia todavía llega al 23 %. La regla sirve para un primer diseño, no para el informe final. El cero hace lo contrario que el polo: acelera y aumenta el sobrepico.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| El modelo reducido llega a 0.2 | Tachaste el polo sin conservar la ganancia | Reemplaza \((s+p)\) por \(p\). |
| Llamaste dominante al polo de −10 | Miraste el más grande | Domina el más **cercano** al eje imaginario. |
| Un cero en +1 «mejora» la respuesta | Es de fase no mínima | La salida arranca al revés: compruébalo cambiando el signo en el programa. |

## Autoevaluación interactiva

```practica
id: c1m9-dom
pregunta: ¿Cuál es el polo dominante de un sistema?
opciones:
- [x] El más cercano al eje imaginario (el que decae más lento)
- El más alejado a la izquierda
- El que tiene parte imaginaria mayor
- Siempre el del numerador
pista: Domina quien decae más lento.
solucion: El polo con parte real menos negativa decae más lento y domina la respuesta.
paso: El polo con parte real menos negativa decae más lento y domina la respuesta.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: c1m9-extra
pregunta: Un polo adicional 10 veces más alejado que el dominante…
opciones:
- [x] apenas afecta la respuesta
- la vuelve inestable
- duplica el sobreimpulso
- elimina el polo dominante
pista: Más lejos = decae mucho más rápido.
solucion: Decae ~10 veces más rápido, así que su efecto es casi despreciable.
paso: Decae ~10 veces más rápido, así que su efecto es casi despreciable.
paso: Verifica unidades y consistencia del resultado.
```
