#!/bin/bash
# Deploy hook para Plesk Git (post-receive / additional deploy actions)
# Pegar en Plesk → Git → Acciones de despliegue adicionales, o ejecutar tras pull.
set -euo pipefail

ROOT="${PWD}"
# Si Plesk despliega en un subpath, ajusta:
# ROOT="${PWD}/mispapassecasan"

mkdir -p "${ROOT}/data"
chmod 750 "${ROOT}/data" || true
# El usuario del pool PHP debe poder escribir
chmod g+w "${ROOT}/data" 2>/dev/null || true

# Mantener .htaccess de denegación
if [[ ! -f "${ROOT}/data/.htaccess" ]]; then
  cat > "${ROOT}/data/.htaccess" <<'EOF'
<IfModule mod_authz_core.c>
  Require all denied
</IfModule>
<IfModule !mod_authz_core.c>
  Deny from all
</IfModule>
EOF
fi

# No pisar rsvps existentes
touch "${ROOT}/data/.gitkeep"

echo "Deploy hook OK: data/ listo en ${ROOT}"
