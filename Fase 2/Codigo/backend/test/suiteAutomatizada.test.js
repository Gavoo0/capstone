// Suite de 234 pruebas automatizadas (sin base de datos): validaciones y reglas de agenda.
// Ejecutar con: npm test   (o solo esta suite: node --test test/suiteAutomatizada.test.js)
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const v = require('../src/utils/validaciones');
const r = require('../src/utils/reservaAlumno');

// Dígito verificador del RUT (módulo 11) para generar casos válidos sin escribirlos a mano
const dvDe = (cuerpo) => {
    let suma = 0; let mult = 2;
    for (let i = String(cuerpo).length - 1; i >= 0; i--) { suma += Number(String(cuerpo)[i]) * mult; mult = mult === 7 ? 2 : mult + 1; }
    const res = 11 - (suma % 11);
    return res === 11 ? '0' : res === 10 ? 'K' : String(res);
};
// "Ahora" fijo: martes 1/12/2026 09:00 hora de Chile (UTC-3)
const AHORA = new Date('2026-12-01T12:00:00Z');

describe('RUT válidos', () => {
    for (let i = 0; i < 40; i++) {
        const cuerpo = String(7000000 + i * 487351).slice(0, 8);
        const rut = `${cuerpo}-${dvDe(cuerpo)}`;
        test(`acepta ${rut}`, () => assert.equal(v.rutValido(rut), true));
    }
});

describe('RUT con dígito verificador incorrecto', () => {
    for (let i = 0; i < 20; i++) {
        const cuerpo = String(8000000 + i * 391337).slice(0, 8);
        const malo = dvDe(cuerpo) === '1' ? '2' : '1';
        test(`rechaza ${cuerpo}-${malo}`, () => assert.equal(v.rutValido(`${cuerpo}-${malo}`), false));
    }
});

describe('RUT con formato inválido', () => {
    const malos = ['', ' ', 'abc', '1-9', '123', '12.34.567-8', '12345678', '12.345.678-', '--', '12 345 678-5x',
        '0', 'K', '123456789012-3', '12.345.67-8', null];
    malos.forEach((txt) => test(`rechaza ${JSON.stringify(txt)}`, () => assert.equal(v.rutValido(txt), false)));
});

describe('Formato de RUT', () => {
    const casos = [['12345678-5', '12.345.678-5'], ['123456785', '12.345.678-5'], ['12.345.678-5', '12.345.678-5'],
        ['9.999.999-3', '9.999.999-3'], ['17000003-k', '17.000.003-K']];
    casos.forEach(([ent, sal]) => test(`formatearRut(${ent})`, () => assert.equal(v.formatearRut(ent), sal)));
    const norm = [['12.345.678-5', '12345678-5'], ['123456785', '12345678-5'], ['17.000.003-k', '17000003-K'],
        ['9.999.999-3', '9999999-3'], [' 12345678-5 ', '12345678-5']];
    norm.forEach(([ent, sal]) => test(`normalizarRut(${ent})`, () => assert.equal(v.normalizarRut(ent), sal)));
});

describe('Correo', () => {
    ['admin.generico@futuro.cl', 'a@b.cl', 'nombre.apellido@duoc.cl', 'x_y-z@dominio.com', 'u+tag@correo.org',
        'alumno1@futuro.cl', 'M@M.CL', 'test@sub.dominio.cl', 'persona@correo.net', 'ok@futuro.education']
        .forEach((c) => test(`acepta ${c}`, () => assert.equal(v.correoValido(c), true)));
    ['', 'sinarroba.cl', '@futuro.cl', 'a@', 'a@b', 'a b@c.cl', 'a@b.c', 'a@@b.cl', 'a@b..', null]
        .forEach((c) => test(`rechaza ${JSON.stringify(c)}`, () => assert.equal(v.correoValido(c), false)));
});

describe('Celular chileno', () => {
    ['912345678', '+56912345678', '56 9 1234 5678', '9 8765 4321', '+56 9 9999 9999', '988887777', '911111111', '+56900000000']
        .forEach((c) => test(`acepta ${c}`, () => assert.equal(v.celularValido(c), true)));
    ['', '812345678', '91234567', '9123456789', 'abcdefghi', '+5691234567', '22345678', null]
        .forEach((c) => test(`rechaza ${JSON.stringify(c)}`, () => assert.equal(v.celularValido(c), false)));
});

describe('Nombres', () => {
    ['Juan', 'María José', 'Peña', "O'Higgins", 'Ana-Lucía', 'Núñez', 'De la Cruz', 'Ñandú']
        .forEach((n) => test(`acepta ${n}`, () => assert.equal(v.nombreValido(n), true)));
    ['', 'A', 'Juan123', 'Juan_', '  ', '<script>', 'x'.repeat(61), null]
        .forEach((n) => test(`rechaza ${JSON.stringify(n)}`, () => assert.equal(v.nombreValido(n), false)));
});

describe('Fechas, horas e intervalos', () => {
    ['2026-12-07', '2026-02-28', '2028-02-29', '2026-01-01', '2026-12-31']
        .forEach((f) => test(`fecha válida ${f}`, () => assert.equal(v.fechaValida(f), true)));
    ['2026-02-30', '2026-13-01', '2027-02-29', '07-12-2026', '']
        .forEach((f) => test(`fecha inválida ${JSON.stringify(f)}`, () => assert.equal(v.fechaValida(f), false)));
    ['00:00', '09:40', '13:00', '23:59'].forEach((h) => test(`hora válida ${h}`, () => assert.equal(v.horaValida(h), true)));
    ['24:00', '9:40', '12:60', 'abc'].forEach((h) => test(`hora inválida ${h}`, () => assert.equal(v.horaValida(h), false)));
    test('intervalo válido', () => assert.equal(v.intervaloAgendaValido('2026-12-07', '09:40', '10:20'), true));
    test('intervalo invertido', () => assert.equal(v.intervaloAgendaValido('2026-12-07', '10:20', '09:40'), false));
    test('intervalo de largo cero', () => assert.equal(v.intervaloAgendaValido('2026-12-07', '09:40', '09:40'), false));
});

describe('Vehículos', () => {
    ['Toyota', 'Corolla 1.8', 'Hyundai i10', 'Kia Rio/Sedán'].forEach((t) => test(`texto válido ${t}`, () => assert.equal(v.textoVehiculoValido(t), true)));
    ['', '   ', '<b>x</b>'].forEach((t) => test(`texto inválido ${JSON.stringify(t)}`, () => assert.equal(v.textoVehiculoValido(t), false)));
    [1990, 2020, new Date().getFullYear()].forEach((a) => test(`año válido ${a}`, () => assert.equal(v.anioVehiculoValido(a), true)));
});

describe('Bloques de 40 minutos: lunes a jueves, 13 bloques', () => {
    const FECHA = '2026-12-07'; // lunes
    const bloques = r.bloquesDelDia(FECHA);
    test('hay 13 bloques', () => assert.equal(bloques.length, 13));
    bloques.slice(0, 12).forEach((b, i) => test(`bloque ${i + 1} (${b.inicio}-${b.fin}) se puede reservar`, () =>
        assert.equal(r.validarSolicitud({ fecha: FECHA, horaInicio: b.inicio, horaFin: b.fin }, AHORA), null)));
});

describe('Bloques de 40 minutos: viernes, 11 bloques', () => {
    const FECHA = '2026-12-11'; // viernes
    const bloques = r.bloquesDelDia(FECHA);
    test('hay 11 bloques', () => assert.equal(bloques.length, 11));
    bloques.forEach((b, i) => test(`bloque ${i + 1} (${b.inicio}-${b.fin}) se puede reservar`, () =>
        assert.equal(r.validarSolicitud({ fecha: FECHA, horaInicio: b.inicio, horaFin: b.fin }, AHORA), null)));
});

describe('Estructura de los bloques', () => {
    test('duración de 40 minutos', () => assert.equal(r.DURACION_BLOQUE_MINUTOS, 40));
    test('lunes a jueves empieza 09:40', () => assert.equal(r.bloquesDelDia('2026-12-08')[0].inicio, '09:40'));
    test('lunes a jueves termina 20:20', () => assert.equal(r.bloquesDelDia('2026-12-09').at(-1).fin, '20:20'));
    test('viernes termina 19:00', () => assert.equal(r.bloquesDelDia('2026-12-11').at(-1).fin, '19:00'));
    test('sábado sin bloques', () => assert.deepEqual(r.bloquesDelDia('2026-12-12'), []));
    test('domingo sin bloques', () => assert.deepEqual(r.bloquesDelDia('2026-12-13'), []));
    test('no hay clases entre 13:00 y 15:00', () =>
        assert.ok(r.bloquesDelDia('2026-12-07').every((b) => b.fin <= '13:00' || b.inicio >= '15:00')));
    test('bloques consecutivos sin solaparse', () => {
        const b = r.bloquesDelDia('2026-12-07');
        for (let i = 1; i < b.length; i++) assert.ok(b[i].inicio >= b[i - 1].fin);
    });
});

describe('Solicitudes rechazadas', () => {
    const pide = (fecha, horaInicio, horaFin) => r.validarSolicitud({ fecha, horaInicio, horaFin }, AHORA);
    ['2026-12-12', '2026-12-13', '2026-12-19', '2026-12-20'].forEach((f) =>
        test(`fin de semana ${f}`, () => assert.match(pide(f, '09:40', '10:20'), /lunes a viernes/)));
    [['09:00', '09:40'], ['09:40', '11:10'], ['13:00', '13:40'], ['14:00', '14:40'], ['20:20', '21:00'], ['10:00', '10:40'], ['09:40', '10:00'], ['15:00', '16:30']]
        .forEach(([i, f]) => test(`horario fuera de bloque ${i}-${f}`, () => assert.match(pide('2026-12-07', i, f), /bloques de clase/)));
    test('viernes 19:00-19:40 no existe', () => assert.match(pide('2026-12-11', '19:00', '19:40'), /bloques de clase/));
    test('viernes 19:20-20:00 no existe', () => assert.match(pide('2026-12-11', '19:20', '20:00'), /bloques de clase/));
    ['2026-02-30', '07-12-2026', '', 'hoy'].forEach((f) => test(`fecha mal escrita ${JSON.stringify(f)}`, () => assert.match(pide(f, '09:40', '10:20'), /fecha no es válida/)));
    test('fecha pasada', () => assert.match(pide('2026-11-30', '09:40', '10:20'), /pasadas/));
    test('mismo día con menos de 2 horas', () => assert.match(pide('2026-12-01', '10:20', '11:00'), /2 horas/));
    test('mismo día con más de 2 horas', () => assert.equal(pide('2026-12-01', '15:00', '15:40'), null));
    test('más de 30 días adelante', () => assert.match(pide('2027-01-12', '09:40', '10:20'), /30 días/));
    test('exactamente 30 días adelante', () => assert.equal(pide('2026-12-31', '09:40', '10:20'), null));
});

describe('Asignación de vehículo e instructor', () => {
    const base = { fecha: '2026-12-07', horaInicio: '09:40', horaFin: '10:20' };
    const vehiculos = [{ ID_VEHICULO: 1 }, { ID_VEHICULO: 2 }];
    const instructores = [{ ID_USUARIO: 10 }, { ID_USUARIO: 11 }];
    const clase = (v, i, ini, fin, estado = 'AGENDADA') => ({ FECHA: base.fecha, HORA_INICIO: ini, HORA_FIN: fin, ID_VEHICULO: v, ID_INSTRUCTOR: i, ESTADO: estado });
    test('sin choques elige el primer vehículo e instructor', () =>
        assert.deepEqual(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [], bloqueos: [] }), { idVehiculo: 1, idInstructor: 10 }));
    test('vehículo ocupado pasa al siguiente', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [clase(1, 10, '09:40', '10:20')], bloqueos: [] }).idVehiculo, 2));
    test('instructor ocupado pasa al siguiente', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [clase(1, 10, '09:40', '10:20')], bloqueos: [] }).idInstructor, 11));
    test('sin vehículos libres devuelve null', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [clase(1, 10, '09:40', '10:20'), clase(2, 11, '09:40', '10:20')], bloqueos: [] }), null));
    test('clase cancelada no bloquea', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [clase(1, 10, '09:40', '10:20', 'CANCELADA')], bloqueos: [] }).idVehiculo, 1));
    test('clase en otro horario no bloquea', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [clase(1, 10, '10:20', '11:00')], bloqueos: [] }).idVehiculo, 1));
    test('bloqueo de vehículo lo excluye', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [], bloqueos: [{ FECHA: base.fecha, HORA_INICIO: '09:00', HORA_FIN: '11:00', ID_VEHICULO: 1 }] }).idVehiculo, 2));
    test('bloqueo de instructor lo excluye', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [], bloqueos: [{ FECHA: base.fecha, HORA_INICIO: '09:00', HORA_FIN: '11:00', ID_INSTRUCTOR: 10 }] }).idInstructor, 11));
    test('reparte carga: elige al instructor con menos clases', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [clase(2, 10, '15:00', '15:40')], bloqueos: [] }).idInstructor, 11));
    test('seCruzan detecta solapamiento por fecha distinta', () =>
        assert.equal(r.buscarAsignacion({ ...base, vehiculos, instructores, clases: [{ ...clase(1, 10, '09:40', '10:20'), FECHA: '2026-12-08' }], bloqueos: [] }).idVehiculo, 1));
});
