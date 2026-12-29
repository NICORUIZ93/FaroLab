# Módulo 0: Señales: clasificación, energía y potencia

> **Contrato del curso (Regla 1 y 2 — Grafo de Dependencias)**
> - **Qué NO cubre (Fuente Única de Verdad):** **Es dueño único de Transformada de Laplace (M5–M8).** No cubre diseño de controladores en lazo cerrado (`control-1`).

**Vienes de:** [Circuitos II, módulo 6](/curso/circuitos-ii/6) — ya analizas circuitos en tiempo y frecuencia.

**Sigues con:** [Módulo 1: Operaciones con señales y señales singulares](/curso/senales-sistemas/1).
**Necesitas:** Integrales impropias ([Cálculo, capítulo 5](/curso/calculo/5)) y RMS ([Circuitos II, módulo 3](/curso/circuitos-ii/3)).
**Al terminar podrás:**
- Distinguir señales continuas, discretas, periódicas, pares e impares.
- Calcular energía \(E\) y potencia media \(P\) de señales continuas y discretas.

### Antes de empezar: el problema en palabras y los símbolos

Una señal es algo que cambia y que quieres medir: la voz en un micrófono, la temperatura de un horno, los latidos del corazón. Este módulo responde a una pregunta básica: **¿qué tan grande es una señal?** No sirve mirar solo el pico: un golpe seco puede ser alto y durar nada.

| Símbolo | Qué es |
|---|---|
| \(x(t)\) | Valor de la señal en el instante \(t\); el tiempo corre sin saltos |
| \(x[n]\) | Valor de la muestra número \(n\); los corchetes avisan que solo hay enteros |
| \(u(t)\) | Escalón: vale 0 antes de \(t=0\) y 1 después. «Enciende» lo que multiplica |
| \(\int\) | Suma continua: el área bajo la curva |
| \(\lvert x\rvert^2\) | Tamaño al cuadrado; en 1 Ω, es la potencia en vatios |

### Tema 1: Qué es una señal: continua, discreta, analógica y digital · Fundamentos · 25 min

#### Explicación

**Fundamento teórico:** Una **señal** es una función que transporta información física sobre un fenómeno (voltaje, presión sonora, posición). Si la variable independiente \(t\) pertenece a un continuo real hablamos de tiempo continuo \(x(t)\); si solo se define en instantes enteros \(n\), de tiempo discreto \(x[n]\). Por su parte, *analógico vs digital* se refiere a si la **amplitud** es continua o cuantizada en niveles finitos.

**Problema de apertura**
¿Cómo mides el tamaño de una señal que se extingue con el tiempo frente a una señal periódica que dura para siempre?

Una **señal** es una función que transporta información sobre un fenómeno físico: en tiempo continuo \(x(t)\) está definida para todo \(t \in \mathbb{R}\); en tiempo discreto \(x[n]\) solo existe en instantes enteros \(n \in \mathbb{Z}\).

![Señal continua y señal discreta](/content/figures/senales/s00-continua-discreta.svg)

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Qué es una señal: continua, discreta, analógica y digital)**

**Ejemplo.** Clasifica tres señales:
- \(x(t)=\cos(2\pi\cdot 50\,t)\): **continua** (definida para todo \(t\)) y **analógica** (amplitud en un rango continuo).
- \(x[n]=\cos(0{,}1\pi n)\): **discreta** (solo en instantes enteros \(n\)) pero de amplitud continua.
- El audio de un CD: **digital** — discreta en el tiempo (muestreada a 44,1 kHz) **y** cuantizada en amplitud (16 bits).

La regla: *continua/discreta* se refiere al **tiempo**; *analógica/digital* se refiere a la **amplitud**.

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-0-1
pregunta: Una señal continua \(\cos(2\pi\cdot 50t)\) se muestrea a 400 Hz. ¿Cuántas muestras caen en un periodo?
respuesta: 8
tolerancia: 1%
pista: Divide la frecuencia de muestreo entre la de la señal.
solucion: \(400/50=8\) muestras.
paso: Divide la frecuencia de muestreo entre la de la señal.
paso: \(400/50=8\) muestras.
```

### Tema 2: Señales periódicas, pares e impares · Fundamentos · 20 min

#### Explicación

![Comparación visual de una señal par y una señal impar](/content/figures/eng-editorial/sen-par-impar.svg)

Observa la simetría respecto al eje vertical en la señal par (`cos t`) y respecto al origen en la impar (`sen t`).

**Fundamento teórico:** Una señal es periódica si existe \(T>0\) tal que \(x(t+T)=x(t)\) para todo \(t\); el menor \(T>0\) es su periodo fundamental \(T_0\). Además, toda señal admite una descomposición única en parte par (simétrica: \(x_p(t)=\frac{1}{2}[x(t)+x(-t)]\)) y parte impar (antisimétrica: \(x_i(t)=\frac{1}{2}[x(t)-x(-t)]\)), propiedad clave para simplificar integrales y series de Fourier.

Una señal es **periódica** de periodo fundamental \(T > 0\) si \(x(t + T) = x(t)\) para todo \(t\). Toda señal se descompone en parte **par** (\(x_p(-t) = x_p(t)\)) e **impar** (\(x_i(-t) = -x_i(t)\)):

\[
\boxed{\,x_p(t) = \frac{x(t) + x(-t)}{2}, \qquad x_i(t) = \frac{x(t) - x(-t)}{2}\,}
\]

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Señales periódicas, pares e impares)**

**Ejemplo.** Para \(x(t) = t + t^{2}\), separa su parte par e impar con \(x_e=\tfrac{x(t)+x(-t)}{2}\), \(x_o=\tfrac{x(t)-x(-t)}{2}\):
- \(x(-t) = -t + t^{2}\).
- \(x_e(t) = \tfrac{(t+t^2)+(-t+t^2)}{2} = t^{2}\) (par ✓).
- \(x_o(t) = \tfrac{(t+t^2)-(-t+t^2)}{2} = t\) (impar ✓).

Y el periodo de \(\cos(3t)\) es \(T = 2\pi/3\), porque \(T=2\pi/\omega\) con \(\omega=3\).

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-0-2
pregunta: Para \(x(t)=t^3+4t^2\), ¿cuánto vale la parte par en \(t=2\)?
respuesta: 16
tolerancia: 1%
pista: La parte par es \((x(t)+x(-t))/2\).
solucion: \(x_e=4t^2\), que en 2 vale 16.
paso: La parte par es \((x(t)+x(-t))/2\).
paso: \(x_e=4t^2\), que en 2 vale 16.
```

### Tema 3: Energía y potencia de una señal · Fundamentos · 30 min

#### Explicación

![Comparación entre señal de energía (pulso que decae, E finita, P=0) y señal de potencia (periódica, E infinita, P finita)](/content/figures/eng-editorial/ss-m0-energia-potencia.svg)

**Fundamento teórico:** Por convención normalizada sobre una carga de \(1\,\Omega\), la potencia instantánea es \(|x(t)|^2\). Si la integral total \(E = \int_{-\infty}^{\infty} |x(t)|^2\,dt\) es finita (típico de pulsos y transitorios que se apagan), la señal es de **energía** (y su potencia promedio es 0). Si \(E=\infty\) pero el promedio temporal \(P = \lim_{T\to\infty}\frac{1}{2T}\int_{-T}^T |x(t)|^2\,dt\) es finito y positivo (típico de señales periódicas), es de **potencia**.

Tomando una resistencia unitaria \(R = 1\,\Omega\), la potencia instantánea es \(\lvert x(t)\rvert^2\). Integrando en todo el tiempo obtenemos la **energía total** \(E\), y promediando en un intervalo grande la **potencia media** \(P\):

\[
\boxed{\,E = \int_{-\infty}^\infty \lvert x(t)\rvert^2\,dt, \qquad P = \lim_{T\to\infty}\frac{1}{T}\int_{-T/2}^{T/2} \lvert x(t)\rvert^2\,dt\,}
\]

#### Ejemplos

**Procedimiento y ejemplo resuelto paso a paso (Energía y potencia de una señal)**

**Ejemplo.** Clasifica \(x(t) = e^{-2t}u(t)\) por energía/potencia:
- **Energía:** \(E=\int_0^\infty (e^{-2t})^2\,dt = \int_0^\infty e^{-4t}\,dt = \tfrac{1}{4}\) (finita).
- Como \(0 < E < \infty\), es una **señal de energía** y su potencia media es \(0\).
- En cambio, \(\cos(\omega t)\) tiene energía infinita pero potencia \(P=\tfrac{A^2}{2}\): es **señal de potencia**.

#### Comprueba que funciona

```practica
id: ap-senales-sistemas-0-3
pregunta: ¿Cuál es la energía de \(x(t)=3e^{-t}u(t)\)?
respuesta: 4,5
tolerancia: 1%
pista: Integra el cuadrado de la señal desde 0.
solucion: \(\int_0^\infty 9e^{-2t}dt=4{,}5\).
paso: Integra el cuadrado de la señal desde 0.
paso: \(\int_0^\infty 9e^{-2t}dt=4{,}5\).
```

## Taller 0: ¿Golpe o zumbido? Mide el tamaño de dos señales

> **Qué vas a resolver:** un golpe que se apaga, \(x(t) = 4e^{-2t}u(t)\), y un zumbido que no termina, \(w(t) = 3\cos(2\pi\cdot 60t)\). Decides cuál se mide con energía y cuál con potencia.

### Paso 1. El golpe

La energía es el área de \(x^2\). Primero eleva al cuadrado: \((4e^{-2t})^2 = 16e^{-4t}\) (el 4 se eleva y el exponente se duplica). Después integra desde 0, porque antes no hay señal:

\[
E = \int_0^\infty 16e^{-4t}\,dt = 16\left[\frac{e^{-4t}}{-4}\right]_0^\infty = 16\left(0 - \frac{1}{-4}\right) = 4\ \text{J}
\]

Da un número finito: es una **señal de energía**. Si repartes 4 J en un tiempo infinito, la potencia media es 0.

### Paso 2. El zumbido

Aquí el área nunca deja de crecer: energía infinita. Se usa el promedio por segundo. Con \(\cos^2\alpha = \frac{1+\cos 2\alpha}{2}\):

\[
P = \text{promedio de } 9\cos^2(\cdot) = 9\cdot\frac12 + \underbrace{\text{promedio de }\tfrac92\cos(2\,\cdot)}_{0} = 4{,}5\ \text{W}
\]

La segunda parte es una onda que pasa el mismo tiempo arriba que abajo, y por eso promedia cero.

### Paso 3. Compruébalo sumando rectángulos

`taller0.py`

```python
import numpy as np

dt = 1e-5
t = np.arange(0, 10, dt)
golpe = 4 * np.exp(-2 * t)
zumbido = 3 * np.cos(2 * np.pi * 60 * t)

for hasta in (0.5, 1, 5, 10):
    m = t < hasta
    eg, ez = np.sum(golpe[m] ** 2) * dt, np.sum(zumbido[m] ** 2) * dt
    print(f"hasta {hasta:4} s:  golpe E = {eg:.3f} J  P = {eg / hasta:.3f} W   |   zumbido E = {ez:6.2f} J  P = {ez / hasta:.3f} W")
```

```bash
python3 taller0.py
```

```salida
hasta  0.5 s:  golpe E = 3.459 J  P = 6.917 W   |   zumbido E =   2.25 J  P = 4.500 W
hasta    1 s:  golpe E = 3.927 J  P = 3.927 W   |   zumbido E =   4.50 J  P = 4.500 W
hasta    5 s:  golpe E = 4.000 J  P = 0.800 W   |   zumbido E =  22.50 J  P = 4.500 W
hasta   10 s:  golpe E = 4.000 J  P = 0.400 W   |   zumbido E =  45.00 J  P = 4.500 W
```

Lee las columnas hacia abajo. La energía del golpe se detiene en 4 y su potencia se va a 0. La energía del zumbido sigue subiendo, pero su potencia se queda en 4,5. Esa es la diferencia entre los dos tipos.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(E = 8\) | Integraste \(16e^{-2t}\) | Al elevar al cuadrado el exponente se duplica: \(e^{-4t}\). |
| \(E = 1\) | Olvidaste elevar el 4 | \(4^2 = 16\), y \(16/4 = 4\). |
| \(P = 9\) | Usaste el pico al cuadrado | Falta el \(\frac12\) del promedio de \(\cos^2\). |

### Tema 4: Práctica de clasificación, energía y potencia de señales · Aplicación · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Energía de exponencial causal](/content/figures/senales/senales-sistemas-m0-fig2-68.svg)

Calcula la energía total de \(x(t) = 4 e^{-2t} u(t)\) (donde \(u(t)=1\) para \(t \ge 0\) y \(0\) antes).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Energía total de señal continua: \(E = \int_{-\infty}^{\infty} |x(t)|^2\,dt\) (normalizada en \(1\,\Omega\)); el escalón \(u(t)\) fija el límite inferior en \(0\).
- **Desarrollo paso a paso:** \[E = \int_0^\infty 16 e^{-4t}\,dt = 16\left[-\frac{1}{4}e^{-4t}\right]_0^\infty = \mathbf{4\,\text{J}}\]
- **Comprobación:** El integrando \(16e^{-4t} > 0\) decae exponencialmente y la energía resulta finita y positiva (\(4\,\text{J} > 0\)), por lo que es una señal de energía (\(P=0\)).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Potencia media de senoide](/content/figures/senales/senales-sistemas-m0-fig3-68.svg)

Calcula la potencia media de \(x(t) = 10\cos(50t + 30^\circ)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Potencia media de una señal periódica: \(P = \frac{1}{T}\int_0^T |x(t)|^2\,dt\); para una senoide \(A\cos(\omega t + \phi)\), el promedio de \(\cos^2\) en un periodo es \(1/2\), independiente de \(\omega\) y \(\phi\).
- **Desarrollo paso a paso:** En un periodo, el promedio de \(\cos^2\) es \(1/2\): \(P = \frac{10^2}{2} = \mathbf{50\,\text{W}}\).
- **Comprobación:** Usando \(V_{\text{rms}} = A/\sqrt{2} = 10/\sqrt{2}\), \(P = V_{\text{rms}}^2 / 1\,\Omega = 100/2 = 50\,\text{W}\). Coincide.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Descomposición par/impar](/content/figures/senales/senales-sistemas-m0-fig4-68.svg)

Halla la parte par e impar de \(x(t) = e^{-t} u(t)\) para \(t \neq 0\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Descomposición única par/impar: \(x_p(t) = \frac{x(t) + x(-t)}{2}\) y \(x_i(t) = \frac{x(t) - x(-t)}{2}\).
- **Desarrollo paso a paso:** \(x_p(t) = \frac{1}{2}e^{-\lvert t\rvert}\), \(x_i(t) = \frac{1}{2}\operatorname{sgn}(t)e^{-\lvert t\rvert}\).
- **Comprobación:** Para \(t > 0\), \(x_p(t) + x_i(t) = \frac{1}{2}e^{-t} + \frac{1}{2}e^{-t} = e^{-t}\); para \(t < 0\), \(x_p(t) + x_i(t) = \frac{1}{2}e^{t} - \frac{1}{2}e^{t} = 0\). Reconstruye \(x(t)\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Periodo fundamental de suma de senoides](/content/figures/senales/senales-sistemas-m0-fig5-68.svg)

Halla el periodo fundamental de \(x(t) = \cos(2\pi t) + \operatorname{sen}(3\pi t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Suma de señales periódicas: es periódica si el cociente \(T_1/T_2\) es racional, y el periodo fundamental es el mínimo común múltiplo \(\operatorname{mcm}(T_1, T_2)\).
- **Desarrollo paso a paso:** \(T_1 = 1\,\text{s}\), \(T_2 = 2/3\,\text{s}\). El mínimo común múltiplo es \(T = \mathbf{2\,\text{s}}\).
- **Comprobación:** \(x(t + 2) = \cos(2\pi t + 4\pi) + \operatorname{sen}(3\pi t + 6\pi) = x(t)\), y en \(t+1\) el término \(\operatorname{sen}(3\pi t + 3\pi) = -\operatorname{sen}(3\pi t) \neq \operatorname{sen}(3\pi t)\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Energía de señal discreta](/content/figures/senales/senales-sistemas-m0-fig6-68.svg)

Calcula la energía de \(x[n] = (0.5)^n u[n]\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué:** Energía de señal discreta: \(E = \sum_{n=-\infty}^{\infty} |x[n]|^2\), evaluada con la serie geométrica \(\sum_{n=0}^{\infty} r^n = \frac{1}{1-r}\) para \(|r| < 1\).
- **Desarrollo paso a paso:** Serie geométrica ([Cálculo, capítulo 5](/curso/calculo/5)): \(E = \sum_{n=0}^\infty (0.25)^n = \frac{1}{1 - 0.25} = \mathbf{\frac{4}{3}}\).
- **Comprobación:** El primer término es \(x[0]^2 = 1\) y la razón \(r = 0.25 < 1\), por lo que \(E > 1\) y converge a \(4/3 \approx 1.333\).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice si una senoide infinita tiene energía finita o infinita.

<details>
<summary>Comprobar predicción</summary>

Energía infinita, pero potencia media finita (\(A^2/2\)).

</details>

**Detecta el error**

Un compañero calculó la energía del escalón \(u(t)\) integrando de \(0\) a \(1\), y dijo que vale 1 J. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

El escalón no se apaga en \(t = 1\). La energía hasta \(T\) es \(T\), que crece sin límite. Lo que sí es finito es su potencia media: \(\frac{1}{2T}\int_{-T}^{T}u^2\,dt = \frac12\). Es una señal de **potencia**.

</details>

## Cómo empezar aquí

¿Nunca has programado? Lee primero la guía **[Cómo empezar a programar desde cero](/visuals/guias/como-empezar.html#mate)**: qué programa instalar, cómo crear y guardar un archivo de código (no es un `.txt`) y cómo ejecutarlo.

Este curso se resuelve con **papel, lápiz y una calculadora científica**. Los talleres traen además un programa corto de **Python** para comprobar tu cuenta: es opcional. Para usarlo, instala una sola vez las librerías con `python3 -m pip install numpy scipy matplotlib sympy`.

## Resumen de fórmulas
\(E = \int_{-\infty}^\infty \lvert x(t)\rvert^2\,dt\), \(P = \lim_{T\to\infty}\frac{1}{T}\int_{-T/2}^{T/2}\lvert x(t)\rvert^2\,dt\).

## Bibliografía
- Oppenheim, A. *Señales y sistemas*, Pearson, Cap. 1.

## Autoevaluación del capítulo

```practica
id: ss-energia
pregunta: Energía de un pulso \(x(t)=1\) para \(0<t<2\): \(E=\int_0^2 1^2\,dt\). ¿Cuánto?
respuesta: 2
unidad: J
tolerancia: 1%
pista: \(E=\int |x|^2 dt\).
solucion: \(\int_0^2 1\,dt=2\).
paso: \(\int_0^2 1\,dt=2\).
paso: Resultado comprobado: 2.
```

```practica
id: ss-potencia
pregunta: Potencia media de \(x(t)=2\cos(\omega t)\): \(P=A^2/2\). ¿Cuánto?
respuesta: 2
unidad: W
tolerancia: 1%
pista: Para una senoide, \(P=A^2/2\).
solucion: \(2^2/2=2\).
paso: \(2^2/2=2\).
paso: Resultado comprobado: 2.
```
