const { pool } = require('../config/db');

const create = async ({ nombre, rut, correo, telefono, idSede }) => {
    const [sedes] = await pool.query('SELECT ID_SEDE, NOMBRE FROM sedes WHERE ID_SEDE = ?', [idSede]);
    if (!sedes.length) throw Object.assign(new Error('La sede seleccionada no existe.'), { status: 400 });

    const [result] = await pool.query(
        `INSERT INTO preinscripciones (NOMBRE, CONTACTO, SEDE_PREFERIDA, RUT, CORREO, TELEFONO, ID_SEDE)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [nombre, `${correo} / ${telefono}`, sedes[0].NOMBRE, rut, correo, telefono, idSede]
    );
    return { id: result.insertId };
};

// Preinscripciones cuyo RUT aún no tiene cuenta de usuario (una por RUT, la más reciente).
const listPendientes = async () => {
    const [rows] = await pool.query(
        `SELECT p.ID_PREINSCRIPCION, p.NOMBRE, p.RUT, p.CORREO, p.TELEFONO, p.ID_SEDE, p.CREADO_EN
         FROM preinscripciones p
         WHERE p.ID_PREINSCRIPCION = (SELECT MAX(p2.ID_PREINSCRIPCION) FROM preinscripciones p2 WHERE p2.RUT = p.RUT)
           AND NOT EXISTS (SELECT 1 FROM usuarios u WHERE u.RUT = p.RUT OR u.EMAIL = p.CORREO)
         ORDER BY p.CREADO_EN DESC
         LIMIT 200`
    );
    return rows;
};

module.exports = { create, listPendientes };
