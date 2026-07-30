# mispapassecasan.es

Web de boda de **Fran & Bea** (con **Luca**). Estática + PHP (RSVP, fotos, admin).

## Contenido público

Editable en [`js/config.js`](js/config.js): nombres, fecha, lugares, IBAN, textos, FAQ, galería propia.

## Admin (confirmaciones + fotos)

1. Abre **https://mispapassecasan.es/admin/** (primera vez: `/admin/setup.php` para crear contraseña).
2. **Confirmaciones**: listado + descarga CSV.
3. **Fotos**: aprueba o borra subidas de invitados (hasta aprobar no son públicas).

La contraseña se guarda hasheada en `data/admin_auth.json` (no va a Git).

## Datos

Todo en SQLite `data/wedding.sqlite` (migra RSVPs antiguos si existen):

| Tabla   | Uso                                      |
|---------|------------------------------------------|
| `rsvps` | Confirmaciones de asistencia             |
| `photos`| Fotos de invitados (`approved` 0/1)      |

- Pendientes: `uploads/pending/` (no públicas por URL)
- Aprobadas: `uploads/` (visibles en la web)
- `data/` bloqueado por `.htaccess`

## API

- `POST /api/rsvp.php` — JSON RSVP
- `POST /api/upload.php` — multipart foto (JPG/PNG/WebP ≤ 5 MB)
- `GET /api/photos.php` — fotos aprobadas

## Desarrollo local

```bash
cd mispapassecasan
php -S localhost:8080
```

## Deploy Plesk

Repo: https://github.com/PabloBarraSan/mispapassecasan · rama `main` · docroot = raíz del repo.

Hook: [`deploy/plesk-hook.sh`](deploy/plesk-hook.sh) (`data/` + `uploads/` escribibles).
