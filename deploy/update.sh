#!/usr/bin/env bash
# Serverda yangi versiyani o'rnatish: sudo bash /home/ombor/app/deploy/update.sh
set -euo pipefail
cd /home/ombor/app
sudo -u ombor git pull --ff-only
sudo -u ombor npm ci --no-audit --no-fund
sudo -u ombor npm run build
sudo -u ombor env NODE_ENV=production npm run db:migrate
systemctl restart ombor
sleep 2
systemctl is-active ombor && curl -fsS http://127.0.0.1:4000/api/health && echo " — yangilandi"
