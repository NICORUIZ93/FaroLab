# Módulo 9: Proyecto integrador: etapa Buck regulada y puente inversor

**Objetivo:** Integrar el dimensionamiento eléctrico, magnético y térmico de un sistema completo formado por una etapa DC-DC Buck regulada seguida de un puente inversor SPWM monofásico, verificando rizados, pérdidas de semiconductores y disipación térmica.

---

**Vienes de:** [Módulo 8: Inversores monofásicos y trifásicos (SPWM y SVPWM)](/curso/electronica-potencia/8).

### Tema 1: Arquitectura del proyecto integrador · Experto · 30 min

Un sistema portátil de conversión de energía parte de una batería de \(48\ \text{V}\), regula un bus intermedio estable de \(24\ \text{V}\) mediante un **Buck síncrono** y alimenta una carga AC mediante un **inversor puente H SPWM**:

```mermaid
flowchart LR
    BAT["Batería 48 V DC"] --> BUCK["Buck Síncrono (24 V DC)"]
    BUCK --> BUS["Bus DC + C_bus"]
    BUS --> INV["Puente H SPWM"]
    INV --> CARGA["Carga AC 12 Vrms, 50 Hz"]
```

La secuencia de ingeniería exige: (1) fijar el presupuesto de potencia de salida hacia atrás (de la carga a la batería), (2) dimensionar \(L\) y \(C\) del Buck, (3) calcular pérdidas y verificar \(T_J \le 125^\circ\text{C}\), y (4) verificar el índice de modulación \(m_a\) y el rizado de \(2 f_1\) en el bus DC.

---

### Tema 2: Ejemplo resuelto (Prototipo de 60 W) · Experto · 25 min

Se diseña un prototipo preliminar con batería \(V_i = 48\ \text{V}\), bus regulado \(V_{\text{bus}} = 24\ \text{V}\), carga AC de \(P_{\text{ac}} = 60\ \text{W}\) a \(V_{1,\text{rms}} = 12\ \text{V}\) (\(50\ \text{Hz}\)) e inversor con eficiencia \(\eta_{\text{inv}} = 95\%\). El Buck conmuta a \(f_s = 100\ \text{kHz}\) con \(\Delta I_L = 0{,}80\ \text{A}\) y usa \(C = 100\ \mu\text{F}\) (\(\text{ESR} = 15\ \text{m}\Omega\)). Calcula \(P_{\text{bus}}\), \(I_{\text{bus}}\), \(D\), \(L\), el rizado de tensión del Buck y \(m_a\) del inversor.

**Solución paso a paso:**
1. **Presupuesto de potencia y corriente del bus:**
   $$P_{\text{bus}} = \frac{P_{\text{ac}}}{\eta_{\text{inv}}} = \frac{60}{0{,}95} \approx 63{,}16\ \text{W}, \qquad I_{\text{bus}} = \frac{63{,}16}{24} \approx 2{,}632\ \text{A}$$
2. **Dimensionamiento del Buck:**
   $$D = \frac{V_{\text{bus}}}{V_i} = \frac{24}{48} = 0{,}50, \qquad L = \frac{(48 - 24) \times 0{,}50}{0{,}80 \times 100\times 10^3} = 150{,}0\ \mu\text{H}$$
   $$\Delta V_{o,C} = \frac{0{,}80}{8 \times 100\times 10^{-6} \times 100\times 10^3} = 10{,}0\ \text{mV}, \qquad \Delta V_{o,\text{ESR}} = 0{,}80 \times 0{,}015 = 12{,}0\ \text{mV}$$
3. **Índice de modulación del inversor:**
   $$m_a = \frac{V_{1,\text{rms}}\sqrt{2}}{V_{\text{bus}}} = \frac{12\sqrt{2}}{24} = \frac{1}{\sqrt{2}} \approx 0{,}7071$$

**Comprobación física:** El Buck opera en CCM (\(I_{\text{bus}} = 2{,}632\ \text{A} > \Delta I_L / 2 = 0{,}40\ \text{A}\)) y el inversor tiene un margen lineal del \(29{,}3\%\) respecto a \(m_a = 1\).

---

#### Práctica guiada (predice antes de desplegar)

En un puente inversor monofásico la potencia entregada a una carga resistiva es \(p_{\text{ac}}(t) = P_{\text{ac}}(1 - \cos(2\omega_1 t))\). ¿Qué componente aparece en la corriente del bus DC que no existía en una carga DC pura?

<details>
<summary>Comprobar predicción</summary>

Aparece una componente pulsante de **doble frecuencia de red** (\(2 f_1 = 100\ \text{Hz}\)) de amplitud igual a \(P_{\text{ac}}\). Si \(C_{\text{bus}}\) es pequeño o el lazo del Buck es lento, esa pulsación provoca un rizado de \(100\ \text{Hz}\) en \(V_{\text{bus}}\) que distorsiona la salida del inversor.

</details>

---

#### Detecta el error

En el proyecto integrador, un estudiante ajusta el ancho de banda del Buck a \(50\ \text{Hz}\) para «filtrar mejor» el ruido, pero al conectar el inversor de \(50\ \text{Hz}\) (\(2 f_1 = 100\ \text{Hz}\)) el bus cae varios voltios en cada semiciclo. ¿Qué falló?

Un lazo de \(50\ \text{Hz}\) no responde a la perturbación de \(100\ \text{Hz}\), dejando toda la energía pulsante sobre \(C_{\text{bus}}\). O bien se aumenta \(C_{\text{bus}}\) (desacoplo pasivo de \(100\ \text{Hz}\)), o se diseña el lazo del Buck con ancho de banda alto (\(f_c \approx 5\text{–}10\ \text{kHz}\)) si la batería puede absorber la corriente pulsante.

---

### Tema 3: Ejercicios del Proyecto Integrador (sistema de 240 W) · Experto · 40 min

#### Ejercicio 1 (Nivel 1 · Etapa Buck de 240 W)
Escala el proyecto para un bus de \(V_{\text{bus}} = 24\ \text{V}\), \(P_{\text{bus}} = 240\ \text{W}\) (\(I_{\text{bus}} = 10{,}0\ \text{A}\)) desde \(V_i = 48\ \text{V}\) a \(f_s = 100\ \text{kHz}\). Se especifica \(\Delta I_L = 2{,}0\ \text{A}\) y \(\Delta V_{o,C} \le 25\ \text{mV}\). Calcula \(D\), \(L\) y \(C_{\min}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Ciclo útil e inductancia:**
   $$D = \frac{24}{48} = 0{,}50, \qquad L = \frac{(48 - 24) \times 0{,}50}{2{,}0 \times 100\times 10^3} = \frac{12}{200\,000} = 60{,}0\ \mu\text{H}$$
2. **Capacitancia mínima:**
   $$C_{\min} = \frac{\Delta I_L}{8 \, \Delta V_{o,C} \, f_s} = \frac{2{,}0}{8 \times 0{,}025 \times 100\times 10^3} = 100{,}0\ \mu\text{F}$$
3. **Comprobación física:** \(I_{L,\min} = 10{,}0 - 1{,}0 = 9{,}0\ \text{A} > 0\), operando holgadamente en CCM.

</details>

#### Ejercicio 2 (Nivel 2 · Pérdidas y verificación térmica del Buck)
Para el Buck del Ejercicio 1 (\(I_{\text{bus}} = 10\ \text{A}\), \(D = 0{,}50\), \(V_i = 48\ \text{V}\), \(f_s = 100\ \text{kHz}\)), el MOSFET alto tiene \(R_{DS(\text{on})} = 25\ \text{m}\Omega\) y \(t_{\text{on,sw}} + t_{\text{off,sw}} = 40\ \text{ns}\); el MOSFET síncrono bajo tiene \(R_{DS(\text{on})} = 20\ \text{m}\Omega\) (ZVS). Ambos comparten un disipador común con \(T_A = 40^\circ\text{C}\), \(T_{J,\max} = 125^\circ\text{C}\) y \(R_{\theta JC} + R_{\theta CS} = 1{,}5^\circ\text{C/W}\) por dispositivo. Calcula \(P_{\text{HS}}\), \(P_{\text{LS}}\), \(P_{\text{total}}\) y \(R_{\theta SA,\max}\) del disipador.

<details>
<summary>Ver solución paso a paso</summary>

1. **Pérdidas en ambos MOSFETs:**
   $$P_{\text{cond,HS}} = D \cdot I_{\text{bus}}^2 \cdot R_{DS(\text{on}),\text{HS}} = 0{,}50 \times 10^2 \times 0{,}025 = 1{,}25\ \text{W}$$
   $$P_{\text{sw,HS}} = \frac{1}{2} V_i I_{\text{bus}} (t_{\text{on,sw}} + t_{\text{off,sw}}) f_s = 0{,}5 \times 48 \times 10 \times 40\times 10^{-9} \times 100\times 10^3 = 0{,}96\ \text{W}$$
   $$P_{\text{HS}} = 1{,}25 + 0{,}96 = 2{,}21\ \text{W}$$
   $$P_{\text{LS}} = (1 - D) \cdot I_{\text{bus}}^2 \cdot R_{DS(\text{on}),\text{LS}} = 0{,}50 \times 10^2 \times 0{,}020 = 1{,}00\ \text{W}$$
   $$P_{\text{total}} = 2{,}21 + 1{,}00 = 3{,}21\ \text{W}$$
2. **Disipador máximo para el dispositivo más caliente (HS):**
   $$T_{S,\max} = T_{J,\max} - P_{\text{HS}}(R_{\theta JC} + R_{\theta CS}) = 125 - 2{,}21(1{,}5) = 121{,}685^\circ\text{C}$$
   $$R_{\theta SA,\max} = \frac{T_{S,\max} - T_A}{P_{\text{total}}} = \frac{121{,}685 - 40}{3{,}21} \approx 25{,}45^\circ\text{C/W}$$
3. **Comprobación física:** La eficiencia de los MOSFETs es \(240 / (240 + 3{,}21) = 98{,}68\%\); cualquier disipador compacto (\(\sim 10\text{–}15^\circ\text{C/W}\)) mantiene \(T_J\) muy por debajo de \(125^\circ\text{C}\).

</details>

#### Ejercicio 3 (Nivel 3 · Etapa inversora y rizado de \(2 f_1\) en el bus)
El bus de \(24\ \text{V}\) alimenta el puente H SPWM entregando \(P_{\text{ac}} = 200\ \text{W}\) a una carga resistiva con \(V_{1,\text{rms}} = 12\ \text{V}\) a \(f_1 = 50\ \text{Hz}\). Calcula: (a) \(m_a\), (b) \(I_{\text{ac,rms}}\) y \(R_{\text{carga}}\), y (c) el rizado pico a pico de \(100\ \text{Hz}\) en el bus \(\Delta V_{\text{bus,pp}} \approx \dfrac{P_{\text{ac}}}{2 \pi f_1 C_{\text{bus}} V_{\text{bus}}}\) si \(C_{\text{bus}} = 4700\ \mu\text{F}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Modulación y carga AC:**
   $$m_a = \frac{12\sqrt{2}}{24} \approx 0{,}7071$$
   $$I_{\text{ac,rms}} = \frac{P_{\text{ac}}}{V_{1,\text{rms}}} = \frac{200}{12} \approx 16{,}67\ \text{A}, \qquad R_{\text{carga}} = \frac{12^2}{200} = 0{,}72\ \Omega$$
2. **Rizado de \(100\ \text{Hz}\) en el bus DC:**
   $$\Delta V_{\text{bus,pp}} \approx \frac{200}{2\pi (50) (4700\times 10^{-6}) (24)} = \frac{200}{35{,}437} \approx 5{,}64\ \text{V}$$
3. **Comprobación física:** Un rizado de \(5{,}64\ \text{V}\) (\(23{,}5\%\) de \(24\ \text{V}\)) bajaría el mínimo del bus a \(21{,}18\ \text{V} > 16{,}97\ \text{V}\) (pico de \(12\ \text{V}_{\text{rms}}\)), por lo que aún no sobremodula, pero conviene duplicar \(C_{\text{bus}}\) a \(10\,000\ \mu\text{F}\) para mantener el rizado debajo de \(3\ \text{V}\).

</details>

---

## 6. Resumen de fórmulas del curso

- **Dispositivos y térmica:** \(P_{\text{cond}} = I_{\text{rms}}^2 R_{DS(\text{on})}\), \(T_J - T_A = P_D R_{\theta JA}\)
- **DC-DC (CCM):** \(V_{o,\text{Buck}} = D V_i\), \(V_{o,\text{Boost}} = \dfrac{V_i}{1-D}\), \(V_{o,\text{Flyback}} = V_i \dfrac{D}{n(1-D)}\)
- **Inversores:** \(V_{1,\text{rms,1}\phi} = \dfrac{m_a V_{DC}}{\sqrt{2}}\), \(V_{LL,1,\text{rms,SVPWM}} = \dfrac{m_{sv} V_{DC}}{\sqrt{2}}\)

## 7. Bibliografía

- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer.
- **Hart, D. W.** *Power Electronics*, McGraw-Hill.
- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: ep9-buck-proyecto
pregunta: En el proyecto, la etapa Buck regulada debe mantener su salida fija aunque varíe la carga. ¿Qué lo logra?
opciones:
- Un valor fijo de D
- [x] Un lazo de realimentación que ajusta D según el voltaje de salida medido
- Un disipador más grande
- Un transformador
pista: Regular = corregir con realimentación.
paso: Con D fijo, la salida varía al cambiar la carga.
paso: El lazo mide la salida y ajusta D para mantenerla en el valor deseado.
```

```practica
id: ep9-inversor-proyecto
pregunta: Para que el puente inversor entregue una senoidal de buena calidad a la salida, se combina SPWM con...
opciones:
- Nada más
- [x] Un filtro LC que suaviza la conmutación de alta frecuencia
- Un rectificador
- Un segundo inversor
pista: Hay que quitar la portadora de alta frecuencia.
paso: SPWM deja una señal conmutada de alta frecuencia.
paso: Un filtro LC la suaviza hasta la senoidal deseada.
```
