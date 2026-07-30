# Checklist Plesk — mispapassecasan.es

Usuario: `pleskdigital` (pass en `~/.config/hosting-dv5-plesk.env`, no en git)  
Panel: https://hostingdv5.digitalvalue.es:8443/  
Repo Git: https://github.com/PabloBarraSan/mispapassecasan (público, rama `main`)  
IP hosting Plesk: **217.13.84.160**

## Estado

- [x] Dominio creado en Plesk (`mispapassecasan.es`)
- [x] Git vinculado → `/httpdocs`, deploy automático
- [x] Hook adicional: `mkdir/chmod data/`
- [x] Archivos desplegados + RSVP OK (probado vía IP)
- [ ] **DNS**: el registro A debe apuntar a `217.13.84.160` (ahora apunta a `217.13.93.106` → WordPress ajeno)
- [ ] SSL Let's Encrypt (falla hasta corregir DNS)
- [ ] Webhook GitHub → Plesk (URL en config del repo Git en Plesk)

## Tras corregir DNS

1. Esperar propagación DNS
2. SSL → Instalar Let's Encrypt
3. Abrir https://mispapassecasan.es y probar RSVP
