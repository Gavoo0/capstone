// Bloques horarios de las clases prácticas: duran 40 minutos y se dan seguidos dentro del horario de atención.
// Lunes a jueves: 09:40 a 13:00 y 15:00 a 20:20. Viernes: 09:40 a 13:00 y 15:00 a 19:00.
// Si cambia el horario o la duración, basta con editar estas constantes (y las de backend/src/utils/reservaAlumno.js).
export const DURACION_BLOQUE_MINUTOS = 40;

const aMinutos = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
const aHora = (minutos) => `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
const generarBloques = (franjas) =>
  franjas.flatMap(([desde, hasta]) => {
    const bloques = [];
    for (let m = aMinutos(desde); m + DURACION_BLOQUE_MINUTOS <= aMinutos(hasta); m += DURACION_BLOQUE_MINUTOS) {
      bloques.push({ inicio: aHora(m), fin: aHora(m + DURACION_BLOQUE_MINUTOS) });
    }
    return bloques;
  });

const BLOQUES_LUNES_A_JUEVES = generarBloques([["09:40", "13:00"], ["15:00", "20:20"]]);
const BLOQUES_VIERNES = generarBloques([["09:40", "13:00"], ["15:00", "19:00"]]);

// Lista completa (lunes a jueves), útil cuando todavía no hay una fecha elegida
export const BLOQUES_HORARIOS = BLOQUES_LUNES_A_JUEVES;

// Bloques de una fecha "AAAA-MM-DD": el viernes termina más temprano y el fin de semana no hay clases
export const bloquesDelDia = (fecha) => {
  const dia = new Date(`${fecha}T12:00:00`).getDay(); // 0 = domingo ... 6 = sábado
  if (dia >= 1 && dia <= 4) return BLOQUES_LUNES_A_JUEVES;
  if (dia === 5) return BLOQUES_VIERNES;
  return [];
};

// Días que se muestran en la agenda semanal (0 = lunes ... 4 = viernes)
export const DIAS_AGENDA = 5;

// Horas de práctica de manejo que completa un alumno durante el curso
export const HORAS_PRACTICAS_REQUERIDAS = 12;

// Estructura fija de la formación: pruebas psicotécnicas y bloques de clases teóricas
export const PRUEBAS_PSICOTECNICAS_REQUERIDAS = 3;
export const BLOQUES_TEORICOS_REQUERIDOS = 12;
