# Checklist Plesk — mispapassecasan.es

Usuario: `pleskdigital` (pass en `~/.config/hosting-dv5-plesk.env`)  
Panel: https://hostingdv5.digitalvalue.es:8443/  
Repo: https://github.com/PabloBarraSan/mispapassecasan (`main`)  
IP Plesk: **217.13.84.160**

## Hecho

- [x] Dominio + Git → `/httpdocs`
- [x] **Deploy: GitHub Actions → FTPS** (`.github/workflows/deploy.yml`). Cada push a `main` sube los ficheros a `httpdocs` sin borrar nada (`data/` y `uploads/` se conservan). Secretos `FTP_USER` y `FTP_PASSWORD` en GitHub.
- [ ] Plesk Git NO puede desplegar: el servidor no conecta con github.com (timeout a todas sus IPs, 2026-12-07). El webhook de Plesk sigue dado de alta pero falla; si el proveedor desbloquea GitHub, volvería a funcionar
- [x] Hook: `mkdir/chmod data/`
- [x] DNS A → `217.13.84.160`
- [x] SSL Let's Encrypt (mispapassecasan.es + www), redirect HTTP→HTTPS
- [x] RSVP OK en producción (`data/` protegido)
- [x] Avisos de confirmación por SMTP autenticado (`mail()` de PHP no entrega en este servidor). Credenciales en `httpdocs/data/smtp.json` (fuera de Git; copia local en `~/.config/mispapassecasan-smtp.json`). Destinatario: Ajustes del admin (`data/boda_config.json` → `notify_to`). Log en `data/mail.log`

## Pendiente de contenido

- [ ] Fecha/lugar reales, IBAN, textos finales en `js/config.js`
- [ ] Fotos reales en `assets/images/` + rutas en `config.gallery` / `heroImage`
- [ ] (Fase 2) Subida de fotos por invitados

## Ver RSVPs

Plesk → Archivos → `httpdocs/data/` → `rsvps.sqlite` o `rsvps.json`

## Propuesta privada (/propuesta/)

- Configurador para Fran y Bea: estilo, fotos, datos, programa y formulario en modo prueba.
- Enlace: `https://mispapassecasan.es/propuesta/#k=<clave>`. La clave está en `deploy/propuesta-key.local` (no va a Git); en `propuesta/api.php` solo va su SHA-256.
- Datos en `data/propuesta/` (privado, fuera de Git).
