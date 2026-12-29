# Módulo 10: Error en estado estacionario

Vas a deducir la fórmula del error con el teorema del valor final, clasificar sistemas por tipo y elegir la ganancia que cumple un error máximo.

**Objetivo:** Determinar el tipo de sistema y calcular las constantes de error \(K_p, K_v, K_a\) para escalón, rampa y parábola.

#### Problema de apertura
Un radar debe seguir un avión que se mueve a velocidad constante sin acumular error de seguimiento infinito. ¿Cuántos integradores puros como mínimo necesita el lazo abierto \(G(s)H(s)\)?

#### Marco teórico y modelo mental
El error en estado estacionario \(e_{ss}\) mide la diferencia entre la referencia y la salida cuando \(t\to\infty\). Si el lazo cerrado es estable, el Teorema del Valor Final determina \(e_{ss}\) a partir del tipo del sistema (número de integradores en \(s=0\) de la trayectoria directa) y las constantes de error \(K_p, K_v, K_a\).

**Vienes de:** [Módulo 9: Polos dominantes, polos adicionales y ceros](/curso/control-1/9).

**Sigues con:** [Módulo 11: Estabilidad y criterio de Routh-Hurwitz](/curso/control-1/11).

**Diagrama del tema:**

![Lazo cerrado unitario y cálculo del error en estado estacionario mediante el teorema del valor final](/content/figures/eng-editorial/c1-m10-error-estado-estacionario.svg)

### Antes de empezar: el problema en palabras y los símbolos

Dejaste que el sistema se calmara. ¿Llegó exactamente a donde querías o quedó un poco antes? Eso es el error en estado estacionario. La respuesta depende de una sola cosa: **cuántos integradores** hay en el lazo. Un integrador acumula el error y no descansa hasta borrarlo.

| Símbolo | Qué es |
|---|---|
| Tipo | Número de integradores (\(s\) sueltas en el denominador) del lazo abierto |
| Escalón | «Ve a 1 y quédate» |
| Rampa | «Muévete a velocidad constante» |
| \(K_p, K_v, K_a\) | Qué tan bien sigue un escalón, una rampa y una parábola |

### Tema 1: Fórmula general del error

#### Explicación

Con realimentación unitaria, el error es \(E(s)=R(s)-Y(s)\). Como \(Y=GE\),

\[
\begin{aligned}
E &= R-GE \implies E(1+G)=R \implies E(s)=\frac{R(s)}{1+G(s)}
\end{aligned}
\]

Si el sistema es estable, el teorema del valor final da el error en régimen:

\[
\begin{aligned}
e_{ss} &= \lim_{t\to\infty}e(t) = \lim_{s\to0}sE(s) = \lim_{s\to0}\frac{sR(s)}{1+G(s)}
\end{aligned}
\]

![Lazo cerrado unitario y teorema del valor final para obtener el error en régimen permanente ess = lim s E(s)](/content/figures/eng-editorial/c1-m10-error-valor-final.svg)

#### Ejemplos

**Condición de validez.** Todos los polos de \(sE(s)\) deben estar en el semiplano izquierdo. Si el lazo es inestable, el "error final" no existe: la salida diverge.

#### Comprueba que funciona

```practica
id: ap-control-1-10-1
pregunta: Con realimentación unitaria y \(G(s)=\dfrac{18}{(s+2)(s+3)}\), ¿cuál es el error estacionario ante un escalón unitario?
respuesta: 0,25
tolerancia: 1%
pista: Calcula \(K_p=G(0)\) y usa \(1/(1+K_p)\).
solucion: \(K_p=18/6=3\) y \(e_{ss}=1/4=0{,}25\).
paso: Calcula \(K_p=G(0)\) y usa \(1/(1+K_p)\).
paso: \(K_p=18/6=3\) y \(e_{ss}=1/4=0{,}25\).
```

### Tema 2: Tipo de sistema y constantes

#### Explicación

El **tipo** es el número de integradores (polos en \(s=0\)) de \(G(s)\) en lazo abierto. Define el error para cada entrada:

\[
\begin{aligned}
K_p &= \lim_{s\to0}G(s) \\
K_v &= \lim_{s\to0}sG(s) \\
K_a &= \lim_{s\to0}s^2G(s)
\end{aligned}
\]

| Tipo | Escalón \(1/s\) | Rampa \(1/s^2\) | Parábola \(1/s^3\) |
|---|---|---|---|
| 0 | \(\dfrac{1}{1+K_p}\) | \(\infty\) | \(\infty\) |
| 1 | \(0\) | \(\dfrac{1}{K_v}\) | \(\infty\) |
| 2 | \(0\) | \(0\) | \(\dfrac{1}{K_a}\) |

**Por qué un tipo 1 no tiene error ante escalón.** El integrador hace \(G(0)\to\infty\), así que \(1/(1+K_p)=0\). El integrador acumula el error hasta anularlo.

**Por qué el tipo 0 no puede seguir una rampa.** Su salida tiende a un valor constante, pero la rampa crece sin límite: el error crece indefinidamente.

![Tabla de errores en régimen permanente según el tipo de sistema (0, 1 o 2 integradores en el origen) y constantes Kp, Kv, Ka](/content/figures/eng-editorial/c1-m10-tabla-tipo-sistema.svg)

#### Ejemplos

**Ejemplo resuelto 1.** \(G(s)=\dfrac{50}{(s+5)(s+10)}\), realimentación unitaria, escalón unitario.

\[
\begin{aligned}
K_p &= G(0)=\frac{50}{50}=1 \\
e_{ss} &= \frac{1}{1+1}=0.5
\end{aligned}
\]

Queda la mitad del escalón sin corregir: es un tipo 0.

**Ejemplo resuelto 2.** \(G(s)=\dfrac{20}{s(s+5)(s+1)}\), rampa unitaria.

\[
\begin{aligned}
K_v &= \lim_{s\to0}sG(s) = \frac{20}{(5)(1)}=4 \\
e_{ss} &= \frac{1}{K_v}=0.25
\end{aligned}
\]

**Ejemplo resuelto 3.** Diseña \(K\) para que \(G(s)=\dfrac{K}{s(s+1)}\) tenga error \(5\%\) ante rampa.

\[
\begin{aligned}
K_v &= K, \qquad e_{ss}=\frac{1}{K}=0.05 \implies K=20
\end{aligned}
\]

Antes de aceptar el diseño hay que verificar estabilidad: el lazo cerrado es \(s^2+s+20\), con \(\zeta=1/(2\sqrt{20})=0.112\). Es estable pero muy oscilatorio.

**Ejercicio 1 (Nivel 1 · Básico)**

Clasifica el tipo de \(G(s)=\dfrac{10}{s^2(s+1)}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Tipo 2: hay dos polos en \(s=0\). Tendrá error cero ante escalón y rampa, y error finito ante parábola.
- **Comprobación:** \(K_p=\infty\), \(K_v=\infty\) y \(K_a = \lim_{s\to 0} s^2 G(s) = 10\). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

Para \(G(s)=\dfrac{100}{(s+2)(s+5)}\), calcula el error ante escalón unitario.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
K_p &= \frac{100}{10}=10, \qquad e_{ss}=\frac{1}{11}=0.0909
\end{aligned}
\]
- **Comprobación:** El lazo cerrado es \(\frac{100}{s^2+7s+110}\), estable (polos en \(-3.5\pm j9.89\)), y su ganancia DC es \(100/110 = 10/11\), luego \(e_{ss}=1-10/11=1/11\). \(\checkmark\)

</details>

**Ejercicio 3 (Nivel 2 · Aplicación)**

Para \(G(s)=\dfrac{8}{s(s+2)}\), calcula el error ante rampa unitaria.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
K_v &= \lim_{s\to0}\frac{8}{s+2}=4, \qquad e_{ss}=\frac{1}{4}=0.25
\end{aligned}
\]
- **Comprobación:** El lazo cerrado es \(\frac{8}{s^2+2s+8}\), estable (polos en \(-1\pm j\sqrt{7}\)), por lo que el Teorema del Valor Final es válido. \(\checkmark\)

</details>

**Ejercicio 4 (Nivel 2 · Aplicación)**

¿Qué error tiene \(G(s)=\dfrac{10}{s^2+3s+2}\) ante una rampa? ¿Y ante un escalón?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Tipo 0: ante rampa, error infinito. Ante escalón:

\[
\begin{aligned}
K_p &= \frac{10}{2}=5, \qquad e_{ss}=\frac{1}{6}=0.1667
\end{aligned}
\]
- **Comprobación:** El lazo cerrado es \(\frac{10}{s^2+3s+12}\), estable (polos en \(-1.5\pm j3.12\)), y \(e_{ss}=1-T(0)=1-10/12=2/12=1/6\). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un lazo tiene \(G(s)=\dfrac{K}{s(s+2)(s+5)}\). Halla \(K\) para error \(2\%\) ante rampa y verifica que el lazo sea estable.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Constante de error de velocidad \(K_v = \lim_{s\to 0} sG(s)\) combinada con el criterio de Routh-Hurwitz para verificar la validez del Teorema del Valor Final.
- **Mapa de la pregunta — TE PIDEN:** El valor de \(K\) y el análisis de estabilidad en lazo cerrado.
\[
\begin{aligned}
K_v &= \lim_{s\to0}\frac{K}{(s+2)(s+5)}=\frac{K}{10} \\
e_{ss} &= \frac{10}{K}=0.02 \implies K=500
\end{aligned}
\]

Lazo cerrado: \(s(s+2)(s+5)+500=s^3+7s^2+10s+500\). Routh:

\[
\begin{aligned}
s^3 &: 1 \quad 10 \\
s^2 &: 7 \quad 500 \\
s^1 &: \frac{70-500}{7}=-61.4 \\
s^0 &: 500
\end{aligned}
\]

Hay dos cambios de signo en la primera columna (\(7 \to -61.4 \to 500\)): dos polos en el semiplano derecho, por lo que el lazo es **inestable**. El error del \(2\%\) no se puede lograr con esa estructura sin compensar (el límite estable es \(K < 70\)).
- **Comprobación:** El límite de estabilidad ocurre en \(70-K=0 \implies K_{\max}=70\); como \(K=500>70\), la salida diverge y \(e_{ss}=0.02\) no existe físicamente. \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 5; Nise, *Sistemas de control moderno*, Cap. 7.

## Taller 10: Perseguir un blanco que se mueve

> **Qué vas a resolver:** una cámara debe seguir un objeto que avanza a 1 grado por segundo. Calculas el retraso con dos controladores distintos y ves por qué reducir el error puede arruinar la estabilidad.

### Paso 1. Con control proporcional

\(G(s) = \frac{K}{s(s+4)}\): tipo 1. \(K_v = \lim_{s\to0}sG = \frac K4\), así que \(e_{ss} = \frac4K\). Con \(K=20\), la cámara va 0.2 grados atrás para siempre.

### Paso 2. ¿Y si subo \(K\)?

Con \(K=200\) el error baja a 0.02, pero \(s^2+4s+200\) tiene \(\zeta = \frac{4}{2\sqrt{200}} = 0.14\): tiembla mucho.

### Paso 3. Otro integrador

Con \(C = \frac{s+1}{s}\) y \(K=20\): \(L = \frac{20(s+1)}{s^2(s+4)}\), tipo 2. El error de rampa es **cero**. ¿Es estable? El característico es \(s^3+4s^2+20s+20\), y Routh pide \(4\cdot20 > 20\): sí.

### Paso 4. Compruébalo

`taller10.py`

```python
import numpy as np
from scipy.signal import lti, lsim
import matplotlib.pyplot as plt

t = np.linspace(0, 8, 8001)
def error(num, den):                       # E/R = 1/(1+L) = den/(den+num)
    return lsim(lti(den, np.polyadd(den, num)), U=t, T=t)[1]

for nombre, num, den in (("P con K = 20", [20], [1, 4, 0]),
                         ("P con K = 200", [200], [1, 4, 0]),
                         ("PI con K = 20", [20, 20], [1, 4, 0, 0])):
    e = error(num, den)
    print(f"{nombre:>14}: error a los 8 s = {e[-1]:.4f} grados   polos = {np.round(np.roots(np.polyadd(den, num)), 2)}")
    plt.plot(t, e, label=nombre)
plt.xlabel("tiempo (s)")
plt.ylabel("cuánto va atrasada (grados)")
plt.legend()
plt.savefig("m10-rampa.png")
```

```bash
python3 taller10.py
```

```salida
  P con K = 20: error a los 8 s = 0.2000 grados   polos = [-2.+4.j -2.-4.j]
 P con K = 200: error a los 8 s = 0.0200 grados   polos = [-2.+14.j -2.-14.j]
 PI con K = 20: error a los 8 s = 0.0000 grados   polos = [-1.4+3.83j -1.4-3.83j -1.2+0.j  ]
```

![El proporcional se queda con un atraso fijo; subir la ganancia lo reduce pero oscila; el integrador lo elimina](./figures/m10-rampa.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K_v = 20\) | Olvidaste dividir entre 4 | En \(s\to0\), \((s+4)\to4\): \(K_v = 5\). |
| Error de rampa infinito | Contaste mal el tipo | Hay una \(s\) suelta: es tipo 1. |
| \(e_{ss} = 0\) en un lazo inestable | Aplicaste la fórmula sin revisar los polos | Primero estabilidad, después error. |

## Autoevaluación interactiva

```practica
id: c1m10-ess
pregunta: Sistema tipo 0 con \(K_p=9\) ante escalón. Error en estado estacionario \(e_{ss}=\dfrac{1}{1+K_p}\)?
respuesta: 0.1
tolerancia: 2%
pista: \(e_{ss}=1/(1+K_p)\).
solucion: \(1/(1+9)=0{,}1\).
paso: \(1/(1+9)=0{,}1\).
paso: Resultado comprobado: 0.1.
```

```practica
id: c1m10-tipo
pregunta: ¿Qué hace que un sistema tenga error nulo ante un escalón?
opciones:
- [x] Tener al menos un integrador (tipo ≥ 1)
- Tener ganancia muy pequeña
- No tener polos
- Ser de segundo orden
pista: El integrador anula el error de escalón.
solucion: Un polo en el origen (tipo 1) hace \(K_p=\infty\) y \(e_{ss}=0\).
paso: Un polo en el origen (tipo 1) hace \(K_p=\infty\) y \(e_{ss}=0\).
paso: Verifica unidades y consistencia del resultado.
```
