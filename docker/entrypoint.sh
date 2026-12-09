#!/bin/sh
set -e
# Apache ecoute sur le port donne par l'hebergeur (PORT), sinon 80
PORT="${PORT:-80}"
sed -ri "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:80>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

echo "Attente de la base de donnees..."
i=0
until php /var/www/html/docker/init-db.php; do
  i=$((i+1)); [ "$i" -gt 30 ] && echo "Base indisponible" && exit 1
  sleep 3
done
php /var/www/html/database/seed.php || true
exec "$@"
