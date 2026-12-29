# Módulo 8: Laplace aplicada: ecuaciones diferenciales y circuitos en el dominio s

**Vienes de:** [Señales y Sistemas, módulo 7](/curso/senales-sistemas/7).

**Sigues con:** [Módulo 9: Series de Fourier](/curso/senales-sistemas/9).
**Necesitas:** Transitorios ([Circuitos, módulos 12–13](/curso/electronica-i/5)) y Laplace inversa ([Módulo 7](/curso/senales-sistemas/7)).
**Al terminar podrás:**
- Transformar circuitos RLC directamente al dominio \(s\) con impedancias \(sL\) y \(\frac{1}{sC}\) e incluir condiciones iniciales.
- Definir función de transferencia \(G(s)\), polos, ceros y leer la estabilidad en el plano \(s\).

### Antes de empezar: el problema en palabras y los símbolos

Resolver un RLC en el tiempo pide plantear una ecuación diferencial y buscar constantes. En el mundo de \(s\), la bobina y el capacitor se convierten en «resistencias» que dependen de \(s\), y el circuito se resuelve con divisores, como en Circuitos I. Si había energía guardada, aparece como una fuente más.

| Elemento | En \(s\) | Si ya tenía energía |
|---|---|---|
| Resistencia \(R\) | \(R\) | nada |
| Bobina \(L\) | \(sL\) | fuente \(L\,i(0)\) en serie |
| Capacitor \(C\) | \(\frac{1}{sC}\) | fuente \(\frac{v(0)}{s}\) en serie |

### Tema 1: Circuitos en s, función de transferencia, polos y ceros · Integración · 45 min

#### Explicación

**Problema de apertura**
¿Cómo resuelves un circuito RLC completo con condiciones iniciales sin plantear ninguna EDO en el tiempo?

Transformando \(v_L = L\,di/dt\) con Laplace obtenemos \(V_L(s) = sL\,I_L(s) - L\,i_L(0^-)\), y para el capacitor \(I_C(s) = sC\,V_C(s) - C\,v_C(0^-)\). Con **condiciones iniciales nulas**, todo circuito se vuelve puramente algebraico con impedancias \(Z_R = R\), \(Z_L = sL\) y \(Z_C = \frac{1}{sC}\):

![Circuito RLC transformado al dominio s](/content/figures/senales/s08-circuito-s.svg)

\[
\boxed{\,G(s) = \frac{V_o(s)}{V_i(s)} = \frac{\frac{1}{sC}}{R + sL + \frac{1}{sC}} = \frac{1}{LC s^2 + RC s + 1}\,}
\]

Las raíces del numerador son los **ceros**, las del denominador son los **polos** (¡los mismos autovalores que en [Cálculo, capítulo 8](/curso/calculo/8)!). Un sistema LTI es estable si y solo si **todos sus polos están en el semiplano izquierdo** (\(\operatorname{Re}(p_k) < 0\)).

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Circuitos en s, función de transferencia, polos y ceros)**

**Ejemplo.** Filtro RC pasa-bajas (entrada en R+C, salida en C). En el dominio \(s\), el capacitor es \(1/(sC)\) y por divisor de tensión:
- \(H(s)=\dfrac{1/(sC)}{R+1/(sC)}=\dfrac{1}{1+RCs}\).
- **Polo** en \(s=-1/(RC)\) (y sin ceros finitos). Con \(R=1\,\text{k}\Omega\), \(C=1\,\mu\text{F}\): polo en \(s=-1000\,\text{rad/s}\), la frecuencia de corte.

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-8-1
pregunta: En un pasa-bajas RC con \(R=2\ \text{k}\Omega\) y \(C=5\ \mu\text{F}\), ¿en qué \(s\) está el polo?
respuesta: -100
unidad: rad/s
tolerancia: 1%
pista: La función de transferencia es \(1/(1+sRC)\).
solucion: \(s=-1/RC=-100\) rad/s.
paso: La función de transferencia es \(1/(1+sRC)\).
paso: \(s=-1/RC=-100\) rad/s.
```

## Taller 8: Un RLC con el capacitor ya cargado

> **Qué vas a resolver:** \(R = 6\ \Omega\), \(L = 1\ \text{H}\), \(C = 0{,}125\ \text{F}\) en serie con una fuente de 12 V que se conecta en \(t=0\). El capacitor ya estaba a 4 V.

### Paso 1. El circuito en \(s\)

- Fuente: \(\frac{12}{s}\).
- Capacitor: \(\frac{1}{0{,}125s} = \frac8s\), más su fuente de carga previa, \(\frac4s\), que se opone.

La corriente es tensión neta entre impedancia total:

\[
I(s) = \frac{\frac{12}{s}-\frac4s}{6 + s + \frac8s} = \frac{8}{s^2+6s+8} = \frac{8}{(s+2)(s+4)}
\]

Se multiplicó arriba y abajo por \(s\).

### Paso 2. La corriente en el tiempo

Tapando: \(\frac{8}{(s+2)(s+4)} = \frac{4}{s+2} - \frac{4}{s+4}\). Entonces \(i(t) = 4e^{-2t} - 4e^{-4t}\) A. En \(t=0\) da 0: la bobina no deja que la corriente salte.

### Paso 3. La tensión del capacitor

\(V_C = \frac4s + \frac8s I = \frac4s + \frac{64}{s(s+2)(s+4)}\). Tapando en el segundo término: \(\frac{8}{s} - \frac{16}{s+2} + \frac{8}{s+4}\). En total:

\[
v_C(t) = 12 - 16e^{-2t} + 8e^{-4t}\ \text{V}
\]

Extremos: en \(t=0\), \(12-16+8 = 4\) V; al final, 12 V. Correcto.

### Paso 4. Compruébalo

`taller8.py`

```python
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

R, L, C, V = 6.0, 1.0, 0.125, 12.0
t = np.linspace(0, 3, 301)
real = solve_ivp(lambda q, x: [(V - R * x[0] - x[1]) / L, x[0] / C], (0, 3), [0, 4], t_eval=t, rtol=1e-9).y
i = 4 * np.exp(-2 * t) - 4 * np.exp(-4 * t)
v = 12 - 16 * np.exp(-2 * t) + 8 * np.exp(-4 * t)
print(f"mayor diferencia: corriente {abs(real[0] - i).max():.1e} A, tensión {abs(real[1] - v).max():.1e} V")
k = i.argmax()
print(f"corriente máxima: {i[k]:.3f} A en t = {t[k]:.2f} s   (a mano: ln(2)/2 = {np.log(2) / 2:.3f} s)")

plt.plot(t, v, label="tensión del capacitor (V)")
plt.plot(t, i, label="corriente (A)")
plt.xlabel("tiempo (s)")
plt.legend()
plt.savefig("m8-rlc.png")
```

```bash
python3 taller8.py
```

```salida
mayor diferencia: corriente 2.7e-07 A, tensión 4.9e-07 V
corriente máxima: 1.000 A en t = 0.35 s   (a mano: ln(2)/2 = 0.347 s)
```

![La tensión del capacitor sube de 4 a 12 voltios; la corriente sube, llega a un máximo y se apaga](./figures/m8-rlc.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(v_C(0) = 0\) | Olvidaste los 4 V guardados | Suma \(\frac4s\) a \(V_C\) y réstalo de la fuente. |
| \(I = \frac{12}{(s+2)(s+4)}\) | No restaste la carga previa | La tensión que empuja es \(12-4 = 8\) V. |
| \(i(0) \ne 0\) | Pusiste \(\frac1{sL}\) para la bobina | La bobina es \(sL\); el capacitor es \(\frac{1}{sC}\). |

### Tema 2: Práctica de circuitos en el dominio s y polos · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Función de transferencia RLC](/content/figures/senales/senales-sistemas-m8-fig2-719.svg)

En la figura (\(R = 6\,\Omega, L = 1\,\text{H}, C = 0.125\,\text{F}\)), escribe \(G(s) = V_C(s)/V_i(s)\) y halla sus polos.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Con condiciones iniciales nulas, el RLC serie en el dominio \(s\) es un divisor de impedancias \(Z_R = R\), \(Z_L = sL\) y \(Z_C = \frac{1}{sC}\): \(G(s) = \frac{1/(sC)}{R + sL + 1/(sC)} = \frac{1}{LC s^2 + RC s + 1}\).
- **Desarrollo paso a paso:** \[G(s) = \frac{1}{0.125 s^2 + 0.75 s + 1} = \frac{8}{s^2 + 6s + 8} = \frac{8}{(s+2)(s+4)}\]
Polos en \(\mathbf{s = -2}\) y \(\mathbf{s = -4}\) (estable, sobreamortiguado).
- **Comprobación:** En DC (\(s = 0\)), \(G(0) = 8/8 = 1\) (el capacitor queda cargado a la tensión de entrada) y ambos polos cumplen \(\operatorname{Re}(s) < 0\).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Respuesta al escalón por Laplace](/content/figures/senales/senales-sistemas-m8-fig3-719.svg)

Para el RLC anterior con \(V_i(s) = 12/s\) (escalón de \(12\,\text{V}\), reposo inicial), halla \(v_C(t)\) por Laplace y compárala con el módulo 5 de Electrónica I.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** La respuesta a un escalón en \(s\) se calcula multiplicando \(V_C(s) = G(s)V_i(s)\) con \(V_i(s) = 12/s\) y aplicando fracciones parciales antes de antitransformar.
- **Desarrollo paso a paso:** \(V_C(s) = \frac{96}{s(s+2)(s+4)} = \frac{12}{s} - \frac{24}{s+2} + \frac{12}{s+4} \implies \mathbf{v_C(t) = (12 - 24e^{-2t} + 12e^{-4t})u(t)\,\text{V}}\) (idéntica a la resuelta por EDO).
- **Comprobación:** En \(t = 0^+\): \(12 - 24 + 12 = 0\,\text{V}\); en \(t \to \infty\): \(v_C(\infty) = 12\,\text{V}\) (teorema del valor final confirmado).

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Condición inicial en Laplace](/content/figures/senales/senales-sistemas-m8-fig4-719.svg)

Un inductor \(L = 0.5\,\text{H}\) con \(i_L(0^-) = 4\,\text{A}\) se conecta en \(t=0\) a \(R = 10\,\Omega\) sin fuente externa. Halla \(I_L(s)\) e \(i_L(t)\) por Laplace.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Un inductor con corriente inicial \(i_L(0^-)\) se modela en Laplace como \(Z_L = sL\) en serie con una fuente de tensión de valor \(L\,i_L(0^-)\) de polaridad opuesta a la caída: \(V_L(s) = L[s I_L(s) - i_L(0^-)]\).
- **Desarrollo paso a paso:** LKV en \(s\): \(10 I_L(s) + 0.5[s I_L(s) - 4] = 0 \implies (0.5s + 10)I_L(s) = 2 \implies I_L(s) = \frac{4}{s + 20} \implies \mathbf{i_L(t) = 4e^{-20t}u(t)\,\text{A}}\).
- **Comprobación:** En \(t = 0^+\), \(i_L(0^+) = 4\,\text{A} = i_L(0^-)\) (continuidad de corriente) y la constante de tiempo es \(\tau = L/R = 0.5/10 = 0.05\,\text{s} = 1/20\,\text{s}\).

</details>

**Ejercicio 4 (Nivel 3 · Examen)**

![Estabilidad en el plano s](/content/figures/senales/senales-sistemas-m8-fig5-719.svg)

¿Qué polos posee \(G(s) = \dfrac{s + 5}{s(s^2 + 4s + 8)}\) y es BIBO estable?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** Polos en \(\mathbf{s = 0}\) y \(\mathbf{s = -2 \pm j2}\). Por el polo en el origen \(s = 0\), **no es BIBO estable** (un escalón produce una rampa creciente).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice dónde están los polos de un sistema estable en el plano \(s\).

<details>
<summary>Comprobar predicción</summary>

Todos estrictamente en el semiplano izquierdo (\(\operatorname{Re}(s) < 0\)).

</details>

**Detecta el error**

Un compañero pasó a Laplace un circuito cuya bobina ya llevaba 2 A, y la reemplazó solo por \(sL\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Perdió la energía guardada. \(\mathcal{L}\{L\frac{di}{dt}\} = sLI(s)-Li(0^-)\): además de \(sL\) va una fuente de valor \(Li(0^-)\) en serie. En el capacitor, una fuente \(\frac{v(0^-)}{s}\) en serie, o \(Cv(0^-)\) de corriente en paralelo.

</details>

## Resumen de fórmulas
\(G(s) = \frac{Y(s)}{U(s)}\) (con condiciones iniciales nulas); estabilidad \(\iff \operatorname{Re}(\text{polos}) < 0\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.

## Autoevaluación del capítulo

```practica
id: ss-zc
pregunta: La impedancia de un capacitor en el dominio \(s\) es \(Z_C=1/(sC)\). Para \(C=0{,}5\ \text{F}\), \(Z_C=k/s\). ¿Cuánto vale \(k\)?
respuesta: 2
unidad: 
tolerancia: 1%
pista: \(k=1/C\).
solucion: \(1/0{,}5=2\), así \(Z_C=2/s\).
paso: \(1/0{,}5=2\), así \(Z_C=2/s\).
paso: Resultado comprobado: 2.
```
```practica
id: ss8-zl
pregunta: ¿Cuál es la impedancia en el dominio de Laplace de un inductor ideal de inductancia L = 0,2 H?
opciones:
- 0,2 / s
- [x] 0,2 s
- 5 s
- 0,2 s²
pista: Para un inductor, Z_L(s) = sL.
paso: La relación v = L di/dt en Laplace (c.i. nulas) es V(s) = sL·I(s).
paso: Sustituyendo L = 0,2 H se obtiene Z_L(s) = 0,2 s.
```
