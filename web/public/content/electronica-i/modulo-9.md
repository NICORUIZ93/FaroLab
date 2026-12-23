# Módulo 9: Transistores MOSFET

**Vienes de:** [Circuitos, módulo 21](/curso/electronica-i/8) — ya dominas BJT en DC y pequeña señal.

**Sigues con:** [Módulo 10: Aplicaciones del op-amp: integrador, derivador, filtros activos y controladores analógicos](/curso/electronica-i/10).
**Necesitas:** Ley de Ohm y análisis nodal ([capítulo 2](/curso/circuitos-i/2)).
**Al terminar podrás:**
- Distinguir corte, región óhmica (triodo) y saturación en un MOSFET de canal N.
- Usar el MOSFET como interruptor de potencia con **diodo flyback** para cargas inductivas.

#### Marco teórico y modelo mental
Todo análisis de circuitos descansa sobre dos leyes físicas de conservación (**LKC** para carga en nodos y **LKV** para energía en lazos) unidas a las ecuaciones constitutivas de cada elemento (\(R, L, C\), diodos y transistores). En dominio temporal describen ecuaciones diferenciales; en régimen sinusoidal y Laplace se transforman en álgebra de impedancias. En este módulo aplicas exactamente ese principio al trabajar con **Transistores MOSFET**.

### Tema 1: Regiones de corte, triodo y saturación e interruptor · Integración · 40 min

#### Problema de apertura
Quieres encender y apagar una bobina de \(12\,\text{V}\) desde un microcontrolador sin consumir corriente de control ni quemar el transistor al apagar.

En un MOSFET de enriquecimiento canal N, la compuerta (Gate) está aislada por óxido (\(I_G = 0\)). El voltaje \(V_{GS}\) controla el canal:
- **Corte (\(V_{GS} < V_{th}\)):** \(I_D = 0\) (interruptor abierto).
- **Triodo / óhmica (\(V_{GS} > V_{th}\) y \(V_{DS} < V_{GS} - V_{th}\)):** actúa como resistencia baja \(R_{DS(\text{on})}\).
- **Saturación (\(V_{GS} > V_{th}\) y \(V_{DS} \ge V_{GS} - V_{th}\)):** \(I_D = \frac{1}{2}k_n(V_{GS} - V_{th})^2\).

Cuando un MOSFET conmuta una bobina (motor o relé), al apagarse de golpe la bobina genera \(v_L = L\,di/dt\) gigante que destruiría al transistor; el **diodo flyback** en antiparalelo ofrece un camino cerrado seguro a la corriente inductiva.

![MOSFET como interruptor de bobina con diodo flyback](/content/figures/circuitos/c22-mosfet-flyback.svg)

#### Ejemplo resuelto 9.1: Verificación de región de operación en DC
Un NMOS tiene \(V_{th} = 1.5\,\text{V}\), \(k_n = 2\,\text{mA/V}^2\), \(V_{GS} = 3.5\,\text{V}\) y \(V_{DS} = 4\,\text{V}\).
1. Como \(V_{GS} = 3.5\,\text{V} > V_{th} = 1.5\,\text{V}\), el canal está encendido (no está en corte).
2. Calculamos el voltaje de saturación (overdrive): \(V_{OV} = V_{GS} - V_{th} = 3.5 - 1.5 = 2.0\,\text{V}\).
3. Como \(V_{DS} = 4\,\text{V} \ge V_{OV} = 2.0\,\text{V}\), está en **saturación**, luego:
\[I_D = \frac{1}{2}k_n(V_{GS} - V_{th})^2 = \frac{1}{2}(2\,\text{mA/V}^2)(2.0\,\text{V})^2 = \mathbf{4\,\text{mA}}\]

### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Corriente en saturación MOSFET](/content/figures/circuitos/electronica-i-m9-fig2-167.svg)

Un NMOS tiene \(V_{th} = 2\,\text{V}\) y \(k_n = 4\,\text{mA/V}^2\). Con \(V_{GS} = 5\,\text{V}\) y \(V_{DS} = 6\,\text{V}\), verifica la región y calcula \(I_D\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un MOSFET de enriquecimiento, el canal se forma solo si \(V_{GS} > V_{\text{th}}\) (con \(I_G = 0\)). En saturación (\(V_{DS} \ge V_{GS} - V_{\text{th}}\)) actúa como fuente de corriente cuadrática \(I_D = \frac{1}{2}k_n(V_{GS} - V_{\text{th}})^2\); en triodo depende de \(V_{DS}\).
- **Paso 2 · Planteamiento y cálculo:** \(V_{DS} = 6 \ge V_{GS}-V_{th} = 3\,\text{V}\) (saturación). \(I_D = \frac{1}{2}(4)(5-2)^2 = \mathbf{18\,\text{mA}}\).
- **Comprobación:** Verifica las dos desigualdades de región: \(V_{GS} > V_{\text{th}}\) y si \(V_{DS} \ge V_{GS} - V_{\text{th}}\) (saturación) o menor (triodo).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![MOSFET como interruptor encendido](/content/figures/circuitos/electronica-i-m9-fig3-167.svg)

Un MOSFET de potencia tiene \(R_{DS(\text{on})} = 0.05\,\Omega\) y conmuta una carga de \(12\,\text{V}\) que consume \(6\,\text{A}\). Calcula la caída \(V_{DS}\) y el calor disipado.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Cuando un MOSFET opera como interruptor encendido con \(V_{GS} \gg V_{\text{th}}\) y corriente limitada por la carga, entra en región óhmica profunda comportándose como una resistencia pequeña \(R_{DS(\text{on})}\), con caída \(V_{DS} = I_D R_{DS(\text{on})}\) y potencia disipada \(P = I_D^2 R_{DS(\text{on})}\).
- **Paso 1 · Lectura por colores del diagrama:** Identifica la fuente/carga (**verde/morado**), el MOSFET en conducción (**naranja**), el nodo Drain (**azul**) y la caída \(V_{DS}\) (**rojo**).
- **Paso 2 · Planteamiento y cálculo:** \(V_{DS} = 6(0.05) = \mathbf{0.3\,\text{V}}\), \(P = 6^2(0.05) = \mathbf{1.8\,\text{W}}\).
- **Comprobación:** \(P = V_{DS} I_D = (0.3\,\text{V})(6\,\text{A}) = 1.8\,\text{W}\) y \(V_{DS} = 0.3\,\text{V} \ll V_{GS} - V_{\text{th}}\), confirmando conducción óhmica con pérdidas bajas.

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Transconductancia MOSFET](/content/figures/circuitos/electronica-i-m9-fig4-167.svg)

Calcula \(g_m = k_n(V_{GS} - V_{th})\) para el MOSFET del ejercicio 1 en \(V_{GS} = 5\,\text{V}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La transconductancia \(g_m\) mide cuánto cambia \(I_D\) ante pequeñas variaciones de \(V_{GS}\) en saturación: \(g_m = \frac{\partial I_D}{\partial V_{GS}} = k_n(V_{GS} - V_{\text{th}})\).
- **Paso 1 · Lectura por colores del diagrama:** Identifica la entrada en Gate (**verde**, \(i_G = 0\)) y la fuente dependiente de corriente \(g_m v_{gs}\) en el modelo de pequeña señal (**naranja/rojo**).
- **Paso 2 · Planteamiento y cálculo:** \(g_m = 4(5 - 2) = \mathbf{12\,\text{mS}}\).
- **Comprobación:** Unidades: \((\text{mA/V}^2)\cdot\text{V} = \text{mA/V} = \text{mS}\). Además, \(g_m = \frac{2I_D}{V_{GS}-V_{\text{th}}} = \frac{2(18\,\text{mA})}{3\,\text{V}} = 12\,\text{mS}\).

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Papel del diodo flyback](/content/figures/circuitos/electronica-i-m9-fig5-167.svg)

En la figura, si la bobina conduce \(1.5\,\text{A}\) y el MOSFET se abre en \(t=0\), ¿qué corriente inicial circula por el diodo flyback y en qué sentido?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por continuidad de corriente en el inductor (\(i_L(0^+) = i_L(0^-)\)), la bobina no puede interrumpir bruscamente sus \(1.5\,\text{A}\) cuando el MOSFET se abre. Al abrirse el interruptor, el diodo flyback en antiparalelo se polariza en directa y absorbe exactamente esa corriente inicial por LKC en el nodo Drain.
- **Paso 1 · Lectura por colores del diagrama:** Identifica la bobina \(L\) (**morado/naranja**), el MOSFET abierto en \(t=0\) (**gris/naranja**) y la trayectoria cerrada de retorno hacia \(+12\,\text{V}\) a través del diodo flyback (**rojo**).
- **Paso 2 · Planteamiento y cálculo:** Por continuidad de \(i_L\), inicialmente circulan \(\mathbf{1.5\,\text{A}}\) hacia arriba a través del diodo flyback regresando a \(+12\,\text{V}\).
- **Comprobación:** Al conducir el diodo flyback, el voltaje del nodo Drain queda acotado a \(V_D \approx 12\,\text{V} + 0.7\,\text{V} = 12.7\,\text{V}\), evitando el pico destructivo \(v_L = L\,di/dt\).

</details>

#### Ejercicio 5 (Nivel 3 · Examen)

![Verificación entre triodo y saturación](/content/figures/circuitos/electronica-i-m9-fig6-167.svg)

Con \(V_{DD} = 10\,\text{V}, R_D = 500\,\Omega, V_{th} = 2\,\text{V}, k_n = 2\,\text{mA/V}^2, V_{GS} = 6\,\text{V}\), comprueba si está en saturación.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Para comprobar la región de operación cuando hay una resistencia de drenador \(R_D\), se aplica el método de hipótesis: se supone saturación (\(I_D = \frac{1}{2}k_n(V_{GS} - V_{\text{th}})^2\)), se calcula \(V_{DS} = V_{DD} - I_D R_D\) por LKV y se verifica si cumple \(V_{DS} \ge V_{GS} - V_{\text{th}}\). Si no se cumple, existe contradicción y el MOSFET opera en **triodo**.
- **Mapa de la pregunta — TE DAN:** Con \(V_{DD} = 10\,\text{V}, R_D = 500\,\Omega, V_{th} = 2\,\text{V}, k_n = 2\,\text{mA/V}^2, V_{GS} = 6\,\text{V}\), comprueba si está en saturación.
Si estuviera en saturación, \(I_D = 0.5(2)(4)^2 = 16\,\text{mA}\), luego \(V_{DS} = 10 - 16\,\text{mA}(500) = 2\,\text{V} < V_{GS} - V_{th} = 4\,\text{V}\) (**contradicción**: está en **región triodo**).
- **Comprobación:** Verifica las dos desigualdades de región: \(V_{GS} > V_{\text{th}}\) y si \(V_{DS} \ge V_{GS} - V_{\text{th}}\) (saturación) o menor (triodo).

</details>

#### Ejercicio 6 (Nivel 3 · Examen)

![Amplificador fuente común](/content/figures/circuitos/electronica-i-m9-fig7-167.svg)

Con \(g_m = 12\,\text{mS}\) y \(R_D \parallel R_L = 2\,\text{k}\Omega\), calcula la ganancia \(A_v = -g_m(R_D \parallel R_L)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En pequeña señal (modelo híbrido-π del MOSFET con \(i_G = 0\)), la fuente controlada \(g_m v_{gs}\) inyecta corriente saliendo del drenador hacia el paralelo de carga \(R_D \parallel R_L\), produciendo \(v_o = -g_m v_i (R_D \parallel R_L)\) y ganancia \(A_v = -g_m(R_D \parallel R_L)\).
- **Paso 1 · Lectura por colores del diagrama:** Identifica la entrada \(v_i\) en Gate (**verde**), el MOSFET / fuente controlada \(g_m v_{gs}\) (**naranja**) y el paralelo \(R_D \parallel R_L\) en Drain (**morado/rojo**).
- **Paso 2 · Planteamiento y cálculo:** \(A_v = -0.012(2000) = \mathbf{-24}\).
- **Comprobación:** El signo negativo indica inversión de fase de \(180^\circ\) entre entrada y salida, y las unidades se cancelan (\(\text{mS}\cdot\text{k}\Omega = 1\)).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice por qué un MOSFET consume prácticamente \(0\,\text{A}\) en la compuerta en DC.

<details>
<summary>Comprobar predicción</summary>

La compuerta está aislada por una capa de óxido.

</details>

#### Detecta el error
Un alumno omitió el diodo flyback en paralelo con una bobina inductiva. Explica qué voltaje aparece al abrir el MOSFET.

## Resumen de fórmulas
\(I_D = \frac{1}{2}k_n(V_{GS}-V_{th})^2\) (saturación), \(g_m = k_n(V_{GS}-V_{th})\).

## Bibliografía
- Sedra, A. & Smith, K. *Circuitos microelectrónicos*, Oxford, Cap. 5.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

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
```
