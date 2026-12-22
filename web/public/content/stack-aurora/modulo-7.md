# Módulo 7: Pruebas automáticas

**Vienes de:** [Módulo 6: Pasarelas de pago (AuroraPay)](/curso/stack-aurora/6).

**Sigues con:** [Módulo 8: Contenedores y despliegue en la nube](/curso/stack-aurora/8).

Ya tienes cobros, eventos y seguridad. ¿Cómo sabes que siguen funcionando después del próximo cambio? Con **pruebas automáticas**: código que ejercita tu código y falla ruidosamente cuando algo se rompe. Aquí escribes pruebas **unitarias** (una función aislada), **de integración** (un endpoint completo con HTTP) y aprendes cómo una prueba atrapa una **regresión** antes de que llegue a producción.

**Necesitas:** el endpoint de cobros y el ACL de los módulos anteriores. Usamos el runner de pruebas que trae Node (`node --test`) y `supertest` para las peticiones HTTP.

**Al terminar podrás:**
- Escribir pruebas unitarias de funciones puras.
- Probar un endpoint entero con peticiones HTTP simuladas.
- Entender cómo una prueba atrapa una regresión y bloquea el despliegue.

## Aprende construyendo

### Tema 1: Pruebas unitarias · Integración · 45 min

#### Explicación

Una prueba **unitaria** ejercita una pieza pequeña y aislada —una función pura, sin red ni base de datos— y verifica que, dada una entrada, produce la salida esperada. Son rápidas y precisas: cuando una falla, sabes exactamente qué función se rompió. El patrón es siempre el mismo: preparas una entrada, llamas la función y **afirmas** (`assert`) el resultado.

#### Ejemplos

Probamos el adaptador ACL del Módulo 4 de forma aislada:

```mermaid
flowchart LR
  E["entrada: amt=7800000, st=1"] --> F["adaptarPagoExterno"]
  F --> A{"¿monto=78000 y estado=PAGADO?"}
  A -->|sí| OK["✔ pasa"]
  A -->|no| X["✖ falla"]
```

```ts
test('ACL traduce centavos y estado numérico', () => {
  const r = adaptarPagoExterno({ txn_id: 'TX-1', amt: '7800000', st: 1 });
  assert.equal(r.monto, 78000);
  assert.equal(r.estado, 'PAGADO');
});
```

```salida
ok 1 - ACL traduce centavos y estado numérico
```

#### Comprueba que funciona

La prueba pasó (`ok 1`): el ACL convirtió `7800000` centavos en `78000` pesos y `st: 1` en `PAGADO`. Ahora cualquiera puede cambiar esa función con confianza: si rompe la conversión, esta prueba lo dirá al instante.

### Tema 2: Pruebas de integración · Integración · 45 min

#### Explicación

Una prueba **de integración** verifica varias piezas trabajando juntas: en un endpoint, levanta la app y le manda peticiones HTTP reales (sin abrir un puerto) con `supertest`, comprobando el código de estado y el cuerpo de la respuesta. Así pruebas la ruta, el middleware y la lógica de una sola vez, tal como la usará el cliente.

#### Ejemplos

Probamos que el endpoint de cobros es idempotente de punta a punta:

```mermaid
flowchart LR
  T["supertest"] -->|POST /cobros key=k1| APP["app de cobros"]
  T -->|POST /cobros key=k1| APP
  APP --> R{"¿mismo id y repetido=true?"}
  R -->|sí| OK["✔ pasa"]
```

```ts
test('el cobro es idempotente con la misma clave', async () => {
  const app = crearApp();
  const r1 = await request(app).post('/cobros').set('Idempotency-Key', 'k1').send({ monto: 45000 });
  const r2 = await request(app).post('/cobros').set('Idempotency-Key', 'k1').send({ monto: 45000 });
  assert.equal(r1.status, 201);
  assert.equal(r2.body.repetido, true);
  assert.equal(r1.body.id, r2.body.id);
});
```

```salida
ok 2 - el cobro es idempotente con la misma clave
# tests 2
# pass 2
# fail 0
```

#### Comprueba que funciona

Las dos pruebas pasaron (`# pass 2`, `# fail 0`). La de integración mandó dos peticiones al endpoint real y confirmó que la segunda devolvió el mismo `id` marcado `repetido: true`: la idempotencia del Módulo 6 quedó verificada automáticamente, no "de memoria".

### Tema 3: Regresiones y cobertura · Integración · 40 min

#### Explicación

El verdadero valor de las pruebas aparece cuando alguien **rompe** algo sin querer: eso es una **regresión**. Una buena suite la atrapa de inmediato. La **cobertura** mide cuánto de tu código ejercitan las pruebas; en CI se pone una puerta: si las pruebas fallan (o la cobertura baja de un umbral), el despliegue se bloquea. Así, el pipeline del Módulo 8 solo despliega código que pasó todas las pruebas.

#### Ejemplos

Simulamos que alguien rompe el ACL (olvida dividir los centavos). La prueba lo atrapa:

```mermaid
flowchart LR
  B["bug: monto = amt (sin /100)"] --> P["prueba del ACL"]
  P --> F["✖ falla: esperaba 78000, recibió 7800000"]
  F --> G["CI bloquea el despliegue"]
```

```salida
not ok 1 - ACL convierte centavos a pesos
  expected: 78000
  actual: 7800000
# pass 0
# fail 1
```

#### Comprueba que funciona

La prueba falló con un mensaje exacto: esperaba `78000` y recibió `7800000`. El bug quedó atrapado en segundos, antes de cobrar cien veces de más a un cliente real. En CI, ese `# fail 1` detiene el despliegue: nada roto llega a producción.

## Qué sigue

En el **Módulo 8** empaquetas la aplicación en un **contenedor** (Docker) y la despliegas en la nube (AWS, Kubernetes), con el pipeline que corre estas pruebas antes de publicar.

## Autoevaluación del capítulo

Resuelve antes de seguir. Cada ejercicio tiene su solución paso a paso.

```practica
id: sa7-unit
pregunta: Una prueba que ejercita una función pura y aislada (como el ACL) es una prueba...
texto: unitaria
pista: La pieza más pequeña, sin red ni BD.
paso: Las de integración prueban varias piezas con HTTP.
paso: La unitaria prueba una función aislada.
```

```practica
id: sa7-regresion
pregunta: Cuando alguien rompe el ACL (olvida dividir por 100) y la prueba espera 78000 pero recibe 7800000, la prueba...
opciones:
- Pasa igual
- [x] Falla y señala la regresión antes de llegar a producción
- Se ignora
- Borra el código
pista: Ese es el valor del testing.
paso: La prueba compara el resultado con el esperado.
paso: Al no coincidir, falla y atrapa la regresión.
```
