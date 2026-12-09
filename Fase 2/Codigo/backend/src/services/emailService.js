const nodemailer = require('nodemailer');
const { correoValido } = require('../utils/validaciones');

const BREVO_URL = 'https://api.brevo.com/v3';
const RESET_SUBJECT = 'Restablecer contraseña · Escuela Futuro';

const getProvider = () => {
    const provider = (process.env.MAIL_PROVIDER || 'smtp').trim().toLowerCase();
    if (provider !== 'smtp' && provider !== 'brevo') {
        throw new Error('MAIL_PROVIDER debe ser smtp o brevo.');
    }
    return provider;
};

const brevoRequest = async (path, body) => {
    const apiKey = process.env.BREVO_API_KEY?.trim();
    const sender = process.env.MAIL_FROM?.trim();
    if (!apiKey || !correoValido(sender)) {
        throw new Error('Configura BREVO_API_KEY y MAIL_FROM con el correo verificado en Brevo.');
    }

    const headers = { 'api-key': apiKey, accept: 'application/json' };
    if (body !== undefined) headers['content-type'] = 'application/json';

    let response;
    try {
        response = await fetch(BREVO_URL + path, {
            method: body === undefined ? 'GET' : 'POST',
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            redirect: 'error',
            signal: AbortSignal.timeout(10_000)
        });
    } catch {
        throw new Error('No se pudo conectar con la API de Brevo.');
    }

    await response.body?.cancel();
    if (!response.ok) throw new Error(`Brevo rechazó la solicitud (HTTP ${response.status}).`);
};

const configured = () => Boolean(process.env.MAIL_HOST && process.env.MAIL_FROM);

const createTransporter = () => {
    if (!configured()) return null;
    const auth = process.env.MAIL_USER && process.env.MAIL_PASSWORD
        ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASSWORD }
        : undefined;
    return nodemailer.createTransport({
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT || 587),
        secure: process.env.MAIL_SECURE === 'true',
        auth,
        requireTLS: process.env.MAIL_SECURE !== 'true'
    });
};

const sendPasswordReset = async (to, url) => {
    const text = `Solicitaste cambiar tu contraseña. Abre este enlace dentro de 20 minutos: ${url}\nSi no realizaste esta solicitud, ignora este correo.`;

    if (getProvider() === 'brevo') {
        await brevoRequest('/smtp/email', {
            sender: { name: 'Escuela Futuro', email: process.env.MAIL_FROM?.trim() },
            to: [{ email: to }],
            subject: RESET_SUBJECT,
            textContent: text
        });
        return;
    }

    const transporter = createTransporter();
    if (!transporter) {
        if (process.env.NODE_ENV === 'production') throw new Error('Falta configurar el servicio de correo.');
        console.info(`[DEV] Enlace de recuperación de contraseña: ${url}`);
        return;
    }
    await transporter.sendMail({
        from: process.env.MAIL_FROM,
        to,
        subject: RESET_SUBJECT,
        text,
        html: `<p>Solicitaste cambiar tu contraseña.</p><p><a href="${url}">Crear contraseña nueva</a></p><p>El enlace vence en 20 minutos y solo puede usarse una vez.</p><p>Si no realizaste esta solicitud, ignora este correo.</p>`
    });
};

const verifyConnection = async () => {
    if (getProvider() === 'brevo') {
        await brevoRequest('/account');
        return;
    }

    const transporter = createTransporter();
    if (!transporter) throw new Error('Configura MAIL_HOST y MAIL_FROM para producción.');
    await transporter.verify();
};

module.exports = { sendPasswordReset, verifyConnection };
