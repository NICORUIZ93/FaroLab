# Módulo 11: Proyecto integrador de control digital y moderno

**Objetivo:** integrar todo el curso — discretización ZOH, LQR, observador/Kalman y PID digital — en una simulación en Python validada con ruido de sensor, perturbación de carga y saturación del actuador.

**Vienes de:** [Módulo 10: Asignación polinomial](/curso/control-2/10).

**Necesitas:** todos los módulos anteriores y Python con NumPy ([Linux](/curso/linux/8) para ejecutar scripts).

**Al terminar podrás:**
- Discretizar la planta y simular \(\mathbf{x}[k+1] = \Phi\mathbf{x}[k] + \Gamma u[k]\).
- Combinar LQR + observador y validar el lazo completo.
- Añadir ruido, perturbación y saturación a la simulación.
- Comprobar tiempo de establecimiento y esfuerzo de control.

**Diagrama del tema:**

![Lazo de control digital completo: controlador, ZOH y actuador, planta, sensor/ADC y observador/Kalman](/content/figures/eng-editorial/c2-m11-lazo-digital-completo.svg)

## Aprende construyendo

### Antes de empezar: qué une este proyecto

Hasta aquí probaste cada pieza por separado. En un equipo real corren todas a la vez, dentro del mismo programa y cada \(T_s\) segundos. El orden importa: **medir, estimar, decidir, recortar, enviar**. Un buen diseño no es el que se ve bonito en condiciones perfectas, sino el que sigue funcionando con ruido, con una carga inesperada y con un motor que tiene límite.

### Tema 1: El ciclo completo de validación · Experto · 60 min

#### Explicación

**Marco teórico**

Integrar todo el ciclo cierra la brecha entre la teoría moderna y el firmware real. El proyecto encadena lo visto:
1. **Discretizar** la planta con ZOH: \(\Phi = e^{AT_s}\), \(\Gamma = B_d\) (módulos 4–5).
2. **Diseñar \(K\)** por ubicación de polos o LQR (módulos 6, 8).
3. **Diseñar el observador** \(L\) / filtro de Kalman (módulos 7, 9).
4. **Simular** el lazo \(u[k] = -K\hat{\mathbf{x}}[k]\) con la planta discreta.
5. **Validar** con realismo: ruido de sensor, perturbación de carga y **saturación** del actuador.

**Checklist de validación:**
- La salida alcanza la referencia dentro del tiempo de establecimiento objetivo.
- El esfuerzo \(u[k]\) se mantiene dentro de \([u_{\min}, u_{\max}]\) (no satura de forma sostenida).
- El error de estimación \(\mathbf{x}[k] - \hat{\mathbf{x}}[k]\) converge y queda acotado ante ruido.
- Hay anti-windup si el actuador llega a saturarse (módulo 3).

![Ciclo completo de ingeniería de control moderno: modelado y discretización ZOH, diseño LQR/Kalman, simulación HIL y firmware real](/content/figures/eng-editorial/c2-m11-ciclo-validacion-firmware.svg)

#### Ejemplos

**Ejemplo de simulación**

```python
import numpy as np

# Planta discreta (ejemplo), ganancias K (LQR) y L (observador) ya diseñadas
Phi = np.array([[1.0, 0.1], [0.0, 0.98]])
Gam = np.array([[0.005], [0.1]])
C   = np.array([[1.0, 0.0]])
K   = np.array([[12.0, 5.0]])     # realimentación
L   = np.array([[0.6], [1.2]])    # observador
umin, umax = -5.0, 5.0            # límites del actuador
rng = np.random.default_rng(0)

x  = np.array([[1.0], [0.0]])     # estado real inicial
xh = np.zeros((2, 1))             # estado estimado
for k in range(60):
    u = (-K @ xh).item()
    u = max(umin, min(umax, u))   # saturación (anti-windup implícito)
    y = (C @ x).item() + 0.01*rng.standard_normal()   # medición con ruido
    xh = Phi @ xh + Gam*u + L*(y - (C @ xh).item())    # observador
    x  = Phi @ x + Gam*u          # planta real
print("estado final:", x.ravel(), "| u final:", round(u, 3))
```

```salida
estado final: [ 0.00586577 -0.00136594] | u final: 0.087
```

**Práctica guiada**

¿Por qué siempre pruebas con ruido de sensor y perturbación de carga en la simulación final?

<details>
<summary>Comprobar</summary>

Para comprobar que las ganancias del observador y del controlador no saturan el actuador ni amplifican excesivamente el ruido de alta frecuencia: un diseño que solo funciona con condiciones ideales falla en el hardware real.

</details>

> **Error común:** validar solo con condiciones iniciales ideales, sin ruido ni límites del actuador. El diseño parece perfecto en simulación y falla al implementarlo.

## Taller 11: El programa completo del motor

> **Qué vas a resolver:** llevar el motor \(\ddot y + 2\dot y = u + d\) a la posición 1 midiendo solo la posición con 2 mm de ruido, con \(\lvert u\rvert \le 10\), y mantenerlo allí cuando a los 4 s aparece una carga \(d = -1{,}5\). Terminas con cuatro pruebas automáticas que dicen si el diseño sirve.

### Paso 1. Por qué hace falta un integrador

Con \(u = -K\mathbf{x}\) el motor llega a la referencia solo si nada lo empuja. Una carga constante lo deja corrido. Se agrega un tercer estado, la suma del error: \(q[k+1] = q[k] + T_s\,(r - y[k])\). Mientras quede error, esa suma sigue creciendo y empuja más, hasta que el error es cero.

El sistema ampliado tiene tres estados: posición, velocidad y \(q\).

### Paso 2. Las piezas y de dónde salen

| Pieza | Módulo | En el programa |
|---|---|---|
| Matrices discretas | 4 y 5 | `cont2discrete` |
| Ganancia óptima | 8, en versión discreta | `solve_discrete_are` |
| Estimador | 9 | Kalman con ganancia fija |
| Integrador protegido | 3 | No suma mientras el motor está en el límite |

### Paso 3. Media referencia para no pasarse

Al arrancar, el término \(K_0\,(r - \text{posición})\) y el integrador empujan los dos hacia el mismo lado, y el motor se pasa cerca de un 20 %. La solución usual es darle al término proporcional solo una parte de la referencia, aquí la mitad. El integrador completa lo que falta y el valor final no cambia.

### Paso 4. El programa

`taller11.py`

<details>
<summary>Red de seguridad: ver código completo (66 líneas)</summary>

```python
import numpy as np
from scipy.linalg import solve_discrete_are
from scipy.signal import cont2discrete
import matplotlib.pyplot as plt

Ts, r, umax = 0.02, 1.0, 10.0
A = np.array([[0.0, 1.0], [0.0, -2.0]])
B = np.array([[0.0], [1.0]])
C = np.array([[1.0, 0.0]])
Ad, Bd, *_ = cont2discrete((A, B, C, np.zeros((1, 1))), Ts, method="zoh")

# 1. Control: posición, velocidad e integral del error
Aa = np.block([[Ad, np.zeros((2, 1))], [-Ts * C, np.ones((1, 1))]])
Ba = np.vstack([Bd, [[0.0]]])
Q, R = np.diag([20.0, 1.0, 60.0]), np.array([[0.2]])
P = solve_discrete_are(Aa, Ba, Q, R)
K = np.linalg.solve(R + Ba.T @ P @ Ba, Ba.T @ P @ Aa)[0]

# 2. Estimador: Kalman con ganancia fija
Qk, Rk = np.diag([1e-6, 1e-3]), np.array([[0.002**2]])
S = solve_discrete_are(Ad.T, C.T, Qk, Rk)
L = (S @ C.T @ np.linalg.inv(C @ S @ C.T + Rk)).ravel()
print("K =", np.round(K, 2), "  L =", np.round(L, 3))

def correr(integrar):
    azar = np.random.default_rng(0)
    x, xe, q, u = np.zeros(2), np.zeros(2), 0.0, 0.0
    ys, us, errores = [], [], []
    for k in range(400):
        d = -1.5 if k * Ts >= 4 else 0.0                   # la carga aparece a los 4 s
        y = x[0] + 0.002 * azar.standard_normal()          # medir
        xe = xe + L * (y - xe[0])                          # estimar
        peso = 0.5 if integrar else 1.0                    # con integrador basta media referencia
        pedido = -K[0] * (xe[0] - peso * r) - K[1] * xe[1] - (K[2] * q if integrar else 0)   # decidir
        u = float(np.clip(pedido, -umax, umax))            # recortar
        if u == pedido:
            q += Ts * (r - y)                              # integrar solo si no hay límite
        ys.append(x[0])
        us.append(u)
        errores.append(abs(x[0] - xe[0]))
        x = Ad @ x + Bd[:, 0] * (u + d)                    # el motor avanza
        xe = Ad @ xe + Bd[:, 0] * u                        # el modelo avanza
    return np.array(ys), np.array(us), np.array(errores)

t = np.arange(400) * Ts
for nombre, integrar in (("sin integrador", False), ("con integrador", True)):
    y, u, err = correr(integrar)
    print(f"{nombre}: posición final = {y[-50:].mean():.3f}")
    plt.plot(t, y, label=nombre)
plt.axvline(4, color="gray", ls=":", label="aparece la carga")
plt.xlabel("tiempo (s)")
plt.ylabel("posición")
plt.legend(loc="lower right")
plt.savefig("m11-proyecto.png")

antes = t < 4
print(f"sobrepico = {100 * (y[antes].max() - r):.1f} %")
fuera = np.where((abs(y - r) > 0.02) & antes)[0][-1]
pruebas = {
    "llega al 2 % antes de 2,5 s": t[fuera + 1] < 2.5,
    "la orden respeta el límite": abs(u).max() <= umax,
    "la estimación queda a menos de 1 cm": err[antes][50:].max() < 0.01,
    "se recupera de la carga (error < 1 %)": abs(y[-50:].mean() - r) < 0.01,
}
for texto, bien in pruebas.items():
    print("PASA " if bien else "FALLA", texto)
```

</details>

```bash
python3 taller11.py
```

```salida
K = [ 17.76   4.61 -16.52]   L = [0.595 8.898]
sin integrador: posición final = 0.895
con integrador: posición final = 0.999
sobrepico = 1.7 %
PASA  llega al 2 % antes de 2,5 s
PASA  la orden respeta el límite
PASA  la estimación queda a menos de 1 cm
PASA  se recupera de la carga (error < 1 %)
```

![Sin integrador la carga deja el motor corrido; con integrador vuelve a la referencia](./figures/m11-proyecto.png)

Antes de la carga las dos curvas llegan a 1. La diferencia aparece con la carga: sin integrador el motor se queda corrido para siempre; con integrador vuelve.

### Paso 5. Rómpelo a propósito

Cambia una cosa cada vez y mira qué prueba falla:

1. `umax = 2.0`: ¿alcanza a llegar a tiempo?
2. Multiplica el ruido por 10 sin tocar `Rk`: ¿qué le pasa a la orden \(u\)?
3. Pon `Q = np.diag([20.0, 1.0, 0.0])`: sin castigar la integral, ¿se recupera de la carga?

### Si algo falla

| Síntoma | Qué pasó | Cómo se arregla |
|---|---|---|
| La posición crece sin parar | El signo de la integral está al revés | \(q\) acumula \(r - y\) y su ganancia `K[2]` es negativa: se resta en `pedido`. |
| Se pasa mucho al arrancar | \(q\) siguió sumando en el límite | La línea `if u == pedido` es la protección del módulo 3. |
| `solve_discrete_are` no encuentra solución | Algún estado no se puede controlar | Revisa el rango de la controlabilidad del sistema ampliado. |

### Ejercicios propuestos (con solución paso a paso)

**Ejercicio 1 (Nivel 3 · Integración)**
Enumera las cuatro comprobaciones mínimas antes de dar por válido un diseño LQR + observador.

<details>
<summary>Ver solución</summary>

1. Tiempo de establecimiento dentro del objetivo. 2. \(u[k]\) dentro de los límites del actuador. 3. Error de estimación acotado ante ruido. 4. Comportamiento estable ante una perturbación de carga (con anti-windup si satura). \(\checkmark\)

</details>

## Autoevaluación del capítulo

```practica
id: c2-zoh-estab
pregunta: Un sistema continuo estable, discretizado con ZOH y muestreo suficientemente rápido... (1 = sigue estable, 0 = se vuelve inestable)
respuesta: 1
unidad: 
tolerancia: 0
pista: Los polos mapean \(z=e^{sT}\); si \(\text{Re}(s)<0\) entonces \(|z|<1\).
solucion: Sigue estable (1).
paso: Sigue estable (1).
paso: Resultado comprobado: 1.
```
```practica
id: c2m11-antiwindup
pregunta: ¿Qué problema evita un esquema anti-windup en un controlador PI/PID digital?
opciones:
- El aliasing del muestreo
- [x] Que el integrador siga acumulando error mientras el actuador está saturado, causando gran sobrepaso al salir de saturación
- El ruido de cuantización del ADC
- La división por cero en ZOH
pista: Piensa en qué pasa con el término integral cuando la válvula o el PWM ya están al 100 %.
paso: Si el actuador satura, el error no baja y la suma integral crece sin límite.
paso: El anti-windup congela o corrige el integrador durante la saturación.
```
