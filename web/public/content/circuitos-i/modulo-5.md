# Módulo 5: Circuitos de primer orden (RC y RL): respuesta natural y al escalón

> 📖 **Tu libro:** Alexander y Sadiku, *Fundamentos de circuitos eléctricos* (5.ª ed.), capítulo 7 «Circuitos de primer orden». (Los valores numéricos de abajo están verificados con cálculo.)

**Vienes de:** [Módulo 4: Capacitores e inductores](/curso/circuitos-i/4).

**Sigues con:** [Módulo 6: Amplificadores operacionales (op-amps)](/curso/circuitos-i/6).

**Necesitas:** el [capítulo 4](/curso/circuitos-i/4) (capacitor e inductor) y la solución de \(y' + ay = b\) con factor integrante ([Ecuaciones Diferenciales, capítulo 3](/curso/ecuaciones-diferenciales/3)).

**Al terminar podrás:**
- Calcular la constante de tiempo \(\tau\) de un circuito RC y de uno RL.
- Escribir la respuesta natural (sin fuente) de un capacitor o inductor.
- Escribir la respuesta al escalón (con fuente) usando la fórmula general.
- Estimar cuándo el circuito llega a su estado estable.

## Aprende construyendo

### Tema 1: La constante de tiempo y la respuesta natural · Intermedio · 40 min

> 📖 Alexander y Sadiku, secciones 7.2 (RC) y 7.3 (RL).

**Para qué sirve:** describe cómo se descarga un capacitor o se extingue la corriente de un inductor cuando se apaga la fuente: la base de temporizadores, antirrebotes y transitorios.

**La idea:** sin fuente, la variable decae exponencialmente desde su valor inicial hacia cero:

\[
\boxed{x(t) = x(0)\,e^{-t/\tau}}
\]

donde la **constante de tiempo** \(\tau\) es

\[
\boxed{\tau_{RC} = R\,C \qquad \tau_{RL} = \frac{L}{R}}
\]

En RC decae la **tensión** del capacitor; en RL decae la **corriente** del inductor. Tras \(1\tau\) queda el \(36{,}8\%\) del valor inicial; tras \(5\tau\) prácticamente cero.

> **Error común:** usar \(\tau = L/R\) para un RC o \(\tau = RC\) para un RL. Recuerda: capacitor con \(RC\), inductor con \(L/R\).

```practica
id: tau-rc
pregunta: Un circuito RC tiene \(R = 1\ \text{k}\Omega\) y \(C = 1\ \text{mF}\). ¿Constante de tiempo?
respuesta: 1
unidad: s
tolerancia: 1%
pista: \(\tau = RC\); pasa kΩ y mF a unidades base.
solucion: \(\tau = (1000)(0{,}001) = 1\ \text{s}\).
```

```practica
id: tau-rl
pregunta: Un circuito RL tiene \(R = 4\ \Omega\) y \(L = 2\ \text{H}\). ¿Constante de tiempo?
respuesta: 0.5
unidad: s
tolerancia: 2%
pista: \(\tau = L/R\).
solucion: \(\tau = 2/4 = 0{,}5\ \text{s}\).
```

### Tema 2: La respuesta al escalón · Intermedio · 45 min

> 📖 Alexander y Sadiku, secciones 7.4 (RC) y 7.5 (RL).

**La idea:** al conectar una fuente de CC, la variable va de su valor inicial \(x(0)\) a su valor final \(x(\infty)\) de forma exponencial. La **fórmula general de primer orden** sirve para ambos circuitos:

\[
\boxed{x(t) = x(\infty) + \big[x(0) - x(\infty)\big]\,e^{-t/\tau}}
\]

Para hallar \(x(\infty)\): en estado estable de CC, el capacitor es un **circuito abierto** y el inductor un **cortocircuito** (capítulo 4).

#### Ejemplo resuelto

Capacitor descargado (\(v(0)=0\)) que se carga hacia \(10\ \text{V}\) con \(\tau = 1\ \text{s}\):

\[
v(t) = 10 + (0 - 10)e^{-t} = 10\,(1 - e^{-t}).
\]

En \(t = \tau = 1\ \text{s}\): \(v = 10(1 - e^{-1}) = 6{,}32\ \text{V}\) (el \(63{,}2\%\)). En \(t = 2\tau\): \(8{,}65\ \text{V}\).

```practica
id: rc-carga-tau
pregunta: Ese capacitor (carga hacia 10 V, τ = 1 s) empieza en 0 V. ¿Qué tensión tiene en \(t = 1\ \text{s}\)?
respuesta: 6.32
unidad: V
tolerancia: 2%
pista: \(v = 10(1-e^{-t/\tau})\) con \(t=\tau\): el 63,2 % de 10 V.
solucion: \(v = 10(1 - e^{-1}) = 10(0{,}632) = 6{,}32\ \text{V}\).
```

```practica
id: rl-escalon
pregunta: Un RL (R = 4 Ω, L = 2 H, τ = 0,5 s) con fuente de 24 V parte de \(i(0)=0\). Corriente final \(i(\infty) = 24/4\). ¿Cuánto es \(i(\infty)\)?
respuesta: 6
unidad: A
tolerancia: 1%
pista: En estado estable el inductor es un cortocircuito: \(i(\infty) = V/R\).
solucion: \(i(\infty) = 24/4 = 6\ \text{A}\). La corriente sube como \(i(t) = 6(1 - e^{-2t})\).
```

### Tema 3: Reconocer y resolver un circuito de primer orden · Intermedio · 30 min

> 📖 Alexander y Sadiku, sección 7.4.

**El método en tres pasos** (para cualquier RC o RL de primer orden):
1. **Valor inicial** \(x(0)\): la tensión del capacitor (o la corriente del inductor) justo antes de conmutar, porque no cambian de golpe.
2. **Valor final** \(x(\infty)\): resuelve el circuito en CC estable (capacitor abierto, inductor en corto).
3. **Constante de tiempo** \(\tau\): \(RC\) o \(L/R\), con la \(R\) vista desde el elemento (Thévenin del resto).

Luego se arma \(x(t) = x(\infty) + [x(0)-x(\infty)]e^{-t/\tau}\).

```practica
id: settling-5tau
pregunta: ¿Cuántas constantes de tiempo hay que esperar para que el circuito llegue a ~99 % de su valor final?
respuesta: 5
unidad: τ
tolerancia: 1%
pista: \(e^{-5} \approx 0{,}0067\), es decir queda menos del 1 %.
solucion: Tras \(5\tau\), \(e^{-5}\approx 0{,}7\%\): se considera que ya llegó al estado estable.
```

## Taller 5 · Circuitos I: transitorios RC y RL

```python
import math
# RC: R=1k, C=1mF -> tau=RC ; carga hacia 10 V desde 0
R, C = 1000, 1e-3; tau = R*C
for t in [tau, 2*tau, 5*tau]:
    print(f"t={t:.1f}s  v={10*(1-math.exp(-t/tau)):.3f} V")

# RL: R=4, L=2 -> tau=L/R ; respuesta natural desde 3 A
R, L = 4, 2; tau = L/R
print("tau_RL =", tau, "s ; i(0.5s) =", round(3*math.exp(-0.5/tau), 3), "A")
```

Resultados esperados: v(τ)=6,321 V, v(2τ)=8,647 V, v(5τ)=9,933 V; τ_RL=0,5 s, i(0,5 s)=1,104 A.
