// Horario del export de grabaciones. 'local' = la hora del país de cada llamada, que el backend
// deduce del prefijo del teléfono (mas-sol-dashboard, services/callReport.js: ZONES). Si un
// número no tiene prefijo conocido, usa la zona del usuario.

export const LOCAL_ZONE = 'local';

// Lo que se puede elegir en el modal. Los países son los que se llaman hoy; el resto queda en "local".
export const EXPORT_ZONE_OPTIONS: { value: string; label: string }[] = [
  { value: LOCAL_ZONE, label: 'Hora de cada país' },
  { value: 'America/Argentina/Buenos_Aires', label: 'Argentina' },
  { value: 'America/Sao_Paulo', label: 'Brasil (Brasilia)' },
  { value: 'America/Santiago', label: 'Chile' },
  { value: 'America/Bogota', label: 'Colombia' },
  { value: 'Europe/Madrid', label: 'España (península)' },
  { value: 'America/Mexico_City', label: 'México (centro)' },
  { value: 'America/Lima', label: 'Perú' },
  { value: 'Europe/Lisbon', label: 'Portugal' },
  { value: 'UTC', label: 'UTC' },
];

// Nombre del país de cada zona que puede devolver el backend, para la columna "Zona horaria".
const ZONE_COUNTRY: Record<string, string> = {
  'America/Montevideo': 'Uruguay', 'America/Guayaquil': 'Ecuador', 'America/Asuncion': 'Paraguay',
  'America/La_Paz': 'Bolivia', 'America/Guatemala': 'Guatemala', 'America/El_Salvador': 'El Salvador',
  'America/Tegucigalpa': 'Honduras', 'America/Managua': 'Nicaragua', 'America/Costa_Rica': 'Costa Rica',
  'America/Panama': 'Panamá', 'Europe/Lisbon': 'Portugal', 'America/Sao_Paulo': 'Brasil',
  'America/Mexico_City': 'México', 'America/Argentina/Buenos_Aires': 'Argentina', 'America/Santiago': 'Chile',
  'America/Bogota': 'Colombia', 'America/Lima': 'Perú', 'America/Caracas': 'Venezuela',
  'Europe/Madrid': 'España', 'Europe/Paris': 'Francia', 'Europe/Rome': 'Italia',
  'Europe/London': 'Reino Unido', 'Europe/Berlin': 'Alemania', UTC: 'UTC',
};

export const zoneLabel = (zone: string): string =>
  ZONE_COUNTRY[zone] ? (zone === 'UTC' ? 'UTC' : `${ZONE_COUNTRY[zone]} (${zone})`) : zone;

// Fecha (YYYY-MM-DD) de un instante en una zona.
export const dayIn = (ms: number, zone: string): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

// Con 'local' cada llamada tiene su propio día: el rango que cubre un instante en todos los
// países es desde el día más temprano hasta el más tardío entre sus zonas.
export const dayRangeIn = (ms: number, zone: string, userZone: string): { first: string; last: string } => {
  if (zone !== LOCAL_ZONE) {
    const d = dayIn(ms, zone);
    return { first: d, last: d };
  }
  const days = [...Object.keys(ZONE_COUNTRY), userZone].map((z) => dayIn(ms, z)).sort();
  return { first: days[0], last: days[days.length - 1] };
};

// Segunda línea de cada opción: diferencia con UTC y la hora de ahora ahí ("UTC−3 · ahora 10:32").
export const zoneHint = (zone: string, now: Date = new Date()): string => {
  if (zone === LOCAL_ZONE) return 'La de cada llamada, según el prefijo del teléfono';
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' })
    .formatToParts(now).find((p) => p.type === 'timeZoneName')?.value ?? '';
  const utc = offset.replace('GMT', 'UTC').replace('-', '−');
  const time = now.toLocaleTimeString('es-ES', { timeZone: zone, hour: '2-digit', minute: '2-digit' });
  return `${utc} · ahora ${time}`;
};
