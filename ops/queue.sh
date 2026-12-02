#!/bin/sh
set -e

php /opt/apps/tanirantai/artisan queue:work --verbose --tries=3 --timeout=90
