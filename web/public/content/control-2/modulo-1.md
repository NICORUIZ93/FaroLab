# Módulo 1: Muestreo, retención ZOH y función de transferencia discreta G(z)

**Objetivo:** entender el muestreo y el teorema de Nyquist, el retenedor de orden cero (ZOH), el mapeo exacto \(z = e^{sT_s}\) entre el plano \(s\) y el plano \(z\), y obtener la función de transferencia discreta \(G(z)\) de una planta continua.

**Vienes de:** [Módulo 0: Orientación y puerta de entrada](/curso/control-2/0).

**Sigues con:** [Módulo 2: Estabilidad en el plano z y criterio de Jury](/curso/control-2/2).

**Necesitas:** Transformada de Laplace y respuesta de sistemas continuos ([Señales y Sistemas](/curso/senales-sistemas/0)), y la exponencial compleja ([Matemáticas Base](/curso/matematicas-base/6)).

**Al terminar podrás:**
- Explicar por qué se muestrea y cómo elegir \(T_s\) con el criterio de Nyquist.
- Escribir la función del retenedor de orden cero y su efecto en la fase.
- Mapear polos del plano \(s\) al plano \(z\) con \(z = e^{sT_s}\).
- Obtener \(G(z)\) de una planta con ZOH por el método de la Transformada Z.

## Aprende construyendo

### Antes de empezar: el problema en palabras y los símbolos

Un microcontrolador no mira el motor todo el tiempo. Lo mira cada cierto rato, calcula y deja una orden fija hasta la próxima mirada. En este módulo aprendes a describir con una sola fórmula, \(G(z)\), lo que el programa «ve» del motor entre una mirada y la siguiente.

| Símbolo | Qué es | Unidad |
|---|---|---|
| \(t\) | Tiempo que corre de forma continua | s |
| \(T_s\) | Periodo de muestreo: cada cuánto se mide | s |
| \(k\) | Número de la medición: 0, 1, 2, … | sin unidad |
| \(y[k]\) | Valor medido en el instante \(t = kT_s\) | la de la salida |
| \(z^{-1}\) | «La muestra anterior»: \(z^{-1}y[k] = y[k-1]\) | sin unidad |
| \(\omega\) | Frecuencia angular: \(2\pi\) por las vueltas por segundo | rad/s |

Lo que hay que recordar de \(z^{-1}\): multiplicar por \(z^{-1}\) es atrasar una muestra. Por eso una fórmula en \(z\) se convierte directo en una línea de programa.

### Tema 1: Muestreo y el teorema de Nyquist · Fundamentos · 40 min

#### Explicación

![Esquema de Control Digital y Moderno](/content/figures/fundamentos/gap-control2.svg)

**Marco teórico**

Un controlador digital no ve la señal continua \(y(t)\): la mide cada \(T_s\) segundos (el **periodo de muestreo**) y obtiene una secuencia \(y[k] = y(kT_s)\). La **frecuencia de muestreo** es \(\omega_s = 2\pi/T_s\).

**Teorema de muestreo (Nyquist-Shannon):** para no perder información, hay que muestrear a más del doble de la frecuencia más alta presente en la señal:

\[
\omega_s > 2\,\omega_{\max}.
\]

Si se muestrea demasiado lento, aparece **aliasing**: frecuencias altas se disfrazan de bajas y el control se vuelve inestable. En la práctica de control se suele muestrear entre 10 y 30 veces el ancho de banda deseado del lazo cerrado.


#### Ejemplos

**Ejemplo numérico (frecuencia de muestreo y Nyquist):**
Si una señal contiene componentes hasta \(f_{\max} = 8\,\text{Hz}\) y se muestrea con \(T_s = 0{,}02\,\text{s}\):
1. Frecuencia de muestreo: \(f_s = 1/0{,}02 = 50\,\text{Hz}\) (\(\omega_s = 100\pi \approx 314{,}2\,\text{rad/s}\)).
2. Frecuencia de Nyquist: \(f_s/2 = 25\,\text{Hz} > 8\,\text{Hz}\), cumpliendo \(f_s > 2f_{\max}\) con margen anti-aliasing.

#### Comprueba que funciona

**Práctica guiada**

Con \(T_s = 0{,}1\,\text{s}\), ¿cuál es la frecuencia de muestreo y la frecuencia de Nyquist (la máxima representable)?

<details>
<summary>Comprobar</summary>

\(\omega_s = 2\pi/0{,}1 \approx 62{,}83\,\text{rad/s}\); la de Nyquist es la mitad, \(\omega_s/2 = \pi/0{,}1 \approx 31{,}42\,\text{rad/s}\).

</details>

### Tema 2: El retenedor de orden cero (ZOH) · Fundamentos · 40 min

#### Explicación

![Señal continua muestreada y retenida con ZOH](/content/figures/eng-editorial/ctrl2-muestreo-zoh.svg)

Observa la escalera del retenedor de orden cero: cada escalón introduce un retardo medio de `T_s / 2`.

**Marco teórico**

El conversor digital-analógico (DAC) no entrega impulsos: mantiene **constante** cada muestra durante todo el periodo \(T_s\). Ese comportamiento es el **retenedor de orden cero** (ZOH), cuya función de transferencia es

\[
\boxed{G_{\text{ZOH}}(s) = \frac{1 - e^{-T_s s}}{s}}
\]

El ZOH introduce un **retardo promedio de \(T_s/2\)**, que resta margen de fase al lazo: muestrear más lento (mayor \(T_s\)) desestabiliza. Por eso el ZOH no es un detalle: forma parte de la planta que el controlador ve.

**Detecta el error**

#### Ejemplos

Un estudiante aplica la Transformada Z directamente a \(G_p(s)\) e ignora el ZOH. El método correcto es: dividir \(G_p(s)\) entre \(s\), antitransformar, aplicar la Transformada Z y multiplicar por \((1 - z^{-1})\).

#### Comprueba que funciona

```practica
id: ap-control-2-1-2
pregunta: Con \(T_s=0{,}5\) s, un ZOH mantiene las muestras \(u[0]=4\), \(u[1]=7\). ¿Cuánto vale la señal en \(t=0{,}8\) s?
respuesta: 7
tolerancia: 1%
pista: Mira en qué intervalo de muestreo cae ese instante.
solucion: \(0{,}8\) s está en \([0{,}5;1)\), así que vale \(u[1]=7\).
paso: Mira en qué intervalo de muestreo cae ese instante.
paso: \(0{,}8\) s está en \([0{,}5;1)\), así que vale \(u[1]=7\).
```

### Tema 3: El mapeo de s a z y la estabilidad · Fundamentos · 45 min

#### Explicación

![Mapeo z = exp(sT) del plano s al plano z](/content/figures/eng-editorial/ctrl2-mapeo-s-z.svg)

Observa que todo el semiplano izquierdo estable `Re(s) < 0` queda encerrado dentro del círculo unitario `|z| < 1`.

**Marco teórico**

Cada polo continuo \(s\) se traslada al plano \(z\) mediante

\[
\boxed{z = e^{sT_s}}
\]

Consecuencias de este mapeo:
- El **semiplano izquierdo** de \(s\) (\(\operatorname{Re}(s) < 0\), estable) se mapea al **interior del círculo unitario** \(|z| < 1\).
- El **eje imaginario** (\(\operatorname{Re}(s) = 0\)) se mapea a la **circunferencia unitaria** \(|z| = 1\) (estabilidad marginal).
- El **semiplano derecho** se mapea **fuera** del círculo (\(|z| > 1\), inestable).

Por eso, en discreto, la condición de estabilidad es **todos los polos dentro del círculo unitario**.

```animacion
polos-z-simulador
```


#### Ejemplos

**Ejemplo numérico (mapeo \(z = e^{sT_s}\)):**
Para un polo continuo \(s = -2 \pm j4\,\text{rad/s}\) muestreado con \(T_s = 0{,}1\,\text{s}\):
1. Magnitud en el plano \(z\): \(|z| = e^{-2(0{,}1)} = e^{-0{,}2} \approx 0{,}819 < 1\) (estable).
2. Ángulo: \(\theta = \pm 4(0{,}1) = \pm 0{,}4\,\text{rad} \approx \pm 22{,}9^\circ\), ubicado dentro del círculo unitario.

#### Comprueba que funciona

**Práctica guiada**

¿A qué punto del plano \(z\) se mapea un polo continuo en \(s = -2\) con \(T_s = 0{,}1\,\text{s}\)?

<details>
<summary>Comprobar</summary>

\(z = e^{-2(0{,}1)} = e^{-0{,}2} \approx 0{,}8187\). Es real y \(|z| < 1\): estable y sin oscilación.

</details>

### Tema 4: Obtener G(z) paso a paso · Aplicación · 50 min

#### Explicación

Para controlar una planta continua desde un microcontrolador necesitas su modelo equivalente en tiempo discreto \(G(z)\) incluyendo el retenedor de orden cero (ZOH). El factor \((1 - z^{-1})\) representa el pulso rectangular del ZOH, mientras \(G_p(s)/s\) corresponde a la respuesta al escalón de la planta muestreada cada \(T_s\) segundos.

**Procedimiento**

\[
G(z) = (1 - z^{-1})\,\mathcal{Z}\!\left\{\mathcal{L}^{-1}\!\left\{\frac{G_p(s)}{s}\right\}\right\}
\]

![Obtención paso a paso de G(z) con retenedor de orden cero ZOH y planta G(s)](/content/figures/eng-editorial/c2-m1-zoh-planta-gz.svg)

#### Ejemplos

```pasos
titulo: Planta integradora \(G_p(s) = 1/s\) con ZOH
paso: **Dividir entre \(s\).** \(\dfrac{G_p(s)}{s} = \dfrac{1}{s^{2}}\).
paso: **Antitransformar.** \(\mathcal{L}^{-1}\{1/s^{2}\} = t\).
paso: **Transformada Z de \(t\).** \(\mathcal{Z}\{t\} = \dfrac{T_s\,z}{(z-1)^{2}}\).
paso: **Multiplicar por \((1 - z^{-1}) = \dfrac{z-1}{z}\).** \(G(z) = \dfrac{z-1}{z}\cdot\dfrac{T_s z}{(z-1)^{2}} = \dfrac{T_s}{z-1}\).
paso: **Resultado.** \(G(z) = \dfrac{T_s}{z-1}\): un integrador discreto, con su polo justo en \(z = 1\) (borde de estabilidad, como el integrador continuo en \(s=0\)).
```

```pasos
titulo: Planta de primer orden \(G_p(s) = 1/(s+1)\) con ZOH, \(T_s = 0{,}1\)
paso: **Dividir entre \(s\).** \(\dfrac{1}{s(s+1)}\), y en fracciones parciales \(= \dfrac{1}{s} - \dfrac{1}{s+1}\).
paso: **Antitransformar.** \(\mathcal{L}^{-1} = 1 - e^{-t}\).
paso: **Transformada Z.** \(\dfrac{z}{z-1} - \dfrac{z}{z - e^{-T_s}}\).
paso: **Multiplicar por \((1 - z^{-1})\) y simplificar.** \(G(z) = \dfrac{1 - e^{-T_s}}{z - e^{-T_s}}\).
paso: **Sustituir \(T_s = 0{,}1\).** \(e^{-0{,}1} \approx 0{,}9048\), así \(G(z) = \dfrac{0{,}0952}{z - 0{,}9048}\). El polo \(z = 0{,}9048\) está dentro del círculo: estable. ✓
```

#### Comprueba que funciona

```practica
id: ap-control-2-1-4
pregunta: Para \(G_p(s)=1/(s+2)\) con ZOH y \(T_s=0{,}5\) s, ¿dónde queda el polo de \(G(z)\)?
respuesta: 0,3679
tolerancia: 1%
pista: Un polo en \(s\) pasa a \(z=e^{sT_s}\).
solucion: \(z=e^{-2\cdot0{,}5}=e^{-1}\approx 0{,}3679\).
paso: Un polo en \(s\) pasa a \(z=e^{sT_s}\).
paso: \(z=e^{-2\cdot0{,}5}=e^{-1}\approx 0{,}3679\).
```

## Taller 1: De la fórmula continua a una línea de programa

> **Qué vas a resolver:** un motor cuya velocidad sigue \(G_p(s) = 1/(s+2)\). Vas a obtener \(G(z)\) con \(T_s = 0{,}1\ \text{s}\), convertirla en una ecuación que se calcula a mano y comprobar que da exactamente lo mismo que el motor real. Al final ves qué pasa si se mide demasiado lento.

### Paso 1. Dividir entre \(s\) y separar en fracciones

El retenedor mantiene la orden constante durante cada periodo. Para el motor, eso es recibir un escalón cada \(T_s\) segundos, y un escalón es \(1/s\). Por eso se divide entre \(s\):

\[
\frac{G_p(s)}{s} = \frac{1}{s(s+2)} = \frac{A}{s} + \frac{B}{s+2}
\]

- \(A\): tapa \(s\) y evalúa en \(s=0\): \(A = \frac{1}{0+2} = 0{,}5\).
- \(B\): tapa \((s+2)\) y evalúa en \(s=-2\): \(B = \frac{1}{-2} = -0{,}5\).

### Paso 2. Volver al tiempo y muestrear

\(\frac{0{,}5}{s} - \frac{0{,}5}{s+2}\) en el tiempo es \(0{,}5 - 0{,}5e^{-2t}\). Al medir en \(t = kT_s = 0{,}1k\), la exponencial queda \(e^{-0{,}2k} = (e^{-0{,}2})^k = 0{,}8187^{\,k}\).

### Paso 3. Pasar a \(z\)

Dos resultados que ya usaste en el Tema 4: \(\mathcal{Z}\{1\} = \frac{z}{z-1}\) y \(\mathcal{Z}\{a^k\} = \frac{z}{z-a}\). Con \(a = 0{,}8187\):

\[
G(z) = \frac{z-1}{z}\left[0{,}5\,\frac{z}{z-1} - 0{,}5\,\frac{z}{z-a}\right] = 0{,}5\left[1 - \frac{z-1}{z-a}\right] = \frac{0{,}5(1-a)}{z-a} = \frac{ 0{,}0906 }{z - 0{,}8187 }
\]

En el penúltimo paso se restó con denominador común: \((z-a) - (z-1) = 1-a\).

### Paso 4. Convertirla en una línea de programa

\(G(z) = \frac{Y(z)}{U(z)}\). Multiplica en cruz: \((z - a)Y = b\,U\). Divide entre \(z\) para que todo quede en muestras anteriores: \(Y = a\,z^{-1}Y + b\,z^{-1}U\). Y como \(z^{-1}\) es «la muestra anterior»:

\[
y[k] = 0{,}8187\,y[k-1] + 0{,}0906\,u[k-1]
\]

### Paso 5. Calcular tres muestras a mano

Motor quieto (\(y[0]=0\)) y orden \(u = 1\) desde el comienzo:

| \(k\) | Cuenta | \(y[k]\) |
|---|---|---|
| 1 | \(0{,}8187\cdot 0 + 0{,}0906\cdot 1\) | 0,0906 |
| 2 | \(0{,}8187\cdot 0{,}0906 + 0{,}0906\) | 0,1648 |
| 3 | \(0{,}8187\cdot 0{,}1648 + 0{,}0906\) | 0,2256 |

La fórmula exacta en \(t = 0{,}3\) da \(0{,}5(1-e^{-0{,}6}) = 0{,}2256\): igual. Con retenedor, \(G(z)\) no es una aproximación: en los instantes de medición coincide con el motor.

### Paso 6. Compruébalo y mira el aliasing

`taller1.py`

```python
import numpy as np
import matplotlib.pyplot as plt

Ts = 0.1
a = np.exp(-2 * Ts)          # polo discreto: z = e^(s·Ts) con s = -2
b = 0.5 * (1 - a)

y = [0.0]
for k in range(1, 31):
    y.append(a * y[k - 1] + b * 1.0)      # la línea que correría en el microcontrolador

exacta = lambda t: 0.5 * (1 - np.exp(-2 * t))
print(f"a = {a:.4f}   b = {b:.4f}")
for k in (1, 2, 3, 30):
    print(f"k={k:2d}  programa = {y[k]:.4f}   motor real = {exacta(k * Ts):.4f}")

# Aliasing: una vibración de 9 Hz medida 10 veces por segundo
t = np.linspace(0, 1, 1000)
m = np.arange(0, 1.01, 0.1)
plt.plot(t, np.sin(2 * np.pi * 9 * t), alpha=0.45, label="vibración real: 9 Hz")
plt.plot(m, np.sin(2 * np.pi * 9 * m), "o--", label="lo que ve el programa: 1 Hz")
plt.xlabel("tiempo (s)")
plt.legend(loc="upper right")
plt.savefig("m1-aliasing.png")
```

```bash
python3 taller1.py
```

```salida
a = 0.8187   b = 0.0906
k= 1  programa = 0.0906   motor real = 0.0906
k= 2  programa = 0.1648   motor real = 0.1648
k= 3  programa = 0.2256   motor real = 0.2256
k=30  programa = 0.4988   motor real = 0.4988
```

![Una vibración de 9 Hz medida 10 veces por segundo parece una onda lenta de 1 Hz](./figures/m1-aliasing.png)

La vibración da 9 vueltas por segundo, pero los puntos medidos dibujan una onda de 1 vuelta. El programa no tiene forma de notar el engaño: por eso se pone un filtro **antes** de medir, no después.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(b = 0{,}1813\) | Olvidaste el \(0{,}5\) de las fracciones parciales | La ganancia de \(1/(s+2)\) en reposo es \(1/2\): \(b = 0{,}5(1-a)\). |
| \(a = 1{,}2214\) | Usaste \(e^{+2T_s}\) | El polo es \(s=-2\), con signo menos. Un polo mayor que 1 sería inestable. |
| \(a = 0{,}1353\) | Pusiste \(T_s = 1\) | \(T_s = 0{,}1\): el exponente es \(-2\cdot 0{,}1 = -0{,}2\). |
| \(y\) llega a 1 y no a 0,5 | Perdiste la ganancia | Comprueba con \(z = 1\): \(G(1) = \frac{b}{1-a}\) debe dar \(0{,}5\). |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 2 · Aplicación)**
Mapea los polos continuos \(s = -5\) y \(s = 0\) al plano \(z\) con \(T_s = 0{,}1\,\text{s}\) y di si cada uno es estable.

<details>
<summary>Ver solución</summary>

- \(s = -5\): \(z = e^{-0{,}5} \approx 0{,}6065\), dentro del círculo → estable.
- \(s = 0\): \(z = e^{0} = 1\), sobre el círculo → marginalmente estable (integrador).

</details>

**Ejercicio 2 (Nivel 3 · Aplicación)**
Obtén \(G(z)\) con ZOH para \(G_p(s) = 1/(s+2)\) con \(T_s = 0{,}1\,\text{s}\).

<details>
<summary>Ver solución</summary>

- **Regla:** \(G(z) = \dfrac{1}{a}\cdot\dfrac{1 - e^{-aT_s}}{z - e^{-aT_s}}\) con \(a = 2\) (la ganancia en reposo de \(1/(s+a)\) es \(1/a\)).
- **Cálculo:** \(e^{-2(0{,}1)} = e^{-0{,}2} \approx 0{,}8187\); \(b = \dfrac{1}{2}(1 - 0{,}8187) = 0{,}0906\).
- **Resultado:** \(G(z) = \dfrac{0{,}0906}{z - 0{,}8187}\). Polo dentro del círculo → estable. \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-nyquist
pregunta: Una señal con frecuencia máxima de 10 Hz. ¿Frecuencia mínima de muestreo (Nyquist) en Hz?
respuesta: 20
unidad: Hz
tolerancia: 1%
pista: \(f_s>2f_{max}\).
solucion: \(2\times10=20\ \text{Hz}\).
paso: \(2\times10=20\ \text{Hz}\).
paso: Resultado comprobado: 20.
```

```practica
id: c2-ts
pregunta: Si el periodo de muestreo es \(T_s=0{,}1\ \text{s}\), ¿cuál es la frecuencia de muestreo \(f_s\) en Hz?
respuesta: 10
unidad: Hz
tolerancia: 1%
pista: \(f_s=1/T_s\).
solucion: \(1/0{,}1=10\ \text{Hz}\).
paso: \(1/0{,}1=10\ \text{Hz}\).
paso: Resultado comprobado: 10.
```
