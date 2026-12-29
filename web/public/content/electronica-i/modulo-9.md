# Módulo 9: Transistores MOSFET

**Vienes de:** [Módulo 8](/curso/electronica-i/8) — ya dominas BJT en DC y pequeña señal.

**Sigues con:** [Módulo 10: Aplicaciones del op-amp: integrador, derivador, filtros activos y controladores analógicos](/curso/electronica-i/10).
**Necesitas:** Ley de Ohm y análisis nodal ([capítulo 2](/curso/circuitos-i/2)).
**Al terminar podrás:**
- Distinguir corte, región óhmica (triodo) y saturación en un MOSFET de canal N.
- Usar el MOSFET como interruptor de potencia con **diodo flyback** para cargas inductivas.

### Antes de empezar: el problema en palabras y los símbolos

El MOSFET es una llave que se controla **sin gastar corriente**: solo con tensión en la compuerta. Por eso un microcontrolador puede manejar un motor. La trampa está en los datos: que «empiece a abrirse» a 2 V no quiere decir que a 3.3 V esté abierto del todo.

| Símbolo | Qué es |
|---|---|
| \(V_{th}\) | Tensión a la que **empieza** a conducir |
| \(R_{DS(on)}\) | Resistencia cuando está bien abierto; el fabricante dice a qué \(V_{GS}\) |
| \(V_{OV} = V_{GS}-V_{th}\) | Cuánto lo empujas por encima del umbral |

### Tema 1: Regiones de corte, triodo y saturación e interruptor · Integración · 40 min

#### Explicación

**Problema de apertura**
Quieres encender y apagar una bobina de \(12\,\text{V}\) desde un microcontrolador sin consumir corriente de control ni quemar el transistor al apagar.

En un MOSFET de enriquecimiento canal N, la compuerta (Gate) está aislada por óxido (\(I_G = 0\)). El voltaje \(V_{GS}\) controla el canal:
- **Corte (\(V_{GS} < V_{th}\)):** \(I_D = 0\) (interruptor abierto).
- **Triodo / óhmica (\(V_{GS} > V_{th}\) y \(V_{DS} < V_{GS} - V_{th}\)):** actúa como resistencia baja \(R_{DS(\text{on})}\).
- **Saturación (\(V_{GS} > V_{th}\) y \(V_{DS} \ge V_{GS} - V_{th}\)):** \(I_D = \frac{1}{2}k_n(V_{GS} - V_{th})^2\).

Cuando un MOSFET conmuta una bobina (motor o relé), al apagarse de golpe la bobina genera \(v_L = L\,di/dt\) gigante que destruiría al transistor; el **diodo flyback** en antiparalelo ofrece un camino cerrado seguro a la corriente inductiva.

![MOSFET como interruptor de bobina con diodo flyback](/content/figures/circuitos/c22-mosfet-flyback.svg)

#### Ejemplos

**Ejemplo resuelto 9.1: Verificación de región de operación en DC**
Un NMOS tiene \(V_{th} = 1.5\,\text{V}\), \(k_n = 2\,\text{mA/V}^2\), \(V_{GS} = 3.5\,\text{V}\) y \(V_{DS} = 4\,\text{V}\).
1. Como \(V_{GS} = 3.5\,\text{V} > V_{th} = 1.5\,\text{V}\), el canal está encendido (no está en corte).
2. Calculamos el voltaje de saturación (overdrive): \(V_{OV} = V_{GS} - V_{th} = 3.5 - 1.5 = 2.0\,\text{V}\).
3. Como \(V_{DS} = 4\,\text{V} \ge V_{OV} = 2.0\,\text{V}\), está en **saturación**, luego:
\[I_D = \frac{1}{2}k_n(V_{GS} - V_{th})^2 = \frac{1}{2}(2\,\text{mA/V}^2)(2.0\,\text{V})^2 = \mathbf{4\,\text{mA}}\]

#### Comprueba que funciona

```practica
id: ap-electronica-i-9-1
pregunta: Un NMOS con \(V_{th}=1\) V, \(k_n=4\) mA/V² y \(V_{GS}=3\) V está en saturación. ¿Qué \(I_D\) conduce, con \(I_D=\tfrac{k_n}{2}(V_{GS}-V_{th})^2\)?
respuesta: 8
unidad: mA
tolerancia: 1%
pista: Calcula primero la sobretensión \(V_{GS}-V_{th}\).
solucion: \(2\cdot 2^2=8\) mA.
paso: Calcula primero la sobretensión \(V_{GS}-V_{th}\).
paso: \(2\cdot 2^2=8\) mA.
```

### Tema 2: Cómo leer una hoja de datos · Integración · 35 min

#### Explicación

**Para qué sirve:** elegir una pieza y no quemarla. La hoja de datos (*datasheet*) es el contrato del fabricante.

| Sección | Qué dice |
|---|---|
| Valores máximos absolutos | límites que **nunca** se pueden pasar |
| Condiciones recomendadas | donde debe trabajar |
| Características eléctricas | valores mínimo, típico y máximo |
| Térmicas | cuánto se calienta por cada watt |
| Encapsulado | qué pata es cuál |

**Método.** Diseña con el **peor caso** (mínimo o máximo), no con el típico, y deja margen.

![Mapa de lectura de una hoja de datos (datasheet): límites absolutos, características eléctricas, curvas SOA y empaquetado térmico](/content/figures/eng-editorial/ei-m9-lectura-datasheet.svg)

#### Ejemplos

**Ejemplo resuelto.** Un transistor con \(R_{\theta JA} = 200\ ^\circ\text{C/W}\) disipa 0,3 W a 25 °C de ambiente.

1. \(T_J = 25 + 0{,}3\cdot 200 = 85\ ^\circ\text{C}\).
2. Si el máximo es 150 °C, hay margen.
3. A 60 °C de ambiente quedaría en 120 °C.

> **Error común:** usar el valor típico de \(\beta\). Entre dos piezas iguales puede variar mucho.

#### Comprueba que funciona

Con esos datos, ¿qué potencia lleva la unión a 150 °C a 25 °C de ambiente?

<details>
<summary>Ver solución</summary>

\((150-25)/200 = 0{,}625\) W.

</details>

### Tema 3: Práctica de saturación, triodo y conmutación en MOSFET · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Corriente en saturación MOSFET](/content/figures/circuitos/electronica-i-m9-fig2-167.svg)

Un NMOS tiene \(V_{th} = 2\,\text{V}\) y \(k_n = 4\,\text{mA/V}^2\). Con \(V_{GS} = 5\,\text{V}\) y \(V_{DS} = 6\,\text{V}\), verifica la región y calcula \(I_D\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un MOSFET de enriquecimiento, el canal se forma solo si \(V_{GS} > V_{\text{th}}\) (con \(I_G = 0\)). En saturación (\(V_{DS} \ge V_{GS} - V_{\text{th}}\)) actúa como fuente de corriente cuadrática \(I_D = \frac{1}{2}k_n(V_{GS} - V_{\text{th}})^2\); en triodo depende de \(V_{DS}\).
- **Paso 2 · Planteamiento y cálculo:** \(V_{DS} = 6 \ge V_{GS}-V_{th} = 3\,\text{V}\) (saturación). \(I_D = \frac{1}{2}(4)(5-2)^2 = \mathbf{18\,\text{mA}}\).
- **Comprobación:** Verifica las dos desigualdades de región: \(V_{GS} > V_{\text{th}}\) y si \(V_{DS} \ge V_{GS} - V_{\text{th}}\) (saturación) o menor (triodo).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![MOSFET como interruptor encendido](/content/figures/circuitos/electronica-i-m9-fig3-167.svg)

Un MOSFET de potencia tiene \(R_{DS(\text{on})} = 0.05\,\Omega\) y conmuta una carga de \(12\,\text{V}\) que consume \(6\,\text{A}\). Calcula la caída \(V_{DS}\) y el calor disipado.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Cuando un MOSFET opera como interruptor encendido con \(V_{GS} \gg V_{\text{th}}\) y corriente limitada por la carga, entra en región óhmica profunda comportándose como una resistencia pequeña \(R_{DS(\text{on})}\), con caída \(V_{DS} = I_D R_{DS(\text{on})}\) y potencia disipada \(P = I_D^2 R_{DS(\text{on})}\).
- **Paso 1 · Lectura por colores del diagrama:** Identifica la fuente/carga (**verde/morado**), el MOSFET en conducción (**naranja**), el nodo Drain (**azul**) y la caída \(V_{DS}\) (**rojo**).
- **Paso 2 · Planteamiento y cálculo:** \(V_{DS} = 6(0.05) = \mathbf{0.3\,\text{V}}\), \(P = 6^2(0.05) = \mathbf{1.8\,\text{W}}\).
- **Comprobación:** \(P = V_{DS} I_D = (0.3\,\text{V})(6\,\text{A}) = 1.8\,\text{W}\) y \(V_{DS} = 0.3\,\text{V} \ll V_{GS} - V_{\text{th}}\), confirmando conducción óhmica con pérdidas bajas.

</details>

**Ejercicio 3 (Nivel 2 · Intermedio)**

![Transconductancia MOSFET](/content/figures/circuitos/electronica-i-m9-fig4-167.svg)

Calcula \(g_m = k_n(V_{GS} - V_{th})\) para el MOSFET del ejercicio 1 en \(V_{GS} = 5\,\text{V}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La transconductancia \(g_m\) mide cuánto cambia \(I_D\) ante pequeñas variaciones de \(V_{GS}\) en saturación: \(g_m = \frac{\partial I_D}{\partial V_{GS}} = k_n(V_{GS} - V_{\text{th}})\).
- **Paso 1 · Lectura por colores del diagrama:** Identifica la entrada en Gate (**verde**, \(i_G = 0\)) y la fuente dependiente de corriente \(g_m v_{gs}\) en el modelo de pequeña señal (**naranja/rojo**).
- **Paso 2 · Planteamiento y cálculo:** \(g_m = 4(5 - 2) = \mathbf{12\,\text{mS}}\).
- **Comprobación:** Unidades: \((\text{mA/V}^2)\cdot\text{V} = \text{mA/V} = \text{mS}\). Además, \(g_m = \frac{2I_D}{V_{GS}-V_{\text{th}}} = \frac{2(18\,\text{mA})}{3\,\text{V}} = 12\,\text{mS}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Papel del diodo flyback](/content/figures/circuitos/electronica-i-m9-fig5-167.svg)

En la figura, si la bobina conduce \(1.5\,\text{A}\) y el MOSFET se abre en \(t=0\), ¿qué corriente inicial circula por el diodo flyback y en qué sentido?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por continuidad de corriente en el inductor (\(i_L(0^+) = i_L(0^-)\)), la bobina no puede interrumpir bruscamente sus \(1.5\,\text{A}\) cuando el MOSFET se abre. Al abrirse el interruptor, el diodo flyback en antiparalelo se polariza en directa y absorbe exactamente esa corriente inicial por LKC en el nodo Drain.
- **Paso 1 · Lectura por colores del diagrama:** Identifica la bobina \(L\) (**morado/naranja**), el MOSFET abierto en \(t=0\) (**gris/naranja**) y la trayectoria cerrada de retorno hacia \(+12\,\text{V}\) a través del diodo flyback (**rojo**).
- **Paso 2 · Planteamiento y cálculo:** Por continuidad de \(i_L\), inicialmente circulan \(\mathbf{1.5\,\text{A}}\) hacia arriba a través del diodo flyback regresando a \(+12\,\text{V}\).
- **Comprobación:** Al conducir el diodo flyback, el voltaje del nodo Drain queda acotado a \(V_D \approx 12\,\text{V} + 0.7\,\text{V} = 12.7\,\text{V}\), evitando el pico destructivo \(v_L = L\,di/dt\).

</details>

**Ejercicio 5 (Nivel 3 · Examen)**

![Verificación entre triodo y saturación](/content/figures/circuitos/electronica-i-m9-fig6-167.svg)

Con \(V_{DD} = 10\,\text{V}, R_D = 500\,\Omega, V_{th} = 2\,\text{V}, k_n = 2\,\text{mA/V}^2, V_{GS} = 6\,\text{V}\), comprueba si está en saturación.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Para comprobar la región de operación cuando hay una resistencia de drenador \(R_D\), se aplica el método de hipótesis: se supone saturación (\(I_D = \frac{1}{2}k_n(V_{GS} - V_{\text{th}})^2\)), se calcula \(V_{DS} = V_{DD} - I_D R_D\) por LKV y se verifica si cumple \(V_{DS} \ge V_{GS} - V_{\text{th}}\). Si no se cumple, existe contradicción y el MOSFET opera en **triodo**.
Si estuviera en saturación, \(I_D = 0.5(2)(4)^2 = 16\,\text{mA}\), luego \(V_{DS} = 10 - 16\,\text{mA}(500) = 2\,\text{V} < V_{GS} - V_{th} = 4\,\text{V}\) (**contradicción**: está en **región triodo**).
- **Comprobación:** Verifica las dos desigualdades de región: \(V_{GS} > V_{\text{th}}\) y si \(V_{DS} \ge V_{GS} - V_{\text{th}}\) (saturación) o menor (triodo).

</details>

**Ejercicio 6 (Nivel 3 · Examen)**

![Amplificador fuente común](/content/figures/circuitos/electronica-i-m9-fig7-167.svg)

Con \(g_m = 12\,\text{mS}\) y \(R_D \parallel R_L = 2\,\text{k}\Omega\), calcula la ganancia \(A_v = -g_m(R_D \parallel R_L)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En pequeña señal (modelo híbrido-π del MOSFET con \(i_G = 0\)), la fuente controlada \(g_m v_{gs}\) inyecta corriente saliendo del drenador hacia el paralelo de carga \(R_D \parallel R_L\), produciendo \(v_o = -g_m v_i (R_D \parallel R_L)\) y ganancia \(A_v = -g_m(R_D \parallel R_L)\).
- **Paso 1 · Lectura por colores del diagrama:** Identifica la entrada \(v_i\) en Gate (**verde**), el MOSFET / fuente controlada \(g_m v_{gs}\) (**naranja**) y el paralelo \(R_D \parallel R_L\) en Drain (**morado/rojo**).
- **Paso 2 · Planteamiento y cálculo:** \(A_v = -0.012(2000) = \mathbf{-24}\).
- **Comprobación:** El signo negativo indica inversión de fase de \(180^\circ\) entre entrada y salida, y las unidades se cancelan (\(\text{mS}\cdot\text{k}\Omega = 1\)).

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice por qué un MOSFET consume prácticamente \(0\,\text{A}\) en la compuerta en DC.

<details>
<summary>Comprobar predicción</summary>

La compuerta está aislada por una capa de óxido.

</details>

**Detecta el error**

Un alumno controló una bobina con un MOSFET sin poner el diodo en paralelo con ella. ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Al apagar, la bobina empuja su corriente como sea y sube la tensión del drenador hasta que algo ceda: el MOSFET entra en avalancha a su tensión máxima (por ejemplo 60 V) y absorbe \(\frac12LI^2\) en cada apagado. Con el diodo, el drenador se queda en \(V_{CC}+0.7\) V.

</details>

## Taller 9: Elegir el MOSFET correcto para una tira LED

> **Qué vas a resolver:** una tira de 12 V y 5 A controlada desde un pin de 3.3 V. Comparas dos MOSFET y calculas si hace falta disipador.

### Paso 1. Los candidatos

| | A (común) | B (*logic level*) |
|---|---|---|
| \(V_{th}\) | 3.0 V | 1.5 V |
| \(R_{DS(on)}\) | 20 mΩ **a 10 V** | 25 mΩ **a 3.3 V** |

El A parece mejor: tiene menos resistencia. Pero la da con 10 V en la compuerta.

### Paso 2. El A con 3.3 V

\(V_{OV} = 0.3\) V. Con \(k_n = 7\ \text{A/V}^2\), lo máximo que deja pasar es \(\frac12\cdot7\cdot0.3^2 = 0.32\) A. La tira pide 5: casi toda la tensión se queda en el MOSFET, los LED apenas alumbran y él se calienta: \(0.32\cdot\) unos 11 V = 3.5 W.

### Paso 3. El B

\(P = I^2R = 25\cdot0.025 = 0.63\) W. Sin disipador, un TO-220 sube unos 62 °C por vatio: \(0.63\cdot62 = 39\) °C sobre el ambiente. Con 30 °C queda en 69 °C. Aguanta.

### Paso 4. Compruébalo

`taller9.py`

```python
import numpy as np
from scipy.optimize import brentq
import matplotlib.pyplot as plt

Rtira, V = 12 / 5, 12
def trabajo(Vgs, Vth, kn):                           # equilibrio entre la tira y el MOSFET
    ov = max(0, Vgs - Vth)
    def ids(vds):
        return kn * (ov * vds - vds**2 / 2) if vds < ov else kn * ov**2 / 2
    if ov == 0:
        return 0, V
    vds = brentq(lambda x: (V - x) / Rtira - ids(x), 0, V)
    return (V - vds) / Rtira, vds

vg = np.linspace(0, 10, 201)
for nombre, Vth, kn in (("A (común)", 3.0, 7.0), ("B (logic level)", 1.5, 24.0)):
    i, vds = trabajo(3.3, Vth, kn)
    print(f"{nombre:>15} con 3,3 V: corriente = {i:.2f} A   Vds = {vds:.2f} V   calor = {i * vds:.2f} W")
    plt.plot(vg, [trabajo(x, Vth, kn)[0] for x in vg], label=nombre)
plt.axvline(3.3, color="gray", ls=":", label="3,3 V del pin")
plt.xlabel("tensión de compuerta (V)")
plt.ylabel("corriente en la tira (A)")
plt.legend()
plt.savefig("m9-mosfet.png")
```

```bash
python3 taller9.py
```

```salida
      A (común) con 3,3 V: corriente = 0.31 A   Vds = 11.24 V   calor = 3.54 W
B (logic level) con 3,3 V: corriente = 4.95 A   Vds = 0.12 V   calor = 0.59 W
```

![A 3.3 voltios el MOSFET común casi no conduce; el de nivel lógico ya deja pasar toda la corriente](./figures/m9-mosfet.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| «\(V_{GS}>V_{th}\), así que está encendido» | \(V_{th}\) es donde **empieza** | Busca en la hoja de datos \(R_{DS(on)}\) a **tu** tensión. |
| Queda encendido al soltar el pin | La compuerta guarda carga | Pon 10 kΩ de compuerta a tierra. |
| \(P = 0.125\) W | No elevaste la corriente al cuadrado | \(I^2R\): 25, no 5. |

## Resumen de fórmulas

| Fórmula | Significado |
|---|---|
| \(I_D = \frac{1}{2}k_n(V_{GS}-V_{th})^2\) | Corriente en saturación (\(V_{DS} \ge V_{GS} - V_{th}\)) |
| \(I_D = k_n\!\left[(V_{GS}-V_{th})V_{DS} - \frac{1}{2}V_{DS}^2\right]\) | Corriente en región de triodo (óhmica) |
| \(g_m = k_n(V_{GS}-V_{th}) = \sqrt{2 k_n I_D}\) | Transconductancia en pequeña señal |
| \(P_{\text{cond}} = I_D^2 R_{DS(\text{on})}\) | Pérdida de conducción como interruptor ON |
| \(A_v = -g_m(R_D \parallel R_L)\) | Ganancia en amplificador fuente común |

## Bibliografía
- Sedra, A. & Smith, K. *Circuitos microelectrónicos*, Oxford, Cap. 5.

## Autoevaluación interactiva

```practica
id: e1m9-ctrl
pregunta: Un MOSFET se controla por…
opciones:
- [x] tensión en la puerta (gate)
- corriente de base
- la temperatura
- la luz
pista: FET = controlado por tensión.
solucion: El MOSFET controla la corriente drain-source con la tensión gate-source \(V_{GS}\).
paso: El MOSFET controla la corriente drain-source con la tensión gate-source \(V_{GS}\).
paso: Verifica unidades y consistencia del resultado.
```

```practica
id: e1m9-gate
pregunta: La corriente que entra por la puerta de un MOSFET ideal es…
opciones:
- [x] prácticamente cero (puerta aislada)
- igual a la de drain
- muy grande
- igual a la de base
pista: La puerta está aislada por óxido.
solucion: El óxido aísla la puerta: la corriente de gate es casi nula.
paso: El óxido aísla la puerta: la corriente de gate es casi nula.
paso: Verifica unidades y consistencia del resultado.
```
