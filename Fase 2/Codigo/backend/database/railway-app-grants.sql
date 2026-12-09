-- La imagen de MySQL crea esta cuenta antes de ejecutar los scripts de inicialización.
-- La API y el alta del administrador necesitan acceso a datos, sin permisos de esquema.
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'futuro_app'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON escuela_conductores.* TO 'futuro_app'@'%';
