# Módulo 2: Cálculo térmico, disipadores y circuitos de disparo (Gate Drivers)

**Objetivo:** Dimensionar la red de resistencias térmicas (\(R_{\theta JC}, R_{\theta CS}, R_{\theta SA}\)), calcular el capacitor de *bootstrap* para el lado alto y determinar el tiempo muerto (*dead-time*) óptimo en puentes conmutados.

---

**Vienes de:** [Módulo 1: Semiconductores de potencia: Diodos rápidos, MOSFET, IGBT y SiC/GaN](/curso/electronica-potencia/1).

**Sigues con:** [Módulo 3: Rectificadores no controlados y controlados (Tiristores/SCR)](/curso/electronica-potencia/3).

### Antes de empezar: el problema en palabras y los símbolos

El calor sale del chip como el agua por tubos en serie. Cada tubo delgado hace subir la presión. Aquí la «presión» es la temperatura y los tubos son: del chip a la cápsula, de la cápsula al disipador y del disipador al aire. Se suma igual que resistencias.

| Símbolo | Qué es |
|---|---|
| \(R_\theta\) | Resistencia térmica: grados que sube por cada vatio (°C/W) |
| \(T_J\) | Temperatura del chip; la que lo mata |
| \(T_A\) | Temperatura del aire **dentro** de la caja |
| *Dead-time* | Pausa entre apagar un interruptor y encender su pareja |

### Tema 1: Marco teórico y modelo térmico · Aplicación · 30 min

#### Explicación

El límite real de corriente de un semiconductor de potencia no suele ser eléctrico, sino la **temperatura máxima de unión** (\(T_{J,\max}\), típicamente \(150^\circ\text{C}\) o \(175^\circ\text{C}\); en diseño conservador se limita a \(T_J \le 125^\circ\text{C}\)). En estado estacionario, el flujo de calor \(P_D\) (en vatios) desde la unión hasta el ambiente es análogo a la ley de Ohm:

```mermaid
flowchart LR
    TJ["TJ (Unión)"] -->|"R_theta_JC"| TC["TC (Cápsula)"]
    TC -->|"R_theta_CS"| TS["TS (Disipador)"]
    TS -->|"R_theta_SA"| TA["TA (Ambiente)"]
```

$$T_J - T_A = P_D \cdot \left(R_{\theta JC} + R_{\theta CS} + R_{\theta SA}\right) = P_D \cdot R_{\theta JA}$$

- \(R_{\theta JC}\): unión a cápsula (fija por el encapsulado, p. ej. TO-247).
- \(R_{\theta CS}\): cápsula a disipador (pasta térmica o pad aislante).
- \(R_{\theta SA}\): disipador a ambiente (la única que seleccionamos al elegir el disipador).

**1.1 Circuitos de disparo (Gate Drivers)**

- **Potencia del driver:** Cargar y descargar la carga total de compuerta \(Q_g\) entre \(0\) y \(V_{GG}\) (o \(V_{GG}^-\) a \(V_{GG}^+\)) a frecuencia \(f_s\) consume:
  $$I_{\text{drv}} = Q_g \cdot f_s, \qquad P_{\text{drv}} = Q_g \cdot \Delta V_{GS} \cdot f_s$$
- **Corriente pico de compuerta:** Durante la meseta de Miller (\(V_{GS(\text{pl})}\)), la corriente de compuerta controla la velocidad \(dv_{DS}/dt\):
  $$I_{g,\text{on}} = \frac{V_{GG}^+ - V_{GS(\text{pl})}}{R_{\text{drv,src}} + R_{g(\text{ext})} + R_{g(\text{int})}}, \qquad I_{g,\text{off}} = \frac{V_{GS(\text{pl})} - V_{GG}^-}{R_{\text{drv,sink}} + R_{g(\text{ext})} + R_{g(\text{int})}}$$
- **Bootstrap (lado alto):** Cuando el interruptor inferior conduce, \(C_{\text{boot}}\) se carga a \(V_{CC} - V_{D,\text{boot}}\).

Durante el encendido del interruptor superior (\(t_{\text{on},\max} = D_{\max}/f_s\)), \(C_{\text{boot}}\) alimenta \(Q_g\) y la corriente quiescente \(I_{qbs}\) sin caer por debajo del umbral UVLO (\(V_{GS,\min}\)):
  $$C_{\text{boot},\min} = \frac{Q_g + I_{qbs} \cdot t_{\text{on},\max}}{V_{CC} - V_{D,\text{boot}} - V_{GS,\min}}$$

- **Tiempo muerto (*dead-time*):** Retardo entre el apagado de un interruptor de una rama y el encendido del complementario para evitar cortocircuito de barra (*shoot-through*):
  $$t_{\text{dead}} \ge 1{,}5 \cdot \left(t_{d(\text{off})} + t_f - t_{d(\text{on})}\right) \quad \text{(o criterio conservador } 1{,}5\,(t_{d(\text{off})} + t_f)\text{)}$$
  Durante \(t_{\text{dead}}\), la corriente inductiva circula por el diodo de cuerpo del MOSFET, generando una pérdida \(P_{\text{dt}} = 2 \cdot V_{SD} \cdot I_L \cdot t_{\text{dead}} \cdot f_s\).

#### Ejemplos

---

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Marco teórico y modelo térmico»:** revisa signos, unidades y cada paso algebraico.

### Tema 2: Ejemplo resuelto · Aplicación · 25 min

#### Explicación

Un MOSFET en encapsulado TO-247 disipa \(P_D = 24\ \text{W}\) en un gabinete con \(T_A = 45^\circ\text{C}\). Sus datos térmicos son \(R_{\theta JC} = 0{,}8^\circ\text{C/W}\) y se monta con un aislador térmico de \(R_{\theta CS} = 0{,}5^\circ\text{C/W}\). Si el límite de diseño es \(T_J \le 125^\circ\text{C}\), calcula: (a) la resistencia térmica máxima \(R_{\theta SA,\max}\) del disipador, y (b) las temperaturas \(T_S\), \(T_C\) y \(T_J\) si eliges un disipador comercial de \(R_{\theta SA} = 1{,}8^\circ\text{C/W}\).

**Solución paso a paso:**

1. **Resistencia térmica total máxima unión-ambiente:**
   $$R_{\theta JA,\max} = \frac{T_{J,\text{diseño}} - T_A}{P_D} = \frac{125 - 45}{24} = 3{,}333^\circ\text{C/W}$$
2. **Resistencia máxima del disipador:**
   $$R_{\theta SA,\max} = R_{\theta JA,\max} - R_{\theta JC} - R_{\theta CS} = 3{,}333 - 0{,}8 - 0{,}5 = 2{,}033^\circ\text{C/W}$$
3.

**Verificación con el disipador elegido (\(R_{\theta SA} = 1{,}8^\circ\text{C/W}\)):**

   $$T_S = T_A + P_D R_{\theta SA} = 45 + 24(1{,}8) = 88{,}2^\circ\text{C}$$
   $$T_C = T_S + P_D R_{\theta CS} = 88{,}2 + 24(0{,}5) = 100{,}2^\circ\text{C}$$
   $$T_J = T_C + P_D R_{\theta JC} = 100{,}2 + 24(0{,}8) = 119{,}4^\circ\text{C}$$

**Comprobación física:** \(T_J = 119{,}4^\circ\text{C} < 125^\circ\text{C}\) (margen de \(5{,}6^\circ\text{C}\) respecto al objetivo de diseño y \(30{,}6^\circ\text{C}\) bajo \(150^\circ\text{C}\)). Además \(T_A < T_S < T_C < T_J\), consistente con el flujo de calor hacia el ambiente.

---

**Práctica guiada (predice antes de desplegar)**

Si en el ejemplo anterior olvidas colocar pasta térmica entre cápsula y disipador y \(R_{\theta CS}\) sube de \(0{,}5^\circ\text{C/W}\) a \(2{,}5^\circ\text{C/W}\), ¿supera \(T_J\) los \(150^\circ\text{C}\)?

<details>
<summary>Comprobar predicción</summary>

Sí: \(\Delta T_{CS}\) aumenta en \(24 \times (2{,}5 - 0{,}5) = 48^\circ\text{C}\), elevando \(T_J\) de \(119{,}4^\circ\text{C}\) a \(167{,}4^\circ\text{C} > 150^\circ\text{C}\), destruyendo el MOSFET aunque el disipador sea suficientemente grande.

</details>

---

**Detecta el error**

Un diseñador conecta un MOSFET de lado alto con un driver *bootstrap* a \(100\%\) de ciclo útil (\(D = 1{,}0\)) para mantener una carga DC encendida continuamente. A los pocos milisegundos, el MOSFET se quema por entrar en zona lineal. ¿Por qué ocurrió?

Porque el capacitor de *bootstrap* solo se recarga cuando el interruptor de lado bajo conduce (o el nodo de fase \(V_S\) baja a \(0\ \text{V}\)). Con \(D = 1{,}0\), \(C_{\text{boot}}\) se descarga lentamente por \(I_{qbs}\), \(V_{GS}\) cae por debajo de la meseta, el MOSFET entra en zona lineal con alta \(V_{DS}\) e \(I_D\) y se destruye térmicamente (o se dispara el UVLO si el driver lo incluye). Para \(D = 100\%\) se requiere bomba de carga (*charge pump*) o fuente aislada.

#### Ejemplos

---

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejemplo resuelto»:** revisa signos, unidades y cada paso algebraico.

## Taller 2: El disipador que alcanzaba y no alcanzaba

> **Qué vas a resolver:** un MOSFET disipa 15 W a 25 °C de chip. Eliges el disipador, y descubres que al calentarse disipa **más**.

### Paso 1. La primera cuenta

Aire a 40 °C, límite de diseño 125 °C, \(R_{\theta JC}+R_{\theta CS} = 1{,}2\) °C/W:

\[
R_{\theta SA} \le \frac{125-40}{15}-1{,}2 = 4{,}47\ \text{°C/W}
\]

Un disipador de 4 °C/W parece suficiente: \(T_J = 40+15\cdot5{,}2 = 118\) °C.

### Paso 2. Lo que falta

De esos 15 W, 10 son de conducción, y \(R_{DS(on)}\) **sube con la temperatura**: cerca de 0,6 % por grado. A 118 °C es \(1+0{,}006\cdot93 = 1{,}56\) veces mayor. La conducción pasa de 10 a 15,6 W, y eso calienta más.

### Paso 3. Repetir hasta que se estabilice

\(P = 5+10[1+0{,}006(T_J-25)]\) y \(T_J = 40+5{,}2P\). Sustituyendo una en otra:

\[
T_J = 40+5{,}2(13{,}5+0{,}06T_J) \;\Rightarrow\; T_J(1-0{,}312) = 110{,}2 \;\Rightarrow\; T_J = 160\ \text{°C}
\]

Se pasó. Con 2 °C/W: \(T_J(1-0{,}192) = 83{,}2\), y \(T_J = 103\) °C. Ese sí.

### Paso 4. Compruébalo

`taller2.py`

```python
import numpy as np
import matplotlib.pyplot as plt

calor = lambda T: 5 + 10 * (1 + 0.006 * (T - 25))
for Rsa in (4.0, 2.0, 11.0):
    T, hist = 40.0, []
    for _ in range(40):
        T = 40 + (1.2 + Rsa) * calor(T)              # cada vuelta: más calor, más temperatura
        hist.append(T)
        if T > 400:
            break
    print(f"disipador de {Rsa} °C/W: ", f"se estabiliza en {T:.0f} °C con {calor(T):.1f} W" if T < 400 else "se dispara: no hay equilibrio")
    if Rsa < 10:
        plt.plot(hist[:12], "o-", label=f"{Rsa} °C/W")
plt.axhline(125, color="#dc2626", ls=":", label="límite de diseño")
plt.xlabel("vuelta de cálculo")
plt.ylabel("temperatura del chip (°C)")
plt.legend()
plt.savefig("m2-termico.png")
```

```bash
python3 taller2.py
```

```salida
disipador de 4.0 °C/W:  se estabiliza en 160 °C con 23.1 W
disipador de 2.0 °C/W:  se estabiliza en 103 °C con 19.7 W
disipador de 11.0 °C/W:  se dispara: no hay equilibrio
```

![Con 4 grados por vatio el chip pasa de 125 °C; con 2 se queda en 103](./figures/m2-termico.png)

La tercera línea de la salida es el embalamiento térmico: si \(R_\theta\) es demasiado grande, no existe temperatura de equilibrio y el transistor se destruye.

### Si algo falla

| Te dio | Qué pasó | Cómo se arregla |
|---|---|---|
| \(R_{\theta SA} = 5{,}67\) | Olvidaste restar 1,2 | El disipador es solo **una** de las tres resistencias. |
| En la mesa funciona y en la caja se quema | Usaste 25 °C de ambiente | \(T_A\) es el aire dentro de la caja cerrada. |
| Con dos MOSFET en un disipador calculas uno | Cada uno aporta su calor | Por el disipador pasa la **suma** de los dos. |

### Tema 3: Ejercicios propuestos · Aplicación · 40 min

#### Explicación

**Ejercicio 1 (Nivel 1 · Consumo de un Gate Driver)**

Un MOSFET con carga total de compuerta \(Q_g = 65\ \text{nC}\) (medida a \(V_{GS} = 12\ \text{V}\)) conmuta a \(f_s = 100\ \text{kHz}\) con un driver de \(0\text{ V}\) a \(12\ \text{V}\). Calcula la corriente media que debe suministrar el regulador del driver \(I_{\text{drv}}\) y la potencia total \(P_{\text{drv}}\) disipada en el lazo de compuerta.

<details>
<summary>Ver solución paso a paso</summary>

1. **Corriente media del driver:**
   $$I_{\text{drv}} = Q_g \cdot f_s = 65\times 10^{-9} \times 100\times 10^3 = 6{,}5\times 10^{-3}\ \text{A} = 6{,}5\ \text{mA}$$
2. **Potencia disipada en el circuito de compuerta:**
   $$P_{\text{drv}} = Q_g \cdot V_{GS} \cdot f_s = 65\times 10^{-9} \times 12 \times 100\times 10^3 = 0{,}078\ \text{W} = 78\ \text{mW}$$
3. **Comprobación física:** \(P_{\text{drv}} = I_{\text{drv}} \cdot V_{GS} = 6{,}5\ \text{mA} \times 12\ \text{V} = 78\ \text{mW}\). Nótese que esta potencia se reparte entre el driver y \(R_g\) independientemente del valor de \(R_g\).

</details>

**Ejercicio 2 (Nivel 2 · Dimensionado del capacitor de bootstrap)**

Un medio puente con driver de lado alto opera con \(V_{CC} = 15\ \text{V}\), diodo bootstrap con \(V_{D,\text{boot}} = 0{,}8\ \text{V}\) y umbral mínimo aceptable \(V_{GS,\min} = 10{,}5\ \text{V}\). El MOSFET tiene \(Q_g = 90\ \text{nC}\), la corriente quiescente del canal alto es \(I_{qbs} = 150\ \mu\text{A}\), \(f_s = 20\ \text{kHz}\) y el ciclo útil máximo es \(D_{\max} = 0{,}90\). Calcula la carga requerida por ciclo y \(C_{\text{boot},\min}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Tiempo máximo de conducción del lado alto:**
   $$t_{\text{on},\max} = \frac{D_{\max}}{f_s} = \frac{0{,}90}{20000} = 45\ \mu\text{s}$$
2. **Carga total consumida por ciclo:**
   $$Q_{\text{total}} = Q_g + I_{qbs} t_{\text{on},\max} = 90\ \text{nC} + (150\times 10^{-6}\ \text{A})(45\times 10^{-6}\ \text{s}) = 90 + 6{,}75 = 96{,}75\ \text{nC}$$
3. **Caída máxima permitida y capacitancia mínima:**
   $$\Delta V_{\text{boot},\max} = V_{CC} - V_{D,\text{boot}} - V_{GS,\min} = 15 - 0{,}8 - 10{,}5 = 3{,}7\ \text{V}$$
   $$C_{\text{boot},\min} = \frac{Q_{\text{total}}}{\Delta V_{\text{boot},\max}} = \frac{96{,}75\times 10^{-9}}{3{,}7} \approx 26{,}15\ \text{nF}$$
4. **Comprobación física:** En diseño real se multiplica por un factor de seguridad \(\ge 10\times\) para absorber la pérdida de capacitancia por polarización DC en cerámicos X7R, eligiendo \(C_{\text{boot}} = 270\ \text{nF}\) o \(470\ \text{nF}\).

</details>

**Ejercicio 3 (Nivel 3 · Resistencia de compuerta, tiempo muerto y pérdida en diodo de cuerpo)**

Un medio puente a \(V_{DC} = 400\ \text{V}\) y \(f_s = 50\ \text{kHz}\) conmuta \(I_L = 12\ \text{A}\). El MOSFET tiene \(t_{d(\text{off})} = 38\ \text{ns}\), \(t_f = 22\ \text{ns}\), \(t_{d(\text{on})} = 18\ \text{ns}\), \(R_{g(\text{int})} = 1{,}5\ \Omega\) y diodo de cuerpo con \(V_{SD} = 1{,}1\ \text{V}\).

Se usa \(R_{g(\text{ext})} = 4{,}7\ \Omega\) y un driver \(+15\ \text{V}/0\ \text{V}\) con \(R_{\text{drv,sink}} = 1{,}8\ \Omega\) y tensión de meseta \(V_{GS(\text{pl})} = 4{,}5\ \text{V}\). Calcula: (a) \(I_{g,\text{off}}\) en la meseta Miller, (b) \(t_{\text{dead}}\) usando el criterio conservador \(1{,}5\,(t_{d(\text{off})} + t_f)\), y (c) la pérdida en el diodo de cuerpo por tiempo muerto \(P_{\text{dt}}\).

<details>
<summary>Ver solución paso a paso</summary>

1. **Corriente de descarga en la meseta Miller:**
   $$R_{g,\text{total}} = R_{g(\text{int})} + R_{g(\text{ext})} + R_{\text{drv,sink}} = 1{,}5 + 4{,}7 + 1{,}8 = 8{,}0\ \Omega$$
   $$I_{g,\text{off}} = \frac{V_{GS(\text{pl})} - 0}{R_{g,\text{total}}} = \frac{4{,}5}{8{,}0} = 0{,}5625\ \text{A}$$
2. **Tiempo muerto conservador:**
   $$t_{\text{dead}} = 1{,}5 \cdot (38 + 22)\ \text{ns} = 1{,}5 \times 60\ \text{ns} = 90\ \text{ns}$$
3. **Pérdida en el diodo de cuerpo durante el tiempo muerto (2 transiciones por periodo):**
   $$P_{\text{dt}} = 2 \cdot V_{SD} \cdot I_L \cdot t_{\text{dead}} \cdot f_s = 2 \times 1{,}1 \times 12 \times 90\times 10^{-9} \times 50\times 10^3 = 0{,}1188\ \text{W}$$
4. **Comprobación física:** \(90\ \text{ns}\) supera ampliamente el tiempo real de apagado neto \((38 + 22 - 18 = 42\ \text{ns})\), garantizando cero *shoot-through* con una penalización térmica despreciable (\(0{,}12\ \text{W}\)).

</details>

#### Ejemplos

---

#### Comprueba que funciona

1. Repite el cálculo anterior cambiando un dato de entrada y comprueba que las unidades y el signo siguen siendo coherentes.
2. **Rompe y comprueba · 2 min:** invierte un signo o cambia el orden de un factor en el ejemplo y verifica cómo se altera el resultado final.

**Si no ves eso en «Ejercicios propuestos»:** revisa signos, unidades y cada paso algebraico.

## 6. Resumen de fórmulas

- Red térmica: \(T_J - T_A = P_D (R_{\theta JC} + R_{\theta CS} + R_{\theta SA})\)
- Potencia de driver: \(P_{\text{drv}} = Q_g \Delta V_{GS} f_s\)
- Capacitor de bootstrap: \(C_{\text{boot},\min} = \dfrac{Q_g + I_{qbs} t_{\text{on},\max}}{V_{CC} - V_{D,\text{boot}} - V_{GS,\min}}\)
- Pérdida por tiempo muerto: \(P_{\text{dt}} = 2 V_{SD} I_L t_{\text{dead}} f_s\)

## 7. Bibliografía

- **Rashid, M. H.** *Power Electronics: Circuits, Devices, and Applications*, 4.ª ed., Pearson (Cap. 17: *Thermal Design and Gate Drives*).
- **Hart, D. W.** *Power Electronics*, McGraw-Hill (Cap. 10: *Snubber Circuits and Thermal Considerations*).
- **Erickson, R. W. & Maksimović, D.** *Fundamentals of Power Electronics*, 3.ª ed., Springer (Cap. 4).

## Autoevaluación del capítulo

```practica
id: ep2-termica
pregunta: La resistencia térmica (°C/W) de un disipador indica...
opciones:
- Cuánta corriente aguanta
- [x] Cuántos °C sube la temperatura por cada vatio disipado (menor es mejor)
- Su peso
- Su voltaje
pista: Relaciona potencia disipada con subida de temperatura.
paso: Un dispositivo disipa potencia como calor.
paso: La resistencia térmica dice cuánto sube la temperatura por vatio; menor = mejor refrigeración.
```

```practica
id: ep2-gatedriver
pregunta: ¿Para qué sirve un gate driver (circuito de disparo)?
opciones:
- Para medir corriente
- [x] Para entregar la corriente y el voltaje que la puerta necesita para conmutar rápido y seguro
- Para rectificar
- Para almacenar energía
pista: El microcontrolador no puede excitar la puerta directamente.
paso: La puerta necesita cargar/descargar rápido con cierta corriente.
paso: El gate driver amplifica y aísla esa señal para conmutar bien.
```
