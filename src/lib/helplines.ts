/**
 * Crisis lines shown on /crisis and next to requests for support.
 *
 * Only add a line you have checked against the service's own site or a national health service, and
 * update LAST_REVIEWED when you do. A wrong number here can hurt someone. If you are unsure, leave the
 * country out: people from every other country are sent to findahelpline.com, which is kept current.
 */
export const LAST_REVIEWED = '2026-12-25';

export interface Helpline {
  name: string;
  /** Shown as written. */
  call?: string;
  text?: { to: string; body?: string };
  note?: string;
}

export interface CountryHelplines {
  code: string; // ISO 3166-1 alpha-2
  country: string;
  /** Left out when we could not confirm it. */
  emergency?: string;
  lines: Helpline[];
}

export const HELPLINES: CountryHelplines[] = [
  { code: 'AU', country: 'Australia', emergency: '000', lines: [{ name: 'Lifeline', call: '13 11 14' }] },
  { code: 'AT', country: 'Austria', emergency: '112', lines: [{ name: 'Telefonseelsorge', call: '142' }] },
  { code: 'BR', country: 'Brazil', lines: [{ name: 'CVV', call: '188' }] },
  {
    code: 'CA',
    country: 'Canada',
    emergency: '911',
    lines: [{ name: '9-8-8 Suicide Crisis Helpline', call: '988', text: { to: '988' } }],
  },
  { code: 'FI', country: 'Finland', emergency: '112', lines: [{ name: 'MIELI Crisis Helpline', call: '09 2525 0111' }] },
  { code: 'FR', country: 'France', emergency: '112', lines: [{ name: 'Numéro national de prévention du suicide', call: '3114' }] },
  { code: 'DE', country: 'Germany', emergency: '112', lines: [{ name: 'TelefonSeelsorge', call: '116 123' }] },
  { code: 'HK', country: 'Hong Kong', lines: [{ name: 'Mental Health Support Hotline', call: '18111' }] },
  {
    code: 'IN',
    country: 'India',
    emergency: '112',
    lines: [
      { name: 'Tele-MANAS', call: '14416', note: 'Government service, many languages' },
      { name: 'Vandrevala Foundation', call: '+91 9999 666 555' },
    ],
  },
  { code: 'IE', country: 'Ireland', emergency: '112', lines: [{ name: 'Samaritans', call: '116 123' }] },
  { code: 'JP', country: 'Japan', emergency: '119', lines: [{ name: 'Yorisoi Hotline', call: '0120-279-338' }] },
  { code: 'MX', country: 'Mexico', emergency: '911', lines: [{ name: 'Línea de la Vida', call: '800 911 2000' }] },
  {
    code: 'NL',
    country: 'Netherlands',
    emergency: '112',
    lines: [{ name: '113 Zelfmoordpreventie', call: '113', note: 'Or free on 0800-0113' }],
  },
  {
    code: 'NZ',
    country: 'New Zealand',
    lines: [{ name: '1737, need to talk?', call: '1737', text: { to: '1737' } }],
  },
  { code: 'PL', country: 'Poland', emergency: '112', lines: [{ name: 'Telefon zaufania dla dorosłych', call: '116 123' }] },
  { code: 'PT', country: 'Portugal', emergency: '112', lines: [{ name: 'Linha Nacional de Prevenção do Suicídio', call: '1411' }] },
  { code: 'SG', country: 'Singapore', lines: [{ name: 'Samaritans of Singapore', call: '1767' }] },
  { code: 'ZA', country: 'South Africa', lines: [{ name: 'SADAG Suicide Crisis Helpline', call: '0800 567 567' }] },
  { code: 'KR', country: 'South Korea', lines: [{ name: 'Suicide prevention hotline', call: '109' }] },
  { code: 'ES', country: 'Spain', emergency: '112', lines: [{ name: 'Línea 024', call: '024' }] },
  { code: 'LK', country: 'Sri Lanka', emergency: '1990', lines: [{ name: 'National Mental Health Helpline', call: '1926' }] },
  {
    code: 'GB',
    country: 'United Kingdom',
    emergency: '999',
    lines: [
      { name: 'Samaritans', call: '116 123' },
      { name: 'Shout', text: { to: '85258', body: 'SHOUT' } },
    ],
  },
  {
    code: 'US',
    country: 'United States',
    emergency: '911',
    lines: [
      { name: '988 Suicide & Crisis Lifeline', call: '988', text: { to: '988' } },
      { name: 'Crisis Text Line', text: { to: '741741', body: 'HOME' } },
    ],
  },
];

export const DIRECTORY_URL = 'https://findahelpline.com';

const ZONES: Record<string, string> = {
  'Europe/Vienna': 'AT', 'Europe/Helsinki': 'FI', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE',
  'Asia/Hong_Kong': 'HK', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Europe/Dublin': 'IE', 'Asia/Tokyo': 'JP',
  'Europe/Amsterdam': 'NL', 'Pacific/Auckland': 'NZ', 'Europe/Warsaw': 'PL', 'Europe/Lisbon': 'PT',
  'Asia/Singapore': 'SG', 'Africa/Johannesburg': 'ZA', 'Asia/Seoul': 'KR', 'Europe/Madrid': 'ES',
  'Asia/Colombo': 'LK', 'Europe/London': 'GB',
  'America/Sao_Paulo': 'BR', 'America/Bahia': 'BR', 'America/Fortaleza': 'BR', 'America/Manaus': 'BR',
  'America/Mexico_City': 'MX', 'America/Monterrey': 'MX', 'America/Tijuana': 'MX', 'America/Cancun': 'MX',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA',
  'America/Halifax': 'CA', 'America/St_Johns': 'CA', 'America/Regina': 'CA',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
  'America/Phoenix': 'US', 'America/Detroit': 'US', 'America/Anchorage': 'US', 'Pacific/Honolulu': 'US',
  'America/Indiana/Indianapolis': 'US',
};

/** A best guess at the country from a time zone, so the right lines come first. People can change it. */
export function countryForTimeZone(timeZone: string | null | undefined): CountryHelplines | null {
  if (!timeZone) return null;
  const code = timeZone.startsWith('Australia/') ? 'AU' : ZONES[timeZone];
  return HELPLINES.find((c) => c.code === code) ?? null;
}

export const telHref = (number: string) => `tel:${number.replace(/[^\d+]/g, '')}`;

export const smsHref = ({ to, body }: { to: string; body?: string }) =>
  `sms:${to}${body ? `?body=${encodeURIComponent(body)}` : ''}`;
