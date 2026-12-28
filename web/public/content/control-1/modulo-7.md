# Módulo 7: Sistemas de primer orden y retardo

Vas a deducir la respuesta al escalón, la rampa y el impulso de un primer orden, y a leer \(K\), \(\tau\) y el retardo directamente de una gráfica.

**Objetivo:** Calcular ganancia DC, constante de tiempo \(\tau\), tiempo de establecimiento y efecto de retardos de transporte en sistemas de primer orden.

#### Problema de apertura
Mides la respuesta al escalón de un tanque térmico: tarda \(12\,\text{s}\) en alcanzar el \(63.2\%\) de su cambio final. ¿Cuánto tiempo tardará en estabilizarse dentro del \(2\%\) y qué cambia si la tubería agrega un retardo puro?

#### Marco teórico y modelo mental
Un sistema de primer orden \(G(s)=\frac{K}{\tau s+1}\) se caracteriza por su ganancia estática \(K\) y su constante de tiempo \(\tau\). Si existe un retardo de transporte \(e^{-Ts}\), la forma exponencial no cambia, pero la respuesta se desplaza \(T\) segundos y la fase cae linealmente con la frecuencia.

**Vienes de:** [Módulo 6: Linealización](/curso/control-1/6).

**Sigues con:** [Módulo 8: Sistemas de segundo orden](/curso/control-1/8).

### Antes de empezar: el problema en palabras y los símbolos

Una taza de café que se enfría, un tanque que se llena, un capacitor que se carga: todos hacen la misma curva. Empieza rápido y se va calmando. Con **dos números** queda descrita: a dónde llega (\(K\)) y qué tan rápido (\(\tau\)). Si además tarda en reaccionar, hace falta un tercero: el retardo (\(T\)).

| Símbolo | Cómo se lee en una gráfica |
|---|---|
| \(K\) | Cuánto subió la salida ÷ cuánto subió la entrada |
| \(T\) | Tiempo muerto: desde que cambió la entrada hasta que se mueve la salida |
| \(\tau\) | Desde que empieza a moverse hasta el 63.2 % de la subida |

### Tema 1: Forma estándar: K y τ

#### Explicación

Todo primer orden se escribe

\[
\begin{aligned}
G(s) &= \frac{K}{\tau s+1}
\end{aligned}
\]

**De dónde sale.** La ecuación diferencial \(\tau\dot y+y=Ku\) se transforma:

\[
\begin{aligned}
(\tau s+1)Y(s) &= KU(s) \implies G(s)=\frac{Y}{U}=\frac{K}{\tau s+1}
\end{aligned}
\]

- \(K=G(0)\): ganancia de continua (valor final por unidad de entrada).
- \(\tau\): constante de tiempo, en segundos. Polo en \(s=-1/\tau\).

#### Ejemplos

**Ejemplo.** \(G(s)=\dfrac{8}{4s+2}\). Se normaliza dividiendo por 2:

\[
\begin{aligned}
G(s) &= \frac{4}{2s+1} \implies K=4, \quad \tau=2\,\text{s}, \quad \text{polo en } -0.5
\end{aligned}
\]

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Forma estándar: K y τ»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Respuestas al escalón, la rampa y el impulso

#### Explicación

**Escalón de amplitud \(A\).** \(U(s)=A/s\):

\[
\begin{aligned}
Y(s) &= \frac{AK}{s(\tau s+1)} = AK\left(\frac{1}{s}-\frac{\tau}{\tau s+1}\right) \\
y(t) &= AK\left(1-e^{-t/\tau}\right), \qquad t\ge0
\end{aligned}
\]

**Por qué en \(t=\tau\) se llega al 63.2%.** Evaluando:

\[
\begin{aligned}
y(\tau) &= AK(1-e^{-1}) = AK(0.6321)
\end{aligned}
\]

Es una propiedad de la exponencial, no una regla empírica. A \(3\tau\) se alcanza el 95.0%; a \(4\tau\), el 98.2% (criterio de establecimiento al 2%).

**Rampa.** \(U(s)=A/s^2\):

\[
\begin{aligned}
Y(s) &= \frac{AK}{s^2(\tau s+1)} \implies y(t)=AK\left(t-\tau+\tau e^{-t/\tau}\right)
\end{aligned}
\]

En régimen, la salida sube con pendiente \(AK\) y va \(\tau\) segundos atrás: la distancia vertical con la recta \(AKt\) es \(AK\tau\). Con \(K=1\), ese es el error de seguimiento: \(A\tau\).

**Impulso.** \(U(s)=A\):

\[
\begin{aligned}
Y(s) &= \frac{AK}{\tau s+1} \implies y(t)=\frac{AK}{\tau}e^{-t/\tau}
\end{aligned}
\]

![Respuesta al escalón de un primer orden: \(63.2\%\) en \(t=\tau\)](/content/figures/control-1/primer-orden-escalon.svg)

#### Ejemplos

**Ejemplo resuelto.** Para \(G(s)=\dfrac{4}{2s+1}\), halla \(y(t)\) ante un escalón de 3 y el valor en \(t=2\,\text{s}\).

\[
\begin{aligned}
y(t) &= 3(4)\left(1-e^{-t/2}\right) = 12\left(1-e^{-t/2}\right) \\
y(2) &= 12(1-e^{-1}) = 12(0.6321) = 7.585
\end{aligned}
\]

El valor final es 12; en una constante de tiempo ya se recorrió el 63.2%.

**Ejercicio 1 (Nivel 1 · Básico)**

Escribe \(K\) y \(\tau\) de \(G(s)=\dfrac{10}{5s+1}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
K=10, \qquad \tau=5\,\text{s}, \qquad \text{polo en } s=-0.2
\end{aligned}
\]
- **Comprobación:** El polo \(s=-1/\tau=-0.2<0\) confirma estabilidad y \(G(0)=10\). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

¿Qué porcentaje del valor final se alcanza a \(2\tau\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
1-e^{-2} &= 1-0.1353 = 0.8647 = 86.5\%
\end{aligned}
\]
- **Comprobación:** Está entre el \(63.2\%\) de \(t=\tau\) y el \(95.0\%\) de \(t=3\tau\), como corresponde a una exponencial creciente. \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Respuestas al escalón, la rampa y el impulso»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Retardo o tiempo muerto

#### Explicación

Un retardo de transporte \(T\) no cambia la forma de la respuesta: la desplaza.

\[
\begin{aligned}
G(s) &= \frac{K e^{-Ts}}{\tau s+1}
\end{aligned}
\]

Ante un escalón:

\[
\begin{aligned}
y(t) &= 0 \quad (t<T), \qquad y(t)=AK\left(1-e^{-(t-T)/\tau}\right) \quad (t\ge T)
\end{aligned}
\]

**Por qué no es un polo.** Un polo en \(-1/T\) produce una exponencial; el retardo produce un desplazamiento puro. En fase, el retardo aporta \(-ωT\) radianes, que crece sin límite; un polo se satura en \(-90^\circ\). A baja frecuencia se parecen; en estabilidad, no.

**Aproximación de Padé (primer orden).** Para analizar en frecuencia se usa

\[
\begin{aligned}
e^{-Ts} &\approx \frac{1-Ts/2}{1+Ts/2}
\end{aligned}
\]

Es una aproximación: introduce un cero en \(2/T\) que no existe físicamente.

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{3e^{-2s}}{s+3}\). Se normaliza: \(G=\dfrac{1\cdot e^{-2s}}{s/3+1}\), \(K=1\), \(\tau=1/3\,\text{s}\), \(T=2\,\text{s}\).

\[
\begin{aligned}
y(t) &= 1-e^{-3(t-2)}, \qquad t\ge2
\end{aligned}
\]

**Ejercicio 3 (Nivel 2 · Aplicación)**

Para el ejemplo, calcula \(y(2.5)\) ante un escalón unitario.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
y(2.5) &= 1-e^{-3(0.5)} = 1-e^{-1.5} = 1-0.2231 = 0.7769
\end{aligned}
\]
- **Comprobación:** Como \(2.5\,\text{s} > T=2\,\text{s}\), han transcurrido \(0.5\,\text{s}=1.5\tau\) desde el arranque, por lo que está por encima del \(63.2\%\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Retardo o tiempo muerto»:** revisa signos, unidades y cada paso algebraico.

### Tema 4: Identificación desde una gráfica

#### Explicación

Para identificar un primer orden con retardo:

1. **Valor final** \(y_\infty\): da \(K=y_\infty/A\).
2. **Inicio del movimiento** \(T\): el retardo.
3. **63.2% de \(y_\infty\)**: ocurre en \(t=T+\tau\), así que \(\tau=t_{63.2}-T\).
4. **Verificación**: a \(T+3\tau\) debe estar en el 95%.

#### Ejemplos

**Ejemplo resuelto.** Un escalón de amplitud 2 produce una salida que arranca en \(t=0.4\,\text{s}\), llega a 10 y pasa por 6.32 en \(t=1.5\,\text{s}\).

\[
\begin{aligned}
K &= \frac{10}{2}=5, \qquad T=0.4\,\text{s} \\
\tau &= 1.5-0.4 = 1.1\,\text{s} \\
G(s) &= \frac{5e^{-0.4s}}{1.1s+1}
\end{aligned}
\]

**Ejercicio 4 (Nivel 2 · Aplicación)**

Una planta responde a un escalón de 4 con valor final 20, retardo 0.2 s y \(\tau=0.8\,\text{s}\). Escribe \(G(s)\) y calcula \(y(2\,\text{s})\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Respuesta al escalón de un primer orden con retardo: \(y(t)=AK\left(1-e^{-(t-T)/\tau}\right)\) para \(t\ge T\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
K &= \frac{20}{4}=5, \qquad G(s)=\frac{5e^{-0.2s}}{0.8s+1} \\
y(2) &= 20\left(1-e^{-(2-0.2)/0.8}\right) = 20\left(1-e^{-2.25}\right) = 20(0.8946)=17.89
\end{aligned}
\]
- **Comprobación:** En \(t=T+\tau=1\,\text{s}\) vale \(12.64\) (\(63.2\%\)) y en \(t=T+3\tau=2.6\,\text{s}\) vale \(19\) (\(95\%\)); en \(t=2\,\text{s}\) está entre ambos (\(17.89\)). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un horno se modela como \(G(s)=\dfrac{2e^{-5s}}{10s+1}\). Se aplica un escalón de \(50\,^\circ\text{C}\). ¿Cuándo llega al 95% del valor final?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Criterio del \(95\%\) para un primer orden con retardo puro \(T\): \(t_{95\%}=T+3\tau\).
- **Mapa de la pregunta — TE PIDEN:** El instante de tiempo en que la salida alcanza el \(95\%\) del valor final.
\[
\begin{aligned}
y_\infty &= 2(50)=100\,^\circ\text{C} \\
95\% &: t = T+3\tau = 5+30 = 35\,\text{s}
\end{aligned}
\]

A los \(35\,\text{s}\) del escalón, no a los \(30\): el retardo se suma.
- **Comprobación:** Evaluando \(y(35)=100(1-e^{-(35-5)/10})=100(1-e^{-3})=95.02\,^\circ\text{C}\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 4; Nise, *Sistemas de control moderno*, Cap. 4.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Identificación desde una gráfica»:** revisa signos, unidades y cada paso algebraico.

## Taller 7: Sacar el modelo de datos reales

> **Qué vas a resolver:** tienes las mediciones de un horno, con ruido, y ninguna ecuación. Sacas \(K\), \(\tau\) y \(T\) con regla y lápiz, y después dejas que un programa ajuste la curva.

### Paso 1. Leer los datos

La potencia pasó de 0 a 40 % en \(t=0\). El horno estaba a 25 °C y se estabilizó en 145 °C.

- \(K = \frac{145-25}{40} = 3\) °C por cada 1 % de potencia. Se usa la **subida**, no la temperatura final.
- Se empieza a mover a los 8 s: \(T = 8\) s.
- El 63.2 % de la subida es \(0.632\cdot120 = 75.9\), o sea \(25+75.9 = 100.9\) °C. En la gráfica se cruza a los 38 s: \(\tau = 38-8 = 30\) s.

\[
G(s) = \frac{3e^{-8s}}{30s+1}
\]

### Paso 2. Usar el modelo

¿Cuándo entra en el 5 % final? En \(T+3\tau = 8+90 = 98\) s.

### Paso 3. Compruébalo con un ajuste automático

`taller7.py`

```python
import numpy as np
from scipy.optimize import curve_fit
import matplotlib.pyplot as plt

azar = np.random.default_rng(4)
def modelo(t, K, tau, T):
    return 25 + 40 * K * np.where(t < T, 0, 1 - np.exp(-(t - T) / tau))

t = np.arange(0, 200, 2.0)
datos = modelo(t, 3.0, 30.0, 8.0) + 1.5 * azar.standard_normal(len(t))      # el «horno», con ruido del sensor
(K, tau, T), _ = curve_fit(modelo, t, datos, p0=[2, 20, 5])
print(f"ajuste automático: K = {K:.2f}   tau = {tau:.1f} s   T = {T:.1f} s")
final = datos[-20:].mean()
cruce = t[np.argmax(datos > 25 + 0.632 * (final - 25))]
print(f"a ojo: final = {final:.1f} °C, 63,2 % en t = {cruce:.0f} s")

plt.plot(t, datos, ".", alpha=0.6, label="medido")
plt.plot(t, modelo(t, K, tau, T), label="modelo")
plt.axhline(100.9, color="gray", ls=":", label="63,2 % de la subida")
plt.xlabel("tiempo (s)")
plt.ylabel("temperatura (°C)")
plt.legend()
plt.savefig("m7-horno.png")
```

```bash
python3 taller7.py
```

```salida
ajuste automático: K = 3.00   tau = 30.1 s   T = 8.0 s
a ojo: final = 144.5 °C, 63,2 % en t = 40 s
```

![Los puntos medidos y el modelo ajustado; la línea del 63.2 % se cruza a los 38 segundos](./figures/m7-horno.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K = 3.6\) | Dividiste 145 entre 40 | Resta la temperatura inicial: 120 entre 40. |
| \(\tau = 38\) s | Contaste desde \(t=0\) | Resta el retardo: \(38-8\). |
| Buscas el 63.2 % en 91.6 °C | Calculaste \(0.632\cdot145\) | Es el 63.2 % de la **subida**, más los 25 iniciales. |

## Autoevaluación interactiva

```practica
id: c1m7-4tau
pregunta: Sistema de primer orden con \(\tau=2\ \text{s}\). ¿En qué tiempo alcanza ~98 % del valor final (4\(\tau\))?
respuesta: 8
unidad: s
pista: \(4\tau\).
solucion: \(4\times 2 = 8\ \text{s}\).
paso: \(4\times 2 = 8\ \text{s}\).
paso: Resultado comprobado: 8.
```

```practica
id: c1m7-63
pregunta: En un sistema de primer orden, tras \(1\tau\), ¿qué porcentaje del valor final se alcanza?
respuesta: 63.2
unidad: %
tolerancia: 1%
pista: Es \(1-e^{-1}\).
solucion: \(1-e^{-1}=0{,}632=63{,}2\%\).
paso: \(1-e^{-1}=0{,}632=63{,}2\%\).
paso: Resultado comprobado: 63.2.
```
