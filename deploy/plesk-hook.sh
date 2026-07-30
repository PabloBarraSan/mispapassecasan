#!/bin/bash
# Deploy hook para Plesk Git (comandos simples, sin heredoc)
set -e
mkdir -p data
chmod 750 data || true
chmod g+w data 2>/dev/null || true
# .htaccess de denegación si falta
if [ ! -f data/.htaccess ]; then
  printf '%s\n' \
    '<IfModule mod_authz_core.c>' \
    '  Require all denied' \
    '</IfModule>' \
    '<IfModule !mod_authz_core.c>' \
    '  Deny from all' \
    '</IfModule>' > data/.htaccess
fi
echo "Deploy hook OK"
