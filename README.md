# Futuro · Conductores

Plataforma web para gestionar los alumnos, clases prácticas, asistencia, evaluaciones y vehículos de la Escuela de Conductores Futuro.

## Resumen del proyecto

Proyecto de título en equipo para la Escuela de Conductores Futuro. La plataforma centraliza la preinscripción, la agenda de clases prácticas y el seguimiento académico de los alumnos. Los instructores y administradores pueden coordinar horarios y vehículos desde el mismo sistema.

- **Mi aporte:** base de datos y backend, según la distribución del trabajo del equipo.
- **Caso destacado:** antes de guardar una clase, el backend verifica la disponibilidad del instructor y del vehículo y comprueba que el alumno cumpla los requisitos académicos.
- **Arquitectura:** interfaz en React, API REST con Node.js y Express, y persistencia en MySQL.

[Instalación local](#instalación-local-con-mysql-windows-powershell) · [Cuentas de prueba](#cuentas-de-prueba) · [Equipo](#equipo)

## Funcionalidades

- **Visitantes:** consultar cursos y sedes y enviar una preinscripción, que se guarda en MySQL.
- **Alumnos:** consultar su avance psicotécnico, asistencia teórica, evaluaciones y clases; confirmar o cancelar una clase con un enlace personal; imprimir o guardar su certificado de avance como PDF.
- **Instructores:** revisar su agenda, registrar clases realizadas e inasistencias, ingresar asistencia teórica y notas, y consultar la disponibilidad de flota.
- **Administradores:** agendar clases, administrar usuarios, alumnos, vehículos y sedes, y gestionar bloqueos de vehículos e instructores.
- **Agenda:** las clases se agendan en bloques de 40 minutos (ver "Horario de clases"). El backend evita solapamientos de clases y bloqueos para instructores y vehículos; solo permite agendar alumnos que cumplan los requisitos académicos.

## Tecnologías

| Capa | Tecnologías |
|---|---|
| Frontend | React, React Router, Vite, Tailwind CSS |
| Backend | Node.js, Express, API REST |
| Base de datos | MySQL 8, `mysql2/promise` |
| Seguridad | JWT para rutas privadas, bcrypt para contraseñas; los hashes SHA-256 antiguos se migran al iniciar sesión correctamente |

## Requisitos

- Node.js 20.19 o superior y npm.
- MySQL 8 local o Docker Desktop con Docker Compose.
- Git para descargar el proyecto.

## Instalación local con MySQL (Windows PowerShell)

Desde PowerShell, en la carpeta donde quieras guardar el proyecto:

```powershell
git clone https://github.com/Gavoo0/capstone.git
Set-Location capstone

# Crear el esquema, agregar la tabla de preinscripciones y cargar datos locales.
cmd /c 'mysql --default-character-set=utf8mb4 -u root -p < "Fase 2\Evidencias Grupales\script_base_datos.sql"'
cmd /c 'mysql --default-character-set=utf8mb4 -u root -p escuela_conductores < "Fase 2\Codigo\backend\database\init\002_preinscripciones.sql"'
cmd /c 'mysql --default-character-set=utf8mb4 -u root -p escuela_conductores < "Fase 2\Codigo\backend\database\migrations\002_password_reset_tokens.sql"'
cmd /c 'mysql --default-character-set=utf8mb4 -u root -p escuela_conductores < "Fase 2\Codigo\database\datos_prueba.sql"'   # opcional: cuentas demo

# Instalar frontend y backend; el backend compila el frontend al iniciar.
Set-Location "Fase 2\Codigo\frontend"
npm ci
Set-Location ..\backend
npm ci
Copy-Item .env.example .env
```

Si la base ya tenía una tabla `preinscripciones` con el formato anterior, no ejecutes de nuevo el inicializador; aplica una sola vez `Fase 2/Codigo/backend/database/migrations/001_preinscripciones_campos_contacto.sql` antes de importar los datos de prueba.

Si ya tienes la base creada, aplica **una sola vez y en orden** las migraciones que falten de `Fase 2/Codigo/backend/database/migrations/` (son manuales; en una base nueva los inicializadores de `database/init/` ya las incluyen):

| Migración | Qué agrega |
|---|---|
| `002_password_reset_tokens.sql` | Invalidación de sesiones y tokens de recuperación de contraseña |
| `003_vehiculos_marca_anio.sql` | Marca y año de los vehículos (catálogo NHTSA vPIC) |
| `004_clases_confirmacion.sql` | Doble confirmación de clases (`AGENDADA_EL`, `CONFIRMACION_1`, `CONFIRMACION_2`) |

Si aparece el error `Unknown column ... AGENDADA_EL`, falta aplicar la migración 004.

Edita `Fase 2/Codigo/backend/.env`: configura `DB_PORT=3306` para MySQL local (`DB_PORT=3307` si usas Docker) y define `JWT_SECRET` con una cadena aleatoria de al menos 32 caracteres. Para generarla con Node:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Para crear un administrador inicial real, define `ADMIN_RUT`, `ADMIN_NOMBRE`, `ADMIN_APELLIDO`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` (mínimo 10 caracteres) en la terminal y ejecuta `npm run create-admin`. Para desarrollo local es más rápido usar las cuentas genéricas (ver "Cuentas de prueba").

Para probar recuperación local sin configurar SMTP, el backend imprime el enlace en su terminal. En producción establece `NODE_ENV=production`, `FRONTEND_URL` y `ALLOWED_ORIGINS`, y configura un proveedor de correo. Para SMTP usa `MAIL_PROVIDER=smtp` (predeterminado), `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_FROM` y las credenciales que requiera el proveedor. Para Brevo usa `MAIL_PROVIDER=brevo`, `BREVO_API_KEY` y `MAIL_FROM`. El arranque comprueba la conexión de MySQL con una cuenta distinta de `root` y verifica el proveedor de correo configurado.

Luego, desde `Fase 2/Codigo/backend`, ejecuta:

```powershell
npm run dev
```

El backend compila y sirve el frontend en `http://localhost:4000`. Comprueba el servicio en `http://localhost:4000/api/health`. Para trabajar con recarga en caliente, deja el backend ejecutándose y, en otra terminal, inicia Vite desde `Fase 2/Codigo/frontend` con `npm run dev`; abre `http://localhost:5173`.

## Instalación de MySQL con Docker

Desde `Fase 2/Codigo`:

```powershell
docker compose up -d database
```

En una base nueva, Compose crea el esquema y la tabla de preinscripciones. Espera a que el contenedor figure como saludable. Desde la carpeta `Fase 2/Codigo`, carga los datos de prueba con `cmd /c 'docker exec -i futuro_mysql_db mysql --default-character-set=utf8mb4 -uroot escuela_conductores < "database\datos_prueba.sql"'`. Configura `DB_PORT=3307` en `backend/.env` para que la API conecte al contenedor. Si el volumen ya contenía una tabla de preinscripción antigua, aplica la migración indicada arriba una sola vez. Luego instala dependencias como en la sección anterior e inicia el backend con `npm run dev`.

## Despliegue en Railway con Brevo

El proyecto se despliega en dos servicios del mismo entorno. **Futuro** ejecuta Express, que entrega la interfaz React y la API desde el mismo dominio. **MySQL** guarda los datos en un volumen privado. Sube estos archivos a la rama que conectarás a Railway.

### 1. Preparar Brevo

1. En Brevo, agrega el correo que usarás como remitente y completa su verificación.
2. Crea una clave API. Para una clave restringida, habilita **Transactional email → All** para enviar y **Account → Read** para comprobar la clave al arrancar. Guarda la clave como variable del servicio de Railway.
3. Usa el correo verificado como `MAIL_FROM`. El sistema envía a la dirección guardada en la ficha del usuario. Brevo puede sustituir la dirección visible si el remitente no usa un dominio autenticado.

Consulta la [verificación de remitentes](https://help.brevo.com/hc/en-us/articles/208836149-Create-a-new-sender-From-name-and-From-email) y los [permisos de la clave](https://help.brevo.com/hc/en-us/articles/40158277171474-About-API-key-permissions).

### 2. Crear MySQL

1. Crea un proyecto vacío en Railway y agrega un servicio llamado exactamente `MySQL`.
2. Conecta el repositorio y la rama. En **Root Directory**, selecciona `/Fase 2/Codigo/backend/database`. Railway detecta el `Dockerfile` de esa carpeta. Deja **Start Command** vacío para usar el comando de la imagen.
3. Agrega un volumen en `/var/lib/mysql` y deja el servicio en la red privada. No necesita un dominio público ni un proxy TCP.
4. En **Variables**, configura dos contraseñas aleatorias distintas:

   ```dotenv
   MYSQL_ROOT_PASSWORD=REEMPLAZAR_POR_UNA_CLAVE_NUEVA
   MYSQL_PASSWORD=REEMPLAZAR_POR_OTRA_CLAVE_NUEVA
   ```

   Puedes generar cada valor con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

5. Despliega y espera que termine la inicialización en **Logs**. La imagen crea `escuela_conductores`, carga los archivos `init/` y asigna permisos de lectura y escritura de datos a `futuro_app`. Los inicializadores se ejecutan al crear un volumen vacío. Para un volumen existente, respalda la base y aplica las migraciones pendientes por separado.

Consulta los [volúmenes de Railway](https://docs.railway.com/volumes) y la [imagen de MySQL](https://hub.docker.com/_/mysql/).

### 3. Crear Futuro

1. Agrega otro servicio llamado `Futuro` desde el mismo repositorio y rama. Usa `/Fase 2/Codigo` como **Root Directory**. Railway construye React y empaqueta el backend con el `Dockerfile`. Deja vacíos los campos **Build Command** y **Start Command**.
2. En **Settings → Networking → Public Networking**, genera un dominio HTTPS y apunta al puerto `4000`. En **Healthcheck Path**, usa `/api/ready`.
3. En **Variables → RAW Editor**, pega el bloque y reemplaza los valores de ejemplo. Las referencias `${{MySQL.*}}` usan el nombre exacto del servicio MySQL. Usa la URL pública completa y sin barra final en ambos campos de origen.

   ```dotenv
   PORT=4000
   DB_HOST=${{MySQL.RAILWAY_PRIVATE_DOMAIN}}
   DB_PORT=3306
   DB_NAME=escuela_conductores
   DB_USER=futuro_app
   DB_PASSWORD=${{MySQL.MYSQL_PASSWORD}}
   JWT_SECRET=REEMPLAZAR_POR_UN_SECRETO_ALEATORIO
   FRONTEND_URL=https://TU-DOMINIO.up.railway.app
   ALLOWED_ORIGINS=https://TU-DOMINIO.up.railway.app
   MAIL_PROVIDER=brevo
   MAIL_FROM=REEMPLAZAR_POR_EL_CORREO_VERIFICADO
   BREVO_API_KEY=REEMPLAZAR_POR_LA_CLAVE_DE_BREVO
   ```

4. Genera `JWT_SECRET` con el mismo comando anterior, usando un valor diferente a las claves de MySQL. Despliega. La imagen define `NODE_ENV=production`. El navegador consume `/api` desde el mismo dominio.

Si el arranque falla con un `401` o `403` de Brevo, revisa permisos de clave e IPs autorizadas. Si arranca pero falla el envío, revisa que el remitente esté verificado y que el correo transaccional esté habilitado en la cuenta. La aceptación de la API y la entrega en la bandeja se comprueban con un correo de recuperación real.

Consulta las [variables de Railway](https://docs.railway.com/variables), la [API de Brevo](https://developers.brevo.com/reference/send-transac-email) y el [control de IPs de Brevo](https://help.brevo.com/hc/en-us/articles/5740111683858-Authorize-and-block-IP-addresses-for-API-security).

### 4. Crear el primer administrador y comprobar la demo

1. Abre una sesión remota en el servicio `Futuro` con **Copy SSH Command** desde Railway. Con la CLI de Railway también puedes iniciar sesión, vincular el proyecto con `railway link` y ejecutar `railway ssh --service Futuro`. Ejecuta `bash` si la terminal abre otro intérprete.
2. En la sesión remota, ejecuta este bloque para ingresar los datos. La contraseña se escribe sin mostrarse y las variables se eliminan al salir del subproceso.

   ```bash
   (
     cd /app/backend || exit 1
     read -r -p 'RUT con dígito verificador: ' ADMIN_RUT
     read -r -p 'Nombre: ' ADMIN_NOMBRE
     read -r -p 'Apellido: ' ADMIN_APELLIDO
     read -r -p 'Correo: ' ADMIN_EMAIL
     read -r -s -p 'Contraseña (mínimo 10 caracteres): ' ADMIN_PASSWORD
     printf '\n'
     export ADMIN_RUT ADMIN_NOMBRE ADMIN_APELLIDO ADMIN_EMAIL ADMIN_PASSWORD
     npm run create-admin
   )
   ```

3. Entra a la URL pública, abre `/api/ready` y comprueba que devuelva `READY`. Inicia sesión, crea usuarios de demostración desde el mantenedor y prueba recuperación con un correo al que tengas acceso. El enlace que se entrega es el dominio público de `Futuro`.

Para la presentación, usa cuentas con contraseñas nuevas y datos ficticios. Los SQL de inicialización cargan el esquema y los roles. Los datos de muestra y las credenciales locales conocidas quedan fuera de la base nueva.

## Cuentas de prueba

### Cuentas genéricas (recomendadas)

Desde `Fase 2/Codigo/backend`, con MySQL activo y las migraciones aplicadas:

```powershell
npm run create-generic-users
```

El script crea (o restablece) estas cuentas y deja al alumno con la evaluación psicotécnica aprobada. Se puede ejecutar varias veces.

| Rol | Correo | RUT | Contraseña |
|---|---|---|---|
| Administrador | `admin.generico@futuro.cl` | `17000001-3` | `Clave1234` |
| Instructor | `instructor.generico@futuro.cl` | `17000002-1` | `Clave1234` |
| Alumno | `alumno.generico@futuro.cl` | `17000003-K` | `Clave1234` |

### Cuentas demo con datos de ejemplo (opcional)

Al importar `Fase 2/Codigo/database/datos_prueba.sql` se crean `admin@futuro.cl`, `instructor@futuro.cl` y `alumno@futuro.cl` con la contraseña `Futuro2026`, junto con clases y asistencias de ejemplo. No lo importes sobre una base con datos propios: puede sobrescribir cuentas que usen esos RUT.

Todas son credenciales de desarrollo local; no deben usarse en producción. En el primer inicio de sesión, el backend migra los hashes antiguos a bcrypt.

## Horario de clases y avance del alumno

- Cada clase práctica ocupa **un bloque de 40 minutos**. No hay clases sábado ni domingo.
- Lunes a jueves: 09:40 a 13:00 y 15:00 a 20:20 (13 bloques).
- Viernes: 09:40 a 13:00 y 15:00 a 19:00 (11 bloques).
- La ficha de avance del alumno considera 3 pruebas psicotécnicas, 12 bloques de clase teórica y 12 clases prácticas.
- Para ser habilitado, el alumno necesita la evaluación psicotécnica aprobada y al menos 75 % de asistencia teórica (9 de 12 bloques).
- Doble confirmación: el alumno confirma su clase 24 horas antes y de nuevo 3 horas antes; si no confirma, el sistema libera el cupo automáticamente (revisión cada 5 minutos).
- Las clases ya guardadas con el horario anterior de 90 minutos no coinciden con los bloques nuevos; reagéndalas o elimínalas.

## Estado y límites conocidos

Los recorridos de landing y preinscripción, autenticación por roles, paneles, agenda, control de conflictos, asistencia, evaluaciones, mantenedores, certificado de avance y autogestión por enlace están implementados. Los flujos principales de API se verificaron contra MySQL local.

El backend valida los RUT y los intervalos de agenda en el servidor, serializa las escrituras de agenda mediante un bloqueo MySQL compartido, limita intentos de login y preinscripción, y revoca todas las sesiones de una cuenta al cerrar sesión, cambiar contraseña, rol o estado. El endpoint `/api/ready` confirma que MySQL está disponible; `/api/health` solo informa que el proceso está vivo.

El bloqueo MySQL serializa las escrituras de agenda por simplicidad y consistencia; para varias sedes con alto volumen conviene reemplazarlo por bloqueos separados por recurso. Los límites de intentos usan memoria del proceso: con varias instancias, configúralos también en el proxy o gateway compartido.

Docker Compose configura MySQL para desarrollo local y publica el puerto solo en `127.0.0.1`; no es una configuración de producción. Para producción usa una cuenta MySQL de mínimo privilegio, secretos propios, HTTPS y `TRUST_PROXY` solo cuando conozcas el número exacto de proxies delante de Express.

Pendiente: Dockerfiles de la aplicación (Compose solo levanta MySQL) y pruebas de rendimiento y seguridad.

Las comprobaciones automáticas se ejecutan con `npm test` en `Fase 2/Codigo/backend` y `npm run lint` más `npm run build` en `Fase 2/Codigo/frontend`. GitHub Actions ejecuta esos pasos en cada push y pull request.

## Estructura

```text
Fase 1/                 Análisis y definición
Fase 2/
 ├─ Codigo/
 │   ├─ backend/        API, reglas de negocio y esquema MySQL
 │   ├─ frontend/       Aplicación React
 │   └─ database/       Datos de prueba
 ├─ Evidencias Grupales/     Documentos del proyecto (diseño, pruebas, manual técnico, informe)
 ├─ Evidencias Individuales/ Diarios de reflexión y autoevaluaciones
 └─ Herramienta Sprints (Apps Script)/  Tablero de sprints sobre Google Sheets
Fase 3/                 Evidencias de cierre
```

## Equipo

| Integrante | Rol |
|---|---|
| Maximiliano Valdebenito | Desarrollo frontend |
| Gabriel Godoy | Base de datos y backend |
| Máximo Ortega | Calidad y seguridad |

Proyecto desarrollado como Portafolio de Título (Capstone) en Duoc UC para la Escuela de Conductores Futuro.
