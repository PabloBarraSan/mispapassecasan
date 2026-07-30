# Checklist Plesk — mispapassecasan.es

Usuario: `pleskdigital` (pass en `~/.config/hosting-dv5-plesk.env`)  
Panel: https://hostingdv5.digitalvalue.es:8443/  
Repo: https://github.com/PabloBarraSan/mispapassecasan (`main`)  
IP Plesk: **217.13.84.160**

## Hecho

- [x] Dominio + Git → `/httpdocs` (deploy automático)
- [x] Hook: `mkdir/chmod data/`
- [x] DNS A → `217.13.84.160`
- [x] SSL Let's Encrypt (mispapassecasan.es + www), redirect HTTP→HTTPS
- [x] RSVP OK en producción (`data/` protegido)

## Pendiente de contenido

- [ ] Fecha/lugar reales, IBAN, textos finales en `js/config.js`
- [ ] Fotos reales en `assets/images/` + rutas en `config.gallery` / `heroImage`
- [ ] (Fase 2) Subida de fotos por invitados

## Ver RSVPs

Plesk → Archivos → `httpdocs/data/` → `rsvps.sqlite` o `rsvps.json`
