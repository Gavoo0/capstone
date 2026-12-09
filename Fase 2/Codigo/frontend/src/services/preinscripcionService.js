// Servicio de preinscripciones (solo administrador)
import { api } from "./api";

export const fetchPreinscripciones = async () => {
  const datos = await api.get("/preinscripciones");
  return datos || [];
};

// El nombre llega en un solo campo; se separa de forma aproximada y el admin puede corregirlo.
export const separarNombre = (nombreCompleto) => {
  const partes = String(nombreCompleto || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length <= 1) return { nombre: partes[0] || "", apellido: "" };
  if (partes.length === 2) return { nombre: partes[0], apellido: partes[1] };
  if (partes.length === 3) return { nombre: partes[0], apellido: `${partes[1]} ${partes[2]}` };
  return { nombre: partes.slice(0, 2).join(" "), apellido: partes.slice(2).join(" ") };
};
