# Módulo 15: Compensadores de adelanto y atraso

Vas a diseñar compensadores con la condición de ángulo del lugar de raíces y a implementarlos con redes RC y op-amps.

**Objetivo:** Diseñar compensadores de adelanto y atraso de fase en el plano \(s\) para corregir el régimen transitorio o el error en estado estacionario.

#### Problema de apertura
El lugar de las raíces actual ni siquiera pasa por tu zona de polos deseada. ¿Cómo añades un polo y un cero para doblar las ramas hacia el semiplano izquierdo (adelanto) o multiplicar \(K_v\) sin arruinar los polos dominantes (atraso)?

#### Marco teórico y modelo mental
Cuando variar la ganancia \(K\) no alcanza para cumplir el pliego, se añade un compensador \(C(s)=K_c\frac{s+z}{s+p}\). Si \(p>z\), el compensador es de **adelanto** (aporta fase positiva y desplaza el lugar de las raíces hacia el semiplano izquierdo); si \(p<z\), es de **atraso** (aumenta la ganancia DC para reducir el error estacionario sin perturbar los polos dominantes).

**Vienes de:** [Módulo 14: Acciones básicas de control: P, I, D](/curso/control-1/14).

**Sigues con:** [Módulo 16: Respuesta en frecuencia y diagramas de Bode](/curso/control-1/16).

**Diagrama del tema:**

```mermaid
flowchart LR
  R["r"] --> S["suma +/-"]
  S --> GC["Compensador Gc(s): adelanto / atraso"]
  GC --> G["Planta G(s)"]
  G --> Y["y"]
  Y --> S
```

### Antes de empezar: el problema en palabras y los símbolos

A veces ninguna ganancia sirve: el lugar de las raíces no pasa por donde quieres. Un compensador agrega un polo y un cero para **mover el lugar**. El de adelanto lo jala hacia la izquierda y hace el sistema más rápido. El de atraso casi no lo mueve, pero reduce el error final.

| | Adelanto | Atraso |
|---|---|---|
| Cero y polo | El cero está más cerca del origen | El polo está más cerca del origen |
| Mejora | Rapidez y amortiguamiento | Error final |
| Precio | Más ruido y más esfuerzo | Una cola lenta |

### Tema 1: Compensador de adelanto

#### Explicación

Un adelanto tiene la forma

\[
\begin{aligned}
C(s) &= K_c\frac{s+z}{s+p}, \qquad p>z
\end{aligned}
\]

El cero está más cerca del origen que el polo. Su aporte de fase es positivo:

\[
\begin{aligned}
\phi(\omega) &= \arctan\frac{\omega}{z}-\arctan\frac{\omega}{p} > 0
\end{aligned}
\]

**Para qué sirve.** Agrega fase en la zona del cruce, aumenta el margen de fase y permite más ganancia. Acelera la respuesta.

**Diseño por condición de ángulo.** Se elige el polo deseado \(s_d\) del lazo cerrado. La planta debe cumplir:

\[
\begin{aligned}
\angle G(s_d)+\angle C(s_d) &= -180^\circ
\end{aligned}
\]

Si \(\angle G(s_d)\) no llega a \(-180^\circ\), el compensador aporta el déficit \(\phi_c\).

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{1}{s(s+2)}\). Se desea \(\zeta=0.5\), \(\omega_n=6\), es decir, \(s_d=-3\pm j5.196\).

\[
\begin{aligned}
\angle G(s_d) &= -\angle s_d-\angle(s_d+2) \\
&= -120^\circ-100.9^\circ=-220.9^\circ \equiv 139.1^\circ
\end{aligned}
\]

Faltan \(40.9^\circ\) para \(-180^\circ\). Se elige el cero en \(z=3\) (sobre la parte real del polo deseado). Ese cero aporta \(\angle(s_d+3)=90^\circ\). El polo debe aportar:

\[
\begin{aligned}
90^\circ-\angle(s_d+p) &= 40.9^\circ \implies \angle(s_d+p)=49.1^\circ \\
\tan 49.1^\circ &= \frac{5.196}{p-3} \implies p=3+\frac{5.196}{1.154}=7.5
\end{aligned}
\]

\[
\begin{aligned}
C(s) &= K_c\frac{s+3}{s+7.5}
\end{aligned}
\]

La ganancia \(K_c\) se ajusta con la condición de magnitud: \(|C(s_d)G(s_d)|=1\).

**Ejercicio 1 (Nivel 1 · Básico)**

¿Qué signo tiene la fase de un adelanto? ¿Y la de un atraso?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Adelanto: fase positiva (el cero actúa antes que el polo). Atraso: fase negativa (el polo actúa antes que el cero).
- **Comprobación:** Evaluando en \(s=j\omega\), \(\angle\frac{j\omega+z}{j\omega+p} = \arctan(\omega/z)-\arctan(\omega/p)\), que es \(>0\) si \(z<p\) (adelanto) y \(<0\) si \(z>p\) (atraso). \(\checkmark\)

</details>

**Ejercicio 2 (Nivel 2 · Aplicación)**

Para el ejemplo, calcula \(K_c\) con \(s_d=-3+j5.196\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Condición de magnitud del lugar de las raíces \(|C(s_d)G(s_d)|=1\) evaluada en el polo deseado \(s_d=-3+j5.196\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
|G(s_d)| &= \frac{1}{|s_d||s_d+2|} = \frac{1}{(6)(5.292)}=0.0315 \\
|C(s_d)| &= K_c\frac{|s_d+3|}{|s_d+7.5|} = K_c\frac{5.196}{6.874}=0.756K_c \\
|C G| &= 1 \implies 0.756K_c(0.0315)=1 \implies K_c=42.0
\end{aligned}
\]
- **Comprobación:** Con \(K_c=42\), el lazo cerrado tiene numerador \(42(s+3)\) y denominador \((s+7.5)(s^2+2s)+42(s+3)=s^3+9.5s^2+57s+126\), cuyas raíces incluyen \(s=-3\pm j5.196\) (y el tercer polo en \(-3.5\)). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Compensador de adelanto»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Compensador de atraso

#### Explicación

Un atraso tiene

\[
\begin{aligned}
C(s) &= K_c\frac{s+z}{s+p}, \qquad p<z
\end{aligned}
\]

El polo está más cerca del origen. Aporta fase negativa, pero **aumenta la ganancia de baja frecuencia**, que es lo que reduce el error estacionario.

**Para qué sirve.** Mejora la precisión sin mover mucho el cruce de ganancia. Se coloca el cero una década por debajo del cruce y el polo una década más abajo.

**Diseño típico.** Si se necesita multiplicar \(K_v\) por \(\beta\):

\[
\begin{aligned}
C(s) &= K_c\frac{s+z}{s+z/\beta}, \qquad \beta>1
\end{aligned}
\]

En baja frecuencia, \(C(0)=K_c\beta\). En alta, \(C(\infty)=K_c\).

#### Ejemplos

**Ejemplo resuelto.** \(G(s)=\dfrac{1}{s(s+1)}\), se quiere \(K_v=20\) con poco cambio de fase en el cruce. El atraso con \(z=0.1\), \(p=0.01\) da \(\beta=10\). Para llegar a \(K_v=20\) hace falta \(K_c=2\):

\[
\begin{aligned}
C(s) &= 2\frac{s+0.1}{s+0.01}
\end{aligned}
\]

En continua vale \(2(0.1/0.01)=20\); en alta frecuencia, 2. El cruce queda en \(\omega_{gc}=1.25\,\text{rad/s}\), más de diez veces por encima del cero, así que el atraso quita ahí solo \(4.1^\circ\): \(\arctan(1.25/0.1)-\arctan(1.25/0.01)=85.4^\circ-89.5^\circ\). El margen de fase queda en \(34.5^\circ\).

**Ejercicio 3 (Nivel 2 · Aplicación)**

Diseña un atraso con \(\beta=5\), cero en \(0.2\), y escribe \(C(s)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
p &= \frac{z}{\beta}=\frac{0.2}{5}=0.04 \\
C(s) &= K_c\frac{s+0.2}{s+0.04}
\end{aligned}
\]

En continua, el factor es \(0.2/0.04=5\).
- **Comprobación:** El polo \(p=0.04\) está más cerca del origen que el cero \(z=0.2\) (\(p<z\)), confirmando un compensador de atraso con ganancia DC \(C(0)=5K_c\). \(\checkmark\)

</details>

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Compensador de atraso»:** revisa signos, unidades y cada paso algebraico.

### Tema 3: Implementación con RC y op-amps

#### Explicación

**Red pasiva de adelanto.** \(R_1\) en paralelo con \(C\), los dos entre la entrada y la salida; \(R_2\) de la salida a tierra:

\[
\begin{aligned}
\frac{V_o}{V_i} &= \frac{R_2}{R_1+R_2}\cdot\frac{1+sR_1C}{1+s(R_1\parallel R_2)C}
\end{aligned}
\]

El cero está en \(-1/(R_1C)\) y el polo en \(-1/((R_1\parallel R_2)C)\). Como \(R_1\parallel R_2<R_1\), el polo está más a la izquierda: adelanto.

**Red pasiva de atraso.** \(R_1\) entre la entrada y la salida; de la salida a tierra, \(R_2\) en serie con \(C\):

\[
\begin{aligned}
\frac{V_o}{V_i} &= \frac{1+sR_2C}{1+s(R_1+R_2)C}
\end{aligned}
\]

El cero está en \(-1/(R_2C)\) y el polo en \(-1/((R_1+R_2)C)\). Como \(R_1+R_2>R_2\), el polo está más cerca del origen: atraso.

**Con op-amp inversor.** La forma general es

\[
\begin{aligned}
C(s) &= -\frac{Z_2(s)}{Z_1(s)}
\end{aligned}
\]

Para un atraso, \(Z_1=R_1\), \(Z_2=R_2\parallel\frac{1}{sC}\):

\[
\begin{aligned}
C(s) &= -\frac{R_2}{R_1}\cdot\frac{1}{1+sR_2C}
\end{aligned}
\]

Para un adelanto, \(Z_1=R_1\parallel\frac{1}{sC}\), \(Z_2=R_2\):

\[
\begin{aligned}
C(s) &= -\frac{R_2}{R_1}\left(1+sR_1C\right)
\end{aligned}
\]

Algebraicamente es un cero, pero en la práctica se agrega un polo lejano para limitar el ruido.

#### Ejemplos

**Ejemplo resuelto.** Adelanto pasivo con \(R_1=10\,\text{k}\Omega\), \(R_2=10\,\text{k}\Omega\), \(C=1\,\mu\text{F}\).

\[
\begin{aligned}
z &= \frac{1}{R_1C}=\frac{1}{(10^4)(10^{-6})}=100\,\text{rad/s} \\
p &= \frac{1}{(R_1\parallel R_2)C}=\frac{1}{(5000)(10^{-6})}=200\,\text{rad/s} \\
\frac{V_o}{V_i} &= 0.5\cdot\frac{1+s/100}{1+s/200}
\end{aligned}
\]

**Ejercicio 4 (Nivel 2 · Aplicación)**

Halla cero y polo de un atraso con \(R_1=100\,\text{k}\Omega\), \(R_2=10\,\text{k}\Omega\), \(C=1\,\mu\text{F}\) en la red pasiva de atraso.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Función de transferencia de la red pasiva RC de atraso \(\frac{V_o}{V_i}=\frac{1+sR_2 C}{1+s(R_1+R_2)C}\).
- **Paso 1 · Planteamiento:** En la red de atraso, el polo está en \(-1/((R_1+R_2)C)\) y el cero en \(-1/(R_2C)\):
\[
\begin{aligned}
p &= -\frac{1}{(1.1\times10^5)(10^{-6})}=-9.09\,\text{rad/s} \\
z &= -\frac{1}{(10^4)(10^{-6})}=-100\,\text{rad/s}
\end{aligned}
\]
El polo está más cerca del origen: atraso.
- **Comprobación:** Análisis dimensional: \((\Omega\cdot\text{F})^{-1} = \text{s}^{-1} = \text{rad/s}\), y la razón \(|z|/|p| = (R_1+R_2)/R_2 = 11\). \(\checkmark\)

</details>

**Ejercicio 5 (Nivel 3 · Tipo Parcial)**

Un adelanto debe aportar \(30^\circ\) en \(\omega=10\,\text{rad/s}\). Elige \(z=10\) y calcula el polo \(p\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Aporte de fase de un compensador de adelanto \(\phi(\omega)=\arctan(\omega/z)-\arctan(\omega/p)\) evaluado en \(\omega=10\,\text{rad/s}\).
- **Mapa de la pregunta — TE PIDEN:** El valor del polo \(p\).
\[
\begin{aligned}
30^\circ &= \arctan\frac{10}{10}-\arctan\frac{10}{p} \\
45^\circ-\arctan\frac{10}{p} &= 30^\circ \implies \arctan\frac{10}{p}=15^\circ \\
\frac{10}{p} &= \tan15^\circ=0.268 \implies p=37.3\,\text{rad/s}
\end{aligned}
\]
- **Comprobación:** \(p=37.3 > z=10\) (adelanto válido), y \(\arctan(1)-\arctan(10/37.3) = 45^\circ - 15^\circ = 30^\circ\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 7; Nise, *Sistemas de control moderno*, Cap. 9.

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Implementación con RC y op-amps»:** revisa signos, unidades y cada paso algebraico.

## Taller 15: Terminar el diseño del Tema 1

> **Qué vas a resolver:** el Tema 1 diseñó \(C(s) = K_c\frac{s+3}{s+7.5}\) para \(\frac{1}{s(s+2)}\). Calculas \(K_c\), cierras el lazo y descubres si cumple lo que se pidió.

### Paso 1. La ganancia

\(K_c = \frac{1}{\lvert C_0G\rvert}\) en \(s_d = -3+5.196j\). Se necesitan cuatro distancias:

| Distancia | Cuenta | Valor |
|---|---|---|
| \(\lvert s_d\rvert\) | \(\sqrt{9+27}\) | 6 |
| \(\lvert s_d+2\rvert\) | \(\sqrt{1+27}\) | 5.292 |
| \(\lvert s_d+3\rvert\) | \(\sqrt{0+27}\) | 5.196 |
| \(\lvert s_d+7.5\rvert\) | \(\sqrt{20.25+27}\) | 6.874 |

\[
K_c = \frac{6\cdot5.292\cdot6.874}{5.196} = 42.0
\]

### Paso 2. ¿Y el tercer polo?

El lazo cerrado es \(s(s+2)(s+7.5) + 42(s+3) = s^3+9.5s^2+57s+126\). La suma de los polos es −9.5. Los dos de diseño suman −6; el tercero queda en **−3.5**. Está cerca de los dominantes, pero casi encima del cero (−3), que lo tapa en gran parte.

### Paso 3. Compruébalo

`taller15.py`

```python
import numpy as np
from scipy.signal import lti, step
import matplotlib.pyplot as plt

sd = -3 + 1j * np.sqrt(27)
Kc = 1 / abs((sd + 3) / (sd + 7.5) / (sd * (sd + 2)))
den = np.polyadd(np.polymul([1, 2, 0], [1, 7.5]), [Kc, 3 * Kc])
print(f"Kc = {Kc:.1f}   polos = {np.round(np.roots(den), 2)}")

t = np.linspace(0, 8, 8001)
for nombre, num, d in (("sin compensar, K = 4", [4], [1, 2, 4]), ("con adelanto", [Kc, 3 * Kc], den), ("adelanto y prefiltro 3/(s+3)", [3 * Kc], den)):
    _, y = step(lti(num, d), T=t)
    ts = t[np.where(abs(y - 1) > 0.02)[0][-1] + 1] if abs(y[-1] - 1) < 0.02 else float("nan")
    print(f"{nombre:>29}: sobrepico = {100 * (y.max() - 1):.0f} %   establecimiento = {ts:.2f} s")
    plt.plot(t, y, label=nombre)
plt.xlim(0, 5)
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m15-adelanto.png")
```

```bash
python3 taller15.py
```

```salida
Kc = 42.0   polos = [-3. +5.2j -3. -5.2j -3.5+0.j ]
         sin compensar, K = 4: sobrepico = 16 %   establecimiento = 4.04 s
                 con adelanto: sobrepico = 23 %   establecimiento = 1.35 s
 adelanto y prefiltro 3/(s+3): sobrepico = 0 %   establecimiento = 0.86 s
```

![Con adelanto la respuesta es varias veces más rápida; el prefiltro reduce el sobrepico](./figures/m15-adelanto.png)

Los polos quedaron donde se pidió, pero el sobrepico es mayor que el 16 % que corresponde a \(\zeta=0.5\): lo aumenta el cero del compensador. **Diseñar los polos no es diseñar la respuesta completa.** Siempre se simula al final.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(K_c = 0.024\) | No invertiste | \(K_c\) es 1 entre la magnitud. |
| El polo salió en \(p = 1.5\) | Elegiste \(p<z\) | Eso es atraso: quita fase en vez de darla. |
| \(\angle(s_d+2) = 79.1^\circ\) | La calculadora dio el ángulo del otro cuadrante | \(s_d+2 = -1+5.196j\) está arriba a la izquierda: \(180-79.1 = 100.9^\circ\). |

## Autoevaluación interactiva

```practica
id: c1m15-lead
pregunta: Un compensador de adelanto (lead) aporta sobre todo…
opciones:
- [x] fase positiva, mejorando el margen de fase y la rapidez
- error estacionario nulo
- un polo en el origen
- atenuación en alta frecuencia
pista: «Adelanto» = fase positiva.
solucion: El lead añade fase positiva cerca del cruce, mejorando estabilidad y velocidad.
paso: El lead añade fase positiva cerca del cruce, mejorando estabilidad y velocidad.
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: c1m15-lag
pregunta: Un compensador de atraso (lag) se usa típicamente para…
opciones:
- [x] mejorar el error estacionario sin perder mucha estabilidad
- añadir fase positiva
- acelerar mucho la respuesta
- volver inestable el lazo
pista: «Atraso» sube la ganancia en baja frecuencia.
solucion: El lag aumenta la ganancia de baja frecuencia, reduciendo el error estacionario.
paso: El lag aumenta la ganancia de baja frecuencia, reduciendo el error estacionario.
paso: Verifica unidades y consistencia del resultado.
```
