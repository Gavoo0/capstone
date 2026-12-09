FROM mysql:8.0

ENV MYSQL_DATABASE=escuela_conductores \
    MYSQL_USER=futuro_app \
    MYSQL_ROOT_HOST=localhost

COPY init/ /docker-entrypoint-initdb.d/
COPY railway-app-grants.sql /docker-entrypoint-initdb.d/006_railway_app_grants.sql

# Limita el uso de memoria de MySQL para el entorno de demostración.
CMD ["mysqld", "--lower_case_table_names=1", "--character-set-server=utf8mb4", "--collation-server=utf8mb4_unicode_ci", "--innodb-buffer-pool-size=67108864", "--performance-schema=OFF"]
