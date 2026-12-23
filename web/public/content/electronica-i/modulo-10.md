# Módulo 10: Aplicaciones del op-amp: integrador, derivador, filtros activos y controladores analógicos

**Vienes de:** [Circuitos, módulo 22](/curso/electronica-i/9).
**Necesitas:** Op-amp ideal ([Módulo 9](/curso/electronica-i/1)) y capacitores ([Módulo 10](/curso/electronica-i/2)).
**Al terminar podrás:**
- Deducir las ecuaciones temporales de un op-amp integrador y derivador.
- Deducir la ley de control de un **controlador analógico PI** con op-amps (puente directo a Ogata).

#### Marco teórico y modelo mental
Todo análisis de circuitos descansa sobre dos leyes físicas de conservación (**LKC** para carga en nodos y **LKV** para energía en lazos) unidas a las ecuaciones constitutivas de cada elemento (\(R, L, C\), diodos y transistores). En dominio temporal describen ecuaciones diferenciales; en régimen sinusoidal y Laplace se transforman en álgebra de impedancias. En este módulo aplicas exactamente ese principio al trabajar con **Aplicaciones del op-amp: integrador, derivador, filtros activos y controladores analógicos**.

### Tema 1: Integrador, derivador y controlador PI con op-amps · Integración · 40 min

#### Problema de apertura
Necesitas implementar un controlador analógico Proporcional-Integral (PI) real antes de ver la teoría de Ogata. ¿Cómo lo construyes con un op-amp?

Si en el amplificador inversor del [Módulo 9](/curso/electronica-i/1) reemplazamos \(R_f\) por un capacitor \(C\), la corriente \(i_1 = \frac{v_i}{R_1}\) que entra al nodo virtual \(v_- = 0\) pasa íntegra al capacitor: \(i_C = C\frac{d(0 - v_o)}{dt} = -C\frac{dv_o}{dt}\). Integrando:

\[
\boxed{\,v_o(t) = -\frac{1}{R_1 C}\int_0^t v_i(\tau)\,d\tau + v_o(0)\,}
\]

Si ponemos \(R_f\) y \(C_f\) en **serie** en la realimentación (ver figura) con \(R_1\) en la entrada de error \(e(t)\), la caída total sobre \(R_f + C_f\) da la ley exacta de un **controlador Proporcional-Integral (PI)** analógico:

\[
u(t) = -\left[\frac{R_f}{R_1}\,e(t) + \frac{1}{R_1 C_f}\int_0^t e(\tau)\,d\tau\right]
\]

![Controlador analógico PI con amplificador operacional](/content/figures/circuitos/c23-opamp-pi.svg)

### Tema 2: Ejercicios propuestos · Aplicación · 60 min

#### Ejercicio 1 (Nivel 1 · Básico)

![Integrador ante entrada constante](/content/figures/circuitos/electronica-i-m10-fig2-231.svg)

Un integrador ideal con \(R_1 = 10\,\text{k}\Omega\) y \(C = 10\,\mu\text{F}\) parte de \(v_o(0)=0\) y recibe \(v_i = 2\,\text{V}\) DC. Halla \(v_o(t)\) y su valor en \(t = 0.5\,\text{s}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un integrador inversor con realimentación negativa, la tierra virtual (\(v_- = 0\)) obliga a que la corriente de entrada \(i_1 = v_i/R_1\) cargue linealmente al capacitor de realimentación \(C\): \(v_o(t) = -\frac{1}{R_1 C}\int_0^t v_i(\tau)\,d\tau + v_o(0)\).
- **Paso 2 · Planteamiento:** \(v_o(t) = -\frac{1}{(10^4)(10^{-5})}\int_0^t 2\,d\tau = \mathbf{-20 t\,\text{V}}\).
- **Paso 3 · Despeje y cálculo:** En \(0.5\,\text{s}\): \(\mathbf{-10\,\text{V}}\).
- **Comprobación:** Derivando la salida, \(-C\frac{dv_o}{dt} = -(10^{-5})(-20) = +0.2\,\text{mA}\), que iguala exactamente a \(i_1 = \frac{2\,\text{V}}{10\,\text{k}\Omega} = 0.2\,\text{mA}\) (y \(|-10\,\text{V}| < V_{\text{sat}}\)).

</details>

#### Ejercicio 2 (Nivel 1 · Básico)

![Ganancias Kp y Ki del controlador PI](/content/figures/circuitos/electronica-i-m10-fig3-231.svg)

En la figura, \(R_1 = 10\,\text{k}\Omega, R_f = 50\,\text{k}\Omega, C_f = 20\,\mu\text{F}\). Calcula la ganancia proporcional \(K_p = R_f/R_1\) y la ganancia integral \(K_i = 1/(R_1 C_f)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Al colocar \(R_f\) y \(C_f\) en serie en la realimentación negativa de un Op-Amp inversor, la tensión de salida suma la caída resistiva (acción proporcional \(K_p = R_f/R_1\)) y la carga acumulada en \(C_f\) (acción integral \(K_i = \frac{1}{R_1 C_f}\)).
- **Paso 2 · Planteamiento y cálculo:** \(K_p = 50/10 = \mathbf{5}\), \(K_i = \frac{1}{(10^4)(20\times 10^{-6})} = \mathbf{5\,\text{s}^{-1}}\).
- **Comprobación:** Verifica que \(K_p\) es adimensional (\(\Omega/\Omega\)) y \(K_i\) tiene unidades de \(\text{s}^{-1}\) (\((\Omega\cdot\text{F})^{-1}\)) para que \(K_i \int e\,dt\) tenga unidades de voltios.

</details>

#### Ejercicio 3 (Nivel 2 · Intermedio)

![Comparador con histéresis (Schmitt Trigger)](/content/figures/circuitos/electronica-i-m10-fig4-231.svg)

Un comparador sin realimentación negativa satura en \(\pm 12\,\text{V}\). Con realimentación positiva por divisor \(R_1 = 10\,\text{k}\Omega, R_2 = 20\,\text{k}\Omega\) a \(v_+\), halla los umbrales de conmutación \(\pm V_{\text{umbral}}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Con realimentación **positiva**, el Op-Amp no opera en zona lineal (\(v_+ \neq v_-\)), sino saturado en \(+V_{\text{sat}}\) o \(-V_{\text{sat}}\). El divisor resistivo en \(v_+\) fija el umbral \(V_{\text{umbral}} = V_{\text{sat}}\frac{R_1}{R_1 + R_2}\) donde \(v_+\) y \(v_-\) se cruzan y la salida conmuta bruscamente.
- **Paso 2 · Planteamiento y cálculo:** \(V_{\text{umbral}} = \pm 12\cdot\frac{10}{10+20} = \mathbf{\pm 4\,\text{V}}\).
- **Comprobación:** Si la salida está en \(+12\,\text{V}\), \(v_+ = +4\,\text{V}\); la salida solo conmutará a \(-12\,\text{V}\) cuando la entrada en \(v_-\) supere \(+4\,\text{V}\), creando histéresis de \(8\,\text{V}\) de ancho.

</details>

#### Ejercicio 4 (Nivel 2 · Intermedio)

![Filtro activo pasa-bajas](/content/figures/circuitos/electronica-i-m10-fig5-231.svg)

Un inversor con \(R_1 = 10\,\text{k}\Omega\) y paralelo \(R_f = 100\,\text{k}\Omega \parallel C_f = 10\,\text{nF}\). Halla la ganancia DC en dB y su frecuencia de corte \(f_c\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Con realimentación negativa, el Op-Amp ideal cumple dos reglas físicas: no entra corriente por sus entradas (\(i_+ = i_- = 0\)) y las iguala en tensión (\(v_+ = v_-\), cortocircuito virtual). En Op-Amp reales se añaden límites de rieles (\(\pm V_{CC}\)), ancho de banda (\(f_c = \text{GBWP}/|A_v|\)) y Slew Rate.
- **Paso 2 · Planteamiento y cálculo:** Ganancia DC \(= -10 \implies \mathbf{20\,\text{dB}}\). \(\omega_c = \frac{1}{R_f C_f} = 1000\,\text{rad/s} \implies f_c \approx \mathbf{159.2\,\text{Hz}}\).
- **Comprobación:** Comprueba \(|V_o| < V_{\text{sat}}\) (sin recorte contra rieles) y la LKC en el nodo inversor.

</details>

#### Ejercicio 5 (Nivel 3 · Examen)

![Fuente regulada Zener + Op-Amp + BJT](/content/figures/circuitos/electronica-i-m10-fig6-231.svg)

Un op-amp no inversor tiene referencia Zener \(V_Z = 5.0\,\text{V}\) en \(v_+\), realimentación desde el emisor de un BJT de paso con \(R_a = 10\,\text{k}\Omega\) (a tierra) y \(R_b = 14\,\text{k}\Omega\) (a salida). Halla \(V_o\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** El Op-Amp en configuración no inversora con el BJT de paso dentro del lazo de realimentación negativa fuerza \(v_- = v_+ = V_Z = 5.0\,\text{V}\) en el divisor de salida \(R_a, R_b\) (compensando automáticamente la caída \(V_{BE}\) del BJT). Así, \(V_o = V_Z(1 + R_b/R_a)\).
- **Paso 2 · Planteamiento y cálculo:** \(V_o = V_Z(1 + R_b/R_a) = 5(1 + 1.4) = \mathbf{12\,\text{V}}\).
- **Comprobación:** El divisor de salida entrega \(v_- = 12\,\text{V} \cdot \frac{10}{10+14} = 5.0\,\text{V} = V_Z\), confirmando el equilibrio del lazo de regulación.

</details>

#### Ejercicio 6 (Nivel 3 · Examen)

![Derivador ideal](/content/figures/circuitos/electronica-i-m10-fig7-231.svg)

Si ponemos \(C\) en la entrada y \(R_f\) en la realimentación, deduce la ecuación de salida \(v_o(t)\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Por tierra virtual (\(v_- = v_+ = 0\,\text{V}\)) e \(i_- = 0\), toda la corriente del capacitor de entrada \(i_C = C\frac{dv_i}{dt}\) fluye obligatoriamente por la resistencia de realimentación \(R_f\) hacia la salida (\(i_f = -v_o/R_f\)).
- **Paso 2 · Planteamiento y cálculo:** \(i_C = C\frac{dv_i}{dt} = -\frac{v_o}{R_f} \implies \mathbf{v_o(t) = -R_f C\frac{dv_i}{dt}}\).
- **Comprobación:** Verifica las unidades (\(\Omega\cdot\text{F}\cdot(\text{V/s}) = \text{s}\cdot(\text{V/s}) = \text{V}\)) y que si \(v_i\) es constante (\(dv_i/dt = 0\)), el capacitor bloquea DC y \(v_o = 0\,\text{V}\).

</details>

#### Práctica guiada (predice antes de desplegar)
Predice qué función cumple el capacitor \(C_f\) en serie con \(R_f\) en la realimentación.

<details>
<summary>Comprobar predicción</summary>

Integra el error acumulado en el tiempo.

</details>

#### Detecta el error
Un compañero usó un integrador ideal sin resistencia de realimentación en DC ante un pequeño offset de entrada. Explica por qué satura.

## Resumen de fórmulas
Integrador: \(v_o = -\frac{1}{RC}\int v_i\,dt\); Controlador PI: \(K_p = R_f/R_1,\; K_i = 1/(R_1 C_f)\).

## Bibliografía
- Ogata, K. *Ingeniería de control moderna*, Pearson, Cap. 2.4 (Circuitos con op-amps).

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: e1m10-fc
pregunta: Filtro activo RC con \(R=1\ \text{k}\Omega\) y \(C=1\ \mu\text{F}\). Frecuencia de corte \(f_c=1/(2\pi RC)\)?
respuesta: 159
unidad: Hz
tolerancia: 2%
pista: \(f_c=1/(2\pi RC)\).
solucion: \(1/(2\pi\cdot1000\cdot10^{-6})\approx159\ \text{Hz}\).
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
```
