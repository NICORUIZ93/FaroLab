# Cuentas: entrar con Google y guardar el avance

El avance se guarda siempre en el navegador. Si la persona entra con Google, también se guarda en **su propio Drive**, en
una carpeta oculta que solo esta página puede abrir (`appDataFolder`). No hay servidor ni base de datos nuestra.

- Permiso único: `drive.appdata`. No permite ver, cambiar ni borrar los archivos de la persona.
- Dos equipos: se fusiona (`web/src/app/cuenta/fusion-progreso.ts`). No se pierde avance de ninguno.
- Dos personas en el mismo navegador: el avance de cada una se aparta y no se mezcla.
- La sesión de Google dura cerca de una hora. Al vencer, el botón dice «Conectar»; mientras tanto el avance sigue en el navegador.
- Solo funciona con HTTPS (CloudFront) o en `localhost`. En la dirección local de la Orange Pi (HTTP) el botón no aparece.

## Activarlo (una vez, lo hace el dueño de la cuenta de Google)

1. Entra a <https://console.cloud.google.com/> y crea un proyecto llamado `FaroLab`.
2. En **APIs y servicios > Biblioteca**, busca **Google Drive API** y habilítala.
3. En **Google Auth Platform**, completa la marca (nombre `FaroLab`, tu correo), elige público **Externo** y agrega el
   permiso `https://www.googleapis.com/auth/drive.appdata`.
4. En **Público**, agrega tu correo como usuario de prueba. Mientras esté en pruebas solo entran los correos de esa lista.
5. En **Clientes**, crea uno de tipo **Aplicación web** con estos orígenes de JavaScript autorizados:
   `https://d4jurya40mi1o.cloudfront.net` y `http://localhost:4200`. No hace falta URI de redirección.
6. Copia el **ID de cliente** (termina en `.apps.googleusercontent.com`) en `web/src/index.html`, en la etiqueta
   `google-client-id`. Ese ID es público. El **secreto** del cliente no se usa: no lo copies en ninguna parte.

Con la etiqueta vacía, la página funciona igual que antes y el botón no aparece.

## Pruebas

`web/src/app/cuenta/fusion-progreso.spec.ts` y `web/e2e/cuenta.spec.ts` (con un Drive simulado). La entrada con una cuenta
real solo se puede comprobar después de activar el ID de cliente.
