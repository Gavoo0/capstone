// Prueba de carga simple (sin dependencias): N usuarios simultáneos contra el backend local.
// Uso:  node scripts/prueba-carga.js [--url http://localhost:4000] [--concurrencia 200] [--total 2000]
//       [--email admin.generico@futuro.cl] [--clave Clave1234]
// Solo para desarrollo: por seguridad se niega a apuntar a un servidor que no sea local.
const { performance } = require('node:perf_hooks');

const arg = (nombre, defecto) => {
    const i = process.argv.indexOf(`--${nombre}`);
    return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : defecto;
};
const BASE = arg('url', 'http://localhost:4000').replace(/\/$/, '');
const CONCURRENCIA = Number(arg('concurrencia', 200));
const TOTAL = Number(arg('total', 2000));
const EMAIL = arg('email', 'admin.generico@futuro.cl');
const CLAVE = arg('clave', 'Clave1234');

const host = new URL(BASE).hostname;
if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)) {
    console.error('Por seguridad esta prueba solo se ejecuta contra localhost.');
    process.exit(1);
}

const percentil = (ordenado, p) => ordenado.length ? ordenado[Math.min(ordenado.length - 1, Math.ceil((p / 100) * ordenado.length) - 1)] : 0;

async function escenario(nombre, ruta, headers = {}) {
    const tiempos = [];
    const estados = {};
    let enviados = 0;
    const inicio = performance.now();

    const trabajador = async () => {
        while (enviados < TOTAL) {
            enviados += 1;
            const t0 = performance.now();
            let estado;
            try {
                const res = await fetch(`${BASE}${ruta}`, { headers, signal: AbortSignal.timeout(30000) });
                await res.arrayBuffer();
                estado = res.status;
            } catch (e) {
                estado = e.name === 'TimeoutError' ? 'timeout' : 'error_conexion';
            }
            tiempos.push(performance.now() - t0);
            estados[estado] = (estados[estado] || 0) + 1;
        }
    };

    await Promise.all(Array.from({ length: CONCURRENCIA }, trabajador));
    const seg = (performance.now() - inicio) / 1000;
    const ord = tiempos.sort((a, b) => a - b);
    const ok = Object.entries(estados).filter(([e]) => /^2/.test(e)).reduce((s, [, n]) => s + n, 0);
    return {
        escenario: nombre,
        ruta,
        solicitudes: tiempos.length,
        exito: `${((ok / tiempos.length) * 100).toFixed(1)}%`,
        'req/s': Math.round(tiempos.length / seg),
        'p50 ms': Math.round(percentil(ord, 50)),
        'p95 ms': Math.round(percentil(ord, 95)),
        'p99 ms': Math.round(percentil(ord, 99)),
        'max ms': Math.round(ord[ord.length - 1] || 0),
        estados: JSON.stringify(estados)
    };
}

(async () => {
    console.log(`Servidor: ${BASE} | simultáneos: ${CONCURRENCIA} | solicitudes por escenario: ${TOTAL}\n`);
    try {
        const r = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(5000) });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
    } catch (e) {
        console.error(`No se pudo conectar con ${BASE}/api/health (${e.message}). ¿Está corriendo "npm run dev"?`);
        process.exit(1);
    }

    // Un único inicio de sesión (el login tiene límite de intentos a propósito y no se somete a carga).
    let auth = {};
    try {
        const res = await fetch(`${BASE}/api/usuarios/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identificador: EMAIL, email: EMAIL, password: CLAVE })
        });
        const datos = await res.json().catch(() => ({}));
        const token = datos.token || datos.data?.token;
        if (token) auth = { Authorization: `Bearer ${token}` };
        else console.warn(`Login no disponible (HTTP ${res.status}); se omiten las rutas privadas.\n`);
    } catch (e) {
        console.warn(`Login falló (${e.message}); se omiten las rutas privadas.\n`);
    }

    const resultados = [];
    const plan = [
        ['Frontend (página)', '/'],
        ['API viva', '/api/health'],
        ['API + MySQL', '/api/ready'],
        ['Sedes (pública, BD)', '/api/sedes']
    ];
    if (auth.Authorization) plan.push(['Alumnos (privada, BD)', '/api/alumnos'], ['Vehículos (privada, BD)', '/api/vehiculos']);

    for (const [nombre, ruta] of plan) {
        process.stdout.write(`Ejecutando: ${nombre}... `);
        const r = await escenario(nombre, ruta, ruta.startsWith('/api/alumnos') || ruta.startsWith('/api/vehiculos') ? auth : {});
        resultados.push(r);
        console.log(`${r['req/s']} req/s, p95 ${r['p95 ms']} ms`);
    }
    console.log('');
    console.table(resultados.map(({ estados, ...resto }) => resto));
    console.log('Códigos de estado por escenario:');
    resultados.forEach((r) => console.log(` - ${r.escenario}: ${r.estados}`));
})();
