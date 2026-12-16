import type { BatchTaskInput } from './parseBatchCsv';
import type { CallshiftContactInput } from '../services/api/callshift';

// Convierte las filas del CSV (ya parseadas por parseBatchCsv) en contactos de
// CallShift: nombre y apellido van a firstName/lastName y TODAS las demás columnas
// a metadata, que viaja al prompt del agente y vuelve intacta en cada llamada.
//
// Teléfonos: E.164 estricto. A diferencia del flujo de Retell, a un número sin código
// de país NO se le antepone "+" a ciegas ("612345678" sería otro país): se usa el
// prefijo que indique el usuario o se descarta.

const E164 = /^\+[1-9]\d{6,14}$/;

const normalizeKey = (h: string) =>
  h.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[\s_-]+/g, ' ');

const FIRST_NAME_KEYS = new Set(['nombre', 'first name', 'firstname', 'name', 'nombres']);
const LAST_NAME_KEYS = new Set(['apellido', 'apellidos', 'last name', 'lastname', 'surname']);

// Id del cliente en el sistema de quien manda la base: sale en el reporte por llamada como
// "Codigo (cust_id)". Mismos nombres que reconoce el backend (services/callReport.js).
const CUSTOMER_ID_KEYS = ['idcliente', 'custid', 'customerid', 'codigo'];
const isCustomerIdColumn = (h: string) => CUSTOMER_ID_KEYS.includes(normalizeKey(h).replace(/ /g, ''));

// Algunas bases traen una sola columna `metadata` con todo junto en JSON. Se abre para que
// cada dato viaje como una columna: anidado, el agente no encuentra el monto ni el reporte el
// id. El backend hace lo mismo (utils/contactMetadata.js); acá es para mostrarlo antes de lanzar.
function openMetadataColumn(vars: Record<string, string>): { vars: Record<string, string>; opened: boolean } {
  const key = Object.keys(vars).find((k) => normalizeKey(k) === 'metadata');
  if (!key || !vars[key].trim().startsWith('{')) return { vars, opened: false };
  let nested: unknown;
  try {
    nested = JSON.parse(vars[key]);
  } catch {
    return { vars, opened: false };
  }
  if (!nested || typeof nested !== 'object' || Array.isArray(nested)) return { vars, opened: false };
  const outer = { ...vars };
  delete outer[key];
  const inner: Record<string, string> = {};
  for (const [k, v] of Object.entries(nested)) {
    if (v === null || v === undefined || v === '') continue;
    inner[k] = typeof v === 'object' ? JSON.stringify(v) : String(v);
  }
  return { vars: { ...inner, ...outer }, opened: true }; // una columna propia gana a la del JSON
}

export type PhoneProblem = 'sin_prefijo' | 'invalido';

export interface ConvertedContacts {
  contacts: CallshiftContactInput[];
  rejected: { row: number; phone: string; problem: PhoneProblem }[];
  firstNameColumn: string | null;
  lastNameColumn: string | null;
  /** Columna con el id del cliente. null = la base no trae. */
  customerIdColumn: string | null;
  /** Contactos con teléfono válido y sin id de cliente. */
  missingCustomerId: number;
  /** Datos que venían juntos en una columna `metadata` y se separaron. [] = no hizo falta. */
  openedColumns: string[];
}

export function normalizeE164(raw: string, defaultPrefix: string): { phone: string | null; problem?: PhoneProblem } {
  const compact = (raw || '').trim().replace(/[\s\-().]/g, '');
  if (!compact) return { phone: null, problem: 'invalido' };

  let phone: string;
  if (compact.startsWith('+')) phone = compact;
  else if (compact.startsWith('00')) phone = `+${compact.slice(2)}`;
  else {
    const prefix = defaultPrefix.trim().replace(/[^\d+]/g, '');
    if (!prefix) return { phone: null, problem: 'sin_prefijo' };
    phone = `${prefix.startsWith('+') ? prefix : `+${prefix}`}${compact}`;
  }
  return E164.test(phone) ? { phone } : { phone: null, problem: 'invalido' };
}

export function toCallshiftContacts(tasks: BatchTaskInput[], defaultPrefix: string): ConvertedContacts {
  const headers = new Set<string>();
  const openedColumns = new Set<string>();
  const rows = tasks.map((t) => {
    const original = t.dynamic_variables ?? {};
    const { vars, opened } = openMetadataColumn(original);
    Object.keys(vars).forEach((k) => {
      headers.add(k);
      if (opened && !(k in original)) openedColumns.add(k);
    });
    return vars;
  });
  const firstNameColumn = [...headers].find((h) => FIRST_NAME_KEYS.has(normalizeKey(h))) ?? null;
  const lastNameColumn = [...headers].find((h) => LAST_NAME_KEYS.has(normalizeKey(h))) ?? null;

  const customerIdColumn = [...headers].find(isCustomerIdColumn) ?? null;
  let missingCustomerId = 0;

  const contacts: CallshiftContactInput[] = [];
  const rejected: ConvertedContacts['rejected'] = [];

  tasks.forEach((task, i) => {
    const { phone, problem } = normalizeE164(task.to_number, defaultPrefix);
    if (!phone) {
      rejected.push({ row: i + 1, phone: task.to_number, problem: problem ?? 'invalido' });
      return;
    }
    const vars = { ...rows[i] };
    if (!Object.keys(vars).some((k) => isCustomerIdColumn(k) && vars[k].trim())) missingCustomerId++;
    const first = firstNameColumn ? vars[firstNameColumn] : undefined;
    const last = lastNameColumn ? vars[lastNameColumn] : undefined;
    if (firstNameColumn) delete vars[firstNameColumn];
    if (lastNameColumn) delete vars[lastNameColumn];

    contacts.push({
      phone_number: phone,
      ...(first ? { first_name: first } : {}),
      ...(last ? { last_name: last } : {}),
      ...(Object.keys(vars).length ? { metadata: vars } : {}),
    });
  });

  return {
    contacts,
    rejected,
    firstNameColumn,
    lastNameColumn,
    customerIdColumn,
    missingCustomerId,
    openedColumns: [...openedColumns],
  };
}
