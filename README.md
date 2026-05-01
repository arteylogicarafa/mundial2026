# ⚽ Mundial 2026 — PWA de Pronósticos

Aplicación Web Progresiva para pronosticar los partidos del Mundial de Fútbol FIFA 2026.

---

## 🗂️ Estructura del Proyecto

```
mundial2026/
├── public/                  ← Raíz pública del servidor web
│   ├── index.html
│   ├── manifest.json
│   ├── service-worker.js
│   ├── .htaccess
│   ├── css/
│   │   └── app.css
│   ├── js/
│   │   ├── app.js           ← Punto de entrada (ES Modules)
│   │   ├── api.js           ← Cliente fetch / estado global
│   │   └── views.js         ← Renderizado de vistas
│   └── icons/               ← Iconos PWA (generados)
│
├── api/                     ← Endpoints REST PHP
│   ├── .htaccess
│   ├── db.php               ← Conexión PDO (incluir en todos los endpoints)
│   ├── helpers.php          ← Utilidades: json(), requireAuth(), calcularPuntos()
│   ├── register.php         ← POST /api/register.php
│   ├── login.php            ← POST /api/login.php
│   ├── logout.php           ← POST /api/logout.php
│   ├── perfil.php           ← GET  /api/perfil.php
│   ├── grupos.php           ← GET  /api/grupos.php
│   ├── partidos.php         ← GET  /api/partidos.php[?fase=&grupo=]
│   ├── prediccion.php       ← POST /api/prediccion.php
│   ├── ranking.php          ← GET  /api/ranking.php
│   └── resultados.php       ← POST /api/resultados.php (solo admin)
│
├── database.sql             ← SQL completo con datos del Mundial
└── generate_icons.py        ← Script para regenerar iconos PWA
```

---

## 🚀 Instalación en Hosting Compartido

### 1. Base de Datos

1. Crear una base de datos MySQL desde cPanel o similar.
2. Importar `database.sql` desde phpMyAdmin.
3. Anotar: host, nombre BD, usuario, contraseña.

### 2. Configuración PHP

Editar `api/db.php` con tus credenciales:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'tu_base_de_datos');
define('DB_USER', 'tu_usuario');
define('DB_PASS', 'tu_contraseña');
```

> **Alternativa recomendada en producción:** usa variables de entorno vía un archivo `.env` (no subido al repo) o desde la configuración del servidor.

### 3. Subir Archivos

Estructura en el servidor:

```
public_html/           ← o tu dominio
├── index.html
├── manifest.json
├── service-worker.js
├── .htaccess
├── css/
├── js/
├── icons/
└── api/               ← carpeta api en raíz pública
```

> ⚠️ La carpeta `api/` debe estar **dentro** de `public_html/` para que las rutas `/api/endpoint.php` funcionen correctamente.

### 4. Permisos

```bash
chmod 644 api/*.php
chmod 755 api/
chmod 644 public/*.html public/*.json public/*.js
```

### 5. HTTPS (obligatorio para PWA)

- Activar SSL en cPanel (Let's Encrypt gratuito).
- Descomentar el redirect HTTPS en `public/.htaccess`.
- En `api/helpers.php`, cambiar `'secure' => false` a `'secure' => true`.

---

## 🔑 Crear Usuario Admin

Ejecuta en MySQL:

```sql
UPDATE usuarios SET es_admin = 1 WHERE email = 'tu@email.com';
```

---

## ⚽ Sistema de Puntos

| Fase            | Puntos por acierto exacto |
|-----------------|--------------------------|
| Grupos          | 1 pto                    |
| 16avos de Final | 2 pts                    |
| Octavos         | 3 pts                    |
| Cuartos         | 4 pts                    |
| Semifinal       | 5 pts                    |
| 3er Puesto      | 5 pts                    |
| **Final**       | **10 pts**               |

Solo el marcador **exacto** otorga puntos.

---

## 📡 API REST — Referencia Rápida

| Método | Endpoint              | Auth     | Descripción                        |
|--------|-----------------------|----------|------------------------------------|
| POST   | `/api/register.php`   | —        | Registro de nuevo usuario          |
| POST   | `/api/login.php`      | —        | Login (inicia sesión PHP)          |
| POST   | `/api/logout.php`     | Usuario  | Cierra sesión                      |
| GET    | `/api/perfil.php`     | Usuario  | Datos del usuario autenticado      |
| GET    | `/api/grupos.php`     | Usuario  | Grupos con equipos                 |
| GET    | `/api/partidos.php`   | Usuario  | Partidos + predicción del usuario  |
| POST   | `/api/prediccion.php` | Usuario  | Guardar/actualizar pronóstico      |
| GET    | `/api/ranking.php`    | Usuario  | Ranking global (top 100)           |
| POST   | `/api/resultados.php` | **Admin**| Registrar resultado + calcular pts |

### Ejemplo: registrar resultado (admin)

```bash
curl -X POST https://tudominio.com/api/resultados.php \
  -H "Content-Type: application/json" \
  -b "PHPSESSID=tu_session_id" \
  -d '{"partido_id": 1, "goles1": 2, "goles2": 0}'
```

---

## 📱 PWA — Instalación en móvil

- **Android (Chrome):** aparece el banner automático o usar "Añadir a pantalla de inicio".
- **iOS (Safari):** Compartir → "Añadir a pantalla de inicio".

---

## 🔒 Seguridad Implementada

- ✅ PDO con prepared statements (protección SQL Injection)
- ✅ `password_hash()` / `password_verify()` con bcrypt cost 12
- ✅ Validación en frontend y backend
- ✅ `session_regenerate_id()` en login (previene session fixation)
- ✅ Cookies HttpOnly + SameSite=Strict
- ✅ Headers de seguridad vía .htaccess
- ✅ Rutas sensibles (db.php, helpers.php) bloqueadas
- ✅ Partidos bloqueados automáticamente al registrar resultado

---

## 🛠️ Desarrollo Local

Requiere PHP 8+ con extensiones: `pdo`, `pdo_mysql`, `mbstring`.

```bash
# Levantar servidor de desarrollo
cd public/
php -S localhost:8080

# En otra terminal, asegúrate de que la API esté accesible
# Ajusta API_BASE en js/api.js si es necesario
```

---

## 📅 Calendario

El Mundial comienza el **11 de junio de 2026** con México vs Sudáfrica en el Estadio Ciudad de México.

La Final es el **19 de julio de 2026** en el Estadio Nueva York / Nueva Jersey.

El calendario completo con los 104 partidos está insertado en `database.sql`.
