'use strict';

// Texts come from i18n.js: t(key, params) and tn(key, count, params).
// Domain rules shared with the server come from core.js (CarMaint).
const { daysBetween, UPCOMING_DAYS, kmPerDay, inspectionReminder, reminderStatus, weekColumn,
  intervalOf, dueFrom, DOC_REMIND_DAYS, docReminderDate,
  CURRENCIES, BOX_MODES: INFO_MODES, PER_KM_MODES, DEFAULT_SETTINGS, isEmail, userSettings, NOTIFY_BEFORE, NOTIFY_FREQUENCIES, NOTIFY_REPEATS, notifyOptions: notifyOptionsOf,
  COST_TYPES, sumCosts: sum, costsByType: byType, monthTotals, kmDriven, runningCostPerKm, yearFigures, allYearsFigures,
  addMonths, CONSUMPTION_UNITS, CONSUMPTION_MONTHS, consumptionIntervals, averageConsumption, consumptionIn, pricePerLitre,
  TIRE_SETS, tireDistances, CROP_ZOOM_MAX, coverCrop, isDefaultCrop, panCrop } = CarMaint;

const THEME_KEY = 'carmaint:theme';
const AUTH_KEY = 'carmaint:auth';
const CAR_PHOTO_MAX = 1600;               // px, longest side
const ATTACHMENT_MAX = 2000;              // receipts slightly larger so text stays readable
const GITHUB_URL = 'https://github.com/seals187/carmaint';
const COPYRIGHT_SINCE = 2026;

const TYPES = {
  service:    { color: 'blue', icon: 'wrench' },
  repair:     { color: 'orange', icon: 'hammer' },
  inspection: { color: 'green', icon: 'clipboardCheck' },
  tires:      { color: 'purple', icon: 'tire' },
  fuel:       { color: 'yellow', icon: 'fuel' },
  fixed:      { color: 'teal', icon: 'shield' },
  documents:  { color: 'teal', icon: 'file' },
  other:      { color: 'gray', icon: 'tag' },
};
const typeLabel = (type) => t(`type.${TYPES[type] ? type : 'other'}`);
const typeIcon = (type) => icon((TYPES[type] ?? TYPES.other).icon);
// Types of history entries (documents have their own section since 0.2)
const ENTRY_TYPES = Object.keys(TYPES).filter((type) => type !== 'documents');

// Templates in the entry dialog; km/months preset the reminder for the next time.
// Custom templates live in the user settings ({ title, type, km, months }).
const TEMPLATES = [
  { key: 'oil', type: 'service', km: 15000, months: 12 },
  { key: 'tires', type: 'tires', months: 6 },
  { key: 'inspection', type: 'inspection', months: 24 },
  { key: 'fuel', type: 'fuel' },
  { key: 'wipers', type: 'repair' },
  { key: 'insurance', type: 'fixed' },
  { key: 'roadTax', type: 'fixed' },
  { key: 'vignette', type: 'fixed', months: 12 },
];

const QUICK_KM_STEP = 100;
// Hues for cars without a photo (stable per car)
const CAR_HUES = [355, 212, 262, 172, 32, 330];

const ICONS = {
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  pin: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  contrast: '<circle cx="12" cy="12" r="10"/><path d="M12 18a6 6 0 0 0 0-12v12z"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  paperclip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  idCard: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6.17 15a3 3 0 0 1 5.66 0"/><path d="M16 10h2"/><path d="M16 14h2"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  minus: '<path d="M5 12h14"/>',
  columns: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>',
  rows: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 12h18"/>',
  external: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  textSize: '<path d="M21 14h-5"/><path d="M16 16v-3.5a2.5 2.5 0 0 1 5 0V16"/><path d="M4.5 13h6"/><path d="m3 16 4.5-9 4.5 9"/>',
  alarm: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M6.38 18.7 4 21"/><path d="M17.64 18.67 20 21"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  hammer: '<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>',
  clipboardCheck: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  tire: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><path d="M12 9V2"/><path d="m14.85 11.07 6.65-2.17"/><path d="m13.76 14.43 4.14 5.67"/><path d="m10.24 14.43-4.14 5.67"/><path d="M9.15 11.07 2.5 8.9"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  chevronLeft:'<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  alertCircle: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
  fuel: '<path d="M3 22h12"/><path d="M4 9h10"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
};

const $ = (sel) => document.querySelector(sel);
const icon = (name) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v) => (v === '' || v == null ? null : Number(v));
const str = (v) => (v == null ? '' : String(v)).trim();
const isImageName = (name) => /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(name);
// The server appends "_<10 chars>" to file names – strip it again for display.
const displayName = (name) => name.replace(/_[a-z0-9]{10}(\.[^.]+)$/i, '$1');

// App icon (same as favicon.svg), shown left of the wordmark.
const LOGO_MARK = `<svg class="logo-mark" viewBox="0 0 512 512" aria-hidden="true">
  <rect width="512" height="512" rx="112" fill="#ff6b1a"/>
  <g fill="none" stroke-width="72" stroke-linecap="round">
    <path d="M418.3 218.5A168 168 0 0 1 388.4 365.4" stroke="#c24a0a"/>
    <path d="M123.6 365.4A168 168 0 1 1 418.3 218.5" stroke="#111214"/>
    <path d="M256 288L356 186" stroke="#fff" stroke-width="40"/>
    <circle cx="256" cy="288" r="30" stroke="#111214" stroke-width="36" fill="#ff6b1a"/>
  </g>
</svg>`;

// Logo: icon + "CarMaint" -> CAR (neutral) + MAINT (accent); other names split at the second capital letter.
function wordmark(name) {
  const [, a = name, b = ''] = /^carmaint$/i.test(name) ? [, name.slice(0, 3), name.slice(3)] : (name.match(/^(.[^A-Z\s]*)(.*)$/) ?? []);
  return `${LOGO_MARK}<span class="logo-a">${esc(a)}</span><span class="logo-b">${esc(b)}</span>`;
}

let settings = { ...DEFAULT_SETTINGS };
let money = currencyFormat(settings.currency);
let money0 = currencyFormat(settings.currency, 0); // whole amounts for tiles and the chart

function currencyFormat(code, digits) {
  const fraction = digits == null ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits };
  return new Intl.NumberFormat(CURRENCIES[code].locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol', ...fraction });
}

function setCurrency(code) {
  money = currencyFormat(code);
  money0 = currencyFormat(code, 0);
}

const currencySymbol = () => money.formatToParts(0).find((p) => p.type === 'currency')?.value ?? settings.currency;
const defaultInfoCollapsed = () =>
  settings.infoBox === 'closed' || (settings.infoBox === 'remember' && settings.infoCollapsed);
const defaultDueCollapsed = () =>
  settings.dueBox === 'closed' || (settings.dueBox === 'remember' && settings.dueCollapsed);

// Dates and numbers follow the UI language; with CHF the Swiss variant (15'000, 21.10.2026).
const LOCALES = { de: 'de-DE', en: 'en-GB', es: 'es-ES', fr: 'fr-FR' };
const SWISS_LOCALES = { de: 'de-CH', fr: 'fr-CH' };
const locale = () => (settings.currency === 'CHF' && SWISS_LOCALES[lang]) || LOCALES[lang] || 'de-DE';
const numberFormats = {};
const fmtNum = (v, digits) => (numberFormats[`${locale()}|${digits}`] ??= new Intl.NumberFormat(locale(),
  digits == null ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits })).format(v);
const km = (v) => (v ? `${fmtNum(v)} km` : '–');
const asDate = (iso) => new Date(`${iso}T00:00:00`);
const fmtDate = (iso) => (iso ? asDate(iso).toLocaleDateString(locale(), { day: '2-digit', month: 'short', year: 'numeric' }) : '–');
const fmtDateNum = (iso) => asDate(iso).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtDayMonth = (iso) => asDate(iso).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit' });
const fmtDateShort = (iso) => asDate(iso).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: '2-digit' });
const fmtMonthYear = (iso) => asDate(iso).toLocaleDateString(locale(), { month: 'short', year: 'numeric' });
const today = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const daysUntil = (iso) => daysBetween(today(), iso);
const thisYear = () => today().slice(0, 4);

// Fuel values are stored in German (existing data); only the display is translated.
const FUELS = { Benzin: 'fuel.petrol', Diesel: 'fuel.diesel', Hybrid: 'fuel.hybrid', 'Plug-in-Hybrid': 'fuel.plugin', Elektro: 'fuel.electric', 'Erdgas / LPG': 'fuel.gas' };
const fuelLabel = (value) => (FUELS[value] ? t(FUELS[value]) : value);
const mono = (v) => `<span class="mono">${esc(v)}</span>`;

// Vehicle data shown in the info box. `format` returns safe HTML for display.
const INFO_FIELDS = [
  { group: 'purchase', key: 'purchasePrice', unit: () => currencySymbol(), type: 'number', step: '0.01', format: (v) => money.format(v) },
  { group: 'purchase', key: 'purchaseDate', type: 'date', format: fmtDate },
  { group: 'registration', key: 'firstRegistration', type: 'date', format: fmtDate },
  { group: 'registration', key: 'stammnummer', placeholder: '123.456.789', format: mono },
  // pinned: stays visible even when the info box is collapsed
  { group: 'registration', key: 'vin', placeholder: 'WVWZZZ1KZAW000000', upper: true, pinned: true, format: mono },
  { group: 'registration', key: 'typeApproval', placeholder: '1VA123', upper: true, pinned: true },
  { group: 'technical', key: 'power', unit: () => 'kW', type: 'number', format: (v) => `${fmtNum(v)} kW · ${fmtNum(Math.round(v * 1.35962))} ${t('unit.hp')}` },
  { group: 'technical', key: 'displacement', unit: () => 'cm³', type: 'number', format: (v) => `${fmtNum(v)} cm³` },
  { group: 'technical', key: 'fuel', options: Object.keys(FUELS), format: (v) => esc(fuelLabel(v)) },
  { group: 'technical', key: 'color', placeholderKey: 'ph.color' },
  // Tyre sizes; different sizes front/rear as "225/40 R18 / 255/35 R18"
  { group: 'tires', key: 'tiresSummer', placeholder: '205/55 R16 91V', upper: true, format: mono },
  { group: 'tires', key: 'tiresWinter', placeholder: '205/55 R16 91H', upper: true, format: mono },
  { group: 'tires', key: 'pressureFront', unit: () => 'bar', type: 'number', step: '0.1', placeholder: '2.3', format: (v) => `${fmtNum(v)} bar` },
  { group: 'tires', key: 'pressureRear', unit: () => 'bar', type: 'number', step: '0.1', placeholder: '2.3', format: (v) => `${fmtNum(v)} bar` },
  { group: 'oil', key: 'oilType', placeholder: '5W-30', format: mono },
  { group: 'oil', key: 'oilCapacity', unit: () => 'l', type: 'number', step: '0.01', placeholder: '4.3', format: (v) => `${fmtNum(v)} l` },
  { group: 'battery', key: 'batteryType', placeholderKey: 'ph.batteryType' },
  { group: 'battery', key: 'batteryCapacity', unit: () => 'Ah', type: 'number', placeholder: '60', format: (v) => `${fmtNum(v)} Ah` },
  { group: 'battery', key: 'batteryCca', unit: () => 'A', type: 'number', placeholder: '640', format: (v) => `${fmtNum(v)} A` },
  { group: 'inspection', key: 'lastInspection', type: 'date', format: fmtDate },
  { group: 'inspection', key: 'nextInspection', type: 'date', format: (v) => `${fmtDate(v)}${dueBadge(v)}` },
];
const fieldName = (f) => t(`info.${f.key}`);
const fieldLabel = (f) => (f.unit ? `${fieldName(f)} (${f.unit()})` : fieldName(f));

function dueBadge(iso) {
  const days = daysUntil(iso);
  if (days < 0) return `<span class="badge" data-color="red">${t('due.overdue')}</span>`;
  if (days === 0) return `<span class="badge" data-color="orange">${t('due.today')}</span>`;
  if (days <= 60) return `<span class="badge" data-color="orange">${tn('due.inDays', days)}</span>`;
  return '';
}

/* ---------- Server (PocketBase) ---------- */

class ApiError extends Error {
  constructor(status, data) {
    const [field, err] = Object.entries(data?.data ?? {})[0] ?? [];
    let message;
    if (status === 0) message = t('err.offline');
    else if (status === 429) message = t('err.tooMany');
    else if (field) {
      const label = hasTranslation(`field.${field}`) ? t(`field.${field}`) : field;
      const limits = { max: serverConfig.maxFileSizeMB, limit: serverConfig.storageLimitMB, types: typeList(serverConfig.fileTypes[field]) };
      const reason = hasTranslation(`code.${err.code}`) ? t(`code.${err.code}`, limits) : `– ${err.message}`;
      message = `${label} ${reason}`;
    } else message = data?.message || t('err.status', { status });
    super(message);
    this.status = status;
  }
}

let auth = loadAuth();
const me = () => auth?.record;
const isAdmin = () => me()?.role === 'admin';

function loadAuth() {
  try { return JSON.parse(localStorage.getItem(AUTH_KEY)); } catch { return null; }
}

function setAuth(next) {
  auth = next;
  try {
    if (next) localStorage.setItem(AUTH_KEY, JSON.stringify(next));
    else localStorage.removeItem(AUTH_KEY);
  } catch {}
}

async function api(method, path, body) {
  const headers = {};
  if (auth?.token) headers.Authorization = auth.token;
  let payload = body;
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(path, { method, headers, body: payload });
  } catch {
    throw new ApiError(0);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.status === 401 && auth?.token) sessionExpired();
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Only for users; cars, entries, reminders and documents go through the store (store.js).
const rec = (collection, id = '') => `/api/collections/${collection}/records${id ? `/${id}` : ''}`;

/* ---------- Protected files ---------- */

// Photos and receipts require a short-lived file token. Loaded images are
// cached as object URLs so they do not reload when the view re-renders.
let fileTokenCache = { promise: null, at: 0 };
const blobCache = new Map();

function fileToken() {
  if (!fileTokenCache.promise || Date.now() - fileTokenCache.at > 60_000) {
    const promise = api('POST', '/api/files/token').then((r) => r.token);
    fileTokenCache = { promise, at: Date.now() };
    promise.catch(() => { if (fileTokenCache.promise === promise) fileTokenCache = { promise: null, at: 0 }; });
  }
  return fileTokenCache.promise;
}

async function fileUrl(path, thumb = '') {
  const token = await fileToken();
  const safePath = path.split('/').map(encodeURIComponent).join('/');
  return `/api/files/${safePath}?token=${encodeURIComponent(token)}${thumb ? `&thumb=${thumb}` : ''}`;
}

async function fetchFile(path, thumb = '') {
  const res = await fetch(await fileUrl(path, thumb));
  if (!res.ok) throw new Error(t('err.fileNotFound', { status: res.status }));
  return res.blob();
}

function fileObjectUrl(path, thumb = '') {
  const key = `${path}|${thumb}`;
  if (!blobCache.has(key)) {
    const promise = fetchFile(path, thumb).then((blob) => URL.createObjectURL(blob));
    promise.catch(() => blobCache.delete(key));
    blobCache.set(key, promise);
  }
  return blobCache.get(key);
}

function forgetFiles(prefix = '') {
  for (const [key, promise] of blobCache) {
    if (!key.startsWith(prefix)) continue;
    promise.then((url) => URL.revokeObjectURL(url)).catch(() => {});
    blobCache.delete(key);
  }
}

// All cached files of a record, or one of its files (every thumbnail size)
const forgetRecordFiles = (list, id, name = '') => forgetFiles(name ? `${list}/${id}/${name}|` : `${list}/${id}/`);

// Images are rendered as <img data-file="…" data-thumb="…"> and loaded here.
function hydrate() {
  for (const img of document.querySelectorAll('img[data-file]:not([data-loading])')) {
    img.dataset.loading = '1';
    fileObjectUrl(img.dataset.file, img.dataset.thumb)
      .then((url) => { img.src = url; })
      .catch((err) => console.warn('Image could not be loaded', err));
  }
}

/* ---------- Attachments ---------- */

// Path of a file of any record (car photo, receipt of an entry, file of a document)
const recordFile = (record, name) => `${record.collectionName}/${record.id}/${name}`;
// Original name of an attachment (the server sanitizes file names)
const attachmentLabel = (record, name) => record?.attachmentNames?.[name] || displayName(name);

// Uploads attachments of an entry or document and remembers their original names.
// New server names are matched to the files in upload order.
// Fails with an UploadError: the record itself is saved by then.
async function uploadAttachments(record, files) {
  const list = record.collectionName;
  const before = new Set(record.attachments);
  try {
    const updated = await store.upload(list, record.id, 'attachments', files);
    const names = {};
    for (const name of updated.attachments) {
      if (record.attachmentNames?.[name]) names[name] = record.attachmentNames[name];
    }
    updated.attachments.filter((name) => !before.has(name)).forEach((name, i) => { names[name] = files[i]?.name ?? name; });
    return await store.save(list, { attachmentNames: names }, record.id);
  } catch (err) {
    throw new UploadError(store.byId(list, record.id) ?? record, err);
  }
}

// A record was saved, but (some of) its new files could not be uploaded, also after the retries
// in store.upload. record: the record as it is now. The dialog stays open on that record, so
// saving again only uploads what is missing instead of creating the record a second time.
class UploadError extends Error {
  constructor(record, cause) {
    super(t('err.uploadSaved', { reason: cause.message }));
    this.record = record;
  }
}

// { record, uploadError }: the record was saved, perhaps without (all of) its new files. The
// caller finishes what belongs to the saved record, then throws uploadError to keep the dialog open.
async function savedEvenIfUploadFails(saving) {
  try {
    return { record: await saving, uploadError: null };
  } catch (err) {
    if (err instanceof UploadError) return { record: err.record, uploadError: err };
    throw err;
  }
}

// A picked file is read into memory right away: on phones a file from the gallery or a cloud
// service can become unreadable by the time the form is saved.
async function inMemory(file) {
  try {
    return new File([await file.arrayBuffer()], file.name, { type: file.type, lastModified: file.lastModified });
  } catch {
    throw new Error(t('err.fileUnreadable', { name: file.name }));
  }
}

// Record fields that remove attachments (and their original names)
function attachmentRemovals(record, removed) {
  if (!removed.length) return {};
  return {
    'attachments-': removed,
    attachmentNames: Object.fromEntries(Object.entries(record.attachmentNames ?? {}).filter(([name]) => !removed.includes(name))),
  };
}

const MIME_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/bmp': '.bmp', 'image/avif': '.avif', 'application/pdf': '.pdf' };
// "PDF, JPG" for a list of MIME types
const typeList = (types = []) => types.map((type) => MIME_EXT[type]?.slice(1).toUpperCase() ?? type).join(', ');
function withExt(name, type) {
  const ext = MIME_EXT[type];
  if (!ext) return name;
  const base = (name || 'file').replace(/\.[^.]+$/, '');
  return base + ext;
}

// Images are shrunk in their own format (JPG stays JPG, PNG stays PNG),
// but only if that makes the file smaller.
async function compressImage(file, maxSize) {
  if (!/^image\/(jpeg|png)$/.test(file.type)) return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, file.type, 0.82));
  return blob && blob.size < file.size ? blob : file;
}

// File types the server does not allow (ALLOWED_FILE_TYPES) are rejected, not converted.
function checkFileType(file, types) {
  if (!types.includes(file.type)) throw new Error(t('err.fileType', { name: file.name, types: typeList(types) }));
}

async function prepareFile(file, maxSize, types) {
  checkFileType(file, types);
  const blob = file.type.startsWith('image/') ? await compressImage(file, maxSize) : file;
  return { blob, name: withExt(file.name, blob.type || file.type) };
}

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

function dataUrlToBlob(url) {
  const [head, b64] = url.split(',');
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: head.match(/^data:([^;,]*)/)?.[1] ?? '' });
}

function openFile(url, name, download = !/\.pdf$/i.test(name)) {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener';
  if (download) a.download = name; // open PDFs in a new tab, download everything else
  a.click();
}

/* ---------- Data ---------- */

let serverConfig = { appName: 'CarMaint', defaultCurrency: 'EUR', defaultLanguage: 'en', version: 'dev', maxFileSizeMB: 20, storageLimitMB: 0,
  fileTypes: { attachments: ['application/pdf', 'image/jpeg'], photos: ['image/jpeg'] } };
// The user's cars, entries, reminders and documents. Read from db; write only
// through store.save / store.remove / store.upload (they keep db and the file cache in sync).
const store = CarMaintStore.createStore({ request: api, forget: forgetRecordFiles });
const db = store.db;

const carById = (id) => store.byId('cars', id);
const entryById = (id) => store.byId('entries', id);
const reminderById = (id) => store.byId('reminders', id);
const documentById = (id) => store.byId('documents', id);

// Size, page count and preview pages of an attachment (created by the server)
const fileMeta = (record, name) => record?.fileInfo?.[name] ?? {};
const previewsOf = (record, name) => (fileMeta(record, name).previews ?? []).filter((p) => record.previews?.includes(p));

// An attachment for the viewer: images as one page, PDFs with their preview pages
function viewerItem(record, name) {
  const image = isImageName(name);
  const pages = image ? [name] : previewsOf(record, name);
  if (!pages.length) return null;
  return {
    name: attachmentLabel(record, name), file: recordFile(record, name), pdf: !image,
    pages: pages.map((p) => recordFile(record, p)), total: image ? 1 : fileMeta(record, name).pages || pages.length,
  };
}

// Shows a file of an entry or document in the viewer, together with the other
// files that have a preview; PDFs without a preview open in a new tab.
// Without a name: the first file.
async function viewFiles(record, name = null) {
  const names = record?.attachments.filter((n) => viewerItem(record, n)) ?? [];
  const target = name ?? names[0] ?? record?.attachments[0];
  if (!target) return;
  if (names.includes(target)) {
    openLightbox(names.map((n) => viewerItem(record, n)), names.indexOf(target));
  } else {
    openFile(await fileObjectUrl(recordFile(record, target)), attachmentLabel(record, target));
  }
}

// Cover of a record: the first image, otherwise the first page of the first PDF
function coverOf(record) {
  const image = record.attachments.find(isImageName);
  if (image) return { path: recordFile(record, image), thumb: '300x225' };
  const preview = record.attachments.map((n) => previewsOf(record, n)[0]).find(Boolean);
  return preview ? { path: recordFile(record, preview), thumb: '300x225t' } : null;
}
const entriesFor = (carId) => db.entries
  .filter((e) => e.car === carId)
  .sort((a, b) => b.date.localeCompare(a.date) || (b.mileage || 0) - (a.mileage || 0));
const carName = (car) => `${car.make} ${car.model}`;
const carHue = (car) => CAR_HUES[[...car.id].reduce((h, c) => h + c.charCodeAt(0), 0) % CAR_HUES.length];

/* ---------- Statistics ---------- */

// The figures themselves are calculated in core.js.
const costThisYear = (entries) => sum(entries.filter((e) => e.date.startsWith(thisYear())));
// Costs per km with or without fuel (setting "Cost per km"); null until enough km are known.
const costPerKm = (cars) => runningCostPerKm(cars, db.entries, settings.perKm === 'withFuel');
const perKmLabel = () => (settings.perKm === 'withFuel' ? t('stats.perKmFuel') : t('stats.perKmNoFuel'));
// Fuel consumption of a car: intervals between full tanks, average of the last 12 months
const consumptionOf = (carId) => consumptionIntervals(db.entries.filter((e) => e.car === carId));
const recentConsumption = (carId) => averageConsumption(consumptionOf(carId), addMonths(today(), -CONSUMPTION_MONTHS));
// l/100 km in the unit of the user's settings, e.g. "6.8 l/100 km" or "14.7 km/l"
const fmtConsumption = (l100, unit = true) => (l100 == null ? '–'
  : `${fmtNum(consumptionIn(l100, settings.consumption), 1)}${unit ? ` ${t(`unit.${settings.consumption}`)}` : ''}`);

/* ---------- Reminders ---------- */

// Reminders of a car with their status (core.js), most advanced first. The next
// MFK from the vehicle data counts as a reminder too (virtual, id "mfk:<car>").
function remindersFor(carId) {
  const car = carById(carId);
  const list = db.reminders.filter((r) => r.car === carId);
  const mfk = inspectionReminder(car.info, list);
  if (mfk) list.push({ ...mfk, id: `mfk:${car.id}`, car: car.id, title: t('tpl.inspection') });
  const first = db.entries.filter((e) => e.car === carId && e.mileage > 0).sort((a, b) => a.date.localeCompare(b.date))[0];
  const ctx = { mileage: car.mileage, today: today(), kmPerDay: kmPerDay(first, car.mileage, today()) };
  return list.map((r) => ({ r, car, ...reminderStatus(r, ctx) })).sort((a, b) => b.progress - a.progress);
}

const allReminders = () => db.cars.flatMap((c) => remindersFor(c.id));
const findReminder = (id) => allReminders().find((s) => s.r.id === id);

const documentsFor = (carId) => db.documents.filter((d) => d.car === carId);
// The history shows maintenance only; documents have their own section.
const historyFor = (carId) => entriesFor(carId).filter((e) => e.type !== 'documents');

// Since 0.2 documents are their own records. Entries of the former type
// "documents" are moved once (files included); the entry is removed afterwards.
const DOC_KINDS = ['registration', 'license', 'insurance', 'warranty', 'other'];
const DOC_KIND_ICONS = { registration: 'idCard', license: 'idCard', insurance: 'shield', warranty: 'shield', other: 'file' };

function guessDocKind(title) {
  if (/führer|licen[cs]e|conduire|conducir/i.test(title)) return 'license';
  if (/fahrzeugausweis|registration|circulation|circulación|permiso/i.test(title)) return 'registration';
  if (/versicherung|insurance|assurance|seguro/i.test(title)) return 'insurance';
  if (/garantie|warranty|garantía/i.test(title)) return 'warranty';
  return 'other';
}

async function moveLegacyDocuments() {
  for (const entry of db.entries.filter((e) => e.type === 'documents')) {
    let doc = null;
    try {
      doc = await store.save('documents', { car: entry.car, kind: guessDocKind(entry.title), title: entry.title });
      const files = await Promise.all(entry.attachments.map(async (name) => ({
        blob: await fetchFile(recordFile(entry, name)), name: attachmentLabel(entry, name),
      })));
      if (files.length) doc = await uploadAttachments(doc, files);
      await store.remove('entries', entry.id);
    } catch (err) {
      console.warn('Document entry could not be moved', err);
      if (doc) await store.remove('documents', doc.id).catch(() => {});
    }
  }
}

/* ---------- Language ---------- */

// Before login: the language last used on this device, otherwise the first supported
// browser language, otherwise the server default (DEFAULT_LANGUAGE).
function initialLanguage() {
  let stored = null;
  try { stored = localStorage.getItem(LANG_KEY); } catch {}
  if (LANGUAGES[stored]) return stored;
  const browser = (navigator.languages?.length ? navigator.languages : [navigator.language])
    .map((l) => l?.slice(0, 2).toLowerCase())
    .find((l) => LANGUAGES[l]);
  if (browser) return browser;
  return LANGUAGES[serverConfig.defaultLanguage] ? serverConfig.defaultLanguage : 'en';
}

function setLanguage(next) {
  if (!LANGUAGES[next]) return;
  lang = next;
  settings.language = next;
  try { localStorage.setItem(LANG_KEY, next); } catch {}
  translateStatic();
  const types = Object.keys(TYPES).map((key) => `<option value="${key}">${typeLabel(key)}</option>`).join('');
  $('#typePills').innerHTML = ENTRY_TYPES.map((key) => `
    <label><input type="radio" name="type" value="${key}"><span>${typeIcon(key)}${typeLabel(key)}</span></label>`).join('');
  $('#reminderType').innerHTML = types;
}

function applyUserSettings() {
  const s = userSettings(me()?.settings, { currency: serverConfig.defaultCurrency, language: lang });
  settings = s;
  setCurrency(s.currency);
  setLanguage(s.language);
}

// Settings belong to the user account and apply on all devices.
async function saveSettings(next) {
  settings = { ...settings, ...next };
  setCurrency(settings.currency);
  try {
    const record = await api('PATCH', rec('users', me().id), { settings });
    setAuth({ ...auth, record });
    return true;
  } catch (err) {
    console.error(err);
    toast(t('err.settings'));
    return false;
  }
}

/* ---------- Authentication ---------- */

async function login(username, password) {
  try {
    const res = await api('POST', '/api/collections/users/auth-with-password', { identity: username, password });
    setAuth({ token: res.token, record: res.record });
  } catch (err) {
    if (err.status === 400) throw new Error(t('err.login'));
    throw err;
  }
}

async function enterApp() {
  document.body.classList.remove('logged-out');
  applyUserSettings();
  infoCollapsed = defaultInfoCollapsed();
  dueCollapsed = defaultDueCollapsed();
  currentCarId = null;
  await store.load();
  route();
  if (db.entries.some((e) => e.type === 'documents')) {
    await moveLegacyDocuments();
    route();
  }
}

function resetSession() {
  setAuth(null);
  store.reset();
  forgetFiles();
  fileTokenCache = { promise: null, at: 0 };
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  if (location.hash && location.hash !== '#/') history.replaceState(null, '', '#/');
  renderLogin();
}

function logout() {
  resetSession();
  toast(t('toast.loggedOut'));
}

function sessionExpired() {
  resetSession();
  toast(t('toast.loginAgain'));
}

function renderLogin() {
  document.body.classList.add('logged-out');
  $('#app').innerHTML = `
    <div class="login">
      <form class="card login-card" id="loginForm">
        <div>
          <h1 class="logo logo-lg">${wordmark(serverConfig.appName)}</h1>
          <p class="muted">${t('login.subtitle')}</p>
        </div>
        <label class="field">${t('login.username')}<input name="username" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
        <label class="field">${t('login.password')}<input name="password" type="password" required autocomplete="current-password"></label>
        <p class="form-error" hidden></p>
        <button class="btn primary block" type="submit">${t('login.submit')}</button>
        <div class="lang-switch">
          ${Object.keys(LANGUAGES).map((code) => `<button type="button" data-action="set-lang" data-lang="${code}" aria-pressed="${code === lang}" title="${LANGUAGES[code]}">${code.toUpperCase()}</button>`).join('')}
        </div>
      </form>
    </div>`;
  const form = $('#loginForm');
  form.elements.namedItem('username').focus();
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    withBusy(form, async () => {
      const f = Object.fromEntries(new FormData(form));
      await login(f.username.trim(), f.password);
      await enterApp();
    });
  });
}

/* ---------- Views ---------- */

let currentCarId = null;
let filter = { type: 'all' };
let infoCollapsed = false;
let dueCollapsed = false;
let lastPage = null;
const openEntries = new Set(); // expanded rows in the history
const openGroups = new Set(); // expanded runs of refuels in the history (key: newest refuel)
const openYears = new Map(); // years in the history folded or unfolded by hand (year → open), per car
// Phones get their own car page; switch layouts when the width crosses the limit
const phoneQuery = matchMedia('(max-width: 640px)');
const isPhone = () => phoneQuery.matches;
phoneQuery.addEventListener('change', () => auth && route());
let phonePanel = null; // tile opened on the phone car page: 'info', 'photos' or 'docs'

function route() {
  if (!auth) return renderLogin();
  const [, view, id, type] = location.hash.split('/');
  const car = view === 'car' ? carById(id) : null;
  document.body.classList.toggle('car-phone', !!car && isPhone());
  if (view === 'settings') {
    currentCarId = null;
    renderSettings(id);
  } else if (view === 'costs') {
    currentCarId = null;
    renderCosts(carById(id));
  } else if (car) {
    if (car.id !== currentCarId) {
      filter = { type: 'all' };
      openYears.clear();
      phonePanel = null;
      // With an own choice of fields only those are shown at first
      infoCollapsed = defaultInfoCollapsed() || Array.isArray(car.info?.pinned);
    }
    // #/car/<id>/<type> (from the cost table): history filtered by that type
    if (ENTRY_TYPES.includes(type)) {
      filter = { type };
      history.replaceState(null, '', `#/car/${car.id}`);
    }
    currentCarId = car.id;
    renderCar(car);
  } else {
    currentCarId = null;
    renderHome();
  }
  // Not in the settings, nor on the cost analysis, where it would cover the amounts on phones
  $('#quickFab').hidden = !auth || !db.cars.length || /^#\/(settings|costs)/.test(location.hash);
  // A different page starts at the top; re-rendering the same page keeps the position
  const page = view === 'car' && car ? `car/${car.id}` : view === 'settings' || view === 'costs' ? `${view}/${id ?? ''}` : 'home';
  if (page !== lastPage) window.scrollTo(0, 0);
  lastPage = page;
  hydrate();
}

function emptyState(iconName, title, text, action = '') {
  return `
    <div class="card empty">
      <div class="avatar">${icon(iconName)}</div>
      <h3>${title}</h3>
      <p class="muted">${text}</p>
      ${action}
    </div>`;
}

function renderHome() {
  const addBtn = (label) => `<button class="btn primary" data-action="add-car">${icon('plus')}${label}</button>`;
  const perKm = costPerKm(db.cars);
  const summary = [
    tn('count.cars', db.cars.length),
    `<a class="cost-link home-cost" href="#/costs" title="${t('costs.show')}">${t('home.yearSoFar', { year: thisYear(), amount: `<strong>${money.format(costThisYear(db.entries))}</strong>` })}${icon('chevronRight')}</a>`,
    perKm !== null && (settings.perKm === 'withFuel' ? t('home.perKmFuel', { amount: money.format(perKm) }) : t('home.perKm', { amount: money.format(perKm) })),
  ].filter(Boolean).join(' · ');
  const due = allReminders().filter((s) => s.level !== 'later');
  $('#app').innerHTML = `
    <section class="hero">
      <div>
        <h1>${t('home.title')}</h1>
        ${db.cars.length ? `<p class="muted hero-sub">${summary}</p>` : ''}
      </div>
      ${db.cars.length ? addBtn(t('home.addCar')) : ''}
    </section>
    ${due.length ? `
      <section id="due"${dueCollapsed ? ' class="collapsed"' : ''}>
        <button class="section-head due-toggle" data-action="toggle-due" aria-expanded="${!dueCollapsed}" aria-controls="dueBoard">
          <h2>${t('home.due')}</h2><span class="count-pill">${due.length}</span>${icon('chevronDown')}
          <span class="due-summary">${DUE_COLUMNS.map(([level, key]) => [level, key, due.filter((s) => dueColumn(s) === level).length])
            .filter(([, , n]) => n).map(([level, key, n]) => `<span><span class="dot" data-level="${level}"></span>${t(key)} ${n}</span>`).join('')}</span>
        </button>
        ${dueBoard(due)}
      </section>` : ''}
    ${db.cars.length
      ? `<div class="grid">${db.cars.map(carCard).join('')}
           <button class="add-card" data-action="add-car">${icon('plus')}<span>${t('home.addAnother')}</span></button>
         </div>`
      : emptyState('car', t('home.emptyTitle'), t('home.emptyText'), addBtn(t('home.addFirstCar')))}`;
}

// "Due soon" on the home page: one column per calendar week (Monday to Sunday);
// the same reminder on several cars is grouped (collapsible).
const DUE_COLUMNS = [['overdue', 'due.colOverdue'], ['soon', 'due.colSoon'], ['next', 'due.colNext'], ['upcoming', 'due.colLater']];
const collapsedDue = new Set();
// Soonest first; mileage limits count with the km the car drives per day
const bySoonest = (a, b) => a.soonest - b.soonest;
const dueColumn = (s) => weekColumn(s, today());
// "Do., 22.10." -> "Do, 22.10."
const noWeekdayDot = (s) => s.replace(/^(\p{L}+)\./u, '$1');
const fmtDateDay = (iso) => noWeekdayDot(asDate(iso).toLocaleDateString(locale(), { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }));

function dueBoard(due) {
  return `<div class="due-board" id="dueBoard">${DUE_COLUMNS.map(([level, key]) => {
    const items = due.filter((s) => dueColumn(s) === level).sort(bySoonest);
    if (!items.length) return '';
    const groups = new Map();
    for (const s of items) {
      const k = s.r.title.trim().toLowerCase();
      groups.set(k, [...(groups.get(k) ?? []), s]);
    }
    return `
      <section class="card due-col" data-level="${level}">
        <header><h3>${t(key)}</h3><span class="due-count">${items.length}</span></header>
        ${[...groups].map(([k, list]) => (list.length > 1 ? dueGroup(`${level}|${k}`, list) : dueRow(list[0]))).join('')}
      </section>`;
  }).join('')}</div>`;
}

// Date (or km) that decides, how far away it is, and the other limit if there is one
function dueWhen(s) {
  const { r, days, kmLeft } = s;
  const byDate = !s.byKm && days !== null;
  // relDays: like rel, but never falls back to the month for far-away dates
  let rel;
  let relDays;
  if (s.level === 'overdue') rel = byDate ? tn('due.since', -days) : t('due.overdueKm', { km: km(-kmLeft) });
  else if (byDate) {
    relDays = days === 0 ? t('due.today') : days === 1 ? t('due.tomorrow') : tn('due.inDays', days);
    rel = days <= UPCOMING_DAYS ? relDays : fmtMonthYear(r.dueDate);
  } else rel = t('due.inKm', { km: km(kmLeft) });
  // Calendar leaf: month + day, or "km" + thousands for mileage reminders
  const date = byDate && asDate(r.dueDate);
  return {
    leafTop: date ? date.toLocaleDateString(locale(), { month: 'short' }).replace('.', '') : 'km',
    leafNum: date ? String(date.getDate()).padStart(2, '0') : `${fmtNum(Math.round(r.dueKm / 1000))}k`,
    date: byDate ? r.dueDate : '',
    full: byDate ? fmtDateDay(r.dueDate) : km(r.dueKm),
    short: byDate ? fmtDateShort(r.dueDate) : km(r.dueKm),
    num: byDate ? fmtDateNum(r.dueDate) : km(r.dueKm),
    rel,
    relDays: relDays ?? rel,
    other: byDate ? (r.dueKm ? t('due.orAtKm', { km: km(r.dueKm) }) : '') : (r.dueDate ? t('due.orOn', { date: fmtDateNum(r.dueDate) }) : ''),
  };
}

// grouped: the title is shown by the group, the row names the car
function dueRow(s, grouped = false) {
  const id = esc(s.r.id);
  const when = dueWhen(s);
  const tip = [when.full, when.other].filter(Boolean).join(' · ');
  return `
    <div class="due-row">
      <span class="leaf" title="${esc(tip)}"><span>${esc(when.leafTop)}</span><strong>${esc(when.leafNum)}</strong></span>
      <button class="due-main" data-action="edit-reminder" data-id="${id}" title="${esc(tip)}">
        ${grouped
          ? `<span class="due-title muted">${esc(carName(s.car))}</span><span class="due-rel">${esc(when.rel)}</span>`
          : `<strong class="due-title">${esc(s.r.title)}</strong><span class="muted">${esc(carName(s.car))}<span class="due-sep"> · </span><span class="due-rel">${esc(when.rel)}</span></span>`}
      </button>
      <button class="check-btn" data-action="reminder-done" data-id="${id}" title="${t('rem.done')}" aria-label="${esc(`${t('rem.done')}: ${s.r.title} · ${carName(s.car)}`)}">${icon('check')}</button>
    </div>`;
}

function dueGroup(key, list) {
  const open = !collapsedDue.has(key);
  return `
    <div class="due-group">
      <button class="due-group-head" data-action="toggle-due-group" data-key="${esc(key)}" aria-expanded="${open}">
        <strong>${esc(list[0].r.title)}</strong><span class="muted small">${tn('count.cars', list.length)}${icon('chevronDown')}</span>
      </button>
      <div class="due-sub">${list.map((s) => dueRow(s, true)).join('')}</div>
    </div>`;
}

// Car card footer: timeline of the due reminders (or the next one) around today,
// with a legend below. The axis spans at least one week back and a month ahead.
const CARD_DUE_MAX = 4;
const TIMELINE_DAYS = [-7, 30];

function carTimeline(states) {
  const due = states.filter((s) => s.level !== 'later').sort(bySoonest);
  const list = (due.length ? due : states.slice(0, 1)).slice(0, CARD_DUE_MAX);
  const days = list.map((s) => s.soonest);
  const lo = Math.min(TIMELINE_DAYS[0], ...days);
  const hi = Math.max(TIMELINE_DAYS[1], ...days);
  const pos = (d) => `${(4 + (d - lo) / (hi - lo) * 92).toFixed(1)}%`;
  const items = list.map((s) => ({ s, when: dueWhen(s) }));
  return `
    <div class="timeline-bar" aria-hidden="true">
      <span class="tl-today" style="left:${pos(0)}"></span>
      ${items.map(({ s, when }, i) => `<span class="dot" data-level="${s.level}" style="left:${pos(days[i])}" title="${esc(`${s.r.title} · ${when.short} · ${when.rel}`)}"></span>`).join('')}
    </div>
    <ul class="tl-legend">${items.map(({ s, when }) => `
      <li title="${esc(s.r.title)}"><span class="dot" data-level="${s.level}"></span><span class="tl-name">${esc(s.r.title)}</span> <span class="muted">${esc(when.short)}</span></li>`).join('')}
    </ul>`;
}

// The cover photo in a frame of any shape, showing the section chosen by the user (coverCrop).
// It comes from a thumbnail with the photo's own proportions, so no part is cut off beforehand.
const COVER_THUMB = '1024x0';
const cropStyle = (value) => {
  const c = coverCrop(value);
  return `--cx:${+(c.x * 100).toFixed(2)}%;--cy:${+(c.y * 100).toFixed(2)}%;--cz:${c.zoom}`;
};
const coverImg = (car) => `<img class="cover-img" data-file="${esc(recordFile(car, car.photos[0]))}" data-thumb="${COVER_THUMB}" style="${cropStyle(car.coverCrop)}" alt="">`;

// Cars without a photo get a colour gradient instead.
const carMedia = (car) => (car.photos[0] ? coverImg(car) : `<span class="car-tint" style="--hue:${carHue(car)}"></span>`);

// The demo user (DEMO_USERNAME) can have single settings disabled (DEMO_DISABLED).
const isDemo = () => !!serverConfig.demo && me()?.username === serverConfig.demo.username;
const allowed = (option) => !isDemo() || !serverConfig.demo.disabled.includes(option);

/* ---------- Settings ---------- */

// Sections in the side menu (#/settings/<key>)
const SETTINGS_SECTIONS = [
  { key: 'display', icon: 'contrast' },
  { key: 'notify', icon: 'bell' },
  { key: 'data', icon: 'database' },
  { key: 'account', icon: 'user' },
  { key: 'admin', icon: 'settings', admin: true },
];

// Notification options of the user with defaults (core.js; sent by pb_hooks/notify.js)
const notifyOptions = () => notifyOptionsOf(settings.notify, serverConfig.notify?.hour ?? 7);

function notifyFromForm(form) {
  const f = new FormData(form);
  return {
    enabled: !!f.get('enabled'),
    email: String(f.get('email') ?? '').trim(),
    hour: Number(f.get('hour')),
    before: f.getAll('before').map(Number),
    frequency: f.get('frequency'),
    overdue: f.get('overdue'),
    push: { enabled: !!f.get('pushEnabled'), url: String(f.get('pushUrl') ?? '').trim() },
  };
}

const settingRow = (title, hint, control) => `
  <div class="setting">
    <div>
      <h3>${title}</h3>
      ${hint ? `<p class="muted small">${hint}</p>` : ''}
    </div>
    ${control}
  </div>`;

const switchInput = (name, checked, label, disabled = false) =>
  `<label class="switch" title="${esc(label)}"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} aria-label="${esc(label)}"><span></span></label>`;

function displaySection() {
  const modes = Object.fromEntries(INFO_MODES.map((m) => [m, t(`infoMode.${m}`)]));
  return `<div class="card settings">${[
    allowed('language') && settingRow(t('settings.language'), t('settings.languageHint'), segmented('language', t('settings.language'), LANGUAGES)),
    allowed('currency') && settingRow(t('settings.currency'),
      `${t('settings.currencyHint')}<br><span id="currencyExample">${t('settings.example', { value: money.format(1234.5) })}</span>`,
      segmented('currency', t('settings.currency'), Object.fromEntries(Object.keys(CURRENCIES).map((c) => [c, c])))),
    settingRow(t('settings.consumption'), t('settings.consumptionHint'),
      segmented('consumption', t('settings.consumption'), CONSUMPTION_UNITS.map((u) => [u, t(`unit.${u}`)]))),
    settingRow(t('settings.perKm'), t('settings.perKmHint'),
      segmented('perKm', t('settings.perKm'), PER_KM_MODES.map((m) => [m, t(`perKm.${m}`)]))),
    allowed('infobox') && settingRow(t('settings.infoBox'), t('settings.infoBoxHint'), segmented('infoBox', t('settings.infoBox'), modes)),
    allowed('infobox') && settingRow(t('home.due'), t('settings.dueBoxHint'), segmented('dueBox', t('home.due'), modes)),
  ].filter(Boolean).join('')}</div>`;
}

function notifySection() {
  if (!allowed('notify')) return `<div class="card settings"><p class="muted small center">${t('notify.demo')}</p></div>`;
  const n = notifyOptions();
  const mail = !!serverConfig.notify?.mail;
  const hours = Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === n.hour ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('');
  const before = NOTIFY_BEFORE.map((d) => `
    <label><input type="checkbox" name="before" value="${d}" ${n.before.includes(d) ? 'checked' : ''}><span>${icon('check')}${d ? tn('notify.days', d) : t('notify.onDay')}</span></label>`).join('');
  return `
    <form class="card settings notify-card" id="notifyForm" novalidate>
      ${settingRow(t('notify.email'), mail ? '' : t('notify.noMail'), `
        <div class="setting-inline">
          <input type="email" class="text-input" name="email" value="${esc(n.email)}" placeholder="${t('ph.email')}" aria-label="${t('notify.emailAddress')}" autocomplete="email" ${mail ? '' : 'disabled'}>
          ${switchInput('enabled', n.enabled && mail, t('notify.email'), !mail)}
        </div>`)}
      ${settingRow(t('notify.hour'), t('notify.timeZone', { zone: esc(serverConfig.notify?.timeZone ?? '') }), `<select class="text-input" name="hour" aria-label="${t('notify.hour')}">${hours}</select>`)}
      ${settingRow(t('notify.before'), t('notify.beforeHint'), `<div class="check-chips">${before}</div>`)}
      ${settingRow(t('notify.frequency'), '', segmented('frequency', t('notify.frequency'),
        NOTIFY_FREQUENCIES.map((k) => [k, t(`notify.freq.${k}`)]), n.frequency))}
      ${settingRow(t('notify.overdue'), '', segmented('overdue', t('notify.overdue'),
        NOTIFY_REPEATS.map((k) => [k, t(`notify.repeat.${k}`)]), n.overdue))}
      ${settingRow(t('notify.push'), serverConfig.notify?.apprise ? t('notify.pushHintApprise') : t('notify.pushHint'), `
        <div class="setting-inline">
          <input class="text-input" name="pushUrl" value="${esc(n.push.url)}" placeholder="ntfy://ntfy.sh/${t('ph.topic')}" aria-label="${t('notify.pushUrl')}" autocomplete="off" spellcheck="false">
          ${switchInput('pushEnabled', n.push.enabled, t('notify.push'))}
        </div>`)}
    </form>
    <p class="notify-preview" id="notifyPreview"></p>
    <div class="settings-actions">
      <button type="button" class="btn ghost" data-action="notify-test">${t('notify.test')}</button>
      <button type="submit" class="btn primary" form="notifyForm">${t('btn.save')}</button>
    </div>`;
}

// "Next notification: tomorrow, 07:00 · Oil change (Skoda) in 1 day · …"
let previewTimer = null;
function updateNotifyPreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(async () => {
    const form = $('#notifyForm');
    const el = $('#notifyPreview');
    if (!form || !el) return;
    const n = notifyFromForm(form);
    if (!(n.enabled && isEmail(n.email)) && !(n.push.enabled && n.push.url)) {
      el.innerHTML = esc(t('notify.off'));
      return;
    }
    try {
      const p = await api('POST', '/api/carmaint/notify/preview', n);
      if (!el.isConnected) return;
      const days = daysUntil(p.date);
      const day = days === 0 ? t('due.today') : days === 1 ? t('due.tomorrow')
        : noWeekdayDot(asDate(p.date).toLocaleDateString(locale(), { weekday: 'short', day: '2-digit', month: '2-digit' }));
      const when = `${day}, ${String(p.hour).padStart(2, '0')}:00`;
      const items = p.items.length ? p.items.map((i) => `${esc(i.title)} (${esc(i.car)}) ${esc(i.label)}`).join(' · ') : esc(t('notify.nothing'));
      el.innerHTML = `${esc(t('notify.next'))} <strong>${esc(when)}</strong> · ${items}`;
    } catch (err) {
      console.warn('Preview failed', err);
    }
  }, 250);
}

document.addEventListener('input', (ev) => { if (ev.target.closest('#notifyForm')) updateNotifyPreview(); });
document.addEventListener('change', (ev) => { if (ev.target.closest('#notifyForm')) updateNotifyPreview(); });

document.addEventListener('submit', (ev) => {
  if (ev.target.id !== 'notifyForm') return;
  ev.preventDefault();
  const n = notifyFromForm(ev.target);
  if (n.enabled && !isEmail(n.email)) return toast(t('notify.needEmail'));
  if (n.push.enabled && !n.push.url) return toast(t('notify.needPush'));
  saveSettings({ notify: n }).then((ok) => ok && toast(t('notify.saved')));
});

async function sendTestNotification() {
  const n = notifyFromForm($('#notifyForm'));
  const email = serverConfig.notify?.mail && isEmail(n.email) ? n.email : '';
  if (!email && !n.push.url) throw new Error(t('notify.needTarget'));
  toast(t('notify.sending'), 0);
  await api('POST', '/api/carmaint/notify/test', { email, push: n.push.url });
  toast(t('notify.testSent', { to: [email, n.push.url].filter(Boolean).join(' · ') }));
}

const backupsAllowed = () => isAdmin() && allowed('backup');

function dataSection() {
  const backup = [
    allowed('export') && `<button class="btn ghost" data-action="export">${icon('download')}${t('btn.export')}</button>`,
    allowed('import') && `<label class="btn ghost">${icon('upload')}${t('btn.import')}<input type="file" accept="application/json,.json" data-import hidden></label>`,
  ].filter(Boolean).join('');
  return `
    <div class="card settings">
      <div class="setting">
        <div class="grow">
          <h3>${t('settings.storage')}</h3>
          <p class="muted small" id="storageText">${t('settings.storageHint', { max: serverConfig.maxFileSizeMB, types: typeList(serverConfig.fileTypes.attachments) })}</p>
          ${serverConfig.storageLimitMB ? '<div class="meter" id="storageMeter" hidden><span></span></div>' : ''}
        </div>
      </div>
      ${backup ? settingRow(t('settings.backup'), t('settings.backupHint'), `<div class="setting-actions">${backup}</div>`) : ''}
    </div>
    ${backupsAllowed() ? `
    <div class="section-head"><h2>${t('backup.title')}</h2></div>
    <div class="card settings" id="backupCard"><p class="muted small center">${t('backup.loading')}</p></div>` : ''}`;
}

// Automatic server backups (admins only)
async function renderBackups() {
  const card = $('#backupCard');
  try {
    const { schedule: s, intervals, keepMax, safetyPrefix, backups } = await api('GET', '/api/carmaint/backups');
    if (!card.isConnected) return;
    const hours = intervals.map((h) => `<option value="${h}" ${h === s.hours ? 'selected' : ''}>${esc(tn('backup.hours', h))}</option>`).join('');
    const row = backups.map((b) => {
      const date = new Date(b.modified * 1000).toLocaleString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      return `
      <li>
        <span>${esc(date)}${b.name.startsWith(safetyPrefix) ? ` <small class="muted">${t('backup.safety')}</small>` : ''}</span>
        <span class="backup-size muted">${fmtMB(b.size)}</span>
        <button class="icon-btn sm" data-action="backup-restore" data-name="${esc(b.name)}" data-date="${esc(date)}" title="${t('backup.restore')}" aria-label="${esc(`${t('backup.restore')}: ${date}`)}">${icon('history')}</button>
        <button class="icon-btn sm" data-action="backup-download" data-name="${esc(b.name)}" title="${t('backup.download')}" aria-label="${esc(`${t('backup.download')}: ${date}`)}">${icon('download')}</button>
        <button class="icon-btn sm danger" data-action="backup-delete" data-name="${esc(b.name)}" data-date="${esc(date)}" title="${t('btn.delete')}" aria-label="${esc(`${t('btn.delete')}: ${date}`)}">${icon('trash')}</button>
      </li>`;
    }).join('');
    card.innerHTML = `
      <form id="backupForm" novalidate>
        ${settingRow(t('backup.schedule'), `${t('backup.hint')} ${t('notify.timeZone', { zone: esc(serverConfig.notify?.timeZone ?? '') })}`,
          segmented('backupMode', t('backup.schedule'), { off: t('backup.mode.off'), daily: t('backup.mode.daily'), hours: t('backup.mode.hours') }, s.mode))}
        <div class="setting" id="backupDaily" ${s.mode === 'daily' ? '' : 'hidden'}>
          <div><h3>${t('backup.time')}</h3></div>
          <input type="time" class="text-input" name="backupTime" value="${esc(s.time)}" aria-label="${t('backup.time')}">
        </div>
        <div class="setting" id="backupHours" ${s.mode === 'hours' ? '' : 'hidden'}>
          <div><h3>${t('backup.interval')}</h3></div>
          <select class="text-input" name="backupHours" aria-label="${t('backup.interval')}">${hours}</select>
        </div>
        ${settingRow(t('backup.keep'), t('backup.keepHint'), `<input type="number" class="text-input backup-keep" name="backupKeep" min="1" max="${keepMax}" value="${s.keep}" aria-label="${t('backup.keep')}">`)}
      </form>
      ${settingRow(t('backup.list'), backups.length ? '' : t('backup.none'), `<button class="btn ghost" data-action="backup-now">${icon('database')}${t('backup.now')}</button>`)}
      ${row ? `<ul class="backup-list">${row}</ul>` : ''}`;
  } catch (err) {
    console.warn('Backups could not be loaded', err);
    if (card.isConnected) card.innerHTML = `<p class="muted small center">${t('backup.loadError')}</p>`;
  }
}

document.addEventListener('change', (ev) => {
  const form = ev.target.closest('#backupForm');
  if (!form) return;
  const f = new FormData(form);
  const mode = f.get('backupMode');
  $('#backupDaily').hidden = mode !== 'daily';
  $('#backupHours').hidden = mode !== 'hours';
  runAction(async () => {
    const s = await api('PUT', '/api/carmaint/backups/schedule', { mode, time: f.get('backupTime'), hours: Number(f.get('backupHours')), keep: Number(f.get('backupKeep')) });
    form.elements.namedItem('backupKeep').value = s.keep;
    toast(t('backup.saved'));
  });
});

async function createBackup(button) {
  button.disabled = true;
  toast(t('backup.running'), 0);
  try {
    await api('POST', '/api/carmaint/backups');
    await renderBackups();
    toast(t('backup.done'));
  } finally {
    button.disabled = false;
  }
}

// A yes/no question in the app's style (instead of the browser's dialog): resolves to true
// when confirmed. ok: label of the confirm button; danger: red button (deleting).
function ask(message, { ok = t('btn.delete'), danger = true, error = false } = {}) {
  const dialog = $('#askDialog');
  if (dialog.open) dialog.close();
  dialog.classList.toggle('error', error);
  $('#askText').innerHTML = `${error ? icon('alertCircle') : ''}<span>${esc(message)}</span>`;
  const btn = $('#askOk');
  btn.textContent = ok;
  btn.className = `btn ${danger ? 'danger' : 'primary'}`;
  return confirmDialog(dialog);
}

// An error message in the same dialog (instead of the browser's alert), with one OK button
const tell = (message) => ask(message, { ok: t('btn.ok'), danger: false, error: true });

// Resolves to true when the dialog was closed with its confirm button
function confirmDialog(dialog) {
  dialog.returnValue = '';
  showDialog(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
  });
}

async function deleteBackup(name, date) {
  $('#backupDeleteDate').textContent = t('backup.restoreFrom', { date });
  if (!await confirmDialog($('#backupDeleteDialog'))) return;
  await api('DELETE', `/api/carmaint/backups/${encodeURIComponent(name)}`);
  await renderBackups();
  toast(t('backup.deleted'));
}

// The server restarts when done, so a dropped connection is the normal case:
// wait until it answers again, then load everything fresh.
async function restoreBackup(name, date) {
  $('#restoreDate').textContent = t('backup.restoreFrom', { date });
  if (!await confirmDialog($('#restoreDialog'))) return;
  toast(t('backup.restoring'), 0);
  try {
    await api('POST', `/api/carmaint/backups/${encodeURIComponent(name)}/restore`);
  } catch (err) {
    if (err.status !== 0) throw err;
  }
  for (let i = 0; i < 120; i += 1) {
    await new Promise((done) => { setTimeout(done, 1000); });
    const up = await fetch('/api/health').then((res) => res.ok).catch(() => false);
    if (up) {
      location.reload();
      return;
    }
  }
  throw new Error(t('backup.restoreTimeout'));
}

async function downloadBackup(name) {
  toast(t('backup.preparing'), 0);
  const res = await fetch(`/api/carmaint/backups/${encodeURIComponent(name)}`, { headers: { Authorization: auth.token } });
  if (!res.ok) throw new ApiError(res.status);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
  toast(t('backup.downloaded'));
}

function accountSection() {
  return `
    <div class="card settings">
      ${settingRow(esc(me().username), isDemo() ? t('role.demo') : isAdmin() ? t('role.adminLong') : t('role.user'), `
        <div class="setting-actions">
          ${allowed('password') ? `<button class="btn ghost" data-action="change-password" data-id="${esc(me().id)}">${icon('key')}${t('pw.change')}</button>` : ''}
          <button class="btn ghost" data-action="logout">${icon('logout')}${t('nav.logout')}</button>
        </div>`)}
    </div>`;
}

function adminSection() {
  return `
    <div class="section-head">
      <h2>${t('settings.users')}</h2>
      <button class="btn ghost sm-btn" data-action="add-user">${icon('userPlus')}${t('btn.add')}</button>
    </div>
    <div class="card settings" id="usersCard"><p class="muted small center">${t('settings.loadingUsers')}</p></div>`;
}

function renderSettings(sectionKey) {
  const sections = SETTINGS_SECTIONS.filter((s) => !s.admin || isAdmin());
  const section = sections.find((s) => s.key === sectionKey) ?? sections[0];
  const content = { display: displaySection, notify: notifySection, data: dataSection, account: accountSection, admin: adminSection }[section.key]();

  $('#app').innerHTML = `
    <a href="#/" class="back">${icon('back')}${t('nav.back')}</a>
    <section class="hero"><h1>${t('settings.title')}</h1></section>
    <div class="settings-layout">
      <nav class="settings-nav" aria-label="${t('settings.title')}">
        ${sections.map((s) => `
          <a href="#/settings/${s.key}" ${s === section ? 'aria-current="page"' : ''}>${icon(s.icon)}<span>${t(`settings.nav.${s.key}`)}</span></a>`).join('')}
      </nav>
      <div class="settings-main">
        <div class="settings-head">
          <h2>${t(`settings.nav.${section.key}`)}</h2>
          <p class="muted">${t(`settings.sub.${section.key}`)}</p>
        </div>
        ${content}
      </div>
    </div>
    ${settingsFooter()}`;

  if (section.key === 'data') renderStorage();
  if (section.key === 'data' && backupsAllowed()) renderBackups();
  if (section.key === 'admin') renderUsers();
  if (section.key === 'notify') updateNotifyPreview();
}

// Static links only – nothing is fetched from GitHub.
function settingsFooter() {
  const { version } = serverConfig;
  const release = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version);
  const releaseUrl = release ? `${GITHUB_URL}/releases/tag/v${version}` : `${GITHUB_URL}/releases`;
  const ext = 'target="_blank" rel="noopener noreferrer"';
  // Year from the server clock (not the visitor's device): "2026" or "2026–2028"
  const year = Math.max(COPYRIGHT_SINCE, Number(serverConfig.year) || COPYRIGHT_SINCE);
  const years = year > COPYRIGHT_SINCE ? `${COPYRIGHT_SINCE}–${year}` : COPYRIGHT_SINCE;
  return `
    <footer class="app-footer">
      <a class="icon-btn" href="${GITHUB_URL}" ${ext} aria-label="GitHub" title="GitHub">${icon('github')}</a>
      <p class="muted small">
        ${esc(serverConfig.appName)} ·
        <a href="${esc(releaseUrl)}" ${ext} title="${t('footer.releaseNotes')}">${esc(release ? `v${version}` : version)}</a> ·
        <a href="${GITHUB_URL}/issues/new" ${ext}>${t('footer.reportBug')}</a>
      </p>
      <p class="muted small">
        © ${years} <a href="https://github.com/seals187" ${ext}>Julien Kühne</a> ·
        <a href="${GITHUB_URL}/blob/main/LICENSE" ${ext}>AGPL-3.0</a>
      </p>
    </footer>`;
}

const fmtMB = (bytes) => `${fmtNum(Math.round(bytes / 1024 / 1024 * 10) / 10)} ${t('unit.mb')}`;

const storageStatus = (used, limit) => (limit
  ? t('settings.storageUsedOf', { used: fmtMB(used), limit: fmtMB(limit) })
  : t('settings.storageUsed', { used: fmtMB(used) }));

async function renderStorage() {
  try {
    const { used, limit } = await api('GET', '/api/carmaint/usage');
    const text = $('#storageText');
    if (!text?.isConnected) return;
    text.textContent = `${storageStatus(used, limit)} · ${t('settings.storageHint', { max: serverConfig.maxFileSizeMB, types: typeList(serverConfig.fileTypes.attachments) })}`;
    const meter = $('#storageMeter');
    if (meter && limit) {
      const percent = Math.min(100, used / limit * 100);
      meter.hidden = false;
      meter.dataset.level = percent >= 90 ? 'high' : '';
      meter.firstElementChild.style.width = `${percent}%`;
    }
  } catch (err) {
    console.warn('Storage usage could not be loaded', err);
  }
}

async function renderUsers() {
  const card = $('#usersCard');
  try {
    // Storage per user is optional – the list still shows if it cannot be loaded.
    const [users, storage] = await Promise.all([
      store.listAll('users', '&sort=username'),
      api('GET', '/api/carmaint/usage/users').catch(() => null),
    ]);
    if (!card.isConnected) return;
    card.innerHTML = users.map((u) => {
      const self = u.id === me().id;
      const name = esc(u.username);
      const used = storage?.users[u.id];
      const full = storage?.limit && used >= storage.limit * 0.9;
      return `
        <div class="user-row">
          <div class="user-avatar">${esc(u.username.slice(0, 1).toUpperCase())}</div>
          <div class="grow">
            <strong>${name}</strong>${self ? ` <span class="muted small">${t('users.you')}</span>` : ''}
            <p class="muted small">${u.role === 'admin' ? t('role.adminLong') : t('role.user')}${used === undefined ? ''
              : ` · <span${full ? ' class="storage-full"' : ''}>${esc(storageStatus(used, storage.limit))}</span>`}</p>
          </div>
          ${self ? '' : `
            <button class="icon-btn sm" data-action="change-password" data-id="${esc(u.id)}" data-name="${name}" title="${t('users.resetPw')}" aria-label="${t('users.resetPwFor', { name })}">${icon('key')}</button>
            <button class="icon-btn sm danger" data-action="delete-user" data-id="${esc(u.id)}" data-name="${name}" title="${t('users.delete')}" aria-label="${t('users.deleteNamed', { name })}">${icon('trash')}</button>`}
        </div>`;
    }).join('');
  } catch (err) {
    card.innerHTML = `<p class="muted small center">${esc(err.message)}</p>`;
  }
}

// options: { value: label } or [[value, label], …] (keeps the order of numeric values)
function segmented(name, ariaLabel, options, current = settings[name]) {
  return `
    <div class="segmented" role="radiogroup" aria-label="${esc(ariaLabel)}">
      ${(Array.isArray(options) ? options : Object.entries(options)).map(([value, label]) => `
        <label>
          <input type="radio" name="${name}" value="${value}" ${String(current) === value ? 'checked' : ''}>
          <span>${esc(label)}</span>
        </label>`).join('')}
    </div>`;
}

document.addEventListener('change', (ev) => {
  const { name, value } = ev.target;
  if (name === 'currency' && CURRENCIES[value]) {
    saveSettings({ currency: value });
    $('#currencyExample').textContent = t('settings.example', { value: money.format(1234.5) });
    toast(t('toast.currency', { name: t(`currency.${value}`) }));
  } else if (name === 'perKm' && PER_KM_MODES.includes(value)) {
    saveSettings({ perKm: value });
    toast(t('toast.perKm', { mode: t(`perKm.${value}`) }));
  } else if (name === 'consumption' && CONSUMPTION_UNITS.includes(value)) {
    saveSettings({ consumption: value });
    toast(t('toast.consumption', { unit: t(`unit.${value}`) }));
  } else if (name === 'infoBox' && INFO_MODES.includes(value)) {
    saveSettings({ infoBox: value });
    infoCollapsed = defaultInfoCollapsed();
    toast(t('toast.infoMode', { mode: t(`infoMode.${value}`) }));
  } else if (name === 'dueBox' && INFO_MODES.includes(value)) {
    saveSettings({ dueBox: value });
    dueCollapsed = defaultDueCollapsed();
    toast(t('toast.dueMode', { mode: t(`infoMode.${value}`) }));
  } else if (name === 'language' && LANGUAGES[value]) {
    setLanguage(value);
    saveSettings({ language: value });
    route();
    toast(t('toast.language'));
  }
});

// Make as before, model slightly lighter so the two are easy to tell apart.
const carTitle = (car) => `${esc(car.make)} <span class="car-model">${esc(car.model)}</span>`;

function carCard(car) {
  const entries = entriesFor(car.id);
  const last = entries[0];
  const states = remindersFor(car.id);
  const next = states[0];
  const perKm = costPerKm([car]);
  const sub = [car.year, car.plate].filter(Boolean).map(esc).join(' · ');
  const name = esc(carName(car));
  // "Last: Service · 21 Sept 2026" – also below the timeline
  const lastLine = last ? `<p class="card-last muted">${t('card.last', { title: esc(last.title) })} · <span class="nowrap">${fmtDate(last.date)}</span></p>` : '';
  const foot = next
    ? carTimeline(states) + lastLine
    : lastLine || `<p class="muted">${t('card.noEntries')}</p>`;
  return `
    <article class="card car-card">
      <div class="car-media">${carMedia(car)}</div>
      <div class="car-card-body">
        <div class="car-card-title">
          <div>
            <h3><a class="card-link" href="#/car/${esc(car.id)}" title="${name}">${carTitle(car)}</a></h3>
            <p class="muted small">${sub || '&nbsp;'}</p>
          </div>
          <div class="card-actions">
            <button class="icon-btn quick-add" data-action="show-docs" data-id="${esc(car.id)}" title="${t('docs.show')}" aria-label="${t('docs.showFor', { car: name })}">${icon('idCard')}</button>
            <button class="btn primary sm-btn" data-action="add-entry" data-id="${esc(car.id)}" aria-label="${t('card.addEntryFor', { car: name })}">${icon('plus')}<span>${t('btn.entry')}</span></button>
          </div>
        </div>
        <dl class="stats">
          <div><dt>${t('stats.km')}</dt><dd>${car.mileage ? fmtNum(car.mileage) : '–'}</dd></div>
          <div class="cost-stat"><dt>${thisYear()} · ${esc(currencySymbol())}</dt><dd><a class="cost-link" href="#/costs/${esc(car.id)}" title="${t('costs.show')}">${fmtNum(Math.round(costThisYear(entries)))}</a></dd></div>
          <div title="${perKmLabel()}"><dt>${t('stats.perKm')}</dt><dd>${perKm === null ? '–' : fmtNum(perKm, 2)}</dd></div>
        </dl>
        <div class="card-foot">${foot}</div>
      </div>
    </article>`;
}

// Car page: sidebar (photo, actions, vehicle data, photos, documents) and the
// main column (key figures, reminders by due date, history).
function renderCar(car) {
  if (isPhone()) return renderCarPhone(car);
  const entries = entriesFor(car.id);
  const history = historyFor(car.id);
  const photos = car.photos;
  const id = esc(car.id);
  const perKm = costPerKm([car]);
  const consumption = recentConsumption(car.id);
  const sub = [car.year, car.plate].filter(Boolean).map(esc).join(' · ');
  const tile = (label, value, extra = '', href = '') => (href
    ? `<a class="card tile tile-link" href="${href}" title="${t('costs.show')}"><div><span>${label}</span><strong>${value}</strong></div>${extra}</a>`
    : `<div class="card tile"><div><span>${label}</span><strong>${value}</strong></div>${extra}</div>`);

  $('#app').innerHTML = `
    <a href="#/" class="back">${icon('back')}${t('nav.back')}</a>
    <div class="car-layout">
      <aside class="card car-side">
        <div class="car-side-media">${photos[0]
          ? `<button class="thumb-img" data-action="view-photo" data-id="${id}" data-index="0" aria-label="${t('photos.view', { n: 1 })}">${coverImg(car)}</button>`
          : carMedia(car)}</div>
        <div class="car-side-body">
          <div>
            <h1>${carTitle(car)}</h1>
            ${sub ? `<p class="muted">${sub}</p>` : ''}
          </div>
          <div class="car-side-actions">
            <button class="btn primary" data-action="add-entry" data-id="${id}">${icon('plus')}${t('btn.entry')}</button>
            <button class="icon-btn outlined" data-action="edit-car" data-id="${id}" title="${t('car.edit')}" aria-label="${t('car.edit')}">${icon('pencil')}</button>
            <div class="menu-wrap">
              <button class="icon-btn outlined" data-action="toggle-menu" aria-haspopup="true" aria-expanded="false" title="${t('car.more')}" aria-label="${t('car.more')}">${icon('more')}</button>
              <div class="menu" hidden>
                <button data-action="edit-info" data-id="${id}">${icon('idCard')}${t('info.edit')}</button>
                ${photos[0] ? `<button data-action="crop-photo" data-id="${id}">${icon('crop')}${t('crop.title')}</button>` : ''}
                <button data-action="add-reminder" data-id="${id}">${icon('plus')}${t('rem.add')}</button>
                <button class="danger" data-action="delete-car" data-id="${id}">${icon('trash')}${t('car.delete')}</button>
              </div>
            </div>
          </div>
          ${infoBox(car)}
          ${photoSection(car)}
          ${docSection(car)}
          ${history.length ? `<button class="link-btn" data-action="print-history" data-id="${id}">${icon('printer')}${t('btn.pdf')}</button>` : ''}
        </div>
      </aside>

      <div class="car-main">
        <div class="tiles${consumption === null ? '' : ' four'}">
          ${tile(t('stats.km'), car.mileage ? fmtNum(car.mileage) : '–')}
          ${tile(t('tile.costYear', { year: thisYear() }), money0.format(costThisYear(entries)), costSpark(entries), `#/costs/${id}`)}
          ${tile(perKmLabel(), perKm === null ? '–' : fmtNum(perKm, 2))}
          ${consumption === null ? '' : tile(t('stats.consumption'), `${esc(fmtConsumption(consumption, false))} <small class="tile-unit">${t(`unit.${settings.consumption}`)}</small>`)}
        </div>

        <section class="rem-section${settings.remCollapsedPc ? ' collapsed' : ''}">
          <div class="section-head">
            ${remToggle(car, 'remCollapsedPc')}
            <button class="link-btn push-right" data-action="add-reminder" data-id="${id}">${icon('plus')}${t('rem.add')}</button>
          </div>
          ${reminderPanel(car)}
        </section>

        <div class="section-head history-head"><h2>${icon('history')}${t('history.title')}</h2></div>
        ${historyFilters(history)}
        <div id="entries"></div>
      </div>
    </div>`;

  renderEntries(car);
}

function photoSection(car) {
  const id = esc(car.id);
  const photos = car.photos;
  return `
    <section class="side-section">
      <h3 class="side-head">${t('photos.title')}${photos.length ? ` · ${photos.length}` : ''}</h3>
      <div class="photo-grid">
        ${photos.map((name, i) => `
          <div class="thumb">
            <button class="thumb-img" data-action="view-photo" data-id="${id}" data-index="${i}" aria-label="${t('photos.view', { n: i + 1 })}"><img data-file="${esc(recordFile(car, name))}" data-thumb="300x225" alt=""></button>
            <div class="thumb-actions">
              ${i > 0
                ? `<button class="icon-btn sm" data-action="cover-photo" data-id="${id}" data-photo="${esc(name)}" title="${t('photos.makeCover')}" aria-label="${t('photos.makeCover')}">${icon('star')}</button>`
                : `<button class="icon-btn sm" data-action="crop-photo" data-id="${id}" title="${t('crop.title')}" aria-label="${t('crop.title')}">${icon('crop')}</button>`}
              <button class="icon-btn sm" data-action="delete-photo" data-id="${id}" data-photo="${esc(name)}" title="${t('photos.delete')}" aria-label="${t('photos.delete')}">${icon('trash')}</button>
            </div>
          </div>`).join('')}
        <label class="thumb add" title="${t('photos.add')}">${icon('plus')}<span class="sr-only">${t('photos.add')}</span>
          <input type="file" multiple accept="${serverConfig.fileTypes.photos.join(',')}" data-upload="car-photos" data-id="${id}" hidden>
        </label>
      </div>
    </section>`;
}

function docSection(car) {
  const docs = documentsFor(car.id);
  return `
    <section class="side-section">
      <h3 class="side-head">${t('docs.title')}${docs.length ? ` · ${docs.length}` : ''}
        <button class="link-btn accent push-right" data-action="add-document" data-id="${esc(car.id)}">${icon('plus')}${t('docs.addShort')}</button>
      </h3>
      ${docList(car)}
    </section>`;
}

function historyFilters(history) {
  if (!history.length) return '';
  return `<div class="filters" role="group" aria-label="${t('filter.aria')}">${filterOptions(history).map(([value, label, n]) => `
    <button class="tchip${n ? '' : ' none'}" data-action="filter" data-type="${value}" aria-pressed="${filter.type === value}">
      ${value === 'all' ? '' : typeIcon(value)}${esc(label)}<span class="tchip-n">${n}</span>
    </button>`).join('')}</div>`;
}

// Car page on phones: small photo and name, key figures, tiles that open
// vehicle data, photos or documents, then reminders and history; actions at the bottom.
function renderCarPhone(car) {
  const entries = entriesFor(car.id);
  const history = historyFor(car.id);
  const photos = car.photos;
  const id = esc(car.id);
  const perKm = costPerKm([car]);
  const consumption = recentConsumption(car.id);
  const sub = [car.year, car.plate].filter(Boolean).map(esc).join(' · ');
  const fields = filledInfo(car).length;
  const tiles = [
    ['info', 'car', t('info.short'), fields],
    ['photos', 'image', t('photos.title'), photos.length],
    ['docs', 'file', t('docs.title'), documentsFor(car.id).length],
  ];
  const panel = { info: () => infoBox(car), photos: () => photoSection(car), docs: () => docSection(car) }[phonePanel];
  const size = phonePhotoSize();

  $('#app').innerHTML = `
    <div class="car-bar">
      <a href="#/" class="car-bar-back" title="${t('nav.back')}">${icon('back')}<span>${esc(carName(car))}</span></a>
      <button class="icon-btn" data-action="search-toggle" title="${t('search.aria')}" aria-label="${t('search.aria')}">${icon('search')}</button>
      <div class="menu-wrap">
        <button class="icon-btn" data-action="toggle-menu" aria-haspopup="true" aria-expanded="false" title="${t('car.more')}" aria-label="${t('car.more')}">${icon('more')}</button>
        <div class="menu" hidden>
          <button data-action="edit-car" data-id="${id}">${icon('pencil')}${t('car.edit')}</button>
          <button data-action="edit-info" data-id="${id}">${icon('idCard')}${t('info.edit')}</button>
          ${photos[0] ? `<button data-action="crop-photo" data-id="${id}">${icon('crop')}${t('crop.title')}</button>` : ''}
          <button data-action="add-document" data-id="${id}">${icon('file')}${t('docs.addShort')}</button>
          ${history.length ? `<button data-action="print-history" data-id="${id}">${icon('printer')}${t('btn.pdf')}</button>` : ''}
          <button class="danger" data-action="delete-car" data-id="${id}">${icon('trash')}${t('car.delete')}</button>
        </div>
      </div>
    </div>

    <div class="car-phone-head" data-size="${size}">
      <div class="car-phone-photo">${photos[0]
        ? `<button class="thumb-img" data-action="view-photo" data-id="${id}" data-index="0" aria-label="${t('photos.view', { n: 1 })}">${coverImg(car)}</button>`
        : carMedia(car)}</div>
      <div class="car-phone-name">
        <h1>${carTitle(car)}</h1>
        ${sub ? `<p class="muted">${sub}</p>` : ''}
        <div class="phone-stats">
          <div><span>${t('stats.km')}</span><strong>${car.mileage ? fmtNum(car.mileage) : '–'}</strong></div>
          <a href="#/costs/${id}" title="${t('costs.show')}"><span>${t('tile.costYear', { year: thisYear() })}</span><strong>${money0.format(costThisYear(entries))}</strong></a>
          <div><span>${perKmLabel()}</span><strong>${perKm === null ? '–' : fmtNum(perKm, 2)}</strong></div>
          ${consumption === null ? '' : `<div><span>${t('stats.consumption')}</span><strong>${esc(fmtConsumption(consumption))}</strong></div>`}
        </div>
      </div>
      ${photos[0] ? `
      <div class="photo-zoom">
        <button class="icon-btn sm" data-action="photo-size" data-step="1" title="${t('photos.larger')}" aria-label="${t('photos.larger')}" ${size === PHONE_PHOTO_SIZES - 1 ? 'disabled' : ''}>${icon('plus')}</button>
        <button class="icon-btn sm" data-action="photo-size" data-step="-1" title="${t('photos.smaller')}" aria-label="${t('photos.smaller')}" ${size === 0 ? 'disabled' : ''}>${icon('minus')}</button>
      </div>` : ''}
    </div>

    <div class="phone-tiles">${tiles.map(([key, ic, label, count]) => `
      <button class="card phone-tile" data-action="phone-panel" data-panel="${key}" aria-expanded="${phonePanel === key}">
        ${icon(ic)}<strong>${label}</strong><span class="muted">${count}</span>
      </button>`).join('')}
    </div>
    ${panel ? `<div class="card phone-panel">${panel()}</div>` : ''}

    <section class="rem-section${settings.remCollapsed ? ' collapsed' : ''}">
      <div class="section-head">
        ${remToggle(car, 'remCollapsed')}
        <button class="link-btn push-right" data-action="add-reminder" data-id="${id}">${icon('plus')}${t('rem.addShort')}</button>
      </div>
      ${reminderPanel(car, true)}
    </section>

    <div class="section-head history-head"><h2>${icon('history')}${t('history.title')}</h2></div>
    ${historyFilters(history)}
    <div id="entries"></div>

    <div class="phone-actions">
      <a href="#/" class="icon-btn outlined" title="${t('nav.back')}" aria-label="${t('nav.back')}">${icon('back')}</a>
      <button class="btn primary" data-action="add-entry" data-id="${id}">${icon('plus')}${t('btn.entry')}</button>
      <button class="icon-btn outlined" data-action="add-reminder" data-id="${id}" title="${t('rem.add')}" aria-label="${t('rem.add')}">${icon('alarm')}</button>
      <label class="icon-btn outlined" title="${t('photos.add')}">${icon('camera')}<span class="sr-only">${t('photos.add')}</span>
        <input type="file" multiple accept="${serverConfig.fileTypes.photos.join(',')}" data-upload="car-photos" data-id="${id}" hidden>
      </label>
    </div>`;

  renderEntries(car);
}

// Size of the car photo on phones: small, medium, full width
const PHONE_PHOTO_SIZES = 3;
const phonePhotoSize = () => Math.min(PHONE_PHOTO_SIZES - 1, Math.max(0, Number(settings.phonePhotoSize) || 0));

// History filter: all and every entry type, with counts
function filterOptions(entries) {
  if (filter.type !== 'all' && !ENTRY_TYPES.includes(filter.type)) filter.type = 'all';
  return [
    ['all', t('filter.all'), entries.length],
    ...ENTRY_TYPES.map((type) => [type, typeLabel(type), entries.filter((e) => e.type === type).length]),
  ];
}

// Mini bar chart of this year's costs per month (in the cost tile)
function costSpark(entries) {
  const year = thisYear();
  const months = monthTotals(entries, year).map((total, i) => ({ key: `${year}-${String(i + 1).padStart(2, '0')}`, total }));
  const max = Math.max(...months.map((m) => m.total));
  if (!max) return '';
  const label = (m) => `${asDate(`${m.key}-01`).toLocaleDateString(locale(), { month: 'long' })}: ${money.format(m.total)}`;
  return `
    <div class="spark" role="img" aria-label="${esc(months.filter((m) => m.total).map(label).join(', '))}">
      ${months.map((m) => `<span class="${m.total === max ? 'peak' : ''}" title="${esc(label(m))}" style="height:${m.total ? Math.max(10, m.total / max * 100) : 0}%"></span>`).join('')}
    </div>`;
}

/* ---------- Cost analysis (#/costs, #/costs/<car>) ---------- */

// Figures come from core.js (yearFigures, allYearsFigures); this part only formats them.
const CAR_SLOTS = 5; // own colours for the first five vehicles, the rest is "others"
const costView = { year: null, mode: 'type' };
let costBuckets = []; // bars of the current chart, for the tooltip

const monthLabel = (month, style = 'short') => asDate(`2000-${String(month).padStart(2, '0')}-01`)
  .toLocaleDateString(locale(), { month: style }).replace(/\.$/, '');
const monthRange = (to) => (to > 1 ? `${monthLabel(1)}–${monthLabel(to)}` : monthLabel(1));
const typeSeries = (type) => ({ attr: `data-color="${TYPES[type].color}"`, label: typeLabel(type) });
const carSlot = (car) => Math.min(CAR_SLOTS, db.cars.indexOf(car));
const carSeries = (slot) => ({ attr: `data-car="${slot}"`, label: slot >= CAR_SLOTS ? t('costs.otherCars') : db.cars[slot] ? carName(db.cars[slot]) : '' });
// Bars: by type for one car, by vehicle (slot) for all
const CAR_SLOT_KEYS = Array.from({ length: CAR_SLOTS + 1 }, (_, slot) => slot);
const partsBy = (car) => (car ? {} : { keys: CAR_SLOT_KEYS, keyOf: (e) => carSlot(carById(e.car)) });
const seriesOf = (car) => (car ? typeSeries : carSeries);
const withSeries = (car, parts) => parts.map((p) => ({ ...seriesOf(car)(p.key), value: p.value }));

// "−322" in green (cheaper) or "+60" in red
const signed = (d) => {
  const v = Math.round(d);
  return `<span class="${v > 0 ? 'bad' : v < 0 ? 'good' : 'muted'}">${v > 0 ? '+' : v < 0 ? '−' : '±'}${fmtNum(Math.abs(v))}</span>`;
};

// Grid step: 1, 2, 2.5 or 5 × 10^n, about two lines per chart
function gridStep(max) {
  const raw = max / 2 || 1;
  const base = 10 ** Math.floor(Math.log10(raw));
  return [5, 2.5, 2, 1].map((f) => f * base).find((v) => v <= raw);
}

function renderCosts(car) {
  const cars = car ? [car] : db.cars;
  const ids = new Set(cars.map((c) => c.id));
  // Costs come from entries with an amount; the km driven from every entry with a mileage
  const kmEntries = db.entries.filter((e) => ids.has(e.car));
  const entries = kmEntries.filter((e) => e.type !== 'documents' && Number(e.cost) > 0);
  const now = thisYear();
  const years = [...new Set([now, ...entries.map((e) => e.date.slice(0, 4))])].sort();
  if (costView.year !== 'all' && !years.includes(costView.year)) costView.year = now;
  const year = costView.year;
  const shown = years.slice(-3);
  // Compact with the table next to the chart, or everything below each other
  const layout = settings.costLayout === 'stacked' ? 'stacked' : 'split';
  if (year !== 'all' && !shown.includes(year)) shown.splice(0, 1, year);

  $('#app').innerHTML = `
    ${car
      ? `<a href="#/car/${esc(car.id)}" class="back">${icon('back')}${esc(carName(car))}</a>`
      : `<a href="#/" class="back">${icon('back')}${t('nav.back')}</a>`}
    <div class="costs-head">
      <div class="costs-title">
        <h1>${t('costs.title')}${car ? '' : ` · ${t('costs.allCarsLower')}`}</h1>
        ${car && db.cars.length > 1 ? `<a class="link-btn accent" href="#/costs">${t('nav.back')}${icon('chevronRight')}</a>` : ''}
      </div>
      <div class="costs-controls">
        ${segmented('costYear', t('costs.yearAria'), [...shown.map((y) => [y, y]), ['all', t('costs.allYears')]], year)}
        <div class="layout-toggle" role="group" aria-label="${t('costs.layout')}">
          ${[['split', 'columns'], ['stacked', 'rows']].map(([value, iconName]) => `
            <button class="icon-btn sm" data-action="cost-layout" data-layout="${value}" aria-pressed="${layout === value}"
              title="${t(`costs.layout.${value}`)}" aria-label="${t(`costs.layout.${value}`)}">${icon(iconName)}</button>`).join('')}
        </div>
      </div>
    </div>
    <div class="costs${layout === 'split' ? ' split' : ''}">
      ${!entries.length ? emptyState('wrench', t('costs.emptyTitle'), t('costs.emptyText'))
        : year === 'all' ? costsAllYears(car, cars, entries, kmEntries) : costsYear(car, cars, entries, year, kmEntries)}
    </div>`;
}

const costTile = (label, value, sub, cls = '') =>
  `<div class="card tile${cls ? ` ${cls}` : ''}"><div><span>${label}</span><strong>${value}</strong>${sub ? `<small class="muted">${sub}</small>` : ''}</div></div>`;

// One year: key figures, shares, bars per month and the table per type
function costsYear(car, cars, entries, year, kmEntries) {
  const fig = yearFigures({ entries, kmEntries, cars, year, today: today(), ...partsBy(car) });
  const { current, months, total, types, avg, prevYear, hasPrev } = fig;
  const period = entries.filter((e) => e.date.startsWith(year));
  const range = monthRange(months);
  const compare = current ? `${range} ${prevYear}` : prevYear;

  const tiles = `
    <div class="tiles costs-tiles">
      ${costTile(t('costs.total', { year }), money0.format(total), car
        ? (hasPrev ? `${signed(total - fig.prevSameTotal)} ${esc(t('costs.vs', { period: compare }))}` : '')
        : esc(tn('count.cars', cars.length)))}
      ${costTile(t('costs.avgPerMonth'), money0.format(avg), esc(range))}
      ${costTile(t('stats.perKm'), fig.perKm === null ? '–' : money.format(fig.perKm), fig.perKm === null ? '' : esc(t('costs.kmDriven', { km: km(fig.driven), year })))}
      ${fig.projection !== null
        ? costTile(t('costs.projection', { year }), money0.format(fig.projection), esc(t('costs.projectionSub')), 'accent')
        : costTile(t('costs.noFuel'), money0.format(fig.noFuel), esc(t('costs.noFuelSub')))}
    </div>`;

  // Bars per month: by type (one car) or by vehicle (all), the previous year behind
  const typeMode = !car || costView.mode === 'type';
  const buckets = fig.buckets.map((f) => {
    const b = { label: monthLabel(f.month, 'narrow'), long: `${monthLabel(f.month, 'long')} ${year}`, parts: withSeries(car, f.parts), total: f.total };
    if (car && hasPrev) b.prev = f.prev;
    // Estimate for the rest of the year (total view)
    if (car && !typeMode && f.future && current) b.estimate = avg;
    // Outliers: a month far above the average, mostly one type
    if (car && !typeMode && f.top) { b.note = typeLabel(f.top); b.hi = true; }
    return b;
  });

  const hasEstimate = buckets.some((b) => b.estimate);
  const legendTypes = (list) => `<ul class="costs-legend">${list.map((s) => `<li><span class="dot" ${s.attr}></span>${esc(s.label)}</li>`).join('')}</ul>`;
  const usedTypes = COST_TYPES.filter((type) => types[type]).map(typeSeries);
  const ghostItem = hasPrev ? `<li><span class="dot ghost"></span>${prevYear}</li>` : '';
  let head = '';
  let legend = '';
  if (car) {
    // Both legends share one cell, so the card keeps its height when switching
    legend = `<div class="costs-legends">
      <ul class="costs-legend"${typeMode ? '' : ' aria-hidden="true" data-off'}>${usedTypes.map((s) => `<li><span class="dot" ${s.attr}></span>${esc(s.label)}</li>`).join('')}${ghostItem}</ul>
      <ul class="costs-legend"${typeMode ? ' aria-hidden="true" data-off' : ''}><li><span class="dot total"></span>${year}</li>${ghostItem}
        ${hasEstimate ? `<li><span class="dot estimate"></span>${t('costs.estimated')}</li>` : ''}</ul>
    </div>`;
    head = segmented('costMode', t('costs.modeAria'), [['type', t('costs.byType')], ['total', t('costs.totalMode')]], costView.mode);
  } else {
    const slots = [...new Set(period.map((e) => carSlot(carById(e.car))))].sort((a, b) => a - b);
    head = legendTypes(slots.map(carSeries));
  }

  return `
    ${tiles}
    ${costShares(types, total, t('costs.where'))}
    ${car ? '' : costPerCar(cars, period, year, kmEntries.filter((e) => e.date.startsWith(year)))}
    <div class="costs-pair">
      <section class="card costs-card">
        <div class="costs-card-head"><h2>${t('costs.perMonthChart')}</h2>${head}</div>
        ${costChart(buckets, { avg: car ? avg : 0, avgLabel: typeMode ? t('costs.avgLine', { amount: fmtNum(Math.round(avg)) }) : `Ø ${fmtNum(Math.round(avg))}`, total: !typeMode })}
        ${legend}
      </section>
      ${costTable(car, types, total, hasPrev ? fig.prevTypes : null, prevYear,
        current ? t('costs.footSame', { period: compare }) : t('costs.footYear', { year: prevYear }))}
    </div>
    ${car ? fuelCard(consumptionOf(car.id).filter((i) => i.date.startsWith(year)), types.fuel ? fig.fuelPerKm : null) : ''}`;
}

const FUEL_BARS = 24; // full tanks shown in the consumption chart

// Fuel of one car in a period: average consumption, fuel cost per km and one bar per
// full tank (the last FUEL_BARS); implausible intervals are left out and counted.
function fuelCard(intervals, fuelPerKm) {
  const plausible = intervals.filter((i) => i.plausible);
  if (!plausible.length && fuelPerKm === null) return '';
  const avg = averageConsumption(intervals);
  const shown = plausible.slice(-FUEL_BARS);
  const unit = (l100) => consumptionIn(l100, settings.consumption);
  const max = Math.max(...shown.map((i) => unit(i.l100))) * 1.15;
  const label = (i) => `${fmtDateNum(i.date)}: ${fmtConsumption(i.l100)} · ${km(i.km)} · ${fmtNum(i.litres, 2)} l`;
  const skipped = intervals.length - plausible.length;
  const figure = (name, value) => `<div><span>${name}</span><strong>${value}</strong></div>`;
  return `
    <section class="card costs-card fuel-card">
      <div class="costs-card-head"><h2>${t('fuel.title')}</h2>${skipped ? `<span class="muted small">${esc(tn('fuel.skipped', skipped))}</span>` : ''}</div>
      <div class="fuel-figures">
        ${figure(t('stats.consumption'), esc(fmtConsumption(avg)))}
        ${figure(t('fuel.perKm'), fuelPerKm === null ? '–' : money.format(fuelPerKm))}
        ${figure(t('fuel.fullTanks'), plausible.length)}
      </div>
      ${shown.length ? `
        <div class="fbars" style="--n:${shown.length}" role="img" aria-label="${esc(t('fuel.chartAria', { unit: t(`unit.${settings.consumption}`) }))}">
          ${shown.map((i) => `<i tabindex="0" style="height:${unit(i.l100) / max * 100}%" title="${esc(label(i))}" aria-label="${esc(label(i))}"></i>`).join('')}
          ${avg === null ? '' : `<span class="favg" style="bottom:${unit(avg) / max * 100}%"><b>Ø ${esc(fmtConsumption(avg, false))}</b></span>`}
        </div>
        <div class="faxis"><span>${fmtDateNum(shown[0].date)}</span><span>${fmtDateNum(shown.at(-1).date)}</span></div>` : ''}
    </section>`;
}

// All years: totals since purchase, average per full year, bars per year
function costsAllYears(car, cars, entries, kmEntries) {
  const now = thisYear();
  const fig = allYearsFigures({ entries, kmEntries, cars, today: today(), purchaseDate: car?.info?.purchaseDate, ...partsBy(car) });
  const { months, total, types, full, price } = fig;
  const sinceLabel = asDate(fig.first).toLocaleDateString(locale(), { month: 'short', year: 'numeric' });

  const tiles = `
    <div class="tiles costs-tiles">
      ${costTile(t('costs.upkeepTotal'), money0.format(total), esc(t('costs.since', { date: sinceLabel })))}
      ${costTile(t('costs.avgPerYear'), money0.format(fig.perYear), esc(full.length
        ? tn('costs.fullYears', full.length, { from: full[0], to: full.at(-1) }) : t('costs.extrapolated')))}
      ${costTile(t('stats.perKm'), fig.perKm === null ? '–' : money.format(fig.perKm), fig.perKm === null ? '' : esc(t('costs.kmDrivenAll', { km: km(fig.driven) })))}
      ${price
        ? costTile(t('costs.withPurchase'), money0.format(total + price), esc(t('costs.withPurchaseSub', { price: money0.format(price) })), 'accent')
        : costTile(t('costs.noFuel'), money0.format(fig.noFuel), esc(t('costs.noFuelSub')))}
    </div>`;

  const buckets = fig.buckets.map((f) => ({
    label: f.partialStart ? t('costs.fromMonth', { year: f.year, month: monthLabel(fig.firstMonth) }) : f.year,
    long: f.year, parts: withSeries(car, f.parts), total: f.total,
    ...(f.running && { star: true, estimateTop: f.estimateTop }),
  }));
  const series = car ? COST_TYPES.filter((type) => types[type]).map(typeSeries)
    : [...new Set(entries.map((e) => carSlot(carById(e.car))))].sort((a, b) => a - b).map(carSeries);
  const note = months < 12 ? `<span class="muted small">${esc(t('costs.ytdNote', { year: now, range: `${monthLabel(months + 1)}–${monthLabel(12)}` }))}</span>` : '';

  return `
    ${tiles}
    ${costShares(types, total, `${t('costs.where')} · ${car ? t('costs.sincePurchase') : t('costs.allTime')}`)}
    ${car ? '' : costPerCar(cars, entries, 'all', kmEntries)}
    <section class="card costs-card">
      <div class="costs-card-head"><h2>${t('costs.perYearChart')}</h2>${note}</div>
      ${costChart(buckets, { year: true })}
      <ul class="costs-legend">${series.map((s) => `<li><span class="dot" ${s.attr}></span>${esc(s.label)}</li>`).join('')}</ul>
    </section>
    ${car ? fuelCard(consumptionOf(car.id), types.fuel ? fig.fuelPerKm : null) : ''}`;
}

// "Where does the money go?": one bar with the share of every type, largest first
function costShares(types, total, title) {
  const list = COST_TYPES.filter((type) => types[type]).sort((a, b) => types[b] - types[a]);
  const pct = (type) => Math.round(types[type] / total * 100);
  return `
    <section class="card costs-mix">
      <div class="costs-card-head"><h2>${esc(title)}</h2><span class="muted">${money0.format(total)}</span></div>
      <div class="mix-bar" role="img" aria-label="${esc(list.map((type) => `${typeLabel(type)} ${pct(type)} %`).join(', '))}">
        ${list.map((type) => `<i data-color="${TYPES[type].color}" style="flex-grow:${types[type]}" title="${esc(`${typeLabel(type)}: ${money.format(types[type])}`)}"></i>`).join('')}
      </div>
      <div class="mix-labels" aria-hidden="true">
        ${list.map((type) => `<span style="flex-grow:${types[type]}">${pct(type) >= 4 ? `<b>${pct(type)}%</b> ${typeLabel(type)}` : ''}</span>`).join('')}
      </div>
    </section>`;
}

// All vehicles: one row per car with its costs by type; a click opens its costs
// kmEntries: entries of the period whose mileages give the km driven (also without a cost)
function costPerCar(cars, entries, year, kmEntries) {
  const rows = cars.map((c) => {
    const list = entries.filter((e) => e.car === c.id);
    return { car: c, list, total: sum(list), types: byType(list), driven: kmDriven([c], kmEntries, year === 'all' || year === thisYear()) };
  });
  const max = Math.max(...rows.map((r) => r.total)) || 1;
  const used = COST_TYPES.filter((type) => rows.some((r) => r.types[type]));
  return `
    <section class="card costs-cars">
      <div class="costs-card-head"><h2>${t('costs.perCar')}</h2><span class="muted small">${t('costs.perCarHint')}</span></div>
      ${rows.map((r) => `
        <a class="pcar" href="#/costs/${esc(r.car.id)}">
          <span class="pcar-name"><strong>${esc(carName(r.car))}</strong><small class="muted">${[r.car.plate, r.driven ? km(r.driven) : ''].filter(Boolean).map(esc).join(' · ')}</small></span>
          <span class="pcar-bar"><span style="width:${r.total / max * 100}%">${COST_TYPES.filter((type) => r.types[type]).map((type) =>
            `<i data-color="${TYPES[type].color}" style="flex-grow:${r.types[type]}" title="${esc(`${typeLabel(type)}: ${money.format(r.types[type])}`)}"></i>`).join('')}</span></span>
          <strong class="pcar-total">${money0.format(r.total)}</strong>
          <span class="pcar-km muted">${r.driven >= 100 ? esc(t('costs.perKmShort', { amount: fmtNum(r.total / r.driven, 2) })) : ''}</span>
          ${icon('chevronRight')}
        </a>`).join('')}
      <ul class="costs-legend">${used.map(typeSeries).map((s) => `<li><span class="dot" ${s.attr}></span>${esc(s.label)}</li>`).join('')}</ul>
    </section>`;
}

// Bar chart: stacked parts, optional previous year behind (prev), estimates
// (dashed), an average line and labels above the bars.
function costChart(buckets, { avg = 0, avgLabel = '', total = false, year = false } = {}) {
  costBuckets = buckets;
  const top = (b) => b.total + (b.estimateTop ?? 0);
  const max = Math.max(1, ...buckets.map((b) => Math.max(top(b), b.prev ?? 0, b.estimate ?? 0)));
  const step = gridStep(max);
  const pct = (v) => `${v / max * 100}%`;
  return `
    <div class="cchart${year ? ' years' : ''}" style="--n:${buckets.length}">
      <div class="cgrid" aria-hidden="true">
        ${Array.from({ length: Math.floor(max / step) }, (_, i) => `<span style="bottom:${pct((i + 1) * step)}"><i>${fmtNum((i + 1) * step)}</i></span>`).join('')}
      </div>
      <div class="cbars">
        ${buckets.map((b, i) => `
          <div class="ccol${b.hi ? ' hi' : ''}" tabindex="0" data-bucket="${i}" aria-label="${esc(`${b.long}: ${money.format(b.total)}`)}">
            ${b.prev ? `<span class="cghost" style="height:${pct(b.prev)}"></span>` : ''}
            <div class="cbar">
              ${b.total ? `<span class="cval">${b.note ? `<em>${esc(b.note)}</em>` : ''}${fmtNum(Math.round(b.total))}${b.star ? '*' : ''}</span>` : ''}
              ${b.estimateTop ? `<span class="cest" style="height:${pct(b.estimateTop)}"></span>` : ''}
              ${b.estimate ? `<span class="cest" style="height:${pct(b.estimate)}"></span>` : ''}
              ${b.total ? `<div class="cstack" style="height:${pct(b.total)}">${total
                ? '<i class="ctotal"></i>'
                : b.parts.map((p) => `<i ${p.attr} style="flex-grow:${p.value}"></i>`).join('')}</div>` : ''}
            </div>
          </div>`).join('')}
        ${avg ? `<div class="cavg" style="bottom:${pct(avg)}" aria-hidden="true"><span>${esc(avgLabel)}</span></div>` : ''}
      </div>
      <div class="caxis" aria-hidden="true">${buckets.map((b) => `<span>${esc(b.label)}</span>`).join('')}</div>
      <div class="ctip" id="costTip" hidden></div>
    </div>`;
}

// Tooltip of a bar: period, total, the parts and the previous year
function showCostTip(col) {
  const tip = $('#costTip');
  const b = costBuckets[Number(col.dataset.bucket)];
  if (!tip || !b || (!b.total && !b.prev)) return;
  tip.innerHTML = `<strong>${esc(b.long)}</strong><span class="ctip-total">${esc(money.format(b.total))}</span>
    ${b.parts.map((p) => `<span class="ctip-row"><span class="dot" ${p.attr}></span>${esc(p.label)}<b>${esc(fmtNum(Math.round(p.value)))}</b></span>`).join('')}
    ${b.prev ? `<span class="ctip-row"><span class="dot ghost"></span>${esc(t('costs.prevYearShort'))}<b>${esc(fmtNum(Math.round(b.prev)))}</b></span>` : ''}`;
  tip.hidden = false;
  const chart = col.closest('.cchart').getBoundingClientRect();
  const rect = col.getBoundingClientRect();
  tip.style.left = `${Math.min(Math.max(0, rect.left - chart.left + rect.width / 2 - tip.offsetWidth / 2), chart.width - tip.offsetWidth)}px`;
}

// Table per type, largest first: amount, share and the change compared with the
// previous year; for a single car a type opens its history filtered by that type.
function costTable(car, types, total, prev, prevYear, footnote) {
  const list = COST_TYPES.filter((type) => types[type]).sort((a, b) => types[b] - types[a]);
  return `
    <section class="card costs-table-card">
      <table class="costs-table">
        <caption class="sr-only">${t('costs.tableAria')}</caption>
        <thead><tr>
          <th>${t('costs.type')}</th><th class="num">${esc(currencySymbol())}</th><th class="part-col">${t('costs.share')}</th>
          ${prev ? `<th class="num">${esc(t('costs.vs', { period: prevYear }))}*</th>` : ''}
        </tr></thead>
        <tbody>${list.map((type) => `
          <tr>
            <td><span class="dot" data-color="${TYPES[type].color}"></span>${car
              ? `<a class="type-link" href="#/car/${esc(car.id)}/${type}">${typeLabel(type)} ›</a>` : typeLabel(type)}</td>
            <td class="num">${fmtNum(Math.round(types[type]))}</td>
            <td class="part-col"><span class="part-cell"><span class="part-bar"><i data-color="${TYPES[type].color}" style="width:${types[type] / total * 100}%"></i></span>
              <small class="muted">${fmtNum(Math.round(types[type] / total * 100))}%</small></span></td>
            ${prev ? `<td class="num">${signed(types[type] - prev[type])}</td>` : ''}
          </tr>`).join('')}
        </tbody>
      </table>
      <p class="muted small costs-foot">${[prev ? footnote : '', t('costs.footHidden')].filter(Boolean).map(esc).join(' · ')}</p>
    </section>`;
}

document.addEventListener('change', (ev) => {
  const { name, value } = ev.target;
  if (name !== 'costYear' && name !== 'costMode') return;
  if (name === 'costYear') costView.year = value;
  else costView.mode = value;
  route();
});

for (const type of ['pointerover', 'focusin']) {
  document.addEventListener(type, (ev) => {
    const col = ev.target.closest?.('.ccol');
    if (col) showCostTip(col);
  });
}
for (const type of ['pointerout', 'focusout']) {
  document.addEventListener(type, (ev) => {
    if (ev.target.closest?.('.ccol') && !ev.relatedTarget?.closest?.('.ccol')) {
      const tip = $('#costTip');
      if (tip) tip.hidden = true;
    }
  });
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Interval only ("every 15'000 km", "yearly") – the due date is shown by the group
function reminderInterval(r) {
  if (r.intervalKm) return t('rem.everyKm', { km: km(r.intervalKm) });
  if (r.intervalMonths === 12) return t('rem.yearlyPlain');
  return r.intervalMonths ? tn('rem.everyMonths', r.intervalMonths) : '';
}

// Heading that folds the reminders; key: the setting, separate for phone and PC
function remToggle(car, key) {
  const states = remindersFor(car.id).sort(bySoonest);
  return `
    <button class="rem-toggle" data-action="toggle-reminders" data-key="${key}" aria-expanded="${!settings[key]}">
      <h2>${icon('alarm')}${t('rem.title')}</h2>${states.length ? `<span class="count-pill" data-level="${states[0].level}">${states.length}</span>` : ''}${icon('chevronDown')}
    </button>`;
}

// All reminders of the car, grouped by due date (or mileage); several due on
// the same day can be logged as done together.
// compact (phones): one row per date with the titles joined and a single check
function reminderPanel(car, compact = false) {
  const states = remindersFor(car.id).sort(bySoonest);
  if (!states.length) return `<div class="card rem-panel"><p class="muted small rem-empty">${t('rem.empty')}</p></div>`;
  const groups = new Map();
  for (const s of states) {
    const when = dueWhen(s);
    if (!groups.has(when.full)) groups.set(when.full, { when, list: [] });
    groups.get(when.full).list.push(s);
  }
  if (compact) {
    return `<div class="card rem-panel compact">${[...groups.values()].map(({ when, list }) => {
      const ids = list.map((s) => s.r.id).join(',');
      const titles = list.map((s) => s.r.title).join(' + ');
      return `
        <div class="rem-group" data-level="${list[0].level}">
          <span class="leaf"><span>${esc(when.leafTop)}</span><strong>${esc(when.leafNum)}</strong></span>
          <div class="rem-body">
            <span class="rem-titles">${list.map((s) => `<button class="rem-name" data-action="edit-reminder" data-id="${esc(s.r.id)}">${esc(s.r.title)}</button>`).join(' + ')}</span>
            <small class="rem-when">${esc(`${when.relDays} · ${when.num}`)}</small>
          </div>
          <button class="check-btn" ${list.length > 1 ? `data-action="reminders-done" data-ids="${esc(ids)}"` : `data-action="reminder-done" data-id="${esc(ids)}"`} title="${t('rem.done')}" aria-label="${esc(`${t('rem.done')}: ${titles}`)}">${icon('check')}</button>
        </div>`;
    }).join('')}</div>`;
  }
  return `<div class="card rem-panel">${[...groups.values()].map(({ when, list }) => `
    <div class="rem-group" data-level="${list[0].level}">
      <span class="leaf"><span>${esc(when.leafTop)}</span><strong>${esc(when.leafNum)}</strong></span>
      <div class="rem-body">
        <div class="rem-head">
          <strong class="rem-when">${esc(`${capitalize(when.relDays)} · ${when.num}`)}</strong>
          ${list.length > 1 ? `<button class="btn ghost sm-btn" data-action="reminders-done" data-ids="${esc(list.map((s) => s.r.id).join(','))}">${list.length === 2 ? t('rem.bothDone') : t('rem.allDone')}</button>` : ''}
        </div>
        ${list.map((s) => `
          <div class="rem-item">
            <button class="rem-name" data-action="edit-reminder" data-id="${esc(s.r.id)}">${esc(s.r.title)}${reminderInterval(s.r) ? ` <span class="muted">· ${esc(reminderInterval(s.r))}</span>` : ''}</button>
            <button class="check-btn" data-action="reminder-done" data-id="${esc(s.r.id)}" title="${t('rem.done')}" aria-label="${esc(`${t('rem.done')}: ${s.r.title}`)}">${icon('check')}</button>
          </div>`).join('')}
      </div>
    </div>`).join('')}</div>`;
}

// Documents of a car: preview (first image, otherwise an icon), name and validity.
function docList(car) {
  const docs = documentsFor(car.id);
  if (!docs.length) return `<p class="muted small">${t('docs.emptyText')}</p>`;
  return `<ul class="doc-list">${docs.map((doc) => {
    const cover = coverOf(doc);
    const files = doc.attachments.length;
    return `
      <li>
        <button class="doc-thumb" data-action="view-document" data-id="${esc(doc.id)}" ${files ? '' : 'disabled'} aria-label="${esc(t('att.view', { name: doc.title }))}">
          ${cover ? `<img data-file="${esc(cover.path)}" data-thumb="${cover.thumb}" alt="">` : icon(DOC_KIND_ICONS[doc.kind] ?? 'file')}
        </button>
        <button class="doc-name" data-action="edit-document" data-id="${esc(doc.id)}">
          <span>${esc(doc.title)}</span>${docValidity(doc)}
        </button>
      </li>`;
  }).join('')}</ul>`;
}

// "valid until 03.2031", "expires 31.12.2026" (within 60 days) or "expired 01.01.2026"
function docValidity(doc) {
  if (!doc.validUntil) return '';
  const days = daysUntil(doc.validUntil);
  if (days < 0) return `<small class="bad">${esc(t('doc.expired', { date: fmtDateNum(doc.validUntil) }))}</small>`;
  if (days <= UPCOMING_DAYS) return `<small class="warn">${esc(t('doc.expires', { date: fmtDateNum(doc.validUntil) }))}</small>`;
  const monthYear = asDate(doc.validUntil).toLocaleDateString(locale(), { month: '2-digit', year: 'numeric' });
  return `<small class="muted">${esc(t('doc.validUntilShort', { date: monthYear }))}</small>`;
}

// Fields that stay visible when the vehicle data is collapsed: chosen per car
// (info.pinned, PIN_MIN–PIN_MAX fields) or by default VIN and type approval.
const PIN_MIN = 2;
const PIN_MAX = 6;
const defaultPins = () => INFO_FIELDS.filter((f) => f.pinned).map((f) => f.key);
const pinnedKeys = (car) => (Array.isArray(car.info?.pinned) ? car.info.pinned : defaultPins());

// Vehicle data fields of the tyre sets; they also show the tyre distance
const TIRE_FIELDS = { summer: 'tiresSummer', winter: 'tiresWinter' };
const tireSetOf = (key) => TIRE_SETS.find((s) => TIRE_FIELDS[s] === key);
const tiresOf = (car) => tireDistances(historyFor(car.id), car.mileage || 0);

// Fields with a value: entered, or a tyre set with swaps
function filledInfo(car, tires = tiresOf(car)) {
  const info = car.info ?? {};
  return INFO_FIELDS.filter((f) => (info[f.key] != null && info[f.key] !== '') || tires.sets[tireSetOf(f.key)]?.used);
}

// A field's value as HTML; a tyre set adds its tyre distance and whether it is mounted:
// "205/55 R16 91H" / "8,200 km · mounted"
function infoValue(f, info, tires) {
  const value = info[f.key];
  const shown = value != null && value !== '' ? (f.format ? f.format(value) : esc(value)) : '';
  const set = tires.sets[tireSetOf(f.key)];
  if (!set?.used) return shown;
  const distance = `<span${set.gaps ? ` title="${esc(t('tire.gaps'))}"` : ''}>${set.gaps ? '≥ ' : ''}${esc(`${fmtNum(set.km)} km`)}</span>`;
  const mounted = tires.mounted === tireSetOf(f.key) ? ` · <span class="good">${esc(t('tire.mounted'))}</span>` : '';
  return `${shown}<span class="tire-km muted">${distance}${mounted}</span>`;
}

function infoBox(car) {
  const info = car.info ?? {};
  const pins = pinnedKeys(car);
  const tires = tiresOf(car);
  const filled = filledInfo(car, tires);
  // The chosen fields come first
  const rows = [...filled.filter((f) => pins.includes(f.key)), ...filled.filter((f) => !pins.includes(f.key))];
  const hiddenCount = rows.filter((f) => !pins.includes(f.key)).length;
  const collapsible = hiddenCount > 0;
  const collapsed = collapsible && infoCollapsed;
  const id = esc(car.id);
  return `
    <section class="side-section infobox-wrap${collapsed ? ' collapsed' : ''}" id="infobox">
      <div class="side-head">
        ${t('info.title')}
        <div class="infobox-actions">
          ${rows.length ? `<button class="icon-btn sm" data-action="edit-info" data-id="${id}" title="${t('info.edit')}" aria-label="${t('info.edit')}">${icon('pencil')}</button>` : ''}
          ${collapsible ? `<button class="icon-btn sm info-toggle" data-action="toggle-info" aria-expanded="${!collapsed}" title="${t('info.toggle')}" aria-label="${t('info.toggleAria')}">${icon('chevronDown')}</button>` : ''}
        </div>
      </div>
      <div class="infobox">
      ${rows.length
        ? `<dl class="info-list">${rows.map((f) => `
            <div${pins.includes(f.key) ? ' class="pinned"' : ''}><dt>${fieldName(f)}</dt><dd>${infoValue(f, info, tires)}</dd></div>`).join('')}
          </dl>
          ${collapsible ? `<button class="info-more" data-action="toggle-info">${tn('info.more', hiddenCount)}</button>` : ''}`
        : `<div class="infobox-empty">
             <p class="muted small">${t('info.emptyText')}</p>
             <button class="btn ghost file-btn" data-action="edit-info" data-id="${id}">${icon('plus')}${t('info.add')}</button>
           </div>`}
      </div>
    </section>`;
}

function renderEntries(car) {
  const all = historyFor(car.id);
  const list = all.filter((e) => filter.type === 'all' || e.type === filter.type);

  let html;
  if (!all.length) {
    html = emptyState('wrench', t('entries.emptyTitle'), t('entries.emptyText'),
      `<button class="btn primary" data-action="add-entry" data-id="${esc(car.id)}">${icon('plus')}${t('entries.add')}</button>`);
  } else if (!list.length) {
    html = `<p class="muted center">${t('entries.noMatch')}</p>`;
  } else {
    // Facts the rows show: consumption by closing refuel, the tyre stint a swap ended
    const facts = { closing: new Map(consumptionOf(car.id).map((i) => [i.id, i])), removed: tiresOf(car).removed };
    // "All": refuels in a row fold into one line; the "Refuel" filter lists each one
    const rows = filter.type === 'all' ? refuelRuns(list) : list;
    const yearOf = (r) => (Array.isArray(r) ? r[0] : r).date.slice(0, 4);
    // A year label where the year changes (and on top unless it is the current year);
    // the current and the newest year are open, older ones fold into the label
    const newest = yearOf(rows[0]);
    const items = [];
    let shownYear = thisYear();
    for (const year of [...new Set(rows.map(yearOf))]) {
      const inYear = rows.filter((r) => yearOf(r) === year);
      const entries = inYear.flat();
      const open = (openYears.get(year) ?? (year === thisYear() || year === newest))
        || entries.some((e) => openEntries.has(e.id));
      if (year !== shownYear) items.push(yearSep(year, entries, open));
      shownYear = year;
      if (open) items.push(...inYear.map((r) => (Array.isArray(r) ? fuelGroup(r, facts) : entryItem(r, facts))));
    }
    html = `<ul class="history">${items.join('')}</ul>`;
  }
  $('#entries').innerHTML = html;
  hydrate();
}

// Year label in the history; folded it sums up the year: "▸ 2025 · 18 entries ──── CHF 2'340"
// (with a type filter only the entries of that type)
function yearSep(year, entries, open) {
  const count = filter.type === 'fuel' ? tn('fuel.group', entries.length) : tn('history.yearCount', entries.length);
  const total = sum(entries);
  return `
    <li class="year-sep">
      <button data-action="toggle-year" data-year="${esc(year)}" aria-expanded="${open}">
        ${icon('chevronDown')}<span>${esc(year)}</span>${open ? '' : `<span class="year-count">· ${esc(count)}</span>`}
        <span class="year-line"></span>${!open && total ? `<span class="year-total">${money.format(total)}</span>` : ''}
      </button>
    </li>`;
}

// Consecutive refuels of one year (at least two, nothing else in between) as one array;
// other entries stay
function refuelRuns(list) {
  const rows = [];
  const year = (e) => e.date.slice(0, 4);
  for (const e of list) {
    const last = rows.at(-1);
    if (e.type === 'fuel' && last?.type === 'fuel' && year(last) === year(e)) rows[rows.length - 1] = [last, e];
    else if (e.type === 'fuel' && Array.isArray(last) && year(last[0]) === year(e)) last.push(e);
    else rows.push(e);
  }
  return rows;
}

// One line for refuels in a row: "5 refuels · 12.09.–14.11.2026 · 6.5 l/100 km · CHF 392".
// A click lists them; a group with an expanded entry (e.g. from the search) is open.
// The key is the newest refuel, so a new refuel starts the group closed again.
function fuelGroup(run, facts) {
  const key = run[0].id;
  const open = openGroups.has(key) || run.some((e) => openEntries.has(e.id));
  const range = `${fmtDateShort(run.at(-1).date)}–${fmtDateShort(run[0].date)}`;
  const avg = averageConsumption(run.map((e) => facts.closing.get(e.id)).filter(Boolean));
  const sub = [range, avg !== null && fmtConsumption(avg)].filter(Boolean).map(esc).join(' · ');
  const total = sum(run);
  const head = `<strong><span class="entry-type">${typeIcon('fuel')}</span>${esc(tn('fuel.group', run.length))}${icon('chevronDown')}</strong>`;
  return `
    <li class="entry fuel-group${open ? ' expanded' : ''}" data-color="${TYPES.fuel.color}">
      ${isPhone() ? `
      <button class="entry-line compact" data-action="toggle-fuel-group" data-key="${esc(key)}" aria-expanded="${open}">
        <span class="entry-main">${head}<span class="muted entry-sub"><span class="entry-sub-text">${sub}</span></span></span>
        <span class="entry-cost">${total ? money.format(total) : ''}</span>
      </button>` : `
      <button class="entry-line" data-action="toggle-fuel-group" data-key="${esc(key)}" aria-expanded="${open}">
        <time datetime="${esc(run[0].date)}">${fmtDateNum(run[0].date)}</time>
        <span class="entry-main">${head}<span class="muted">${sub}</span></span>
        <span class="entry-km muted">${run[0].mileage ? km(run[0].mileage) : ''}</span>
        <span class="entry-cost">${total ? money.format(total) : ''}</span>
      </button>`}
    </li>${open ? run.map((e) => entryItem(e, facts, key)).join('') : ''}`;
}

// Receipt as a chip: "PDF Rechnung_Garage_Meier.pdf"
function fileChip(entry, name) {
  const label = attachmentLabel(entry, name);
  const ext = (label.match(/\.([a-z0-9]+)$/i)?.[1] ?? 'file').toUpperCase().replace('JPEG', 'JPG');
  return `<button class="file-chip" data-action="view-file" data-id="${esc(entry.id)}" data-file="${esc(name)}" title="${esc(label)}">
    <span class="file-ext" data-ext="${esc(ext)}">${esc(ext)}</span><span class="file-name">${esc(label)}</span></button>`;
}

// Refuel details: "6.8 l/100 km · 42.5 l · CHF 1.89 /l" (consumption when this full tank
// closes an interval, or why there is none – first, so narrow rows keep it).
// closing: interval by closing entry id.
function refuelLine(e, closing) {
  if (e.type !== 'fuel' || !e.litres) return '';
  const ppl = pricePerLitre(e);
  const interval = closing.get(e.id);
  const state = interval?.plausible ? esc(fmtConsumption(interval.l100))
    : interval ? `<span class="warn" title="${esc(t('fuel.implausibleHint'))}">${esc(t('fuel.implausible', { value: fmtConsumption(interval.l100) }))}</span>`
    : !e.mileage ? `<span class="warn">${esc(t('fuel.noMileage'))}</span>` : '';
  const parts = [`${fmtNum(e.litres, 2)} l`, ppl && `${money.format(ppl)} /l`, e.partial && t('fuel.partial')].filter(Boolean).map(esc);
  return `<span class="muted entry-fuel">${[state, ...parts].filter(Boolean).join(' · ')}</span>`;
}

// Tyre swap details: the set taken off and its km since the last swap ("Summer tyres off
// after 6,600 km"), or why they are unknown. removed: stint by swap id.
function tireLine(e, removed) {
  if (e.type !== 'tires' || !TIRE_SETS.includes(e.tireSet)) return '';
  const stint = removed.get(e.id);
  const state = !e.mileage ? `<span class="warn">${esc(t('tire.noMileage'))}</span>`
    : stint?.km != null ? esc(t('tire.removed', { set: t(`info.${TIRE_FIELDS[stint.set]}`), km: `${fmtNum(stint.km)} km` }))
    : stint ? `<span class="warn">${esc(t('tire.noMileage'))}</span>` : '';
  const parts = [state, e.newTires && esc(t('entry.newTires'))].filter(Boolean);
  return parts.length ? `<span class="muted entry-fuel">${parts.join(' · ')}</span>` : '';
}

// Compact row with the receipts; a click shows the notes and the actions.
// group: key of the run of refuels the row is listed in (indented below it)
function entryItem(e, facts, group = '') {
  const color = (TYPES[e.type] ?? TYPES.other).color;
  const id = esc(e.id);
  const open = openEntries.has(e.id);
  const files = e.attachments.length;
  const detail = refuelLine(e, facts.closing) || tireLine(e, facts.removed);
  const meta = [typeLabel(e.type), e.shop].filter(Boolean).map(esc).join(' · ');
  const date = fmtDateNum(e.date);
  return `
    <li class="entry${open ? ' open' : ''}${group ? ' in-group' : ''}" id="entry-${id}" data-color="${color}"${group ? ` data-group="${esc(group)}"` : ''}>
      ${isPhone() ? `
      <button class="entry-line compact" data-action="toggle-entry" data-id="${id}" aria-expanded="${open}">
        <span class="entry-main"><strong><span class="entry-type">${typeIcon(e.type)}</span>${esc(e.title)}</strong><span class="muted entry-sub"><span class="entry-sub-text"><time datetime="${esc(e.date)}">${date}</time> · ${meta}${e.mileage ? ` · <span class="nowrap">${km(e.mileage)}</span>` : ''}</span>${files ? `<span class="entry-clip" data-action="view-file" data-id="${id}" data-file="${esc(e.attachments[0])}" title="${esc(t('att.view', { name: attachmentLabel(e, e.attachments[0]) }))}">${icon('paperclip')}${files > 1 ? files : ''}</span>` : ''}</span>${detail}</span>
        <span class="entry-cost">${e.cost ? money.format(e.cost) : ''}</span>
      </button>` : `
      <button class="entry-line" data-action="toggle-entry" data-id="${id}" aria-expanded="${open}">
        <time datetime="${esc(e.date)}">${date}</time>
        <span class="entry-main"><strong><span class="entry-type">${typeIcon(e.type)}</span>${esc(e.title)}</strong><span class="muted">${meta}${files ? ` · <span class="nowrap">${icon('paperclip')} ${files}</span>` : ''}</span>${detail}</span>
        <span class="entry-km muted">${e.mileage ? km(e.mileage) : ''}</span>
        <span class="entry-cost">${e.cost ? money.format(e.cost) : ''}</span>
      </button>`}
      ${files && (open || !isPhone()) ? `<div class="file-chips">${e.attachments.map((name) => fileChip(e, name)).join('')}</div>` : ''}
      ${open ? `
        <div class="entry-detail">
          ${e.notes ? `<p class="entry-notes">${esc(e.notes)}</p>` : ''}
          <div class="entry-actions">
            <button class="btn ghost sm-btn" data-action="edit-entry" data-id="${id}">${icon('pencil')}${t('btn.edit')}</button>
            <button class="icon-btn sm danger" data-action="delete-entry" data-id="${id}" title="${t('btn.delete')}" aria-label="${t('btn.delete')}">${icon('trash')}</button>
          </div>
        </div>` : ''}
    </li>`;
}

/* ---------- Dialogs ---------- */

const carDialog = $('#carDialog');
const carForm = $('#carForm');
const entryDialog = $('#entryDialog');
const entryForm = $('#entryForm');
const infoDialog = $('#infoDialog');
const infoForm = $('#infoForm');
const userDialog = $('#userDialog');
const userForm = $('#userForm');
const passwordDialog = $('#passwordDialog');
const docsDialog = $('#docsDialog');
const passwordForm = $('#passwordForm');
const reminderDialog = $('#reminderDialog');
const reminderForm = $('#reminderForm');
const docDialog = $('#docDialog');
const docForm = $('#docForm');
const quickDialog = $('#quickDialog');
const quickForm = $('#quickForm');
const lightbox = $('#lightbox');

function showDialog(dialog) {
  dialog.querySelectorAll('.form-error').forEach((el) => { el.hidden = true; });
  dialog.showModal();
}

async function withBusy(form, fn) {
  const buttons = form.querySelectorAll('[type="submit"]');
  const errorEl = form.querySelector('.form-error');
  buttons.forEach((b) => { b.disabled = true; });
  if (errorEl) errorEl.hidden = true;
  try {
    await fn();
  } catch (err) {
    console.error(err);
    const message = err.message || t('err.save');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
      errorEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); // long forms on phones
    } else {
      tell(message);
    }
  } finally {
    buttons.forEach((b) => { b.disabled = false; });
  }
}

function openCarDialog(car) {
  const f = carForm.elements;
  carForm.reset();
  f.namedItem('id').value = car?.id ?? '';
  for (const key of ['make', 'model', 'plate']) f.namedItem(key).value = car?.[key] ?? '';
  for (const key of ['year', 'mileage']) f.namedItem(key).value = car?.[key] || '';
  $('#carPhotosLabel').textContent = t('car.choosePhotos');
  $('#carDialogTitle').textContent = car ? t('car.edit') : t('car.new');
  showDialog(carDialog);
}

$('#carPhotos').addEventListener('change', (ev) => {
  const n = ev.target.files.length;
  $('#carPhotosLabel').textContent = n ? tn('car.photosSelected', n) : t('car.choosePhotos');
});

carForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(carForm, async () => {
    const f = Object.fromEntries(new FormData(carForm));
    const photos = await Promise.all([...$('#carPhotos').files].map((file) => prepareFile(file, CAR_PHOTO_MAX, serverConfig.fileTypes.photos)));
    const data = {
      make: f.make.trim(),
      model: f.model.trim(),
      year: num(f.year),
      plate: f.plate.trim().toUpperCase(),
      mileage: num(f.mileage),
    };
    let car = await store.save('cars', f.id ? data : { ...data, owner: me().id }, f.id);
    if (photos.length) {
      toast(tn('toast.photosUploading', photos.length), 0);
      try {
        car = await store.upload('cars', car.id, 'photos', photos);
      } catch (err) {
        // The car is saved: saving again updates it and uploads the photos once more
        carForm.elements.namedItem('id').value = car.id;
        if (!f.id) location.hash = `#/car/${car.id}`;
        route();
        throw new UploadError(car, err);
      } finally {
        hideToast();
      }
    }
    carDialog.close();
    if (!f.id) location.hash = `#/car/${car.id}`;
    route();
    toast(f.id ? t('toast.carUpdated') : t('toast.carAdded'));
  });
});

// Files of an entry or document in its dialog: existing ones can be removed, new ones are
// queued (file picker, drag & drop, pasting) and uploaded when the record is saved.
//   open(record)      – start with the files of a record (null for a new one)
//   save(saveRecord)  – saveRecord(fields) stores the record (fields remove files), then
//                       the queued files are uploaded; returns the saved record
//   reset()           – forget the queued files and start empty
function attachmentEditor({ list: el, input, drop, dialog }) {
  let record = null;
  let keep = [];
  let add = [];

  const clear = () => {
    add.forEach((a) => a.url && URL.revokeObjectURL(a.url));
    record = null;
    keep = [];
    add = [];
  };

  function render() {
    const item = (media, name, from, i) => `
      <div class="draft-item">${media}<span>${esc(name)}</span>
        <button type="button" class="icon-btn sm" data-remove="${from}" data-index="${i}" aria-label="${t('att.remove', { name: esc(name) })}">${icon('x')}</button>
      </div>`;
    el.innerHTML = [
      ...keep.map((name, i) => item(
        isImageName(name) ? `<img data-file="${esc(recordFile(record, name))}" data-thumb="128x128" alt="">` : icon('file'),
        attachmentLabel(record, name), 'keep', i)),
      ...add.map((a, i) => item(a.url ? `<img src="${a.url}" alt="">` : icon('file'), a.file.name, 'add', i)),
    ].join('');
    hydrate();
  }

  // Only files of an allowed type are queued, read into memory (see inMemory).
  async function queue(files) {
    for (const picked of [...files]) { // copied first: a drop or paste empties its list later
      try {
        checkFileType(picked, serverConfig.fileTypes.attachments);
        const file = await inMemory(picked);
        add.push({ file, url: file.type.startsWith('image/') ? URL.createObjectURL(file) : null });
      } catch (err) {
        toast(err.message);
      }
    }
    render();
  }

  input.addEventListener('change', () => {
    const files = [...input.files];
    input.value = '';
    queue(files);
  });
  drop.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    drop.classList.add('over');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (ev) => {
    ev.preventDefault();
    drop.classList.remove('over');
    queue(ev.dataTransfer.files);
  });
  dialog.addEventListener('paste', (ev) => {
    const files = [...(ev.clipboardData?.files ?? [])];
    if (!files.length) return;
    ev.preventDefault();
    queue(files);
  });
  el.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-remove]');
    if (!btn) return;
    const [removed] = (btn.dataset.remove === 'keep' ? keep : add).splice(Number(btn.dataset.index), 1);
    if (removed?.url) URL.revokeObjectURL(removed.url);
    render();
  });
  dialog.addEventListener('close', clear);

  return {
    open(r) {
      clear();
      record = r?.id ? r : null;
      keep = [...(record?.attachments ?? [])];
      render();
    },
    reset() {
      clear();
      render();
    },
    async save(saveRecord) {
      const files = await Promise.all(add.map((a) => prepareFile(a.file, ATTACHMENT_MAX, serverConfig.fileTypes.attachments)));
      const removed = (record?.attachments ?? []).filter((name) => !keep.includes(name));
      const saved = await saveRecord(record ? attachmentRemovals(record, removed) : {});
      if (!files.length) return saved;
      toast(tn('toast.filesUploading', files.length), 0);
      try {
        return await uploadAttachments(saved, files);
      } catch (err) {
        if (!(err instanceof UploadError)) throw err;
        // Go on from the saved record: files that arrived move from "queued" to "kept"
        const arrived = err.record.attachments.filter((name) => !saved.attachments.includes(name)).length;
        add.splice(0, arrived).forEach((a) => a.url && URL.revokeObjectURL(a.url));
        record = err.record;
        keep = [...record.attachments];
        render();
        throw err;
      } finally {
        hideToast();
      }
    },
  };
}

const entryFiles = attachmentEditor({ list: $('#attEditor'), input: $('#attInput'), drop: $('#dropzone'), dialog: entryDialog });
// Reminder state(s) the open entry dialog completes ("Done" on a due card)
let completing = null;

// reminder: the reminder state this entry completes ("Done" on a due card)
function openEntryDialog(entry, reminder = null) {
  const car = carById(entry.car);
  const f = entryForm.elements;
  const isNew = !entry.id;
  entryForm.reset();
  f.namedItem('id').value = entry.id ?? '';
  f.namedItem('car').value = car.id;
  f.namedItem('type').value = entry.type ?? 'service';
  f.namedItem('date').value = entry.date ?? today();
  f.namedItem('mileage').value = entry.mileage || car.mileage || '';
  f.namedItem('cost').value = entry.cost || '';
  f.namedItem('litres').value = entry.litres || '';
  f.namedItem('full').checked = !entry.partial;
  f.namedItem('tireSet').value = entry.tireSet ?? '';
  f.namedItem('newTires').checked = !!entry.newTires;
  for (const key of ['title', 'shop', 'notes']) f.namedItem(key).value = entry[key] ?? '';
  $('#currencySymbol').textContent = currencySymbol();
  entryFiles.open(entry);
  completing = reminder;
  // Templates and the reminder for the next time only when adding an entry.
  // Several completed reminders each keep their own interval (no reminder box).
  const several = Array.isArray(reminder);
  $('#tplField').hidden = !isNew;
  $('#remindBox').hidden = !isNew || several;
  $('#saveNext').hidden = !isNew || !!reminder;
  renderTemplates();
  const r = several ? null : reminder?.r;
  setRemind(r ? intervalOf(r) : null);
  $('#recentShops').innerHTML = recentShops();
  $('#entryDialogTitle').innerHTML = isNew ? t('entry.new', { car: `<span class="dim">${esc(carName(car))}</span>` }) : esc(t('entry.edit'));
  updateEntryHints();
  showDialog(entryDialog);
}

// next: { km, months } or null (unchecked)
function setRemind(next) {
  const f = entryForm.elements;
  f.namedItem('remind').checked = !!(next?.km || next?.months);
  f.namedItem('remindKm').value = next?.km || '';
  f.namedItem('remindMonths').value = next?.months || '';
  updateEntryHints();
}

function renderTemplates(active = '') {
  const chip = (key, label) => `<button type="button" class="chip" data-tpl="${key}" aria-pressed="${key === active}">${esc(label)}</button>`;
  $('#tplChips').innerHTML = [
    ...TEMPLATES.map((tpl) => chip(tpl.key, t(`tpl.${tpl.key}`))),
    ...settings.templates.map((tpl, i) => `
      <span class="tpl-own">${chip(`own:${i}`, tpl.title)}<button type="button" class="tpl-x" data-tpl-remove="${i}" aria-label="${esc(t('tpl.remove', { title: tpl.title }))}">${icon('x')}</button></span>`),
    `<button type="button" class="chip add" data-tpl-add>${icon('plus')}${t('tpl.custom')}</button>`,
  ].join('');
}

function templateOf(key) {
  if (key.startsWith('own:')) return settings.templates[Number(key.slice(4))];
  const tpl = TEMPLATES.find((x) => x.key === key);
  return tpl && { ...tpl, title: t(`tpl.${tpl.key}`) };
}

$('#tplChips').addEventListener('click', (ev) => {
  const f = entryForm.elements;
  const use = ev.target.closest('[data-tpl]');
  const remove = ev.target.closest('[data-tpl-remove]');
  if (use) {
    const tpl = templateOf(use.dataset.tpl);
    if (!tpl) return;
    f.namedItem('type').value = tpl.type;
    f.namedItem('title').value = tpl.title;
    setRemind(tpl.type === 'fuel' ? null : { km: tpl.km, months: tpl.months });
    renderTemplates(use.dataset.tpl);
  } else if (remove) {
    const [removed] = settings.templates.splice(Number(remove.dataset.tplRemove), 1);
    saveSettings({ templates: settings.templates });
    renderTemplates();
    toast(t('tpl.removed', { title: removed.title }));
  } else if (ev.target.closest('[data-tpl-add]')) {
    // Saves the current title, type and reminder interval as an own template
    const title = f.namedItem('title').value.trim();
    if (!title) {
      f.namedItem('title').focus();
      toast(t('tpl.needTitle'));
      return;
    }
    const remind = f.namedItem('remind').checked;
    const tpl = { title, type: f.namedItem('type').value, km: remind ? num(f.namedItem('remindKm').value) || 0 : 0, months: remind ? num(f.namedItem('remindMonths').value) || 0 : 0 };
    saveSettings({ templates: [...settings.templates.filter((x) => x.title !== title), tpl] });
    renderTemplates(`own:${settings.templates.length - 1}`);
    toast(t('tpl.saved', { title }));
  }
});

// Workshops used most recently, as one-click suggestions
function recentShops() {
  const shops = [...new Set([...db.entries].sort((a, b) => b.date.localeCompare(a.date)).map((e) => e.shop.trim()).filter(Boolean))].slice(0, 3);
  return shops.length ? `${t('hint.recentShops')} ${shops.map((s) => `<button type="button" class="link" data-shop="${esc(s)}">${esc(s)}</button>`).join(' · ')}` : '';
}

$('#recentShops').addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-shop]');
  if (btn) entryForm.elements.namedItem('shop').value = btn.dataset.shop;
});

// Hints below the fields: last mileage, last cost, when the next reminder would be due
function updateEntryHints() {
  const f = entryForm.elements;
  const car = carById(f.namedItem('car').value);
  if (!car) return;
  const others = entriesFor(car.id).filter((e) => e.id !== f.namedItem('id').value);
  const mileage = Number(f.namedItem('mileage').value) || 0;
  const lastKm = others.find((e) => e.mileage);
  $('#mileageHint').innerHTML = lastKm
    ? `${esc(t('hint.lastKm', { km: km(lastKm.mileage), date: fmtDayMonth(lastKm.date) }))}${mileage > lastKm.mileage ? ` · <span class="good">+${esc(km(mileage - lastKm.mileage))}</span>` : ''}`
    : '';
  const title = f.namedItem('title').value.trim().toLowerCase();
  const lastCost = (title && others.find((e) => e.cost && e.title.toLowerCase().includes(title)))
    || others.find((e) => e.cost && e.type === f.namedItem('type').value);
  $('#costHint').textContent = lastCost ? t('hint.lastCost', { amount: money.format(lastCost.cost) }) : '';

  // Refuels: litres and full tank; price per litre, or why there will be no consumption
  const fuel = f.namedItem('type').value === 'fuel';
  $('#fuelRow').hidden = !fuel;
  // Tyres: which set was mounted; "new tyres" only with a set
  const tires = f.namedItem('type').value === 'tires';
  $('#tireRow').hidden = !tires;
  f.namedItem('newTires').disabled = !f.namedItem('tireSet').value;
  const ppl = pricePerLitre({ cost: f.namedItem('cost').value, litres: f.namedItem('litres').value });
  $('#litresHint').textContent = !fuel || !Number(f.namedItem('litres').value) ? ''
    : !mileage ? t('fuel.noMileage')
    : ppl ? `${money.format(ppl)} /l` : '';

  const on = f.namedItem('remind').checked;
  const kmNext = num(f.namedItem('remindKm').value);
  const months = num(f.namedItem('remindMonths').value);
  const next = dueFrom({ km: kmNext, months }, { date: f.namedItem('date').value, mileage: mileage || car.mileage || 0 });
  const due = [next.dueKm && km(next.dueKm), next.dueDate && fmtMonthYear(next.dueDate)].filter(Boolean);
  $('#remindBox').classList.toggle('off', !on);
  $('#remindDue').innerHTML = on && due.length ? `→ ${t('remind.due')} ${due.map((d) => `<strong>${esc(d)}</strong>`).join(' / ')}` : '';
}

entryForm.addEventListener('input', (ev) => {
  // Typing an interval switches the reminder on
  if (['remindKm', 'remindMonths'].includes(ev.target.name) && ev.target.value) entryForm.elements.namedItem('remind').checked = true;
  if (ev.target.name === 'title') renderTemplates();
  updateEntryHints();
});
entryForm.addEventListener('change', (ev) => {
  // Choosing "Refuel" names the entry, so only cost and litres are left to fill in;
  // a title typed by hand is kept, the automatic one goes again with another type.
  if (ev.target.name === 'type') {
    const title = entryForm.elements.namedItem('title');
    const auto = t('tpl.fuel');
    if (ev.target.value === 'fuel' && !title.value.trim()) {
      title.value = auto;
      $('#entryCost').focus();
    } else if (ev.target.value !== 'fuel' && title.value === auto) {
      title.value = '';
    }
  }
  // Choosing the mounted tyre set names the swap ("Winter tyres mounted", "New winter
  // tyres mounted") the same way
  if (['type', 'tireSet', 'newTires'].includes(ev.target.name)) {
    const f = entryForm.elements;
    const title = f.namedItem('title');
    const set = f.namedItem('type').value === 'tires' ? f.namedItem('tireSet').value : '';
    if (!set) f.namedItem('newTires').checked = false;
    const autos = TIRE_SETS.flatMap((s) => [t(`tire.mounted_${s}`), t(`tire.new_${s}`)]);
    if (!title.value.trim() || title.value === t('tpl.tires') || autos.includes(title.value)) {
      title.value = !set ? (autos.includes(title.value) ? '' : title.value)
        : t(`tire.${f.namedItem('newTires').checked ? 'new' : 'mounted'}_${set}`);
    }
  }
  updateEntryHints();
});

$('#todayBtn').addEventListener('click', () => {
  entryForm.elements.namedItem('date').value = today();
  updateEntryHints();
});

// Litres and full tank from a form (entry dialog, quick sheet); cleared for other types
const refuelFields = (f) => (f.type === 'fuel'
  ? { litres: Number(f.litres) > 0 ? Number(f.litres) : null, partial: !f.full }
  : { litres: null, partial: false });

// Mounted tyre set and new tyres from the entry dialog; cleared for other types
const tireFields = (f) => {
  const tireSet = f.type === 'tires' && TIRE_SETS.includes(f.tireSet) ? f.tireSet : '';
  return { tireSet, newTires: !!tireSet && !!f.newTires };
};

async function bumpMileage(car, mileage) {
  if (mileage && mileage > (car.mileage || 0)) {
    await store.save('cars', { mileage }, car.id);
  }
}

/* ---------- Reminder lifecycle ---------- */
// Every reminder write happens here (when one is due is decided in core.js).

// After an entry was saved. Several completed reminders (states) each start again with
// their own interval; otherwise the completed one (or none) takes `next` from the dialog
// ({ km, months }, null = no reminder).
async function remindAfterEntry(carId, entry, completed, next) {
  const list = Array.isArray(completed) ? completed.map((s) => [s.r, intervalOf(s.r)]) : [[completed?.r, next]];
  for (const [r, interval] of list) await scheduleReminder(carById(carId), entry, r, interval);
}

// Creates/updates the reminder for the next time, or removes a completed one without
// an interval. The MFK from the vehicle data is moved forward in the vehicle data.
async function scheduleReminder(car, entry, r, interval) {
  const due = dueFrom(interval ?? {}, { date: entry.date, mileage: entry.mileage || car.mileage || 0 });
  if (r?.virtual) {
    const info = { ...car.info, lastInspection: entry.date };
    if (due.dueDate) info.nextInspection = due.dueDate;
    else delete info.nextInspection;
    return store.save('cars', { info }, car.id);
  }
  if (!due.dueKm && !due.dueDate) return r ? store.remove('reminders', r.id) : null;
  const same = (x) => x.car === car.id && x.title.trim().toLowerCase() === entry.title.trim().toLowerCase();
  const target = r ?? db.reminders.find(same);
  // A completed reminder keeps its name ("Oil change", not "Oil change incl. filter")
  const data = { title: r?.title ?? entry.title, type: r?.type ?? entry.type, ...due };
  return store.save('reminders', target ? data : { ...data, car: car.id }, target?.id);
}

// From the reminder dialog: due values left empty come from the interval and today's state.
async function saveReminder(car, { title, type, intervalKm, intervalMonths, dueKm, dueDate }, id) {
  const due = dueFrom({ km: intervalKm, months: intervalMonths }, { date: today(), mileage: car.mileage || 0 });
  const data = { title, type, ...due, dueKm: dueKm || due.dueKm, dueDate: dueDate || due.dueDate };
  if (!data.dueKm && !data.dueDate) throw new Error(t('rem.needDue'));
  return store.save('reminders', id ? data : { ...data, car: car.id }, id);
}

// Creates, moves or removes the reminder before a document expires.
async function syncDocReminder(doc, remind) {
  const current = doc.reminder && reminderById(doc.reminder);
  if (remind && doc.validUntil) {
    const data = { title: t('doc.reminderTitle', { title: doc.title }), type: 'documents', intervalKm: 0, intervalMonths: 0, dueKm: 0, dueDate: docReminderDate(doc.validUntil) };
    const r = await store.save('reminders', current ? data : { ...data, car: doc.car }, current?.id);
    return r.id === doc.reminder ? doc : store.save('documents', { reminder: r.id }, doc.id);
  }
  if (current) await store.remove('reminders', current.id);
  return doc.reminder ? store.save('documents', { reminder: '' }, doc.id) : doc;
}

// "Save & add another": keep car, date, mileage and workshop, clear the rest.
function resetForNext() {
  const f = entryForm.elements;
  f.namedItem('id').value = ''; // set when the files of the last entry failed (see UploadError)
  for (const key of ['title', 'cost', 'litres', 'notes']) f.namedItem(key).value = '';
  f.namedItem('full').checked = true;
  f.namedItem('tireSet').value = '';
  f.namedItem('newTires').checked = false;
  entryFiles.reset();
  completing = null;
  renderTemplates();
  setRemind(null);
  f.namedItem('title').focus();
}

entryForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const another = ev.submitter?.id === 'saveNext';
  withBusy(entryForm, async () => {
    const f = Object.fromEntries(new FormData(entryForm));
    const existing = entryById(f.id);
    const data = {
      type: f.type,
      date: f.date,
      mileage: num(f.mileage),
      title: f.title.trim(),
      cost: num(f.cost),
      shop: f.shop.trim(),
      notes: f.notes.trim(),
      ...refuelFields(f),
      ...tireFields(f),
    };
    const { record: entry, uploadError } = await savedEvenIfUploadFails(entryFiles.save((fields) =>
      store.save('entries', existing ? { ...data, ...fields } : { ...data, car: f.car }, existing?.id)));

    await bumpMileage(carById(f.car), data.mileage);
    // Completed reminders, or the reminder for the next time (only for new entries)
    if (Array.isArray(completing) || !existing) {
      const next = f.remind ? { km: num(f.remindKm), months: num(f.remindMonths) } : null;
      await remindAfterEntry(f.car, entry, completing, next);
      completing = null;
    }
    if (uploadError) {
      // Saving again updates this entry and uploads the missing files
      entryForm.elements.namedItem('id').value = entry.id;
      route();
      throw uploadError;
    }

    if (another) resetForNext();
    else entryDialog.close();
    route();
    toast(existing ? t('toast.entryUpdated') : t('toast.entrySaved'));
  });
});

function infoInput(f, value) {
  const placeholder = f.placeholderKey ? t(f.placeholderKey) : (f.placeholder ?? '');
  const control = f.options
    ? `<select name="${f.key}"><option value="">–</option>${f.options.map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(fuelLabel(o))}</option>`).join('')}</select>`
    : `<input name="${f.key}" type="${f.type ?? 'text'}" value="${esc(value ?? '')}"${f.type === 'number' ? ' min="0"' : ''}${f.step ? ` step="${f.step}"` : ''} placeholder="${esc(placeholder)}">`;
  return `<label class="field">${esc(fieldLabel(f))}${control}</label>`;
}

function openInfoDialog(car) {
  const info = car.info ?? {};
  const groups = [...new Set(INFO_FIELDS.map((f) => f.group))];
  const custom = Array.isArray(info.pinned);
  const pins = pinnedKeys(car);
  const mode = (value, label) => `
    <label><input type="radio" name="pinMode" value="${value}" ${(value === 'custom') === custom ? 'checked' : ''}><span>${label}</span></label>`;
  $('#infoFields').innerHTML = `
    <div class="form-group">
      <h3>${t('info.shown')}</h3>
      <div class="segmented" role="radiogroup" aria-label="${t('info.shown')}">${mode('default', t('info.shownDefault'))}${mode('custom', t('info.shownCustom'))}</div>
      <div class="pin-chips" id="pinChips">${INFO_FIELDS.map((f) => `
        <label><input type="checkbox" name="pin" value="${f.key}" ${pins.includes(f.key) ? 'checked' : ''}><span>${esc(fieldName(f))}</span></label>`).join('')}
      </div>
      <p class="muted small">${t('info.shownHint', { min: PIN_MIN, max: PIN_MAX })}</p>
    </div>
    ${groups.map((g) => `
    <div class="form-group">
      <h3>${t(`info.group.${g}`)}</h3>
      <div class="row">${INFO_FIELDS.filter((f) => f.group === g).map((f) => infoInput(f, info[f.key])).join('')}</div>
    </div>`).join('')}`;
  infoForm.elements.namedItem('carId').value = car.id;
  $('#infoDialogTitle').textContent = t('info.dialogTitle', { car: `${car.make} ${car.model}` });
  updatePinChips();
  showDialog(infoDialog);
}

// Default: the standard fields, fixed. Own choice: starts empty (the standard
// fields do not apply any more), at most PIN_MAX fields.
function updatePinChips(switched = false) {
  const custom = infoForm.elements.namedItem('pinMode').value === 'custom';
  const boxes = [...infoForm.querySelectorAll('input[name="pin"]')];
  if (!custom) boxes.forEach((b) => { b.checked = defaultPins().includes(b.value); });
  else if (switched) boxes.forEach((b) => { b.checked = false; });
  const full = boxes.filter((b) => b.checked).length >= PIN_MAX;
  boxes.forEach((b) => { b.disabled = !custom || (full && !b.checked); });
  $('#pinChips').classList.toggle('off', !custom);
}

infoForm.addEventListener('change', (ev) => {
  if (['pinMode', 'pin'].includes(ev.target.name)) updatePinChips(ev.target.name === 'pinMode');
});

infoForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(infoForm, async () => {
    const form = new FormData(infoForm);
    const info = {};
    for (const f of INFO_FIELDS) {
      const raw = String(form.get(f.key) ?? '').trim();
      if (raw) info[f.key] = f.type === 'number' ? Number(raw) : f.upper ? raw.toUpperCase() : raw;
    }
    if (form.get('pinMode') === 'custom') {
      const pins = form.getAll('pin');
      if (pins.length < PIN_MIN || pins.length > PIN_MAX) throw new Error(t('info.shownError', { min: PIN_MIN, max: PIN_MAX }));
      info.pinned = pins;
    }
    await store.save('cars', { info }, form.get('carId'));
    if (info.pinned) infoCollapsed = true;
    infoDialog.close();
    route();
    toast(t('toast.infoSaved'));
  });
});

/* ---------- Cover photo section ---------- */

// Drag (mouse, finger) moves the photo, the slider, wheel or two fingers zoom. The previews
// show the frames of the overview (wide) and the phone car page (4:3).
const cropDialog = $('#cropDialog');
const cropForm = $('#cropForm');
const crop = { carId: '', value: coverCrop(null), image: null, pointers: new Map() };

async function openCropDialog(car) {
  const url = await fileObjectUrl(recordFile(car, car.photos[0]), COVER_THUMB);
  const probe = new Image();
  probe.src = url;
  await probe.decode();
  Object.assign(crop, { carId: car.id, value: coverCrop(car.coverCrop), image: { w: probe.naturalWidth, h: probe.naturalHeight } });
  crop.pointers.clear();
  cropDialog.querySelectorAll('img').forEach((img) => { img.src = url; });
  $('#cropZoom').max = CROP_ZOOM_MAX;
  showCrop();
  showDialog(cropDialog);
}

function showCrop() {
  const style = cropStyle(crop.value);
  cropDialog.querySelectorAll('img').forEach((img) => { img.style.cssText = style; });
  $('#cropZoom').value = crop.value.zoom;
}

const setCrop = (value) => { crop.value = coverCrop(value); showCrop(); };
const zoomCrop = (zoom) => setCrop({ ...crop.value, zoom: Math.round(zoom * 100) / 100 });

function panBy(dx, dy) {
  const frame = $('#cropFrame');
  setCrop(panCrop(crop.value, dx, dy, { w: frame.clientWidth, h: frame.clientHeight }, crop.image));
}

const cropFrame = $('#cropFrame');
cropFrame.addEventListener('pointerdown', (ev) => {
  cropFrame.setPointerCapture(ev.pointerId);
  crop.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
});
cropFrame.addEventListener('pointermove', (ev) => {
  const last = crop.pointers.get(ev.pointerId);
  if (!last) return;
  const now = { x: ev.clientX, y: ev.clientY };
  if (crop.pointers.size === 1) panBy(now.x - last.x, now.y - last.y);
  else if (crop.pointers.size === 2) {
    const other = [...crop.pointers].find(([id]) => id !== ev.pointerId)[1];
    const before = Math.hypot(last.x - other.x, last.y - other.y);
    if (before > 0) zoomCrop(crop.value.zoom * Math.hypot(now.x - other.x, now.y - other.y) / before);
  }
  crop.pointers.set(ev.pointerId, now);
});
for (const type of ['pointerup', 'pointercancel']) cropFrame.addEventListener(type, (ev) => crop.pointers.delete(ev.pointerId));
cropFrame.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  zoomCrop(crop.value.zoom * (ev.deltaY < 0 ? 1.1 : 1 / 1.1));
}, { passive: false });

$('#cropZoom').addEventListener('input', (ev) => zoomCrop(Number(ev.target.value)));
cropForm.addEventListener('click', (ev) => {
  const step = ev.target.closest('[data-crop-zoom]')?.dataset.cropZoom;
  if (step) zoomCrop(crop.value.zoom + Number(step) * 0.25);
  if (ev.target.closest('#cropReset')) setCrop(null);
});

// Arrow keys move the photo when the frame has the focus
cropFrame.addEventListener('keydown', (ev) => {
  const move = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[ev.key];
  if (!move) return;
  ev.preventDefault();
  panBy(...move);
});

cropForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(cropForm, async () => {
    const c = crop.value;
    const coverCropValue = isDefaultCrop(c) ? null : { x: +c.x.toFixed(4), y: +c.y.toFixed(4), zoom: c.zoom };
    await store.save('cars', { coverCrop: coverCropValue }, crop.carId);
    cropDialog.close();
    route();
    toast(t('toast.cropSaved'));
  });
});

/* ---------- Reminders dialog ---------- */

function openReminderDialog(carId, r = null) {
  const car = carById(carId);
  const f = reminderForm.elements;
  reminderForm.reset();
  f.namedItem('id').value = r?.id ?? '';
  f.namedItem('car').value = car.id;
  f.namedItem('title').value = r?.title ?? '';
  f.namedItem('type').value = r?.type ?? 'service';
  for (const key of ['intervalKm', 'intervalMonths', 'dueKm']) f.namedItem(key).value = r?.[key] || '';
  f.namedItem('dueDate').value = r?.dueDate ?? '';
  $('#reminderDialogTitle').innerHTML = r ? esc(t('rem.edit')) : t('rem.new', { car: `<span class="dim">${esc(carName(car))}</span>` });
  $('#reminderDelete').hidden = !r;
  $('#reminderDone').hidden = !r;
  showDialog(reminderDialog);
}

reminderForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(reminderForm, async () => {
    const f = Object.fromEntries(new FormData(reminderForm));
    await saveReminder(carById(f.car), {
      title: f.title.trim(), type: f.type, intervalKm: num(f.intervalKm), intervalMonths: num(f.intervalMonths), dueKm: num(f.dueKm), dueDate: f.dueDate,
    }, f.id);
    reminderDialog.close();
    route();
    toast(t('toast.reminderSaved'));
  });
});

$('#reminderDelete').addEventListener('click', () => {
  const r = reminderById(reminderForm.elements.namedItem('id').value);
  if (!r) return;
  runAction(async () => {
    if (!await ask(t('confirm.deleteReminder', { title: r.title }))) return;
    await store.remove('reminders', r.id);
    reminderDialog.close();
    route();
    toast(t('toast.reminderDeleted'));
  });
});

$('#reminderDone').addEventListener('click', () => {
  const state = findReminder(reminderForm.elements.namedItem('id').value);
  reminderDialog.close();
  if (state) completeReminder(state);
});

function completeReminder(state) {
  // Renewing a document = entering its new expiry date
  const doc = db.documents.find((d) => d.reminder === state.r.id);
  if (doc) openDocDialog(doc.car, doc);
  else openEntryDialog({ car: state.car.id, type: state.r.type, title: state.r.title }, state);
}

/* ---------- Documents dialog ---------- */

const docFiles = attachmentEditor({ list: $('#docFiles'), input: $('#docInput'), drop: $('#docDrop'), dialog: docDialog });
const docLabel = (kind) => t(`doc.kind.${kind}`);

function openDocDialog(carId, doc = null) {
  const f = docForm.elements;
  docForm.reset();
  docFiles.open(doc);
  f.namedItem('id').value = doc?.id ?? '';
  f.namedItem('car').value = carId;
  $('#docKinds').innerHTML = DOC_KINDS.map((kind) => `
    <label><input type="radio" name="kind" value="${kind}"><span>${docLabel(kind)}</span></label>`).join('');
  f.namedItem('kind').value = doc?.kind ?? 'registration';
  f.namedItem('title').value = doc?.title ?? docLabel(f.namedItem('kind').value);
  f.namedItem('validUntil').value = doc?.validUntil ?? '';
  f.namedItem('remind').checked = doc ? !!doc.reminder : true;
  $('#docDialogTitle').textContent = doc ? t('doc.edit') : t('docs.add');
  $('#docDelete').hidden = !doc;
  updateDocRemind();
  showDialog(docDialog);
}

// "Remind 30 days before expiry · 01.12.2026" – only with an expiry date
function updateDocRemind() {
  const until = docForm.elements.namedItem('validUntil').value;
  $('#docRemindBox').hidden = !until;
  if (until) $('#docRemindText').innerHTML = t('doc.remind', { days: `<strong>${esc(tn('doc.days', DOC_REMIND_DAYS))}</strong>`, date: esc(fmtDateNum(docReminderDate(until))) });
}

// The name follows the kind until it is changed by hand.
docForm.addEventListener('change', (ev) => {
  if (ev.target.name === 'kind') {
    const title = docForm.elements.namedItem('title');
    if (!title.value.trim() || DOC_KINDS.some((k) => docLabel(k) === title.value)) title.value = docLabel(ev.target.value);
  }
  updateDocRemind();
});
docForm.addEventListener('input', updateDocRemind);

docForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(docForm, async () => {
    const f = Object.fromEntries(new FormData(docForm));
    const existing = documentById(f.id);
    const data = { kind: f.kind, title: f.title.trim(), validUntil: f.validUntil };
    const { record: doc, uploadError } = await savedEvenIfUploadFails(docFiles.save((fields) =>
      store.save('documents', existing ? { ...data, ...fields } : { ...data, car: f.car }, existing?.id)));
    await syncDocReminder(doc, !!f.remind);
    if (uploadError) {
      docForm.elements.namedItem('id').value = doc.id;
      route();
      throw uploadError;
    }
    docDialog.close();
    route();
    toast(existing ? t('toast.docUpdated') : t('toast.docSaved'));
  });
});

$('#docDelete').addEventListener('click', () => {
  const doc = documentById(docForm.elements.namedItem('id').value);
  if (!doc) return;
  runAction(async () => {
    if (!await ask(t('confirm.deleteDoc', { title: doc.title }))) return;
    await store.remove('documents', doc.id);
    docDialog.close();
    route();
    toast(t('toast.docDeleted'));
  });
});

/* ---------- Quick entry (phones) ---------- */

let quickPhoto = null;
let quickSaved = null; // the entry, when its receipt could not be uploaded (see UploadError)

function openQuickDialog(carId) {
  const selected = carById(carId) ?? carById(currentCarId) ?? db.cars[0];
  if (!selected) return;
  quickForm.reset();
  $('#quickCars').innerHTML = db.cars.length > 1
    ? db.cars.map((c) => `
      <label><input type="radio" name="car" value="${esc(c.id)}" ${c === selected ? 'checked' : ''}><span>${esc(c.model || c.make)}</span></label>`).join('')
    : `<input type="hidden" name="car" value="${esc(selected.id)}">`;
  quickForm.elements.namedItem('type').value = 'service';
  quickForm.elements.namedItem('mileage').value = selected.mileage || '';
  quickForm.elements.namedItem('full').checked = true;
  $('#quickFuel').hidden = true;
  $('#quickCurrency').textContent = currencySymbol();
  setQuickPhoto(null);
  quickSaved = null;
  showDialog(quickDialog);
}

function setQuickPhoto(file) {
  quickPhoto = file;
  $('#quickPhotoTile').classList.toggle('done', !!file);
  $('#quickPhotoLabel').textContent = file ? t('quick.receiptAdded') : t('quick.receipt');
}

quickForm.addEventListener('change', (ev) => {
  if (ev.target.name === 'car') quickForm.elements.namedItem('mileage').value = carById(ev.target.value)?.mileage || '';
  if (ev.target.name === 'type') $('#quickFuel').hidden = ev.target.value !== 'fuel';
  if (ev.target.id === 'quickPhoto' && ev.target.files[0]) {
    const picked = ev.target.files[0];
    ev.target.value = '';
    (async () => {
      checkFileType(picked, serverConfig.fileTypes.attachments);
      setQuickPhoto(await inMemory(picked));
    })().catch((err) => toast(err.message));
  }
});

quickForm.addEventListener('click', (ev) => {
  const step = ev.target.closest('[data-step]');
  if (!step) return;
  const input = quickForm.elements.namedItem('mileage');
  input.value = Math.max(0, (Number(input.value) || 0) + Number(step.dataset.step) * QUICK_KM_STEP);
});

quickForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(quickForm, async () => {
    const f = Object.fromEntries(new FormData(quickForm));
    const car = carById(f.car);
    const data = {
      type: f.type,
      mileage: num(f.mileage),
      title: f.type === 'fuel' ? t('tpl.fuel') : typeLabel(f.type),
      cost: num(f.cost),
      ...refuelFields(f),
    };
    // After a failed upload the entry exists already: update it, upload the receipt again
    let entry = await store.save('entries', { ...data, car: car.id, ...(!quickSaved && { date: today() }) }, quickSaved?.id);
    let uploadError = null;
    if (quickPhoto) {
      const photo = await prepareFile(quickPhoto, ATTACHMENT_MAX, serverConfig.fileTypes.attachments);
      toast(tn('toast.filesUploading', 1), 0);
      ({ record: entry, uploadError } = await savedEvenIfUploadFails(uploadAttachments(entry, [photo])));
      hideToast();
    }
    await bumpMileage(car, entry.mileage);
    if (uploadError) {
      quickSaved = entry;
      if (entry.attachments.length) setQuickPhoto(null); // it arrived after all
      route();
      throw uploadError;
    }
    quickDialog.close();
    route();
    toast(t('toast.entrySaved'));
  });
});

/* ---------- Search ---------- */

const searchInput = $('#globalQ');
const searchResults = $('#searchResults');

function renderSearch() {
  const q = searchInput.value.trim().toLowerCase();
  if (!q) {
    searchResults.hidden = true;
    return;
  }
  const matches = (fields) => fields.join(' ').toLowerCase().includes(q);
  const cars = db.cars.filter((c) => matches([c.make, c.model, c.plate, c.info?.vin])).map((c) => `
    <a class="sr-item" href="#/car/${esc(c.id)}"><strong>${carTitle(c)}</strong><span class="muted small">${[c.year, c.plate].filter(Boolean).map(esc).join(' · ')}</span></a>`);
  const entries = db.entries.filter((e) => matches([e.title, e.shop, e.notes]))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((e) => `
    <a class="sr-item" href="#/car/${esc(e.car)}" data-entry="${esc(e.id)}"><strong>${typeIcon(e.type)}${esc(e.title)}</strong>
      <span class="muted small">${[carName(carById(e.car)), fmtDateNum(e.date), e.cost && money.format(e.cost)].filter(Boolean).map(esc).join(' · ')}</span></a>`);
  searchResults.innerHTML = [...cars, ...entries].join('') || `<p class="muted small sr-empty">${t('search.noResults')}</p>`;
  searchResults.hidden = false;
}

function closeSearch() {
  searchInput.value = '';
  searchResults.hidden = true;
  searchInput.blur();
  document.body.classList.remove('search-open');
}

searchInput.addEventListener('input', renderSearch);
searchInput.addEventListener('focus', renderSearch);
searchInput.addEventListener('blur', () => { searchResults.hidden = true; });
searchResults.addEventListener('pointerdown', (ev) => ev.preventDefault()); // keep the focus while clicking a hit
searchInput.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') closeSearch();
  if (ev.key === 'Enter') searchResults.querySelector('.sr-item')?.click();
});

// A hit opens the car and expands the entry.
searchResults.addEventListener('click', (ev) => {
  const item = ev.target.closest('.sr-item');
  if (!item) return;
  ev.preventDefault();
  const entryId = item.dataset.entry;
  if (entryId) {
    openEntries.add(entryId);
    filter.type = 'all';
  }
  closeSearch();
  history.pushState(null, '', item.getAttribute('href'));
  route();
  if (entryId) $(`#entry-${CSS.escape(entryId)}`)?.scrollIntoView({ block: 'center' });
});

document.addEventListener('keydown', (ev) => {
  const typing = ev.target.closest?.('input, textarea, select, [contenteditable]');
  if (ev.key === '/' && auth && !typing && !document.querySelector('dialog[open]')) {
    ev.preventDefault();
    document.body.classList.add('search-open');
    searchInput.focus();
  }
});

/* ---------- Service history (print / PDF) ---------- */

// Prints a clean history; the browser's "Save as PDF" turns it into a PDF.
function printHistory(car) {
  const entries = historyFor(car.id);
  const info = car.info ?? {};
  const facts = [
    [t('car.year'), car.year], [t('car.plate'), car.plate], [t('info.vin'), info.vin],
    [t('info.stammnummer'), info.stammnummer], [t('tile.mileage'), car.mileage && km(car.mileage)],
  ].filter(([, value]) => value);
  $('#printArea')?.remove();
  document.body.insertAdjacentHTML('beforeend', `
    <div id="printArea">
      <header>
        <h1>${esc(carName(car))}</h1>
        <p>${t('print.title')} · ${esc(t('print.date', { date: fmtDateNum(today()) }))}</p>
      </header>
      <dl>${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <table>
        <thead><tr><th>${t('entry.date')}</th><th>${t('entry.title')}</th><th>${t('entry.type')}</th><th>${t('entry.shop')}</th><th class="num">${t('entry.mileage')}</th><th class="num">${t('entry.cost')}</th></tr></thead>
        <tbody>${entries.map((e) => `
          <tr><td>${fmtDateNum(e.date)}</td><td>${esc(e.title)}${e.notes ? `<small>${esc(e.notes)}</small>` : ''}</td><td>${typeLabel(e.type)}</td>
            <td>${esc(e.shop)}</td><td class="num">${e.mileage ? km(e.mileage) : ''}</td><td class="num">${e.cost ? money.format(e.cost) : ''}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="5">${t('print.total')}</td><td class="num">${money.format(sum(entries))}</td></tr></tfoot>
      </table>
      <footer>${esc(serverConfig.appName)}</footer>
    </div>`);
  document.title = `${serverConfig.appName} – ${carName(car)}`; // suggested PDF file name
  window.print();
}

window.addEventListener('afterprint', () => {
  $('#printArea')?.remove();
  document.title = serverConfig.appName;
});

function openPasswordDialog(userId, username) {
  const self = userId === me().id;
  passwordForm.reset();
  passwordForm.elements.namedItem('userId').value = userId;
  $('#oldPasswordField').hidden = !self;
  passwordForm.elements.namedItem('oldPassword').required = self;
  $('#passwordDialogTitle').textContent = self ? t('pw.change') : t('pw.setFor', { name: username });
  showDialog(passwordDialog);
}

passwordForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(passwordForm, async () => {
    const f = Object.fromEntries(new FormData(passwordForm));
    if (f.password !== f.passwordConfirm) throw new Error(t('err.pwMismatch'));
    const self = f.userId === me().id;
    const body = { password: f.password, passwordConfirm: f.passwordConfirm };
    if (self) body.oldPassword = f.oldPassword;
    await api('PATCH', rec('users', f.userId), body);
    if (self) {
      // Changing the password invalidates old sessions – sign in again right away.
      const username = me().username;
      setAuth({ ...auth, token: '' });
      await login(username, f.password);
    }
    passwordDialog.close();
    toast(t('toast.pwChanged'));
  });
});

userForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  withBusy(userForm, async () => {
    const f = Object.fromEntries(new FormData(userForm));
    await api('POST', rec('users'), {
      username: f.username.trim(),
      password: f.password,
      passwordConfirm: f.password,
      role: f.role,
      settings: { currency: serverConfig.defaultCurrency },
    });
    userDialog.close();
    renderUsers();
    toast(t('toast.userCreated', { name: f.username.trim() }));
  });
});

// Every dialog closes with its [data-close] buttons and a click next to it – only when the press
// started there too, so dragging the crop photo or a slider out of the dialog does not close it.
for (const dialog of document.querySelectorAll('dialog')) {
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (ev) => { pressedOutside = ev.target === dialog; });
  dialog.addEventListener('click', (ev) => {
    if ((ev.target === dialog && pressedOutside) || ev.target.closest('[data-close]')) dialog.close();
  });
}

/* ---------- Viewer (photos, images and PDF previews) ---------- */

// Items: { name, file (original), pages: [paths], total (page count), pdf }
const lb = { items: [], index: 0, zoom: 1 };
const LB_ZOOM = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const lbStage = $('#lbStage');

function openLightbox(items, index) {
  if (!items.length) return;
  lb.items = items;
  lb.index = Math.max(0, index);
  showLightboxItem();
  lightbox.showModal();
}

function showLightboxItem() {
  const item = lb.items[lb.index];
  const count = lb.items.length;
  const more = item.total - item.pages.length;
  lightbox.classList.toggle('single', count < 2);
  lightbox.classList.toggle('pdf', !!item.pdf);
  $('#lbName').textContent = item.name;
  lbStage.innerHTML = `<div class="lb-pages">
    ${item.pages.map((path, i) => `<img data-file="${esc(path)}" data-thumb="" alt="${esc(item.pdf ? t('lb.page', { n: i + 1, total: item.total }) : item.name)}">`).join('')}
    ${more > 0 ? `<p class="lb-more">${esc(tn('lb.morePages', more))}
      <button class="btn ghost sm-btn" data-lb-open>${icon('external')}${t('lb.openOriginal')}</button></p>` : ''}
  </div>`;
  lbStage.scrollTo(0, 0);
  setLightboxZoom(1);
  hydrate();
  $('#lbCaption').innerHTML = count > 1 ? `${lb.index + 1} / ${count}<span class="kbd-hint"> · ${esc(t('lb.keys'))}</span>` : '';
}

function stepLightbox(delta) {
  lb.index = (lb.index + delta + lb.items.length) % lb.items.length;
  showLightboxItem();
}

// At 100 % a page fits the screen; photos are not enlarged beyond their own size.
function sizePages() {
  const width = lbStage.clientWidth - 32;
  const height = lbStage.clientHeight - 16;
  for (const img of lbStage.querySelectorAll('img')) {
    if (!img.naturalWidth) continue;
    const fit = Math.min(width, height * img.naturalWidth / img.naturalHeight, lb.items[lb.index].pdf ? Infinity : img.naturalWidth);
    img.style.width = `${Math.round(fit * lb.zoom)}px`;
  }
}

// Zooms around the centre of the visible area.
function setLightboxZoom(zoom) {
  const cx = (lbStage.scrollLeft + lbStage.clientWidth / 2) / (lbStage.scrollWidth || 1);
  const cy = (lbStage.scrollTop + lbStage.clientHeight / 2) / (lbStage.scrollHeight || 1);
  lb.zoom = zoom;
  $('#lbZoom').textContent = new Intl.NumberFormat(locale(), { style: 'percent' }).format(zoom);
  sizePages();
  lbStage.scrollLeft = cx * lbStage.scrollWidth - lbStage.clientWidth / 2;
  lbStage.scrollTop = cy * lbStage.scrollHeight - lbStage.clientHeight / 2;
  updatePageNumber();
}

function stepZoom(step) {
  const i = LB_ZOOM.indexOf(lb.zoom);
  setLightboxZoom(step ? LB_ZOOM[Math.min(LB_ZOOM.length - 1, Math.max(0, i + step))] : 1);
}

// "· Page 2 / 5": the page that covers the middle of the screen
function updatePageNumber() {
  const item = lb.items[lb.index];
  if (!item?.pdf) {
    $('#lbPage').textContent = '';
    return;
  }
  const middle = lbStage.scrollTop + lbStage.clientHeight / 2;
  const pages = [...lbStage.querySelectorAll('img')];
  const i = pages.findIndex((img) => img.offsetTop + img.offsetHeight > middle);
  const n = i >= 0 ? i + 1 : (lbStage.scrollTop > 0 ? pages.length : 1);
  $('#lbPage').textContent = ` · ${t('lb.page', { n, total: item.total })}`;
}

async function openLightboxFile(download) {
  const item = lb.items[lb.index];
  const name = item.name || displayName(item.file.split('/').pop());
  openFile(await fileObjectUrl(item.file), name, download);
}

lbStage.addEventListener('load', (ev) => {
  if (ev.target.tagName !== 'IMG') return;
  sizePages();
  updatePageNumber();
}, true);
lbStage.addEventListener('scroll', updatePageNumber, { passive: true });
window.addEventListener('resize', () => { if (lightbox.open) sizePages(); });

lightbox.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-lb], [data-lb-zoom], [data-lb-open], #lbDownload');
  if (btn?.dataset.lb) stepLightbox(Number(btn.dataset.lb));
  else if (btn?.dataset.lbZoom) stepZoom(Number(btn.dataset.lbZoom));
  else if (btn) runAction(() => openLightboxFile(btn.id === 'lbDownload'));
  // A click next to the pages closes the viewer
  else if (ev.target === lbStage || ev.target.classList.contains('lb-pages')) lightbox.close();
});

document.addEventListener('keydown', (ev) => {
  if (!lightbox.open || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === '+' || ev.key === '=') stepZoom(1);
  else if (ev.key === '-') stepZoom(-1);
  else if (ev.key === '0') stepZoom(0);
  else if (lb.items.length > 1 && ev.key === 'ArrowLeft') stepLightbox(-1);
  else if (lb.items.length > 1 && ev.key === 'ArrowRight') stepLightbox(1);
});

/* ---------- Actions ---------- */

async function runAction(fn) {
  try {
    await fn();
  } catch (err) {
    console.error(err);
    tell(err.message || t('err.action'));
  }
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const { action, id } = el.dataset;

  switch (action) {
    case 'set-lang':
      setLanguage(el.dataset.lang);
      route();
      break;
    case 'logout':
      logout();
      break;
    case 'add-car':
      openCarDialog();
      break;
    case 'edit-car':
      openCarDialog(carById(id));
      break;
    case 'delete-car': {
      const car = carById(id);
      const entries = tn('count.entries', entriesFor(id).length);
      runAction(async () => {
        if (!await ask(t('confirm.deleteCar', { car: `${car.make} ${car.model}`, entries }))) return;
        await store.remove('cars', id);
        location.hash = '#/';
        route();
        toast(t('toast.carDeleted'));
      });
      break;
    }
    case 'edit-info':
      openInfoDialog(carById(id));
      break;
    case 'toggle-due': {
      dueCollapsed = !dueCollapsed;
      if (settings.dueBox === 'remember') saveSettings({ dueCollapsed });
      $('#due').classList.toggle('collapsed', dueCollapsed);
      el.setAttribute('aria-expanded', !dueCollapsed);
      break;
    }
    case 'toggle-info': {
      infoCollapsed = !infoCollapsed;
      if (settings.infoBox === 'remember') saveSettings({ infoCollapsed });
      const box = $('#infobox');
      box.classList.toggle('collapsed', infoCollapsed);
      box.querySelector('.info-toggle').setAttribute('aria-expanded', !infoCollapsed);
      break;
    }
    case 'toggle-reminders': {
      const collapsed = !settings[el.dataset.key];
      saveSettings({ [el.dataset.key]: collapsed });
      el.closest('.rem-section').classList.toggle('collapsed', collapsed);
      el.setAttribute('aria-expanded', !collapsed);
      break;
    }
    case 'phone-panel': {
      phonePanel = phonePanel === el.dataset.panel ? null : el.dataset.panel;
      route();
      break;
    }
    case 'photo-size':
      saveSettings({ phonePhotoSize: phonePhotoSize() + Number(el.dataset.step) });
      route();
      break;
    case 'view-photo': {
      const car = carById(id);
      openLightbox(car.photos.map((name) => ({ name: '', file: recordFile(car, name), pages: [recordFile(car, name)], total: 1 })), Number(el.dataset.index));
      break;
    }
    case 'crop-photo':
      runAction(() => openCropDialog(carById(id)));
      break;
    case 'cover-photo':
      runAction(async () => {
        const car = carById(id);
        const photos = [el.dataset.photo, ...car.photos.filter((p) => p !== el.dataset.photo)];
        // The section belonged to the old cover photo
        await store.save('cars', { photos, coverCrop: null }, id);
        route();
        toast(t('toast.coverChanged'));
      });
      break;
    case 'delete-photo':
      runAction(async () => {
        if (!await ask(t('confirm.deletePhoto'))) return;
        const cover = carById(id).photos[0] === el.dataset.photo;
        await store.save('cars', { 'photos-': [el.dataset.photo], ...(cover && { coverCrop: null }) }, id);
        route();
        toast(t('toast.photoDeleted'));
      });
      break;
    case 'add-entry':
      openEntryDialog({ car: id });
      break;
    case 'show-docs': {
      const car = carById(id);
      $('#docsDialogTitle').textContent = `${t('docs.title')} · ${carName(car)}`;
      $('#docsContent').innerHTML = `${docList(car)}
        <button class="link-btn accent" data-action="add-document" data-id="${esc(car.id)}">${icon('plus')}${t('docs.addShort')}</button>`;
      showDialog(docsDialog);
      hydrate();
      break;
    }
    case 'add-document':
      if (docsDialog.open) docsDialog.close();
      openDocDialog(id);
      break;
    case 'edit-document': {
      const doc = documentById(id);
      if (docsDialog.open) docsDialog.close();
      if (doc) openDocDialog(doc.car, doc);
      break;
    }
    case 'view-document':
      runAction(() => viewFiles(documentById(id)));
      break;
    case 'view-file':
      // A file card of an entry: shown in the viewer
      runAction(() => viewFiles(entryById(id), el.dataset.file));
      break;
    case 'edit-entry':
      openEntryDialog(entryById(id));
      break;
    case 'delete-entry': {
      const entry = entryById(id);
      runAction(async () => {
        if (!await ask(t('confirm.deleteEntry', { title: entry.title }))) return;
        await store.remove('entries', id);
        route();
        toast(t('toast.entryDeleted'));
      });
      break;
    }
    case 'cost-layout':
      saveSettings({ costLayout: el.dataset.layout });
      route();
      break;
    case 'filter':
      filter.type = el.dataset.type;
      document.querySelectorAll('.tchip').forEach((c) => c.setAttribute('aria-pressed', c === el));
      renderEntries(carById(currentCarId));
      break;
    case 'toggle-entry':
      if (openEntries.has(id)) openEntries.delete(id);
      else openEntries.add(id);
      renderEntries(carById(currentCarId));
      $(`#entry-${CSS.escape(id)} .entry-line`)?.focus();
      break;
    case 'toggle-fuel-group': {
      const key = el.dataset.key;
      if (openGroups.has(key)) {
        openGroups.delete(key);
        // Folding also closes the refuels opened inside it
        document.querySelectorAll(`#entries .entry[data-group="${CSS.escape(key)}"]`).forEach((li) => openEntries.delete(li.id.slice(6)));
      } else openGroups.add(key);
      renderEntries(carById(currentCarId));
      $(`[data-action="toggle-fuel-group"][data-key="${CSS.escape(key)}"]`)?.focus();
      break;
    }
    case 'toggle-year': {
      const year = el.dataset.year;
      const open = el.getAttribute('aria-expanded') !== 'true';
      openYears.set(year, open);
      // Folding also closes the entries opened in that year
      if (!open) historyFor(currentCarId).filter((e) => e.date.startsWith(year)).forEach((e) => openEntries.delete(e.id));
      renderEntries(carById(currentCarId));
      $(`[data-action="toggle-year"][data-year="${CSS.escape(year)}"]`)?.focus();
      break;
    }
    case 'toggle-due-group': {
      const key = el.dataset.key;
      if (collapsedDue.has(key)) collapsedDue.delete(key);
      else collapsedDue.add(key);
      el.setAttribute('aria-expanded', !collapsedDue.has(key));
      break;
    }
    case 'notify-test':
      runAction(sendTestNotification);
      break;
    case 'toggle-menu': {
      const menu = el.nextElementSibling;
      menu.hidden = !menu.hidden;
      el.setAttribute('aria-expanded', !menu.hidden);
      break;
    }
    case 'reminders-done': {
      const states = el.dataset.ids.split(',').map(findReminder).filter(Boolean);
      if (states.length) {
        openEntryDialog({ car: states[0].car.id, type: states[0].r.type, title: states.map((s) => s.r.title).join(' + ') }, states);
      }
      break;
    }
    case 'add-reminder':
      openReminderDialog(id);
      break;
    case 'edit-reminder': {
      const state = findReminder(id);
      if (!state) return;
      // The MFK date comes from the vehicle data
      if (state.r.virtual) openInfoDialog(state.car);
      else openReminderDialog(state.car.id, state.r);
      break;
    }
    case 'reminder-done': {
      const state = findReminder(id);
      if (state) completeReminder(state);
      break;
    }
    case 'print-history':
      printHistory(carById(id));
      break;
    case 'quick-add':
      openQuickDialog(currentCarId);
      break;
    case 'search-toggle':
      document.body.classList.toggle('search-open');
      if (document.body.classList.contains('search-open')) searchInput.focus();
      break;
    case 'backup-now':
      runAction(() => createBackup(el));
      break;
    case 'backup-restore':
      runAction(() => restoreBackup(el.dataset.name, el.dataset.date));
      break;
    case 'backup-delete':
      runAction(() => deleteBackup(el.dataset.name, el.dataset.date));
      break;
    case 'backup-download':
      runAction(() => downloadBackup(el.dataset.name));
      break;
    case 'export':
      runAction(exportBackup);
      break;
    case 'change-password':
      openPasswordDialog(id, el.dataset.name);
      break;
    case 'add-user':
      userForm.reset();
      showDialog(userDialog);
      break;
    case 'delete-user':
      runAction(async () => {
        if (!await ask(t('confirm.deleteUser', { name: el.dataset.name }))) return;
        await api('DELETE', rec('users', id));
        renderUsers();
        toast(t('toast.userDeleted', { name: el.dataset.name }));
      });
      break;
  }
});

// Open menus ("…") close on any click outside their button.
document.addEventListener('click', (ev) => {
  const toggle = ev.target.closest('[data-action="toggle-menu"]');
  for (const menu of document.querySelectorAll('.menu:not([hidden])')) {
    if (toggle && menu === toggle.nextElementSibling) continue;
    menu.hidden = true;
    menu.previousElementSibling.setAttribute('aria-expanded', false);
  }
});

document.addEventListener('change', async (ev) => {
  const input = ev.target.closest('input[data-upload="car-photos"]');
  if (!input?.files.length) return;
  const files = [...input.files];
  await runAction(async () => {
    files.forEach((file) => checkFileType(file, serverConfig.fileTypes.photos));
    toast(tn('toast.photosUploading', files.length), 0);
    const prepared = await Promise.all(files.map((file) => prepareFile(file, CAR_PHOTO_MAX, serverConfig.fileTypes.photos)));
    await store.upload('cars', input.dataset.id, 'photos', prepared);
    route();
    toast(tn('toast.photosAdded', files.length));
  });
});

/* ---------- Backup ---------- */

// Format (version 2) is compatible with backups from the former browser-only version.
async function exportBackup() {
  const total = db.cars.reduce((n, c) => n + c.photos.length, 0)
    + [...db.entries, ...db.documents].reduce((n, e) => n + e.attachments.length, 0);
  let done = 0;
  const files = [];
  const addFile = async (path, name) => {
    toast(t('toast.exporting', { done: ++done, total }), 0);
    const blob = await fetchFile(path);
    files.push({ id: path, name, type: blob.type, data: await blobToDataUrl(blob) });
    return { id: path, name, type: blob.type };
  };

  const cars = [];
  for (const c of db.cars) {
    const photos = [];
    for (const name of c.photos) photos.push((await addFile(recordFile(c, name), displayName(name))).id);
    cars.push({ id: c.id, make: c.make, model: c.model, year: c.year || null, plate: c.plate, mileage: c.mileage || null, info: c.info ?? {}, photos, coverCrop: c.coverCrop ?? null });
  }
  const entries = [];
  for (const e of db.entries) {
    const attachments = [];
    for (const name of e.attachments) attachments.push(await addFile(recordFile(e, name), attachmentLabel(e, name)));
    entries.push({
      id: e.id, carId: e.car, type: e.type, date: e.date, mileage: e.mileage || null, title: e.title,
      cost: e.cost || null, shop: e.shop, notes: e.notes, litres: e.litres || null, partial: !!e.partial,
      tireSet: e.tireSet || '', newTires: !!e.newTires, attachments,
    });
  }

  const documents = [];
  for (const d of db.documents) {
    const attachments = [];
    for (const name of d.attachments) attachments.push(await addFile(recordFile(d, name), attachmentLabel(d, name)));
    documents.push({ carId: d.car, kind: d.kind, title: d.title, validUntil: d.validUntil, remind: !!d.reminder, attachments });
  }

  // Reminders of documents are created again from "remind" on import.
  const reminders = db.reminders.filter((r) => !db.documents.some((d) => d.reminder === r.id)).map((r) => ({
    carId: r.car, title: r.title, type: r.type, intervalKm: r.intervalKm || null, intervalMonths: r.intervalMonths || null,
    dueKm: r.dueKm || null, dueDate: r.dueDate,
  }));

  const backup = { version: 2, app: 'carmaint', exported: new Date().toISOString(), settings, cars, entries, reminders, documents, files };
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `carmaint-backup-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(t('toast.exported'));
}

async function importBackup(data) {
  if (!Array.isArray(data?.cars) || !Array.isArray(data?.entries)) throw new Error(t('err.invalidBackup'));
  const files = new Map((Array.isArray(data.files) ? data.files : []).map((f) => [f.id, f]));
  // Files of a type this server does not allow (ALLOWED_FILE_TYPES) are skipped.
  const fileOf = async (id, fallbackName, types) => {
    const f = files.get(id);
    if (!f?.data) return null;
    const blob = dataUrlToBlob(f.data);
    if (!types.includes(blob.type)) return null;
    return { blob, name: withExt(f.name || fallbackName || 'file', blob.type) };
  };
  const filesOf = async (list, toFile) => (await Promise.all((Array.isArray(list) ? list : []).map(toFile))).filter(Boolean);

  const oldCars = db.cars.map((c) => c.id);
  const created = [];
  const carIds = new Map();
  const total = data.cars.length + data.entries.length;
  let done = 0;
  const progress = () => toast(t('toast.importing', { done: ++done, total }), 0);

  try {
    for (const c of data.cars) {
      progress();
      let car = await store.save('cars', {
        owner: me().id,
        make: str(c.make) || '?',
        model: str(c.model) || '?',
        year: num(c.year),
        plate: str(c.plate),
        mileage: num(c.mileage),
        info: c.info && typeof c.info === 'object' ? c.info : {},
      });
      created.push(car.id);
      const photos = await filesOf(c.photos, (id) => fileOf(id, 'photo', serverConfig.fileTypes.photos));
      if (photos.length) car = await store.upload('cars', car.id, 'photos', photos);
      // The section only fits when the cover photo came along (none was skipped)
      if (c.coverCrop && !isDefaultCrop(c.coverCrop) && photos.length && photos.length === c.photos.length) {
        car = await store.save('cars', { coverCrop: coverCrop(c.coverCrop) }, car.id);
      }
      carIds.set(c.id, car.id);
    }
    for (const e of data.entries) {
      progress();
      const car = carIds.get(e.carId);
      if (!car) continue;
      const entry = await store.save('entries', {
        car,
        type: TYPES[e.type] ? e.type : 'other',
        date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : today(),
        mileage: num(e.mileage),
        title: str(e.title) || t('import.entryFallback'),
        cost: num(e.cost),
        shop: str(e.shop),
        notes: str(e.notes),
        // Litres and partial refuels exist since 0.3
        litres: e.type === 'fuel' && Number(e.litres) > 0 ? Number(e.litres) : null,
        partial: e.type === 'fuel' && e.partial === true,
        // Mounted tyre set and new tyres (older backups have none)
        ...tireFields({ type: e.type, tireSet: e.tireSet, newTires: e.newTires === true }),
      });
      const atts = await filesOf(e.attachments, (a) => fileOf(a?.id, a?.name, serverConfig.fileTypes.attachments));
      if (atts.length) await uploadAttachments(entry, atts);
    }
    // Reminders exist since 0.2 – older backups have none.
    for (const r of Array.isArray(data.reminders) ? data.reminders : []) {
      const car = carIds.get(r.carId);
      if (!car) continue;
      await store.save('reminders', {
        car,
        title: str(r.title) || t('import.entryFallback'),
        type: TYPES[r.type] ? r.type : 'other',
        intervalKm: num(r.intervalKm),
        intervalMonths: num(r.intervalMonths),
        dueKm: num(r.dueKm),
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(r.dueDate) ? r.dueDate : '',
      });
    }
    // Documents exist since 0.2 (before, they were entries of type "documents").
    for (const d of Array.isArray(data.documents) ? data.documents : []) {
      const car = carIds.get(d.carId);
      if (!car) continue;
      let doc = await store.save('documents', {
        car,
        kind: DOC_KINDS.includes(d.kind) ? d.kind : 'other',
        title: str(d.title) || t('docs.title'),
        validUntil: /^\d{4}-\d{2}-\d{2}$/.test(d.validUntil) ? d.validUntil : '',
      });
      const atts = await filesOf(d.attachments, (a) => fileOf(a?.id, a?.name, serverConfig.fileTypes.attachments));
      if (atts.length) doc = await uploadAttachments(doc, atts);
      await syncDocReminder(doc, !!d.remind);
    }
  } catch (err) {
    // Remove partially imported data; the existing data stays untouched.
    for (const id of created) await store.remove('cars', id).catch(() => {});
    throw new Error(t('err.importAborted', { message: err.message }));
  }

  // Only remove the previous vehicles after a successful import.
  for (const id of oldCars) await store.remove('cars', id).catch(() => {});
  if (CURRENCIES[data.settings?.currency]) await saveSettings({ currency: data.settings.currency });
  if (CONSUMPTION_UNITS.includes(data.settings?.consumption)) await saveSettings({ consumption: data.settings.consumption });
  if (PER_KM_MODES.includes(data.settings?.perKm)) await saveSettings({ perKm: data.settings.perKm });
  forgetFiles();
  await store.load();
  await moveLegacyDocuments(); // backups from before 0.2
  location.hash = '#/';
  route();
  toast(tn('toast.imported', data.cars.length));
}

document.addEventListener('change', async (ev) => {
  const input = ev.target.closest('input[data-import]');
  if (!input?.files.length) return;
  const file = input.files[0];
  input.value = '';
  await runAction(async () => {
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw new Error(t('err.invalidBackup'));
    }
    const count = Array.isArray(data?.cars) ? data.cars.length : 0;
    if (!await ask(t('confirm.import', { cars: tn('count.carsWith', count) }), { ok: t('btn.import'), danger: false })) return;
    await importBackup(data);
  });
});

/* ---------- Theme & Toast ---------- */

$('#themeBtn').addEventListener('click', () => {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  root.dataset.theme = current === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch {}
});

// Display size: scales the whole page; stored per device (screens differ).
const ZOOM_KEY = 'carmaint:zoom';
const ZOOM_STEPS = [80, 90, 100, 110, 125, 140];
let zoom = 100;
try { zoom = ZOOM_STEPS.includes(Number(localStorage.getItem(ZOOM_KEY))) ? Number(localStorage.getItem(ZOOM_KEY)) : 100; } catch {}

function setZoom(next) {
  zoom = next;
  document.documentElement.style.zoom = zoom === 100 ? '' : zoom / 100;
  $('#zoomValue').textContent = `${zoom} %`;
  $('#zoomMenu [data-zoom="-1"]').disabled = zoom === ZOOM_STEPS[0];
  $('#zoomMenu [data-zoom="1"]').disabled = zoom === ZOOM_STEPS.at(-1);
  try { localStorage.setItem(ZOOM_KEY, zoom); } catch {}
}

function toggleZoomMenu(open) {
  $('#zoomMenu').hidden = !open;
  $('#zoomBtn').setAttribute('aria-expanded', open);
}

$('#zoomBtn').addEventListener('click', () => toggleZoomMenu($('#zoomMenu').hidden));
$('#zoomMenu').addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-zoom]');
  if (!btn) return;
  const step = Number(btn.dataset.zoom);
  const i = ZOOM_STEPS.indexOf(zoom);
  setZoom(step ? ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, i + step))] : 100);
});
document.addEventListener('click', (ev) => {
  if (!ev.target.closest('.zoom-wrap')) toggleZoomMenu(false);
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !$('#zoomMenu').hidden) toggleZoomMenu(false);
});
setZoom(zoom);

// duration 0 = stays visible until the next message
function toast(msg, duration = 2200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  if (duration) toast.timer = setTimeout(() => el.classList.remove('show'), duration);
}

function hideToast() {
  clearTimeout(toast.timer);
  $('#toast').classList.remove('show');
}

/* ---------- Start ---------- */

async function start() {
  document.querySelectorAll('[data-icon]').forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
  window.addEventListener('hashchange', route);

  // Public, so sent without the token: since PocketBase 0.42 an expired token gets a 401 on every route
  try {
    const res = await fetch('/api/carmaint/config');
    if (res.ok) serverConfig = { ...serverConfig, ...(await res.json()) };
  } catch {}
  setLanguage(initialLanguage());
  // File pickers only offer the allowed types (ALLOWED_FILE_TYPES)
  $('#attInput').accept = serverConfig.fileTypes.attachments.join(',');
  $('#docInput').accept = serverConfig.fileTypes.attachments.join(',');
  $('#quickPhoto').accept = serverConfig.fileTypes.attachments.filter((type) => type.startsWith('image/')).join(',') || 'image/jpeg';
  $('#carPhotos').accept = serverConfig.fileTypes.photos.join(',');
  document.title = serverConfig.appName;
  $('#appName').innerHTML = wordmark(serverConfig.appName);
  $('#appName').setAttribute('aria-label', serverConfig.appName);

  if (auth?.token) {
    try {
      const res = await api('POST', '/api/collections/users/auth-refresh');
      setAuth({ token: res.token, record: res.record });
    } catch (err) {
      if (err.status !== 0) setAuth(null);
    }
  }

  if (!auth) return renderLogin();
  try {
    await enterApp();
  } catch (err) {
    console.error(err);
    $('#app').innerHTML = emptyState('car', t('err.noConnection'), esc(err.message),
      `<button class="btn primary" onclick="location.reload()">${t('btn.retry')}</button>`);
  }
}

start();
