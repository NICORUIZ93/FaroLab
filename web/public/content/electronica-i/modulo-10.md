# Módulo 10: Aplicaciones del op-amp: integrador, derivador, filtros activos y controladores analógicos

**Vienes de:** [Módulo 9](/curso/electronica-i/9).
**Necesitas:** Op-amp ideal ([Módulo 1](/curso/electronica-i/1)) y capacitores ([Módulo 2](/curso/electronica-i/2)).
**Al terminar podrás:**
- Deducir las ecuaciones temporales de un op-amp integrador y derivador.
- Deducir la ley de control de un **controlador analógico PI** con op-amps (puente directo a Ogata).

### Antes de empezar: el problema en palabras y los símbolos

Cambia una resistencia del amplificador por un capacitor y el circuito empieza a hacer cálculo. En la realimentación, **integra** (acumula). En la entrada, **deriva** (mide qué tan rápido cambia). Así se hacían los controladores antes de los computadores, y todavía se usan donde hace falta rapidez.

| Símbolo | Qué es |
|---|---|
| \(R_1C\) | Decide qué tan rápido acumula |
| \(K_p, K_i\) | Ganancias del controlador PI |
| Histéresis | Usar dos umbrales distintos para no dudar |

### Tema 1: Integrador, derivador y controlador PI con op-amps · Integración · 40 min

#### Explicación

**Problema de apertura**
Necesitas implementar un controlador analógico Proporcional-Integral (PI) real antes de ver la teoría de Ogata. ¿Cómo lo construyes con un op-amp?

Si en el amplificador inversor del [Módulo 1](/curso/electronica-i/1) reemplazamos \(R_f\) por un capacitor \(C\), la corriente \(i_1 = \frac{v_i}{R_1}\) que entra al nodo virtual \(v_- = 0\) pasa íntegra al capacitor: \(i_C = C\frac{d(0 - v_o)}{dt} = -C\frac{dv_o}{dt}\). Integrando:

\[
\boxed{\,v_o(t) = -\frac{1}{R_1 C}\int_0^t v_i(\tau)\,d\tau + v_o(0)\,}
\]

Si invertimos los componentes —**capacitor \(C\) en la entrada** y **resistencia \(R_f\) en la realimentación**— toda la corriente \(i_C = C\frac{dv_i}{dt}\) fluye por \(R_f\) hacia \(v_o\), obteniendo un **derivador ideal**:

\[
\boxed{\,v_o(t) = -R_f C\frac{dv_i}{dt}\,}
\]

Si colocamos \(R_f\) y \(C_f\) en **paralelo** en la realimentación (\(Z_f(s) = R_f \parallel \frac{1}{sC_f} = \frac{R_f}{1 + sR_f C_f}\)), se obtiene un **filtro activo pasa-bajas** con ganancia en continua \(-R_f/R_1\) y frecuencia de corte \(\omega_c = \frac{1}{R_f C_f}\).

Si ponemos \(R_f\) y \(C_f\) en **serie** en la realimentación (ver figura) con \(R_1\) en la entrada de error \(e(t)\), la caída total sobre \(R_f + C_f\) da la ley exacta de un **controlador Proporcional-Integral (PI)** analógico:

\[
u(t) = -\left[\frac{R_f}{R_1}\,e(t) + \frac{1}{R_1 C_f}\int_0^t e(\tau)\,d\tau\right]
\]

#### Ejemplos

![Controlador analógico PI con amplificador operacional](/content/figures/circuitos/c23-opamp-pi.svg)

**Ejemplo resuelto 1.1: Dimensionamiento de un controlador PI analógico**
Con \(R_1 = 10\,\text{k}\Omega\), \(R_f = 47\,\text{k}\Omega\) y \(C_f = 10\,\mu\text{F}\):
1. Ganancia proporcional: \(K_p = \frac{R_f}{R_1} = \frac{47\,\text{k}\Omega}{10\,\text{k}\Omega} = \mathbf{4{,}7}\).
2. Ganancia integral: \(K_i = \frac{1}{R_1 C_f} = \frac{1}{(10^4)(10^{-5})} = \mathbf{10\,\text{s}^{-1}}\).
3. Ante un error constante \(e(t) = 0{,}2\,\text{V}\), la salida arranca en \(-0{,}94\,\text{V}\) y desciende \(-2\,\text{V/s}\) hasta eliminar el error estacionario.

#### Comprueba que funciona

```practica
id: ap-electronica-i-10-1
pregunta: Un integrador con \(R=10\ \text{k}\Omega\) y \(C=10\ \mu\text{F}\) recibe 0,5 V constantes desde \(t=0\), con el capacitor descargado. ¿Cuánto vale \(v_o\) a los 2 s?
respuesta: -10
unidad: V
tolerancia: 1%
pista: La salida es \(-\dfrac{1}{RC}\int v_i\,dt\).
solucion: \(RC=0{,}1\) s y \(v_o=-10\cdot0{,}5\cdot2=-10\) V.
paso: La salida es \(-\dfrac{1}{RC}\int v_i\,dt\).
paso: \(RC=0{,}1\) s y \(v_o=-10\cdot0{,}5\cdot2=-10\) V.
```

### Tema 2: El temporizador 555 · Integración · 45 min

#### Explicación

![Formas de onda del temporizador 555 en modo astable: tensión del capacitor entre 1/3 y 2/3 Vcc y salida cuadrada](/content/figures/eng-editorial/e1-m10-temporizador-555.svg)

**Para qué sirve:** genera retardos y ondas cuadradas sin programar nada.

**Cómo funciona.** Dos comparadores vigilan un capacitor en \(\tfrac13\) y \(\tfrac23\) de la fuente y mueven un biestable que enciende la salida.

**Monoestable** (un pulso por disparo):

\[
T = 1{,}1\,R\,C
\]

**Astable** (oscila solo), con \(R_1\), \(R_2\) y \(C\):

\[
f = \frac{1{,}44}{(R_1 + 2R_2)\,C},\quad D = \frac{R_1 + R_2}{R_1 + 2R_2}
\]

#### Ejemplos

**Ejemplo resuelto.** \(R_1 = R_2 = 10\) kΩ, \(C = 10\ \mu\)F.

1. \(f = 1{,}44/(30000\cdot 10^{-5}) = 4{,}8\) Hz.
2. \(D = 20/30 = 66{,}7\%\).

**Por qué no llega a 50 %.** El capacitor se carga por \(R_1 + R_2\) y se descarga solo por \(R_2\).

> **Error común:** dejar la pata 4 (reset) al aire. Va a la fuente.

#### Comprueba que funciona

¿Cuánto dura el pulso con \(R = 100\) kΩ y \(C = 100\ \mu\)F?

<details>
<summary>Ver solución</summary>

\(1{,}1\cdot 10^5\cdot 10^{-4} = 11\) s.

</details>

### Tema 3: Osciladores senoidales · Integración · 40 min

#### Explicación

![Criterio de Barkhausen en el oscilador puente de Wien: red RC con atenuación 1/3 a f0 y amplificador no inversor de ganancia 3](/content/figures/eng-editorial/e1-m10-puente-wien.svg)

**Para qué sirve:** generan la señal de reloj o de prueba sin ninguna entrada.

**Criterio de Barkhausen.** Para oscilar, la ganancia del lazo debe valer 1 y su fase total \(0^\circ\) (o \(360^\circ\)).

**Puente de Wien** (un op-amp, dos \(R\) y dos \(C\) iguales):

\[
f_0 = \frac{1}{2\pi RC},\quad \text{ganancia del amplificador} = 3
\]

**Por qué 3.** La red RC entrega exactamente un tercio a \(f_0\), sin desfase. Se arranca con ganancia algo mayor que 3 y se limita con diodos o un termistor.

#### Ejemplos

**Ejemplo resuelto.** \(R = 10\) kΩ y \(C = 10\) nF: \(f_0 = 1592\) Hz. Para ganancia 3 en un no inversor, \(R_f = 2R_g\): 20 kΩ y 10 kΩ.

**Cristal de cuarzo.** Cuando se necesita precisión, como en el reloj de un microcontrolador, el cuarzo reemplaza a la red RC.

> **Error común:** ganancia exactamente menor que 3. La oscilación muere.

#### Comprueba que funciona

¿Qué pasa con ganancia 5 sin limitador?

<details>
<summary>Ver solución</summary>

La amplitud crece hasta recortarse contra las fuentes y la onda deja de ser senoidal.

</details>

### Tema 4: Del mundo analógico al digital: ADC y DAC · Integración · 45 min

#### Explicación

![Cadena de conversión ADC: señal continua, filtro antialiasing, muestreo y cuantización en escalones de tamaño Δ = Vref/2^N](/content/figures/eng-editorial/e1-m10-adc-cuantizacion.svg)

**Para qué sirve:** un microcontrolador solo entiende números. El ADC convierte voltaje en número y el DAC hace lo contrario.

**Resolución.** Con \(N\) bits hay \(2^N\) niveles. El escalón es:

\[
\Delta = \frac{V_{ref}}{2^N}
\]

#### Ejemplos

**Ejemplo resuelto.** ADC de 10 bits con 5 V.

1. \(\Delta = 5/1024 = 4{,}88\) mV.
2. 2,0 V dan el código \(\lfloor 2{,}0/0{,}00488\rfloor = 409\).
3. El código 409 representa 1,997 V.

**Muestreo.** Hay que tomar muestras a más del doble de la frecuencia más alta. Un filtro pasa-bajas previo (*antialiasing*) elimina lo que sobra.

**Tipos.** SAR: el habitual en microcontroladores. Sigma-delta: mucha resolución, lento. Flash: muy rápido, pocos bits. El DAC R-2R usa solo dos valores de resistencia.

> **Error común:** creer que más bits arreglan una referencia inestable. El error de \(V_{ref}\) pasa entero al resultado.

#### Comprueba que funciona

¿Cuál es el escalón de un ADC de 12 bits a 3,3 V?

<details>
<summary>Ver solución</summary>

\(3{,}3/4096 = 0{,}806\) mV.

</details>

### Tema 5: El op-amp real: offset, slew rate y CMRR · Integración · 40 min

#### Explicación

**Para qué sirve:** explica por qué el circuito armado no hace exactamente lo que dice el modelo ideal.

| Parámetro | Qué es | Efecto |
|---|---|---|
| Offset \(V_{os}\) | voltaje de error en la entrada | salida distinta de cero sin señal |
| GBW | ganancia por ancho de banda | a más ganancia, menos frecuencia |
| Slew rate (SR) | máxima velocidad de cambio de la salida | la senoide se vuelve triángulo |
| CMRR | rechazo de lo común a las dos entradas | ruido que se cuela |

**Fórmulas.** Sin distorsión hace falta \(SR \ge 2\pi f V_p\). El ancho de banda es \(GBW/G\).

![Limitaciones reales de un amplificador operacional: tensión de offset VOS, velocidad de subida (slew rate), GBW y rechazo en modo común CMRR](/content/figures/eng-editorial/ei-m10-opamp-real-limites.svg)

#### Ejemplos

**Ejemplo resuelto.** SR de 0,5 V/µs, GBW de 1 MHz, ganancia 100.

1. Ancho de banda: \(10\) kHz.
2. Con 10 V de pico, la frecuencia máxima por slew rate es \(0{,}5\cdot10^6/(2\pi\cdot 10) = 7958\) Hz.
3. Offset de 2 mV por 100 da 0,2 V en la salida.

**CMRR.** 80 dB significa que lo común se amplifica 10 000 veces menos que la diferencia.

> **Error común:** revisar solo el ancho de banda. Con señales grandes manda el slew rate.

#### Comprueba que funciona

¿Qué SR pide una senoide de 5 V de pico a 100 kHz?

<details>
<summary>Ver solución</summary>

\(2\pi\cdot 10^5\cdot 5 = 3{,}14\) V/µs.

</details>

## Taller 10: Un termostato que no tiembla

> **Qué vas a resolver:** un comparador enciende un calentador a 25 °C. Con ruido en el sensor, prende y apaga decenas de veces. Con dos resistencias le das histéresis y lo calmas.

### Paso 1. El problema

El sensor da 10 mV por grado: 25 °C son 250 mV. Amplificado por 10, 2.5 V. El ruido es de ±0.1 V. Cerca de 2.5 V, la señal cruza el umbral una y otra vez.

### Paso 2. Dos umbrales

Con salida de 0 o 5 V y realimentación hacia la entrada (+) mediante \(R_1\) (a la referencia) y \(R_2\) (a la salida), la referencia se mueve:

\[
V_{umbral} = V_{ref}\frac{R_2}{R_1+R_2}+V_o\frac{R_1}{R_1+R_2}
\]

La separación entre los dos umbrales es \(5\cdot\frac{R_1}{R_1+R_2}\). Se quieren 0.5 V, bastante más que el ruido: \(\frac{R_1}{R_1+R_2} = 0.1\). Con \(R_1=10\) kΩ, \(R_2=90\) kΩ; el comercial es 91 kΩ.

Con \(V_{ref}=2.5\) V, los umbrales son \(2.5\cdot0.901 = 2.25\) V y \(2.25+0.495 = 2.75\) V: de 22.5 a 27.5 °C.

### Paso 3. Compruébalo

`taller10.py`

```python
import numpy as np
import matplotlib.pyplot as plt

R1, R2, Vref = 10e3, 91e3, 2.5
bajo = Vref * R2 / (R1 + R2)
alto = bajo + 5 * R1 / (R1 + R2)
print(f"umbrales: {bajo:.2f} V y {alto:.2f} V  ({bajo * 10:.1f} y {alto * 10:.1f} °C)")

azar = np.random.default_rng(7)
dt = 1.0                                             # un segundo por paso
fig, ejes = plt.subplots(2, 1, figsize=(7, 4.6), sharex=True)
for eje, nombre, lo, hi in ((ejes[0], "sin histéresis", 2.5, 2.5), (ejes[1], "con histéresis", bajo, alto)):
    T, prendido, cambios, Ts = 20.0, True, 0, []
    for k in range(3600):
        medida = T / 10 + 0.05 * azar.standard_normal()
        nuevo = True if medida < lo else False if medida > hi else prendido
        cambios += nuevo != prendido
        prendido = nuevo
        T += dt * ((20 if prendido else 0) - (T - 15)) / 300
        Ts.append(T)
    print(f"{nombre}: {cambios} cambios en una hora   temperatura entre {min(Ts[1200:]):.1f} y {max(Ts[1200:]):.1f} °C")
    eje.plot(np.arange(3600) / 60, Ts)
    eje.set_title(f"{nombre}: {cambios} cambios", fontsize=10)
    eje.set_ylabel("°C")
ejes[1].set_xlabel("tiempo (min)")
plt.tight_layout()
plt.savefig("m10-termostato.png")
```

```bash
python3 taller10.py
```

```salida
umbrales: 2.25 V y 2.75 V  (22.5 y 27.5 °C)
sin histéresis: 1753 cambios en una hora   temperatura entre 24.7 y 25.3 °C
con histéresis: 32 cambios en una hora   temperatura entre 23.0 y 27.2 °C
```

![Sin histéresis la temperatura es más pareja pero el relé cambia cientos de veces; con histéresis cambia pocas](./figures/m10-termostato.png)

Es un trato: aceptas que la temperatura suba y baje un poco, a cambio de que el relé dure años.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| La salida se queda pegada | Realimentaste a la entrada (−) | La histéresis necesita realimentación **positiva**: a la (+). |
| Los umbrales salen iguales | \(R_2\) muy grande | La separación es \(5\frac{R_1}{R_1+R_2}\). |
| Un integrador se va a la fuente sin señal | Integra el pequeño error propio del op-amp | Pon una resistencia grande en paralelo con el capacitor. |

### Tema 6: Práctica de integradores, filtros activos y op-amps reales · Integración · 60 min

#### Explicación

En estos seis ejercicios aplicas las mismas reglas de realimentación negativa (\(v_+ = v_-\), \(i_+ = i_- = 0\)) con impedancias reactivas \(Z_C(s) = \frac{1}{sC}\), y la realimentación positiva del comparador Schmitt para fijar umbrales de histéresis inmunes al ruido.

#### Ejemplos

**Ejercicio 1 (Nivel 1 · Básico)**

![Integrador ante entrada constante](/content/figures/circuitos/electronica-i-m10-fig2-231.svg)

Un integrador ideal con \(R_1 = 10\,\text{k}\Omega\) y \(C = 10\,\mu\text{F}\) parte de \(v_o(0)=0\) y recibe \(v_i = 2\,\text{V}\) DC. Halla \(v_o(t)\) y su valor en \(t = 0.5\,\text{s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un integrador inversor con realimentación negativa, la tierra virtual (\(v_- = 0\)) obliga a que la corriente de entrada \(i_1 = v_i/R_1\) cargue linealmente al capacitor de realimentación \(C\): \(v_o(t) = -\frac{1}{R_1 C}\int_0^t v_i(\tau)\,d\tau + v_o(0)\).
- **Paso 2 · Planteamiento:** \(v_o(t) = -\frac{1}{(10^4)(10^{-5})}\int_0^t 2\,d\tau = \mathbf{-20 t\,\text{V}}\).
- **Paso 3 · Despeje y cálculo:** En \(0.5\,\text{s}\): \(\mathbf{-10\,\text{V}}\).
- **Comprobación:** Derivando la salida, \(-C\frac{dv_o}{dt} = -(10^{-5})(-20) = +0.2\,\text{mA}\), que iguala exactamente a \(i_1 = \frac{2\,\text{V}}{10\,\text{k}\Omega} = 0.2\,\text{mA}\) (y \(|-10\,\text{V}| < V_{\text{sat}}\)).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Ganancias Kp y Ki del controlador PI](/content/figures/circuitos/electronica-i-m10-fig3-231.svg)

En la figura, \(R_1 = 10\,\text{k}\Omega, R_f = 50\,\text{k}\Omega, C_f = 20\,\mu\text{F}\). Calcula la ganancia proporcional \(K_p = R_f/R_1\) y la ganancia integral \(K_i = 1/(R_1 C_f)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Al colocar \(R_f\) y \(C_f\) en serie en la realimentación negativa de un Op-Amp inversor, la tensión de salida suma la caída resistiva (acción proporcional \(K_p = R_f/R_1\)) y la carga acumulada en \(C_f\) (acción integral \(K_i = \frac{1}{R_1 C_f}\)).
- **Paso 2 · Planteamiento y cálculo:** \(K_p = 50/10 = \mathbf{5}\), \(K_i = \frac{1}{(10^4)(20\times 10^{-6})} = \mathbf{5\,\text{s}^{-1}}\).
- **Comprobación:** Verifica que \(K_p\) es adimensional (\(\Omega/\Omega\)) y \(K_i\) tiene unidades de \(\text{s}^{-1}\) (\((\Omega\cdot\text{F})^{-1}\)) para que \(K_i \int e\,dt\) tenga unidades de voltios.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Comparador con histéresis (Schmitt Trigger)](/content/figures/circuitos/electronica-i-m10-fig4-231.svg)

Un comparador sin realimentación negativa satura en \(\pm 12\,\text{V}\). Con realimentación positiva por divisor \(R_1 = 10\,\text{k}\Omega, R_2 = 20\,\text{k}\Omega\) a \(v_+\), halla los umbrales de conmutación \(\pm V_{\text{umbral}}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Con realimentación **positiva**, el Op-Amp no opera en zona lineal (\(v_+ \neq v_-\)), sino saturado en \(+V_{\text{sat}}\) o \(-V_{\text{sat}}\). El divisor resistivo en \(v_+\) fija el umbral \(V_{\text{umbral}} = V_{\text{sat}}\frac{R_1}{R_1 + R_2}\) donde \(v_+\) y \(v_-\) se cruzan y la salida conmuta bruscamente.
- **Paso 2 · Planteamiento y cálculo:** \(V_{\text{umbral}} = \pm 12\cdot\frac{10}{10+20} = \mathbf{\pm 4\,\text{V}}\).
- **Comprobación:** Si la salida está en \(+12\,\text{V}\), \(v_+ = +4\,\text{V}\); la salida solo conmutará a \(-12\,\text{V}\) cuando la entrada en \(v_-\) supere \(+4\,\text{V}\), creando histéresis de \(8\,\text{V}\) de ancho.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Filtro activo pasa-bajas](/content/figures/circuitos/electronica-i-m10-fig5-231.svg)

Un inversor con \(R_1 = 10\,\text{k}\Omega\) y paralelo \(R_f = 100\,\text{k}\Omega \parallel C_f = 10\,\text{nF}\). Halla la ganancia DC en dB y su frecuencia de corte \(f_c\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La impedancia de realimentación en paralelo es \(Z_f(s) = R_f \parallel \frac{1}{sC_f} = \frac{R_f}{1 + s R_f C_f}\). Por tanto \(H(s) = -\frac{Z_f(s)}{R_1} = -\frac{R_f/R_1}{1 + s R_f C_f}\): en DC (\(s=0\)) el capacitor está abierto y la ganancia es \(-R_f/R_1\); la frecuencia de corte la fija el polo \(\omega_c = \frac{1}{R_f C_f}\).
- **Paso 2 · Planteamiento y cálculo:** Ganancia DC \(= -\frac{100\,\text{k}}{10\,\text{k}} = -10 \implies 20\log_{10}(10) = \mathbf{20\,\text{dB}}\). Polo: \(\omega_c = \frac{1}{(10^5)(10^{-8})} = 1000\,\text{rad/s} \implies f_c = \frac{1000}{2\pi} \approx \mathbf{159.2\,\text{Hz}}\).
- **Comprobación:** Por encima de \(159.2\,\text{Hz}\) la reactancia de \(C_f\) cae y la magnitud decrece a \(-20\,\text{dB/década}\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Fuente regulada Zener + Op-Amp + BJT](/content/figures/circuitos/electronica-i-m10-fig6-231.svg)

Un op-amp no inversor tiene referencia Zener \(V_Z = 5.0\,\text{V}\) en \(v_+\), realimentación desde el emisor de un BJT de paso con \(R_a = 10\,\text{k}\Omega\) (a tierra) y \(R_b = 14\,\text{k}\Omega\) (a salida). Halla \(V_o\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** El Op-Amp en configuración no inversora con el BJT de paso dentro del lazo de realimentación negativa fuerza \(v_- = v_+ = V_Z = 5.0\,\text{V}\) en el divisor de salida \(R_a, R_b\) (compensando automáticamente la caída \(V_{BE}\) del BJT). Así, \(V_o = V_Z(1 + R_b/R_a)\).
- **Paso 2 · Planteamiento y cálculo:** \(V_o = V_Z(1 + R_b/R_a) = 5(1 + 1.4) = \mathbf{12\,\text{V}}\).
- **Comprobación:** El divisor de salida entrega \(v_- = 12\,\text{V} \cdot \frac{10}{10+14} = 5.0\,\text{V} = V_Z\), confirmando el equilibrio del lazo de regulación.

</details>

**Ejercicio 6 (Nivel 3 · Examen)**

![Derivador ideal](/content/figures/circuitos/electronica-i-m10-fig7-231.svg)

Si ponemos \(C\) en la entrada y \(R_f\) en la realimentación, deduce la ecuación de salida \(v_o(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por tierra virtual (\(v_- = v_+ = 0\,\text{V}\)) e \(i_- = 0\), toda la corriente del capacitor de entrada \(i_C = C\frac{dv_i}{dt}\) fluye obligatoriamente por la resistencia de realimentación \(R_f\) hacia la salida (\(i_f = -v_o/R_f\)).
- **Paso 2 · Planteamiento y cálculo:** \(i_C = C\frac{dv_i}{dt} = -\frac{v_o}{R_f} \implies \mathbf{v_o(t) = -R_f C\frac{dv_i}{dt}}\).
- **Comprobación:** Verifica las unidades (\(\Omega\cdot\text{F}\cdot(\text{V/s}) = \text{s}\cdot(\text{V/s}) = \text{V}\)) y que si \(v_i\) es constante (\(dv_i/dt = 0\)), el capacitor bloquea DC y \(v_o = 0\,\text{V}\).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice qué función cumple el capacitor \(C_f\) en serie con \(R_f\) en la realimentación.

<details>
<summary>Comprobar predicción</summary>

Integra el error acumulado en el tiempo.

</details>

**Detecta el error**

Un compañero construyó un integrador sin resistencia en paralelo con el capacitor, y la salida se fue sola hasta la fuente. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

El *offset* del amplificador es una pequeña tensión continua, y el integrador la acumula sin fin. Con 1 mV, 10 kΩ y 100 nF, sube \(\frac{0.001}{10^4\cdot10^{-7}} = 1\) V cada segundo. Una resistencia grande en paralelo con el capacitor limita la ganancia en continua.

</details>

## Resumen de fórmulas

| Circuito | Ecuación principal |
|---|---|
| Integrador | \(v_o(t) = -\frac{1}{R_1 C}\int_0^t v_i(\tau)\,d\tau + v_o(0)\) |
| Derivador | \(v_o(t) = -R_f C \frac{dv_i}{dt}\) |
| Filtro activo pasa-bajas | \(|A_v(0)| = R_f/R_1,\quad f_c = \frac{1}{2\pi R_f C_f}\) |
| Controlador PI | \(K_p = R_f/R_1,\quad K_i = \frac{1}{R_1 C_f}\) |
| Comparador Schmitt | \(V_{\text{umbral}} = \pm V_{\text{sat}}\frac{R_1}{R_1 + R_2}\) |

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.4 (Circuitos con op-amps).

## Autoevaluación interactiva

```practica
id: e1m10-fc
pregunta: Filtro activo RC con \(R=1\ \text{k}\Omega\) y \(C=1\ \mu\text{F}\). Frecuencia de corte \(f_c=1/(2\pi RC)\)?
respuesta: 159
unidad: Hz
tolerancia: 2%
pista: \(f_c=1/(2\pi RC)\).
solucion: \(1/(2\pi\cdot1000\cdot10^{-6})\approx159\ \text{Hz}\).
paso: \(1/(2\pi\cdot1000\cdot10^{-6})\approx159\ \text{Hz}\).
paso: Resultado comprobado: 159.
```

```practica
id: e1m10-int
pregunta: Un integrador con op-amp tiene en realimentación…
opciones:
- [x] un capacitor
- una resistencia sola
- un diodo
- un inductor en la entrada
pista: Integrar ↔ capacitor.
solucion: El integrador usa R en la entrada y C en la realimentación.
paso: El integrador usa R en la entrada y C en la realimentación.
paso: Verifica unidades y consistencia del resultado.
```
