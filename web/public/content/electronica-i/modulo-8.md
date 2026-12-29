# Módulo 8: BJT en pequeña señal

**Vienes de:** [Módulo 7](/curso/electronica-i/7) — ya fijas el punto Q en DC.

**Sigues con:** [Módulo 9: Transistores MOSFET](/curso/electronica-i/9).
**Necesitas:** Linealización ([Cálculo, capítulo 2](/curso/calculo/2)) y análisis AC ([Circuitos II, módulo 2](/curso/circuitos-ii/2)).
**Al terminar podrás:**
- Justificar por qué la pequeña señal linealiza la curva exponencial del BJT alrededor de \(Q\).
- Calcular \(g_m = I_{CQ}/V_T\) y \(r_\pi = \beta/g_m\), y hallar ganancia, \(Z_{\text{in}}\) y \(Z_{\text{out}}\) del emisor común.

**Objetivo:** Resolverás los problemas del módulo justificando cada paso con el modelo híbrido-\(\pi\) de pequeña señal.

#### Marco teórico y modelo mental
Para amplificar una señal alterna débil (\(v_{be} \ll V_T \approx 25.8\,\text{mV}\)) sin resolver ecuaciones exponenciales, **linealizamos** el BJT alrededor de su punto de operación DC (\(Q\)): en AC las fuentes DC constantes se apagan (\(+V_{CC}\) va a tierra), los capacitores de acoplamiento/desacoplo actúan como cortocircuitos y el BJT se reemplaza por su **modelo híbrido-\(\pi\)** (\(r_\pi\) en la entrada y fuente dependiente \(g_m v_{be}\) en el colector).

### Antes de empezar: el problema en palabras y los símbolos

El transistor ya está a medio abrir (módulo 7). Ahora le agregas una señal **diminuta** encima, como mover apenas la llave con el dedo. En ese movimiento pequeño la curva parece recta, y el transistor se reemplaza por una resistencia y una fuente controlada. Todo lo de continua se apaga: solo miras el cambio.

| Símbolo | Qué es |
|---|---|
| \(v_{be}, i_c\) | Minúsculas: solo la parte que cambia |
| \(g_m\) | Cuánta corriente de colector sale por cada voltio de señal |
| \(r_\pi\) | Resistencia que ve la señal en la base |
| \(V_T\) | 25.8 mV a temperatura ambiente |

### Tema 1: Modelo de pequeña señal r_π y g_m deducidos · Integración · 35 min

#### Explicación

**Problema de apertura**
El BJT es exponencial en DC, pero queremos amplificar una señal pequeña de audio sin distorsión. ¿Cómo linealizamos el BJT alrededor del punto Q?

En DC la corriente de colector depende exponencialmente de \(v_{BE}\): \(i_C = I_S e^{v_{BE}/V_T}\). Si superponemos una señal alterna muy pequeña \(v_{be}\) alrededor de \(Q\), la **transconductancia** \(g_m\) es la pendiente de la recta tangente (linealización):

\[
g_m = \left.\frac{\partial i_C}{\partial v_{BE}}\right|_Q = \frac{I_{CQ}}{V_T} \quad (V_T \approx 25.8\,\text{mV}), \qquad r_\pi = \frac{\beta}{g_m} = \frac{\beta V_T}{I_{CQ}}
\]

En emisor común (con \(R_E\) puenteada por un capacitor en AC), el voltaje de salida es \(v_o = -g_m v_{be}(R_C \parallel R_L)\), luego la ganancia de voltaje vale \(\boxed{\,A_v = -g_m (R_C \parallel R_L)\,}\).

#### Ejemplos

![Amplificador BJT en pequeña señal](/content/figures/circuitos/c20-bjt-divisor.svg)

**Ejemplo resuelto.** \(I_{CQ} = 1\) mA, \(\beta = 100\), \(R_C = 4{,}7\ \text{k}\Omega\) y \(R_L = 10\ \text{k}\Omega\).

1. \(g_m = I_{CQ}/V_T = 1/25{,}8 = 38{,}8\) mA/V.
2. \(r_\pi = \beta/g_m = 100/38{,}8 = 2{,}58\ \text{k}\Omega\).
3. Resistencias en paralelo: \(R_C \parallel R_L = 3{,}2\ \text{k}\Omega\).
4. Ganancia: \(A_v = -38{,}8\cdot 3{,}2 = -124\).

Una señal de 5 mV sale de unos 620 mV, con la fase invertida.

#### Comprueba que funciona

```practica
id: ap-electronica-i-8-1
pregunta: Un BJT polarizado con \(I_C=2\) mA y \(V_T=25\) mV. ¿Cuánto vale \(g_m\), en mA/V?
respuesta: 80
unidad: mA/V
tolerancia: 1%
pista: Usa \(g_m=I_C/V_T\).
solucion: \(2/0{,}025=80\) mA/V.
paso: Usa \(g_m=I_C/V_T\).
paso: \(2/0{,}025=80\) mA/V.
```

### Tema 2: Amplificadores de potencia: clases A, B y AB · Integración · 45 min

#### Explicación

**Para qué sirve:** mover un parlante o un motor pide corriente, y la etapa de salida decide cuánta energía se va en calor.

| Clase | Conduce cada transistor | Rendimiento máximo teórico | Defecto |
|---|---|---|---|
| A | todo el ciclo | 25 % con carga resistiva, 50 % con transformador o bobina | gasta aun sin señal |
| B | medio ciclo | 78,5 % | distorsión de cruce |
| AB | algo más de medio ciclo | entre A y B | equilibrio habitual en audio |

**Distorsión de cruce.** En clase B, con la señal cerca de cero ningún transistor conduce porque \(V_{BE}\) no llega a 0,7 V. La clase AB pone dos diodos que los dejan apenas encendidos.

![Comparación de etapas de potencia clases A, B y AB: ángulo de conducción, eficiencia máxima y distorsión por cruce](/content/figures/eng-editorial/ei-m8-clases-amplificadores.svg)

#### Ejemplos

**Ejemplo resuelto.** Clase B con \(\pm 12\) V, 8 Ω y 10 V de pico a la salida.

1. \(P_L = 10^2/(2\cdot 8) = 6{,}25\) W.
2. Potencia de la fuente: \(2\cdot 12\cdot \dfrac{10}{8\pi} = 9{,}55\) W.
3. Rendimiento: \(6{,}25/9{,}55 = 65{,}4\%\).
4. Calor entre los dos transistores: \(3{,}3\) W.

> **Error común:** dimensionar el disipador para la potencia máxima de salida. El peor calor ocurre con señal intermedia.

#### Comprueba que funciona

¿Qué rendimiento da la clase B si el pico llega a 12 V?

<details>
<summary>Ver solución</summary>

El máximo: \(\pi/4 = 78{,}5\%\).

</details>

### Tema 3: Práctica de ganancia y parámetros r_π y g_m en pequeña señal · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Parámetros g_m y r_π](/content/figures/circuitos/electronica-i-m8-fig2-594.svg)

Un BJT polarizado con \(I_{CQ} = 2.58\,\text{mA}\) y \(\beta = 100\) opera a \(V_T = 25.8\,\text{mV}\). Halla \(g_m\) y \(r_\pi\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La transconductancia \(g_m = I_{CQ}/V_T\) mide cuánto cambia la corriente de colector ante una pequeña variación de \(v_{be}\), y la resistencia de entrada base-emisor \(r_\pi = \beta / g_m\) relaciona esa corriente con la corriente de base \(i_b = i_c / \beta\).
- **Paso 1 · Lectura por colores del modelo híbrido-\(\pi\):** En el diagrama, la entrada **verde** \(v_{be}\) cae directamente sobre la resistencia **naranja** \(r_\pi\) entre Base (B) y Emisor (GND), gobernando la fuente dependiente **naranja** \(g_m v_{be}\) en el colector (**rojo**).
- **Paso 2 · Calcular \(g_m\):** \(g_m = \frac{I_{CQ}}{V_T} = \frac{2.58\,\text{mA}}{25.8\,\text{mV}} = \frac{2.58\times 10^{-3}\,\text{A}}{25.8\times 10^{-3}\,\text{V}} = \mathbf{0.1\,\text{S}}\;(\text{o } 100\,\text{mA/V})\).
- **Paso 3 · Calcular \(r_\pi\):** \(r_\pi = \frac{\beta}{g_m} = \frac{100}{0.1\,\text{S}} = \mathbf{1\,\text{k}\Omega}\).
- **Comprobación:** Verificamos la identidad del modelo híbrido-\(\pi\): \(g_m \cdot r_\pi = (0.1\,\text{S})(1000\,\Omega) = 100 = \beta\) ✓.

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Ganancia de emisor común sin carga](/content/figures/circuitos/electronica-i-m8-fig3-594.svg)

Con \(g_m = 0.1\,\text{S}\) y \(R_C = 3.3\,\text{k}\Omega\) (emisor puenteado en AC), halla \(A_v\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Como el emisor está en tierra AC, todo \(v_i\) cae sobre \(r_\pi\) (\(v_{be} = v_i\)). La fuente dependiente \(g_m v_{be}\) extrae corriente desde el nodo de salida hacia tierra a través de \(R_C\), invirtiendo la fase (\(v_o = -g_m v_i R_C\)).
- **Paso 1 · Lectura por colores del diagrama:** La señal **verde** \(v_i\) excita la fuente controlada **naranja** \(g_m = 0.1\,\text{S}\), cuya corriente sube por \(R_C\) (**morado**) produciendo el voltaje de salida **rojo** \(v_o\).
- **Paso 2 · Calcular \(A_v\):** \(A_v = -g_m R_C = -(0.1\,\text{S})(3300\,\Omega) = \mathbf{-330\,\text{V/V}}\).
- **Comprobación:** Unidades: \(\text{S} \cdot \Omega = (\text{A/V})(\text{V/A}) = \text{adimensional}\); el signo negativo confirma inversión de fase de \(180^\circ\) propia del emisor común ✓.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Ganancia con carga R_L](/content/figures/circuitos/electronica-i-m8-fig4-594.svg)

Si al amplificador anterior se conecta \(R_L = 3.3\,\text{k}\Omega\), ¿a cuánto cae \(A_v\)?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En el circuito equivalente de pequeña señal AC, el capacitor de acoplamiento de salida es un cortocircuito y \(+V_{CC}\) va a tierra; por tanto, \(R_C\) y \(R_L\) comparten los mismos dos nodos (salida y tierra) y quedan en **paralelo**: \(A_v = -g_m (R_C \parallel R_L)\).
- **Paso 1 · Lectura por colores del diagrama:** En el nodo de salida (**azul**/**rojo**), \(R_C\) (**morado**) y \(R_L\) (**rojo**) están en paralelo frente a la fuente dependiente **naranja**.
- **Paso 2 · Calcular la resistencia equivalente de colector:** \(R_C \parallel R_L = \frac{3.3\,\text{k}\Omega \cdot 3.3\,\text{k}\Omega}{3.3\,\text{k}\Omega + 3.3\,\text{k}\Omega} = 1.65\,\text{k}\Omega\).
- **Paso 3 · Recalcular la ganancia:** \(A_v = -0.1(1650) = \mathbf{-165}\).
- **Comprobación:** Al conectar una carga igual a \(R_C\), la resistencia equivalente cae exactamente a la mitad, por lo que la ganancia también se reduce exactamente a la mitad (\(-330 / 2 = -165\)) ✓.

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Impedancia de entrada Z_in](/content/figures/circuitos/electronica-i-m8-fig5-594.svg)

Con \(R_1 = 39\,\text{k}\Omega, R_2 = 8.2\,\text{k}\Omega, r_\pi = 1\,\text{k}\Omega\), halla \(Z_{\text{in}}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Al pasar a pequeña señal AC, la fuente DC \(+V_{CC}\) se convierte en tierra (\(0\,\text{V}\)). Así, \(R_1\) (que iba de base a \(+V_{CC}\)), \(R_2\) (de base a tierra) y \(r_\pi\) (de base a emisor/tierra) quedan las tres en **paralelo** desde el nodo de entrada a tierra.
- **Paso 1 · Lectura por colores del diagrama:** La entrada **verde** ve tres ramas en paralelo hacia tierra (**gris**): \(R_1\) y \(R_2\) (**morado**) y \(r_\pi\) (**naranja**).
- **Paso 2 · Combinar el divisor de bias \(R_1 \parallel R_2\):** \(R_B = \frac{39\,\text{k} \cdot 8.2\,\text{k}}{39\,\text{k} + 8.2\,\text{k}} = \frac{319.8}{47.2} \approx 6.775\,\text{k}\Omega\).
- **Paso 3 · Paralelo con \(r_\pi\):** \(Z_{\text{in}} = 6.775\,\text{k} \parallel 1\,\text{k} = \frac{6.775\cdot 1}{6.775 + 1} \approx \mathbf{871\,\Omega}\).
- **Comprobación:** En un paralelo, el equivalente siempre es menor que la menor de las ramas (\(871\,\Omega < r_\pi = 1000\,\Omega\)); además, \(\frac{1}{39000} + \frac{1}{8200} + \frac{1}{1000} = 1.1476\,\text{mS} \implies Z_{\text{in}} = 1/0.0011476 = 871.4\,\Omega\) ✓.

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Emisor común sin capacitor de bypass](/content/figures/circuitos/electronica-i-m8-fig6-594.svg)

Si \(R_E = 200\,\Omega\) no está puenteada en AC, estima la ganancia \(A_v \approx -\frac{R_C}{R_E + 1/g_m}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Sin capacitor en paralelo con \(R_E\), la señal AC produce una caída \(i_e R_E\) en el emisor que se opone a \(v_i\) (**realimentación negativa serie-corriente** o degeneración de emisor). Esto reduce la ganancia aproximadamente a \(-R_C / (R_E + 1/g_m)\), pero hace que la etapa sea mucho más lineal y estable frente a variaciones de \(\beta\).
- **Paso 1 · Lectura por colores del diagrama:** La resistencia **morada** \(R_E = 200\,\Omega\) permanece activa en el camino de corriente del BJT (**naranja**) hacia tierra (**gris**).
- **Paso 2 · Calcular \(1/g_m\) (resistencia intrínseca de emisor \(r_e'\)):** \(1/g_m = 1 / 0.1\,\text{S} = 10\,\Omega\).
- **Paso 3 · Evaluar la ganancia degenerada:** \(A_v \approx -\frac{3300\,\Omega}{200\,\Omega + 10\,\Omega} = -\frac{3300}{210} \approx \mathbf{-15.7}\).
- **Comprobación:** La magnitud cae drásticamente frente al caso puenteado (\(|15.7| \ll |330|\)) y el cociente \(\Omega/\Omega\) es adimensional con signo inversor ✓.

</details>

**Ejercicio 6 (Nivel 3 · Examen)**

![Seguidor de emisor (colector común)](/content/figures/circuitos/electronica-i-m8-fig7-594.svg)

En un seguidor de emisor, ¿cuál es aproximadamente su ganancia de voltaje \(A_v\) y para qué se usa?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En colector común, la salida \(v_o\) está en el emisor: por LKV de pequeña señal, \(v_o = v_i - i_e (1/g_m)\), luego \(A_v = \frac{R_E \parallel R_L}{R_E \parallel R_L + 1/g_m} \approx +1\). Como la corriente de entrada es solo \(i_b = i_e / (\beta + 1)\), la impedancia vista hacia la base se multiplica por \((\beta + 1)\).
- **Paso 1 · Lectura por colores del diagrama:** El colector va directo a tierra AC (**gris**), la señal entra por la base (**verde**) y la salida (**rojo**) se toma en el emisor sobre \(R_E \parallel R_L\) (**morado**).
- **Paso 2 · Respuesta funcional:** \(A_v \approx \mathbf{+1}\) (sin inversión de fase), con **muy alta impedancia de entrada** y **baja impedancia de salida**. Se usa como **etapa *buffer* adaptadora de impedancias** para evitar que una carga pesada atenúe la etapa previa.
- **Comprobación:** Si \(R_E \parallel R_L = 1\,\text{k}\Omega\) y \(1/g_m = 10\,\Omega\), entonces \(A_v = 1000/1010 = +0.990 \approx +1\) ✓.

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice qué ocurre con los capacitores de acoplamiento en el modelo de pequeña señal AC.

<details>
<summary>Comprobar predicción</summary>

Se comportan como cortocircuitos.

</details>

**Detecta el error**

Un alumno dejó la fuente \(+V_{CC}\) en el circuito de pequeña señal. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

En pequeña señal solo se miran los **cambios**. La fuente es constante: su cambio es cero, o sea 0 V, y eso es tierra. Por eso \(R_C\), que físicamente va a \(V_{CC}\), aparece entre el colector y tierra.

</details>

## Taller 8: El amplificador del módulo 7, con señal

> **Qué vas a resolver:** el circuito con divisor (\(I_C=1.83\) mA, \(R_C=2.2\) kΩ, \(R_E=680\ \Omega\)) amplifica un micrófono. Hallas la ganancia con y sin capacitor de emisor, y descubres cuál distorsiona.

### Paso 1. Los parámetros

\(g_m = \frac{1.83\,\text{mA}}{25.8\,\text{mV}} = 70.9\) mS. \(r_\pi = \frac{100}{0.0709} = 1.41\) kΩ.

### Paso 2. Con el emisor a tierra para la señal

\(A_v = -g_mR_C = -0.0709\cdot2200 = -156\). El signo menos dice que la salida sale invertida.

### Paso 3. Sin el capacitor de emisor

\(A_v \approx -\frac{R_C}{R_E+1/g_m} = -\frac{2200}{680+14.1} = -3.17\). Casi 50 veces menos.

### Paso 4. ¿Entonces siempre con capacitor?

No tan rápido. La recta solo vale si la señal es mucho menor que 25.8 mV. Con 10 mV en la base ya se nota la curva. Con \(R_E\) sin puentear, casi toda la señal cae en \(R_E\) y el transistor apenas ve un pedacito.

### Paso 5. Compruébalo con la curva real

`taller8.py`

```python
import numpy as np
from scipy.optimize import brentq
import matplotlib.pyplot as plt

VT, Ic0, RC, RE = 0.0258, 1.83e-3, 2200, 680
t = np.linspace(0, 1, 512, endpoint=False)

def corriente(vs, re):                               # curva exponencial completa
    return brentq(lambda i: i - Ic0 * np.exp((vs - (i - Ic0) * re) / VT), 1e-9, 0.02)

for nombre, re, amplitud in (("emisor a tierra", 0, 0.001), ("emisor a tierra", 0, 0.010), ("con RE", RE, 0.010), ("con RE", RE, 0.5)):
    ic = np.array([corriente(amplitud * np.sin(2 * np.pi * x), re) for x in t])
    v = -(ic - Ic0) * RC
    F = 2 * np.abs(np.fft.rfft(v)) / len(t)
    print(f"{nombre:>15}, señal de {amplitud * 1000:3.0f} mV: ganancia = {F[1] / amplitud:6.2f}   distorsión = {100 * np.sqrt(sum(F[2:20] ** 2)) / F[1]:.1f} %")
    if amplitud == 0.010 and re == 0:
        plt.plot(t, v, label="salida real, 10 mV")
        plt.plot(t, -F[1] * np.sin(2 * np.pi * t), "--", label="senoide perfecta")
plt.xlabel("un ciclo")
plt.ylabel("salida (V)")
plt.legend()
plt.savefig("m8-distorsion.png")
```

```bash
python3 taller8.py
```

```salida
emisor a tierra, señal de   1 mV: ganancia = 156.08   distorsión = 1.0 %
emisor a tierra, señal de  10 mV: ganancia = 159.00   distorsión = 9.6 %
         con RE, señal de  10 mV: ganancia =   3.17   distorsión = 0.0 %
         con RE, señal de 500 mV: ganancia =   3.17   distorsión = 0.2 %
```

![Con 10 milivoltios la salida ya no es una senoide: un lado baja más de lo que el otro sube](./figures/m8-distorsion.png)

Ganancia y calidad se cambian una por otra. Con \(R_E\) tienes poca ganancia, casi sin distorsión, y no depende de la temperatura.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(g_m = 0.0709\) tomado como 70.9 S | Confundiste mS con S | 70.9 mS = 0.0709 A/V. |
| \(A_v\) positiva | Perdiste la inversión | Más corriente de colector baja \(V_C\). |
| La medida da la mitad | Conectaste una carga | La ganancia usa \(R_C\parallel R_L\). |

## Resumen de fórmulas

| Fórmula | Significado |
|---|---|
| \(g_m = \frac{I_{CQ}}{V_T},\; r_\pi = \frac{\beta}{g_m}\) | Parámetros del modelo híbrido-\(\pi\) (\(V_T \approx 25{,}8\,\text{mV}\)) |
| \(A_v = -g_m(R_C \parallel R_L)\) | Ganancia en emisor común con bypass |
| \(Z_{\text{in}} = R_1 \parallel R_2 \parallel r_\pi\) | Impedancia de entrada AC en divisor de voltaje |
| \(A_v \approx -\frac{R_C}{R_E + 1/g_m}\) | Emisor común con degeneración (\(R_E\) sin bypass) |
| \(A_v \approx +1\) | Seguidor de emisor (colector común, buffer) |

## Bibliografía
- Sedra, A. & Smith, K. *Circuitos microelectrónicos*, Oxford, Cap. 6.

## Autoevaluación interactiva

```practica
id: e1m8-gm
pregunta: BJT en pequeña señal con \(I_C=1\ \text{mA}\) y \(V_T=25\ \text{mV}\). Transconductancia \(g_m=I_C/V_T\)?
respuesta: 40
unidad: mA/V
tolerancia: 2%
pista: \(g_m=I_C/V_T\).
solucion: \(1\ \text{mA}/25\ \text{mV}=40\ \text{mA/V}\).
paso: \(1\ \text{mA}/25\ \text{mV}=40\ \text{mA/V}\).
```

```practica
id: e1m8-why
pregunta: El modelo de pequeña señal sirve para…
opciones:
- [x] analizar la amplificación linealizando alrededor del punto de polarización
- calcular la polarización DC
- diseñar la fuente
- medir la temperatura
pista: Pequeña señal = lineal alrededor del punto Q.
solucion: Linealiza el transistor cerca del punto Q para estudiar la ganancia de señal.
paso: Linealiza el transistor cerca del punto Q para estudiar la ganancia de señal.
paso: Verifica unidades y consistencia del resultado.
```
