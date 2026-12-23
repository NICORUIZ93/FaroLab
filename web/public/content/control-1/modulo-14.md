# Módulo 14: Acciones básicas de control: P, I, D

Vas a deducir qué hace cada acción sobre el error, cuándo aparece el error estacionario y cómo sintonizar un PID con Ziegler-Nichols.

**Objetivo:** Diagnosticar el efecto individual de las acciones Proporcional (P), Integral (I) y Derivativa (D) sobre el error estacionario, la estabilidad y la respuesta transitoria.

#### Problema de apertura
Un controlador puramente proporcional deja un error permanente del \(8\%\) y si subes \(K_p\) el sistema empieza a oscilar violentamente. ¿Qué hace cada término del PID para eliminar el error sin perder amortiguamiento?

#### Marco teórico y modelo mental
El controlador PID combina tres acciones sobre el error \(e(t)\): la acción proporcional (P) acelera la respuesta pero deja error estacionario ante escalón; la acción integral (I) añade un polo en \(s=0\) para anular el error estacionario a costa de menor margen de fase; y la acción derivativa (D) aporta anticipación para reducir el sobreimpulso, aunque amplifica el ruido de alta frecuencia.

**Vienes de:** [Módulo 13: Lugar geométrico de las raíces](/curso/control-1/13).

**Sigues con:** [Módulo 15: Compensadores de adelanto y atraso](/curso/control-1/15).

### Tema 1: La idea: presente, pasado y tendencia

El controlador PID combina tres miradas sobre el error \(e(t)=r(t)-y(t)\):

\[
\begin{aligned}
u(t) &= K_p e(t)+K_i\int_0^t e(\tau)d\tau+K_d\frac{de(t)}{dt}
\end{aligned}
\]

En forma de función de transferencia:

\[
\begin{aligned}
C(s) &= K_p+\frac{K_i}{s}+K_d s = K_p\left(1+\frac{1}{T_i s}+T_d s\right)
\end{aligned}
\]

con \(T_i=K_p/K_i\) (tiempo integral) y \(T_d=K_d/K_p\) (tiempo derivativo).

- **P** mira el presente: corrige proporcional al error.
- **I** mira el pasado: acumula el error y lo elimina en régimen.
- **D** mira la tendencia: frena si el error cambia rápido.

### Tema 2: Error en estado estacionario

**Solo P.** Para una planta de continua \(G(0)=K_0\):

\[
\begin{aligned}
e_{ss} &= \frac{1}{1+K_pK_0}
\end{aligned}
\]

Nunca llega a cero con ganancia finita. Subir \(K_p\) reduce el error, pero acerca la inestabilidad.

**PI.** El integrador agrega un polo en \(s=0\) a lazo abierto: el sistema pasa a tipo 1. Ante escalón, \(K_p\to\infty\) y \(e_{ss}=0\).

\[
\begin{aligned}
e_{ss} &= \lim_{s\to0}\frac{s(1/s)}{1+C(s)G(s)} = 0 \quad (\text{si el lazo es estable})
\end{aligned}
\]

**Por qué la I elimina el error.** Si quedara un error constante, el integrador seguiría acumulando y la salida seguiría cambiando: no habría equilibrio. El único equilibrio posible es \(e=0\).

**D no cambia el error estacionario.** La derivada de un error constante es cero: en régimen, la acción D desaparece.

**Ejemplo resuelto.** \(G(s)=\dfrac{2}{s+1}\), \(C=K_p=4\).

\[
\begin{aligned}
e_{ss} &= \frac{1}{1+4(2)} = \frac{1}{9}=0.111
\end{aligned}
\]

Con \(K_p=9\), \(e_{ss}=1/19=0.0526\); con \(K_p=49\), \(0.0101\). Se reduce, no se anula.

![Efecto de subir \(K_p\): menos error y más sobrepico](/content/figures/control-1/efecto-kp.svg)

#### Ejercicio 1 (Nivel 1 · Básico)

¿Qué acción elimina el error ante escalón? ¿Por qué?

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** La integral. Agrega un polo en el origen (tipo 1) y acumula el error mientras sea distinto de cero. En régimen, el sistema solo se equilibra con \(e=0\).
- **Comprobación:** Por el Teorema del Valor Final, \(K_p=\lim_{s\to 0} C(s)G(s) = \infty\), luego \(e_{ss}=1/(1+K_p)=0\) si el lazo cerrado es estable. \(\checkmark\)

</details>

### Tema 3: Cada acción, con números

| Acción | Efecto en la respuesta | Ventaja | Riesgo |
|---|---|---|---|
| P | Más rápida al subir \(K_p\) | Simple, predecible | Deja error; más sobrepico |
| I | Elimina error; más lenta | Precisión en régimen | Oscilación e integrador windup |
| D | Adelanta, frena el sobrepico | Estabiliza y acelera | Amplifica ruido; sensible al muestreo |

**Ejemplo resuelto.** \(G(s)=\dfrac{1}{s(s+1)}\).

Con P, \(K_p=4\): lazo \(s^2+s+4\), \(\zeta=0.25\), \(M_p=44.4\%\). Ante escalón el error es 0 (tipo 1); ante rampa vale \(1/K_v=1\), el 100% de la pendiente. El P no cambia el tipo, así que no reduce ese error de rampa.

Con PI, \(C=K_p(1+1/(T_i s))\): el lazo pasa a tipo 2 y anula el error de rampa, pero agrega fase negativa y reduce el margen.

Con PD, \(C=K_p(1+T_d s)\): el cero en \(-1/T_d\) atrae el lugar hacia la izquierda y permite más \(K_p\) antes de oscilar.

### Tema 4: Sintonía de Ziegler-Nichols

**Método de ganancia crítica (lazo cerrado).** Se sube \(K_p\) con I y D en cero hasta que el sistema oscile sin decaer. Esa ganancia es \(K_u\) y el periodo, \(T_u\).

\[
\begin{aligned}
\text{PID: } K_p &= 0.6K_u, \qquad T_i=\frac{T_u}{2}, \qquad T_d=\frac{T_u}{8}
\end{aligned}
\]

En forma paralela:

\[
\begin{aligned}
K_i &= \frac{K_p}{T_i} = \frac{1.2K_u}{T_u}, \qquad K_d=K_pT_d=\frac{0.075K_uT_u}{1}
\end{aligned}
\]

**Método de la curva de reacción (lazo abierto).** Se aproxima la planta a \(G\approx\dfrac{K e^{-Ls}}{\tau s+1}\) y se leen \(K\), \(\tau\), \(L\):

\[
\begin{aligned}
\text{PID: } K_p &= \frac{1.2\tau}{KL}, \qquad T_i=2L, \qquad T_d=0.5L
\end{aligned}
\]

**Ejemplo resuelto.** Ensayo de ganancia crítica: \(K_u=8\), \(T_u=2\,\text{s}\).

\[
\begin{aligned}
K_p &= 0.6(8)=4.8, \qquad T_i=1\,\text{s}, \qquad T_d=0.25\,\text{s} \\
K_i &= \frac{4.8}{1}=4.8, \qquad K_d=4.8(0.25)=1.2
\end{aligned}
\]

**Advertencia.** Ziegler-Nichols da una sintonía agresiva, con sobrepico típico del 25–50%. Es un punto de partida, no un diseño final.

#### Ejercicio 2 (Nivel 1 · Básico)

Con \(K_u=10\), \(T_u=4\,\text{s}\), calcula los parámetros PID de Ziegler-Nichols.

<details>
<summary>Ver solución paso a paso</summary>

- **Desarrollo paso a paso:** \[
\begin{aligned}
K_p &= 6, \qquad T_i=2\,\text{s}, \qquad T_d=0.5\,\text{s} \\
K_i &= 3, \qquad K_d=3
\end{aligned}
\]
- **Comprobación:** \(K_p=0.6(10)=6\), \(T_i=4/2=2\,\text{s}\), \(T_d=4/8=0.5\,\text{s}\), y \(K_i=K_p/T_i=3\), \(K_d=K_p T_d=3\). \(\checkmark\)

</details>

#### Ejercicio 3 (Nivel 2 · Aplicación)

Una planta tiene \(K=2\), \(\tau=6\,\text{s}\), \(L=1.5\,\text{s}\). Calcula el PID por curva de reacción.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Reglas de sintonía de Ziegler-Nichols en lazo abierto (curva de reacción) para una planta aproximada como \(G(s)\approx\frac{Ke^{-Ls}}{\tau s+1}\).
- **Desarrollo paso a paso:**
\[
\begin{aligned}
K_p &= \frac{1.2(6)}{2(1.5)} = \frac{7.2}{3}=2.4 \\
T_i &= 3\,\text{s}, \qquad T_d=0.75\,\text{s} \\
K_i &= \frac{2.4}{3}=0.8, \qquad K_d=2.4(0.75)=1.8
\end{aligned}
\]
- **Comprobación:** \(T_i=2L=2(1.5)=3\,\text{s}\), \(T_d=0.5L=0.75\,\text{s}\), y el producto \(K_p T_d = 1.8\). \(\checkmark\)

</details>

### Tema 5: Ventajas y desventajas (punto de examen)

**P.** Ventaja: respuesta inmediata y fácil de entender. Desventaja: deja error y, si se sube demasiado, reduce el margen de fase.

**I.** Ventaja: error cero ante escalón y rechazo de perturbaciones constantes. Desventaja: agrega retraso de fase (\(-90^\circ\)), puede oscilar y sufre windup cuando el actuador satura.

**D.** Ventaja: anticipa y amortigua, mejora el margen de fase. Desventaja: amplifica ruido de alta frecuencia, no debe usarse con señales ruidosas sin filtro, y en sistemas con retardo grande puede empeorar.

#### Ejercicio 4 (Nivel 2 · Aplicación)

¿Por qué un PID con D puede empeorar una señal de sensor ruidosa?

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Respuesta en frecuencia de la acción derivativa \(C_D(j\omega) = j\omega K_d\): su ganancia crece linealmente con \(\omega\) (\(+20\,\text{dB/déc}\)) sin límite si no se filtra.
- **Paso 1 · Planteamiento:** Porque la derivada de un ruido de alta frecuencia es grande: \(d/dt\) multiplica la amplitud por \(\omega\).
- **Paso 2 · Despeje y cálculo:** El término D responde a ese ruido y satura el actuador.
- **Paso 3 · Solución práctica:** Se soluciona filtrando la derivada con un polo en alta frecuencia: \(\frac{K_d s}{1+T_f s}\).
- **Comprobación:** Con el filtro pasa-bajos en la derivada, la ganancia en alta frecuencia se acota a \(K_d/T_f\). \(\checkmark\)

</details>

#### Ejercicio 5 (Nivel 3 · Tipo Parcial)

Diseña un PI para \(G(s)=\dfrac{1}{s+1}\) que elimine el error ante escalón y mantenga \(\zeta\ge0.7\). Usa \(T_i=0.5\,\text{s}\) y calcula el \(K_p\) máximo aproximado.

<details>
<summary>Ver solución paso a paso</summary>

- **Regla aplicada y por qué (teoría):** Lazo cerrado con controlador PI \(C(s)=K_p(1+\frac{1}{T_i s})\) y comparación de la ecuación característica con la forma estándar de segundo orden.
- **Mapa de la pregunta — TE DAN:** Diseña un PI para \(G(s)=\dfrac{1}{s+1}\) que elimine el error ante escalón y mantenga \(\zeta\ge0.7\). Usa \(T_i=0.5\,\text{s}\) y calcula el \(K_p\) máximo aproximado.
- **Mapa de la pregunta — TE PIDEN:** El controlador PI y la condición sobre \(K_p\) para cumplir \(\zeta\ge 0.7\).
\[
\begin{aligned}
C(s) &= K_p\left(1+\frac{1}{0.5s}\right)=K_p\frac{s+2}{s} \\
L(s) &= \frac{K_p(s+2)}{s(s+1)}
\end{aligned}
\]

El lazo cerrado es \(s^2+(1+K_p)s+2K_p=0\). Igualando a \(s^2+2\zeta\omega_n s+\omega_n^2\):

\[
\begin{aligned}
\omega_n &= \sqrt{2K_p}, \qquad \zeta=\frac{1+K_p}{2\sqrt{2K_p}} \\
\zeta\ge0.7 &\implies (1+K_p)^2 \ge 3.92K_p \\
K_p^2-1.92K_p+1 &\ge0
\end{aligned}
\]

El discriminante es negativo (\((-1.92)^2-4=-0.3136<0\)): la desigualdad se cumple para todo \(K_p>0\). Cualquier ganancia positiva mantiene \(\zeta>0.7\) en los polos, aunque el cero en \(s=-2\) puede aumentar algo el sobrepico real si \(K_p\) es grande. \(\checkmark\)
- **Comprobación:** El mínimo de \(\zeta(K_p)\) ocurre en \(K_p=1\), donde \(\zeta = 2/(2\sqrt{2}) = 1/\sqrt{2} \approx 0.707 > 0.7\). \(\checkmark\)

</details>

**Referencia de estudio:** Ogata, *Ingeniería de control moderna* (5ª ed.), Cap. 8; Nise, *Sistemas de control moderno*, Cap. 9.

## Autoevaluación interactiva

Comprueba al instante antes de seguir. Cada ejercicio trae pista y solución.

```practica
id: c1m14-i
pregunta: La acción integral (I) de un controlador sirve sobre todo para…
opciones:
- [x] eliminar el error en estado estacionario
- aumentar el ruido
- adelantar la fase
- reducir el orden del sistema
pista: Integra el error acumulado.
solucion: La I acumula el error hasta anularlo en estado estacionario.
```

```practica
id: c1m14-d
pregunta: La acción derivativa (D) aporta…
opciones:
- [x] anticipación: reacciona a la tendencia del error
- más error estacionario
- un retardo puro
- ganancia infinita en DC
pista: Deriva ⇒ mira la pendiente.
solucion: La D responde a la velocidad del error, amortiguando y anticipando.
```
