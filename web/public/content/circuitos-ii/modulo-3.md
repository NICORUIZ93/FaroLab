# Módulo 3: Potencia en AC: media, eficaz, compleja y factor de potencia

**Vienes de:** [Módulo 2](/curso/circuitos-ii/2) — ya resuelves circuitos AC con fasores.

**Sigues con:** [Módulo 4: Circuitos trifásicos balanceados](/curso/circuitos-ii/4).
**Necesitas:** Valor RMS ([Cálculo, capítulo 3](/curso/calculo/3)) e identidades trigonométricas ([Matemáticas Base, capítulo 8](/curso/matematicas-base/8)).
**Al terminar podrás:**
- Deducir la potencia media \(P = V_{\text{rms}} I_{\text{rms}} \cos(\theta_v - \theta_i)\) desde \(p(t) = v(t)i(t)\).
- Construir el triángulo de potencias (\(S = P + jQ\)) y corregir el factor de potencia.
- Resolver problemas de examen con fuentes dependientes y potencia disipada.

### Antes de empezar: el problema en palabras y los símbolos

Pides una cerveza: el líquido es lo que quieres y la espuma ocupa espacio en el vaso sin quitarte la sed. La potencia activa es el líquido, la reactiva es la espuma y la aparente es el vaso completo. La empresa de energía tiene que llevarte el vaso, aunque la mitad sea espuma.

| Símbolo | Qué es | Unidad |
|---|---|---|
| \(P\) | Activa: calienta, mueve, ilumina | W |
| \(Q\) | Reactiva: va y vuelve entre la red y la bobina | VAR |
| \(S\) | Aparente: tensión por corriente | VA |
| fp | Qué fracción sirve: \(P/S\) | sin unidad |

### Tema 1: Potencia instantánea, media y triángulo de potencias deducidos · Integración · 40 min

#### Explicación

**Problema de apertura**
Una carga inductiva toma \(1000\,\text{VA}\) de la red pero solo produce \(600\,\text{W}\) útiles. ¿A dónde va el resto y cómo lo corriges?

Si \(v(t) = V_m\cos(\omega t + \theta_v)\) e \(i(t) = I_m\cos(\omega t + \theta_i)\), multiplicando y aplicando \(\cos A \cos B = \frac{1}{2}[\cos(A-B) + \cos(A+B)]\):

\[
p(t) = \frac{V_m I_m}{2}\cos(\theta_v - \theta_i) + \frac{V_m I_m}{2}\cos(2\omega t + \theta_v + \theta_i)
\]

El segundo término oscila al doble de la frecuencia con promedio cero. Como \(V_{\text{rms}} = V_m/\sqrt{2}\) e \(I_{\text{rms}} = I_m/\sqrt{2}\) ([Cálculo, capítulo 3](/curso/calculo/3)), el primer término es la **potencia media (activa)** \(P\), que junto con la **potencia reactiva** \(Q\) forma la **potencia compleja** \(\mathbf{S} = \mathbf{V}_{\text{rms}}\mathbf{I}_{\text{rms}}^*\):

\[
\boxed{\,\mathbf{S} = P + jQ, \qquad P = V_{\text{rms}} I_{\text{rms}}\cos\theta, \qquad Q = V_{\text{rms}} I_{\text{rms}}\operatorname{sen}\theta, \qquad \text{fp} = \cos\theta = \frac{P}{\lvert\mathbf{S}\rvert}\,}
\]

![Triángulo de potencias en AC](/content/figures/circuitos/c16-triangulo-potencia.svg)

#### Ejemplos

**Ejemplo resuelto 1.1: Problema de examen — Potencia en \(10\,\Omega\) con una fuente dependiente**
Encuentra \(V_o\) y la potencia media absorbida por el resistor de \(10\,\Omega\) en el circuito mostrado:

![Problema real: Potencia AC con fuentes dependientes #1973](/content/figures/circuitos/c16-ac-potencia-1973.svg)

**Solución paso a paso:**

1. **Nombra los nodos.** \(V_1\) está entre \(4\,\Omega\), \(j5\,\Omega\) y \(-j5\,\Omega\). \(V_o\) está sobre el resistor de \(10\,\Omega\). La corriente que controla la fuente es la de ese resistor: \(I_o = V_o/10\), así que la fuente entrega \(8I_o = 0{,}8V_o\).
2. **LKC en \(V_1\)** (suma de corrientes que salen igual a cero):

\[
\frac{V_1 - 8\angle 20^\circ}{4} + \frac{V_1}{j5} + \frac{V_1 - V_o}{-j5} = 0
\]

Multiplica todo por \(20\). Como \(20/j5 = -j4\) y \(20/(-j5) = j4\), los términos \(-j4V_1\) y \(+j4V_1\) se cancelan:

\[
5V_1 - j4V_o = 40\angle 20^\circ \qquad (1)
\]

3. **LKC en \(V_o\).** Salen la corriente del capacitor y la del resistor; entra la de la fuente dependiente:

\[
\frac{V_o - V_1}{-j5} + \frac{V_o}{10} = 0{,}8V_o
\]

Como \(1/(-j5) = j0{,}2\), queda \(j0{,}2V_1 = (-0{,}7 + j0{,}2)V_o\). Divide entre \(j0{,}2\):

\[
V_1 = (1 + j3{,}5)V_o \qquad (2)
\]

4. **Sustituye (2) en (1):**

\[
(5 + j17{,}5)V_o - j4V_o = (5 + j13{,}5)V_o = 40\angle 20^\circ
\]

\[
V_o = \frac{40\angle 20^\circ}{14{,}40\angle 69{,}68^\circ} = \mathbf{2{,}78\angle -49{,}7^\circ\ \text{V}} \quad (\text{valor pico})
\]

5. **Potencia media.** Con valor pico, un resistor absorbe \(P = \lvert V_o\rvert^2/(2R)\):

\[
P_{10\Omega} = \frac{2{,}778^2}{2(10)} = \mathbf{0{,}386\ \text{W}}
\]

**Comprobación:** con \(V_o = 2{,}78\angle -49{,}7^\circ\), la ecuación (2) da \(V_1 = 10{,}11\angle 24{,}4^\circ\ \text{V}\). En (1), \(5V_1 - j4V_o\) devuelve \(40\angle 20^\circ\). \(\checkmark\) Si la fuente viniera en valor eficaz, la potencia sería el doble: no habría que dividir entre 2.

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-3-1
pregunta: Una carga consume 800 W y 600 var. ¿Cuál es su factor de potencia?
respuesta: 0,8
tolerancia: 1%
pista: Calcula primero la potencia aparente.
solucion: \(S=1000\) VA y \(fp=800/1000=0{,}8\).
paso: Calcula primero la potencia aparente.
paso: \(S=1000\) VA y \(fp=800/1000=0{,}8\).
```

### Tema 2: Corrección del factor de potencia y máxima transferencia AC · Integración · 25 min

#### Explicación

![Triángulo de potencias AC y corrección del factor de potencia](/content/figures/eng-editorial/cii-triangulo-potencias.svg)

Observa que el banco de capacitores reduce `Q` y acorta la hipotenusa `S` sin alterar la potencia útil `P`.

- Para elevar el factor de potencia de \(\theta_1\) a \(\theta_2\) manteniendo \(P\) constante, conectamos un capacitor en paralelo que aporte \(Q_C = P(\tan\theta_1 - \tan\theta_2)\), donde \(C = \frac{Q_C}{\omega V_{\text{rms}}^2}\).
- **Máxima transferencia en AC:** se logra cuando la carga es el **conjugado** de la impedancia de Thévenin: \(\boxed{\,Z_L = Z_{\text{th}}^*\,}\) (así las partes reactivas se cancelan y queda \(R_L = R_{\text{th}}\)).

#### Ejemplos

**Ejemplo resuelto.** Un motor consume 2 kW con factor de potencia 0,8 en atraso, a 120 V eficaces y 60 Hz. Quieres subir el factor de potencia a 0,95.

1. Ángulo de ahora: \(\theta_1 = \arccos 0{,}8 = 36{,}87^\circ\), así que \(\tan\theta_1 = 0{,}75\).
2. Ángulo que quieres: \(\theta_2 = \arccos 0{,}95 = 18{,}19^\circ\), así que \(\tan\theta_2 = 0{,}329\).
3. Reactiva que aporta el capacitor: \(Q_C = 2000\,(0{,}75 - 0{,}329) = 843\) var.
4. Frecuencia angular: \(\omega = 2\pi\cdot 60 = 377\) rad/s.
5. Capacitor: \(C = \dfrac{843}{377\cdot 120^2} = 155\ \mu\text{F}\), en paralelo con el motor.

El motor sigue gastando los mismos 2 kW. Lo que baja es la corriente de la línea: de \(2000/(120\cdot 0{,}8) = 20{,}8\) A a \(2000/(120\cdot 0{,}95) = 17{,}5\) A.

#### Comprueba que funciona

```practica
id: ap-circuitos-ii-3-2
pregunta: Una carga de 1000 W con fp 0,6 en atraso se corrige a fp 1 con un capacitor. ¿Cuántos var debe aportar?
respuesta: 1333
unidad: var
tolerancia: 1%
pista: Los var a compensar son \(P\tan\theta\).
solucion: \(\tan\theta=4/3\), así que \(Q=1333\) var.
paso: Los var a compensar son \(P\tan\theta\).
paso: \(\tan\theta=4/3\), así que \(Q=1333\) var.
```

### Tema 3: Práctica de potencia compleja y corrección del factor de potencia · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Potencia activa, reactiva y aparente](/content/figures/circuitos/circuitos-ii-m3-fig2-786.svg)

Una carga absorbe \(\mathbf{V}_{\text{rms}} = 120\angle 0^\circ\,\text{V}\) y \(\mathbf{I}_{\text{rms}} = 5\angle -36.87^\circ\,\text{A}\). Halla \(P, Q, \lvert\mathbf{S}\rvert\) y el factor de potencia.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La potencia compleja se calcula con fasores eficaces (RMS) mediante \(\mathbf{S} = \mathbf{V}_{\text{rms}}\mathbf{I}_{\text{rms}}^* = P + jQ\), donde el factor de potencia es \(\text{fp} = \cos(\theta_v - \theta_i) = P/\lvert\mathbf{S}\rvert\).
- **Paso 2 · Planteamiento y cálculo:** \(\mathbf{S} = (120\angle 0^\circ)(5\angle +36.87^\circ) = 600\angle 36.87^\circ = \mathbf{480\,\text{W} + j360\,\text{var}}\). \(\lvert\mathbf{S}\rvert = \mathbf{600\,\text{VA}}\), \(\text{fp} = \cos(36.87^\circ) = \mathbf{0.8\text{ en atraso}}\).
- **Comprobación:** Comprueba el triángulo de potencias: \(\sqrt{480^2 + 360^2} = 600\,\text{VA}\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Potencia media desde amplitud pico](/content/figures/circuitos/circuitos-ii-m3-fig3-786.svg)

Calcula la potencia media disipada en \(R = 8\,\Omega\) si por ella circula \(i(t) = 4\cos(100t + 20^\circ)\,\text{A}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** La potencia media disipada en una resistencia es \(P = I_{\text{rms}}^2 R = \frac{1}{2} I_m^2 R\) (si la corriente está dada por su amplitud pico \(I_m\), hay que dividir por \(\sqrt{2}\) antes de elevar al cuadrado).
- **Desarrollo paso a paso:** \(P = \frac{1}{2} I_m^2 R = \frac{1}{2}(16)(8) = \mathbf{64\,\text{W}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Máxima transferencia de potencia AC](/content/figures/circuitos/circuitos-ii-m3-fig4-786.svg)

Un circuito tiene \(\mathbf{V}_{\text{th,rms}} = 20\angle 0^\circ\,\text{V}\) y \(Z_{\text{th}} = 4 + j3\,\Omega\). Halla \(Z_L\) óptima y \(P_{\max}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En AC, la máxima transferencia de potencia media hacia una carga se logra cuando la impedancia de carga es el conjugado complejo de la impedancia de Thévenin: \(Z_L = Z_{\text{th}}^*\) (cancelando las reactancias).
- **Paso 2 · Planteamiento y cálculo:** \(Z_L = Z_{\text{th}}^* = \mathbf{4 - j3\,\Omega}\). \(P_{\max} = \frac{\lvert\mathbf{V}_{\text{th,rms}}\rvert^2}{4 R_{\text{th}}} = \frac{400}{16} = \mathbf{25\,\text{W}}\).
- **Comprobación:** Verifica que las partes reactivas se cancelen (\(X_L + X_{\text{th}} = 0\)) y que \(P_{\max} = \lvert\mathbf{I}_{\text{rms}}\rvert^2 R_L = (20/8)^2(4) = 25\,\text{W}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Corrección del factor de potencia](/content/figures/circuitos/circuitos-ii-m3-fig5-786.svg)

Una carga industrial de \(480\,\text{W}\) a \(120\,\text{V}_{\text{rms}}\), \(60\,\text{Hz}\) opera con \(\text{fp} = 0.6\) en atraso. Calcula \(Q_C\) y \(C\) para subir a \(\text{fp} = 0.95\) en atraso.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Para corregir el factor de potencia manteniendo \(P\) constante, se conecta un capacitor en paralelo que aporte \(Q_C = P(\tan\theta_1 - \tan\theta_2)\), de donde \(C = Q_C / (\omega V_{\text{rms}}^2)\).
- **Paso 2 · Planteamiento:** \(\theta_1 = \arccos(0.6) = 53.13^\circ \implies \tan\theta_1 = 1.333\); \(\theta_2 = \arccos(0.95) = 18.19^\circ \implies \tan\theta_2 = 0.3287\).
- **Paso 3 · Despeje y cálculo:** \(Q_C = 480(1.333 - 0.3287) = \mathbf{482.2\,\text{var}}\). \(C = \frac{482.2}{377(120^2)} \approx \mathbf{88.8\,\mu\text{F}}\).
- **Comprobación:** Verifica que la potencia reactiva neta final sea \(Q_2 = 480\tan(18.19^\circ) \approx 157.8\,\text{var}\) y que \(P/\sqrt{P^2+Q_2^2} = 0.95\).

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Suma de potencias de dos cargas](/content/figures/circuitos/circuitos-ii-m3-fig6-786.svg)

Dos cargas en paralelo consumen: Carga 1 (\(P_1 = 4\,\text{kW}, \text{fp}=0.8\text{ atraso}\)) y Carga 2 (\(P_2 = 2\,\text{kW}, \text{fp}=1\)). Halla \(P_{\text{tot}}, Q_{\text{tot}}\) y \(\text{fp}_{\text{tot}}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En cargas en paralelo, se suman por separado las potencias activas (\(P_{\text{tot}} = \sum P_k\)) y las potencias reactivas (\(Q_{\text{tot}} = \sum Q_k\)) para construir el triángulo de potencias total.
- **Paso 2 · Planteamiento:** \(Q_1 = 4\tan(36.87^\circ) = 3\,\text{kvar}\), \(Q_2 = 0\).
- **Paso 3 · Despeje y cálculo:** Total: \(P = \mathbf{6\,\text{kW}},\; Q = \mathbf{3\,\text{kvar}},\; S = \sqrt{45} \approx 6.708\,\text{kVA},\; \text{fp} = 6/6.708 = \mathbf{0.894\text{ atraso}}\).
- **Comprobación:** Comprueba el triángulo de potencias total \(S^2 = P^2 + Q^2 = 36 + 9 = 45\) y unidades (kW, kvar, kVA).

</details>

**Ejercicio 6 (Nivel 3 · Examen)**

![Valor RMS de señal con dos armónicos](/content/figures/circuitos/circuitos-ii-m3-fig8-786.svg)

Una corriente vale \(i(t) = 3 + 4\cos(100t)\,\text{A}\). Calcula \(I_{\text{rms}}\) y la potencia disipada en \(R = 5\,\Omega\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por ortogonalidad de componentes de distinta frecuencia, el valor eficaz (RMS) total es la raíz de la suma de los cuadrados de los valores RMS individuales: \(I_{\text{rms}} = \sqrt{I_{\text{dc}}^2 + (I_m/\sqrt{2})^2}\), y \(P = I_{\text{rms}}^2 R\).
- **Desarrollo paso a paso:** Por ortogonalidad de frecuencias distintas: \(I_{\text{rms}} = \sqrt{3^2 + (4/\sqrt{2})^2} = \sqrt{9 + 8} = \sqrt{17} \approx \mathbf{4.123\,\text{A}}\). \(P = 17(5) = \mathbf{85\,\text{W}}\).
- **Comprobación:** Verifica que la potencia total coincida con la suma de potencias por frecuencia: \(P_{\text{dc}} + P_{\text{ac}} = 3^2(5) + \frac{1}{2}(4^2)(5) = 45 + 40 = 85\,\text{W}\).

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Corrección unitaria](/content/figures/circuitos/circuitos-ii-m3-fig9-786.svg)

¿Cuántos \(\text{var}\) capacitivos se necesitan para corregir a \(\text{fp} = 1.0\) una carga con \(\mathbf{S} = 10\,\text{kW} + j6\,\text{kvar}\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Para llevar el factor de potencia a la unidad (\(\text{fp} = 1\)), la potencia reactiva capacitiva añadida en paralelo debe cancelar exactamente toda la reactiva inductiva existente: \(Q_C = -Q_L\).
- **Desarrollo paso a paso:** Para anular la componente reactiva se requiere exactamente \(Q_C = \mathbf{6\,\text{kvar}}\).
- **Comprobación:** Comprueba magnitud y fase en grados/radianes y el triángulo de potencias \(S^2 = P^2 + Q^2\).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice qué signo tiene la potencia reactiva \(Q\) de un capacitor frente a un inductor.

<details>
<summary>Comprobar predicción</summary>

Capacitor: \(Q < 0\) (compensa el \(Q > 0\) del inductor).

</details>

**Detecta el error**

Un compañero calculó la potencia media en una resistencia con \(P = \frac{V_m^2}{R}\), usando el valor pico. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

La potencia sube y baja entre \(0\) y \(\frac{V_m^2}{R}\), y su promedio es la mitad: \(P = \frac{V_m^2}{2R} = \frac{V_{rms}^2}{R}\). Con 170 V de pico y 100 Ω son 144.5 W, no 289 W.

</details>

## Taller 3: Medir la potencia de un motor pequeño

> **Qué vas a resolver:** un motor de lavadora equivale a 24 Ω en serie con 48 mH, conectado a 120 V eficaces y 60 Hz. Calculas las tres potencias, compruebas sumando instante por instante y corriges el factor de potencia.

### Paso 1. Corriente

\(X = 377\cdot0.048 = 18.1\ \Omega\). \(\lvert Z\rvert = \sqrt{24^2+18.1^2} = 30.06\ \Omega\) y \(\theta = 37.0^\circ\). \(I = \frac{120}{30.06} = 3.99\) A.

### Paso 2. Las tres potencias

- \(P = I^2R = 3.99^2\cdot24 = 382\) W
- \(Q = I^2X = 3.99^2\cdot18.1 = 288\) VAR
- \(S = 120\cdot3.99 = 479\) VA

Comprueba: \(\sqrt{382^2+288^2} = 478\). Factor de potencia: \(\frac{382}{479} = 0.80\).

### Paso 3. Corregir a 1

El capacitor debe aportar los 288 VAR: \(C = \frac{288}{377\cdot120^2} = 53\ \mu\text{F}\), en **paralelo**. La corriente de la red baja a \(\frac{382}{120} = 3.19\) A. El motor sigue recibiendo lo mismo.

### Paso 4. Compruébalo instante por instante

`taller3.py`

```python
import numpy as np
import matplotlib.pyplot as plt

w, V, R, L = 2 * np.pi * 60, 120, 24, 0.048
Z = R + 1j * w * L
I = V / Z
S = V * np.conj(I)
print(f"P = {S.real:.0f} W   Q = {S.imag:.0f} VAR   S = {abs(S):.0f} VA   fp = {S.real / abs(S):.3f}")

t = np.linspace(0, 1 / 60, 100_000, endpoint=False)
v = np.sqrt(2) * V * np.cos(w * t)
i = np.sqrt(2) * abs(I) * np.cos(w * t + np.angle(I))
print(f"promedio de v·i en un ciclo = {np.mean(v * i):.0f} W   momentos en que devuelve energía: {100 * np.mean(v * i < 0):.0f} % del tiempo")
C = S.imag / (w * V**2)
print(f"C = {C * 1e6:.0f} µF   corriente de la red: {abs(I):.2f} A -> {abs(I + 1j * w * C * V):.2f} A")

plt.plot(t * 1000, v * i)
plt.fill_between(t * 1000, v * i, where=v * i < 0, color="#ea580c", alpha=0.5, label="devuelve energía a la red")
plt.axhline(S.real, color="#059669", ls="--", label="promedio: P")
plt.xlabel("tiempo (ms)")
plt.ylabel("potencia (W)")
plt.legend()
plt.savefig("m3-potencia.png")
```

```bash
python3 taller3.py
```

```salida
P = 383 W   Q = 288 VAR   S = 479 VA   fp = 0.798
promedio de v·i en un ciclo = 383 W   momentos en que devuelve energía: 21 % del tiempo
C = 53 µF   corriente de la red: 3.99 A -> 3.19 A
```

![La potencia instantánea baja de cero dos veces por ciclo; ahí el motor devuelve energía](./figures/m3-potencia.png)

Las zonas naranja son la reactiva vista de cerca: energía que el motor pide prestada y devuelve enseguida.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(P = 600\) W | Usaste \(\frac{V^2}{R}\) con los 120 V completos | La resistencia no recibe los 120 V: usa \(I^2R\). |
| \(P = 191\) W | Dividiste entre 2 con valores eficaces | El \(\frac12\) solo va con valores **pico**. |
| El motor deja de recibir su tensión | Pusiste el capacitor en serie | La corrección va en paralelo. |

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(\mathbf{S} = \mathbf{V}_{\text{rms}}\mathbf{I}_{\text{rms}}^* = P + jQ\) | Potencia compleja | Tema 1 |
| \(Z_L = Z_{\text{th}}^*\) | Máxima transferencia en AC | Tema 2 |

## Bibliografía
- Sadiku, M. *Fundamentos de circuitos eléctricos*, McGraw-Hill, Cap. 11.

## Autoevaluación del capítulo

```practica
id: ac-p
pregunta: Con \(V_{rms}=120\), \(I_{rms}=5\) y factor de potencia \(0{,}8\), ¿la potencia media \(P\)?
respuesta: 480
unidad: W
tolerancia: 1%
pista: \(P=V_{rms}I_{rms}\cos\theta\).
solucion: \(120\cdot5\cdot0{,}8=480\ \text{W}\).
paso: \(120\cdot5\cdot0{,}8=480\ \text{W}\).
```

```practica
id: ac-s
pregunta: Con esos mismos \(V_{rms}=120\), \(I_{rms}=5\), ¿la potencia aparente \(S\)?
respuesta: 600
unidad: VA
tolerancia: 1%
pista: \(S=V_{rms}I_{rms}\).
solucion: \(120\cdot5=600\ \text{VA}\).
paso: \(120\cdot5=600\ \text{VA}\).
```

```practica
id: ac-q
pregunta: Con \(S=600\) y \(P=480\), ¿la potencia reactiva \(Q\)?
respuesta: 360
unidad: VAR
tolerancia: 1%
pista: \(Q=\sqrt{S^2-P^2}\).
solucion: \(\sqrt{600^2-480^2}=360\ \text{VAR}\).
paso: \(\sqrt{600^2-480^2}=360\ \text{VAR}\).
```
