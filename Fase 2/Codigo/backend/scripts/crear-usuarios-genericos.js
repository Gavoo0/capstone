// Crea (o restablece) tres usuarios genéricos SOLO para desarrollo local.
// Uso: npm run create-generic-users   (lee la conexión desde .env)
require('dotenv').config();
const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

const CLAVE = 'Clave1234';
const USUARIOS = [
    { rut: '17000001-3', nombre: 'Admin', apellido: 'Generico', email: 'admin.generico@futuro.cl', rol: 'ADMINISTRADOR' },
    { rut: '17000002-1', nombre: 'Instructor', apellido: 'Generico', email: 'instructor.generico@futuro.cl', rol: 'INSTRUCTOR' },
    { rut: '17000003-K', nombre: 'Alumno', apellido: 'Generico', email: 'alumno.generico@futuro.cl', rol: 'ALUMNO' }
];

(async () => {
    if (process.env.NODE_ENV === 'production') throw new Error('No se permite en producción.');
    const pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'escuela_conductores'
    });
    try {
        const hash = await bcrypt.hash(CLAVE, 12);
        for (const u of USUARIOS) {
            const [roles] = await pool.query('SELECT ID_ROL FROM roles WHERE NOMBRE_ROL = ?', [u.rol]);
            if (!roles.length) throw new Error(`No existe el rol ${u.rol}.`);
            const [existe] = await pool.query('SELECT ID_USUARIO FROM usuarios WHERE EMAIL = ?', [u.email]);
            let id;
            if (existe.length) {
                id = existe[0].ID_USUARIO;
                await pool.query(
                    'UPDATE usuarios SET PASSWORD_HASH = ?, ID_ROL = ?, ESTADO_ACTIVO = 1, TOKEN_VERSION = TOKEN_VERSION + 1 WHERE ID_USUARIO = ?',
                    [hash, roles[0].ID_ROL, id]
                );
            } else {
                const [r] = await pool.query(
                    `INSERT INTO usuarios (RUT, NOMBRE, APELLIDO, EMAIL, PASSWORD_HASH, ID_ROL, ESTADO_ACTIVO)
                     VALUES (?, ?, ?, ?, ?, ?, 1)`,
                    [u.rut, u.nombre, u.apellido, u.email, hash, roles[0].ID_ROL]
                );
                id = r.insertId;
            }
            if (u.rol === 'ALUMNO') {
                await pool.query(
                    `INSERT INTO alumnos_detalle (ID_USUARIO, ESTADO_PSICOTECNICO, FECHA_EVALUACION_PSICOTECNICA, PORCENTAJE_ASISTENCIA_TEORICA, FECHA_MATRICULA)
                     VALUES (?, 'APROBADO', CURDATE(), 0, CURDATE())
                     ON DUPLICATE KEY UPDATE ESTADO_PSICOTECNICO = 'APROBADO'`,
                    [id]
                );
            }
            console.log(`OK ${u.rol}: ${u.email}`);
        }
    } finally {
        await pool.end();
    }
})().catch((e) => { console.error('Error:', e.message); process.exitCode = 1; });
