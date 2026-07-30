#!/bin/bash
# Deploy hook para Plesk Git
set -e
mkdir -p data uploads uploads/pending
chmod 750 data || true
chmod g+w data 2>/dev/null || true
chmod 755 uploads uploads/pending || true
chmod g+w uploads uploads/pending 2>/dev/null || true
echo Deploy hook OK
