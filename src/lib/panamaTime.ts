export const PANAMA_TIMEZONE = "America/Panama";

/**
 * Devuelve la fecha actual (YYYY-MM-DD) en la zona horaria de Panamá (America/Panama).
 */
export function getPanamaTodayISO(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: PANAMA_TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * Convierte cualquier hora ("18:15", "06:30", "6:15 PM") al formato oficial de 12 horas en Panamá ("6:15 PM").
 */
export function formatTime12h(raw?: string | null): string {
  if (!raw) return "Por definir";
  const trimmed = String(raw).trim();
  if (!trimmed) return "Por definir";

  // Si ya viene con AM/PM, normalizar formato
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM|a\.?\s*m\.?|p\.?\s*m\.?)$/i);
  if (ampmMatch) {
    const h = Number(ampmMatch[1]);
    const m = ampmMatch[2];
    const period = ampmMatch[3].toLowerCase().startsWith("p") ? "PM" : "AM";
    if (h >= 1 && h <= 12) return `${h}:${m} ${period}`;
  }

  // Formato 24h ("18:15", "09:00", "00:30")
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours24 = Number(match24[1]);
    const minutes = match24[2];
    if (!Number.isNaN(hours24) && hours24 >= 0 && hours24 <= 23) {
      const period = hours24 >= 12 ? "PM" : "AM";
      const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
      return `${hours12}:${minutes} ${period}`;
    }
  }

  return trimmed;
}

/**
 * Convierte partes de 12 horas (hora 1-12, minuto "00"-"59", AM/PM) a string "HH:MM" (24h) para guardar limpio.
 */
export function to24hString(hour12: number, minute: string, period: "AM" | "PM"): string {
  let h = hour12 % 12;
  if (period === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${minute.padStart(2, "0")}`;
}
