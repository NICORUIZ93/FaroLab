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

```mermaid
flowchart LR
  R["referencia"] --> C["Controlador digital"]
  C --> ZOH["ZOH + actuador"]
  ZOH --> PL["Planta"]
  PL --> SEN["Sensor / ADC"]
  SEN --> OBS["Observador / Kalman"]
  OBS --> C
```

## Aprende construyendo

### Tema 1: El ciclo completo de validación · Experto · 60 min

#### Marco teórico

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

#### Ejemplo de simulación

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
    u = float(-K @ xh)
    u = max(umin, min(umax, u))   # saturación (anti-windup implícito)
    y = float(C @ x) + 0.01*rng.standard_normal()   # medición con ruido
    xh = Phi @ xh + Gam*u + L*(y - float(C @ xh))    # observador
    x  = Phi @ x + Gam*u          # planta real
print("estado final:", x.ravel(), "| u final:", round(u, 3))
```

#### Práctica guiada

¿Por qué siempre pruebas con ruido de sensor y perturbación de carga en la simulación final?

<details>
<summary>Comprobar</summary>

Para comprobar que las ganancias del observador y del controlador no saturan el actuador ni amplifican excesivamente el ruido de alta frecuencia: un diseño que solo funciona con condiciones ideales falla en el hardware real.

</details>

> **Error común:** validar solo con condiciones iniciales ideales, sin ruido ni límites del actuador. El diseño parece perfecto en simulación y falla al implementarlo.

### Ejercicios propuestos (con solución paso a paso)

#### Ejercicio 1 (Nivel 3 · Integración)
Enumera las cuatro comprobaciones mínimas antes de dar por válido un diseño LQR + observador.

<details>
<summary>Ver solución</summary>

1. Tiempo de establecimiento dentro del objetivo. 2. \(u[k]\) dentro de los límites del actuador. 3. Error de estimación acotado ante ruido. 4. Comportamiento estable ante una perturbación de carga (con anti-windup si satura). \(\checkmark\)

</details>

## Autoevaluación del capítulo

Resuelve y comprueba al instante. Pista y solución paso a paso si fallas.

```practica
id: c2-zoh-estab
pregunta: Un sistema continuo estable, discretizado con ZOH y muestreo suficientemente rápido... (1 = sigue estable, 0 = se vuelve inestable)
respuesta: 1
unidad: 
tolerancia: 0
pista: Los polos mapean \(z=e^{sT}\); si \(\text{Re}(s)<0\) entonces \(|z|<1\).
solucion: Sigue estable (1).
```
