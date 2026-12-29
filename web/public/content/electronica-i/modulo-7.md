# Módulo 7: Transistor BJT: polarización en DC

**Vienes de:** [Módulo 6](/curso/electronica-i/6) — ya dominas uniones PN y diodos.

**Sigues con:** [Módulo 8: BJT en pequeña señal](/curso/electronica-i/8).
**Necesitas:** Leyes de Kirchhoff ([capítulo 1](/curso/circuitos-i/1)) y Thévenin ([capítulo 3](/curso/circuitos-i/3)).
**Al terminar podrás:**
- Analizar las regiones de operación (corte, activa y saturación) y trazar la recta de carga DC.
- Resolver polarizaciones fija, por emisor, por divisor de voltaje, realimentación de colector y par Darlington/Sziklai.
- Resolver paso a paso los 4 problemas de parciales de BJT.

### Antes de empezar: el problema en palabras y los símbolos

Un BJT es una llave de agua que se gira con un hilito de agua: una corriente pequeña en la base controla una grande en el colector. Puede trabajar a medio abrir (para amplificar) o abierta del todo (para encender cosas). Casi todos los errores vienen de no saber en cuál de los dos casos estás.

| Símbolo | Qué es |
|---|---|
| \(\beta\) | Cuántas veces mayor es la corriente de colector |
| \(V_{BE}\) | Peaje para abrir: 0.7 V |
| \(V_{CE}\) | Lo que queda en el transistor; si llega a 0.2 V está abierto del todo |
| Punto Q | Dónde queda en reposo |

### Tema 1: Cómo funciona el BJT, recta de carga y punto Q · Integración · 35 min

#### Explicación

**Problema de apertura**
Un transistor BJT amplifica corriente (\(I_C = \beta I_B\)), pero no puede superar la alimentación \(V_{CC}\). ¿Cómo garantizas el punto Q en región activa?

En un transistor bipolar NPN en **región activa**, la unión base-emisor está polarizada en directa (\(V_{BE} \approx 0.7\,\text{V}\)), y una pequeña corriente de base \(I_B\) controla una corriente mucho mayor de colector \(I_C = \beta I_B\), cumpliéndose por LKC:

\[
\boxed{\,I_C = \beta I_B, \qquad I_E = I_C + I_B = (\beta + 1)I_B, \qquad V_{CEQ} = V_{CC} - I_C R_C - I_E R_E\,}
\]

Si \(\beta I_B\) supera el límite de saturación \(I_{C,\text{sat}} \approx \frac{V_{CC} - 0.2}{R_C + R_E}\), el transistor entra en **saturación**. La **recta de carga DC** une el punto de **corte** \((V_{CC}, 0)\) con el de **saturación** \((0, I_{C,\text{sat}})\).

![Polarización BJT por divisor de voltaje](/content/figures/circuitos/c20-bjt-divisor.svg)

```animacion
bjt-recta-carga-simulador
```

#### Ejemplos

**Método seguro para resolver cualquier circuito BJT en DC (3 pasos)**
1. **Supón región activa:** \(V_{BE} = 0.7\,\text{V}\) e \(I_C = \beta I_B\) (si hay divisor de voltaje en la base, reduce primero \(R_1, R_2\) con **Thévenin** para obtener \(V_{\text{th}}\) y \(R_{\text{th}}\)).
2. **Aplica LKV en la malla base-emisor** para despejar \(I_B\) (recuerda que por \(R_E\) baja \(I_E = (\beta + 1)I_B\)).

3. **Comprueba la hipótesis en la malla colector-emisor:** calcula \(V_{CE} = V_{CC} - I_C R_C - I_E R_E\). Si \(V_{CE} > 0.2\,\text{V}\), la suposición activa es correcta; si sale \(\le 0.2\,\text{V}\) (o negativo), el BJT está **saturado**, fija \(V_{CE,\text{sat}} = 0.2\,\text{V}\) y recalcula \(I_{C,\text{sat}}\).

#### Comprueba que funciona

```practica
id: ap-electronica-i-7-1
pregunta: Un BJT con \(V_{CC}=12\) V y \(R_C=2\ \text{k}\Omega\) (emisor a tierra). ¿Cuál es la corriente de saturación ideal de la recta de carga?
respuesta: 6
unidad: mA
tolerancia: 1%
pista: En saturación ideal \(V_{CE}\) es cero.
solucion: \(12/2000=6\) mA.
paso: En saturación ideal \(V_{CE}\) es cero.
paso: \(12/2000=6\) mA.
```

### Tema 2: Problemas de polarización resueltos paso a paso · Integración · 50 min

#### Explicación

**Ejemplo resuelto 2.1: Problema #1 — Realimentación de colector con \(R_E\) (hallar \(V_{CEQ}\))**
Determina \(V_{CEQ}\) para \(V_{CC} = 10\,\text{V}, R_C = 4.7\,\text{k}\Omega, R_B = 250\,\text{k}\Omega, R_E = 1.2\,\text{k}\Omega, \beta = 90, V_{BE} = 0.7\,\text{V}\):

![Problema real #1: BJT realimentación de colector con RE](/content/figures/circuitos/c20-bjt-realim-re.svg)

**Solución paso a paso:** Por LKV en la malla \(V_{CC} \to R_C \to R_B \to V_{BE} \to R_E\) (en DC los capacitores son abiertos, \(I_C + I_B = I_E = (\beta+1)I_B = 91 I_B\)):

\[
\begin{aligned}
V_{CC} - I_E R_C - I_B R_B - V_{BE} - I_E R_E &= 0 \\
I_B &= \frac{V_{CC} - V_{BE}}{R_B + (\beta + 1)(R_C + R_E)} = \frac{10 - 0.7}{250\,\text{k} + 91(5.9\,\text{k})} = \frac{9.3}{786.9\,\text{k}} = 11.82\,\mu\text{A} \\
I_E &= 91(11.82\,\mu\text{A}) = 1.076\,\text{mA} \\
V_{CEQ} &= 10 - (1.076\,\text{mA})(4.7\,\text{k} + 1.2\,\text{k}) = \mathbf{3.65\,\text{V}}
\end{aligned}
\]

(Coincide exactamente con la **Opción B: \(3.65\,\text{V}\)**.)

**Ejemplo resuelto 2.2: Problema #2 — Realimentación de colector simple (hallar \(I_C\))**
Calcula \(I_C\) para \(V_{CC} = 10\,\text{V}, R_C = 2.2\,\text{k}\Omega, R_B = 330\,\text{k}\Omega, \beta = 100, V_{BE} = 0.7\,\text{V}\):

![Problema real #2: BJT realimentación de colector](/content/figures/circuitos/c20-bjt-realim-simple.svg)

\[
\begin{aligned}
I_B &= \frac{10 - 0.7}{330\,\text{k} + 101(2.2\,\text{k})} = \frac{9.3}{552.2\,\text{k}} = 16.84\,\mu\text{A} \implies I_C = 100(16.84\,\mu\text{A}) = \mathbf{1.68\,\text{mA}}
\end{aligned}
\]

**Ejemplo resuelto 2.3: Problema #3 — Punto Q y recta de carga DC**
Determina el punto \(Q\) para \(V_{BB} = 10\,\text{V}, R_B = 47\,\text{k}\Omega, V_{CC} = 20\,\text{V}, R_C = 330\,\Omega, \beta = 200, V_{BE} = 0.7\,\text{V}\):

![Problema real #3: Recta de carga DC](/content/figures/circuitos/c20-bjt-recta-carga.svg)

\[
\begin{aligned}
I_B &= \frac{10 - 0.7}{47\,\text{k}\Omega} = 197.9\,\mu\text{A}, \qquad I_C = 200(197.9\,\mu\text{A}) = \mathbf{39.6\,\text{mA}} \\
V_{CEQ} &= 20 - (39.6\,\text{mA})(330\,\Omega) = \mathbf{6.93\,\text{V}}, \qquad \text{Corte }(20\,\text{V}, 0), \quad \text{Sat }\left(0, \frac{20}{330} = 60.6\,\text{mA}\right)
\end{aligned}
\]

**Ejemplo resuelto 2.4: Problema #4 — Par compuesto Sziklai/Darlington (hallar \(I_{C2}\))**
Calcula \(I_{C2}\) en el par compuesto con \(V_{CC} = 18\,\text{V}, R_C = 75\,\Omega, R_B = 2\,\text{M}\Omega, \beta_1 = 140, \beta_2 = 180\):

![Problema real #4: Par Darlington/Sziklai](/content/figures/circuitos/c20-bjt-darlington.svg)

\[
\begin{aligned}
\beta_{\text{tot}} &= \beta_1 \beta_2 = 25\,200, \qquad I_{B1} = \frac{18 - 0.7}{2\times 10^6 + 25\,200(75)} = \frac{17.3}{3.89\times 10^6} = 4.447\,\mu\text{A} \\
I_{C2} &= 25\,200(4.447\,\mu\text{A}) = \mathbf{112.1\,\text{mA}}
\end{aligned}
\]

#### Ejemplos

(Coincide exactamente con la **Opción B: \(112.1\,\text{mA}\)**.)

#### Comprueba que funciona

```practica
id: ap-electronica-i-7-2
pregunta: Con \(V_{BB}=2{,}7\) V, \(R_B=100\ \text{k}\Omega\), \(\beta=150\), \(V_{CC}=10\) V y \(R_C=1\ \text{k}\Omega\), ¿cuánto vale \(V_{CE}\)?
respuesta: 7
unidad: V
tolerancia: 1%
pista: Halla \(I_B\) en la malla de base suponiendo región activa.
solucion: \(I_B=2/100\text{k}=20\ \mu\text{A}\), \(I_C=3\) mA y \(V_{CE}=10-3=7\) V.
paso: Halla \(I_B\) en la malla de base suponiendo región activa.
paso: \(I_B=2/100\text{k}=20\ \mu\text{A}\), \(I_C=3\) mA y \(V_{CE}=10-3=7\) V.
```

### Tema 3: Práctica de polarización DC y punto Q del BJT · Integración · 60 min

#### Explicación

Resuelve cada ejercicio paso a paso antes de desplegar la solución y verifica unidades, signos y coherencia física del resultado.

#### Ejemplos
**Ejercicio 1 (Nivel 1 · Básico)**

![Polarización fija](/content/figures/circuitos/electronica-i-m7-fig2-594.svg)

Con \(V_{CC} = 12\,\text{V}, R_B = 240\,\text{k}\Omega, R_C = 2.2\,\text{k}\Omega, \beta = 50\), halla \(I_B, I_C\) y \(V_{CEQ}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un BJT en región activa, la unión base-emisor está en directa (\(V_{BE} \approx 0.7\,\text{V}\)) y la corriente de colector es controlada por la base: \(I_C = \beta I_B\), con \(I_E = I_C + I_B\). Si al resolver resulta \(V_{CE} < V_{CE,\text{sat}} \approx 0.2\,\text{V}\), el transistor entra en saturación.
- **Paso 2 · Planteamiento y cálculo:** \(I_B = \frac{11.3}{240\,\text{k}} = 47.08\,\mu\text{A}\), \(I_C = \mathbf{2.354\,\text{mA}}\), \(V_{CEQ} = 12 - 2.354(2.2) = \mathbf{6.82\,\text{V}}\).
- **Comprobación:** Comprueba que \(I_B > 0\) y que \(V_{CE} > 0.2\,\text{V}\) (activa) o \(I_C < \beta I_B\) (saturación).

</details>

**Ejercicio 2 (Nivel 1 · Básico)**

![Polarización estabilizada por emisor](/content/figures/circuitos/electronica-i-m7-fig3-594.svg)

Con \(V_{CC} = 15\,\text{V}, R_B = 330\,\text{k}\Omega, R_C = 2\,\text{k}\Omega, R_E = 1\,\text{k}\Omega, \beta = 100\), halla \(I_B, I_C\) y \(V_{CEQ}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Al añadir \(R_E\) en el emisor, por ella circula \(I_E = (\beta + 1)I_B\). Al plantear LKV en la malla base-emisor, \(R_E\) se refleja multiplicada por \((\beta + 1)\), lo que reduce la sensibilidad del punto \(Q\) frente a variaciones de \(\beta\).
- **Paso 2 · Planteamiento y cálculo:** \(I_B = \frac{15 - 0.7}{330\,\text{k} + 101(1\,\text{k})} = 33.18\,\mu\text{A}\), \(I_C = \mathbf{3.32\,\text{mA}}\), \(V_{CEQ} \approx 15 - 3.32(3) = \mathbf{5.04\,\text{V}}\).
- **Comprobación:** \(V_E = I_E R_E \approx 3.35\,\text{V}\), \(V_C = 15 - 3.32(2) = 8.36\,\text{V}\), luego \(V_{CEQ} = 8.36 - 3.35 = 5.01\,\text{V} > 0.2\,\text{V}\) (región activa confirmada).

</details>

**Ejercicio 3 (Nivel 1 · Básico)**

![Recta de carga DC](/content/figures/circuitos/electronica-i-m7-fig4-594.svg)

Para el ejercicio 1 (\(V_{CC} = 12\,\text{V}, R_C = 2.2\,\text{k}\Omega, R_E = 0\)), halla los extremos de la recta de carga.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** La recta de carga DC representa todas las combinaciones posibles de \((V_{CE}, I_C)\) impuestas por LKV en la malla colector-emisor: \(V_{CE} = V_{CC} - I_C(R_C + R_E)\). Sus extremos son el corte (\(I_C = 0 \implies V_{CE} = V_{CC}\)) y la saturación ideal (\(V_{CE} \approx 0 \implies I_{C,\text{sat}} = V_{CC}/(R_C + R_E)\)).
- **Paso 2 · Planteamiento:** Corte: \(\mathbf{(12\,\text{V}, 0\,\text{mA})}\).
- **Paso 3 · Despeje y cálculo:** Saturación: \(\mathbf{(0\,\text{V}, 5.45\,\text{mA})}\).
- **Comprobación:** Verifica que el punto \(Q\) del Ejercicio 1 \((6.82\,\text{V}, 2.354\,\text{mA})\) satisface la ecuación de la recta: \(6.82 + 2.354(2.2) \approx 12.0\,\text{V}\).

</details>

**Ejercicio 4 (Nivel 2 · Intermedio)**

![Divisor de voltaje exacto (Thévenin en base)](/content/figures/circuitos/electronica-i-m7-fig5-594.svg)

En la figura (\(V_{CC} = 18\,\text{V}, R_1 = 39\,\text{k}\Omega, R_2 = 8.2\,\text{k}\Omega, R_C = 3.3\,\text{k}\Omega, R_E = 1\,\text{k}\Omega, \beta = 120\)), halla \(I_{CQ}\) y \(V_{CEQ}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En polarización por divisor de voltaje, el divisor \(R_1, R_2\) conectado a la base se reduce a su equivalente de Thévenin (\(V_{\text{th}}, R_{\text{th}}\)) para poder aplicar LKV directamente en la malla base-emisor: \(V_{\text{th}} - I_B R_{\text{th}} - V_{BE} - (\beta+1)I_B R_E = 0\).
- **Paso 2 · Planteamiento:** \(V_{\text{th}} = 18\frac{8.2}{47.2} = 3.127\,\text{V}\), \(R_{\text{th}} = 39\parallel 8.2 = 6.775\,\text{k}\Omega\).
- **Paso 3 · Despeje y cálculo:** \(I_B = \frac{3.127 - 0.7}{6.775\,\text{k} + 121(1\,\text{k})} = 19.0\,\mu\text{A} \implies I_C = \mathbf{2.28\,\text{mA}},\; V_{CEQ} \approx 18 - 2.28(4.3) = \mathbf{8.20\,\text{V}}\).
- **Comprobación:** Como \(I_B > 0\) y \(V_{CEQ} = 8.20\,\text{V} > 0.2\,\text{V}\), se confirma operación en región activa lejos de saturación.

</details>

**Ejercicio 5 (Nivel 2 · Intermedio)**

![Verificación de saturación](/content/figures/circuitos/electronica-i-m7-fig6-594.svg)

Si en polarización fija (\(V_{CC} = 10\,\text{V}, R_C = 2\,\text{k}\Omega, \beta = 100\)) bajamos \(R_B\) a \(47\,\text{k}\Omega\), ¿en qué región opera el BJT?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Para verificar saturación se compara la corriente que pediría la región activa (\(\beta I_B\)) con la corriente máxima que permite la malla de colector (\(I_{C,\text{sat}} = \frac{V_{CC} - 0.2}{R_C}\)). Si \(\beta I_B > I_{C,\text{sat}}\), el BJT satura y la corriente queda limitada por \(R_C\).
- **Paso 2 · Planteamiento y cálculo:** \(I_B = 9.3/47\,\text{k} = 198\,\mu\text{A} \implies \beta I_B = 19.8\,\text{mA} > I_{C,\text{sat}} \approx 10/2\,\text{k} = 5\,\text{mA}\): el BJT está en **saturación** (\(V_{CE} \approx 0.2\,\text{V}\), \(I_C \approx 4.9\,\text{mA}\)).
- **Comprobación:** Relación forzada \(\beta_{\text{forzada}} = I_C / I_B = 4.9\,\text{mA}/0.198\,\text{mA} \approx 24.7 < \beta = 100\), confirmando saturación profunda.

</details>

**Ejercicio 6 (Nivel 2 · Intermedio)**

![Realimentación de colector](/content/figures/circuitos/electronica-i-m7-fig7-594.svg)

Calcula \(I_C\) y \(V_{CE}\) si \(V_{CC} = 12\,\text{V}, R_C = 3\,\text{k}\Omega, R_B = 220\,\text{k}\Omega, \beta = 80\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En realimentación de colector, \(R_B\) sale del nodo de colector; por \(R_C\) circula \(I_C + I_B = (\beta+1)I_B\). Si \(I_C\) tiende a subir, cae \(V_C\) y reduce automáticamente \(I_B\), ofreciendo realimentación negativa DC.
- **Paso 2 · Planteamiento y cálculo:** \(I_B = \frac{11.3}{220\,\text{k} + 81(3\,\text{k})} = 24.41\,\mu\text{A} \implies I_C = \mathbf{1.95\,\text{mA}}\), \(V_{CE} = 12 - 1.98(3) = \mathbf{6.07\,\text{V}}\).
- **Comprobación:** Como \(V_C = V_{CE} = 6.07\,\text{V} > V_B = 0.7\,\text{V}\), la unión base-colector está en inversa y el BJT nunca puede saturar en esta topología.

</details>

**Ejercicio 7 (Nivel 3 · Examen)**

![Diseño de punto Q centrado](/content/figures/circuitos/electronica-i-m7-fig8-594.svg)

En polarización por emisor sin \(R_E\) (polarización fija con \(V_{CC}=16\,\text{V}, \beta=100\)), diseña \(R_C\) y \(R_B\) para obtener \(I_{CQ} = 4\,\text{mA}\) y \(V_{CEQ} = 8\,\text{V}\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Diseñar un punto \(Q\) centrado (\(V_{CEQ} = V_{CC}/2\)) maximiza la excursión simétrica sin recorte. Se despeja primero \(R_C\) desde la malla de salida y luego \(R_B\) desde la malla de entrada usando \(I_B = I_{CQ}/\beta\).
- **Paso 2 · Planteamiento y cálculo:** \(R_C = \frac{16 - 8}{4\,\text{mA}} = \mathbf{2\,\text{k}\Omega}\). \(I_B = 4\,\text{mA}/100 = 40\,\mu\text{A} \implies R_B = \frac{15.3}{40\,\mu\text{A}} = \mathbf{382.5\,\text{k}\Omega}\).
- **Comprobación:** Con \(R_C = 2\,\text{k}\Omega\), \(I_{C,\text{sat}} = 16/2\,\text{k} = 8\,\text{mA}\), de modo que \(I_{CQ} = 4\,\text{mA}\) queda exactamente a la mitad de la recta de carga.

</details>

**Ejercicio 8 (Nivel 3 · Examen)**

![Par Darlington NPN con emisor a tierra](/content/figures/circuitos/ex20-8.svg)

Dos NPN idénticos en Darlington (\(\beta_1 = \beta_2 = 100\), \(V_{BE,\text{tot}} = 1.4\,\text{V}\)) con \(V_{CC} = 12\,\text{V}, R_B = 1\,\text{M}\Omega, R_C = 100\,\Omega\). Halla \(I_C\).

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** En un par Darlington el emisor de \(Q_1\) alimenta la base de \(Q_2\): la caída base-emisor total se duplica (\(V_{BE,\text{tot}} \approx 1.4\,\text{V}\)) y la ganancia de corriente se multiplica (\(\beta_{\text{tot}} \approx \beta_1 \beta_2\)).
- **Paso 2 · Planteamiento y cálculo:** \(I_{B1} = \frac{12 - 1.4}{1\,\text{M}\Omega} = 10.6\,\mu\text{A}\). \(\beta_{\text{tot}} I_{B1} = 10^4(10.6\,\mu\text{A}) = 106\,\text{mA} < I_{C,\text{sat}} = 12/100 = 120\,\text{mA}\), luego \(I_C \approx \mathbf{106\,\text{mA}}\).
- **Comprobación:** \(V_{CE} = 12 - (0.106)(100) = 1.4\,\text{V} > V_{CE,\text{sat,Darl}} \approx 0.9\,\text{V}\), confirmando operación en región activa cerca de saturación.

</details>

#### Comprueba que funciona

**Práctica guiada (predice antes de desplegar)**
Predice qué pasa si \(\beta I_B\) calculada supera \(V_{CC}/R_C\).

<details>
<summary>Comprobar predicción</summary>

El BJT entra en saturación (\(V_{CE} \approx 0.2\,\text{V}\)) y la relación \(I_C = \beta I_B\) deja de cumplirse.

</details>

**Detecta el error**

Un compañero calculó \(I_C = \beta I_B\) y obtuvo \(V_{CE} = -5\,\text{V}\). ¿Dónde está el error?

<details>
<summary>Ver el error y la corrección</summary>

Con una sola fuente positiva, \(V_{CE}\) no puede ser negativa. El resultado avisa que el transistor está **saturado**: \(V_{CE}\approx0.2\) V, y la corriente la fija la resistencia, \(I_C = \frac{V_{CC}-0.2}{R_C}\), no \(\beta\).

</details>

## Taller 7: Por qué no se diseña con β

> **Qué vas a resolver:** dos formas de polarizar el mismo transistor. La primera funciona en el papel y falla en la mesa; la segunda aguanta que cambies el transistor.

### Paso 1. Polarización simple

\(V_{CC}=12\) V, \(R_B=470\) kΩ, \(R_C=2.2\) kΩ, \(\beta=100\): \(I_B = \frac{11.3}{470\,\text{k}} = 24\ \mu\text{A}\); \(I_C = 2.4\) mA; \(V_{CE} = 12-5.3 = 6.7\) V. Perfecto, en el centro.

Ahora cambia el transistor por otro del mismo modelo con \(\beta=250\): \(I_C = 6\) mA pediría una caída de 13.2 V. Imposible: queda **saturado**.

### Paso 2. Con divisor y resistencia de emisor

\(R_1=47\) kΩ, \(R_2=10\) kΩ, \(R_C=2.2\) kΩ, \(R_E=680\ \Omega\).

- \(V_{th} = 12\cdot\frac{10}{57} = 2.105\) V; \(R_{th} = 8.25\) kΩ
- \(I_B = \frac{2.105-0.7}{8.25+101\cdot0.68} = \frac{1.405}{76.93\,\text{k}} = 18.3\ \mu\text{A}\)
- \(I_C = 1.83\) mA; \(V_{CE} = 12-1.83\cdot2.2-1.845\cdot0.68 = 6.73\) V

Con \(\beta=250\): \(I_C = 1.96\) mA. Cambió 7 %, no 150 %. Si \(I_C\) quiere subir, sube la tensión del emisor, y eso cierra un poco la base: es realimentación negativa.

### Paso 3. Compruébalo

`taller7.py`

```python
import numpy as np
import matplotlib.pyplot as plt

Vcc, RC = 12, 2200
def punto(Vb, Rb, RE, beta):
    Ib = (Vb - 0.7) / (Rb + (beta + 1) * RE)
    Ic = beta * Ib
    Vce = Vcc - Ic * RC - (Ic + Ib) * RE
    if Vce < 0.2:                                    # saturado: β ya no manda
        Ic, Vce = (Vcc - 0.2) / (RC + RE), 0.2
    return Ic * 1000, Vce

b = np.arange(50, 301, 10)
for nombre, datos in (("simple", (12, 470e3, 0)), ("con divisor y RE", (12 * 10 / 57, 47e3 * 10e3 / 57e3, 680))):
    for beta in (100, 250):
        Ic, Vce = punto(*datos, beta)
        print(f"{nombre:>16}, β = {beta}: Ic = {Ic:.2f} mA   Vce = {Vce:.2f} V", "(saturado)" if Vce <= 0.2 else "")
    plt.plot(b, [punto(*datos, x)[1] for x in b], label=nombre)
plt.xlabel("β del transistor")
plt.ylabel("Vce (V)")
plt.legend()
plt.savefig("m7-beta.png")
```

```bash
python3 taller7.py
```

```salida
          simple, β = 100: Ic = 2.40 mA   Vce = 6.71 V 
          simple, β = 250: Ic = 5.36 mA   Vce = 0.20 V (saturado)
con divisor y RE, β = 100: Ic = 1.83 mA   Vce = 6.73 V 
con divisor y RE, β = 250: Ic = 1.96 mA   Vce = 6.34 V
```

![La polarización simple cambia por completo con β; la del divisor casi no se mueve](./figures/m7-beta.png)

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(V_{CE} = -1.2\) V | Usaste \(\beta I_B\) en saturación | No puede ser negativa: fija 0.2 V y recalcula \(I_C\). |
| \(I_B = 158\ \mu\text{A}\) en el segundo | Olvidaste el \((\beta+1)\) | \(R_E\) se ve desde la base multiplicada por \(\beta+1\). |
| \(V_B = 2.1\) V medidos no coinciden | El divisor es muy débil | \(R_{th}\) debe ser bastante menor que \((\beta+1)R_E\). |

## Resumen de fórmulas

| Fórmula | Significado | Dónde se dedujo |
|---|---|---|
| \(I_C = \beta I_B,\; V_{CE} = V_{CC} - I_C R_C - I_E R_E\) | Punto Q en región activa | Tema 1 |
| \(I_{C,\text{sat}} = \frac{V_{CC} - 0.2}{R_C + R_E}\) | Límite de saturación en recta de carga | Tema 1 |
| \(V_{\text{th}} = V_{CC}\frac{R_2}{R_1+R_2},\; R_{\text{th}} = R_1 \parallel R_2\) | Equivalente Thévenin en divisor de base | Tema 2 |
| \(V_{BE,\text{tot}} \approx 1.4\,\text{V},\; \beta_{\text{tot}} \approx \beta_1\beta_2\) | Par Darlington | Tema 2 |

## Bibliografía
- Boylestad, R. *Electrónica: teoría de circuitos y dispositivos electrónicos*, Pearson, Cap. 4.

## Autoevaluación interactiva

```practica
id: e1m7-ic
pregunta: Transistor BJT con \(\beta=100\) e \(I_B=20\ \mu\text{A}\). Corriente de colector \(I_C=\beta I_B\)?
respuesta: 2
unidad: mA
pista: \(I_C=\beta I_B\).
solucion: \(100\cdot20\ \mu\text{A}=2\ \text{mA}\).
paso: \(100\cdot20\ \mu\text{A}=2\ \text{mA}\).
```

```practica
id: e1m7-activa
pregunta: Para que un BJT NPN esté en zona activa…
opciones:
- [x] la unión base-emisor en directa y base-colector en inversa
- ambas uniones en inversa
- ambas en directa
- sin corriente de base
pista: Activa = BE directa, BC inversa.
solucion: BE en directa (~0,7 V) y BC en inversa amplifica.
paso: BE en directa (~0,7 V) y BC en inversa amplifica.
paso: Verifica unidades y consistencia del resultado.
```
