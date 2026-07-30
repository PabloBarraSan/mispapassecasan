# mispapassecasan.es

Web de boda de **Fran & Bea** (con **Luca**). Estática + RSVP en PHP. Sin CMS.

## Editar contenido

Todo lo editable está en [`js/config.js`](js/config.js):

- Nombres, tagline, fecha, lugares, IBAN, textos, FAQ, galería
- Fecha ISO en `weddingDate` (cuenta atrás)
- `heroImage` opcional: ruta a foto de fondo del hero

## Desarrollo local

```bash
cd mispapassecasan
# Solo frontend (RSVP fallará sin PHP):
python3 -m http.server 8080

# Con RSVP:
php -S localhost:8080
```

Abre http://localhost:8080

## RSVP

- Endpoint: `POST /api/rsvp.php` (JSON)
- Guarda en `data/rsvps.sqlite` (si hay `pdo_sqlite`) o `data/rsvps.json`
- `data/` bloqueado por `.htaccess`
- Rate limit: 8 envíos/IP/hora
- Honeypot campo `website`
- Aviso email opcional: variable de entorno `RSVP_NOTIFY_EMAIL`

Exportar confirmaciones: copia el sqlite/json del servidor (FTP/SSH) o consulta SQLite.

## Deploy en Plesk (Git)

1. Dominio `mispapassecasan.es` con document root apuntando al **contenido de esta carpeta** (`index.html` en la raíz del docroot).
2. **Git** del sitio → repositorio remoto (GitHub/GitLab) y rama `main` (o la que uséis).
3. Si el repo es el monorepo `experimentos`, configura el path de despliegue a `mispapassecasan/` **o** usa un repo solo para esta web.
4. Acciones de despliegue adicionales — pegar el contenido de [`deploy/plesk-hook.sh`](deploy/plesk-hook.sh) (o ejecutarlo tras cada pull).
5. SSL → Let’s Encrypt.
6. Probar: abrir la web, enviar un RSVP de prueba, comprobar que aparece en `data/`.

### Hook (resumen)

```bash
mkdir -p data && chmod 750 data && chmod g+w data
```

## Estructura

```
index.html
js/           # app + secciones + config
api/rsvp.php
data/         # RSVPs (gitignore)
assets/
deploy/plesk-hook.sh
```
