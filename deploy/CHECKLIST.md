# Checklist Plesk — mispapassecasan.es

Usuario: `pleskdigital`  
Panel: https://hostingdv5.digitalvalue.es:8443/  
Repo Git: https://github.com/PabloBarraSan/mispapassecasan (privado, rama `main`)

## Estado observado (2026-07-30)

- DNS de `mispapassecasan.es` → `217.13.93.106`
- HTTP/HTTPS responde con **redirect WordPress** a `administracionesgrande.com`
- Hay que crear/asignar el dominio correctamente en Plesk (o quitar el redirect WP) antes de servir esta web

## Pasos cuando haya pass

1. Login Plesk → Sitios web y dominios
2. Añadir o abrir `mispapassecasan.es`
3. Document root = carpeta con `index.html` de este proyecto (no el WP ajeno)
4. Git → añadir remoto (repo con esta carpeta en raíz **o** path `mispapassecasan/`)
5. Rama de deploy + “Pull on webhook” si aplica
6. Acciones adicionales: contenido de `deploy/plesk-hook.sh`
7. SSL Let’s Encrypt para `mispapassecasan.es` (+ www si existe)
8. PHP: asegurar `pdo_sqlite` o al menos escritura en `data/`
9. Pull → abrir web → RSVP de prueba → verificar `data/rsvps.*`

## Hook a pegar

```bash
mkdir -p data
chmod 750 data || true
chmod g+w data 2>/dev/null || true
```

(Ver script completo en `plesk-hook.sh`.)
