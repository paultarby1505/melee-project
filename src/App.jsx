import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Home as HomeIcon,
  FolderKanban,
  CalendarDays,
  MessageSquare,
  FileText,
  Dumbbell,
  X,
  Plus,
  Pencil,
  Trash2,
  Check,
  Clock,
  AlertTriangle,
  AlertOctagon,
  ChevronLeft,
  ChevronRight,
  Loader2,
  User,
  Calendar,
  List,
  Shield,
  UserPlus,
  KeyRound,
  LogOut,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
  Send,
  Search,
  Folder,
  FolderPlus,
  Upload,
  ExternalLink,
  Link2,
  Unlink,
  ClipboardList,
  Star,
  Wallet,
  TrendingUp,
  TrendingDown,
  Receipt,
  ZoomIn,
  ZoomOut,
  Maximize,
  Type,
  Workflow,
  School,
  BookOpen,
  Users,
  FileDown,
  UserCog,
  ShieldCheck,
  Bus,
  Menu,
  ArrowRight,
} from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { jsPDF } from 'jspdf';

/* =========================================================
   SUPABASE
========================================================= */

const SUPABASE_URL = 'https://gfrfzhwpzocklqycdpxy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ahTXHPST4iPLQhlvRSfHMg_gvU5UjuK';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/* =========================================================
   CONSTANTES
========================================================= */

const MONTHS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

const DAYS_FR = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const DAYS_FULL_FR = [
  'dimanche',
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
];

const DAY_LABELS_FULL = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
];

const PROJECT_COLORS = [
  '#2D6A4F',
  '#B08968',
  '#3D5A80',
  '#B23A30',
  '#8A6BAE',
  '#C98A2C',
];

const MEMBER_COLORS = [
  '#3D5A80',
  '#8A6BAE',
  '#2D6A4F',
  '#B08968',
  '#C98A2C',
  '#5C6B73',
  '#A64B2A',
  '#6B8F71',
];

const STATUS_ORDER = ['a_venir', 'en_cours', 'termine'];

const STATUS_META = {
  a_venir: {
    label: 'À venir',
    bg: 'var(--tan-tint)',
    color: 'var(--tan-text)',
  },
  en_cours: {
    label: 'En cours',
    bg: 'var(--pitch-tint)',
    color: 'var(--pitch-dark)',
  },
  termine: {
    label: 'Terminé',
    bg: '#222226',
    color: '#B5B3AA',
  },
};

const NAV_ITEMS = [
  { id: 'home', label: 'Accueil', icon: HomeIcon },
  { id: 'projects', label: 'Projets', icon: FolderKanban },
  {
    id: 'planning',
    label: 'Planning',
    icon: CalendarDays,
    children: [
      {
        id: 'planning',
        label: 'Calendrier',
        icon: CalendarDays,
      },
      {
        id: 'gestion-planning',
        label: 'Gestion planning',
        icon: FileText,
      },
    ],
  },
  { id: 'docs', label: 'Documents', icon: FileText },
  { id: 'finance', label: 'Finance', icon: Wallet },
  { id: 'minibus', label: "Gestion de l'entente", icon: Bus },
  {
    id: 'edr',
    label: 'EDR',
    icon: ClipboardList,
    children: [
      {
        id: 'evaluations',
        label: 'Évaluations',
        icon: ClipboardList,
      },
      {
        id: 'seances',
        label: 'Séance',
        icon: Calendar,
      },
    ],
  },
  {
    id: 'scolaire',
    label: 'Scolaire',
    icon: Dumbbell,
    children: [
      {
        id: 'cycles',
        label: 'Cycles rugby',
        icon: Dumbbell,
      },
    ],
  },
];

/* Droits des comptes éducateurs : une ligne par section du menu.
   Les mêmes identifiants sont utilisés par les règles d'accès en base
   (supabase/comptes-educateurs-1.sql, fonction melee_can). */
const PERMISSION_SECTIONS = [
  { id: 'projects', label: 'Projets' },
  { id: 'planning', label: 'Calendrier' },
  { id: 'gestion-planning', label: 'Gestion planning' },
  { id: 'docs', label: 'Documents' },
  { id: 'finance', label: 'Finance' },
  { id: 'minibus', label: "Gestion de l'entente" },
  { id: 'evaluations', label: 'Évaluations' },
  { id: 'seances', label: 'Séance' },
  { id: 'cycles', label: 'Cycles rugby' },
];

const PERMISSION_ACTIONS = [
  { id: 'view', label: 'Voir' },
  { id: 'create', label: 'Créer' },
  { id: 'edit', label: 'Modifier' },
  { id: 'delete', label: 'Supprimer' },
];

const ROLE_LABELS = {
  admin: 'Admin',
  membre: 'Membre',
  educateur: 'Éducateur',
};

const MIN_PASSWORD_LENGTH = 8;

// Vrai si la session peut faire `action` dans `section`.
// Admin et membre : tout. Éducateur : ce qui est coché pour lui.
function sessionCan(session, section, action = 'view') {
  if (!session) return false;
  if (session.role === 'admin' || session.role === 'membre') return true;
  if (session.role !== 'educateur') return false;
  return session.permissions?.[section]?.[action] === true;
}

// Adresse technique Supabase Auth associée à un identifiant Mêlée.
// Même calcul que supabase/functions/melee-account (authEmail).
async function authEmail(username) {
  const data = new TextEncoder().encode(
    `melee::${username.trim().toLowerCase()}`
  );
  const buf = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `u${hex.slice(0, 40)}@melee-usb.invalid`;
}

async function callAccountFunction(body) {
  const { data, error } = await supabase.functions.invoke(
    'melee-account',
    { body }
  );
  if (error) {
    let payload = null;
    try {
      payload = await error.context?.json?.();
    } catch {
      payload = null;
    }
    return payload || { error: 'server' };
  }
  return data || { error: 'server' };
}

const PLAYER_CATEGORIES = [
  'U6',
  'U8',
  'U10',
  'U12',
  'U14',
];

const EVAL_THEMES = [
  {
    id: 'passe',
    label: 'Passe',
    subcategories: [
      { id: 'passe_droite', label: 'Passe à droite' },
      { id: 'passe_gauche', label: 'Passe à gauche' },
      {
        id: 'passe_precision',
        label: "Précision / vitesse d'exécution",
      },
      {
        id: 'passe_pression',
        label: 'Passe sous pression',
      },
    ],
  },
  {
    id: 'physique',
    label: 'Qualité physique',
    subcategories: [
      { id: 'phys_vitesse', label: 'Vitesse' },
      { id: 'phys_endurance', label: 'Endurance' },
      { id: 'phys_force', label: 'Force / puissance' },
      {
        id: 'phys_agilite',
        label: 'Agilité / coordination',
      },
    ],
  },
  {
    id: 'defense',
    label: 'Défense',
    subcategories: [
      {
        id: 'def_placement',
        label: 'Placement défensif',
      },
      { id: 'def_anticipation', label: 'Anticipation' },
      {
        id: 'def_engagement',
        label: 'Engagement / intensité',
      },
    ],
  },
  {
    id: 'posture',
    label: 'Posture',
    subcategories: [
      {
        id: 'pos_positions',
        label: 'Positions sécuritaires',
      },
      {
        id: 'pos_attitude',
        label: 'Attitude de sécurité',
      },
      {
        id: 'pos_gestes',
        label: 'Maîtrise des gestes',
      },
    ],
  },
  {
    id: 'attaque',
    label: 'Attaque',
    subcategories: [
      {
        id: 'att_espace',
        label: "Prise d'espace / course",
      },
      {
        id: 'att_percussion',
        label: 'Percussion / franchissement',
      },
      { id: 'att_soutien', label: 'Soutien de jeu' },
      {
        id: 'att_decision',
        label: 'Prise de décision en attaque',
      },
    ],
  },
  {
    id: 'cognitif',
    label: 'Cognitif',
    subcategories: [
      { id: 'cog_lecture', label: 'Lecture du jeu' },
      { id: 'cog_decision', label: 'Prise de décision' },
      {
        id: 'cog_systemes',
        label: 'Compréhension des systèmes de jeu',
      },
      {
        id: 'cog_concentration',
        label: 'Concentration',
      },
    ],
  },
  {
    id: 'jeu_pied',
    label: 'Jeu au pied',
    subcategories: [
      { id: 'pied_fort', label: 'Pied fort' },
      { id: 'pied_faible', label: 'Pied faible' },
      { id: 'pied_precision', label: 'Précision' },
      { id: 'pied_distance', label: 'Distance' },
      {
        id: 'pied_tactique',
        label: 'Jeu au pied tactique (à suivre, rasant, par-dessus)',
      },
    ],
  },
  {
    id: 'plaquage',
    label: 'Plaquage',
    subcategories: [
      { id: 'plaq_positionnement', label: 'Positionnement' },
      { id: 'plaq_jambe_forte', label: 'Jambe forte' },
      { id: 'plaq_impact', label: 'Impact' },
      { id: 'plaq_securite', label: 'Sécurité' },
      { id: 'plaq_serrage', label: 'Serrage de bras' },
    ],
  },
  {
    id: 'valeurs',
    label: 'Valeurs du rugby',
    subcategories: [
      {
        id: 'val_emotions',
        label: 'Je maîtrise mes émotions',
      },
      {
        id: 'val_groupe',
        label: 'Je suis acteur de la vie de groupe (autonomie)',
      },
      {
        id: 'val_assiduite',
        label: 'Je suis assidu(e) aux matchs et aux entraînements',
      },
      {
        id: 'val_affaires',
        label: 'Je prends soin de mes affaires',
      },
      {
        id: 'val_rangement',
        label: "J'aide au rangement du matériel",
      },
    ],
  },
];

/* =========================================================
   OUTILS
========================================================= */

function initialsOf(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1)
    return parts[0].slice(0, 2).toUpperCase();
  return (
    parts[0][0] + parts[parts.length - 1][0]
  ).toUpperCase();
}

function formatAgendaDay(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  const days = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return `${days[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;
}

function getNavLabel(tabId) {
  for (const item of NAV_ITEMS) {
    if (!item.children) {
      if (item.id === tabId)
        return { label: item.label, group: null };
      continue;
    }
    const child = item.children.find(
      (c) => c.id === tabId
    );
    if (child)
      return { label: child.label, group: item.label };
  }
  if (tabId === 'admin')
    return { label: 'Administration', group: null };
  return { label: 'Accueil', group: null };
}

function genId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return (
    'id-' +
    Date.now() +
    '-' +
    Math.random().toString(36).slice(2, 9)
  );
}

function generatePassword(length = 10) {
  const chars =
    'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

  let result = '';

  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }

  return result;
}

function todayISO() {
  const d = new Date();

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysBetween(iso) {
  const [y, m, d] = iso.split('-').map(Number);

  const target = new Date(y, m - 1, d);

  const now = new Date();

  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return Math.round((target - today) / 86400000);
}

function formatDateFR(iso) {
  if (!iso) return '';

  const [y, m, d] = iso.split('-').map(Number);

  return `${d} ${MONTHS_FR[m - 1]}`;
}

function formatTime(date) {
  if (!date) return '';

  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes()
  ).padStart(2, '0')}`;
}

function formatRange(start, end) {
  if (!start && !end) return 'Dates libres';
  if (start && !end) return `À partir du ${formatDateFR(start)}`;
  if (!start && end) return `Jusqu'au ${formatDateFR(end)}`;

  return `${formatDateFR(start)} → ${formatDateFR(end)}`;
}

function getMonthMatrix(year, month) {
  const firstDay = new Date(year, month, 1);

  const startOffset = (firstDay.getDay() + 6) % 7;

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const totalCells =
    Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells = [];

  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startOffset + 1;

    const d = new Date(year, month, dayNum);

    const iso = `${d.getFullYear()}-${String(
      d.getMonth() + 1
    ).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    cells.push({
      day: d.getDate(),
      iso,
      currentMonth: d.getMonth() === month,
    });
  }

  return cells;
}

function getWeekDays(anchorDate) {
  const offset = (anchorDate.getDay() + 6) % 7;

  const monday = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate() - offset
  );

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + i
    );

    const iso = `${d.getFullYear()}-${String(
      d.getMonth() + 1
    ).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    return { date: d, iso };
  });
}

function getISOWeekYear(anchorDate) {
  const d = new Date(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
    anchorDate.getDate()
  );

  const dayNum = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dayNum + 3);

  const firstThursday = new Date(d.getFullYear(), 0, 4);
  const firstThursdayDayNum = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstThursdayDayNum + 3);

  const week =
    1 +
    Math.round(
      (d.getTime() - firstThursday.getTime()) /
        (7 * 24 * 60 * 60 * 1000)
    );

  return { week, year: d.getFullYear() };
}

function getMondayOfISOWeek(week, year) {
  const jan4 = new Date(year, 0, 4);
  const jan4DayNum = (jan4.getDay() + 6) % 7;

  const week1Monday = new Date(
    year,
    0,
    4 - jan4DayNum
  );

  return new Date(
    week1Monday.getFullYear(),
    week1Monday.getMonth(),
    week1Monday.getDate() + (week - 1) * 7
  );
}

function formatWeekRangeFR(monday) {
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6
  );

  const isoOf = (d) =>
    `${d.getFullYear()}-${String(
      d.getMonth() + 1
    ).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  return `${formatDateFR(
    isoOf(monday)
  )} – ${formatDateFR(isoOf(sunday))}`;
}

function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor(
    (h + l - 7 * m + 114) / 31
  );
  const day =
    ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(year, month - 1, day);
}

const publicHolidaysCache = {};

function getFrenchPublicHolidaysForYear(year) {
  if (publicHolidaysCache[year]) {
    return publicHolidaysCache[year];
  }

  const easter = getEasterSunday(year);

  const addDays = (date, days) =>
    new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + days
    );

  const toIso = (d) =>
    `${d.getFullYear()}-${String(
      d.getMonth() + 1
    ).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  const entries = [
    [`${year}-01-01`, "Jour de l'An"],
    [`${year}-05-01`, 'Fête du Travail'],
    [`${year}-05-08`, 'Victoire 1945'],
    [`${year}-07-14`, 'Fête Nationale'],
    [`${year}-08-15`, 'Assomption'],
    [`${year}-11-01`, 'Toussaint'],
    [`${year}-11-11`, 'Armistice 1918'],
    [`${year}-12-25`, 'Noël'],
    [
      toIso(addDays(easter, 1)),
      'Lundi de Pâques',
    ],
    [
      toIso(addDays(easter, 39)),
      'Ascension',
    ],
    [
      toIso(addDays(easter, 50)),
      'Lundi de Pentecôte',
    ],
  ];

  const map = {};
  entries.forEach(([iso, label]) => {
    map[iso] = label;
  });

  publicHolidaysCache[year] = map;
  return map;
}

function getPublicHolidayLabel(iso) {
  const year = parseInt(iso.slice(0, 4), 10);
  return (
    getFrenchPublicHolidaysForYear(year)[iso] ||
    null
  );
}

const SCHOOL_HOLIDAYS_ZONE_A = [
  {
    start: '2025-10-18',
    end: '2025-11-03',
    label: 'Vacances de la Toussaint (Zone A)',
  },
  {
    start: '2025-12-20',
    end: '2026-01-05',
    label: 'Vacances de Noël (Zone A)',
  },
  {
    start: '2026-02-14',
    end: '2026-03-02',
    label: "Vacances d'hiver (Zone A)",
  },
  {
    start: '2026-04-11',
    end: '2026-04-27',
    label: 'Vacances de printemps (Zone A)',
  },
  {
    start: '2026-07-04',
    end: '2026-08-31',
    label: "Vacances d'été",
  },
  {
    start: '2026-10-17',
    end: '2026-11-02',
    label: 'Vacances de la Toussaint (Zone A)',
  },
  {
    start: '2026-12-19',
    end: '2027-01-04',
    label: 'Vacances de Noël (Zone A)',
  },
  {
    start: '2027-02-13',
    end: '2027-03-01',
    label: "Vacances d'hiver (Zone A)",
  },
  {
    start: '2027-04-10',
    end: '2027-04-26',
    label: 'Vacances de printemps (Zone A)',
  },
  {
    start: '2027-07-03',
    end: '2027-08-31',
    label: "Vacances d'été",
  },
];

function getSchoolVacationLabel(iso) {
  const found = SCHOOL_HOLIDAYS_ZONE_A.find(
    (r) => iso >= r.start && iso <= r.end
  );

  return found ? found.label : null;
}

function getDayOffInfo(iso) {
  const ferieLabel = getPublicHolidayLabel(iso);

  if (ferieLabel) {
    return { type: 'ferie', label: ferieLabel };
  }

  const vacLabel = getSchoolVacationLabel(iso);

  if (vacLabel) {
    return { type: 'vacances', label: vacLabel };
  }

  return null;
}

function dateToISO(d) {
  return `${d.getFullYear()}-${String(
    d.getMonth() + 1
  ).padStart(2, '0')}-${String(d.getDate()).padStart(
    2,
    '0'
  )}`;
}

function timeRangesOverlap(
  startA,
  durationA,
  startB,
  durationB
) {
  const aStart = parseTimeToMinutes(startA);
  const bStart = parseTimeToMinutes(startB);

  if (aStart == null || bStart == null) {
    return true;
  }

  const aEnd = aStart + (durationA || 60);
  const bEnd = bStart + (durationB || 60);

  return aStart < bEnd && bStart < aEnd;
}

function computeAutoSessionDates({ startIso, count }) {
  const [y, m, d] = startIso.split('-').map(Number);
  let candidate = new Date(y, m - 1, d);

  const results = [];
  let iterations = 0;

  while (results.length < count && iterations < 260) {
    iterations++;

    const iso = dateToISO(candidate);

    if (!getDayOffInfo(iso)) {
      results.push(iso);
    }

    candidate = new Date(
      candidate.getFullYear(),
      candidate.getMonth(),
      candidate.getDate() + 7
    );
  }

  return results;
}

function findSessionConflict(
  session,
  allSessions,
  allClasses
) {
  const cls = allClasses.find(
    (c) => c.id === session.classId
  );

  const duration = cls?.durationMinutes || 60;

  const conflict = allSessions.find((other) => {
    if (other.id === session.id) return false;
    if (other.date !== session.date) return false;

    const otherCls = allClasses.find(
      (c) => c.id === other.classId
    );

    const otherDuration =
      otherCls?.durationMinutes || 60;

    return timeRangesOverlap(
      session.time,
      duration,
      other.time,
      otherDuration
    );
  });

  if (!conflict) return null;

  const conflictClass = allClasses.find(
    (c) => c.id === conflict.classId
  );

  return {
    session: conflict,
    className: conflictClass
      ? conflictClass.name
      : 'une autre classe',
    time: conflict.time,
  };
}

function sanitizeFileName(str) {
  return str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatClassDuration(minutes) {
  if (!minutes) return '';

  if (minutes % 60 === 0) {
    return `${minutes / 60}h00`;
  }

  const h = Math.floor(minutes / 60);

  return h > 0
    ? `${h}h${String(minutes % 60).padStart(2, '0')}`
    : `${minutes} min`;
}

function formatClassCreneau(schoolClass) {
  if (!schoolClass.dayOfWeek) return '';

  const parts = [capitalizeFirst(schoolClass.dayOfWeek)];

  if (schoolClass.time) parts.push(schoolClass.time);

  const label = parts.join(' ');

  return schoolClass.durationMinutes
    ? `${label} (${formatClassDuration(
        schoolClass.durationMinutes
      )})`
    : label;
}

/* ---------- Charte PDF commune (modèle : export des déplacements) ---------- */

const PDF_YELLOW = [227, 177, 0];
const PDF_BLACK = [20, 20, 20];
const PDF_ZEBRA = [246, 244, 236];
const PDF_RULE = [225, 222, 210];
const PDF_MUTED = [120, 120, 120];

function pdfPageSize(doc) {
  return {
    W: doc.internal.pageSize.getWidth(),
    H: doc.internal.pageSize.getHeight(),
  };
}

// Bandeau noir + filet jaune + logo + titre jaune, identique aux déplacements.
function pdfDrawBanner(doc, { logo, title, lines = [] }) {
  const { W } = pdfPageSize(doc);
  const M = 12;

  doc.setFillColor(...PDF_BLACK);
  doc.rect(0, 0, W, 30, 'F');
  doc.setFillColor(...PDF_YELLOW);
  doc.rect(0, 30, W, 1.6, 'F');

  let titleX = M;
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', M, 4, 35, 22);
      titleX = M + 40;
    } catch (e) {
      console.warn(e);
    }
  }

  const now = new Date();
  const generated = `Document généré le ${now.toLocaleDateString('fr-FR')} à ${now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  const maxTitleW = W - M - titleX;

  doc.setTextColor(...PDF_YELLOW);
  doc.setFont('helvetica', 'bold');
  let titleSize = 18;
  doc.setFontSize(titleSize);
  while (titleSize > 12 && doc.getTextWidth(title) > maxTitleW) {
    titleSize -= 1;
    doc.setFontSize(titleSize);
  }
  doc.text(doc.splitTextToSize(title, maxTitleW)[0], titleX, 13);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  lines
    .filter(Boolean)
    .slice(0, 2)
    .forEach((l, i) => {
      doc.text(doc.splitTextToSize(l, maxTitleW)[0], titleX, 19.5 + i * 4.8);
    });
  doc.setFontSize(7);
  doc.setTextColor(200, 200, 200);
  doc.text(generated, W - M, 28, { align: 'right' });

  return 40;
}

// Bas de page noir sur toutes les pages : club · module / saison / pagination.
function pdfDrawFooters(doc, { moduleLabel, seasonLabel }) {
  const { W, H } = pdfPageSize(doc);
  const M = 12;
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...PDF_BLACK);
    doc.rect(0, H - 9, W, 9, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`US Baumoise Rugby · ${moduleLabel}`, M, H - 3.5);
    if (seasonLabel) {
      doc.setTextColor(...PDF_YELLOW);
      doc.text(`Saison ${seasonLabel}`, W / 2, H - 3.5, { align: 'center' });
      doc.setTextColor(255, 255, 255);
    }
    doc.text(`Page ${p} / ${pages}`, W - M, H - 3.5, { align: 'right' });
  }
}

// Titre de section : texte noir gras souligné d'un filet jaune.
function pdfSectionTitle(doc, y, x, width, title, info) {
  doc.setTextColor(...PDF_BLACK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, x, y + 5);
  if (info) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...PDF_MUTED);
    doc.text(info, x + width, y + 5, { align: 'right' });
  }
  doc.setFillColor(...PDF_YELLOW);
  doc.rect(x, y + 7, width, 0.8, 'F');
  return y + 11;
}

/*
  Tableau au style des déplacements : en-tête jaune, lignes zébrées,
  filets beiges, en-tête répété après chaque saut de page.
  rows : [{ cells: { key: string | string[] }, kind?: 'subtotal' | 'empty' }]
*/
function pdfTable(doc, { x0, y, cols, rows, emptyText }) {
  const { H } = pdfPageSize(doc);
  const bottom = H - 16;
  const tableW = cols.reduce((s, c) => s + c.w, 0);

  function drawHeader() {
    doc.setFillColor(...PDF_YELLOW);
    doc.rect(x0, y, tableW, 8, 'F');
    doc.setTextColor(...PDF_BLACK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    let x = x0;
    cols.forEach((c) => {
      doc.text(c.label, c.right ? x + c.w - 2 : x + 2, y + 5.4, {
        align: c.right ? 'right' : 'left',
      });
      x += c.w;
    });
    y += 8;
    doc.setFont('helvetica', 'normal');
  }

  if (y + 16 > bottom) {
    doc.addPage();
    y = 14;
  }
  drawHeader();

  if (rows.length === 0) {
    doc.setFontSize(9);
    doc.setTextColor(...PDF_MUTED);
    doc.text(emptyText || 'Aucune donnée.', x0 + 2, y + 5.5);
    doc.setDrawColor(...PDF_RULE);
    doc.line(x0, y + 8, x0 + tableW, y + 8);
    return y + 8;
  }

  let zebra = 0;
  rows.forEach((row) => {
    doc.setFontSize(8.5);
    const cellLines = {};
    let maxLines = 1;
    cols.forEach((c) => {
      const v = row.cells[c.key];
      const lines = Array.isArray(v)
        ? v
        : doc.splitTextToSize(v == null || v === '' ? '' : String(v), c.w - 4);
      cellLines[c.key] = lines;
      maxLines = Math.max(maxLines, lines.length);
    });
    const rowH = Math.max(7, maxLines * 4.2 + 3);

    if (y + rowH > bottom) {
      doc.addPage();
      y = 14;
      drawHeader();
    }

    if (row.kind === 'subtotal') {
      doc.setFillColor(252, 240, 196);
      doc.rect(x0, y, tableW, rowH, 'F');
    } else if (zebra % 2 === 1) {
      doc.setFillColor(...PDF_ZEBRA);
      doc.rect(x0, y, tableW, rowH, 'F');
    }
    if (row.kind !== 'subtotal') zebra += 1;

    let x = x0;
    cols.forEach((c) => {
      const muted = row.kind === 'empty' && c.key !== cols[0].key;
      doc.setTextColor(...(muted ? PDF_MUTED : PDF_BLACK));
      doc.setFont(
        'helvetica',
        row.kind === 'subtotal' || c.bold ? 'bold' : 'normal'
      );
      doc.setFontSize(8.5);
      doc.text(cellLines[c.key], c.right ? x + c.w - 2 : x + 2, y + 4.8, {
        align: c.right ? 'right' : 'left',
      });
      x += c.w;
    });
    doc.setDrawColor(...PDF_RULE);
    doc.line(x0, y + rowH, x0 + tableW, y + rowH);
    y += rowH;
  });

  return y;
}

// Ligne de total noire à texte jaune (comme le TOTAL des déplacements).
function pdfTotalRow(doc, { x0, y, width, label, value }) {
  const { H } = pdfPageSize(doc);
  if (y + 9 > H - 16) {
    doc.addPage();
    y = 14;
  }
  doc.setFillColor(...PDF_BLACK);
  doc.rect(x0, y, width, 9, 'F');
  doc.setTextColor(...PDF_YELLOW);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(label, x0 + 2, y + 6);
  if (value) doc.text(value, x0 + width - 2, y + 6, { align: 'right' });
  return y + 9;
}

// Encadré récapitulatif (bordure et bandeau jaunes).
function pdfSummaryBox(doc, { x0, y, width, title, items }) {
  const { H } = pdfPageSize(doc);
  const boxH = 12 + items.length * 4.8;
  if (y + boxH > H - 16) {
    doc.addPage();
    y = 14;
  }
  doc.setDrawColor(...PDF_YELLOW);
  doc.setLineWidth(0.8);
  doc.rect(x0, y, width, boxH);
  doc.setLineWidth(0.2);
  doc.setFillColor(...PDF_YELLOW);
  doc.rect(x0, y, width, 7, 'F');
  doc.setTextColor(...PDF_BLACK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(title, x0 + 3, y + 5);
  items.forEach(([label, value], i) => {
    const ly = y + 12 + i * 4.8;
    const last = i === items.length - 1;
    doc.setFont('helvetica', last ? 'bold' : 'normal');
    doc.setFontSize(last ? 10 : 9);
    doc.text(label, x0 + 3, ly);
    doc.text(value, x0 + width - 3, ly, { align: 'right' });
  });
  return y + boxH;
}

const SCHOOL_PDF_MARGIN = 12;

const SCHOOL_PDF_WEEKDAYS = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

function schoolSessionRows(sessions) {
  return sessions.map((sess, idx) => {
    let weekday = '—';
    if (sess.date) {
      const [y, m, d] = sess.date.split('-').map(Number);
      weekday = SCHOOL_PDF_WEEKDAYS[new Date(y, m - 1, d).getDay()];
    }
    return {
      cells: {
        n: `Séance ${idx + 1}`,
        day: weekday,
        date: formatDateShortFR(sess.date),
        time: sess.time || '—',
      },
    };
  });
}

// Les exercices ne figurent pas dans les PDF des cycles (seulement les séances).
function drawSchoolSessionsTable(doc, startY, sessions) {
  const { W } = pdfPageSize(doc);
  const M = SCHOOL_PDF_MARGIN;
  const width = W - 2 * M;
  const cols = [
    { key: 'n', label: 'Séance', w: 40, bold: true },
    { key: 'day', label: 'Jour', w: 50 },
    { key: 'date', label: 'Date', w: 50 },
    { key: 'time', label: 'Heure', w: width - 140, right: true },
  ];
  return pdfTable(doc, {
    x0: M,
    y: startY,
    cols,
    rows: schoolSessionRows(sessions),
    emptyText: 'Aucune séance programmée.',
  });
}

function classInfoLabel(schoolClass) {
  const infoParts = [];
  if (schoolClass.headcount != null) {
    infoParts.push(`${schoolClass.headcount} élèves`);
  }
  const creneau = formatClassCreneau(schoolClass);
  if (creneau) infoParts.push(`Créneau : ${creneau}`);
  return infoParts.join(' · ');
}

function schoolSeasonLabel(sessions) {
  const seasons = [
    ...new Set(sessions.map((s) => seasonOf(s.date)).filter(Boolean)),
  ].sort();
  if (!seasons.length) return seasonOf(todayISO());
  return seasons.length === 1
    ? seasons[0]
    : `${seasons[0]} à ${seasons[seasons.length - 1]}`;
}

function buildClassSessionsPdf(school, schoolClass, sessions, exercises, logo) {
  const doc = new jsPDF({ format: 'a4' });
  const { W } = pdfPageSize(doc);
  const M = SCHOOL_PDF_MARGIN;

  let y = pdfDrawBanner(doc, {
    logo,
    title: `Cycle rugby — ${schoolClass.name}`,
    lines: [`École : ${school.name}`, classInfoLabel(schoolClass)],
  });

  y = drawSchoolSessionsTable(doc, y, sessions);
  y = pdfTotalRow(doc, {
    x0: M,
    y,
    width: W - 2 * M,
    label: `TOTAL (${sessions.length} séance${sessions.length > 1 ? 's' : ''})`,
  });

  pdfDrawFooters(doc, {
    moduleLabel: 'Rugby scolaire',
    seasonLabel: schoolSeasonLabel(sessions),
  });

  return doc;
}

function buildSchoolClassesPdf(school, classes, allSessions, allExercises, logo) {
  const doc = new jsPDF({ format: 'a4' });
  const { W, H } = pdfPageSize(doc);
  const M = SCHOOL_PDF_MARGIN;
  const width = W - 2 * M;

  const sortedClasses = [...classes].sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const classIds = new Set(sortedClasses.map((c) => c.id));
  const schoolSessions = allSessions.filter((s) => classIds.has(s.classId));

  let y = pdfDrawBanner(doc, {
    logo,
    title: `Cycles rugby — ${school.name}`,
    lines: [
      `${sortedClasses.length} classe${sortedClasses.length > 1 ? 's' : ''} · ${schoolSessions.length} séance${schoolSessions.length > 1 ? 's' : ''} programmée${schoolSessions.length > 1 ? 's' : ''}`,
    ],
  });

  sortedClasses.forEach((cls, idx) => {
    if (idx > 0) y += 8;
    if (y + 30 > H - 16) {
      doc.addPage();
      y = 14;
    }

    y = pdfSectionTitle(doc, y, M, width, cls.name, classInfoLabel(cls));

    const classSessions = allSessions
      .filter((s) => s.classId === cls.id)
      .sort((a, b) =>
        (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))
      );

    y = drawSchoolSessionsTable(doc, y, classSessions);
  });

  y = pdfTotalRow(doc, {
    x0: M,
    y: y + 8,
    width,
    label: `TOTAL (${sortedClasses.length} classe${sortedClasses.length > 1 ? 's' : ''})`,
    value: `${schoolSessions.length} séance${schoolSessions.length > 1 ? 's' : ''}`,
  });

  pdfDrawFooters(doc, {
    moduleLabel: 'Rugby scolaire',
    seasonLabel: schoolSeasonLabel(schoolSessions),
  });

  return doc;
}

function parseTimeToMinutes(t) {
  if (!t) return null;

  const [h, m] = t.split(':').map(Number);

  if (Number.isNaN(h) || Number.isNaN(m)) return null;

  return h * 60 + m;
}

function entryDurationMinutes(entry) {
  const start = parseTimeToMinutes(entry.startTime);
  const end = parseTimeToMinutes(entry.endTime);

  if (start == null || end == null || end <= start) return 0;

  return end - start;
}

function formatMinutes(total) {
  const h = Math.floor(total / 60);
  const m = total % 60;

  return `${h}h${String(m).padStart(2, '0')}`;
}

function getDmChannel(usernameA, usernameB) {
  return 'dm:' + [usernameA, usernameB].sort().join(':');
}

function formatBytes(bytes) {
  if (!bytes) return '0 Ko';

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} Ko`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

const MAX_DOCUMENT_SIZE = 50 * 1024 * 1024;

function mapMessageRow(m) {
  return {
    id: m.id,
    channel: m.channel,
    senderUsername: m.sender_username,
    senderDisplayName: m.sender_display_name,
    text: m.text,
    createdAt: m.created_at,
  };
}

// Appareil lisible à partir du user-agent (journal des connexions).
function describeDevice(ua) {
  if (!ua) return 'Appareil inconnu';

  const os = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Mac OS X|Macintosh/.test(ua)
            ? 'Mac'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'Autre';

  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : '';

  return browser ? `${os} · ${browser}` : os;
}

const ONLINE_THRESHOLD_MS = 30000;

function isOnline(user) {
  if (!user?.lastSeen) return false;

  return (
    Date.now() -
      new Date(user.lastSeen).getTime() <
    ONLINE_THRESHOLD_MS
  );
}

// Seuls les critères notés comptent : une évaluation faite avant l'ajout
// d'un critère ou d'un thème garde sa moyenne d'origine.
function getThemeAverage(scores, theme) {
  const values = theme.subcategories
    .map((sub) => scores[sub.id] || 0)
    .filter((v) => v > 0);

  const sum = values.reduce((a, b) => a + b, 0);

  return values.length ? sum / values.length : 0;
}

// Critères propres à chaque poste : le thème « Spécifique au poste »
// reprend ceux des postes cochés sur la fiche du joueur.
const POSITION_CRITERIA = {
  pilier_gauche: [
    'Placement en mêlée',
    'Poussée en mêlée',
    'Lift en touche',
    'Déblayage dans les rucks',
  ],
  pilier_droit: [
    'Placement en mêlée',
    'Poussée en mêlée',
    'Lift en touche',
    'Déblayage dans les rucks',
  ],
  talonneur: [
    'Lancer en touche',
    'Talonnage en mêlée',
    'Placement en mêlée',
    'Déblayage dans les rucks',
  ],
  deuxieme_ligne: [
    'Saut en touche',
    'Poussée en mêlée',
    'Lift en touche',
    'Récupération des renvois',
  ],
  troisieme_ligne_aile: [
    'Grattage / contest au sol',
    'Soutien du porteur',
    'Plaquage offensif',
    'Liaison avants / trois-quarts',
  ],
  troisieme_ligne_centre: [
    'Contrôle du ballon en fond de mêlée',
    'Départ de mêlée',
    'Soutien du porteur',
    'Couverture défensive',
  ],
  demi_melee: [
    'Passe depuis le sol',
    'Vitesse d’éjection',
    'Animation / communication',
    'Jeu au pied de dégagement',
  ],
  demi_ouverture: [
    'Jeu au pied d’occupation',
    'Choix de jeu',
    'Organisation de la ligne',
    'Passe longue',
  ],
  centre: [
    'Fixation et passe',
    'Percussion',
    'Défense en ligne',
    'Lignes de course',
  ],
  ailier: [
    'Vitesse / finition',
    'Duel en 1 contre 1',
    'Couverture du fond',
    'Réception du jeu au pied',
  ],
  jeune_avant: [
    'Placement et poussée en mêlée',
    'Jeu au sol / rucks',
    'Soutien du porteur',
    'Percussion près des regroupements',
  ],
  jeune_arriere: [
    'Passe et alignement',
    'Vitesse / prise d’intervalle',
    'Jeu au pied',
    'Placement défensif en ligne',
  ],
  arriere: [
    'Réception du jeu au pied',
    'Relance / contre-attaque',
    'Placement en couverture',
    'Jeu au pied',
  ],
};

function positionTheme(positionIds) {
  const subcategories = [];
  const seen = new Set();

  sortPositions(positionIds).forEach((posId) => {
    (POSITION_CRITERIA[posId] || []).forEach((label, i) => {
      const key = label.toLowerCase();

      if (seen.has(key)) return;
      seen.add(key);

      subcategories.push({
        id: `poste_${posId}_${i + 1}`,
        label,
        position: getPosition(posId).label,
      });
    });
  });

  return subcategories.length
    ? {
        id: 'poste',
        label: 'Spécifique au poste',
        subcategories,
      }
    : null;
}

// Thèmes d'un joueur : les thèmes communs, plus ceux de ses postes
// (et des postes déjà notés dans une évaluation, s'il en a changé).
function getEvalThemes(player, ...scoresList) {
  const ids = new Set(player?.positions || []);

  scoresList.forEach((scores) =>
    Object.keys(scores || {}).forEach((key) => {
      const m = key.match(/^poste_(.+)_\d+$/);

      if (m && (scores[key] || 0) > 0) ids.add(m[1]);
    })
  );

  const extra = positionTheme([...ids]);

  return extra ? [...EVAL_THEMES, extra] : EVAL_THEMES;
}

function getThemeAverages(scores, themes = EVAL_THEMES) {
  return themes.map((theme) => ({
    id: theme.id,
    label: theme.label,
    value: getThemeAverage(scores || {}, theme),
  }));
}

function getOverallAverage(scores, themes = EVAL_THEMES) {
  const averages = getThemeAverages(scores, themes).filter(
    (t) => t.value > 0
  );

  const sum = averages.reduce(
    (a, t) => a + t.value,
    0
  );

  return averages.length ? sum / averages.length : 0;
}

function formatCurrency(amount) {
  return `${(amount || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

/* =========================================================
   PETITS COMPOSANTS
========================================================= */

function StatusPill({ status }) {
  const meta = STATUS_META[status] || STATUS_META.a_venir;

  return (
    <span
      className="pill"
      style={{
        background: meta.bg,
        color: meta.color,
      }}
    >
      {meta.label}
    </span>
  );
}

function PasswordField({
  value,
  onChange,
  placeholder,
  autoFocus,
  onKeyDown,
}) {
  const [show, setShow] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onKeyDown={onKeyDown}
        style={{ paddingRight: '38px' }}
      />

      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        style={{
          position: 'absolute',
          right: 6,
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--ink-light)',
          padding: 4,
        }}
      >
        {show ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

function TaskStatusIcon({ status }) {
  if (status === 'termine') return <Check size={14} />;
  if (status === 'en_cours') return <Loader2 size={14} />;

  return <Clock size={14} />;
}

function TaskRow({
  task,
  onToggleStatus,
  onDelete,
  onEdit,
  getMemberColor,
  onToggleCanvas,
  isOnCanvas,
}) {
  const overdue =
    task.status !== 'termine' &&
    task.dueDate &&
    daysBetween(task.dueDate) < 0;

  const soon =
    task.status !== 'termine' &&
    task.dueDate &&
    daysBetween(task.dueDate) >= 0 &&
    daysBetween(task.dueDate) <= 3;

  return (
    <div
      className="flex items-center gap-3 py-2"
      style={{ borderBottom: '1px solid var(--line)' }}
    >
      <button
        className="icon-btn"
        onClick={() => onToggleStatus(task)}
      >
        <TaskStatusIcon status={task.status} />
      </button>

      <div className="flex-1 min-w-0">
        <p
          className="text-sm font-medium truncate"
          style={{
            textDecoration:
              task.status === 'termine'
                ? 'line-through'
                : 'none',
            color:
              task.status === 'termine'
                ? 'var(--ink-light)'
                : 'var(--ink)',
          }}
        >
          {task.title}
        </p>

        <div className="flex items-center gap-2 flex-wrap mt-1">
          {task.assignees && task.assignees.length > 0 && (
            <span
              className="text-xs flex items-center gap-1 flex-wrap"
              style={{ color: 'var(--ink-light)' }}
            >
              <User size={11} />
              {task.assignees.map((name) => (
                <span
                  key={name}
                  className="flex items-center gap-1"
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: getMemberColor
                        ? getMemberColor(name)
                        : 'var(--ink-light)',
                      display: 'inline-block',
                    }}
                  />
                  {name}
                </span>
              ))}
            </span>
          )}

          {task.dueDate && (
            <span
              className="text-xs"
              style={{
                color: overdue
                  ? 'var(--red)'
                  : soon
                  ? 'var(--amber)'
                  : 'var(--ink-light)',
              }}
            >
              {formatDateFR(task.dueDate)}
            </span>
          )}

          {overdue && (
            <span
              className="pill"
              style={{
                background: 'var(--red-tint)',
                color: 'var(--red)',
              }}
            >
              <AlertOctagon size={10} />
              En retard
            </span>
          )}

          {soon && (
            <span
              className="pill"
              style={{
                background: 'var(--amber-tint)',
                color: 'var(--amber)',
              }}
            >
              <AlertTriangle size={10} />
              Bientôt
            </span>
          )}
        </div>
      </div>

      {onToggleCanvas && (
        <button
          className={`icon-btn ${
            isOnCanvas ? 'active' : ''
          }`}
          title="Placer dans un workflow"
          onClick={() => onToggleCanvas(task)}
        >
          <Workflow size={14} />
        </button>
      )}

      {onEdit && (
        <button
          className="icon-btn"
          onClick={() => onEdit(task)}
        >
          <Pencil size={14} />
        </button>
      )}

      <button
        className="icon-btn"
        onClick={() => onDelete(task.id)}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function ProjectCard({
  project,
  tasks,
  getMemberColor,
  onClick,
}) {
  const projectTasks = tasks.filter(
    (task) => task.projectId === project.id
  );

  const done = projectTasks.filter(
    (task) => task.status === 'termine'
  ).length;

  return (
    <div
      className="card"
      onClick={onClick}
      style={{
        borderTop: `4px solid ${project.color}`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-display text-lg">
          {project.name}
        </h3>

        <StatusPill status={project.status} />
      </div>

      {project.description && (
        <p
          className="text-sm mt-1"
          style={{
            color: 'var(--ink-light)',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {project.description}
        </p>
      )}

      {project.assignees && project.assignees.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {project.assignees.map((name) => (
            <span
              key={name}
              className="text-xs flex items-center gap-1"
              style={{ color: 'var(--ink-light)' }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: getMemberColor
                    ? getMemberColor(name)
                    : 'var(--ink-light)',
                  display: 'inline-block',
                }}
              />
              {name}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-end justify-between mt-4">
        <span
          className="text-xs"
          style={{ color: 'var(--ink-light)' }}
        >
          {formatRange(
            project.startDate,
            project.endDate
          )}
        </span>

        <span
          className="score"
          style={{ color: 'var(--pitch-dark)' }}
        >
          {done}
          <span
            style={{
              color: 'var(--ink-light)',
              fontWeight: 400,
            }}
          >
            {' '}
            / {projectTasks.length}
          </span>
        </span>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, danger }) {
  const alert = danger && value > 0;

  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <span
          className="text-xs font-semibold uppercase"
          style={{
            color: 'var(--ink-light)',
            letterSpacing: '0.14em',
          }}
        >
          {label}
        </span>

        <Icon
          size={16}
          style={{
            color: alert
              ? 'var(--red)'
              : 'var(--pitch)',
          }}
        />
      </div>

      <p
        className="score mt-1"
        style={{
          color: alert ? 'var(--red)' : 'var(--ink)',
          fontSize: '44px',
          lineHeight: 1,
          marginTop: 12,
        }}
      >
        {value}
      </p>
    </div>
  );
}

/* =========================================================
   MODALES
========================================================= */

function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
          }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {title}
        </h3>

        <p
          className="text-sm mt-2"
          style={{ color: 'var(--ink-light)' }}
        >
          {message}
        </p>

        <div className="flex justify-end gap-2 mt-5">
          <button
            className="btn-secondary"
            onClick={onCancel}
          >
            Annuler
          </button>

          <button
            className="btn-primary"
            style={{ background: 'var(--red)' }}
            onClick={onConfirm}
          >
            {confirmLabel || 'Supprimer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function MemberMultiSelect({ users, selected, onChange }) {
  function toggle(name) {
    if (selected.includes(name)) {
      onChange(
        selected.filter((n) => n !== name)
      );
    } else {
      onChange([...selected, name]);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {users.map((user) => {
        const active = selected.includes(
          user.displayName
        );

        return (
          <button
            type="button"
            key={user.username}
            className="pill"
            onClick={() =>
              toggle(user.displayName)
            }
            style={{
              background: active
                ? 'var(--pitch-dark)'
                : 'var(--chalk)',
              color: active
                ? 'var(--white)'
                : 'var(--ink)',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            {user.displayName}
          </button>
        );
      })}
    </div>
  );
}

function ProjectFormModal({
  initial,
  users,
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState(
    initial?.name || ''
  );

  const [description, setDescription] = useState(
    initial?.description || ''
  );

  const [startDate, setStartDate] = useState(
    initial?.startDate || ''
  );

  const [endDate, setEndDate] = useState(
    initial?.endDate || ''
  );

  const [status, setStatus] = useState(
    initial?.status || 'a_venir'
  );

  const [assignees, setAssignees] = useState(
    initial?.assignees || []
  );

  const [error, setError] = useState('');

  function submit() {
    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }

    if (
      startDate &&
      endDate &&
      endDate < startDate
    ) {
      setError(
        'La date de fin doit être après la date de début.'
      );
      return;
    }

    onSubmit({
      name: name.trim(),
      description: description.trim(),
      startDate,
      endDate,
      status,
      assignees,
    });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
          }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {initial
            ? 'Modifier le projet'
            : 'Nouveau projet'}
        </h3>

        <div
          className="mt-4"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <label>Nom du projet</label>

            <input
              value={name}
              onChange={(e) =>
                setName(e.target.value)
              }
              autoFocus
              placeholder="Ex. Tournoi des jeunes"
            />
          </div>

          <div>
            <label>Description</label>

            <textarea
              rows={3}
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Début</label>

              <input
                type="date"
                value={startDate}
                onChange={(e) =>
                  setStartDate(e.target.value)
                }
              />
            </div>

            <div>
              <label>Fin</label>

              <input
                type="date"
                value={endDate}
                onChange={(e) =>
                  setEndDate(e.target.value)
                }
              />
            </div>
          </div>

          <div>
            <label>Statut</label>

            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value)
              }
            >
              <option value="a_venir">
                À venir
              </option>

              <option value="en_cours">
                En cours
              </option>

              <option value="termine">
                Terminé
              </option>
            </select>
          </div>

          <div>
            <label>Assignés</label>

            <MemberMultiSelect
              users={users}
              selected={assignees}
              onChange={setAssignees}
            />
          </div>

          {error && (
            <p
              className="text-xs"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button
            className="btn-secondary"
            onClick={onCancel}
          >
            Annuler
          </button>

          <button
            className="btn-primary"
            onClick={submit}
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskQuickAddForm({
  defaultAssignee,
  users,
  onAdd,
}) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');

  const [assignees, setAssignees] = useState(
    defaultAssignee ? [defaultAssignee] : []
  );

  function submit() {
    if (!title.trim()) return;

    onAdd({
      title: title.trim(),
      dueDate,
      assignees: assignees.length
        ? assignees
        : defaultAssignee
        ? [defaultAssignee]
        : [],
    });

    setTitle('');
    setDueDate('');
  }

  return (
    <div
      className="mt-3"
      style={{
        paddingTop: 12,
        borderTop: '1px dashed var(--line)',
      }}
    >
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          style={{ flex: 2 }}
          placeholder="Ajouter une tâche…"
          value={title}
          onChange={(e) =>
            setTitle(e.target.value)
          }
          onKeyDown={(e) =>
            e.key === 'Enter' && submit()
          }
        />

        <input
          type="date"
          style={{ flex: 1 }}
          value={dueDate}
          onChange={(e) =>
            setDueDate(e.target.value)
          }
        />

        <button
          className="btn-primary"
          onClick={submit}
        >
          <Plus size={14} />
          Ajouter
        </button>
      </div>

      <div className="mt-2">
        <MemberMultiSelect
          users={users}
          selected={assignees}
          onChange={setAssignees}
        />
      </div>
    </div>
  );
}

function EventFormModal({
  initialDate,
  users,
  defaultAssignee,
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(
    initialDate || todayISO()
  );
  const [time, setTime] = useState('');
  const [assignee, setAssignee] = useState(
    defaultAssignee || ''
  );
  const [error, setError] = useState('');

  function submit() {
    if (!title.trim()) {
      setError("Le titre est obligatoire.");
      return;
    }

    if (!date) {
      setError('La date est obligatoire.');
      return;
    }

    onSubmit({
      title: title.trim(),
      date,
      time,
      assignee: assignee || defaultAssignee,
    });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Nouvel événement
        </h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div>
            <label>Titre</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              placeholder="Ex. RDV avec le sponsor"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div>
              <label>Heure</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label>Assigné à</label>
            <select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            >
              {users.map((user) => (
                <option
                  key={user.username}
                  value={user.displayName}
                >
                  {user.displayName}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            Ajouter
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskEditModal({
  task,
  users,
  comments,
  taskDocuments,
  linkableDocuments,
  getDocumentUrl,
  taskCost,
  onOpenCostForm,
  onRemoveCost,
  onSave,
  onAddComment,
  onLinkDocument,
  onUnlinkDocument,
  onOpenDocumentUpload,
  onCancel,
}) {
  const [title, setTitle] = useState(
    task.title || ''
  );

  const [dueDate, setDueDate] = useState(
    task.dueDate || ''
  );

  const [status, setStatus] = useState(
    task.status || 'a_venir'
  );

  const [assignees, setAssignees] = useState(
    task.assignees || []
  );

  const [commentText, setCommentText] =
    useState('');

  const [linkDocId, setLinkDocId] = useState('');

  const [error, setError] = useState('');

  function submit() {
    if (!title.trim()) {
      setError('Le titre est obligatoire.');
      return;
    }

    onSave(task.id, {
      title: title.trim(),
      dueDate,
      status,
      assignees,
    });
  }

  function submitComment() {
    if (!commentText.trim()) return;

    onAddComment(task.id, commentText.trim());

    setCommentText('');
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        style={{ maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Modifier la tâche
        </h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div>
            <label>Titre</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Échéance</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div>
              <label>Statut</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="a_venir">À venir</option>
                <option value="en_cours">En cours</option>
                <option value="termine">Terminé</option>
              </select>
            </div>
          </div>

          <div>
            <label>Assignés</label>
            <MemberMultiSelect
              users={users}
              selected={assignees}
              onChange={setAssignees}
            />
          </div>

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            Enregistrer
          </button>
        </div>

        <div
          className="mt-5"
          style={{
            paddingTop: 14,
            borderTop: '1px solid var(--line)',
          }}
        >
          <h4 className="font-display text-sm">
            Commentaires
          </h4>

          <div
            className="mt-2"
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              maxHeight: 180,
              overflowY: 'auto',
            }}
          >
            {comments.length === 0 ? (
              <p
                className="text-xs"
                style={{ color: 'var(--ink-light)' }}
              >
                Aucun commentaire pour l'instant.
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment.id}
                  style={{
                    background: 'var(--chalk)',
                    borderRadius: 8,
                    padding: '6px 10px',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-xs font-semibold"
                      style={{ color: 'var(--ink)' }}
                    >
                      {comment.author}
                    </span>

                    <span
                      className="text-xs"
                      style={{ color: 'var(--ink-light)' }}
                    >
                      {formatTime(
                        new Date(comment.createdAt)
                      )}
                    </span>
                  </div>

                  <p
                    className="text-sm mt-1"
                    style={{ color: 'var(--ink)' }}
                  >
                    {comment.text}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="flex gap-2 mt-3">
            <input
              style={{ flex: 1 }}
              placeholder="Ajouter un commentaire ou un message de fin…"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) =>
                e.key === 'Enter' && submitComment()
              }
            />

            <button
              className="btn-secondary"
              onClick={submitComment}
            >
              Publier
            </button>
          </div>
        </div>

        <div
          className="mt-5"
          style={{
            paddingTop: 14,
            borderTop: '1px solid var(--line)',
          }}
        >
          <div className="flex items-center justify-between">
            <h4 className="font-display text-sm">
              Documents
            </h4>

            {onOpenDocumentUpload && (
              <button
                className="btn-secondary"
                onClick={onOpenDocumentUpload}
              >
                <Upload size={12} />
                Ajouter
              </button>
            )}
          </div>

          {taskDocuments.length === 0 ? (
            <p
              className="text-xs mt-2"
              style={{ color: 'var(--ink-light)' }}
            >
              Aucun document lié.
            </p>
          ) : (
            <div className="mt-2">
              {taskDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-2 py-1"
                >
                  <FileText size={13} />

                  <a
                    className="text-sm flex-1 min-w-0 truncate"
                    href={getDocumentUrl(doc)}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--ink)' }}
                  >
                    {doc.name}
                  </a>

                  <button
                    className="icon-btn"
                    title="Délier de la tâche"
                    onClick={() =>
                      onUnlinkDocument(doc.id)
                    }
                  >
                    <Unlink size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {linkableDocuments.length > 0 && (
            <div className="flex gap-2 mt-2">
              <select
                style={{ flex: 1 }}
                value={linkDocId}
                onChange={(e) =>
                  setLinkDocId(e.target.value)
                }
              >
                <option value="">
                  Lier un document du projet…
                </option>
                {linkableDocuments.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name}
                  </option>
                ))}
              </select>

              <button
                className="btn-secondary"
                disabled={!linkDocId}
                onClick={() => {
                  onLinkDocument(linkDocId);
                  setLinkDocId('');
                }}
              >
                <Link2 size={12} />
                Lier
              </button>
            </div>
          )}
        </div>

        <div
          className="mt-5"
          style={{
            paddingTop: 14,
            borderTop: '1px solid var(--line)',
          }}
        >
          <h4 className="font-display text-sm">
            Finance
          </h4>

          {taskCost ? (
            <div className="flex items-center justify-between mt-2">
              <span
                className="text-sm"
                style={{
                  color: 'var(--red)',
                  fontWeight: 600,
                }}
              >
                - {formatCurrency(taskCost.amount)}
              </span>

              <div className="flex gap-2">
                <button
                  className="icon-btn"
                  onClick={() =>
                    onOpenCostForm(taskCost)
                  }
                >
                  <Pencil size={12} />
                </button>

                <button
                  className="icon-btn"
                  onClick={() =>
                    onRemoveCost(taskCost.id)
                  }
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ) : (
            <button
              className="btn-secondary mt-2"
              onClick={() => onOpenCostForm(null)}
            >
              <Wallet size={12} />
              Ajouter un coût
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DocumentPlacementFields({
  folders,
  projects,
  tasks,
  folderId,
  setFolderId,
  projectId,
  setProjectId,
  taskId,
  setTaskId,
}) {
  const projectTasks = projectId
    ? tasks.filter((t) => t.projectId === projectId)
    : [];

  return (
    <>
      <div>
        <label>Dossier</label>
        <select
          value={folderId || ''}
          onChange={(e) =>
            setFolderId(e.target.value || null)
          }
        >
          <option value="">Non classé</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label>Projet (optionnel)</label>
        <select
          value={projectId || ''}
          onChange={(e) => {
            setProjectId(e.target.value || null);
            setTaskId(null);
          }}
        >
          <option value="">Aucun projet</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      {projectId && (
        <div>
          <label>Tâche (optionnel)</label>
          <select
            value={taskId || ''}
            onChange={(e) =>
              setTaskId(e.target.value || null)
            }
          >
            <option value="">Aucune tâche</option>
            {projectTasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}

function FolderFormModal({ onSubmit, onCancel }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function submit() {
    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }

    onSubmit(name.trim());
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Nouveau dossier
        </h3>

        <div className="mt-4">
          <label>Nom du dossier</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            placeholder="Ex. Trésorerie"
            onKeyDown={(e) =>
              e.key === 'Enter' && submit()
            }
          />

          {error && (
            <p
              className="text-xs mt-1"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            Créer
          </button>
        </div>
      </div>
    </div>
  );
}

function WorkflowBoardFormModal({
  initial,
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState(
    initial?.name || ''
  );

  const [error, setError] = useState('');

  function submit() {
    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }

    onSubmit(name.trim());
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {initial
            ? 'Renommer le workflow'
            : 'Nouveau workflow'}
        </h3>

        <div className="mt-4">
          <label>Nom du workflow</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            placeholder="Ex. Préparation tournoi"
            onKeyDown={(e) =>
              e.key === 'Enter' && submit()
            }
          />

          {error && (
            <p
              className="text-xs mt-1"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            {initial ? 'Renommer' : 'Créer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskCanvasPickerModal({
  task,
  boards,
  nodesForTask,
  onToggleBoard,
  onClose,
}) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onClose}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Placer dans un workflow
        </h3>

        <p
          className="text-sm mt-1"
          style={{ color: 'var(--ink-light)' }}
        >
          {task.title}
        </p>

        <div
          className="mt-4"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {boards.length === 0 ? (
            <p
              className="text-sm"
              style={{ color: 'var(--ink-light)' }}
            >
              Aucun workflow pour ce projet. Créez-en un
              d'abord avec le bouton « + » au-dessus du
              canvas.
            </p>
          ) : (
            boards.map((board) => {
              const inBoard = nodesForTask.some(
                (n) => n.boardId === board.id
              );

              return (
                <button
                  key={board.id}
                  type="button"
                  className="btn-secondary"
                  style={{
                    justifyContent: 'space-between',
                    background: inBoard
                      ? 'var(--pitch-tint)'
                      : 'var(--white)',
                    borderColor: inBoard
                      ? 'var(--pitch)'
                      : 'var(--line)',
                    color: inBoard
                      ? 'var(--pitch-dark)'
                      : 'var(--ink)',
                  }}
                  onClick={() =>
                    onToggleBoard(board.id)
                  }
                >
                  <span className="flex items-center gap-2">
                    {inBoard && <Check size={14} />}
                    {board.name}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex justify-end mt-5">
          <button className="btn-secondary" onClick={onClose}>
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SCOLAIRE : aides d'affichage
========================================================= */

const SCOLAIRE_CYCLE_LENGTH = 6;

function formatDateLongFR(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const day = DAYS_FULL_FR[new Date(y, m - 1, d).getDay()];
  return `${capitalizeFirst(day)} ${d} ${MONTHS_FR[m - 1]}`;
}

function addMinutesToTime(time, minutes) {
  const start = parseTimeToMinutes(time);
  if (start == null) return '';
  const total = start + (minutes || 0);
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(
    total % 60
  ).padStart(2, '0')}`;
}

function daysBetweenISO(fromIso, toIso) {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  return Math.round(
    (new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000
  );
}

function sortSchoolSessions(sessions) {
  return [...sessions].sort((a, b) =>
    (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))
  );
}

function sortSchoolExercises(exercises) {
  return [...exercises].sort((a, b) => {
    const pa = a.position ?? Number.MAX_SAFE_INTEGER;
    const pb = b.position ?? Number.MAX_SAFE_INTEGER;
    if (pa !== pb) return pa - pb;
    return (a.createdAt || '').localeCompare(b.createdAt || '');
  });
}

// État d'une séance dans le cycle : faite, prochaine, programmée.
function schoolSessionState(session, nextSessionId, today) {
  if (session.id === nextSessionId) return 'next';
  if (session.date < today) return 'done';
  return 'planned';
}

function conventionBadge(school) {
  const today = todayISO();
  const expired =
    school.conventionStatus === 'expiree' ||
    (school.conventionStatus === 'signee' &&
      school.conventionValidUntil &&
      school.conventionValidUntil < today);

  if (expired) return { label: 'Convention expirée', tone: 'red' };
  if (school.conventionStatus === 'signee')
    return { label: 'Convention signée', tone: 'ok' };
  if (school.conventionStatus === 'envoyee')
    return { label: 'Convention à signer', tone: 'warn' };
  return { label: 'Pas de convention', tone: 'muted' };
}

function conventionAlert(school) {
  const badge = conventionBadge(school);
  if (badge.tone === 'red') {
    return `Convention ${school.name} expirée : à renouveler`;
  }
  if (school.conventionStatus === 'envoyee') {
    return school.conventionSentOn
      ? `Convention ${school.name} envoyée le ${formatDateFR(
          school.conventionSentOn
        )}, pas encore revenue signée`
      : `Convention ${school.name} envoyée, pas encore revenue signée`;
  }
  if (school.conventionStatus === 'aucune') {
    return `Convention ${school.name} pas encore envoyée`;
  }
  return null;
}

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

function plural(n, word, pluralWord) {
  return `${n} ${n > 1 ? pluralWord || `${word}s` : word}`;
}

const MONTHS_SHORT_FR = [
  'janv.', 'févr.', 'mars', 'avril', 'mai', 'juin',
  'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.',
];

function formatDateMonthFR(iso) {
  if (!iso) return '';
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT_FR[m - 1]}`;
}

const CONVENTION_STATUSES = [
  { id: 'aucune', label: 'Pas encore envoyée' },
  { id: 'envoyee', label: 'Envoyée, en attente de signature' },
  { id: 'signee', label: 'Signée' },
  { id: 'expiree', label: 'Expirée, à renouveler' },
];

const SCHOOL_DOC_KINDS = [
  { id: 'convention', label: 'Convention' },
  { id: 'projet', label: 'Projet pédagogique' },
  { id: 'planning', label: 'Planning' },
  { id: 'eleves', label: 'Liste élèves' },
  { id: 'autorisation', label: 'Autorisation' },
  { id: 'assurance', label: 'Assurance' },
  { id: 'bilan', label: 'Bilan' },
  { id: 'autre', label: 'Autre' },
];

const SCHOOL_DOC_DIRECTIONS = [
  { id: 'envoye', label: "Envoyé à l'école" },
  { id: 'recu', label: "Reçu de l'école" },
  { id: 'interne', label: 'Interne au club' },
];

function ScolaireModalShell({ title, onCancel, children, footer, wide }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        style={wide ? { maxWidth: 560 } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
          aria-label="Fermer"
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">{title}</h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {children}
        </div>

        <div className="flex justify-end gap-2 mt-5">{footer}</div>
      </div>
    </div>
  );
}

function ScolaireFormError({ error }) {
  if (!error) return null;

  return (
    <p className="text-xs" style={{ color: 'var(--red)' }}>
      {error}
    </p>
  );
}

function SchoolFormModal({ initial, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [kind, setKind] = useState(initial?.kind || '');
  const [address, setAddress] = useState(initial?.address || '');
  const [contacts, setContacts] = useState(initial?.contacts || '');
  const [conventionStatus, setConventionStatus] = useState(
    initial?.conventionStatus || 'aucune'
  );
  const [conventionSentOn, setConventionSentOn] = useState(
    initial?.conventionSentOn || ''
  );
  const [conventionSignedOn, setConventionSignedOn] = useState(
    initial?.conventionSignedOn || ''
  );
  const [conventionValidUntil, setConventionValidUntil] = useState(
    initial?.conventionValidUntil || ''
  );
  const [error, setError] = useState('');

  function submit() {
    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }

    onSubmit({
      name: name.trim(),
      kind: kind.trim(),
      address: address.trim(),
      contacts: contacts.trim(),
      conventionStatus,
      conventionSentOn: conventionSentOn || null,
      conventionSignedOn: conventionSignedOn || null,
      conventionValidUntil: conventionValidUntil || null,
    });
  }

  return (
    <ScolaireModalShell
      wide
      title={initial ? "Modifier l'école" : 'Nouvelle école'}
      onCancel={onCancel}
      footer={
        <>
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button className="btn-primary" onClick={submit}>
            {initial ? 'Enregistrer' : 'Créer'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>Nom de l'école</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            placeholder="Ex. École Jean Jaurès"
          />
        </div>
        <div>
          <label>Type</label>
          <input
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            placeholder="Ex. École élémentaire"
            list="scolaire-school-kinds"
          />
          <datalist id="scolaire-school-kinds">
            <option value="École maternelle" />
            <option value="École élémentaire" />
            <option value="École primaire" />
            <option value="Collège" />
            <option value="Lycée" />
          </datalist>
        </div>
      </div>

      <div>
        <label>Adresse</label>
        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Rue, ville"
        />
      </div>

      <div>
        <label>Contacts</label>
        <textarea
          value={contacts}
          onChange={(e) => setContacts(e.target.value)}
          rows={3}
          placeholder={'Une ligne par contact, ex. :\nMme Martin, directrice · 03 81 00 00 00 · ecole@exemple.fr'}
        />
      </div>

      <div className="scolaire-form-group">
        <p className="scolaire-form-group-title">Convention</p>

        <div>
          <label>Où en est la convention ?</label>
          <select
            value={conventionStatus}
            onChange={(e) => setConventionStatus(e.target.value)}
          >
            {CONVENTION_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-3">
          <div>
            <label>Envoyée le</label>
            <input
              type="date"
              value={conventionSentOn}
              onChange={(e) => setConventionSentOn(e.target.value)}
            />
          </div>
          <div>
            <label>Signée le</label>
            <input
              type="date"
              value={conventionSignedOn}
              onChange={(e) => setConventionSignedOn(e.target.value)}
            />
          </div>
          <div>
            <label>Valable jusqu'au</label>
            <input
              type="date"
              value={conventionValidUntil}
              onChange={(e) => setConventionValidUntil(e.target.value)}
            />
          </div>
        </div>

        <p className="text-xs mt-2" style={{ color: 'var(--ink-light)' }}>
          Le PDF de la convention s'ajoute ensuite dans les documents de
          l'école.
        </p>
      </div>

      <ScolaireFormError error={error} />
    </ScolaireModalShell>
  );
}

function ClassFormModal({ initial, onSubmit, onCancel }) {
  const [name, setName] = useState(initial?.name || '');
  const [headcount, setHeadcount] = useState(
    initial?.headcount != null ? String(initial.headcount) : ''
  );
  const [dayOfWeek, setDayOfWeek] = useState(initial?.dayOfWeek || '');
  const [time, setTime] = useState(initial?.time || '');
  const [duration, setDuration] = useState(
    initial?.durationMinutes ? String(initial.durationMinutes) : ''
  );
  const [teacher, setTeacher] = useState(initial?.teacher || '');
  const [location, setLocation] = useState(initial?.location || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [error, setError] = useState('');

  function submit() {
    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }

    onSubmit({
      name: name.trim(),
      headcount: headcount ? parseInt(headcount, 10) : null,
      dayOfWeek,
      time,
      durationMinutes: duration ? parseInt(duration, 10) : null,
      teacher: teacher.trim(),
      location: location.trim(),
      notes: notes.trim(),
    });
  }

  return (
    <ScolaireModalShell
      wide
      title={initial ? 'Modifier la classe' : 'Nouvelle classe'}
      onCancel={onCancel}
      footer={
        <>
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button className="btn-primary" onClick={submit}>
            {initial ? 'Enregistrer' : 'Ajouter'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>Nom de la classe</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            placeholder="Ex. CE2 A"
          />
        </div>
        <div>
          <label>Effectif</label>
          <input
            type="number"
            min="0"
            value={headcount}
            onChange={(e) => setHeadcount(e.target.value)}
            placeholder="Ex. 24"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label>Jour</label>
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(e.target.value)}
          >
            <option value="">—</option>
            {DAYS_FULL_FR.map((d) => (
              <option key={d} value={d}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Heure</label>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
        <div>
          <label>Durée</label>
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          >
            <option value="">—</option>
            <option value="45">45 min</option>
            <option value="60">1h00</option>
            <option value="75">1h15</option>
            <option value="90">1h30</option>
            <option value="120">2h00</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>Enseignant·e</label>
          <input
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            placeholder="Ex. M. Durand"
          />
        </div>
        <div>
          <label>Lieu des séances</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ex. Stade municipal"
          />
        </div>
      </div>

      <div>
        <label>À savoir sur la classe</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="PAI, dispenses, élèves à suivre…"
        />
      </div>

      <ScolaireFormError error={error} />
    </ScolaireModalShell>
  );
}

function SessionFormModal({ initial, defaultTime, onSubmit, onCancel }) {
  const [date, setDate] = useState(initial?.date || todayISO());
  const [time, setTime] = useState(initial?.time || defaultTime || '');
  const [title, setTitle] = useState(initial?.title || '');
  const [objective, setObjective] = useState(initial?.objective || '');
  const [coach, setCoach] = useState(initial?.coach || '');
  const [error, setError] = useState('');

  function submit() {
    if (!date) {
      setError('La date est obligatoire.');
      return;
    }

    onSubmit({
      date,
      time,
      title: title.trim(),
      objective: objective.trim(),
      coach: coach.trim(),
    });
  }

  return (
    <ScolaireModalShell
      title={initial ? 'Modifier la séance' : 'Nouvelle séance'}
      onCancel={onCancel}
      footer={
        <>
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button className="btn-primary" onClick={submit}>
            {initial ? 'Enregistrer' : 'Ajouter'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            autoFocus
          />
        </div>
        <div>
          <label>Heure</label>
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
          />
        </div>
      </div>

      <div>
        <label>Thème de la séance</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. Passer vers l'arrière en avançant"
        />
      </div>

      <div>
        <label>Objectif</label>
        <textarea
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          rows={2}
          placeholder="Ce que les élèves doivent savoir faire à la fin"
        />
      </div>

      <div>
        <label>Encadrant</label>
        <input
          value={coach}
          onChange={(e) => setCoach(e.target.value)}
          placeholder="Ex. Paul"
        />
      </div>

      <ScolaireFormError error={error} />
    </ScolaireModalShell>
  );
}

function AutoScheduleOfferModal({
  remaining,
  onConfirm,
  onCancel,
}) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Programmer les séances suivantes ?
        </h3>

        <p
          className="text-sm mt-2"
          style={{ color: 'var(--ink-light)' }}
        >
          {remaining} séance
          {remaining > 1 ? 's' : ''} de plus{' '}
          {remaining > 1
            ? 'peuvent être programmées'
            : 'peut être programmée'}{' '}
          automatiquement, une par semaine le même
          jour, en évitant les jours fériés et les
          vacances scolaires. Si une date tombe en
          conflit avec une autre classe, elle sera
          quand même programmée mais affichée en
          rouge avec la raison.
        </p>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Non merci
          </button>

          <button className="btn-primary" onClick={onConfirm}>
            Programmer
          </button>
        </div>
      </div>
    </div>
  );
}

function ExerciseFormModal({ initial, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [duration, setDuration] = useState(
    initial?.durationMinutes ? String(initial.durationMinutes) : ''
  );
  const [objective, setObjective] = useState(initial?.objective || '');
  const [content, setContent] = useState(initial?.content || '');
  const [material, setMaterial] = useState(initial?.material || '');
  const [variant, setVariant] = useState(initial?.variant || '');
  const [error, setError] = useState('');

  function submit() {
    if (!title.trim()) {
      setError('Le titre est obligatoire.');
      return;
    }

    const minutes = duration ? parseInt(duration, 10) : null;

    onSubmit({
      title: title.trim(),
      durationMinutes: minutes && minutes > 0 ? minutes : null,
      objective: objective.trim(),
      content: content.trim(),
      material: material.trim(),
      variant: variant.trim(),
    });
  }

  return (
    <ScolaireModalShell
      wide
      title={initial ? "Modifier l'exercice" : 'Nouvel exercice'}
      onCancel={onCancel}
      footer={
        <>
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button className="btn-primary" onClick={submit}>
            {initial ? 'Enregistrer' : 'Ajouter'}
          </button>
        </>
      }
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0,1fr) 110px',
          gap: 12,
        }}
      >
        <div>
          <label>Titre</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            placeholder="Ex. La queue du renard"
          />
        </div>
        <div>
          <label>Durée (min)</label>
          <input
            type="number"
            min="1"
            step="5"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="10"
          />
        </div>
      </div>

      <div>
        <label>Objectif</label>
        <input
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          placeholder="Ex. esquiver, protéger son foulard"
        />
      </div>

      <div>
        <label>Organisation et consignes</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={4}
          placeholder="Terrain, groupes, déroulement, règles…"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>Matériel</label>
          <textarea
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            rows={2}
            placeholder="Ex. 26 foulards, 4 plots"
          />
        </div>
        <div>
          <label>Variante</label>
          <textarea
            value={variant}
            onChange={(e) => setVariant(e.target.value)}
            rows={2}
            placeholder="Pour rendre plus facile ou plus dur"
          />
        </div>
      </div>

      <ScolaireFormError error={error} />
    </ScolaireModalShell>
  );
}

function SchoolDocumentFormModal({
  classes,
  defaultClassId,
  defaultKind,
  onSubmit,
  onCancel,
}) {
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState(defaultKind || 'autre');
  const [direction, setDirection] = useState(
    defaultKind === 'convention' ? 'recu' : 'envoye'
  );
  const [docDate, setDocDate] = useState(todayISO());
  const [classId, setClassId] = useState(defaultClassId || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (!file) {
      setError('Choisis un fichier.');
      return;
    }

    setSaving(true);
    const ok = await onSubmit({
      file,
      name: name.trim() || file.name,
      kind,
      direction,
      docDate: docDate || null,
      classId: classId || null,
    });
    if (ok === false) setSaving(false);
  }

  return (
    <ScolaireModalShell
      wide
      title="Ajouter un document"
      onCancel={onCancel}
      footer={
        <>
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button className="btn-primary" onClick={submit} disabled={saving}>
            {saving ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Upload size={14} />
            )}
            Ajouter
          </button>
        </>
      }
    >
      <div>
        <label>Fichier</label>
        <input
          type="file"
          onChange={(e) => {
            const f = e.target.files?.[0] || null;
            setFile(f);
            if (f && !name) setName(f.name);
          }}
        />
      </div>

      <div>
        <label>Nom affiché</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. Convention 2026-2027"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>Type</label>
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {SCHOOL_DOC_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>Échange</label>
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
          >
            {SCHOOL_DOC_DIRECTIONS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label>Date</label>
          <input
            type="date"
            value={docDate}
            onChange={(e) => setDocDate(e.target.value)}
          />
        </div>
        <div>
          <label>Concerne</label>
          <select value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Toute l'école</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ScolaireFormError error={error} />
    </ScolaireModalShell>
  );
}

// Bilan d'une séance : texte libre enregistré quand on quitte le champ.
function ScolaireReviewEditor({ value, canEdit, onSave }) {
  const [draft, setDraft] = useState(value || '');
  const [status, setStatus] = useState('');

  useEffect(() => {
    setDraft(value || '');
    setStatus('');
  }, [value]);

  async function save() {
    if ((draft || '') === (value || '')) return;
    setStatus('Enregistrement…');
    const ok = await onSave(draft.trim());
    setStatus(ok === false ? "Pas enregistré" : 'Enregistré');
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="scolaire-label">Bilan après la séance</p>
        {status && (
          <span className="text-xs" style={{ color: 'var(--ink-light)' }}>
            {status}
          </span>
        )}
      </div>
      <textarea
        className="mt-2"
        value={draft}
        disabled={!canEdit}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        rows={3}
        placeholder="Ce qui a marché, élèves à suivre, à reprendre la prochaine fois…"
      />
    </div>
  );
}

function CategoryFormModal({
  initial,
  onSubmit,
  onCancel,
}) {
  const [name, setName] = useState(
    initial?.name || ''
  );

  const [error, setError] = useState('');

  function submit() {
    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }

    onSubmit(name.trim());
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {initial
            ? 'Renommer la catégorie'
            : 'Nouvelle catégorie'}
        </h3>

        <div className="mt-4">
          <label>Nom de la catégorie</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            placeholder="Ex. U10"
            onKeyDown={(e) =>
              e.key === 'Enter' && submit()
            }
          />

          {error && (
            <p
              className="text-xs mt-1"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            {initial ? 'Renommer' : 'Créer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EdrSessionFormModal({
  initial,
  onSubmit,
  onCancel,
}) {
  const [date, setDate] = useState(
    initial?.date || todayISO()
  );

  const [time, setTime] = useState(
    initial?.time || ''
  );

  const [error, setError] = useState('');

  function submit() {
    if (!date) {
      setError('La date est obligatoire.');
      return;
    }

    onSubmit({ date, time });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {initial
            ? 'Modifier la séance'
            : 'Nouvelle séance'}
        </h3>

        <div
          className="mt-4 grid grid-cols-2 gap-3"
        >
          <div>
            <label>Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) =>
                setDate(e.target.value)
              }
              autoFocus
            />
          </div>

          <div>
            <label>Heure</label>
            <input
              type="time"
              value={time}
              onChange={(e) =>
                setTime(e.target.value)
              }
            />
          </div>
        </div>

        {error && (
          <p
            className="text-xs mt-1"
            style={{ color: 'var(--red)' }}
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            {initial ? 'Enregistrer' : 'Ajouter'}
          </button>
        </div>
      </div>
    </div>
  );
}

function EdrExerciseFormModal({
  initial,
  onSubmit,
  onCancel,
}) {
  const [title, setTitle] = useState(
    initial?.title || ''
  );

  const [content, setContent] = useState(
    initial?.content || ''
  );

  const [error, setError] = useState('');

  function submit() {
    if (!title.trim()) {
      setError('Le titre est obligatoire.');
      return;
    }

    onSubmit({
      title: title.trim(),
      content: content.trim(),
    });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {initial
            ? "Modifier l'exercice"
            : 'Nouvel exercice'}
        </h3>

        <div
          className="mt-4"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <label>Titre</label>
            <input
              value={title}
              onChange={(e) =>
                setTitle(e.target.value)
              }
              autoFocus
              placeholder="Ex. Jeu à touchers"
              onKeyDown={(e) =>
                e.key === 'Enter' && submit()
              }
            />
          </div>

          <div>
            <label>Contenu</label>
            <textarea
              value={content}
              onChange={(e) =>
                setContent(e.target.value)
              }
              rows={5}
              placeholder="Consignes, organisation, matériel…"
            />
          </div>

          {error && (
            <p
              className="text-xs"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            {initial ? 'Enregistrer' : 'Ajouter'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DocumentUploadModal({
  folders,
  projects,
  tasks,
  initialFolderId,
  initialProjectId,
  initialTaskId,
  onSubmit,
  onCancel,
}) {
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [folderId, setFolderId] = useState(
    initialFolderId || null
  );
  const [projectId, setProjectId] = useState(
    initialProjectId || null
  );
  const [taskId, setTaskId] = useState(
    initialTaskId || null
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e) {
    const selected = e.target.files?.[0];

    if (!selected) return;

    if (selected.size > MAX_DOCUMENT_SIZE) {
      setError('Le fichier dépasse 50 Mo.');
      return;
    }

    setError('');
    setFile(selected);

    if (!name) {
      setName(selected.name);
    }
  }

  async function submit() {
    if (!file) {
      setError('Choisis un fichier.');
      return;
    }

    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }

    setBusy(true);

    await onSubmit({
      file,
      name: name.trim(),
      folderId,
      projectId,
      taskId,
    });

    setBusy(false);
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Ajouter un document
        </h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div>
            <label>Fichier (50 Mo max)</label>
            <input
              type="file"
              onChange={handleFileChange}
            />
          </div>

          <div>
            <label>Nom affiché</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Règlement intérieur"
            />
          </div>

          <DocumentPlacementFields
            folders={folders}
            projects={projects}
            tasks={tasks}
            folderId={folderId}
            setFolderId={setFolderId}
            projectId={projectId}
            setProjectId={setProjectId}
            taskId={taskId}
            setTaskId={setTaskId}
          />

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button
            className="btn-primary"
            onClick={submit}
            disabled={busy}
          >
            {busy ? 'Envoi…' : 'Ajouter'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DocumentReclassifyModal({
  document,
  folders,
  projects,
  tasks,
  onSubmit,
  onCancel,
}) {
  const [folderId, setFolderId] = useState(
    document.folderId
  );
  const [projectId, setProjectId] = useState(
    document.projectId
  );
  const [taskId, setTaskId] = useState(
    document.taskId
  );

  function submit() {
    onSubmit(document.id, {
      folderId,
      projectId,
      taskId,
    });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Ranger "{document.name}"
        </h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <DocumentPlacementFields
            folders={folders}
            projects={projects}
            tasks={tasks}
            folderId={folderId}
            setFolderId={setFolderId}
            projectId={projectId}
            setProjectId={setProjectId}
            taskId={taskId}
            setTaskId={setTaskId}
          />
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

function DocumentRow({
  doc,
  folders,
  projects,
  getDocumentUrl,
  onReclassify,
  onDelete,
  compact,
}) {
  const folder = folders.find(
    (f) => f.id === doc.folderId
  );

  const project = projects.find(
    (p) => p.id === doc.projectId
  );

  const extension = (
    doc.name.split('.').pop() || ''
  ).toUpperCase();

  return (
    <div
      className="flex items-center gap-3 py-2"
      style={{ borderBottom: '1px solid var(--line)' }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: 8,
          background: 'var(--chalk)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <FileText size={16} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">
          {doc.name}
        </p>

        <div className="flex items-center gap-2 flex-wrap mt-1">
          <span
            className="text-xs"
            style={{ color: 'var(--ink-light)' }}
          >
            {extension} · {formatBytes(doc.size)}
          </span>

          {!compact && folder && (
            <span
              className="pill"
              style={{
                background: 'var(--chalk)',
                color: 'var(--ink-light)',
              }}
            >
              <Folder size={10} />
              {folder.name}
            </span>
          )}

          {!compact && project && (
            <span
              className="pill"
              style={{
                background: 'var(--chalk)',
                color: 'var(--ink-light)',
              }}
            >
              {project.name}
            </span>
          )}
        </div>
      </div>

      <a
        className="icon-btn"
        href={getDocumentUrl(doc)}
        target="_blank"
        rel="noreferrer"
      >
        <ExternalLink size={14} />
      </a>

      {onReclassify && (
        <button
          className="icon-btn"
          onClick={() => onReclassify(doc)}
        >
          <Pencil size={14} />
        </button>
      )}

      {onDelete && (
        <button
          className="icon-btn"
          onClick={() => onDelete(doc)}
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}

function TransactionRow({
  transaction,
  projects,
  tasks,
  documents,
  getDocumentUrl,
  onEdit,
  onDelete,
}) {
  const project = projects.find(
    (p) => p.id === transaction.projectId
  );

  const task = tasks.find(
    (t) => t.id === transaction.taskId
  );

  const doc = documents.find(
    (d) => d.id === transaction.documentId
  );

  const isIn = transaction.type === 'in';

  return (
    <div
      className="flex items-center gap-3 py-2"
      style={{ borderBottom: '1px solid var(--line)' }}
    >
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: 8,
          background: isIn
            ? '#E3EEE8'
            : 'var(--red-tint)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {isIn ? (
          <TrendingUp size={16} color="#2D6A4F" />
        ) : (
          <TrendingDown
            size={16}
            color="var(--red)"
          />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">
          {transaction.reason}
        </p>

        <div className="flex items-center gap-2 flex-wrap mt-1">
          <span
            className="text-xs"
            style={{ color: 'var(--ink-light)' }}
          >
            {formatDateFR(
              transaction.createdAt.slice(0, 10)
            )}
          </span>

          {project && (
            <span
              className="pill"
              style={{
                background: 'var(--chalk)',
                color: 'var(--ink-light)',
              }}
            >
              {project.name}
            </span>
          )}

          {task && (
            <span
              className="pill"
              style={{
                background: 'var(--chalk)',
                color: 'var(--ink-light)',
              }}
            >
              {task.title}
            </span>
          )}

          {doc && (
            <a
              href={getDocumentUrl(doc)}
              target="_blank"
              rel="noreferrer"
              className="text-xs flex items-center gap-1"
              style={{ color: 'var(--ink-light)' }}
            >
              <Receipt size={11} />
              Justificatif
            </a>
          )}
        </div>
      </div>

      <span
        className="score"
        style={{
          fontSize: 16,
          color: isIn
            ? '#2D6A4F'
            : 'var(--red)',
        }}
      >
        {isIn ? '+' : '-'}
        {formatCurrency(transaction.amount)}
      </span>

      <button
        className="icon-btn"
        onClick={() => onEdit(transaction)}
      >
        <Pencil size={14} />
      </button>

      <button
        className="icon-btn"
        onClick={() => onDelete(transaction)}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

// Grille des droits d'un éducateur : sections × (voir, créer,
// modifier, supprimer). Cocher créer / modifier / supprimer coche
// aussi « voir » ; décocher « voir » retire tout le reste.
function PermissionsGrid({ value, onChange }) {
  function toggle(section, action) {
    const current = value[section] || {};
    const next = { ...current, [action]: !current[action] };

    if (action === 'view' && !next.view) {
      next.create = false;
      next.edit = false;
      next.delete = false;
    }

    if (action !== 'view' && next[action]) {
      next.view = true;
    }

    onChange({ ...value, [section]: next });
  }

  return (
    <div style={{ overflowX: 'auto' }}>
      <table
        className="text-sm"
        style={{ width: '100%', borderCollapse: 'collapse' }}
      >
        <thead>
          <tr>
            <th style={{ textAlign: 'left', padding: '6px 4px' }}>
              Section
            </th>
            {PERMISSION_ACTIONS.map((a) => (
              <th
                key={a.id}
                className="text-xs"
                style={{ padding: '6px 4px', fontWeight: 600 }}
              >
                {a.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERMISSION_SECTIONS.map((section) => (
            <tr
              key={section.id}
              style={{ borderTop: '1px solid var(--line)' }}
            >
              <td style={{ padding: '6px 4px' }}>{section.label}</td>
              {PERMISSION_ACTIONS.map((a) => (
                <td
                  key={a.id}
                  style={{ textAlign: 'center', padding: '6px 4px' }}
                >
                  <input
                    type="checkbox"
                    aria-label={`${section.label} : ${a.label}`}
                    checked={value[section.id]?.[a.id] === true}
                    onChange={() => toggle(section.id, a.id)}
                    style={{ width: 18, height: 18 }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {value.evaluations?.create && (
        <p
          className="text-xs mt-2"
          style={{ color: 'var(--ink-light)' }}
        >
          Évaluations : ce que crée un éducateur est enregistré comme
          un avis. Il ne voit que ses propres avis, et c'est un admin
          qui compose et valide l'avis global.
        </p>
      )}
    </div>
  );
}

function PermissionsModal({ user, onSave, onCancel }) {
  const [value, setValue] = useState(user.permissions || {});
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const ok = await onSave(value);
    setBusy(false);
    if (ok) onCancel();
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        style={{ maxWidth: 560 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Droits de {user.displayName}
        </h3>

        <p className="text-sm mt-1 mb-3" style={{ color: 'var(--ink-light)' }}>
          L'éducateur ne voit dans le menu que les sections cochées.
        </p>

        <PermissionsGrid value={value} onChange={setValue} />

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={save} disabled={busy}>
            {busy ? 'Enregistrement…' : 'Enregistrer les droits'}
          </button>
        </div>
      </div>
    </div>
  );
}

function UserFormModal({ existingUsernames, onCreate, onCancel }) {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('membre');
  const [permissions, setPermissions] = useState({});
  const [password, setPassword] = useState(() => generatePassword());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  async function copyPassword(value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // presse-papier indisponible : rien à faire
    }
  }

  async function submit() {
    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      setError("L'identifiant est obligatoire.");
      return;
    }

    if (
      existingUsernames.some(
        (u) => u.toLowerCase() === trimmedUsername.toLowerCase()
      )
    ) {
      setError('Cet identifiant existe déjà.');
      return;
    }

    setBusy(true);
    setError('');

    const ok = await onCreate({
      username: trimmedUsername,
      displayName: displayName.trim() || trimmedUsername,
      password,
      role,
      permissions: role === 'educateur' ? permissions : {},
    });

    setBusy(false);

    if (ok) {
      setCreated({ username: trimmedUsername, password });
    } else {
      setError('La création du compte a échoué.');
    }
  }

  if (created) {
    return (
      <div className="modal-overlay" onClick={onCancel}>
        <div className="modal-card" onClick={(e) => e.stopPropagation()}>
          <h3 className="font-display text-lg">Membre créé</h3>

          <p className="text-sm mt-2" style={{ color: 'var(--ink-light)' }}>
            Transmets ces identifiants à {created.username}. Le mot de passe
            ne sera plus affiché ensuite.
          </p>

          <div
            className="mt-4"
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div>
              <label>Identifiant</label>
              <input value={created.username} readOnly />
            </div>

            <div>
              <label>Mot de passe</label>
              <div className="flex gap-2">
                <input
                  value={created.password}
                  readOnly
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => copyPassword(created.password)}
                >
                  <Copy size={14} />
                </button>
              </div>
              {copied && (
                <p className="text-xs mt-1" style={{ color: 'var(--pitch)' }}>
                  Copié !
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end mt-5">
            <button className="btn-primary" onClick={onCancel}>
              Terminé
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        style={role === 'educateur' ? { maxWidth: 560 } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">Nouveau membre</h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div>
            <label>Identifiant</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              placeholder="Ex. julie"
            />
          </div>

          <div>
            <label>Nom affiché</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ex. Julie"
            />
          </div>

          <div>
            <label>Rôle</label>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="membre">Membre (accès à tout sauf l'administration)</option>
              <option value="educateur">Éducateur (accès limité)</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {role === 'educateur' && (
            <div>
              <label>Droits par section</label>
              <PermissionsGrid
                value={permissions}
                onChange={setPermissions}
              />
            </div>
          )}

          <div>
            <label>Mot de passe généré</label>
            <div className="flex gap-2">
              <input value={password} readOnly style={{ flex: 1 }} />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPassword(generatePassword())}
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit} disabled={busy}>
            {busy ? 'Création…' : 'Créer le membre'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ResetPasswordModal({ user, onConfirm, onCancel }) {
  const [password, setPassword] = useState(() => generatePassword());
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // presse-papier indisponible : rien à faire
    }
  }

  async function confirm() {
    setBusy(true);
    await onConfirm(password);
    setBusy(false);
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          Réinitialiser le mot de passe
        </h3>

        <p className="text-sm mt-2" style={{ color: 'var(--ink-light)' }}>
          Nouveau mot de passe pour {user.displayName}. Transmets-le avant de
          fermer cette fenêtre.
        </p>

        <div className="mt-4">
          <label>Mot de passe</label>
          <div className="flex gap-2">
            <input value={password} readOnly style={{ flex: 1 }} />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setPassword(generatePassword())}
            >
              <RefreshCw size={14} />
            </button>
            <button type="button" className="icon-btn" onClick={copyPassword}>
              <Copy size={14} />
            </button>
          </div>
          {copied && (
            <p className="text-xs mt-1" style={{ color: 'var(--pitch)' }}>
              Copié !
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={confirm} disabled={busy}>
            {busy ? 'Application…' : 'Confirmer la réinitialisation'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   AUTH
========================================================= */

function BootstrapAdminForm({
  onCreate,
  busy,
}) {
  const [username, setUsername] =
    useState('');

  const [displayName, setDisplayName] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [confirm, setConfirm] =
    useState('');

  const [error, setError] =
    useState('');

  function submit() {
    if (!username.trim()) {
      setError('Choisis un identifiant.');
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(
        `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`
      );
      return;
    }

    if (password !== confirm) {
      setError(
        'Les deux mots de passe ne correspondent pas.'
      );
      return;
    }

    onCreate({
      username: username.trim(),
      displayName:
        displayName.trim() ||
        username.trim(),
      password,
    });
  }

  return (
    <div
      className="flex items-center justify-center"
      style={{ width: '100%' }}
    >
      <div
        className="modal-card"
        style={{
          maxWidth: 380,
          width: '100%',
        }}
      >
        <h2 className="font-display text-xl">
          Bienvenue dans Mêlée
        </h2>

        <p
          className="text-sm mt-1"
          style={{ color: 'var(--ink-light)' }}
        >
          Crée le compte administrateur pour
          démarrer l'espace de ton équipe.
        </p>

        <div
          className="mt-4"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <label>Identifiant</label>

            <input
              value={username}
              onChange={(e) =>
                setUsername(e.target.value)
              }
              autoFocus
              placeholder="Ex. paul"
            />
          </div>

          <div>
            <label>Nom affiché</label>

            <input
              value={displayName}
              onChange={(e) =>
                setDisplayName(e.target.value)
              }
              placeholder="Ex. Paul"
            />
          </div>

          <div>
            <label>Mot de passe</label>

            <PasswordField
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
            />
          </div>

          <div>
            <label>Confirmer</label>

            <PasswordField
              value={confirm}
              onChange={(e) =>
                setConfirm(e.target.value)
              }
              onKeyDown={(e) =>
                e.key === 'Enter' && submit()
              }
            />
          </div>

          {error && (
            <p
              className="text-xs"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <button
          className="btn-primary"
          style={{
            width: '100%',
            marginTop: 18,
          }}
          onClick={submit}
          disabled={busy}
        >
          {busy
            ? 'Création…'
            : 'Créer le compte et démarrer'}
        </button>
      </div>
    </div>
  );
}

function LoginForm({
  onLogin,
  busy,
  error,
}) {
  const [username, setUsername] =
    useState('');

  const [password, setPassword] =
    useState('');

  // Première connexion avec un ancien mot de passe trop court :
  // on demande d'en choisir un nouveau.
  const [askNewPassword, setAskNewPassword] =
    useState(false);

  const [newPassword, setNewPassword] =
    useState('');

  const [localError, setLocalError] =
    useState('');

  async function submit() {
    if (!username.trim() || !password)
      return;

    setLocalError('');

    if (askNewPassword) {
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        setLocalError(
          `Le nouveau mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`
        );
        return;
      }
    }

    const result = await onLogin(
      username.trim(),
      password,
      askNewPassword ? newPassword : ''
    );

    if (result?.needsNewPassword) {
      setAskNewPassword(true);
    }
  }

  return (
    <div
      className="flex items-center justify-center"
      style={{ width: '100%' }}
    >
      <div
        className="modal-card"
        style={{
          maxWidth: 360,
          width: '100%',
        }}
      >
        <h2 className="font-display text-xl">
          Connexion
        </h2>

        <p
          className="text-sm mt-1"
          style={{ color: 'var(--ink-light)' }}
        >
          Entre tes identifiants pour rejoindre
          l'espace de l'équipe.
        </p>

        <div
          className="mt-4"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <label>Identifiant</label>

            <input
              value={username}
              onChange={(e) =>
                setUsername(e.target.value)
              }
              autoFocus
              onKeyDown={(e) =>
                e.key === 'Enter' && submit()
              }
            />
          </div>

          <div>
            <label>Mot de passe</label>

            <PasswordField
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              onKeyDown={(e) =>
                e.key === 'Enter' && submit()
              }
            />
          </div>

          {askNewPassword && (
            <div>
              <p
                className="text-xs"
                style={{
                  color: 'var(--ink-light)',
                  marginBottom: 6,
                }}
              >
                La connexion a été renforcée : ton mot
                de passe actuel est trop court. Choisis-en
                un nouveau d'au moins{' '}
                {MIN_PASSWORD_LENGTH} caractères.
              </p>

              <label>Nouveau mot de passe</label>

              <PasswordField
                value={newPassword}
                onChange={(e) =>
                  setNewPassword(e.target.value)
                }
                onKeyDown={(e) =>
                  e.key === 'Enter' && submit()
                }
              />
            </div>
          )}

          {(localError || error) && (
            <p
              className="text-xs"
              style={{ color: 'var(--red)' }}
            >
              {localError || error}
            </p>
          )}
        </div>

        <button
          className="btn-primary"
          style={{
            width: '100%',
            marginTop: 18,
          }}
          onClick={submit}
          disabled={busy}
        >
          {busy
            ? 'Connexion…'
            : askNewPassword
              ? 'Enregistrer et se connecter'
              : 'Se connecter'}
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   CALENDRIER
========================================================= */

function CalendarView({
  monthDate,
  tasksByDate,
  eventsByDate,
  schoolsByDate,
  getProjectColor,
  getMemberColor,
  getSchoolColor,
  selectedDay,
  onSelectDay,
  onPrevMonth,
  onNextMonth,
}) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  const cells = useMemo(
    () => getMonthMatrix(year, month),
    [year, month]
  );

  const monthLabel = `${MONTHS_FR[month]} ${year}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button
          className="icon-btn"
          onClick={onPrevMonth}
        >
          <ChevronLeft size={16} />
        </button>

        <h2 className="font-display uppercase">
          {monthLabel}
        </h2>

        <button
          className="icon-btn"
          onClick={onNextMonth}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-1">
        {DAYS_FR.map((day) => (
          <div
            key={day}
            className="text-xs font-semibold"
            style={{
              color: 'var(--ink-light)',
            }}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          const dayTasks =
            tasksByDate[cell.iso] || [];

          const dayEvents =
            eventsByDate[cell.iso] || [];

          const daySchoolSessions =
            (schoolsByDate &&
              schoolsByDate[cell.iso]) ||
            [];

          const isToday =
            cell.iso === todayISO();

          const isSelected =
            cell.iso === selectedDay;

          const dayOff = getDayOffInfo(cell.iso);

          return (
            <button
              key={cell.iso}
              className="calendar-cell"
              title={dayOff ? dayOff.label : undefined}
              onClick={() =>
                onSelectDay(cell.iso)
              }
              style={{
                opacity: cell.currentMonth
                  ? 1
                  : 0.35,
                borderColor: isSelected
                  ? 'var(--pitch)'
                  : dayOff?.type === 'ferie'
                  ? 'var(--red)'
                  : 'var(--line)',
                background:
                  dayOff?.type === 'ferie'
                    ? 'rgba(178,58,48,0.35)'
                    : dayOff?.type === 'vacances'
                    ? 'rgba(178,58,48,0.12)'
                    : isToday
                    ? 'var(--pitch-tint)'
                    : 'var(--white)',
              }}
            >
              <span
                className="text-xs font-semibold"
                style={{
                  color: isToday
                    ? 'var(--on-pitch)'
                    : dayOff
                    ? 'var(--red)'
                    : 'var(--ink)',
                  background: isToday
                    ? 'var(--pitch)'
                    : 'transparent',
                  borderRadius: 999,
                  minWidth: 22,
                  padding: '1px 6px',
                  textAlign: 'center',
                }}
              >
                {cell.day}
              </span>

              <div className="flex gap-0.5 flex-wrap justify-center mt-1">
                {dayTasks
                  .slice(0, 3)
                  .map((task) => (
                    <span
                      key={task.id}
                      className="dot"
                      title={task.title}
                      style={{
                        background:
                          getProjectColor(
                            task.projectId
                          ),
                      }}
                    />
                  ))}
              </div>

              {dayEvents.length > 0 && (
                <div className="flex gap-0.5 flex-wrap justify-center mt-0.5">
                  {dayEvents
                    .slice(0, 3)
                    .map((event) => (
                      <span
                        key={event.id}
                        title={
                          event.time
                            ? `${event.title} · ${event.time}`
                            : event.title
                        }
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 2,
                          background:
                            getMemberColor(
                              event.assignee
                            ),
                        }}
                      />
                    ))}
                </div>
              )}

              {daySchoolSessions.length > 0 && (
                <div className="flex gap-1 flex-wrap justify-center mt-0.5">
                  {daySchoolSessions
                    .slice(0, 3)
                    .map((s) => (
                      <span
                        key={s.id}
                        title={
                          s.time
                            ? `${s.schoolName} · ${s.className} · ${s.time}`
                            : `${s.schoolName} · ${s.className}`
                        }
                        style={{
                          width: 5,
                          height: 5,
                          transform:
                            'rotate(45deg)',
                          background: getSchoolColor
                            ? getSchoolColor(
                                s.schoolId
                              )
                            : 'var(--tan)',
                        }}
                      />
                    ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MemberLegend({
  users,
  getMemberColor,
  filterMember,
  onSelect,
}) {
  if (!users.length) return null;

  return (
    <div className="flex flex-wrap gap-2 mb-3">
      {filterMember && (
        <button
          type="button"
          className="pill"
          style={{
            background: 'var(--ink)',
            color: 'var(--white)',
            border: 'none',
            cursor: 'pointer',
          }}
          onClick={() => onSelect(null)}
        >
          Tous
        </button>
      )}

      {users.map((user) => {
        const active =
          filterMember === user.displayName;

        return (
          <button
            type="button"
            key={user.username}
            className="pill"
            style={{
              background: active
                ? getMemberColor(user.displayName)
                : 'var(--chalk)',
              color: active
                ? '#FFFFFF'
                : 'var(--ink)',
              border: 'none',
              cursor: 'pointer',
            }}
            onClick={() =>
              onSelect(
                active ? null : user.displayName
              )
            }
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: active
                  ? 'var(--white)'
                  : getMemberColor(user.displayName),
                display: 'inline-block',
              }}
            />
            {user.displayName}
          </button>
        );
      })}
    </div>
  );
}

function WeekView({
  weekAnchor,
  tasksByDate,
  eventsByDate,
  schoolsByDate,
  getProjectColor,
  getMemberColor,
  getSchoolColor,
  onPrevWeek,
  onNextWeek,
  onAddEventDay,
  onDeleteEvent,
}) {
  const days = useMemo(
    () => getWeekDays(weekAnchor),
    [weekAnchor]
  );

  const first = days[0].date;
  const last = days[6].date;

  const rangeLabel =
    first.getMonth() === last.getMonth()
      ? `${first.getDate()} - ${last.getDate()} ${
          MONTHS_FR[first.getMonth()]
        } ${first.getFullYear()}`
      : `${first.getDate()} ${
          MONTHS_FR[first.getMonth()]
        } - ${last.getDate()} ${MONTHS_FR[last.getMonth()]} ${last.getFullYear()}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button className="icon-btn" onClick={onPrevWeek}>
          <ChevronLeft size={16} />
        </button>

        <h2 className="font-display uppercase">{rangeLabel}</h2>

        <button className="icon-btn" onClick={onNextWeek}>
          <ChevronRight size={16} />
        </button>
      </div>

      <div
        className="grid grid-cols-7 gap-2"
        style={{ alignItems: 'start' }}
      >
        {days.map((day, i) => {
          const dayTasks = tasksByDate[day.iso] || [];
          const dayEvents = eventsByDate[day.iso] || [];

          const daySchoolSessions =
            (schoolsByDate &&
              schoolsByDate[day.iso]) ||
            [];

          const isToday = day.iso === todayISO();

          const dayOff = getDayOffInfo(day.iso);

          return (
            <div
              key={day.iso}
              title={dayOff ? dayOff.label : undefined}
              style={{
                border:
                  dayOff?.type === 'ferie'
                    ? '1px solid var(--red)'
                    : '1px solid var(--line)',
                borderRadius: 10,
                padding: 8,
                minHeight: 140,
                background:
                  dayOff?.type === 'ferie'
                    ? 'rgba(178,58,48,0.22)'
                    : dayOff?.type === 'vacances'
                    ? 'rgba(178,58,48,0.10)'
                    : isToday
                    ? 'var(--pitch-tint)'
                    : 'var(--white)',
              }}
            >
              <div className="flex items-center justify-between">
                <p
                  className="text-xs font-semibold"
                  style={{
                    color: dayOff
                      ? 'var(--red)'
                      : 'var(--ink-light)',
                  }}
                >
                  {DAYS_FR[i]} {day.date.getDate()}
                  {dayOff && (
                    <span
                      style={{
                        marginLeft: 5,
                        fontWeight: 400,
                        color: 'var(--red)',
                      }}
                    >
                      · {dayOff.label}
                    </span>
                  )}
                </p>

                <button
                  className="icon-btn"
                  style={{ width: 20, height: 20, borderRadius: 5 }}
                  onClick={() => onAddEventDay(day.iso)}
                >
                  <Plus size={11} />
                </button>
              </div>

              {dayTasks.length > 0 && (
                <div
                  className="mt-2"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  {dayTasks.map((task) => (
                    <div
                      key={task.id}
                      style={{
                        borderLeft: `3px solid ${getProjectColor(
                          task.projectId
                        )}`,
                        background: 'var(--chalk)',
                        borderRadius: 6,
                        padding: '4px 6px',
                      }}
                    >
                      <p
                        className="text-xs font-medium"
                        style={{ color: 'var(--ink)' }}
                      >
                        {task.title}
                      </p>

                      <p
                        className="text-xs"
                        style={{ color: 'var(--ink-light)' }}
                      >
                        {(task.assignees || []).join(
                          ', '
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div
                className="mt-2"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                {dayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      borderLeft: `3px solid ${getMemberColor(
                        ev.assignee
                      )}`,
                      background: 'var(--chalk)',
                      borderRadius: 6,
                      padding: '4px 6px',
                    }}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p
                        className="text-xs font-semibold"
                        style={{
                          color: getMemberColor(ev.assignee),
                        }}
                      >
                        {ev.time || ''}
                      </p>

                      <button
                        className="icon-btn"
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: 4,
                          border: 'none',
                        }}
                        onClick={() => onDeleteEvent(ev.id)}
                      >
                        <X size={9} />
                      </button>
                    </div>

                    <p
                      className="text-xs"
                      style={{ color: 'var(--ink)' }}
                    >
                      {ev.title}
                    </p>

                    <p
                      className="text-xs"
                      style={{ color: 'var(--ink-light)' }}
                    >
                      {ev.assignee}
                    </p>
                  </div>
                ))}
              </div>

              {daySchoolSessions.length > 0 && (
                <div
                  className="mt-2"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  {daySchoolSessions.map((s) => (
                    <div
                      key={s.id}
                      style={{
                        borderLeft: `3px solid ${
                          getSchoolColor
                            ? getSchoolColor(
                                s.schoolId
                              )
                            : 'var(--tan)'
                        }`,
                        background: 'var(--tan-tint)',
                        borderRadius: 6,
                        padding: '4px 6px',
                      }}
                    >
                      <p
                        className="text-xs font-semibold"
                        style={{
                          color: 'var(--tan-text)',
                        }}
                      >
                        {s.time || ''}
                      </p>

                      <p
                        className="text-xs"
                        style={{ color: 'var(--ink)' }}
                      >
                        {s.schoolName}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Notes sur 10. Les évaluations faites avant le passage sur 10 (notées
// sur 5, sans le marqueur _scale) sont converties en doublant les notes.
const EVAL_MAX = 10;
const EVAL_STEPS = Array.from({ length: EVAL_MAX }, (_, i) => i + 1);

function normalizeEvalScores(raw) {
  const scores = { ...(raw || {}) };
  const scale = scores._scale;

  delete scores._scale;

  if (scale === EVAL_MAX) return scores;

  Object.keys(scores).forEach((key) => {
    if (typeof scores[key] === 'number') scores[key] *= 2;
  });

  return scores;
}

const PLAYER_POSITIONS = [
  { id: 'pilier_gauche', num: '1', label: 'Pilier gauche', group: 'Avants' },
  { id: 'talonneur', num: '2', label: 'Talonneur', group: 'Avants' },
  { id: 'pilier_droit', num: '3', label: 'Pilier droit', group: 'Avants' },
  { id: 'deuxieme_ligne', num: '4-5', label: '2e ligne', group: 'Avants' },
  { id: 'troisieme_ligne_aile', num: '6-7', label: '3e ligne aile', group: 'Avants' },
  { id: 'troisieme_ligne_centre', num: '8', label: '3e ligne centre', group: 'Avants' },
  { id: 'demi_melee', num: '9', label: 'Demi de mêlée', group: 'Trois-quarts' },
  { id: 'demi_ouverture', num: '10', label: "Demi d'ouverture", group: 'Trois-quarts' },
  { id: 'centre', num: '12-13', label: 'Centre', group: 'Trois-quarts' },
  { id: 'ailier', num: '11-14', label: 'Ailier', group: 'Trois-quarts' },
  { id: 'arriere', num: '15', label: 'Arrière', group: 'Trois-quarts' },
  // Écoles de rugby (M6 à M12) : seulement avant ou arrière.
  { id: 'jeune_avant', num: '', label: 'Avant', group: 'Jeunes' },
  { id: 'jeune_arriere', num: '', label: 'Arrière', group: 'Jeunes' },
];

const POSITION_GROUPS = ['Avants', 'Trois-quarts'];

// Catégories où l'on choisit seulement « avant » ou « arrière ».
const SIMPLE_POSITION_CATEGORIES = ['U6', 'U8', 'U10', 'U12'];

function usesSimplePositions(category) {
  return SIMPLE_POSITION_CATEGORIES.includes(category);
}

function allowedPositionIds(category) {
  return PLAYER_POSITIONS.filter((p) =>
    usesSimplePositions(category)
      ? p.group === 'Jeunes'
      : p.group !== 'Jeunes'
  ).map((p) => p.id);
}

const RADAR_LABELS = {
  physique: 'Physique',
  valeurs: 'Valeurs',
  poste: 'Poste',
};

const THEME_SHORT_LABELS = {
  passe: 'Passe',
  physique: 'Phys.',
  defense: 'Déf.',
  posture: 'Post.',
  attaque: 'Att.',
  cognitif: 'Cogn.',
  jeu_pied: 'Pied',
  plaquage: 'Plaq.',
  poste: 'Poste',
  valeurs: 'Val.',
};

function getPosition(id) {
  return (
    PLAYER_POSITIONS.find((p) => p.id === id) || {
      id,
      num: '',
      label: id,
      group: '',
    }
  );
}

function sortPositions(ids) {
  const order = PLAYER_POSITIONS.map((p) => p.id);

  return [...(ids || [])].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);

    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
}

// L'âge peut être un nombre (« 12 ») ou du texte libre (« U12 », « 12 ans ½ »).
function formatPlayerAge(age) {
  if (age === null || age === undefined) return '';

  const text = String(age).trim();

  if (!text) return '';

  return /^\d+$/.test(text) ? `${text} ans` : text;
}

function formatMeasure(value, unit) {
  if (value === null || value === undefined || value === '')
    return '';

  return `${String(value).replace('.', ',')} ${unit}`;
}

function playerMeta(player) {
  return [
    player.category,
    formatPlayerAge(player.age),
    formatMeasure(player.heightCm, 'cm'),
    formatMeasure(player.weightKg, 'kg'),
  ]
    .filter(Boolean)
    .join(' · ');
}

function playerInitials(player) {
  return (
    (player.firstName || '').charAt(0) +
    (player.lastName || '').charAt(0)
  ).toUpperCase();
}

function scoreTone(value) {
  if (value >= 8) return 'high';
  if (value >= 6) return 'mid';
  if (value > 0) return 'low';
  return 'none';
}

function PositionChips({ positions, small = false }) {
  const list = sortPositions(positions);

  if (!list.length) return null;

  return (
    <div className="ev-pos-list">
      {list.map((id) => {
        const pos = getPosition(id);

        return (
          <span
            key={id}
            className={`ev-pos-chip${small ? ' small' : ''}`}
          >
            {pos.num && (
              <span className="ev-pos-num">{pos.num}</span>
            )}
            {pos.label}
          </span>
        );
      })}
    </div>
  );
}

function RadarChart({ data, compare = null, size = 300 }) {
  const center = size / 2;
  const maxRadius = size / 2 - 52;
  const levels = 5;
  const angleStep = (2 * Math.PI) / data.length;

  function pointFor(index, value) {
    const angle = -Math.PI / 2 + index * angleStep;
    const r = (value / EVAL_MAX) * maxRadius;

    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  }

  function pathFor(values) {
    return values
      .map((d, i) => pointFor(i, d.value))
      .map((p) => `${p.x},${p.y}`)
      .join(' ');
  }

  const dataPoints = data.map((d, i) =>
    pointFor(i, d.value)
  );

  const gridPolygons = Array.from(
    { length: levels },
    (_, levelIdx) =>
      data
        .map((_, i) =>
          pointFor(i, ((levelIdx + 1) / levels) * EVAL_MAX)
        )
        .map((p) => `${p.x},${p.y}`)
        .join(' ')
  );

  return (
    <svg
      width="100%"
      style={{ maxWidth: size + 80 }}
      viewBox={`-40 0 ${size + 80} ${size}`}
      role="img"
      aria-label="Profil du joueur par thème"
    >
      <defs>
        <radialGradient id="ev-radar-fill">
          <stop offset="0%" stopColor="#FFED00" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#FFED00" stopOpacity="0.45" />
        </radialGradient>
      </defs>

      {gridPolygons.map((poly, i) => (
        <polygon
          key={i}
          points={poly}
          fill={i === levels - 1 ? 'rgba(255,255,255,.02)' : 'none'}
          stroke="var(--line)"
          strokeWidth="1"
        />
      ))}

      {data.map((_, i) => {
        const outer = pointFor(i, EVAL_MAX);

        return (
          <line
            key={i}
            x1={center}
            y1={center}
            x2={outer.x}
            y2={outer.y}
            stroke="var(--line)"
            strokeWidth="1"
          />
        );
      })}

      {compare && (
        <polygon
          points={pathFor(compare)}
          fill="none"
          stroke="var(--ink-light)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
      )}

      <polygon
        points={pathFor(data)}
        fill="url(#ev-radar-fill)"
        stroke="var(--pitch)"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {dataPoints.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r="4"
          fill="var(--bg)"
          stroke="var(--pitch)"
          strokeWidth="2"
        />
      ))}

      {data.map((d, i) => {
        const labelPoint = pointFor(i, EVAL_MAX * 1.3);

        return (
          <g key={i}>
            <text
              x={labelPoint.x}
              y={labelPoint.y - 7}
              fontSize="11"
              fontWeight="600"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="var(--ink-light)"
              style={{
                textTransform: 'uppercase',
                letterSpacing: '.06em',
              }}
            >
              {RADAR_LABELS[d.id] || d.label}
            </text>
            <text
              x={labelPoint.x}
              y={labelPoint.y + 9}
              fontSize="15"
              fontWeight="700"
              textAnchor="middle"
              dominantBaseline="middle"
              fill="var(--ink)"
              fontFamily="'Barlow Condensed',sans-serif"
            >
              {d.value ? d.value.toFixed(1) : '–'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function StarPicker({ value, onChange }) {
  return (
    <div className="ev-rating" role="radiogroup">
      {EVAL_STEPS.map((n) => (
        <button
          type="button"
          key={n}
          role="radio"
          aria-checked={n === value}
          aria-label={`${n} sur ${EVAL_MAX}`}
          className={`ev-rating-btn${n <= value ? ' on' : ''}${n === value ? ' current' : ''}`}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function ScoreBar({ value, delta = null }) {
  return (
    <div className="ev-bar-row">
      <div className="ev-bar">
        <div
          className={`ev-bar-fill ${scoreTone(value)}`}
          style={{ width: `${(value / EVAL_MAX) * 100}%` }}
        />
      </div>
      <span className="ev-bar-value">
        {value ? value.toFixed(1) : '–'}
      </span>
      {delta !== null && Math.abs(delta) >= 0.05 && (
        <span
          className={`ev-delta ${delta > 0 ? 'up' : 'down'}`}
        >
          {delta > 0 ? '+' : ''}
          {delta.toFixed(1)}
        </span>
      )}
    </div>
  );
}

function parseMeasure(text) {
  const value = Number(String(text).replace(',', '.').trim());

  return String(text).trim() && Number.isFinite(value) && value > 0
    ? value
    : null;
}

function PlayerFormModal({
  initial = null,
  onSubmit,
  onCancel,
}) {
  const [firstName, setFirstName] = useState(
    initial?.firstName || ''
  );
  const [lastName, setLastName] = useState(
    initial?.lastName || ''
  );
  const [age, setAge] = useState(
    initial?.age !== null && initial?.age !== undefined
      ? String(initial.age)
      : ''
  );
  const [category, setCategory] = useState(
    initial?.category || PLAYER_CATEGORIES[0]
  );
  const [positions, setPositions] = useState(
    initial?.positions || []
  );
  const [heightCm, setHeightCm] = useState(
    initial?.heightCm != null ? String(initial.heightCm) : ''
  );
  const [weightKg, setWeightKg] = useState(
    initial?.weightKg != null ? String(initial.weightKg) : ''
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const simplePositions = usesSimplePositions(category);

  function togglePosition(id) {
    setPositions((prev) =>
      prev.includes(id)
        ? prev.filter((p) => p !== id)
        : simplePositions
          ? [id]
          : [...prev, id]
    );
  }

  function changeCategory(next) {
    const allowed = allowedPositionIds(next);

    setCategory(next);
    setPositions((prev) =>
      prev.filter((id) => allowed.includes(id))
    );
  }

  async function submit() {
    if (!firstName.trim() || !lastName.trim()) {
      setError(
        'Le nom et le prénom sont obligatoires.'
      );
      return;
    }

    setBusy(true);

    await onSubmit({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      age: age.trim() || null,
      category,
      positions: sortPositions(
        positions.filter((id) =>
          allowedPositionIds(category).includes(id)
        )
      ),
      heightCm: parseMeasure(heightCm),
      weightKg: parseMeasure(weightKg),
    });

    setBusy(false);
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        style={{
          maxWidth: 560,
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <p className="eyebrow" style={{ fontSize: 11 }}>
          Évaluations
        </p>
        <h3 className="font-display text-lg">
          {initial ? 'Modifier le joueur' : 'Nouveau joueur'}
        </h3>

        <div className="ev-form">
          <div className="ev-form-grid">
            <div>
              <label>Prénom</label>
              <input
                value={firstName}
                onChange={(e) =>
                  setFirstName(e.target.value)
                }
                autoFocus
              />
            </div>

            <div>
              <label>Nom</label>
              <input
                value={lastName}
                onChange={(e) =>
                  setLastName(e.target.value)
                }
              />
            </div>

            <div>
              <label>Âge</label>
              <input
                value={age}
                placeholder="ex. 11, 11 ans ½, U12…"
                onChange={(e) =>
                  setAge(e.target.value)
                }
              />
            </div>

            <div>
              <label>Catégorie</label>
              <select
                value={category}
                onChange={(e) =>
                  changeCategory(e.target.value)
                }
              >
                {PLAYER_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Taille (cm)</label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={heightCm}
                placeholder="ex. 145"
                onChange={(e) =>
                  setHeightCm(e.target.value)
                }
              />
            </div>

            <div>
              <label>Poids (kg)</label>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={weightKg}
                placeholder="ex. 38,5"
                onChange={(e) =>
                  setWeightKg(e.target.value)
                }
              />
            </div>
          </div>

          <div>
            <div className="ev-form-label-row">
              <label style={{ margin: 0 }}>
                {simplePositions ? 'Poste' : 'Postes joués'}
              </label>
              <span className="ev-muted">
                {simplePositions
                  ? 'Avant ou arrière'
                  : positions.length
                    ? `${positions.length} sélectionné${positions.length > 1 ? 's' : ''}`
                    : 'Plusieurs choix possibles'}
              </span>
            </div>

            {positions.some(
              (id) => !allowedPositionIds(category).includes(id)
            ) && (
              <p className="ev-muted" style={{ marginBottom: 8 }}>
                Ses postes actuels (
                {positions
                  .filter(
                    (id) => !allowedPositionIds(category).includes(id)
                  )
                  .map((id) => getPosition(id).label)
                  .join(', ')}
                ) ne s'appliquent pas en {category} et seront retirés à
                l'enregistrement.
              </p>
            )}

            {(simplePositions ? ['Jeunes'] : POSITION_GROUPS).map((group) => (
              <div key={group} className="ev-pos-group">
                {!simplePositions && (
                  <p className="ev-pos-group-title">
                    {group}
                  </p>
                )}
                <div className="ev-pos-picker">
                  {PLAYER_POSITIONS.filter(
                    (p) => p.group === group
                  ).map((pos) => {
                    const on = positions.includes(pos.id);

                    return (
                      <button
                        type="button"
                        key={pos.id}
                        className={`ev-pos-option${on ? ' on' : ''}`}
                        aria-pressed={on}
                        onClick={() =>
                          togglePosition(pos.id)
                        }
                      >
                        {pos.num && (
                          <span className="ev-pos-num">
                            {pos.num}
                          </span>
                        )}
                        {pos.label}
                        {on && <Check size={13} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button
            className="btn-primary"
            onClick={submit}
            disabled={busy}
          >
            {busy
              ? 'Enregistrement…'
              : initial
                ? 'Enregistrer'
                : 'Créer'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Critères les plus faibles d'une évaluation, proposés comme axes de travail.
function suggestPriorities(scores, themes, exclude = []) {
  const taken = new Set(exclude.map((t) => t.toLowerCase()));
  const items = [];

  themes.forEach((theme) =>
    theme.subcategories.forEach((sub) => {
      const v = scores?.[sub.id] || 0;

      if (v > 0 && v <= 4 && !taken.has(sub.label.toLowerCase()))
        items.push({ label: sub.label, value: v });
    })
  );

  return items
    .sort((a, b) => a.value - b.value)
    .slice(0, 5)
    .map((i) => i.label);
}

function PrioritiesEditor({ value, onChange, suggestions = [] }) {
  function update(index, text) {
    onChange(value.map((v, i) => (i === index ? text : v)));
  }

  function remove(index) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="ev-priorities-editor">
      {value.map((text, i) => (
        <div key={i} className="ev-priority-input">
          <span className="ev-priority-num">{i + 1}</span>
          <input
            value={text}
            placeholder="ex. Travailler le plaquage côté faible"
            onChange={(e) => update(i, e.target.value)}
            autoFocus={!text && i === value.length - 1}
          />
          <button
            type="button"
            className="icon-btn"
            title="Retirer"
            onClick={() => remove(i)}
          >
            <X size={12} />
          </button>
        </div>
      ))}

      <button
        type="button"
        className="link-btn"
        onClick={() => onChange([...value, ''])}
      >
        + Ajouter un axe de travail
      </button>

      {suggestions.length > 0 && (
        <div className="ev-priority-suggestions">
          <span className="ev-muted">Suggestions (notes les plus basses) :</span>
          {suggestions.map((label) => (
            <button
              type="button"
              key={label}
              className="ev-filter"
              onClick={() => onChange([...value, label])}
            >
              + {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function cleanPriorities(list) {
  return list.map((t) => t.trim()).filter(Boolean);
}

// mode : evaluation (évaluation officielle), avis (avis d'un
// éducateur) ou global (avis global composé à partir des avis).
// opinions : en mode global, les avis affichés à côté de chaque critère.
function EvaluationFormModal({
  player,
  onSubmit,
  onCancel,
  mode = 'evaluation',
  initialScores = null,
  initialPriorities = null,
  opinions = [],
}) {
  const [scores, setScores] = useState(() => initialScores || {});
  const [priorities, setPriorities] = useState(
    () => initialPriorities || []
  );
  const [busy, setBusy] = useState(false);

  function setScore(subId, value) {
    setScores((prev) => ({
      ...prev,
      [subId]: value,
    }));
  }

  const themes = getEvalThemes(player);

  const total = themes.reduce(
    (n, t) => n + t.subcategories.length,
    0
  );

  const rated = themes.reduce(
    (n, t) =>
      n +
      t.subcategories.filter((s) => scores[s.id])
        .length,
    0
  );

  const allRated = rated === total;

  async function submit() {
    setBusy(true);
    await onSubmit(scores, cleanPriorities(priorities));
    setBusy(false);
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card ev-eval-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ev-eval-modal-head">
          <button
            className="icon-btn"
            style={{ position: 'absolute', top: 14, right: 14 }}
            onClick={onCancel}
          >
            <X size={14} />
          </button>

          <p className="eyebrow" style={{ fontSize: 11 }}>
            {mode === 'avis'
              ? 'Mon avis'
              : mode === 'global'
                ? `Avis global · à partir de ${opinions.length} avis`
                : 'Nouvelle évaluation'}
          </p>
          <h3 className="font-display text-lg">
            {player.firstName} {player.lastName}
          </h3>
          <p className="ev-muted" style={{ marginTop: 2 }}>
            {playerMeta(player)}
          </p>

          {mode === 'avis' && (
            <p className="ev-muted" style={{ marginTop: 6 }}>
              Ton avis reste visible de toi seul et des responsables,
              qui s'en serviront pour l'évaluation finale.
            </p>
          )}

          {mode === 'global' && (
            <p className="ev-muted" style={{ marginTop: 6 }}>
              Chaque note est pré-remplie avec la moyenne des avis.
              Modifie ce que tu veux, puis valide.
            </p>
          )}

          <div className="ev-progress-row">
            <div className="ev-bar">
              <div
                className="ev-bar-fill high"
                style={{
                  width: `${(rated / total) * 100}%`,
                }}
              />
            </div>
            <span className="ev-muted">
              {rated}/{total} notés
            </span>
          </div>
        </div>

        <div className="ev-eval-modal-body">
          {themes.map((theme) => {
            const themeRated = theme.subcategories.every(
              (s) => scores[s.id]
            );
            const avg = getThemeAverage(scores, theme);

            return (
              <section
                key={theme.id}
                className={`ev-theme-block${themeRated ? ' done' : ''}`}
              >
                <div className="ev-theme-block-head">
                  <h4>{theme.label}</h4>
                  <span className="ev-theme-avg">
                    {themeRated ? (
                      <>
                        <Check size={13} />
                        {avg.toFixed(1)}
                      </>
                    ) : (
                      '–'
                    )}
                  </span>
                </div>

                {theme.subcategories.map((sub) => (
                  <div key={sub.id} className="ev-sub-row">
                    <span>
                      {sub.label}
                      {sub.position && (
                        <span className="ev-sub-pos">
                          {sub.position}
                        </span>
                      )}
                    </span>
                    <StarPicker
                      value={scores[sub.id] || 0}
                      onChange={(v) =>
                        setScore(sub.id, v)
                      }
                    />
                    {opinions.length > 0 && (
                      <span className="ev-opinion-values">
                        {opinions.map((o) => (
                          <span
                            key={o.id}
                            title={o.evaluatedBy}
                            className={`ev-opinion-chip ${scoreTone(o.scores[sub.id] || 0)}`}
                          >
                            {opinionInitials(o.evaluatedBy)}{' '}
                            <b>{o.scores[sub.id] || '–'}</b>
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                ))}
              </section>
            );
          })}

          <p className="ev-muted" style={{ marginTop: 4 }}>
            1 à 4 = à travailler · 5 à 7 = acquis · 8 à 10 = maîtrisé
          </p>

          <section className="ev-theme-block ev-priorities-block">
            <div className="ev-theme-block-head">
              <h4>Axes de travail prioritaires</h4>
              <span className="ev-muted">Facultatif</span>
            </div>
            <PrioritiesEditor
              value={priorities}
              onChange={setPriorities}
              suggestions={suggestPriorities(
                scores,
                themes,
                priorities
              )}
            />
          </section>
        </div>

        <div className="ev-eval-modal-foot">
          <span className="ev-muted">
            {allRated
              ? 'Tout est noté.'
              : `Encore ${total - rated} critère${total - rated > 1 ? 's' : ''} à noter.`}
          </span>

          <div className="flex gap-2">
            <button className="btn-secondary" onClick={onCancel}>
              Annuler
            </button>

            <button
              className="btn-primary"
              onClick={submit}
              disabled={busy || !allRated}
            >
              {busy
                ? 'Enregistrement…'
                : mode === 'avis'
                  ? 'Envoyer mon avis'
                  : mode === 'global'
                    ? "Valider l'avis global"
                    : 'Enregistrer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function opinionInitials(name) {
  const parts = String(name || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || '?'
  );
}

// Avis global pré-rempli : moyenne arrondie de chaque critère noté,
// et axes de travail de tous les avis, sans doublon.
function composeGlobalFromOpinions(opinions) {
  const sums = {};
  const counts = {};

  opinions.forEach((o) => {
    Object.entries(o.scores || {}).forEach(([key, v]) => {
      if (typeof v !== 'number' || !v) return;
      sums[key] = (sums[key] || 0) + v;
      counts[key] = (counts[key] || 0) + 1;
    });
  });

  const scores = {};
  Object.keys(sums).forEach((key) => {
    scores[key] = Math.min(
      EVAL_MAX,
      Math.max(1, Math.round(sums[key] / counts[key]))
    );
  });

  const seen = new Set();
  const priorities = [];
  opinions.forEach((o) =>
    (o.priorities || []).forEach((text) => {
      const k = text.trim().toLowerCase();
      if (!k || seen.has(k)) return;
      seen.add(k);
      priorities.push(text.trim());
    })
  );

  return { scores, priorities };
}

function EvaluationsListView({
  players,
  evaluations,
  pendingByPlayer = {},
  onSelectPlayer,
  onNewPlayer,
}) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] =
    useState('all');
  const [positionFilter, setPositionFilter] =
    useState('all');

  const latestByPlayer = useMemo(() => {
    const map = {};

    evaluations.forEach((e) => {
      const current = map[e.playerId];

      if (!current || e.createdAt > current.latest.createdAt) {
        map[e.playerId] = {
          latest: e,
          count: (current?.count || 0) + 1,
        };
      } else {
        current.count += 1;
      }
    });

    return map;
  }, [evaluations]);

  const categories = useMemo(
    () =>
      PLAYER_CATEGORIES.filter((c) =>
        players.some((p) => p.category === c)
      ),
    [players]
  );

  const filtered = players.filter((p) => {
    const q = query.trim().toLowerCase();

    if (
      q &&
      !`${p.firstName} ${p.lastName}`
        .toLowerCase()
        .includes(q)
    )
      return false;

    if (
      categoryFilter !== 'all' &&
      p.category !== categoryFilter
    )
      return false;

    if (
      positionFilter !== 'all' &&
      !(p.positions || []).includes(positionFilter)
    )
      return false;

    return true;
  });

  const evaluated = players.filter(
    (p) => latestByPlayer[p.id]
  );

  const teamAverage = evaluated.length
    ? evaluated.reduce(
        (s, p) =>
          s +
          getOverallAverage(
            latestByPlayer[p.id].latest.scores,
            getEvalThemes(
              p,
              latestByPlayer[p.id].latest.scores
            )
          ),
        0
      ) / evaluated.length
    : null;

  return (
    <div className="ev-page">
      <div className="home-hero" style={{ marginBottom: 20 }}>
        <div>
          <p className="eyebrow">Suivi des joueurs</p>
          <h1 className="font-display text-2xl">
            Évaluations
          </h1>
        </div>

        <div className="flex gap-2 flex-wrap">
          {evaluations.length > 0 && (
            <button
              className="btn-secondary"
              title="PDF : dernière évaluation de chaque joueur affiché"
              onClick={() =>
                downloadEvaluationPdf(
                  (logo) =>
                    buildGroupEvaluationsPdf(
                      filtered,
                      evaluations.filter((e) =>
                        filtered.some((p) => p.id === e.playerId)
                      ),
                      logo,
                      [
                        categoryFilter !== 'all' ? categoryFilter : '',
                        positionFilter !== 'all'
                          ? getPosition(positionFilter).label
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')
                    ),
                  `Evaluations_groupe${categoryFilter !== 'all' ? '_' + categoryFilter : ''}`
                )
              }
            >
              <FileDown size={14} />
              PDF du groupe
            </button>
          )}
          {onNewPlayer && (
          <button className="btn-primary" onClick={onNewPlayer}>
            <Plus size={14} />
            Nouveau joueur
          </button>
          )}
        </div>
      </div>

      <div className="ev-stats">
        <div className="stat-card">
          <p className="ev-stat-label">Joueurs</p>
          <p className="ev-stat-value">{players.length}</p>
        </div>
        <div className="stat-card">
          <p className="ev-stat-label">Évaluations</p>
          <p className="ev-stat-value">
            {evaluations.length}
          </p>
        </div>
        <div className="stat-card">
          <p className="ev-stat-label">Jamais évalués</p>
          <p className="ev-stat-value">
            {players.length - evaluated.length}
          </p>
        </div>
        <div className="stat-card ev-stat-accent">
          <p className="ev-stat-label">Moyenne du groupe</p>
          <p className="ev-stat-value">
            {teamAverage !== null
              ? teamAverage.toFixed(1)
              : '–'}
            <small> / {EVAL_MAX}</small>
          </p>
        </div>
      </div>

      {players.length > 0 && (
        <div className="ev-toolbar">
          <div className="ev-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un joueur"
            />
          </div>

          <div className="ev-filter-chips">
            <button
              className={`ev-filter${categoryFilter === 'all' ? ' on' : ''}`}
              onClick={() => setCategoryFilter('all')}
            >
              Toutes
            </button>
            {categories.map((c) => (
              <button
                key={c}
                className={`ev-filter${categoryFilter === c ? ' on' : ''}`}
                onClick={() => setCategoryFilter(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <select
            className="ev-pos-select"
            value={positionFilter}
            onChange={(e) =>
              setPositionFilter(e.target.value)
            }
          >
            <option value="all">Tous les postes</option>
            <optgroup label="M6 à M12">
              {PLAYER_POSITIONS.filter((p) => p.group === 'Jeunes').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="M14 et plus">
              {PLAYER_POSITIONS.filter((p) => p.group !== 'Jeunes').map((p) => (
                <option key={p.id} value={p.id}>
                  {p.num} · {p.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      )}

      {players.length === 0 ? (
        <div className="panel ev-empty">
          <Users size={28} />
          <p>Aucun joueur pour l'instant.</p>
          {onNewPlayer && (
          <button className="btn-primary" onClick={onNewPlayer}>
            <Plus size={14} />
            Ajouter un premier joueur
          </button>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <p className="ev-muted" style={{ marginTop: 16 }}>
          Aucun joueur ne correspond à ces filtres.
        </p>
      ) : (
        <div className="ev-player-grid">
          {filtered.map((player) => {
            const info = latestByPlayer[player.id];
            const overall = info
              ? getOverallAverage(
                  info.latest.scores,
                  getEvalThemes(player, info.latest.scores)
                )
              : null;
            const themes = info
              ? getThemeAverages(
                  info.latest.scores,
                  getEvalThemes(player, info.latest.scores)
                )
              : null;

            return (
              <button
                type="button"
                key={player.id}
                className="ev-player-card"
                onClick={() => onSelectPlayer(player.id)}
              >
                <div className="ev-player-top">
                  <div className="ev-avatar">
                    {playerInitials(player)}
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p className="ev-player-name">
                      {player.firstName} {player.lastName}
                    </p>
                    <p className="ev-muted">
                      {playerMeta(player)}
                    </p>
                  </div>

                  <div
                    className={`ev-score-badge ${overall !== null ? scoreTone(overall) : 'none'}`}
                  >
                    {overall !== null
                      ? overall.toFixed(1)
                      : '–'}
                  </div>
                </div>

                <PositionChips
                  positions={player.positions}
                  small
                />

                {themes ? (
                  <div className="ev-mini-themes">
                    {themes.map((t) => (
                      <div key={t.id} title={`${t.label} : ${t.value.toFixed(1)}`}>
                        <div className="ev-mini-bar">
                          <div
                            className={`ev-bar-fill ${scoreTone(t.value)}`}
                            style={{
                              height: `${(t.value / EVAL_MAX) * 100}%`,
                            }}
                          />
                        </div>
                        <span>
                          {THEME_SHORT_LABELS[t.id] ||
                            t.label.slice(0, 4)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                <p className="ev-player-foot">
                  {info
                    ? `${info.count} évaluation${info.count > 1 ? 's' : ''} · dernière le ${formatDateFR(info.latest.createdAt.slice(0, 10))}`
                    : 'Pas encore évalué'}
                  {pendingByPlayer[player.id] ? (
                    <span className="ev-opinion-pill">
                      {pendingByPlayer[player.id]} avis
                    </span>
                  ) : null}
                  <ChevronRight size={14} />
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- PDF des évaluations ---------- */

function evalDateLong(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS_FR[m - 1]} ${y}`;
}

function evalScoreText(v) {
  return v ? `${Number.isInteger(v) ? v : v.toFixed(1)} / ${EVAL_MAX}` : '–';
}

function evalDeltaText(delta) {
  if (delta === null || delta === undefined || Math.abs(delta) < 0.05)
    return '';
  return `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`;
}

function playerPositionsText(player) {
  return sortPositions(player.positions || [])
    .map((id) => getPosition(id).label)
    .join(', ');
}

function evaluationsSeasonLabel(evaluations) {
  const seasons = [
    ...new Set(
      evaluations
        .map((e) => seasonOf(e.createdAt.slice(0, 10)))
        .filter(Boolean)
    ),
  ].sort();
  if (!seasons.length) return seasonOf(todayISO());
  return seasons.length === 1
    ? seasons[0]
    : `${seasons[0]} à ${seasons[seasons.length - 1]}`;
}

// Radar vectoriel : grille grise, profil jaune, éval. précédente en gris.
function pdfRadar(doc, { cx, cy, r, data, compare }) {
  const n = data.length;
  if (n < 3) return;

  const pt = (i, v) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const rr = (v / EVAL_MAX) * r;
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  };

  function polygon(values, style) {
    const pts = values.map((v, i) => pt(i, v));
    const deltas = pts
      .slice(1)
      .map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
    doc.lines(deltas, pts[0][0], pts[0][1], [1, 1], style, true);
  }

  doc.setFillColor(252, 240, 196);
  polygon(data.map((d) => d.value), 'F');

  doc.setLineWidth(0.2);
  doc.setDrawColor(...PDF_RULE);
  for (let l = 1; l <= 5; l++) {
    polygon(
      data.map(() => (l / 5) * EVAL_MAX),
      'S'
    );
  }
  data.forEach((_, i) => {
    const [x, y] = pt(i, EVAL_MAX);
    doc.line(cx, cy, x, y);
  });

  if (compare) {
    doc.setDrawColor(...PDF_MUTED);
    doc.setLineDashPattern([1, 1], 0);
    polygon(compare.map((d) => d.value), 'S');
    doc.setLineDashPattern([], 0);
  }

  doc.setDrawColor(...PDF_YELLOW);
  doc.setLineWidth(0.6);
  polygon(data.map((d) => d.value), 'S');
  doc.setLineWidth(0.2);

  data.forEach((d, i) => {
    const [x, y] = pt(i, EVAL_MAX * 1.32);
    const label = RADAR_LABELS[d.id] || d.label;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...PDF_MUTED);
    doc.text(label.toUpperCase(), x, y - 1, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...PDF_BLACK);
    doc.text(d.value ? d.value.toFixed(1) : '–', x, y + 3, {
      align: 'center',
    });
  });
}

// Petite barre de note dessinée dans une cellule.
function pdfScoreBar(doc, x, y, w, value) {
  doc.setFillColor(...PDF_RULE);
  doc.rect(x, y, w, 2, 'F');
  if (value > 0) {
    const tone = scoreTone(value);
    doc.setFillColor(
      ...(tone === 'low'
        ? [220, 80, 70]
        : tone === 'mid'
          ? [201, 187, 42]
          : PDF_YELLOW)
    );
    doc.rect(x, y, (w * value) / EVAL_MAX, 2, 'F');
  }
}

// Bloc d'une évaluation : résumé, radar, détail par thème, axes de travail.
function drawEvaluationBlock(doc, y, { player, evaluation, previous, showHeader }) {
  const { W, H } = pdfPageSize(doc);
  const M = 12;
  const width = W - 2 * M;
  const bottom = H - 16;

  const themeDefs = getEvalThemes(
    player,
    evaluation.scores,
    previous?.scores
  );
  const themes = getThemeAverages(evaluation.scores, themeDefs);
  const prevThemes = previous
    ? getThemeAverages(previous.scores, themeDefs)
    : null;
  const overall = getOverallAverage(evaluation.scores, themeDefs);
  const prevOverall = previous
    ? getOverallAverage(previous.scores, themeDefs)
    : null;

  if (showHeader) {
    if (y + 40 > bottom) {
      doc.addPage();
      y = 14;
    }
    y = pdfSectionTitle(
      doc,
      y,
      M,
      width,
      `Évaluation du ${evalDateLong(evaluation.createdAt)}`,
      `Par ${evaluation.evaluatedBy} · ${overall.toFixed(1)} / ${EVAL_MAX}`
    );
  }

  // Radar à gauche, tableau des thèmes à droite.
  const blockH = 84;
  if (y + blockH > bottom) {
    doc.addPage();
    y = 14;
  }
  pdfRadar(doc, {
    cx: M + 42,
    cy: y + 42,
    r: 27,
    data: themes,
    compare: prevThemes,
  });

  const tx = M + 92;
  const tw = width - 92;
  let ty = y + 2;

  doc.setFillColor(...PDF_BLACK);
  doc.rect(tx, ty, tw, 14, 'F');
  doc.setTextColor(...PDF_YELLOW);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('NOTE GLOBALE', tx + 3, ty + 6.2);
  doc.setFontSize(16);
  doc.text(`${overall.toFixed(1)} / ${EVAL_MAX}`, tx + tw - 3, ty + 9.8, {
    align: 'right',
  });
  const dOverall =
    prevOverall !== null ? evalDeltaText(overall - prevOverall) : '';
  if (dOverall) {
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.text(`${dOverall} depuis la précédente`, tx + 3, ty + 11);
  }
  ty += 17;

  themes.forEach((t, i) => {
    const rowH = 6.2;
    if (i % 2 === 1) {
      doc.setFillColor(...PDF_ZEBRA);
      doc.rect(tx, ty, tw, rowH, 'F');
    }
    doc.setTextColor(...PDF_BLACK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(t.label, tx + 2, ty + 4.2);
    pdfScoreBar(doc, tx + tw - 58, ty + 2.2, 30, t.value);
    doc.setFont('helvetica', 'bold');
    doc.text(t.value ? t.value.toFixed(1) : '–', tx + tw - 18, ty + 4.2, {
      align: 'right',
    });
    const d =
      prevThemes && prevThemes[i].value > 0 && t.value > 0
        ? evalDeltaText(t.value - prevThemes[i].value)
        : '';
    if (d) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...(d.startsWith('+') ? [40, 140, 80] : [200, 60, 50]));
      doc.text(d, tx + tw - 2, ty + 4.2, { align: 'right' });
    }
    ty += rowH;
  });

  y = Math.max(y + blockH, ty + 4);

  // Axes de travail.
  const priorities = evaluation.priorities || [];
  if (priorities.length) {
    if (y + 20 > bottom) {
      doc.addPage();
      y = 14;
    }
    y = pdfSectionTitle(doc, y, M, width, 'Axes de travail prioritaires');
    priorities.forEach((text, i) => {
      const lines = doc.splitTextToSize(text, width - 12);
      const h = Math.max(7, lines.length * 4.2 + 3);
      if (y + h > bottom) {
        doc.addPage();
        y = 14;
      }
      doc.setFillColor(...PDF_YELLOW);
      doc.circle(M + 3.5, y + 3.6, 2.6, 'F');
      doc.setTextColor(...PDF_BLACK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(String(i + 1), M + 3.5, y + 4.7, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(lines, M + 9, y + 4.8);
      y += h;
    });
    y += 4;
  }

  // Détail des critères, thème par thème, sur deux colonnes.
  if (y + 20 > bottom) {
    doc.addPage();
    y = 14;
  }
  y = pdfSectionTitle(doc, y, M, width, 'Détail des critères');

  const colW = (width - 6) / 2;
  let colY = [y, y];

  themeDefs.forEach((theme, idx) => {
    const col = colY[0] <= colY[1] ? 0 : 1;
    const x = M + col * (colW + 6);
    let cy = colY[col];

    doc.setFontSize(8);
    const rows = theme.subcategories.map((sub) => ({
      sub,
      lines: doc.splitTextToSize(sub.label, colW - 34),
    }));
    const blockH =
      8 + rows.reduce((s, r) => s + Math.max(5.2, r.lines.length * 3.6 + 1.6), 0) + 4;

    if (cy + blockH > bottom) {
      // Plus de place dans cette colonne : nouvelle page, on repart à gauche.
      doc.addPage();
      colY = [14, 14];
      return drawThemeBlockAt(M, 14, 0);
    }
    return drawThemeBlockAt(x, cy, col);

    function drawThemeBlockAt(bx, by, bcol) {
      doc.setFillColor(...PDF_YELLOW);
      doc.rect(bx, by, colW, 7, 'F');
      doc.setTextColor(...PDF_BLACK);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text(theme.label.toUpperCase(), bx + 2, by + 4.8);
      doc.text(
        themes[idx].value ? themes[idx].value.toFixed(1) : '–',
        bx + colW - 2,
        by + 4.8,
        { align: 'right' }
      );
      let ry = by + 7;
      rows.forEach(({ sub, lines }, i) => {
        const h = Math.max(5.2, lines.length * 3.6 + 1.6);
        if (i % 2 === 1) {
          doc.setFillColor(...PDF_ZEBRA);
          doc.rect(bx, ry, colW, h, 'F');
        }
        const v = evaluation.scores[sub.id] || 0;
        doc.setTextColor(...PDF_BLACK);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(lines, bx + 2, ry + 3.6);
        pdfScoreBar(doc, bx + colW - 30, ry + h / 2 - 1, 18, v);
        doc.setFont('helvetica', 'bold');
        doc.text(v ? String(v) : '–', bx + colW - 2, ry + 3.6, {
          align: 'right',
        });
        ry += h;
      });
      doc.setDrawColor(...PDF_RULE);
      doc.rect(bx, by, colW, ry - by);
      colY[bcol] = ry + 4;
    }
  });

  return Math.max(colY[0], colY[1]);
}

function buildEvaluationPdf(player, evaluation, previous, logo) {
  const doc = new jsPDF({ format: 'a4' });

  let y = pdfDrawBanner(doc, {
    logo,
    title: `Évaluation — ${player.firstName} ${player.lastName}`,
    lines: [
      [playerMeta(player), playerPositionsText(player)]
        .filter(Boolean)
        .join(' · '),
      `Évalué par ${evaluation.evaluatedBy} le ${evalDateLong(evaluation.createdAt)}`,
    ],
  });

  drawEvaluationBlock(doc, y, {
    player,
    evaluation,
    previous,
    showHeader: false,
  });

  pdfDrawFooters(doc, {
    moduleLabel: 'Évaluations',
    seasonLabel: evaluationsSeasonLabel([evaluation]),
  });

  return doc;
}

// Toutes les évaluations d'un joueur : progression puis chaque évaluation.
function buildPlayerEvaluationsPdf(player, evaluations, logo) {
  const doc = new jsPDF({ format: 'a4' });
  const { W } = pdfPageSize(doc);
  const M = 12;
  const width = W - 2 * M;

  // Du plus ancien au plus récent pour la progression.
  const chrono = [...evaluations].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
  const first = chrono[0];
  const last = chrono[chrono.length - 1];

  let y = pdfDrawBanner(doc, {
    logo,
    title: `Bilan des évaluations — ${player.firstName} ${player.lastName}`,
    lines: [
      [playerMeta(player), playerPositionsText(player)]
        .filter(Boolean)
        .join(' · '),
      `${chrono.length} évaluation${chrono.length > 1 ? 's' : ''} · du ${evalDateLong(first.createdAt)} au ${evalDateLong(last.createdAt)}`,
    ],
  });

  // Tableau de progression : 6 dernières évaluations au plus.
  const shown = chrono.slice(-6);
  const themeDefs = getEvalThemes(
    player,
    ...shown.map((e) => e.scores)
  );
  const firstW = 52;
  const evolW = 22;
  const colW = (width - firstW - evolW) / shown.length;

  const cols = [
    { key: 'theme', label: 'Thème', w: firstW, bold: true },
    ...shown.map((e, i) => ({
      key: `e${i}`,
      label: formatDateShortFR(e.createdAt.slice(0, 10)),
      w: colW,
      right: true,
    })),
    { key: 'evol', label: 'Évolution', w: evolW, right: true },
  ];

  const averages = shown.map((e) => getThemeAverages(e.scores, themeDefs));
  const rows = themeDefs.map((theme, ti) => {
    const cells = { theme: theme.label };
    shown.forEach((_, i) => {
      const v = averages[i][ti].value;
      cells[`e${i}`] = v ? v.toFixed(1) : '–';
    });
    const vals = averages.map((a) => a[ti].value).filter((v) => v > 0);
    cells.evol =
      vals.length > 1 ? evalDeltaText(vals[vals.length - 1] - vals[0]) || '=' : '';
    return { cells };
  });

  const overalls = shown.map((e) => getOverallAverage(e.scores, themeDefs));
  rows.push({
    kind: 'subtotal',
    cells: {
      theme: 'Note globale',
      ...Object.fromEntries(
        overalls.map((v, i) => [`e${i}`, v.toFixed(1)])
      ),
      evol:
        overalls.length > 1
          ? evalDeltaText(overalls[overalls.length - 1] - overalls[0]) || '='
          : '',
    },
  });

  y = pdfSectionTitle(
    doc,
    y,
    M,
    width,
    'Progression',
    chrono.length > shown.length
      ? `${shown.length} dernières évaluations, notes sur ${EVAL_MAX}`
      : `Notes sur ${EVAL_MAX}`
  );
  y = pdfTable(doc, { x0: M, y, cols, rows });

  // Chaque évaluation, de la plus récente à la plus ancienne.
  const newestFirst = [...chrono].reverse();
  const { H } = pdfPageSize(doc);
  y += 8;
  newestFirst.forEach((ev, i) => {
    if (i > 0 || y + 110 > H - 16) {
      doc.addPage();
      y = 14;
    }
    drawEvaluationBlock(doc, y, {
      player,
      evaluation: ev,
      previous: newestFirst[i + 1] || null,
      showHeader: true,
    });
  });

  pdfDrawFooters(doc, {
    moduleLabel: 'Évaluations',
    seasonLabel: evaluationsSeasonLabel(chrono),
  });

  return doc;
}

// Tout le groupe : dernière évaluation de chaque joueur, un tableau.
function buildGroupEvaluationsPdf(players, evaluations, logo, filterLabel) {
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' });
  const { W } = pdfPageSize(doc);
  const M = 12;
  const width = W - 2 * M;

  const latest = {};
  const counts = {};
  evaluations.forEach((e) => {
    counts[e.playerId] = (counts[e.playerId] || 0) + 1;
    if (!latest[e.playerId] || e.createdAt > latest[e.playerId].createdAt)
      latest[e.playerId] = e;
  });

  const evaluated = players.filter((p) => latest[p.id]);

  let y = pdfDrawBanner(doc, {
    logo,
    title: 'Évaluations — bilan du groupe',
    lines: [
      [
        filterLabel,
        `${players.length} joueur${players.length > 1 ? 's' : ''}`,
        `${evaluated.length} évalué${evaluated.length > 1 ? 's' : ''}`,
      ]
        .filter(Boolean)
        .join(' · '),
      `Dernière évaluation de chaque joueur, notes sur ${EVAL_MAX}`,
    ],
  });

  const themeCols = [...EVAL_THEMES, { id: 'poste', label: 'Poste' }];
  const fixedW = 46 + 14 + 22 + 18;
  const themeW = (width - fixedW) / themeCols.length;

  const cols = [
    { key: 'name', label: 'Joueur', w: 46, bold: true },
    { key: 'cat', label: 'Cat.', w: 14 },
    { key: 'date', label: 'Évalué le', w: 22 },
    ...themeCols.map((t) => ({
      key: t.id,
      label: THEME_SHORT_LABELS[t.id] || t.label,
      w: themeW,
      right: true,
    })),
    { key: 'overall', label: 'Globale', w: 18, right: true, bold: true },
  ];

  const sorted = [...players].sort((a, b) =>
    `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`)
  );

  const rows = sorted.map((p) => {
    const ev = latest[p.id];
    const cells = {
      name: `${p.lastName} ${p.firstName}`,
      cat: p.category || '',
      date: ev ? formatDateShortFR(ev.createdAt.slice(0, 10)) : '—',
    };
    if (!ev) {
      themeCols.forEach((t) => (cells[t.id] = ''));
      cells.overall = '';
      return { kind: 'empty', cells: { ...cells, date: 'Pas encore évalué' } };
    }
    const defs = getEvalThemes(p, ev.scores);
    const avgs = getThemeAverages(ev.scores, defs);
    themeCols.forEach((t) => {
      const a = avgs.find((x) => x.id === t.id);
      cells[t.id] = a && a.value ? a.value.toFixed(1) : '–';
    });
    cells.overall = getOverallAverage(ev.scores, defs).toFixed(1);
    return { cells };
  });

  y = pdfTable(doc, {
    x0: M,
    y,
    cols,
    rows,
    emptyText: 'Aucun joueur.',
  });

  const overalls = evaluated.map((p) =>
    getOverallAverage(latest[p.id].scores, getEvalThemes(p, latest[p.id].scores))
  );
  if (overalls.length) {
    y = pdfTotalRow(doc, {
      x0: M,
      y,
      width,
      label: `MOYENNE DU GROUPE (${overalls.length} joueur${overalls.length > 1 ? 's' : ''} évalué${overalls.length > 1 ? 's' : ''})`,
      value: `${(overalls.reduce((a, b) => a + b, 0) / overalls.length).toFixed(1)} / ${EVAL_MAX}`,
    });
  }

  pdfDrawFooters(doc, {
    moduleLabel: 'Évaluations',
    seasonLabel: evaluationsSeasonLabel(evaluations),
  });

  return doc;
}

async function downloadEvaluationPdf(build, fileName) {
  const logo = await loadUsbLogo();
  const doc = build(logo);
  doc.save(sanitizeFileName(fileName) + '.pdf');
}

// Avis des éducateurs sur un joueur.
// - Responsable (admin / membre) : avis en attente côte à côte, choix
//   des avis à retenir, puis composition de l'avis global.
// - Éducateur : ses propres avis et leur statut.
function OpinionsPanel({
  player,
  opinions,
  isReviewer,
  canDelete,
  onComposeGlobal,
  onDeleteOpinion,
}) {
  const pending = opinions.filter((o) => o.status === 'en_attente');
  const integrated = opinions.filter((o) => o.status === 'integre');

  const [selected, setSelected] = useState(() =>
    pending.map((o) => o.id)
  );
  const [showIntegrated, setShowIntegrated] = useState(false);

  const pendingKey = pending.map((o) => o.id).join(',');
  useEffect(() => {
    setSelected(pending.map((o) => o.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingKey]);

  if (!opinions.length) return null;

  const themeDefs = getEvalThemes(
    player,
    ...opinions.map((o) => o.scores)
  );

  function overallOf(o) {
    return getOverallAverage(o.scores, getEvalThemes(player, o.scores));
  }

  function themesOf(o) {
    return getThemeAverages(o.scores, themeDefs);
  }

  if (!isReviewer) {
    return (
      <div className="panel" style={{ marginTop: 16 }}>
        <div className="panel-head">
          <h2 className="font-display">Mes avis</h2>
          <span className="ev-muted">
            {opinions.length} avis
          </span>
        </div>

        {opinions.map((o) => {
          const score = overallOf(o);
          return (
            <div key={o.id} className="ev-history-row">
              <div style={{ flex: 1, minWidth: 0 }}>
                <p className="text-sm font-medium">
                  {formatDateFR(o.createdAt.slice(0, 10))}
                </p>
                <p className="ev-muted">
                  {o.status === 'integre'
                    ? "Pris en compte dans l'évaluation"
                    : 'En attente de validation'}
                </p>
              </div>

              <span className={`ev-score-badge small ${scoreTone(score)}`}>
                {score.toFixed(1)}
              </span>

              {canDelete && o.status === 'en_attente' && (
                <button
                  className="icon-btn"
                  title="Supprimer cet avis"
                  onClick={() => onDeleteOpinion(o.id)}
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const chosen = pending.filter((o) => selected.includes(o.id));
  const chosenThemes = chosen.map(themesOf);
  const preview = chosen.length
    ? composeGlobalFromOpinions(chosen)
    : null;
  const previewThemes = preview
    ? getThemeAverages(preview.scores, themeDefs)
    : null;

  function toggle(id) {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  }

  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <div className="panel-head">
        <h2 className="font-display">Avis des éducateurs</h2>
        <span className="ev-muted">
          {pending.length} en attente
          {integrated.length > 0 &&
            ` · ${integrated.length} déjà pris en compte`}
        </span>
      </div>

      {pending.length === 0 ? (
        <p className="ev-muted">Aucun avis en attente.</p>
      ) : (
        <>
          {pending.map((o) => {
            const score = overallOf(o);
            return (
              <label
                key={o.id}
                className="ev-history-row"
                style={{ cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(o.id)}
                  onChange={() => toggle(o.id)}
                  style={{ width: 18, height: 18 }}
                />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <p className="text-sm font-medium">
                    {o.evaluatedBy}
                  </p>
                  <p className="ev-muted">
                    Le {formatDateFR(o.createdAt.slice(0, 10))}
                    {o.priorities?.length
                      ? ` · axes : ${o.priorities.join(' ; ')}`
                      : ''}
                  </p>
                </div>

                <span className={`ev-score-badge small ${scoreTone(score)}`}>
                  {score.toFixed(1)}
                </span>

                {canDelete && (
                  <button
                    className="icon-btn"
                    title="Supprimer cet avis"
                    onClick={(e) => {
                      e.preventDefault();
                      onDeleteOpinion(o.id);
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </label>
            );
          })}

          {chosen.length > 0 && (
            <div style={{ overflowX: 'auto', marginTop: 12 }}>
              <table
                className="text-sm ev-opinion-table"
                style={{ width: '100%', borderCollapse: 'collapse' }}
              >
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Thème</th>
                    {chosen.map((o) => (
                      <th key={o.id} title={o.evaluatedBy}>
                        {o.evaluatedBy}
                      </th>
                    ))}
                    <th>Moyenne</th>
                  </tr>
                </thead>
                <tbody>
                  {themeDefs.map((theme, idx) => (
                    <tr key={theme.id}>
                      <td>{theme.label}</td>
                      {chosenThemes.map((t, i) => {
                        const v =
                          t.find((x) => x.id === theme.id)?.value || 0;
                        return (
                          <td key={chosen[i].id} className={`ev-sub-value ${scoreTone(v)}`}>
                            {v ? v.toFixed(1) : '–'}
                          </td>
                        );
                      })}
                      <td className={`ev-sub-value ${scoreTone(previewThemes?.[idx]?.value || 0)}`}>
                        <b>
                          {previewThemes?.[idx]?.value
                            ? previewThemes[idx].value.toFixed(1)
                            : '–'}
                        </b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-end mt-4">
            <button
              className="btn-primary"
              disabled={!chosen.length}
              onClick={() => onComposeGlobal(chosen)}
            >
              <Check size={14} />
              Composer l'avis global
              {chosen.length ? ` (${chosen.length})` : ''}
            </button>
          </div>
        </>
      )}

      {integrated.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <button
            className="link-btn"
            onClick={() => setShowIntegrated((v) => !v)}
          >
            {showIntegrated
              ? 'Masquer les avis déjà pris en compte'
              : `Voir les ${integrated.length} avis déjà pris en compte`}
          </button>

          {showIntegrated &&
            integrated.map((o) => {
              const score = overallOf(o);
              return (
                <div key={o.id} className="ev-history-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="text-sm font-medium">
                      {o.evaluatedBy}
                    </p>
                    <p className="ev-muted">
                      Le {formatDateFR(o.createdAt.slice(0, 10))}
                    </p>
                  </div>
                  <span className={`ev-score-badge small ${scoreTone(score)}`}>
                    {score.toFixed(1)}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}

function PlayerEvaluationView({
  player,
  evaluations,
  viewingEvaluation,
  onBack,
  onEdit,
  onNewEvaluation,
  onSelectEvaluation,
  onDeletePlayer,
  onDeleteEvaluation,
  onSavePriorities,
  opinions = [],
  isReviewer = true,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  onComposeGlobal,
  onDeleteOpinion,
}) {
  const [editingPriorities, setEditingPriorities] =
    useState(null);
  const [savingPriorities, setSavingPriorities] =
    useState(false);

  useEffect(() => {
    setEditingPriorities(null);
  }, [viewingEvaluation?.id]);

  async function savePriorities() {
    setSavingPriorities(true);

    const ok = await onSavePriorities(
      viewingEvaluation.id,
      cleanPriorities(editingPriorities)
    );

    setSavingPriorities(false);

    if (ok) setEditingPriorities(null);
  }

  const viewingIndex = viewingEvaluation
    ? evaluations.findIndex(
        (e) => e.id === viewingEvaluation.id
      )
    : -1;

  const previous =
    viewingIndex >= 0
      ? evaluations[viewingIndex + 1] || null
      : null;

  const themeDefs = getEvalThemes(
    player,
    viewingEvaluation?.scores,
    previous?.scores
  );

  const themes = viewingEvaluation
    ? getThemeAverages(viewingEvaluation.scores, themeDefs)
    : [];
  const previousThemes = previous
    ? getThemeAverages(previous.scores, themeDefs)
    : null;

  const overall = viewingEvaluation
    ? getOverallAverage(viewingEvaluation.scores, themeDefs)
    : null;
  const previousOverall = previous
    ? getOverallAverage(previous.scores, themeDefs)
    : null;

  const sortedThemes = themes.filter((t) => t.value > 0).sort(
    (a, b) => b.value - a.value
  );
  const strength = sortedThemes[0];
  const weakness = sortedThemes[sortedThemes.length - 1];

  return (
    <div className="ev-page">
      <button className="btn-secondary" onClick={onBack}>
        <ChevronLeft size={14} />
        Joueurs
      </button>

      <div className="panel ev-hero">
        <div className="ev-avatar large">
          {playerInitials(player)}
        </div>

        <div className="ev-hero-main">
          <p className="eyebrow" style={{ fontSize: 11 }}>
            {playerMeta(player)}
          </p>
          <h1 className="font-display text-2xl">
            {player.firstName} {player.lastName}
          </h1>

          {player.positions?.length ? (
            <PositionChips positions={player.positions} />
          ) : canEdit ? (
            <button className="link-btn" onClick={onEdit}>
              + Ajouter ses postes
            </button>
          ) : null}
        </div>

        <div className="ev-hero-actions">
          {canCreate && (
            <button className="btn-primary" onClick={onNewEvaluation}>
              <Plus size={14} />
              {isReviewer ? 'Nouvelle évaluation' : 'Donner mon avis'}
            </button>
          )}
          {evaluations.length > 0 && (
            <button
              className="btn-secondary"
              title="PDF de toutes les évaluations du joueur"
              onClick={() =>
                downloadEvaluationPdf(
                  (logo) =>
                    buildPlayerEvaluationsPdf(player, evaluations, logo),
                  `Bilan_evaluations_${player.firstName}_${player.lastName}`
                )
              }
            >
              <FileDown size={14} />
              Bilan PDF
            </button>
          )}
          {canEdit && (
            <button
              className="icon-btn"
              title="Modifier le joueur"
              onClick={onEdit}
            >
              <Pencil size={14} />
            </button>
          )}
          {canDelete && isReviewer && (
            <button
              className="icon-btn"
              title="Supprimer le joueur"
              onClick={onDeletePlayer}
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      <OpinionsPanel
        player={player}
        opinions={opinions}
        isReviewer={isReviewer}
        canDelete={canDelete}
        onComposeGlobal={onComposeGlobal}
        onDeleteOpinion={onDeleteOpinion}
      />

      {!viewingEvaluation ? (
        <div className="panel ev-empty">
          <ClipboardList size={28} />
          <p>
            {isReviewer
              ? "Aucune évaluation pour l'instant."
              : "Aucune évaluation validée pour l'instant."}
          </p>
          {canCreate && (
            <button className="btn-primary" onClick={onNewEvaluation}>
              <Plus size={14} />
              {isReviewer
                ? 'Faire sa première évaluation'
                : 'Donner mon avis'}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="ev-detail-grid">
            <div className="panel ev-radar-panel">
              <div className="panel-head">
                <h2 className="font-display">Profil</h2>
                <div className="flex items-center gap-3">
                  {previous && (
                    <span className="ev-legend">
                      <i className="ev-legend-dash" />
                      Éval. précédente
                    </span>
                  )}
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      downloadEvaluationPdf(
                        (logo) =>
                          buildEvaluationPdf(
                            player,
                            viewingEvaluation,
                            previous,
                            logo
                          ),
                        `Evaluation_${player.firstName}_${player.lastName}_${viewingEvaluation.createdAt.slice(0, 10)}`
                      )
                    }
                  >
                    <FileDown size={13} />
                    PDF
                  </button>
                </div>
              </div>

              <div className="ev-radar-body">
              <div className="ev-radar-chart">
                <RadarChart
                  data={themes}
                  compare={previousThemes}
                />
              </div>

              <div className="ev-radar-summary">
              <div className="ev-overall">
                <span
                  className={`ev-overall-value ${scoreTone(overall)}`}
                >
                  {overall.toFixed(1)}
                </span>
                <span className="ev-muted">/ {EVAL_MAX}</span>
                {previousOverall !== null &&
                  Math.abs(overall - previousOverall) >=
                    0.05 && (
                    <span
                      className={`ev-delta ${overall > previousOverall ? 'up' : 'down'}`}
                    >
                      {overall > previousOverall ? (
                        <TrendingUp size={12} />
                      ) : (
                        <TrendingDown size={12} />
                      )}
                      {overall > previousOverall ? '+' : ''}
                      {(overall - previousOverall).toFixed(1)}
                    </span>
                  )}
              </div>
              <p className="ev-muted">
                Évalué par {viewingEvaluation.evaluatedBy} le{' '}
                {formatDateFR(
                  viewingEvaluation.createdAt.slice(0, 10)
                )}
                {viewingEvaluation.sourceIds?.length > 0 &&
                  ` · avis global composé à partir de ${viewingEvaluation.sourceIds.length} avis`}
              </p>

              {sortedThemes.length > 1 &&
                strength.value !== weakness.value && (
                  <div className="ev-insights">
                    <div>
                      <span className="ev-stat-label">
                        Point fort
                      </span>
                      <strong>{strength.label}</strong>
                    </div>
                    <div>
                      <span className="ev-stat-label">
                        À travailler
                      </span>
                      <strong>{weakness.label}</strong>
                    </div>
                  </div>
                )}
              </div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2 className="font-display">Détail par thème</h2>
              </div>

              <div className="ev-theme-grid">
              {themeDefs.map((theme, idx) => (
                <div key={theme.id} className="ev-theme-detail">
                  <div className="ev-theme-detail-head">
                    <span>{theme.label}</span>
                    <ScoreBar
                      value={themes[idx].value}
                      delta={
                        previousThemes &&
                        previousThemes[idx].value > 0 &&
                        themes[idx].value > 0
                          ? themes[idx].value -
                            previousThemes[idx].value
                          : null
                      }
                    />
                  </div>

                  <div className="ev-theme-subs">
                    {theme.subcategories.map((sub) => {
                      const v =
                        viewingEvaluation.scores[sub.id] || 0;

                      return (
                        <div key={sub.id} className="ev-theme-sub">
                          <span className="ev-theme-sub-label">
                            {sub.label}
                          </span>
                          <span className="ev-sub-meter">
                            <i
                              className={`ev-bar-fill ${scoreTone(v)}`}
                              style={{
                                width: `${(v / EVAL_MAX) * 100}%`,
                              }}
                            />
                          </span>
                          <span className={`ev-sub-value ${scoreTone(v)}`}>
                            {v || '–'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              </div>
            </div>
          </div>

          <div className="panel ev-priorities-panel" style={{ marginTop: 16 }}>
            <div className="panel-head">
              <h2 className="font-display">
                Axes de travail prioritaires
              </h2>
              {editingPriorities === null && canEdit && isReviewer && (
                <button
                  className="link-btn"
                  onClick={() =>
                    setEditingPriorities(
                      viewingEvaluation.priorities?.length
                        ? [...viewingEvaluation.priorities]
                        : ['']
                    )
                  }
                >
                  {viewingEvaluation.priorities?.length
                    ? 'Modifier'
                    : '+ Ajouter'}
                </button>
              )}
            </div>

            {editingPriorities !== null ? (
              <>
                <PrioritiesEditor
                  value={editingPriorities}
                  onChange={setEditingPriorities}
                  suggestions={suggestPriorities(
                    viewingEvaluation.scores,
                    themeDefs,
                    editingPriorities
                  )}
                />
                <div className="flex justify-end gap-2 mt-4">
                  <button
                    className="btn-secondary"
                    onClick={() => setEditingPriorities(null)}
                  >
                    Annuler
                  </button>
                  <button
                    className="btn-primary"
                    onClick={savePriorities}
                    disabled={savingPriorities}
                  >
                    {savingPriorities
                      ? 'Enregistrement…'
                      : 'Enregistrer'}
                  </button>
                </div>
              </>
            ) : viewingEvaluation.priorities?.length ? (
              <ol className="ev-priority-list">
                {viewingEvaluation.priorities.map((text, i) => (
                  <li key={i}>
                    <span className="ev-priority-num">{i + 1}</span>
                    {text}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="ev-muted">
                Aucun axe de travail pour cette évaluation.
              </p>
            )}
          </div>

          <div className="panel" style={{ marginTop: 16 }}>
            <div className="panel-head">
              <h2 className="font-display">Historique</h2>
              <span className="ev-muted">
                {evaluations.length} évaluation
                {evaluations.length > 1 ? 's' : ''}
              </span>
            </div>

            {evaluations.map((ev, i) => {
              const score = getOverallAverage(
                ev.scores,
                getEvalThemes(player, ev.scores)
              );
              const before = evaluations[i + 1];
              const delta = before
                ? score -
                  getOverallAverage(
                    before.scores,
                    getEvalThemes(player, before.scores)
                  )
                : null;
              const active = viewingEvaluation.id === ev.id;

              return (
                <div
                  key={ev.id}
                  className={`ev-history-row${active ? ' active' : ''}`}
                  onClick={() => onSelectEvaluation(ev.id)}
                >
                  <div className="agenda-date" style={{ minWidth: 40 }}>
                    <b>
                      {new Date(ev.createdAt).getDate()}
                    </b>
                    <span>
                      {new Date(ev.createdAt)
                        .toLocaleDateString('fr-FR', {
                          month: 'short',
                        })
                        .replace('.', '')}
                    </span>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="text-sm font-medium">
                      {formatDateFR(ev.createdAt.slice(0, 10))}
                    </p>
                    <p className="ev-muted">Par {ev.evaluatedBy}</p>
                  </div>

                  {delta !== null && Math.abs(delta) >= 0.05 && (
                    <span className={`ev-delta ${delta > 0 ? 'up' : 'down'}`}>
                      {delta > 0 ? '+' : ''}
                      {delta.toFixed(1)}
                    </span>
                  )}

                  <span className={`ev-score-badge small ${scoreTone(score)}`}>
                    {score.toFixed(1)}
                  </span>

                  <button
                    className="icon-btn"
                    title="PDF de cette évaluation"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadEvaluationPdf(
                        (logo) =>
                          buildEvaluationPdf(
                            player,
                            ev,
                            evaluations[i + 1] || null,
                            logo
                          ),
                        `Evaluation_${player.firstName}_${player.lastName}_${ev.createdAt.slice(0, 10)}`
                      );
                    }}
                  >
                    <FileDown size={12} />
                  </button>

                  {canDelete && isReviewer && (
                    <button
                      className="icon-btn"
                      title="Supprimer cette évaluation"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteEvaluation(ev.id);
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function DonutChart({ totalIn, totalOut, size = 160 }) {
  const total = totalIn + totalOut;
  const center = size / 2;
  const radius = size / 2 - 14;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;
  const inFraction =
    total > 0 ? totalIn / total : 0;
  const inLength = inFraction * circumference;
  const balance = totalIn - totalOut;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
    >
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={
          total > 0 ? 'var(--red)' : 'var(--line)'
        }
        strokeWidth={strokeWidth}
      />

      {total > 0 && (
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#2D6A4F"
          strokeWidth={strokeWidth}
          strokeDasharray={`${inLength} ${
            circumference - inLength
          }`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      )}

      <text
        x={center}
        y={center - 4}
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fill={
          balance >= 0
            ? 'var(--pitch-dark)'
            : 'var(--red)'
        }
      >
        {formatCurrency(balance)}
      </text>

      <text
        x={center}
        y={center + 14}
        textAnchor="middle"
        fontSize="10"
        fill="var(--ink-light)"
      >
        Solde
      </text>
    </svg>
  );
}

function PlanningWeekFormModal({
  users,
  lockedWeek,
  onSubmit,
  onCancel,
}) {
  const [userDisplayName, setUserDisplayName] =
    useState(users[0]?.displayName || '');

  const [date, setDate] = useState(
    lockedWeek ? lockedWeek.dateIso : todayISO()
  );

  const [error, setError] = useState('');

  const { week, year } = lockedWeek
    ? { week: lockedWeek.week, year: lockedWeek.year }
    : getISOWeekYear(new Date(date));

  function submit() {
    if (!userDisplayName) {
      setError("L'utilisateur est obligatoire.");
      return;
    }

    if (!date) {
      setError('La date est obligatoire.');
      return;
    }

    onSubmit({ userDisplayName, date });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {lockedWeek
            ? `Ajouter un utilisateur — Semaine ${String(
                lockedWeek.week
              ).padStart(2, '0')} de ${
                lockedWeek.year
              }`
            : 'Nouvelle semaine'}
        </h3>

        <div
          className="mt-4"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div>
            <label>Utilisateur</label>
            <select
              value={userDisplayName}
              onChange={(e) =>
                setUserDisplayName(e.target.value)
              }
              autoFocus={!!lockedWeek}
            >
              {users.map((u) => (
                <option
                  key={u.username}
                  value={u.displayName}
                >
                  {u.displayName}
                </option>
              ))}
            </select>
          </div>

          {!lockedWeek && (
            <div>
              <label>Une date de la semaine concernée</label>
              <input
                type="date"
                value={date}
                onChange={(e) =>
                  setDate(e.target.value)
                }
                autoFocus
              />
            </div>
          )}

          <p
            className="text-sm"
            style={{ color: 'var(--ink-light)' }}
          >
            Cela créera la{' '}
            <strong>
              Semaine {String(week).padStart(2, '0')} de{' '}
              {year}
            </strong>
          </p>

          {error && (
            <p
              className="text-xs"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            Créer
          </button>
        </div>
      </div>
    </div>
  );
}

function PlanningEntryFormModal({
  dayLabel,
  initial,
  onSubmit,
  onCancel,
}) {
  const [startTime, setStartTime] = useState(
    initial?.startTime || ''
  );

  const [endTime, setEndTime] = useState(
    initial?.endTime || ''
  );

  const [description, setDescription] = useState(
    initial?.description || ''
  );

  const [error, setError] = useState('');

  function submit() {
    if (!startTime || !endTime) {
      setError(
        "L'heure de début et de fin sont obligatoires."
      );
      return;
    }

    if (endTime <= startTime) {
      setError(
        "L'heure de fin doit être après l'heure de début."
      );
      return;
    }

    onSubmit({
      startTime,
      endTime,
      description: description.trim(),
    });
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {initial
            ? `Modifier l'horaire — ${dayLabel}`
            : `Ajouter un horaire — ${dayLabel}`}
        </h3>

        <div
          className="mt-4"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Heure de début</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) =>
                  setStartTime(e.target.value)
                }
                autoFocus
              />
            </div>

            <div>
              <label>Heure de fin</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) =>
                  setEndTime(e.target.value)
                }
              />
            </div>
          </div>

          <div>
            <label>Descriptif</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              placeholder="Ce qui a été fait sur ce créneau"
            />
          </div>

          {error && (
            <p
              className="text-xs"
              style={{ color: 'var(--red)' }}
            >
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button className="btn-primary" onClick={submit}>
            {initial ? 'Enregistrer' : 'Ajouter'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TransactionFormModal({
  existing,
  initialProjectId,
  initialTaskId,
  initialType,
  projects,
  tasks,
  onSubmit,
  onCancel,
}) {
  const [type, setType] = useState(
    existing?.type || initialType || 'out'
  );

  const [amount, setAmount] = useState(
    existing ? String(existing.amount) : ''
  );

  const [reason, setReason] = useState(
    existing?.reason || ''
  );

  const [projectId, setProjectId] = useState(
    existing?.projectId ||
      initialProjectId ||
      null
  );

  const [taskId, setTaskId] = useState(
    existing?.taskId || initialTaskId || null
  );

  const [file, setFile] = useState(null);
  const [removeDocument, setRemoveDocument] =
    useState(false);

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const projectTasks = projectId
    ? tasks.filter(
        (t) => t.projectId === projectId
      )
    : [];

  async function submit() {
    const numericAmount = Number(
      amount.replace(',', '.')
    );

    if (!reason.trim()) {
      setError('La cause du mouvement est obligatoire.');
      return;
    }

    if (!numericAmount || numericAmount <= 0) {
      setError('Le montant doit être supérieur à 0.');
      return;
    }

    setBusy(true);

    await onSubmit({
      type,
      amount: numericAmount,
      reason: reason.trim(),
      projectId,
      taskId,
      file,
      removeDocument,
    });

    setBusy(false);
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">
          {existing
            ? 'Modifier le mouvement'
            : 'Nouveau mouvement'}
        </h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-secondary"
              style={{
                flex: 1,
                background:
                  type === 'in'
                    ? '#2D6A4F'
                    : 'var(--white)',
                color:
                  type === 'in'
                    ? 'var(--white)'
                    : 'var(--ink)',
              }}
              onClick={() => setType('in')}
            >
              <TrendingUp size={14} />
              Rentrée
            </button>

            <button
              type="button"
              className="btn-secondary"
              style={{
                flex: 1,
                background:
                  type === 'out'
                    ? 'var(--red)'
                    : 'var(--white)',
                color:
                  type === 'out'
                    ? 'var(--white)'
                    : 'var(--ink)',
              }}
              onClick={() => setType('out')}
            >
              <TrendingDown size={14} />
              Dépense
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Montant (€)</label>
              <input
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value)
                }
                placeholder="Ex. 45.90"
              />
            </div>

            <div>
              <label>Cause du mouvement</label>
              <input
                value={reason}
                onChange={(e) =>
                  setReason(e.target.value)
                }
                placeholder="Ex. Achat ballons"
              />
            </div>
          </div>

          <div>
            <label>Projet (optionnel)</label>
            <select
              value={projectId || ''}
              onChange={(e) => {
                setProjectId(
                  e.target.value || null
                );
                setTaskId(null);
              }}
            >
              <option value="">Aucun projet</option>
              {projects.map((project) => (
                <option
                  key={project.id}
                  value={project.id}
                >
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          {projectId && (
            <div>
              <label>Tâche (optionnel)</label>
              <select
                value={taskId || ''}
                onChange={(e) =>
                  setTaskId(
                    e.target.value || null
                  )
                }
              >
                <option value="">
                  Aucune tâche
                </option>
                {projectTasks.map((task) => (
                  <option
                    key={task.id}
                    value={task.id}
                  >
                    {task.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label>
              Justificatif (facture, reçu…)
            </label>

            {existing?.documentId &&
            !removeDocument ? (
              <div className="flex items-center justify-between">
                <span
                  className="text-xs flex items-center gap-1"
                  style={{
                    color: 'var(--ink-light)',
                  }}
                >
                  <Receipt size={12} />
                  Document déjà attaché
                </span>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setRemoveDocument(true)
                  }
                >
                  Retirer
                </button>
              </div>
            ) : (
              <input
                type="file"
                onChange={(e) =>
                  setFile(
                    e.target.files?.[0] || null
                  )
                }
              />
            )}
          </div>

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>

          <button
            className="btn-primary"
            onClick={submit}
            disabled={busy}
          >
            {busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   MINIBUS
========================================================= */

const MINIBUS_IDS = ['ancien', 'recent'];

const MINIBUS_LABELS = {
  ancien: 'Ancien',
  recent: 'Récent',
};

function roundKm(km) {
  return Math.round(km * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/*
  Coût carburant au km = (consommation / 100) × prix du gazole
  Coût kilométrique total = coût carburant au km + coût d'usure au km
*/
function computeCostPerKm(params, fuelPrice) {
  const consumption = Number(params?.consumption) || 0;
  const wear = Number(params?.wearCostPerKm) || 0;
  if (fuelPrice == null) {
    return { fuelPerKm: null, wearPerKm: wear, totalPerKm: null };
  }
  const fuelPerKm = (consumption / 100) * Number(fuelPrice);
  return {
    fuelPerKm,
    wearPerKm: wear,
    totalPerKm: fuelPerKm + wear,
  };
}

/*
  billFuel = false : on ne facture que l'usure du véhicule. Le carburant
  vaut alors 0 et le prix du gazole n'est pas nécessaire.
*/
function computeMinibusTrip(kmOneWay, roundTrip, params, fuelPrice, billFuel = true) {
  const oneWay = roundKm(Math.max(0, kmOneWay || 0));
  const total = roundKm(roundTrip ? oneWay * 2 : oneWay);
  const perKm = billFuel
    ? computeCostPerKm(params, fuelPrice)
    : (() => {
        const wear = Number(params?.wearCostPerKm) || 0;
        return { fuelPerKm: 0, wearPerKm: wear, totalPerKm: wear };
      })();
  if (perKm.fuelPerKm == null) return null;
  const fuelCost = round2(total * perKm.fuelPerKm);
  const wearCost = round2(total * perKm.wearPerKm);
  return {
    kmOneWay: oneWay,
    kmTotal: total,
    fuelCost,
    wearCost,
    totalCost: round2(fuelCost + wearCost),
    costPerKm: Math.round(perKm.totalPerKm * 10000) / 10000,
  };
}

// Un déplacement « usure seule » est enregistré sans prix du gazole et
// avec un coût carburant à 0. Les anciens déplacements ont toujours un
// prix du gazole (ou aucun détail du tout) : ils restent « carburant facturé ».
function isFuelBilled(trip) {
  return !(trip && trip.fuelPrice == null && trip.fuelCost === 0);
}

function FuelBillingToggle({ value, onChange }) {
  return (
    <label
      className="flex items-center gap-2 text-sm"
      style={{ cursor: 'pointer' }}
    >
      <input
        type="checkbox"
        style={{ width: 'auto' }}
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      Facturer le carburant
      {!value && (
        <span className="text-xs" style={{ color: 'var(--ink-light)' }}>
          (usure du véhicule seule)
        </span>
      )}
    </label>
  );
}

/*
  Répartition OB / USB : le coût total du déplacement est partagé au
  prorata du nombre de personnes de chaque club.
  Part OB = coût total × OB / (OB + USB) ; Part USB = le reste.
  Sans effectif renseigné, les parts ne sont pas calculées.
*/
function computeTripShares(trip) {
  const ob = Math.max(0, Number(trip?.obCount) || 0);
  const usb = Math.max(0, Number(trip?.usbCount) || 0);
  const total = Number(trip?.totalCost) || 0;
  if (ob + usb === 0) return { ob: null, usb: null };
  const obShare = round2((total * ob) / (ob + usb));
  return { ob: obShare, usb: round2(total - obShare) };
}

function sumTripShares(trips) {
  return trips.reduce(
    (acc, t) => {
      const sh = computeTripShares(t);
      acc.ob += sh.ob || 0;
      acc.usb += sh.usb || 0;
      if (sh.ob == null) acc.unassigned += Number(t.totalCost) || 0;
      return acc;
    },
    { ob: 0, usb: 0, unassigned: 0 }
  );
}

function formatPerKm(amount) {
  if (amount == null) return '—';
  return `${Number(amount).toLocaleString('fr-FR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 4,
  })} €/km`;
}

function formatFuelPrice(price) {
  if (price == null) return '—';
  return `${Number(price).toLocaleString('fr-FR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })} €/L`;
}

function formatDateTimeFR(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const FUEL_SOURCE_LABELS = {
  national: 'Prix moyen national',
  station: 'Station de référence',
  manual: 'Saisie manuelle',
};

function formatKm(km) {
  return `${(Number(km) || 0).toLocaleString('fr-FR', {
    maximumFractionDigits: 1,
  })} km`;
}

/*
  Distance routière en voiture entre deux lieux, sans clé d'API :
  géocodage + itinéraire de la Géoplateforme IGN (service public),
  avec Nominatim / OSRM (OpenStreetMap) en secours.
*/

async function fetchJsonWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function geocodePlace(query) {
  try {
    const data = await fetchJsonWithTimeout(
      `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(
        query
      )}&limit=1`
    );
    const f = data?.features?.[0];
    const c = f?.geometry?.coordinates;
    if (c) {
      return {
        lon: c[0],
        lat: c[1],
        label: f.properties?.label || query,
      };
    }
  } catch (e) {
    console.warn('Géocodage IGN indisponible', e);
  }

  try {
    const data = await fetchJsonWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        query
      )}`
    );
    const r = data?.[0];
    if (r?.lon && r?.lat) {
      return {
        lon: Number(r.lon),
        lat: Number(r.lat),
        label: r.display_name || query,
      };
    }
  } catch (e) {
    console.warn('Géocodage OSM indisponible', e);
  }

  return null;
}

async function computeRoadDistanceKm(departure, arrival) {
  const [a, b] = await Promise.all([
    geocodePlace(departure),
    geocodePlace(arrival),
  ]);

  if (!a) {
    return { error: `Lieu de départ introuvable : « ${departure} ».` };
  }
  if (!b) {
    return { error: `Lieu d'arrivée introuvable : « ${arrival} ».` };
  }

  let km = null;

  try {
    const data = await fetchJsonWithTimeout(
      'https://data.geopf.fr/navigation/itineraire?resource=bdtopo-osrm&profile=car' +
        '&optimization=fastest&distanceUnit=kilometer&getSteps=false' +
        `&start=${a.lon},${a.lat}&end=${b.lon},${b.lat}`
    );
    if (typeof data?.distance === 'number') km = data.distance;
  } catch (e) {
    console.warn('Itinéraire IGN indisponible', e);
  }

  if (km === null) {
    try {
      const data = await fetchJsonWithTimeout(
        `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`
      );
      const meters = data?.routes?.[0]?.distance;
      if (typeof meters === 'number') km = meters / 1000;
    } catch (e) {
      console.warn('Itinéraire OSRM indisponible', e);
    }
  }

  if (km === null) {
    return {
      error:
        "Impossible de calculer l'itinéraire pour le moment. Saisis les km à la main.",
    };
  }

  return {
    km: roundKm(km),
    departureLabel: a.label,
    arrivalLabel: b.label,
  };
}

const TRIP_CATEGORIES = [
  'Baby Rugby',
  'M8',
  'M10',
  'M12',
  'M14',
  'M16',
  'M19',
  'Seniors',
  'Autre',
];

const TRIP_PURPOSES = [
  'Match',
  'Tournoi',
  'Entraînement',
  'Stage',
  'Événement',
  'Autre',
];

// Saison sportive : du 1er juillet au 30 juin (ex. « 2026-2027 »).
function seasonOf(iso) {
  if (!iso) return '';
  const [y, m] = iso.split('-').map(Number);
  const start = m >= 7 ? y : y - 1;
  return `${start}-${start + 1}`;
}

function formatDuration(min) {
  if (min == null || !Number.isFinite(Number(min))) return '—';
  const total = Math.round(Number(min));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`;
}

function formatDateShortFR(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/*
  Itinéraire routier (pas de vol d'oiseau) : service d'itinéraire de la
  Géoplateforme IGN, avec OSRM (OpenStreetMap) en secours. Aucune clé API.
*/

function summarizeRoute(steps) {
  const byName = new Map();
  steps.forEach((s, i) => {
    const name = (s.name || '').trim();
    if (!name) return;
    const cur = byName.get(name) || { km: 0, first: i };
    cur.km += s.km;
    byName.set(name, cur);
  });
  return [...byName.entries()]
    .sort((a, b) => b[1].km - a[1].km)
    .slice(0, 4)
    .sort((a, b) => a[1].first - b[1].first)
    .map(([name]) =>
      name
        .toLowerCase()
        .replace(/(^|[\s'/-])\S/g, (c) => c.toUpperCase())
        .replace(/^(D|N|A|M)(\d)/i, (c) => c.toUpperCase())
    )
    .join(' → ');
}

async function computeRoadRoute(a, b) {
  try {
    const data = await fetchJsonWithTimeout(
      'https://data.geopf.fr/navigation/itineraire?resource=bdtopo-osrm&profile=car' +
        '&optimization=fastest&distanceUnit=kilometer&timeUnit=minute' +
        '&getSteps=true&getBbox=false' +
        `&start=${a.lon},${a.lat}&end=${b.lon},${b.lat}`
    );
    if (typeof data?.distance === 'number' && data.distance > 0) {
      const steps = (data.portions || []).flatMap((p) =>
        (p.steps || []).map((s) => ({
          name: s.attributes?.name || '',
          km: Number(s.distance) || 0,
        }))
      );
      return {
        kmOneWay: roundKm(data.distance),
        durationMin: Math.round(Number(data.duration) || 0),
        summary: summarizeRoute(steps),
        provider: 'IGN',
      };
    }
  } catch (e) {
    console.warn('Itinéraire IGN indisponible', e);
  }

  try {
    const data = await fetchJsonWithTimeout(
      `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false&steps=true`
    );
    const route = data?.routes?.[0];
    if (route && route.distance > 0) {
      const steps = (route.legs || []).flatMap((l) =>
        (l.steps || []).map((s) => ({
          name: s.ref || s.name || '',
          km: (s.distance || 0) / 1000,
        }))
      );
      return {
        kmOneWay: roundKm(route.distance / 1000),
        durationMin: Math.round((route.duration || 0) / 60),
        summary: summarizeRoute(steps),
        provider: 'OSRM',
      };
    }
  } catch (e) {
    console.warn('Itinéraire OSRM indisponible', e);
  }

  return null;
}

function AddressAutocomplete({
  label,
  value,
  point,
  onTextChange,
  onSelect,
  placeholder,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timer = useRef(null);
  const lastQuery = useRef('');

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleChange(text) {
    onTextChange(text);
    clearTimeout(timer.current);
    if (text.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      lastQuery.current = text;
      setLoading(true);
      try {
        const data = await fetchJsonWithTimeout(
          `https://data.geopf.fr/geocodage/completion?text=${encodeURIComponent(
            text.trim()
          )}&maximumResponses=6`
        );
        if (lastQuery.current !== text) return;
        setSuggestions(
          (data?.results || [])
            .filter((r) => r.x != null && r.y != null)
            .map((r) => ({
              label: r.fulltext,
              lat: Number(r.y),
              lon: Number(r.x),
            }))
        );
        setOpen(true);
      } catch (e) {
        console.warn('Autocomplétion indisponible', e);
        setSuggestions([]);
      }
      setLoading(false);
    }, 300);
  }

  return (
    <div style={{ position: 'relative' }}>
      <label>{label}</label>
      <div style={{ position: 'relative' }}>
        <input
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => suggestions.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={placeholder}
          autoComplete="off"
        />
        {loading && (
          <Loader2
            size={14}
            className="animate-spin"
            style={{ position: 'absolute', right: 10, top: 12 }}
          />
        )}
      </div>
      {point ? (
        <p className="text-xs mt-1 flex items-center gap-1" style={{ color: '#2D6A4F' }}>
          <Check size={12} />
          Adresse localisée
        </p>
      ) : (
        value.trim().length >= 3 && (
          <p className="text-xs mt-1" style={{ color: 'var(--ink-light)' }}>
            Choisis une suggestion dans la liste.
          </p>
        )
      )}
      {open && suggestions.length > 0 && (
        <div
          style={{
            position: 'absolute',
            zIndex: 30,
            left: 0,
            right: 0,
            top: '100%',
            marginTop: 2,
            background: 'var(--white)',
            border: '1px solid var(--line)',
            borderRadius: 8,
            boxShadow: '0 6px 16px rgba(0,0,0,.12)',
            maxHeight: 240,
            overflowY: 'auto',
          }}
        >
          {suggestions.map((s) => (
            <button
              key={`${s.label}-${s.lat}-${s.lon}`}
              type="button"
              className="w-full text-left text-sm px-3 py-2"
              style={{ borderBottom: '1px solid var(--line)' }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onSelect(s);
                setOpen(false);
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MinibusTripFormModal({
  existing,
  duplicateFrom,
  initial,
  vehicles,
  fuelPrice,
  onSubmit,
  onCancel,
}) {
  const src = existing || duplicateFrom || null;
  const pointOf = (lat, lon, label) =>
    lat != null && lon != null ? { lat, lon, label } : null;

  const [tripName, setTripName] = useState(src?.tripName || '');
  const [category, setCategory] = useState(src?.category || '');
  const [purpose, setPurpose] = useState(src?.purpose || 'Match');
  const [tripDate, setTripDate] = useState(
    existing?.tripDate || todayISO()
  );
  const [departure, setDeparture] = useState(src?.departure || '');
  const [depPoint, setDepPoint] = useState(
    src ? pointOf(src.departureLat, src.departureLon, src.departure) : null
  );
  const [arrival, setArrival] = useState(src?.arrival || '');
  const [arrPoint, setArrPoint] = useState(
    src ? pointOf(src.arrivalLat, src.arrivalLon, src.arrival) : null
  );
  const [vehicle, setVehicle] = useState(
    src?.vehicle || initial?.vehicle || null
  );
  const [roundTrip, setRoundTrip] = useState(
    src ? src.roundTrip : initial?.roundTrip ?? true
  );
  const [kmOneWay, setKmOneWay] = useState(
    src
      ? String(src.kmOneWay)
      : initial?.kmOneWay
      ? String(initial.kmOneWay)
      : ''
  );
  const [route, setRoute] = useState(
    src && src.distanceSource === 'auto'
      ? {
          kmOneWay: src.kmOneWay,
          durationMin: src.durationMin,
          summary: src.routeSummary,
        }
      : null
  );
  const [distanceSource, setDistanceSource] = useState(
    src?.distanceSource || (initial ? 'manual' : null)
  );
  const [manualConfirmed, setManualConfirmed] = useState(
    !!src && src.distanceSource === 'manual'
  );
  const [notes, setNotes] = useState(src?.reason || '');
  const [driver, setDriver] = useState(src?.driver || '');
  const [obCount, setObCount] = useState(
    src?.obCount != null ? String(src.obCount) : ''
  );
  const [usbCount, setUsbCount] = useState(
    src?.usbCount != null ? String(src.usbCount) : ''
  );
  const [billFuel, setBillFuel] = useState(
    src ? isFuelBilled(src) : initial?.billFuel ?? true
  );
  const [calcBusy, setCalcBusy] = useState(false);
  const [calcError, setCalcError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Un déplacement modifié garde le prix du gazole et les paramètres du
  // véhicule de sa saisie, sauf si on change de minibus. Un déplacement
  // dupliqué est un nouveau déplacement : il prend le prix du jour.
  const keepOld =
    !!existing &&
    existing.vehicle === vehicle &&
    existing.fuelPrice != null;
  // Déplacement « usure seule » modifié sans changer de minibus : on
  // garde aussi son coût d'usure d'origine.
  const keepWear =
    !!existing &&
    existing.vehicle === vehicle &&
    !billFuel &&
    existing.wearCostPerKm != null;
  const currentVehicle = vehicles.find((v) => v.id === vehicle);
  const params = keepOld || keepWear
    ? {
        consumption: existing.consumption,
        wearCostPerKm: existing.wearCostPerKm,
      }
    : currentVehicle;
  const price = keepOld ? existing.fuelPrice : fuelPrice;

  const km = Number(String(kmOneWay).replace(',', '.'));
  const kmValid = Number.isFinite(km) && km > 0 && km < 3000;
  const preview =
    kmValid && vehicle
      ? computeMinibusTrip(km, roundTrip, params, price, billFuel)
      : null;
  const distanceValidated =
    kmValid &&
    ((distanceSource === 'auto' &&
      route &&
      Math.abs(route.kmOneWay - km) < 0.05) ||
      (distanceSource === 'manual' && manualConfirmed));

  function resetRoute() {
    setRoute(null);
    if (distanceSource === 'auto') setDistanceSource(null);
    setCalcError('');
  }

  async function calculate() {
    setCalcError('');
    if (!departure.trim() || !arrival.trim()) {
      setCalcError('Indique une adresse de départ et une adresse d’arrivée.');
      return;
    }
    setCalcBusy(true);
    let a = depPoint;
    let b = arrPoint;
    if (!a) {
      a = await geocodePlace(departure.trim());
      if (a) setDepPoint(a);
    }
    if (!b) {
      b = await geocodePlace(arrival.trim());
      if (b) setArrPoint(b);
    }
    if (!a || !b) {
      setCalcBusy(false);
      setCalcError(
        `Adresse ${!a ? 'de départ' : "d'arrivée"} introuvable : choisis une suggestion dans la liste.`
      );
      return;
    }
    const res = await computeRoadRoute(a, b);
    setCalcBusy(false);
    if (!res) {
      setCalcError(
        "Le calcul d'itinéraire est indisponible pour le moment. Réessaie, ou saisis la distance à la main et confirme-la."
      );
      return;
    }
    setRoute(res);
    setKmOneWay(String(res.kmOneWay));
    setDistanceSource('auto');
    setManualConfirmed(false);
  }

  async function submit() {
    setError('');
    if (!tripName.trim()) return setError('Donne un nom au déplacement.');
    if (!category) return setError('Choisis la catégorie concernée.');
    if (!tripDate) return setError('La date est obligatoire.');
    if (!departure.trim() || !arrival.trim())
      return setError("Les adresses de départ et d'arrivée sont obligatoires.");
    if (!vehicle) return setError('Choisis le minibus utilisé.');
    if (!kmValid)
      return setError("Calcule l'itinéraire ou saisis la distance aller.");
    if (!distanceValidated)
      return setError(
        "La distance n'est pas validée : calcule l'itinéraire, ou confirme la distance saisie à la main."
      );
    if (billFuel && price == null)
      return setError(
        "Aucun prix du gazole connu : actualise le prix dans l'onglet Carburant et véhicules."
      );
    if (!preview) return setError('Calcul du coût impossible.');

    setBusy(true);
    await onSubmit({
      tripName: tripName.trim(),
      category,
      purpose,
      vehicle,
      tripDate,
      departure: departure.trim(),
      arrival: arrival.trim(),
      departureLat: depPoint?.lat ?? null,
      departureLon: depPoint?.lon ?? null,
      arrivalLat: arrPoint?.lat ?? null,
      arrivalLon: arrPoint?.lon ?? null,
      roundTrip,
      distanceSource,
      durationMin: distanceSource === 'auto' ? route?.durationMin ?? null : null,
      routeSummary: distanceSource === 'auto' ? route?.summary || '' : '',
      fuelPrice: billFuel ? Number(price) : null,
      consumption: Number(params?.consumption) || 0,
      wearCostPerKm: Number(params?.wearCostPerKm) || 0,
      ...preview,
      reason: notes.trim(),
      driver: driver.trim(),
      obCount: obCount === '' ? null : Math.max(0, parseInt(obCount, 10) || 0),
      usbCount: usbCount === '' ? null : Math.max(0, parseInt(usbCount, 10) || 0),
    });
    setBusy(false);
  }

  const title = existing
    ? 'Modifier le déplacement'
    : duplicateFrom
    ? 'Dupliquer le déplacement'
    : 'Nouveau déplacement';

  const sectionTitle = (t) => (
    <p
      className="text-xs font-semibold uppercase mt-1"
      style={{ color: 'var(--ink-light)', letterSpacing: '0.03em' }}
    >
      {t}
    </p>
  );

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        style={{ maxWidth: 620 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>

        <h3 className="font-display text-lg">{title}</h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {sectionTitle('Informations du déplacement')}

          <div>
            <label>Nom du déplacement</label>
            <input
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              placeholder="Ex. Match M14 contre Besançon"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label>Catégorie</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">Choisir…</option>
                {TRIP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Date</label>
              <input
                type="date"
                value={tripDate}
                onChange={(e) => setTripDate(e.target.value)}
              />
            </div>
            <div>
              <label>Motif</label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              >
                {TRIP_PURPOSES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {sectionTitle('Itinéraire')}

          <AddressAutocomplete
            label="Adresse de départ"
            value={departure}
            point={depPoint}
            placeholder="Ex. Stade Raguin, Baume-les-Dames"
            onTextChange={(t) => {
              setDeparture(t);
              setDepPoint(null);
              resetRoute();
            }}
            onSelect={(s) => {
              setDeparture(s.label);
              setDepPoint(s);
              resetRoute();
            }}
          />

          <AddressAutocomplete
            label="Adresse d'arrivée"
            value={arrival}
            point={arrPoint}
            placeholder="Ex. Stade Léo Lagrange, Besançon"
            onTextChange={(t) => {
              setArrival(t);
              setArrPoint(null);
              resetRoute();
            }}
            onSelect={(s) => {
              setArrival(s.label);
              setArrPoint(s);
              resetRoute();
            }}
          />

          <button
            type="button"
            className="btn-primary"
            onClick={calculate}
            disabled={calcBusy}
            style={{ alignSelf: 'flex-start' }}
          >
            {calcBusy ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <RefreshCw size={14} />
            )}
            Calculer l'itinéraire
          </button>

          {calcError && (
            <p className="text-xs flex items-center gap-1" style={{ color: 'var(--red)' }}>
              <AlertTriangle size={12} />
              {calcError}
            </p>
          )}

          {route && distanceSource === 'auto' && (
            <div
              style={{
                border: '1px solid var(--line)',
                borderRadius: 8,
                padding: 12,
                background: 'var(--pitch-tint)',
              }}
            >
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs" style={{ color: 'var(--ink-light)' }}>
                    Aller
                  </p>
                  <p className="font-semibold">{formatKm(route.kmOneWay)}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--ink-light)' }}>
                    Aller-retour
                  </p>
                  <p className="font-semibold">
                    {formatKm(roundKm(route.kmOneWay * 2))}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--ink-light)' }}>
                    Durée (aller)
                  </p>
                  <p className="font-semibold">
                    {formatDuration(route.durationMin)}
                  </p>
                </div>
              </div>
              {route.summary && (
                <p className="text-xs mt-2" style={{ color: 'var(--ink-light)' }}>
                  Itinéraire : {route.summary}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label>Distance aller (km)</label>
              <input
                type="text"
                inputMode="decimal"
                value={kmOneWay}
                onChange={(e) => {
                  setKmOneWay(e.target.value);
                  setDistanceSource('manual');
                  setManualConfirmed(false);
                }}
                placeholder="Calculée automatiquement"
              />
            </div>
            <div style={{ alignSelf: 'end' }}>
              <TripTypeToggle value={roundTrip} onChange={setRoundTrip} />
            </div>
          </div>

          {distanceSource === 'manual' && kmValid && (
            <label
              className="flex items-center gap-2 text-sm"
              style={{ cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                style={{ width: 'auto' }}
                checked={manualConfirmed}
                onChange={(e) => setManualConfirmed(e.target.checked)}
              />
              Je confirme la distance saisie à la main ({formatKm(km)} aller)
            </label>
          )}

          {sectionTitle('Minibus')}

          <MinibusPicker
            value={vehicle}
            onChange={setVehicle}
            vehicles={vehicles}
            fuelPrice={fuelPrice}
            billFuel={billFuel}
          />

          <FuelBillingToggle value={billFuel} onChange={setBillFuel} />

          <TripCostBreakdown
            preview={preview}
            fuelPrice={price}
            roundTrip={roundTrip}
            billFuel={billFuel}
            note={
              keepOld && billFuel
                ? `Calcul d'origine conservé : gazole à ${formatFuelPrice(
                    price
                  )}.`
                : keepWear
                ? `Coût d'usure d'origine conservé : ${formatPerKm(
                    existing.wearCostPerKm
                  )}.`
                : !vehicle
                ? 'Choisis un minibus pour voir le coût.'
                : null
            }
          />

          <div>
            <label>Nombre de personnes par équipe</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs" style={{ color: 'var(--muted, #888)' }}>OB</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="0"
                  value={obCount}
                  onChange={(e) => setObCount(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </div>
              <div>
                <span className="text-xs" style={{ color: 'var(--muted, #888)' }}>USB</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="0"
                  value={usbCount}
                  onChange={(e) => setUsbCount(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </div>
            </div>
            {(obCount !== '' || usbCount !== '') && (
              <p className="text-xs mt-1" style={{ color: 'var(--muted, #888)' }}>
                Total : {(parseInt(obCount, 10) || 0) + (parseInt(usbCount, 10) || 0)} personne(s)
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label>Conducteur (optionnel)</label>
              <input
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
              />
            </div>
            <div>
              <label>Remarques (optionnel)</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={busy}
          >
            {busy ? 'Enregistrement…' : 'Enregistrer le déplacement'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TripDetailModal({ trip, onEdit, onDuplicate, onDelete, onCancel }) {
  const tripShares = computeTripShares(trip);
  const fuelBilled = isFuelBilled(trip);
  const rows = [
    ['Date', `${formatDateFR(trip.tripDate)} ${trip.tripDate.slice(0, 4)}`],
    ['Catégorie', trip.category || '—'],
    ['Motif', trip.purpose || '—'],
    ['Saison', seasonOf(trip.tripDate)],
    ['Départ', trip.departure],
    ['Arrivée', trip.arrival],
    [
      'Distance',
      `${formatKm(trip.kmOneWay)} aller${
        trip.roundTrip ? ` · ${formatKm(trip.kmTotal)} aller-retour` : ''
      }${trip.distanceSource === 'manual' ? ' (saisie à la main)' : ''}`,
    ],
    ['Durée estimée (aller)', formatDuration(trip.durationMin)],
    ['Itinéraire', trip.routeSummary || '—'],
    [
      'Minibus',
      `${MINIBUS_LABELS[trip.vehicle] || trip.vehicle}${
        trip.consumption != null ? ` · ${trip.consumption} L/100 km` : ''
      }`,
    ],
    ['Prix du gazole appliqué', fuelBilled ? formatFuelPrice(trip.fuelPrice) : '—'],
    [
      'Coût carburant',
      !fuelBilled
        ? 'Non facturé (usure seule)'
        : trip.fuelCost != null
        ? formatCurrency(trip.fuelCost)
        : '—',
    ],
    [
      "Coût d'usure",
      trip.wearCost != null
        ? `${formatCurrency(trip.wearCost)} (${formatPerKm(trip.wearCostPerKm)})`
        : '—',
    ],
    [
      'Effectifs',
      trip.obCount == null && trip.usbCount == null
        ? '—'
        : `OB : ${trip.obCount ?? 0} · USB : ${trip.usbCount ?? 0} · Total : ${
            (trip.obCount || 0) + (trip.usbCount || 0)
          }`,
    ],
    [
      'Part OB',
      tripShares.ob != null
        ? `${formatCurrency(tripShares.ob)} (${trip.obCount || 0} pers.)`
        : '—',
    ],
    [
      'Part USB',
      tripShares.usb != null
        ? `${formatCurrency(tripShares.usb)} (${trip.usbCount || 0} pers.)`
        : '—',
    ],
    ['Conducteur', trip.driver || '—'],
    ['Remarques', trip.reason || '—'],
    ['Saisi par', trip.createdBy || '—'],
  ];

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        style={{ maxWidth: 560 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>
        <h3 className="font-display text-lg pr-8">
          {trip.tripName || `${trip.departure} → ${trip.arrival}`}
        </h3>

        <div className="mt-3">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-4 text-sm py-1"
              style={{ borderBottom: '1px solid var(--line)' }}
            >
              <span style={{ color: 'var(--ink-light)', flexShrink: 0 }}>
                {label}
              </span>
              <span className="text-right">{value}</span>
            </div>
          ))}
          <div className="flex justify-between mt-3">
            <strong>Coût total</strong>
            <strong className="score" style={{ fontSize: 22 }}>
              {formatCurrency(trip.totalCost)}
            </strong>
          </div>
        </div>

        <div className="flex justify-between gap-2 mt-5 flex-wrap">
          <button
            className="btn-secondary"
            style={{ color: 'var(--red)' }}
            onClick={onDelete}
          >
            <Trash2 size={14} />
            Supprimer
          </button>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={onDuplicate}>
              <Copy size={14} />
              Dupliquer
            </button>
            <button className="btn-primary" onClick={onEdit}>
              <Pencil size={14} />
              Modifier
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Export PDF des déplacements ---------- */

let usbLogoCache;

async function loadUsbLogo() {
  if (usbLogoCache !== undefined) return usbLogoCache;
  try {
    const res = await fetch('/logo-usb.png');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    usbLogoCache = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.warn('Logo indisponible pour le PDF', e);
    usbLogoCache = null;
  }
  return usbLogoCache;
}

function pdfMoney(n) {
  return `${(Number(n) || 0).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`.replace(/ | /g, ' ');
}

function pdfKm(n) {
  return `${(Number(n) || 0).toLocaleString('fr-FR', {
    maximumFractionDigits: 1,
  })} km`.replace(/ | /g, ' ');
}

function buildTripsPdf({ trips, periodLabel, filtersLabel, seasonLabel, logo }) {
  const doc = new jsPDF({ orientation: 'landscape', format: 'a4' });
  const W = 297;
  const H = 210;
  const M = 12;
  const YELLOW = [227, 177, 0];
  const YELLOW_SOFT = [252, 243, 205];
  const CREAM = [248, 246, 239];
  const BLACK = [20, 20, 20];
  const GREY = [110, 110, 110];
  const LINE = [226, 222, 208];
  const bottom = H - 16;

  function drawPageHeader(title, subtitle) {
    doc.setFillColor(...BLACK);
    doc.rect(0, 0, W, 30, 'F');
    doc.setFillColor(...YELLOW);
    doc.rect(0, 30, W, 1.6, 'F');
    let titleX = M;
    if (logo) {
      try {
        doc.addImage(logo, 'PNG', M, 4, 35, 22);
        titleX = M + 40;
      } catch (e) {
        console.warn(e);
      }
    }
    doc.setTextColor(...YELLOW);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(title, titleX, 13);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(subtitle, titleX, 20);
    if (filtersLabel) doc.text(filtersLabel, titleX, 25);
    const generated = `Document généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    doc.text(generated, W - M, 20, { align: 'right' });
  }

  drawPageHeader(
    "Gestion de l'entente",
    `Récapitulatif des déplacements · Période : ${periodLabel}`
  );

  // ---------- Tableau ----------
  const cols = [
    { key: 'date', label: 'Date', w: 19 },
    { key: 'cat', label: 'Catégorie', w: 20 },
    { key: 'dest', label: 'Destination', w: 52 },
    { key: 'veh', label: 'Minibus', w: 18, center: true },
    { key: 'ob', label: 'OB', w: 10, center: true },
    { key: 'usb', label: 'USB', w: 11, center: true },
    { key: 'km', label: 'Distance A/R', w: 23, right: true },
    { key: 'fuel', label: 'Carburant', w: 21, right: true },
    { key: 'wear', label: 'Usure', w: 20, right: true },
    { key: 'total', label: 'Total', w: 24, right: true },
    { key: 'partOb', label: 'Part OB', w: 27, right: true },
    { key: 'partUsb', label: 'Part USB', w: 27, right: true },
  ];
  // Séparateurs verticaux entre les groupes de colonnes
  const groupStarts = new Set(['veh', 'km', 'total', 'partOb']);
  const tableW = cols.reduce((s, c) => s + c.w, 0);
  const x0 = (W - tableW) / 2;
  const colX = {};
  {
    let x = x0;
    cols.forEach((c) => {
      colX[c.key] = x;
      x += c.w;
    });
  }
  const tableStarts = [];
  let y = 40;

  function cellText(c, text, ty) {
    if (c.center) {
      doc.text(text, colX[c.key] + c.w / 2, ty, { align: 'center' });
    } else if (c.right) {
      doc.text(text, colX[c.key] + c.w - 2.5, ty, { align: 'right' });
    } else {
      doc.text(text, colX[c.key] + 2.5, ty);
    }
  }

  function drawHeader() {
    tableStarts.push({ page: doc.getNumberOfPages(), y });
    doc.setFillColor(...BLACK);
    doc.roundedRect(x0, y, tableW, 9, 2, 2, 'F');
    doc.rect(x0, y + 5, tableW, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    cols.forEach((c) => {
      doc.setTextColor(
        ...(['total', 'partOb', 'partUsb'].includes(c.key) ? YELLOW : [255, 255, 255])
      );
      cellText(c, c.label.toUpperCase(), y + 5.9);
    });
    y += 9;
    doc.setFont('helvetica', 'normal');
  }

  function drawGroupLines(top, h) {
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    cols.forEach((c) => {
      if (groupStarts.has(c.key)) doc.line(colX[c.key], top, colX[c.key], top + h);
    });
  }

  drawHeader();

  const totals = { km: 0, fuel: 0, wear: 0, total: 0, ob: 0, usb: 0 };
  const shareTotals = sumTripShares(trips);

  if (trips.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(...GREY);
    doc.text('Aucun déplacement sur cette période.', x0 + 3, y + 7);
    y += 12;
  }

  trips.forEach((t, i) => {
    // Destination : nom du déplacement en gras, lieu en dessous en gris
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    const destTitle = doc.splitTextToSize(t.tripName || t.arrival || '—', cols[2].w - 5)[0];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    const destSub = t.tripName
      ? doc.splitTextToSize(t.arrival || '', cols[2].w - 5)[0]
      : '';
    const rowH = destSub ? 9 : 7;
    if (y + rowH > bottom) {
      doc.addPage();
      y = 14;
      drawHeader();
    }
    // Fond de ligne : zébrage + colonnes de résultat teintées
    if (i % 2 === 1) {
      doc.setFillColor(...CREAM);
      doc.rect(x0, y, tableW, rowH, 'F');
    }
    doc.setFillColor(...(i % 2 === 1 ? [249, 236, 186] : YELLOW_SOFT));
    doc.rect(colX.total, y, cols.find((c) => c.key === 'total').w, rowH, 'F');
    drawGroupLines(y, rowH);

    const shares = computeTripShares(t);
    totals.km += t.kmTotal;
    totals.fuel += t.fuelCost || 0;
    totals.wear += t.wearCost || 0;
    totals.total += t.totalCost;
    totals.ob += t.obCount || 0;
    totals.usb += t.usbCount || 0;
    const values = {
      date: formatDateShortFR(t.tripDate),
      cat: t.category || '—',
      dest: destTitle,
      ob: t.obCount != null ? String(t.obCount) : '—',
      usb: t.usbCount != null ? String(t.usbCount) : '—',
      km: pdfKm(t.kmTotal),
      fuel: !isFuelBilled(t)
        ? 'Non fact.'
        : t.fuelCost != null
        ? pdfMoney(t.fuelCost)
        : '—',
      wear: t.wearCost != null ? pdfMoney(t.wearCost) : '—',
      total: pdfMoney(t.totalCost),
      partOb: shares.ob != null ? pdfMoney(shares.ob) : '—',
      partUsb: shares.usb != null ? pdfMoney(shares.usb) : '—',
    };
    const ty = y + rowH / 2 + 1.1;
    cols.forEach((c) => {
      if (c.key === 'veh') {
        // Pastille du minibus
        const label = MINIBUS_LABELS[t.vehicle] || t.vehicle;
        const pw = c.w - 4;
        const py = y + rowH / 2 - 2.4;
        doc.setFillColor(...(t.vehicle === 'recent' ? BLACK : YELLOW));
        doc.roundedRect(colX.veh + 2, py, pw, 4.8, 2.4, 2.4, 'F');
        doc.setTextColor(...(t.vehicle === 'recent' ? YELLOW : BLACK));
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.text(label, colX.veh + c.w / 2, py + 3.3, { align: 'center' });
        return;
      }
      const strong = ['total', 'partOb', 'partUsb'].includes(c.key);
      doc.setFont('helvetica', strong || c.key === 'dest' ? 'bold' : 'normal');
      doc.setFontSize(8.5);
      if (c.key === 'fuel' && values.fuel === 'Non fact.') {
        doc.setTextColor(...GREY);
        doc.setFont('helvetica', 'italic');
      } else if (['date', 'cat'].includes(c.key)) {
        doc.setTextColor(70, 70, 70);
      } else {
        doc.setTextColor(...BLACK);
      }
      if (c.key === 'dest') {
        if (destSub) {
          doc.text(destTitle, colX.dest + 2.5, y + 3.9);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(...GREY);
          doc.text(destSub, colX.dest + 2.5, y + 7.3);
        } else {
          doc.text(destTitle, colX.dest + 2.5, ty);
        }
      } else {
        cellText(c, values[c.key], ty);
      }
    });
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(x0, y + rowH, x0 + tableW, y + rowH);
    y += rowH;
  });

  // Ligne de total
  if (y + 10 > bottom) {
    doc.addPage();
    y = 14;
  }
  doc.setFillColor(...BLACK);
  doc.roundedRect(x0, y, tableW, 10, 2, 2, 'F');
  doc.rect(x0, y, tableW, 4, 'F');
  doc.setTextColor(...YELLOW);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(
    `TOTAL · ${trips.length} déplacement${trips.length > 1 ? 's' : ''}`,
    x0 + 2.5,
    y + 6.4
  );
  const totalValues = {
    ob: String(totals.ob),
    usb: String(totals.usb),
    km: pdfKm(totals.km),
    fuel: pdfMoney(totals.fuel),
    wear: pdfMoney(totals.wear),
    total: pdfMoney(totals.total),
    partOb: pdfMoney(shareTotals.ob),
    partUsb: pdfMoney(shareTotals.usb),
  };
  cols.forEach((c) => {
    const v = totalValues[c.key];
    if (!v) return;
    doc.setTextColor(...(['total', 'partOb', 'partUsb'].includes(c.key) ? YELLOW : [255, 255, 255]));
    cellText(c, v, y + 6.4);
  });
  y += 10;

  // Cadre fin autour du tableau, sur chaque page
  const endPage = doc.getNumberOfPages();
  tableStarts.forEach((s, idx) => {
    const last = idx === tableStarts.length - 1;
    doc.setPage(s.page);
    const endY = last ? y : bottom;
    doc.setDrawColor(...BLACK);
    doc.setLineWidth(0.3);
    doc.roundedRect(x0, s.y, tableW, endY - s.y, 2, 2, 'S');
  });
  doc.setPage(endPage);
  y += 8;

  // ---------- Récapitulatif : cartes ----------
  const cards = [
    { label: 'Déplacements', value: String(trips.length), sub: `${totals.ob + totals.usb} pers. (${totals.ob} OB / ${totals.usb} USB)` },
    { label: 'Kilométrage total', value: pdfKm(totals.km), sub: `Carburant ${pdfMoney(totals.fuel)} · Usure ${pdfMoney(totals.wear)}` },
    { label: 'Coût global', value: pdfMoney(totals.total), sub: 'Carburant + usure', dark: true },
    { label: 'Part USB', value: pdfMoney(shareTotals.usb), sub: 'Au prorata des effectifs', accent: true },
    { label: 'Part OB', value: pdfMoney(shareTotals.ob), sub: 'Au prorata des effectifs', accent: true },
  ];
  const cardH = 22;
  const gap = 4;
  const cardW = (tableW - gap * (cards.length - 1)) / cards.length;
  // Les cartes ne s'affichent que si elles tiennent sous le tableau : les
  // montants sont de toute façon repris sur la page de validation.
  const showCards = y + cardH + (shareTotals.unassigned > 0 ? 6 : 0) <= bottom;
  if (showCards) cards.forEach((c, i) => {
    const cx = x0 + i * (cardW + gap);
    if (c.dark) {
      doc.setFillColor(...BLACK);
    } else if (c.accent) {
      doc.setFillColor(...YELLOW_SOFT);
    } else {
      doc.setFillColor(...CREAM);
    }
    doc.roundedRect(cx, y, cardW, cardH, 2.5, 2.5, 'F');
    doc.setFillColor(...YELLOW);
    doc.rect(cx, y + 3, 1.2, cardH - 6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...(c.dark ? YELLOW : GREY));
    doc.text(c.label.toUpperCase(), cx + 5, y + 6);
    doc.setFontSize(14);
    doc.setTextColor(...(c.dark ? [255, 255, 255] : BLACK));
    doc.text(c.value, cx + 5, y + 13.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...(c.dark ? [200, 200, 200] : GREY));
    doc.text(doc.splitTextToSize(c.sub, cardW - 7)[0], cx + 5, y + 18.5);
  });
  if (showCards) y += cardH;
  if (shareTotals.unassigned > 0 && y + 6 <= bottom) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...GREY);
    doc.text(
      `Non réparti (effectifs non saisis) : ${pdfMoney(shareTotals.unassigned)}`,
      x0,
      y + 5
    );
  }

  // ---------- Page : méthode de calcul et validation ----------
  doc.addPage();
  drawPageHeader(
    'Méthode de calcul et validation',
    `Récapitulatif des déplacements · Période : ${periodLabel}`
  );

  const colW = 130;
  const lx = M + 2;
  const rx = W - M - 2 - colW;
  let ly = 42;

  function sectionTitle(n, title, x, yy) {
    doc.setFillColor(...YELLOW);
    doc.circle(x + 3, yy - 1.3, 3, 'F');
    doc.setTextColor(...BLACK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(String(n), x + 3, yy, { align: 'center' });
    doc.setFontSize(10.5);
    doc.text(title, x + 8, yy);
  }

  function paragraph(text, x, yy, w) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(50, 50, 50);
    const lines = doc.splitTextToSize(text, w);
    doc.text(lines, x, yy, { lineHeightFactor: 1.3 });
    return yy + lines.length * 8.8 * 0.3528 * 1.3;
  }

  // Tarifs réellement appliqués aux déplacements de la période
  const rates = [];
  trips.forEach((t) => {
    if (!isFuelBilled(t) || t.consumption == null || t.fuelPrice == null) return;
    const key = `${t.vehicle}|${t.consumption}|${t.fuelPrice}|${t.wearCostPerKm}`;
    if (rates.some((r) => r.key === key)) return;
    const fuelPerKm = (Number(t.consumption) / 100) * Number(t.fuelPrice);
    rates.push({
      key,
      vehicle: MINIBUS_LABELS[t.vehicle] || t.vehicle,
      consumption: Number(t.consumption),
      fuelPrice: Number(t.fuelPrice),
      fuelPerKm,
      wear: Number(t.wearCostPerKm) || 0,
      total: fuelPerKm + (Number(t.wearCostPerKm) || 0),
    });
  });
  const fmt = (n, d) =>
    Number(n).toLocaleString('fr-FR', {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    });

  sectionTitle(1, 'Distance parcourue', lx, ly);
  ly = paragraph(
    "La distance est calculée par itinéraire routier (Géoplateforme IGN, OpenStreetMap en secours) entre le lieu de départ et la destination, puis doublée pour un aller-retour.",
    lx + 8,
    ly + 5,
    colW - 8
  );
  ly += 5;

  sectionTitle(2, 'Coût au kilomètre', lx, ly);
  ly = paragraph(
    "Carburant au km = (consommation ÷ 100) × prix du gazole. On y ajoute un forfait d'usure et d'entretien du minibus. Exemple : 8 L/100 km × 2 €/L = 16 € pour 100 km, soit 0,16 €/km.",
    lx + 8,
    ly + 5,
    colW - 8
  );
  ly += 2;

  // Petit tableau des tarifs appliqués
  if (rates.length) {
    const rc = [
      { label: 'Minibus', w: 22 },
      { label: 'Conso.', w: 22, right: true },
      { label: 'Gazole', w: 22, right: true },
      { label: 'Carburant/km', w: 22, right: true },
      { label: 'Usure/km', w: 17, right: true },
      { label: 'Total/km', w: 17, right: true },
    ];
    const rw = rc.reduce((s, c) => s + c.w, 0);
    const rxx = lx + 8;
    doc.setFillColor(...BLACK);
    doc.roundedRect(rxx, ly, rw, 6.5, 1.5, 1.5, 'F');
    doc.rect(rxx, ly + 3, rw, 3.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    let cx = rxx;
    rc.forEach((c) => {
      doc.text(c.label, c.right ? cx + c.w - 2 : cx + 2, ly + 4.4, { align: c.right ? 'right' : 'left' });
      cx += c.w;
    });
    ly += 6.5;
    rates.slice(0, 6).forEach((r, i) => {
      if (i % 2 === 1) {
        doc.setFillColor(...CREAM);
        doc.rect(rxx, ly, rw, 6, 'F');
      }
      const vals = [
        r.vehicle,
        `${fmt(r.consumption, 1)} L/100`,
        `${fmt(r.fuelPrice, 3)} €/L`,
        `${fmt(r.fuelPerKm, 3)} €`,
        `${fmt(r.wear, 2)} €`,
        `${fmt(r.total, 3)} €`,
      ];
      doc.setFontSize(8);
      doc.setTextColor(...BLACK);
      cx = rxx;
      rc.forEach((c, j) => {
        doc.setFont('helvetica', j === rc.length - 1 ? 'bold' : 'normal');
        doc.text(vals[j], c.right ? cx + c.w - 2 : cx + 2, ly + 4.1, { align: c.right ? 'right' : 'left' });
        cx += c.w;
      });
      ly += 6;
    });
    doc.setDrawColor(...BLACK);
    doc.setLineWidth(0.3);
    doc.roundedRect(rxx, ly - 6.5 - 6 * Math.min(rates.length, 6), rw, 6.5 + 6 * Math.min(rates.length, 6), 1.5, 1.5, 'S');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(...GREY);
    doc.text('Tarifs par km appliqués aux déplacements de la période.', rxx, ly + 4);
    ly += 6;
  }
  ly += 5;

  sectionTitle(3, 'Coût d’un déplacement', lx, ly);
  ly = paragraph(
    "Coût = distance A/R × coût au km (carburant + usure). Pour un déplacement « usure seule », le carburant n'est pas facturé.",
    lx + 8,
    ly + 5,
    colW - 8
  );
  ly += 5;

  sectionTitle(4, 'Répartition OB / USB', lx, ly);
  ly = paragraph(
    "Chaque déplacement est partagé au prorata des joueurs transportés : Part OB = coût × joueurs OB ÷ (joueurs OB + joueurs USB). La part USB est le reste.",
    lx + 8,
    ly + 5,
    colW - 8
  );
  const ex =
    trips.find((t) => t.obCount > 0 && t.usbCount > 0 && t.totalCost > 0) ||
    trips.find((t) => (t.obCount || 0) + (t.usbCount || 0) > 0 && t.totalCost > 0);
  if (ex) {
    const s = computeTripShares(ex);
    ly = paragraph(
      `Exemple : ${pdfMoney(ex.totalCost)} avec ${ex.obCount || 0} OB et ${ex.usbCount || 0} USB, soit OB ${pdfMoney(s.ob)} et USB ${pdfMoney(s.usb)}.`,
      lx + 8,
      ly + 1,
      colW - 8
    );
  }

  // Colonne de droite : montants et signatures
  let ry = 42;
  doc.setFillColor(...BLACK);
  doc.roundedRect(rx, ry - 5, colW, 30, 2.5, 2.5, 'F');
  doc.setTextColor(...YELLOW);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('MONTANTS À VALIDER', rx + 5, ry + 1);
  const amounts = [
    ['Coût global', pdfMoney(totals.total)],
    ['Part USB', pdfMoney(shareTotals.usb)],
    ['Part OB', pdfMoney(shareTotals.ob)],
  ];
  amounts.forEach(([label, value], i) => {
    const ax = rx + 5 + i * ((colW - 10) / 3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(200, 200, 200);
    doc.text(label, ax, ry + 9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...(i === 0 ? [255, 255, 255] : YELLOW));
    doc.text(value, ax, ry + 16);
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(200, 200, 200);
  doc.text(`${trips.length} déplacement${trips.length > 1 ? 's' : ''} · ${pdfKm(totals.km)} · ${totals.ob + totals.usb} pers. (${totals.ob} OB / ${totals.usb} USB) · carburant ${pdfMoney(totals.fuel)} · usure ${pdfMoney(totals.wear)}`, rx + 5, ry + 22);
  ry += 32;

  ry = paragraph(
    "Les représentants de l'US Baumoise (USB) et de l'OB reconnaissent avoir pris connaissance du présent récapitulatif et de sa méthode de calcul, et en approuvent les montants.",
    rx,
    ry,
    colW
  );
  ry += 3;

  const sigW = (colW - 6) / 2;
  const sigH = bottom - ry - 2;
  [
    ['Pour l’US Baumoise (USB)', pdfMoney(shareTotals.usb)],
    ['Pour l’OB', pdfMoney(shareTotals.ob)],
  ].forEach(([who, amount], i) => {
    const sx = rx + i * (sigW + 6);
    doc.setDrawColor(...BLACK);
    doc.setLineWidth(0.3);
    doc.roundedRect(sx, ry, sigW, sigH, 2, 2, 'S');
    doc.setFillColor(...YELLOW);
    doc.roundedRect(sx, ry, sigW, 8, 2, 2, 'F');
    doc.rect(sx, ry + 4, sigW, 4, 'F');
    doc.setTextColor(...BLACK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(who, sx + 3, ry + 5.4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...GREY);
    doc.text(`Part à régler : ${amount}`, sx + 3, ry + 13);
    const fields = ['Nom et qualité', 'Date'];
    fields.forEach((f, k) => {
      const fy = ry + 21 + k * 9;
      doc.setTextColor(...GREY);
      doc.text(`${f} :`, sx + 3, fy);
      doc.setDrawColor(...LINE);
      doc.line(sx + 24, fy + 0.5, sx + sigW - 3, fy + 0.5);
    });
    doc.setTextColor(...GREY);
    doc.text('Signature, précédée de « Lu et approuvé » :', sx + 3, ry + 39);
  });

  // Bas de page sur chaque page
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFillColor(...BLACK);
    doc.rect(0, H - 9, W, 9, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text("US Baumoise Rugby · Gestion de l'entente", M, H - 3.5);
    doc.setTextColor(...YELLOW);
    doc.text(`Saison ${seasonLabel}`, W / 2, H - 3.5, { align: 'center' });
    doc.setTextColor(255, 255, 255);
    doc.text(`Page ${p} / ${pages}`, W - M, H - 3.5, { align: 'right' });
  }

  return doc;
}

function MinibusPicker({ value, onChange, vehicles, fuelPrice, billFuel = true }) {
  return (
    <div>
      <label>Minibus</label>
      <div className="flex gap-2">
        {MINIBUS_IDS.map((id) => {
          const active = value === id;
          const v = vehicles.find((x) => x.id === id);
          const perKm = billFuel
            ? computeCostPerKm(v, fuelPrice)
            : { totalPerKm: Number(v?.wearCostPerKm) || 0 };
          return (
            <button
              key={id}
              type="button"
              className="btn-secondary"
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                background: active ? 'var(--ink)' : 'var(--white)',
                color: active ? 'var(--white)' : 'var(--ink)',
              }}
              onClick={() => onChange(id)}
            >
              <span className="flex items-center gap-1">
                <Bus size={14} />
                {MINIBUS_LABELS[id]}
              </span>
              <span className="text-xs" style={{ opacity: 0.75 }}>
                {formatPerKm(perKm.totalPerKm)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TripTypeToggle({ value, onChange }) {
  return (
    <div className="flex gap-2">
      {[
        { v: false, label: 'Aller simple' },
        { v: true, label: 'Aller-retour' },
      ].map((opt) => {
        const active = value === opt.v;
        return (
          <button
            key={opt.label}
            type="button"
            className="btn-secondary"
            style={{
              flex: 1,
              background: active ? 'var(--ink)' : 'var(--white)',
              color: active ? 'var(--white)' : 'var(--ink)',
            }}
            onClick={() => onChange(opt.v)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function TripCostBreakdown({ preview, fuelPrice, note, roundTrip, billFuel = true }) {
  const rows = [
    ['Distance aller', preview ? formatKm(preview.kmOneWay) : '—'],
  ];
  if (roundTrip !== false) {
    rows.push(['Distance retour', preview ? formatKm(preview.kmOneWay) : '—']);
  }
  rows.push(
    ['Distance totale', preview ? formatKm(preview.kmTotal) : '—'],
    ['Prix du gazole utilisé', billFuel ? formatFuelPrice(fuelPrice) : '—'],
    [
      'Coût carburant',
      !billFuel
        ? 'Non facturé'
        : preview
        ? formatCurrency(preview.fuelCost)
        : '—',
    ],
    ["Coût d'usure", preview ? formatCurrency(preview.wearCost) : '—']
  );
  return (
    <div
      style={{
        border: '1px solid var(--line)',
        borderRadius: 8,
        padding: 12,
      }}
    >
      {billFuel && fuelPrice == null && (
        <p className="text-xs mb-2" style={{ color: 'var(--red)' }}>
          Prix du gazole inconnu : le coût ne peut pas être calculé.
        </p>
      )}
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between text-sm mt-1">
          <span>{label}</span>
          <span>{value}</span>
        </div>
      ))}
      <div
        className="flex justify-between mt-2 pt-2"
        style={{ borderTop: '1px solid var(--line)' }}
      >
        <strong>Coût total du déplacement</strong>
        <strong>{preview ? formatCurrency(preview.totalCost) : '—'}</strong>
      </div>
      {note && (
        <p className="text-xs mt-2" style={{ color: 'var(--ink-light)' }}>
          {note}
        </p>
      )}
    </div>
  );
}

function VehicleParamsModal({ vehicle, onSubmit, onCancel }) {
  const [consumption, setConsumption] = useState(
    String(vehicle.consumption ?? '')
  );
  const [wear, setWear] = useState(String(vehicle.wearCostPerKm ?? ''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const c = Number(consumption.replace(',', '.'));
    const w = Number(wear.replace(',', '.'));
    if (!Number.isFinite(c) || c <= 0 || c > 40) {
      setError('Consommation invalide (en L/100 km).');
      return;
    }
    if (!Number.isFinite(w) || w < 0 || w > 5) {
      setError("Coût d'usure invalide (en €/km).");
      return;
    }
    setBusy(true);
    await onSubmit({ consumption: c, wearCostPerKm: w });
    setBusy(false);
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>
        <h3 className="font-display text-lg">{vehicle.name}</h3>
        <p className="text-xs mt-1" style={{ color: 'var(--ink-light)' }}>
          Carburant : {vehicle.fuel || 'Diesel'}
        </p>
        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div>
            <label>Consommation moyenne (L/100 km)</label>
            <input
              type="text"
              inputMode="decimal"
              value={consumption}
              onChange={(e) => setConsumption(e.target.value)}
            />
          </div>
          <div>
            <label>Coût d'usure et d'entretien (€/km)</label>
            <input
              type="text"
              inputMode="decimal"
              value={wear}
              onChange={(e) => setWear(e.target.value)}
            />
          </div>
          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={busy}
          >
            {busy ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function FuelSourceModal({ settings, onSubmit, onCancel }) {
  const [mode, setMode] = useState(settings?.priceMode || 'national');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(
    settings?.stationId
      ? {
          id: settings.stationId,
          name: settings.stationName,
          address: settings.stationAddress,
          cp: settings.stationCp,
          city: settings.stationCity,
        }
      : null
  );
  const [manualPrice, setManualPrice] = useState(
    settings?.manualPrice != null ? String(settings.manualPrice) : ''
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function runSearch(coords) {
    setError('');
    setSearching(true);
    setResults(null);
    try {
      let args = { p_query: query.trim() || null };
      if (coords) {
        args = { p_lat: coords.lat, p_lon: coords.lon };
      } else if (query.trim() && !/^\d{2,5}$/.test(query.trim())) {
        // Ville : on cherche les stations autour de la commune.
        const place = await geocodePlace(query.trim());
        if (place) args = { p_lat: place.lat, p_lon: place.lon };
      }
      const { data, error: rpcError } = await supabase.rpc(
        'search_fuel_stations',
        args
      );
      if (rpcError) throw rpcError;
      setResults(data || []);
    } catch (e) {
      console.error(e);
      setError(
        'Recherche impossible pour le moment (service des prix des carburants indisponible).'
      );
    }
    setSearching(false);
  }

  function aroundMe() {
    if (!navigator.geolocation) {
      setError("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    setSearching(true);
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        runSearch({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        }),
      () => {
        setSearching(false);
        setError("Impossible d'obtenir ta position.");
      },
      { timeout: 10000 }
    );
  }

  async function submit() {
    setError('');
    if (mode === 'station' && !selected) {
      setError('Choisis une station dans la liste.');
      return;
    }
    let price = null;
    if (mode === 'manual') {
      price = Number(manualPrice.replace(',', '.'));
      if (!Number.isFinite(price) || price < 0.5 || price > 5) {
        setError('Prix du gazole invalide (en €/L, ex. 1,789).');
        return;
      }
    }
    setBusy(true);
    await onSubmit({ mode, station: selected, manualPrice: price });
    setBusy(false);
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-btn"
          style={{ position: 'absolute', top: 14, right: 14 }}
          onClick={onCancel}
        >
          <X size={14} />
        </button>
        <h3 className="font-display text-lg">Prix du gazole utilisé</h3>

        <div
          className="mt-4"
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <div className="flex gap-2 flex-wrap">
            {['national', 'station', 'manual'].map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  className="btn-secondary"
                  style={{
                    flex: 1,
                    background: active ? 'var(--ink)' : 'var(--white)',
                    color: active ? 'var(--white)' : 'var(--ink)',
                  }}
                  onClick={() => setMode(m)}
                >
                  {FUEL_SOURCE_LABELS[m]}
                </button>
              );
            })}
          </div>

          {mode === 'national' && (
            <p className="text-sm" style={{ color: 'var(--ink-light)' }}>
              Moyenne de toutes les stations de France (données officielles
              du gouvernement), actualisée chaque jour.
            </p>
          )}

          {mode === 'manual' && (
            <div>
              <label>Prix du gazole (€/L)</label>
              <input
                type="text"
                inputMode="decimal"
                value={manualPrice}
                onChange={(e) => setManualPrice(e.target.value)}
                placeholder="Ex. 1,789"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--ink-light)' }}>
                Ce prix reste utilisé tant que tu ne repasses pas en
                automatique.
              </p>
            </div>
          )}

          {mode === 'station' && (
            <>
              {selected && (
                <div
                  style={{
                    border: '1px solid var(--line)',
                    borderRadius: 8,
                    padding: 10,
                  }}
                >
                  <p className="text-xs" style={{ color: 'var(--ink-light)' }}>
                    Station sélectionnée
                  </p>
                  <p className="text-sm font-medium">
                    {selected.address}
                  </p>
                  <p className="text-xs">
                    {selected.cp} {selected.city}
                  </p>
                </div>
              )}

              <div>
                <label>Rechercher par ville ou code postal</label>
                <div className="flex gap-2">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') runSearch();
                    }}
                    placeholder="Ex. Baume-les-Dames ou 25110"
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => runSearch()}
                    disabled={searching || !query.trim()}
                    style={{ flexShrink: 0 }}
                  >
                    <Search size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  className="text-xs mt-2"
                  style={{
                    color: 'var(--pitch)',
                    textDecoration: 'underline',
                  }}
                  onClick={aroundMe}
                  disabled={searching}
                >
                  Stations autour de moi
                </button>
              </div>

              {searching && (
                <div className="flex justify-center py-3">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              )}

              {results && results.length === 0 && (
                <p className="text-sm" style={{ color: 'var(--ink-light)' }}>
                  Aucune station avec un prix du gazole trouvée.
                </p>
              )}

              {results && results.length > 0 && (
                <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                  {results.map((st) => {
                    const active = selected?.id === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        className="w-full text-left flex items-center gap-3 py-2 px-2"
                        style={{
                          borderBottom: '1px solid var(--line)',
                          background: active
                            ? 'var(--red-tint)'
                            : 'transparent',
                          borderRadius: 6,
                        }}
                        onClick={() =>
                          setSelected({
                            ...st,
                            name: `Station ${st.city || ''}`.trim(),
                          })
                        }
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {st.address}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: 'var(--ink-light)' }}
                          >
                            {st.cp} {st.city} · maj{' '}
                            {formatDateTimeFR(st.price_date)}
                          </p>
                        </div>
                        <strong className="text-sm">
                          {formatFuelPrice(st.price)}
                        </strong>
                        {active && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {error && (
            <p className="text-xs" style={{ color: 'var(--red)' }}>
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-5">
          <button className="btn-secondary" onClick={onCancel}>
            Annuler
          </button>
          <button
            className="btn-primary"
            onClick={submit}
            disabled={busy}
          >
            {busy ? 'Enregistrement…' : 'Valider'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TripCalculator({ vehicles, fuelPrice, onSave }) {
  const [vehicle, setVehicle] = useState('recent');
  const [km, setKm] = useState('');
  const [roundTrip, setRoundTrip] = useState(true);
  const [billFuel, setBillFuel] = useState(true);

  const v = vehicles.find((x) => x.id === vehicle);
  const n = Number(String(km).replace(',', '.'));
  const preview =
    Number.isFinite(n) && n > 0
      ? computeMinibusTrip(n, roundTrip, v, fuelPrice, billFuel)
      : null;

  return (
    <div
      className="stat-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <MinibusPicker
        value={vehicle}
        onChange={setVehicle}
        vehicles={vehicles}
        fuelPrice={fuelPrice}
        billFuel={billFuel}
      />
      <FuelBillingToggle value={billFuel} onChange={setBillFuel} />
      <div>
        <label>Distance aller (km)</label>
        <input
          type="text"
          inputMode="decimal"
          value={km}
          onChange={(e) => setKm(e.target.value)}
          placeholder="Ex. 100"
        />
      </div>
      <TripTypeToggle value={roundTrip} onChange={setRoundTrip} />
      <TripCostBreakdown
        preview={preview}
        fuelPrice={fuelPrice}
        roundTrip={roundTrip}
        billFuel={billFuel}
      />
      <div className="flex justify-end">
        <button
          className="btn-primary"
          disabled={!preview}
          onClick={() =>
            onSave({ vehicle, kmOneWay: n, roundTrip, billFuel })
          }
        >
          <Plus size={14} />
          Enregistrer ce déplacement
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   CANVAS DE WORKFLOW
========================================================= */

const WORKFLOW_ZOOM_MIN = 0.4;
const WORKFLOW_ZOOM_MAX = 2.5;
const WORKFLOW_CANVAS_W = 4000;
const WORKFLOW_CANVAS_H = 3000;
const WORKFLOW_HANDLE_SIDES = [
  'top',
  'right',
  'bottom',
  'left',
];

function clipToBox(cx, cy, halfW, halfH, dx, dy) {
  if (dx === 0 && dy === 0) return { x: cx, y: cy };

  const scaleX =
    dx !== 0 ? halfW / Math.abs(dx) : Infinity;

  const scaleY =
    dy !== 0 ? halfH / Math.abs(dy) : Infinity;

  const scale = Math.min(scaleX, scaleY);

  return { x: cx + dx * scale, y: cy + dy * scale };
}

function WorkflowCanvas({
  nodes,
  edges,
  tasksById,
  getMemberColor,
  onMoveNode,
  onAddEdge,
  onDeleteEdge,
  onRemoveNode,
  onUpdateNoteContent,
  onAddNote,
}) {
  const wrapRef = useRef(null);
  const nodeElRefs = useRef({});

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 60, y: 40 });
  const [nodeSizes, setNodeSizes] = useState({});
  const [dragNode, setDragNode] = useState(null);
  const [livePositions, setLivePositions] = useState(
    {}
  );
  const [panState, setPanState] = useState(null);
  const [connectFrom, setConnectFrom] = useState(null);
  const [pointer, setPointer] = useState(null);
  const [selectedEdgeId, setSelectedEdgeId] =
    useState(null);
  const [editingNoteId, setEditingNoteId] =
    useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  const stateRef = useRef({});

  stateRef.current = {
    dragNode,
    connectFrom,
    zoom,
    pan,
    edges,
    panState,
  };

  useEffect(() => {
    const next = {};
    let changed =
      Object.keys(nodeSizes).length !== nodes.length;

    nodes.forEach((n) => {
      const el = nodeElRefs.current[n.id];
      const w = el ? el.offsetWidth : 200;
      const h = el ? el.offsetHeight : 70;

      next[n.id] = { w, h };

      const prev = nodeSizes[n.id];

      if (!prev || prev.w !== w || prev.h !== h) {
        changed = true;
      }
    });

    if (changed) setNodeSizes(next);
    // eslint-disable-next-line
  }, [nodes]);

  function getPos(node) {
    return (
      livePositions[node.id] || {
        x: node.posX,
        y: node.posY,
      }
    );
  }

  function getBox(node) {
    const pos = getPos(node);
    const size = nodeSizes[node.id] || { w: 200, h: 70 };

    return {
      cx: pos.x + size.w / 2,
      cy: pos.y + size.h / 2,
      halfW: size.w / 2,
      halfH: size.h / 2,
    };
  }

  function zoomBy(factor) {
    const rect = wrapRef.current.getBoundingClientRect();
    const cursorX = rect.width / 2;
    const cursorY = rect.height / 2;
    const canvasX = (cursorX - pan.x) / zoom;
    const canvasY = (cursorY - pan.y) / zoom;

    const nextZoom = Math.min(
      WORKFLOW_ZOOM_MAX,
      Math.max(WORKFLOW_ZOOM_MIN, zoom * factor)
    );

    setPan({
      x: cursorX - canvasX * nextZoom,
      y: cursorY - canvasY * nextZoom,
    });

    setZoom(nextZoom);
  }

  function resetView() {
    setZoom(1);
    setPan({ x: 60, y: 40 });
  }

  function handleCanvasMouseDown(e) {
    if (
      e.target.closest('[data-workflow-node-id]') ||
      e.target.closest('.workflow-edge-hit') ||
      e.target.closest('.workflow-edge-delete')
    ) {
      return;
    }

    setSelectedEdgeId(null);
    setConnectFrom(null);
    setPointer(null);

    setPanState({
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
    });
  }

  function handleNodeMouseDown(e, node) {
    e.stopPropagation();
    setSelectedEdgeId(null);

    const pos = getPos(node);

    setDragNode({
      id: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: pos.x,
      startY: pos.y,
    });
  }

  function handleHandleMouseDown(e, node) {
    e.stopPropagation();

    if (connectFrom === node.id) {
      setConnectFrom(null);
      setPointer(null);
      return;
    }

    const rect = wrapRef.current.getBoundingClientRect();

    setConnectFrom(node.id);

    setPointer({
      x: (e.clientX - rect.left - pan.x) / zoom,
      y: (e.clientY - rect.top - pan.y) / zoom,
    });
  }

  useEffect(() => {
    function handleMouseMove(e) {
      const { dragNode, connectFrom, zoom, panState } =
        stateRef.current;

      if (dragNode) {
        const dx =
          (e.clientX - dragNode.startClientX) / zoom;

        const dy =
          (e.clientY - dragNode.startClientY) / zoom;

        setLivePositions((prev) => ({
          ...prev,
          [dragNode.id]: {
            x: dragNode.startX + dx,
            y: dragNode.startY + dy,
          },
        }));
      }

      if (panState) {
        setPan({
          x:
            panState.startPanX +
            (e.clientX - panState.startClientX),
          y:
            panState.startPanY +
            (e.clientY - panState.startClientY),
        });
      }

      if (connectFrom && wrapRef.current) {
        const rect =
          wrapRef.current.getBoundingClientRect();

        const { pan, zoom } = stateRef.current;

        setPointer({
          x: (e.clientX - rect.left - pan.x) / zoom,
          y: (e.clientY - rect.top - pan.y) / zoom,
        });
      }
    }

    function tryCompleteConnection(
      connectFrom,
      targetId,
      edges
    ) {
      if (!targetId || targetId === connectFrom) {
        return false;
      }

      const exists = edges.some(
        (ed) =>
          (ed.sourceId === connectFrom &&
            ed.targetId === targetId) ||
          (ed.sourceId === targetId &&
            ed.targetId === connectFrom)
      );

      if (!exists) {
        onAddEdge(connectFrom, targetId);
      }

      return true;
    }

    function handleMouseUp(e) {
      const { dragNode, connectFrom, zoom, edges } =
        stateRef.current;

      let connectionHandled = false;

      if (dragNode) {
        const dx =
          (e.clientX - dragNode.startClientX) / zoom;

        const dy =
          (e.clientY - dragNode.startClientY) / zoom;

        const distance = Math.hypot(
          e.clientX - dragNode.startClientX,
          e.clientY - dragNode.startClientY
        );

        if (
          connectFrom &&
          connectFrom !== dragNode.id &&
          distance < 6
        ) {
          connectionHandled = tryCompleteConnection(
            connectFrom,
            dragNode.id,
            edges
          );
        } else {
          onMoveNode(
            dragNode.id,
            dragNode.startX + dx,
            dragNode.startY + dy
          );
        }

        setLivePositions((prev) => {
          const next = { ...prev };
          delete next[dragNode.id];
          return next;
        });

        setDragNode(null);
      }

      if (connectFrom && !connectionHandled) {
        const targetEl = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest('[data-workflow-node-id]');

        const targetId = targetEl?.getAttribute(
          'data-workflow-node-id'
        );

        connectionHandled = tryCompleteConnection(
          connectFrom,
          targetId,
          edges
        );
      }

      if (connectionHandled) {
        setConnectFrom(null);
        setPointer(null);
      }

      setPanState(null);
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setConnectFrom(null);
        setPointer(null);
        setSelectedEdgeId(null);
      }
    }

    window.addEventListener(
      'mousemove',
      handleMouseMove
    );

    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener(
        'mousemove',
        handleMouseMove
      );

      window.removeEventListener(
        'mouseup',
        handleMouseUp
      );

      window.removeEventListener(
        'keydown',
        handleKeyDown
      );
    };
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    function onWheelNative(e) {
      e.preventDefault();

      const { zoom, pan } = stateRef.current;
      const rect = el.getBoundingClientRect();
      const cursorX = e.clientX - rect.left;
      const cursorY = e.clientY - rect.top;
      const canvasX = (cursorX - pan.x) / zoom;
      const canvasY = (cursorY - pan.y) / zoom;

      const nextZoom = Math.min(
        WORKFLOW_ZOOM_MAX,
        Math.max(
          WORKFLOW_ZOOM_MIN,
          zoom * (1 - e.deltaY * 0.0015)
        )
      );

      setPan({
        x: cursorX - canvasX * nextZoom,
        y: cursorY - canvasY * nextZoom,
      });

      setZoom(nextZoom);
    }

    el.addEventListener('wheel', onWheelNative, {
      passive: false,
    });

    return () =>
      el.removeEventListener('wheel', onWheelNative);
  }, []);

  return (
    <div className="workflow-canvas-block">
      <div className="workflow-toolbar">
        <button
          className="icon-btn"
          onClick={() => zoomBy(1 / 1.2)}
          title="Zoom arrière"
        >
          <ZoomOut size={14} />
        </button>

        <span className="workflow-zoom-label">
          {Math.round(zoom * 100)}%
        </span>

        <button
          className="icon-btn"
          onClick={() => zoomBy(1.2)}
          title="Zoom avant"
        >
          <ZoomIn size={14} />
        </button>

        <button
          className="icon-btn"
          onClick={resetView}
          title="Réinitialiser la vue"
        >
          <Maximize size={14} />
        </button>

        <div className="workflow-toolbar-divider" />

        <button
          className="btn-secondary"
          onClick={onAddNote}
        >
          <Type size={13} />
          Texte
        </button>

        {connectFrom && (
          <span className="workflow-connect-hint">
            Cliquez sur une autre bulle pour relier ·
            Échap pour annuler
          </span>
        )}
      </div>

      <div
        className="workflow-canvas"
        ref={wrapRef}
        onMouseDown={handleCanvasMouseDown}
        style={{
          cursor: panState ? 'grabbing' : 'grab',
          backgroundPosition: `${pan.x}px ${pan.y}px, ${pan.x}px ${pan.y}px, ${pan.x}px ${pan.y}px, ${pan.x}px ${pan.y}px`,
          backgroundSize: `${20 * zoom}px ${20 * zoom}px, ${20 * zoom}px ${20 * zoom}px, ${100 * zoom}px ${100 * zoom}px, ${100 * zoom}px ${100 * zoom}px`,
        }}
      >
        <div
          className="workflow-inner"
          style={{
            width: WORKFLOW_CANVAS_W,
            height: WORKFLOW_CANVAS_H,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <svg
            className="workflow-edges-svg"
            width={WORKFLOW_CANVAS_W}
            height={WORKFLOW_CANVAS_H}
          >
            <defs>
              <marker
                id="workflow-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path
                  d="M0,0 L8,4 L0,8 Z"
                  fill="var(--pitch-dark)"
                />
              </marker>
            </defs>

            {edges.map((edge) => {
              const source = nodes.find(
                (n) => n.id === edge.sourceId
              );

              const target = nodes.find(
                (n) => n.id === edge.targetId
              );

              if (!source || !target) return null;

              const a = getBox(source);
              const b = getBox(target);
              const dx = b.cx - a.cx;
              const dy = b.cy - a.cy;

              const start = clipToBox(
                a.cx,
                a.cy,
                a.halfW,
                a.halfH,
                dx,
                dy
              );

              const end = clipToBox(
                b.cx,
                b.cy,
                b.halfW,
                b.halfH,
                -dx,
                -dy
              );

              const midX = (start.x + end.x) / 2;
              const midY = (start.y + end.y) / 2;
              const selected =
                selectedEdgeId === edge.id;

              return (
                <g key={edge.id}>
                  <line
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke={
                      selected
                        ? 'var(--red)'
                        : 'var(--pitch-dark)'
                    }
                    strokeWidth={selected ? 2.5 : 2}
                    markerEnd="url(#workflow-arrow)"
                  />

                  <line
                    className="workflow-edge-hit"
                    x1={start.x}
                    y1={start.y}
                    x2={end.x}
                    y2={end.y}
                    stroke="transparent"
                    strokeWidth={16}
                    style={{
                      cursor: 'pointer',
                      pointerEvents: 'stroke',
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEdgeId(edge.id);
                    }}
                  />

                  {selected && (
                    <foreignObject
                      x={midX - 12}
                      y={midY - 12}
                      width={24}
                      height={24}
                    >
                      <button
                        className="workflow-edge-delete"
                        onMouseDown={(e) =>
                          e.stopPropagation()
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteEdge(edge.id);
                          setSelectedEdgeId(null);
                        }}
                      >
                        <X size={12} />
                      </button>
                    </foreignObject>
                  )}
                </g>
              );
            })}

            {connectFrom &&
              pointer &&
              (() => {
                const source = nodes.find(
                  (n) => n.id === connectFrom
                );

                if (!source) return null;

                const a = getBox(source);

                return (
                  <line
                    x1={a.cx}
                    y1={a.cy}
                    x2={pointer.x}
                    y2={pointer.y}
                    stroke="var(--amber)"
                    strokeWidth={2}
                    strokeDasharray="5,4"
                  />
                );
              })()}
          </svg>

          {nodes.map((node) => {
            const pos = getPos(node);

            if (node.kind === 'task') {
              const task = tasksById[node.taskId];

              const isDone =
                task &&
                task.status === 'termine';

              const isSoon =
                task &&
                !isDone &&
                task.dueDate &&
                daysBetween(task.dueDate) >= 0 &&
                daysBetween(task.dueDate) <= 3;

              return (
                <div
                  key={node.id}
                  data-workflow-node-id={node.id}
                  className={`workflow-node workflow-node-task ${
                    dragNode?.id === node.id
                      ? 'is-dragging'
                      : ''
                  } ${
                    connectFrom === node.id
                      ? 'is-connect-source'
                      : ''
                  }`}
                  ref={(el) => {
                    nodeElRefs.current[node.id] = el;
                  }}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    background: isDone
                      ? '#8FD1A5'
                      : isSoon
                      ? 'var(--amber-tint)'
                      : 'var(--white)',
                    borderLeftColor: isDone
                      ? '#2D6A4F'
                      : isSoon
                      ? 'var(--amber)'
                      : task &&
                        task.assignees &&
                        task.assignees[0]
                      ? getMemberColor(
                          task.assignees[0]
                        )
                      : 'var(--line)',
                  }}
                  onMouseDown={(e) =>
                    handleNodeMouseDown(e, node)
                  }
                >
                  <button
                    className="workflow-node-remove"
                    title="Retirer du canvas"
                    onMouseDown={(e) =>
                      e.stopPropagation()
                    }
                    onClick={() =>
                      onRemoveNode(node.id)
                    }
                  >
                    <X size={11} />
                  </button>

                  {task ? (
                    <>
                      <p className="workflow-node-title">
                        {task.title}
                      </p>

                      <div className="workflow-node-meta">
                        <StatusPill
                          status={task.status}
                        />

                        {task.dueDate && (
                          <span className="workflow-node-due">
                            {formatDateFR(
                              task.dueDate
                            )}
                          </span>
                        )}
                      </div>

                      {task.assignees &&
                        task.assignees.length >
                          0 && (
                          <div className="workflow-node-assignees">
                            {task.assignees.map(
                              (name) => (
                                <span
                                  key={name}
                                  className="workflow-node-assignee"
                                >
                                  <span
                                    className="dot"
                                    style={{
                                      background:
                                        getMemberColor(
                                          name
                                        ),
                                    }}
                                  />
                                  {name}
                                </span>
                              )
                            )}
                          </div>
                        )}
                    </>
                  ) : (
                    <p
                      className="text-xs"
                      style={{
                        color: 'var(--ink-light)',
                      }}
                    >
                      Tâche supprimée
                    </p>
                  )}

                  {WORKFLOW_HANDLE_SIDES.map(
                    (side) => (
                      <div
                        key={side}
                        className={`workflow-node-handle ${side}`}
                        title="Glisser pour relier à une autre bulle"
                        onMouseDown={(e) =>
                          handleHandleMouseDown(
                            e,
                            node
                          )
                        }
                      />
                    )
                  )}
                </div>
              );
            }

            return (
              <div
                key={node.id}
                data-workflow-node-id={node.id}
                className={`workflow-node workflow-node-note ${
                  dragNode?.id === node.id
                    ? 'is-dragging'
                    : ''
                } ${
                  connectFrom === node.id
                    ? 'is-connect-source'
                    : ''
                }`}
                ref={(el) => {
                  nodeElRefs.current[node.id] = el;
                }}
                style={{ left: pos.x, top: pos.y }}
                onMouseDown={(e) =>
                  handleNodeMouseDown(e, node)
                }
              >
                <button
                  className="workflow-node-remove"
                  title="Supprimer la note"
                  onMouseDown={(e) =>
                    e.stopPropagation()
                  }
                  onClick={() =>
                    onRemoveNode(node.id)
                  }
                >
                  <X size={11} />
                </button>

                {editingNoteId === node.id ? (
                  <textarea
                    autoFocus
                    className="workflow-note-textarea"
                    value={noteDraft}
                    onMouseDown={(e) =>
                      e.stopPropagation()
                    }
                    onChange={(e) =>
                      setNoteDraft(e.target.value)
                    }
                    onBlur={() => {
                      onUpdateNoteContent(
                        node.id,
                        noteDraft
                      );
                      setEditingNoteId(null);
                    }}
                  />
                ) : (
                  <p
                    className="workflow-note-text"
                    onMouseDown={(e) =>
                      e.stopPropagation()
                    }
                    onClick={() => {
                      setEditingNoteId(node.id);
                      setNoteDraft(
                        node.content || ''
                      );
                    }}
                  >
                    {node.content ||
                      'Cliquez pour écrire…'}
                  </p>
                )}

                {WORKFLOW_HANDLE_SIDES.map(
                  (side) => (
                    <div
                      key={side}
                      className={`workflow-node-handle ${side}`}
                      title="Glisser pour relier à une autre bulle"
                      onMouseDown={(e) =>
                        handleHandleMouseDown(
                          e,
                          node
                        )
                      }
                    />
                  )
                )}
              </div>
            );
          })}
        </div>

        {nodes.length === 0 && (
          <div className="workflow-empty-hint">
            Cliquez sur l'icône{' '}
            <Workflow
              size={13}
              style={{ verticalAlign: 'middle' }}
            />{' '}
            sur une tâche ci-dessous pour l'ajouter à
            votre workflow.
          </div>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   APP
========================================================= */

export default function MeleeApp() {
  const [session, setSession] =
    useState(null);

  const [users, setUsers] =
    useState([]);

  const [projects, setProjects] =
    useState([]);

  const [tasks, setTasks] =
    useState([]);

  const [workflowBoards, setWorkflowBoards] =
    useState([]);

  const [workflowNodes, setWorkflowNodes] =
    useState([]);

  const [workflowEdges, setWorkflowEdges] =
    useState([]);

  const [selectedBoardId, setSelectedBoardId] =
    useState(null);

  const [showWorkflowBoardForm, setShowWorkflowBoardForm] =
    useState(null);

  const [taskCanvasPicker, setTaskCanvasPicker] =
    useState(null);

  const [schools, setSchools] = useState([]);

  const [schoolSessions, setSchoolSessions] =
    useState([]);

  const [schoolExercises, setSchoolExercises] =
    useState([]);

  const [schoolDocuments, setSchoolDocuments] =
    useState([]);

  const [showSchoolDocForm, setShowSchoolDocForm] =
    useState(null);

  const [selectedSchoolId, setSelectedSchoolId] =
    useState(null);

  const [selectedSessionId, setSelectedSessionId] =
    useState(null);

  const [showSchoolForm, setShowSchoolForm] =
    useState(null);

  const [schoolClasses, setSchoolClasses] =
    useState([]);

  const [showClassForm, setShowClassForm] =
    useState(null);

  const [selectedClassId, setSelectedClassId] =
    useState(null);

  const [showSessionForm, setShowSessionForm] =
    useState(null);

  const [autoScheduleOffer, setAutoScheduleOffer] =
    useState(null);

  const [showExerciseForm, setShowExerciseForm] =
    useState(null);

  const [edrCategories, setEdrCategories] =
    useState([]);

  const [edrSessions, setEdrSessions] =
    useState([]);

  const [edrExercises, setEdrExercises] =
    useState([]);

  const [selectedCategoryId, setSelectedCategoryId] =
    useState(null);

  const [
    selectedEdrSessionId,
    setSelectedEdrSessionId,
  ] = useState(null);

  const [showCategoryForm, setShowCategoryForm] =
    useState(null);

  const [
    showEdrSessionForm,
    setShowEdrSessionForm,
  ] = useState(null);

  const [
    showEdrExerciseForm,
    setShowEdrExerciseForm,
  ] = useState(null);

  const [planningWeeks, setPlanningWeeks] =
    useState([]);

  const [planningEntries, setPlanningEntries] =
    useState([]);

  const [
    selectedPlanningWeekId,
    setSelectedPlanningWeekId,
  ] = useState(null);

  const [
    selectedPlanningWeekGroupKey,
    setSelectedPlanningWeekGroupKey,
  ] = useState(null);

  const [
    showPlanningWeekForm,
    setShowPlanningWeekForm,
  ] = useState(false);

  const [
    showPlanningEntryForm,
    setShowPlanningEntryForm,
  ] = useState(null);

  const [
    validatingPlanningWeek,
    setValidatingPlanningWeek,
  ] = useState(false);

  const [
    refreshingPlanningPdfs,
    setRefreshingPlanningPdfs,
  ] = useState(false);

  const [dataLoaded, setDataLoaded] =
    useState(false);

  const [authBusy, setAuthBusy] =
    useState(false);

  const [needsBootstrap, setNeedsBootstrap] =
    useState(false);

  const [authError, setAuthError] =
    useState('');

  const [syncing, setSyncing] =
    useState(false);

  const [lastSync, setLastSync] =
    useState(null);

  const [toast, setToast] =
    useState(null);

  const [activeTab, setActiveTab] =
    useState('home');

  const [selectedProjectId, setSelectedProjectId] =
    useState(null);

  const [showProjectForm, setShowProjectForm] =
    useState(false);

  const [editingProject, setEditingProject] =
    useState(null);

  const [confirmState, setConfirmState] =
    useState(null);

  const [planningView, setPlanningView] =
    useState('calendar');

  const [calendarMonth, setCalendarMonth] =
    useState(new Date());

  const [selectedDay, setSelectedDay] =
    useState(null);

  const [showUserMenu, setShowUserMenu] =
    useState(false);

  const [showUserForm, setShowUserForm] =
    useState(false);

  const [permissionsUser, setPermissionsUser] =
    useState(null);

  const [resetPasswordUser, setResetPasswordUser] =
    useState(null);

  // Journal des connexions (admin uniquement).
  const [loginLog, setLoginLog] = useState([]);

  const [events, setEvents] = useState([]);

  const [showEventForm, setShowEventForm] =
    useState(false);

  const [eventFormDate, setEventFormDate] =
    useState(null);

  const [weekAnchor, setWeekAnchor] = useState(
    new Date()
  );

  const [filterMember, setFilterMember] = useState(
    null
  );

  const [taskComments, setTaskComments] = useState(
    []
  );

  const [editingTask, setEditingTask] = useState(
    null
  );

  const [messages, setMessages] = useState([]);

  const [chatRoom, setChatRoom] = useState(
    'global'
  );

  const [chatDraft, setChatDraft] = useState('');

  const chatEndRef = useRef(null);

  const [docFolders, setDocFolders] = useState([]);

  const [documents, setDocuments] = useState([]);

  const [showFolderForm, setShowFolderForm] =
    useState(false);

  const [showDocumentUpload, setShowDocumentUpload] =
    useState(null);

  const [reclassifyDoc, setReclassifyDoc] = useState(
    null
  );

  const [docSearch, setDocSearch] = useState('');

  const [docSort, setDocSort] = useState('recent');

  const [docFolderFilter, setDocFolderFilter] =
    useState('all');

  const [players, setPlayers] = useState([]);

  const [evaluations, setEvaluations] = useState(
    []
  );

  const [showPlayerForm, setShowPlayerForm] =
    useState(false);

  const [selectedPlayerId, setSelectedPlayerId] =
    useState(null);

  // Avis retenus pour composer l'avis global (null = fermé).
  const [composeOpinions, setComposeOpinions] =
    useState(null);

  const [showEvaluationForm, setShowEvaluationForm] =
    useState(false);

  const [viewingEvaluationId, setViewingEvaluationId] =
    useState(null);

  const [transactions, setTransactions] = useState(
    []
  );

  const [showTransactionForm, setShowTransactionForm] =
    useState(null);

  const [financeProjectFilter, setFinanceProjectFilter] =
    useState('all');

  const [minibusTrips, setMinibusTrips] = useState([]);

  const [minibusVehicles, setMinibusVehicles] =
    useState([]);

  const [minibusReady, setMinibusReady] =
    useState(true);

  const [showMinibusForm, setShowMinibusForm] =
    useState(null);

  const [minibusMonthFilter, setMinibusMonthFilter] =
    useState('all');

  const [fuelSettings, setFuelSettings] = useState(null);

  const [fuelReady, setFuelReady] = useState(true);

  const [fuelHistory, setFuelHistory] = useState([]);

  const [fuelRefreshing, setFuelRefreshing] =
    useState(false);

  const [showFuelSource, setShowFuelSource] =
    useState(false);

  const [editingVehicle, setEditingVehicle] =
    useState(null);

  const [minibusHistoryTab, setMinibusHistoryTab] =
    useState('trips');

  const [tripsView, setTripsView] = useState('suivi');

  const [viewingTrip, setViewingTrip] = useState(null);

  const [tripFilters, setTripFilters] = useState({
    period: 'all',
    from: '',
    to: '',
    category: 'all',
    vehicle: 'all',
    search: '',
  });

  const [tripSortAsc, setTripSortAsc] = useState(false);

  const [pdfBusy, setPdfBusy] = useState(false);

  const [sidebarOpen, setSidebarOpen] =
    useState(false);

  const [openNavGroups, setOpenNavGroups] =
    useState([]);

  const [chatDrawerOpen, setChatDrawerOpen] =
    useState(false);

  /* =====================================================
     TOAST
  ===================================================== */

  function showToast(message) {
    setToast({ message });

    setTimeout(() => {
      setToast(null);
    }, 3500);
  }

  /* =====================================================
     CHARGEMENT SUPABASE
  ===================================================== */

  async function loadData() {
    try {
      const [
        usersResult,
        projectsResult,
        tasksResult,
        eventsResult,
        taskCommentsResult,
        messagesResult,
        docFoldersResult,
        documentsResult,
        playersResult,
        evaluationsResult,
        transactionsResult,
        workflowBoardsResult,
        workflowNodesResult,
        workflowEdgesResult,
        schoolsResult,
        schoolClassesResult,
        schoolSessionsResult,
        schoolExercisesResult,
        schoolDocumentsResult,
        edrCategoriesResult,
        edrSessionsResult,
        edrExercisesResult,
        planningWeeksResult,
        planningEntriesResult,
      ] = await Promise.all([
        supabase
          .from('users')
          .select(
            'id, username, display_name, role, permissions, auth_id, created_at, last_seen'
          )
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('projects')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('tasks')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('events')
          .select('*')
          .order('event_date', {
            ascending: true,
          }),

        supabase
          .from('task_comments')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('messages')
          .select('*')
          .order('created_at', {
            ascending: true,
          })
          .limit(500),

        supabase
          .from('doc_folders')
          .select('*')
          .order('name', {
            ascending: true,
          }),

        supabase
          .from('documents')
          .select('*')
          .order('created_at', {
            ascending: false,
          }),

        supabase
          .from('players')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('evaluations')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('transactions')
          .select('*')
          .order('created_at', {
            ascending: false,
          }),

        supabase
          .from('workflow_boards')
          .select('*')
          .order('position', {
            ascending: true,
          }),

        supabase
          .from('workflow_nodes')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('workflow_edges')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('schools')
          .select('*')
          .order('name', {
            ascending: true,
          }),

        supabase
          .from('school_classes')
          .select('*')
          .order('name', {
            ascending: true,
          }),

        supabase
          .from('school_sessions')
          .select('*')
          .order('session_date', {
            ascending: true,
          }),

        supabase
          .from('school_exercises')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('school_documents')
          .select('*')
          .order('created_at', {
            ascending: false,
          }),

        supabase
          .from('edr_categories')
          .select('*')
          .order('name', {
            ascending: true,
          }),

        supabase
          .from('edr_sessions')
          .select('*')
          .order('session_date', {
            ascending: true,
          }),

        supabase
          .from('edr_exercises')
          .select('*')
          .order('created_at', {
            ascending: true,
          }),

        supabase
          .from('planning_weeks')
          .select('*')
          .order('year', { ascending: false })
          .order('week_number', {
            ascending: false,
          }),

        supabase
          .from('planning_entries')
          .select('*')
          .order('day_index', {
            ascending: true,
          }),
      ]);

      if (usersResult.error)
        throw usersResult.error;

      if (projectsResult.error)
        throw projectsResult.error;

      if (tasksResult.error)
        throw tasksResult.error;

      if (eventsResult.error)
        throw eventsResult.error;

      if (taskCommentsResult.error)
        throw taskCommentsResult.error;

      if (messagesResult.error)
        throw messagesResult.error;

      if (docFoldersResult.error)
        throw docFoldersResult.error;

      if (documentsResult.error)
        throw documentsResult.error;

      if (playersResult.error)
        throw playersResult.error;

      if (evaluationsResult.error)
        throw evaluationsResult.error;

      if (transactionsResult.error)
        throw transactionsResult.error;

      if (workflowBoardsResult.error)
        throw workflowBoardsResult.error;

      if (workflowNodesResult.error)
        throw workflowNodesResult.error;

      if (workflowEdgesResult.error)
        throw workflowEdgesResult.error;

      if (schoolsResult.error)
        throw schoolsResult.error;

      if (schoolClassesResult.error)
        throw schoolClassesResult.error;

      if (schoolSessionsResult.error)
        throw schoolSessionsResult.error;

      if (schoolExercisesResult.error)
        throw schoolExercisesResult.error;

      if (edrCategoriesResult.error)
        throw edrCategoriesResult.error;

      if (edrSessionsResult.error)
        throw edrSessionsResult.error;

      if (edrExercisesResult.error)
        throw edrExercisesResult.error;

      if (planningWeeksResult.error)
        throw planningWeeksResult.error;

      if (planningEntriesResult.error)
        throw planningEntriesResult.error;

      setUsers(
        (usersResult.data || []).map(
          (u) => ({
            username: u.username,
            displayName:
              u.display_name,
            role: u.role,
            permissions:
              u.permissions || {},
            authId: u.auth_id,
            lastSeen: u.last_seen,
          })
        )
      );

      setProjects(
        (projectsResult.data || []).map(
          (p) => ({
            id: p.id,
            name: p.name,
            description:
              p.description || '',
            startDate:
              p.start_date || '',
            endDate:
              p.end_date || '',
            status: p.status,
            color:
              p.color ||
              PROJECT_COLORS[0],
            assignees:
              p.assignees || [],
            createdBy:
              p.created_by || '',
            createdAt:
              p.created_at,
          })
        )
      );

      setTasks(
        (tasksResult.data || []).map(
          (t) => ({
            id: t.id,
            projectId:
              t.project_id,
            title: t.title,
            dueDate:
              t.due_date || '',
            assignees:
              t.assignees || [],
            status: t.status,
            createdBy:
              t.created_by || '',
            createdAt:
              t.created_at,
          })
        )
      );

      setEvents(
        (eventsResult.data || []).map(
          (e) => ({
            id: e.id,
            title: e.title,
            date: e.event_date || '',
            time: e.event_time || '',
            assignee: e.assignee || '',
            createdBy: e.created_by || '',
            createdAt: e.created_at,
          })
        )
      );

      setTaskComments(
        (taskCommentsResult.data || []).map(
          (c) => ({
            id: c.id,
            taskId: c.task_id,
            author: c.author || '',
            text: c.text,
            createdAt: c.created_at,
          })
        )
      );

      setMessages(
        (messagesResult.data || []).map(
          mapMessageRow
        )
      );

      setDocFolders(
        (docFoldersResult.data || []).map(
          (f) => ({
            id: f.id,
            name: f.name,
            createdBy: f.created_by || '',
            createdAt: f.created_at,
          })
        )
      );

      setDocuments(
        (documentsResult.data || []).map(
          (d) => ({
            id: d.id,
            name: d.name,
            storagePath: d.storage_path,
            mimeType: d.mime_type || '',
            size: d.size || 0,
            folderId: d.folder_id,
            projectId: d.project_id,
            taskId: d.task_id,
            uploadedBy: d.uploaded_by || '',
            createdAt: d.created_at,
          })
        )
      );

      setPlayers(
        (playersResult.data || []).map(
          (p) => ({
            id: p.id,
            firstName: p.first_name,
            lastName: p.last_name,
            age: p.age,
            category: p.category,
            positions: Array.isArray(p.positions)
              ? p.positions
              : [],
            heightCm: p.height_cm ?? null,
            weightKg: p.weight_kg ?? null,
            createdBy: p.created_by || '',
            createdAt: p.created_at,
          })
        )
      );

      setEvaluations(
        (evaluationsResult.data || []).map(
          (e) => ({
            id: e.id,
            playerId: e.player_id,
            scores: normalizeEvalScores(e.scores),
            priorities: Array.isArray(e.priorities)
              ? e.priorities
              : [],
            evaluatedBy: e.evaluated_by || '',
            createdAt: e.created_at,
            kind: e.kind || 'evaluation',
            status: e.status || 'en_attente',
            authorId: e.author_id || null,
            sourceIds: Array.isArray(e.source_ids)
              ? e.source_ids
              : [],
          })
        )
      );

      setTransactions(
        (transactionsResult.data || []).map(
          (t) => ({
            id: t.id,
            projectId: t.project_id,
            taskId: t.task_id,
            type: t.type,
            amount: Number(t.amount) || 0,
            reason: t.reason || '',
            documentId: t.document_id,
            createdBy: t.created_by || '',
            createdAt: t.created_at,
          })
        )
      );

      setWorkflowBoards(
        (workflowBoardsResult.data || []).map(
          (b) => ({
            id: b.id,
            projectId: b.project_id,
            name: b.name,
            position: b.position || 0,
            createdBy: b.created_by || '',
            createdAt: b.created_at,
          })
        )
      );

      setWorkflowNodes(
        (workflowNodesResult.data || []).map(
          (n) => ({
            id: n.id,
            projectId: n.project_id,
            boardId: n.board_id,
            taskId: n.task_id,
            kind: n.kind,
            content: n.content || '',
            posX: Number(n.pos_x) || 0,
            posY: Number(n.pos_y) || 0,
            createdBy: n.created_by || '',
            createdAt: n.created_at,
          })
        )
      );

      setWorkflowEdges(
        (workflowEdgesResult.data || []).map(
          (e) => ({
            id: e.id,
            projectId: e.project_id,
            boardId: e.board_id,
            sourceId: e.source_id,
            targetId: e.target_id,
            createdAt: e.created_at,
          })
        )
      );

      setSchools(
        (schoolsResult.data || []).map(
          (s) => ({
            id: s.id,
            name: s.name,
            kind: s.kind || '',
            address: s.address || '',
            contacts: s.contacts || '',
            conventionStatus:
              s.convention_status || 'aucune',
            conventionSentOn:
              s.convention_sent_on || '',
            conventionSignedOn:
              s.convention_signed_on || '',
            conventionValidUntil:
              s.convention_valid_until || '',
            createdBy: s.created_by || '',
            createdAt: s.created_at,
          })
        )
      );

      setSchoolClasses(
        (schoolClassesResult.data || []).map(
          (c) => ({
            id: c.id,
            schoolId: c.school_id,
            name: c.name,
            headcount: c.headcount,
            dayOfWeek: c.day_of_week || '',
            time: c.time || '',
            durationMinutes:
              c.duration_minutes || null,
            teacher: c.teacher || '',
            location: c.location || '',
            notes: c.notes || '',
            createdBy: c.created_by || '',
            createdAt: c.created_at,
          })
        )
      );

      setSchoolSessions(
        (schoolSessionsResult.data || []).map(
          (s) => ({
            id: s.id,
            classId: s.class_id,
            date: s.session_date,
            time: s.session_time || '',
            title: s.title || '',
            objective: s.objective || '',
            coach: s.coach || '',
            review: s.review || '',
            createdBy: s.created_by || '',
            createdAt: s.created_at,
          })
        )
      );

      setSchoolExercises(
        (schoolExercisesResult.data || []).map(
          (e) => ({
            id: e.id,
            sessionId: e.session_id,
            title: e.title,
            content: e.content || '',
            durationMinutes:
              e.duration_minutes || null,
            objective: e.objective || '',
            material: e.material || '',
            variant: e.variant || '',
            position: e.position ?? null,
            createdBy: e.created_by || '',
            createdAt: e.created_at,
          })
        )
      );

      // Table ajoutée par supabase/scolaire-refonte.sql : si elle
      // manque encore, le reste de l'application fonctionne quand même.
      if (schoolDocumentsResult.error) {
        console.error(schoolDocumentsResult.error);
      }

      setSchoolDocuments(
        (schoolDocumentsResult.data || []).map(
          (d) => ({
            id: d.id,
            schoolId: d.school_id,
            classId: d.class_id || null,
            name: d.name,
            kind: d.kind || 'autre',
            direction: d.direction || 'interne',
            docDate: d.doc_date || '',
            storagePath: d.storage_path,
            mimeType: d.mime_type || '',
            size: d.size || 0,
            uploadedBy: d.uploaded_by || '',
            createdAt: d.created_at,
          })
        )
      );

      setEdrCategories(
        (edrCategoriesResult.data || []).map(
          (c) => ({
            id: c.id,
            name: c.name,
            createdBy: c.created_by || '',
            createdAt: c.created_at,
          })
        )
      );

      setEdrSessions(
        (edrSessionsResult.data || []).map(
          (s) => ({
            id: s.id,
            categoryId: s.category_id,
            date: s.session_date,
            time: s.session_time || '',
            createdBy: s.created_by || '',
            createdAt: s.created_at,
          })
        )
      );

      setEdrExercises(
        (edrExercisesResult.data || []).map(
          (e) => ({
            id: e.id,
            sessionId: e.session_id,
            title: e.title,
            content: e.content || '',
            createdBy: e.created_by || '',
            createdAt: e.created_at,
          })
        )
      );

      setPlanningWeeks(
        (planningWeeksResult.data || []).map(
          (w) => ({
            id: w.id,
            userDisplayName: w.user_display_name,
            weekNumber: w.week_number,
            year: w.year,
            status: w.status,
            validatedAt: w.validated_at,
            documentId: w.document_id,
            createdBy: w.created_by || '',
            createdAt: w.created_at,
          })
        )
      );

      setPlanningEntries(
        (planningEntriesResult.data || []).map(
          (e) => ({
            id: e.id,
            weekId: e.week_id,
            dayIndex: e.day_index,
            startTime: e.start_time || '',
            endTime: e.end_time || '',
            description: e.description || '',
            createdAt: e.created_at,
          })
        )
      );

      await loadMinibus();

      setLastSync(new Date());
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de charger les données Supabase."
      );
    }
  }

  /* =====================================================
     MINIBUS
  ===================================================== */

  // Chargé à part : si les tables minibus n'existent pas encore,
  // le reste de l'application continue de fonctionner.
  async function loadMinibus() {
    const [tripsResult, vehiclesResult, fuelResult, historyResult] =
      await Promise.all([
        supabase
          .from('minibus_trips')
          .select('*')
          .order('trip_date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('minibus_vehicles').select('*'),
        supabase
          .from('fuel_settings')
          .select('*')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('fuel_history')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200),
      ]);

    if (tripsResult.error || vehiclesResult.error) {
      console.error(
        tripsResult.error || vehiclesResult.error
      );
      setMinibusReady(false);
      return;
    }

    setMinibusReady(true);
    setFuelReady(!fuelResult.error && !!fuelResult.data);

    setMinibusVehicles(
      (vehiclesResult.data || [])
        .map((v) => ({
          id: v.id,
          name: v.name,
          fuel: v.fuel || 'Diesel',
          consumption: Number(v.consumption_l_100) || 0,
          wearCostPerKm: Number(v.wear_cost_per_km) || 0,
        }))
        .sort(
          (a, b) =>
            MINIBUS_IDS.indexOf(a.id) - MINIBUS_IDS.indexOf(b.id)
        )
    );

    const f = fuelResult.data;
    setFuelSettings(
      f
        ? {
            priceMode: f.price_mode,
            stationId: f.station_id,
            stationName: f.station_name,
            stationAddress: f.station_address,
            stationCp: f.station_cp,
            stationCity: f.station_city,
            manualPrice:
              f.manual_price != null ? Number(f.manual_price) : null,
            currentPrice:
              f.current_price != null ? Number(f.current_price) : null,
            priceSource: f.price_source,
            priceDate: f.price_date,
            lastRefreshAt: f.last_refresh_at,
            lastRefreshOk: f.last_refresh_ok,
            lastRefreshError: f.last_refresh_error,
          }
        : null
    );

    setFuelHistory(
      (historyResult.data || []).map((h) => ({
        id: h.id,
        createdAt: h.created_at,
        kind: h.kind,
        price: h.price != null ? Number(h.price) : null,
        source: h.source,
        stationName: h.station_name,
        details: h.details || '',
        createdBy: h.created_by || '',
      }))
    );

    const num = (x) => (x != null ? Number(x) : null);

    setMinibusTrips(
      (tripsResult.data || []).map((t) => ({
        id: t.id,
        tripDate: t.trip_date,
        vehicle: t.vehicle,
        departure: t.departure,
        arrival: t.arrival,
        roundTrip: !!t.round_trip,
        kmOneWay: Number(t.km_one_way) || 0,
        kmTotal: Number(t.km_total) || 0,
        costPerKm: Number(t.cost_per_km) || 0,
        fuelPrice: num(t.fuel_price),
        consumption: num(t.consumption_l_100),
        wearCostPerKm: num(t.wear_cost_per_km),
        fuelCost: num(t.fuel_cost),
        wearCost: num(t.wear_cost),
        totalCost: Number(t.total_cost) || 0,
        reason: t.reason || '',
        driver: t.driver || '',
        obCount: t.ob_count ?? null,
        usbCount: t.usb_count ?? null,
        tripName: t.trip_name || '',
        category: t.category || '',
        purpose: t.purpose || '',
        departureLat: num(t.departure_lat),
        departureLon: num(t.departure_lon),
        arrivalLat: num(t.arrival_lat),
        arrivalLon: num(t.arrival_lon),
        durationMin: num(t.duration_min),
        routeSummary: t.route_summary || '',
        distanceSource: t.distance_source || 'manual',
        createdBy: t.created_by || '',
        createdAt: t.created_at,
      }))
    );
  }

  function minibusRow(data) {
    return {
      trip_date: data.tripDate,
      vehicle: data.vehicle,
      departure: data.departure,
      arrival: data.arrival,
      round_trip: data.roundTrip,
      km_one_way: data.kmOneWay,
      km_total: data.kmTotal,
      fuel_price: data.fuelPrice,
      consumption_l_100: data.consumption,
      wear_cost_per_km: data.wearCostPerKm,
      fuel_cost: data.fuelCost,
      wear_cost: data.wearCost,
      cost_per_km: data.costPerKm,
      total_cost: data.totalCost,
      reason: data.reason,
      driver: data.driver,
      ob_count: data.obCount ?? null,
      usb_count: data.usbCount ?? null,
      trip_name: data.tripName,
      category: data.category,
      purpose: data.purpose,
      departure_lat: data.departureLat,
      departure_lon: data.departureLon,
      arrival_lat: data.arrivalLat,
      arrival_lon: data.arrivalLon,
      duration_min: data.durationMin,
      route_summary: data.routeSummary,
      distance_source: data.distanceSource,
    };
  }

  async function createMinibusTrip(data) {
    if (denied('minibus', 'create')) return false;

    try {
      const { error } = await supabase
        .from('minibus_trips')
        .insert({
          id: genId(),
          ...minibusRow(data),
          created_by: session.displayName,
        });

      if (error) throw error;

      await loadMinibus();
      setShowMinibusForm(null);
      showToast('Déplacement enregistré.');
    } catch (error) {
      console.error(error);
      showToast("Impossible d'enregistrer le déplacement.");
    }
  }

  async function updateMinibusTrip(id, data) {
    if (denied('minibus', 'edit')) return false;

    try {
      const { error } = await supabase
        .from('minibus_trips')
        .update(minibusRow(data))
        .eq('id', id);

      if (error) throw error;

      await loadMinibus();
      setShowMinibusForm(null);
      showToast('Déplacement mis à jour.');
    } catch (error) {
      console.error(error);
      showToast('Impossible de modifier le déplacement.');
    }
  }

  async function deleteMinibusTrip(id) {
    if (denied('minibus', 'delete')) return false;

    try {
      const { error } = await supabase
        .from('minibus_trips')
        .delete()
        .eq('id', id);

      if (error) throw error;

      await loadMinibus();
      showToast('Déplacement supprimé.');
    } catch (error) {
      console.error(error);
      showToast('Impossible de supprimer le déplacement.');
    }
  }

  async function exportTripsPdf(trips, periodLabel, filtersLabel) {
    setPdfBusy(true);
    try {
      const logo = await loadUsbLogo();
      const seasons = [
        ...new Set(trips.map((t) => seasonOf(t.tripDate))),
      ].sort();
      const seasonLabel = seasons.length
        ? seasons.length === 1
          ? seasons[0]
          : `${seasons[0]} à ${seasons[seasons.length - 1]}`
        : seasonOf(todayISO());
      const doc = buildTripsPdf({
        trips: [...trips].sort((a, b) =>
          a.tripDate.localeCompare(b.tripDate)
        ),
        periodLabel,
        filtersLabel,
        seasonLabel,
        logo,
      });
      doc.save(
        `gestion-entente-${sanitizeFileName(periodLabel)}.pdf`
      );
    } catch (error) {
      console.error(error);
      showToast("Impossible de générer le PDF.");
    }
    setPdfBusy(false);
  }

  async function saveVehicleParams(id, params) {
    if (denied('minibus', 'edit')) return false;

    try {
      const { error } = await supabase
        .from('minibus_vehicles')
        .update({
          consumption_l_100: params.consumption,
          wear_cost_per_km: params.wearCostPerKm,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      await loadMinibus();
      setEditingVehicle(null);
      showToast('Paramètres du minibus enregistrés.');
    } catch (error) {
      console.error(error);
      showToast("Impossible d'enregistrer les paramètres.");
    }
  }

  async function refreshFuelPrice({ silent } = {}) {
    setFuelRefreshing(true);
    try {
      const { data, error } = await supabase.rpc(
        'refresh_fuel_price'
      );
      if (error) throw error;
      await loadMinibus();
      if (!silent) {
        showToast(
          data?.ok
            ? `Prix du gazole actualisé : ${formatFuelPrice(data.price)}.`
            : 'Actualisation impossible : dernier prix connu conservé.'
        );
      }
    } catch (error) {
      console.error(error);
      if (!silent) {
        showToast(
          'Actualisation impossible : dernier prix connu conservé.'
        );
      }
    }
    setFuelRefreshing(false);
  }

  async function saveFuelSource({ mode, station, manualPrice }) {
    if (denied('minibus', 'edit')) return false;

    try {
      const prev = fuelSettings || {};
      const updates = {
        price_mode: mode,
        updated_at: new Date().toISOString(),
      };
      if (mode === 'station' && station) {
        Object.assign(updates, {
          station_id: station.id,
          station_name: station.name || `Station ${station.city || ''}`.trim(),
          station_address: station.address || '',
          station_cp: station.cp || '',
          station_city: station.city || '',
        });
      }
      if (mode === 'manual') {
        updates.manual_price = manualPrice;
      }

      const { error } = await supabase
        .from('fuel_settings')
        .update(updates)
        .eq('id', 1);
      if (error) throw error;

      const events = [];
      if (mode === 'station' && station && station.id !== prev.stationId) {
        events.push({
          kind: 'station',
          station_id: station.id,
          station_name: updates.station_name,
          details: `${station.address || ''}, ${station.cp || ''} ${
            station.city || ''
          }`.trim(),
        });
      }
      if (mode === 'manual') {
        events.push({
          kind: 'manual',
          price: manualPrice,
          source: 'manual',
          details: 'Prix saisi à la main',
        });
      } else if (mode !== prev.priceMode) {
        events.push({
          kind: 'mode',
          source: mode,
          details: `Source du prix : ${FUEL_SOURCE_LABELS[mode]}`,
        });
      }
      if (events.length) {
        await supabase.from('fuel_history').insert(
          events.map((e) => ({
            ...e,
            created_by: session.displayName,
          }))
        );
      }

      setShowFuelSource(false);
      await refreshFuelPrice({ silent: true });
      showToast('Source du prix du gazole enregistrée.');
    } catch (error) {
      console.error(error);
      showToast("Impossible d'enregistrer la source du prix.");
    }
  }

  useEffect(() => {
    if (activeTab !== 'minibus' || !fuelSettings) return;
    if (fuelSettings.priceMode === 'manual') return;
    const last = fuelSettings.lastRefreshAt
      ? new Date(fuelSettings.lastRefreshAt).getTime()
      : 0;
    // Secours si la tâche quotidienne n'a pas tourné.
    if (Date.now() - last > 24 * 3600000 && !fuelRefreshing) {
      refreshFuelPrice({ silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, fuelSettings?.lastRefreshAt]);

  /* =====================================================
     SESSION
  ===================================================== */

  // Compte Mêlée (ligne de la table users) du compte Supabase Auth
  // connecté. null si la personne connectée n'a pas de compte Mêlée.
  async function fetchSessionProfile(authUserId) {
    const { data, error } = await supabase
      .from('users')
      .select('username, display_name, role, permissions, auth_id')
      .eq('auth_id', authUserId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      username: data.username,
      displayName: data.display_name,
      role: data.role,
      permissions: data.permissions || {},
      authId: data.auth_id,
    };
  }

  async function startSession(authUserId) {
    const profile = await fetchSessionProfile(authUserId);

    if (!profile) {
      await supabase.auth.signOut();
      setSession(null);
      return false;
    }

    setSession(profile);
    await loadData();
    return true;
  }

  useEffect(() => {
    // Ancienne session (avant Supabase Auth) : plus utilisée.
    localStorage.removeItem('melee_session');

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();

        if (data.session) {
          await startSession(data.session.user.id);
        } else {
          const { data: needs } = await supabase.rpc(
            'melee_needs_bootstrap'
          );
          setNeedsBootstrap(needs === true);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setDataLoaded(true);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange(
      (event) => {
        if (event === 'SIGNED_OUT') setSession(null);
      }
    );

    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (activeTab !== 'admin' || session?.role !== 'admin')
      return;

    (async () => {
      const { data, error } = await supabase
        .from('melee_login_log')
        .select('id, at, username, display_name, user_agent')
        .order('at', { ascending: false })
        .limit(50);

      if (error) {
        console.error(error);
        return;
      }

      setLoginLog(data || []);
    })();
  }, [activeTab, session?.role]);

  async function touchPresence() {
    if (!session) return;

    try {
      await supabase.rpc('melee_touch_presence');
    } catch (error) {
      console.error(error);
    }
  }

  // Les droits peuvent changer pendant qu'un éducateur est connecté.
  useEffect(() => {
    if (!session) return;

    const me = users.find(
      (u) =>
        u.username.toLowerCase() ===
        session.username.toLowerCase()
    );

    if (
      me &&
      (me.role !== session.role ||
        JSON.stringify(me.permissions || {}) !==
          JSON.stringify(session.permissions || {}))
    ) {
      setSession((prev) =>
        prev
          ? {
              ...prev,
              role: me.role,
              permissions: me.permissions || {},
            }
          : prev
      );
    }
  }, [users]);

  useEffect(() => {
    if (!dataLoaded || !session)
      return;

    touchPresence();

    const interval = setInterval(() => {
      if (
        document.visibilityState ===
        'visible'
      ) {
        loadData();
        touchPresence();
      }
    }, 10000);

    return () =>
      clearInterval(interval);
  }, [dataLoaded, session]);

  useEffect(() => {
    if (!session) return;

    const channel = supabase
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          setMessages((prev) => {
            if (
              prev.some(
                (m) => m.id === payload.new.id
              )
            ) {
              return prev;
            }

            return [
              ...prev,
              mapMessageRow(payload.new),
            ].sort((a, b) =>
              a.createdAt.localeCompare(
                b.createdAt
              )
            );
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session]);

  useEffect(() => {
    if (!dataLoaded || !session)
      return;

    const stillExists = users.some(
      (u) =>
        u.username.toLowerCase() ===
        session.username.toLowerCase()
    );

    if (!stillExists) {
      handleLogout();
    }
  }, [dataLoaded, users, session]);

  /* =====================================================
     AUTHENTIFICATION
  ===================================================== */

  async function handleBootstrapCreate({
    username,
    displayName,
    password,
  }) {
    setAuthBusy(true);
    setAuthError('');

    try {
      const result = await callAccountFunction({
        action: 'bootstrap',
        username,
        displayName,
        password,
      });

      if (result.error === 'weak_password') {
        setAuthError(
          `Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`
        );
        setAuthBusy(false);
        return;
      }

      if (!result.ok) throw new Error(result.error);

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: await authEmail(username),
          password,
        });

      if (error) throw error;

      setNeedsBootstrap(false);
      await startSession(data.user.id);
    } catch (error) {
      console.error(error);

      setAuthError(
        "La création du compte a échoué."
      );
    }

    setAuthBusy(false);
  }

  // newPassword : demandé à la première connexion quand l'ancien mot
  // de passe est trop court pour la nouvelle connexion.
  async function handleLogin(
    username,
    password,
    newPassword = ''
  ) {
    setAuthBusy(true);
    setAuthError('');

    try {
      const email = await authEmail(username);

      let { data, error } =
        await supabase.auth.signInWithPassword({
          email,
          password: newPassword || password,
        });

      if (error) {
        // Compte créé avec l'ancienne connexion : on le bascule sur
        // Supabase Auth en vérifiant l'ancien mot de passe.
        const migrated = await callAccountFunction({
          action: 'migrate',
          username,
          password,
          newPassword: newPassword || undefined,
        });

        if (migrated.error === 'weak_password') {
          setAuthError('');
          setAuthBusy(false);
          return { needsNewPassword: true };
        }

        if (!migrated.ok) {
          setAuthError(
            'Identifiant ou mot de passe incorrect.'
          );
          setAuthBusy(false);
          return {};
        }

        ({ data, error } =
          await supabase.auth.signInWithPassword({
            email,
            password: newPassword || password,
          }));

        if (error) throw error;
      }

      const ok = await startSession(data.user.id);

      if (!ok) {
        setAuthError(
          'Identifiant ou mot de passe incorrect.'
        );
      }
    } catch (error) {
      console.error(error);

      setAuthError(
        'La connexion a échoué.'
      );
    }

    setAuthBusy(false);
    return {};
  }

  async function handleLogout() {
    setSession(null);
    setShowUserMenu(false);

    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error(error);
    }

    setActiveTab('home');
    setSelectedProjectId(null);
  }

  /* =====================================================
     UTILISATEURS
  ===================================================== */

  async function createUser({
    username,
    displayName,
    password,
    role,
    permissions,
  }) {
    const result = await callAccountFunction({
      action: 'create-user',
      username,
      displayName,
      password,
      role,
      permissions,
    });

    if (!result.ok) {
      console.error(result);

      showToast(
        result.error === 'exists'
          ? 'Cet identifiant existe déjà.'
          : "Impossible de créer le compte."
      );
      return false;
    }

    await loadData();

    showToast(
      'Compte créé avec succès.'
    );

    return true;
  }

  async function updateUserPermissions(
    username,
    permissions
  ) {
    try {
      const { error } =
        await supabase
          .from('users')
          .update({ permissions })
          .eq('username', username);

      if (error) throw error;

      await loadData();

      showToast('Droits mis à jour.');
      return true;
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de modifier les droits.'
      );
      return false;
    }
  }

  async function updateUserRole(
    username,
    role
  ) {
    const otherAdmins = users.filter(
      (u) =>
        u.role === 'admin' &&
        u.username !== username
    );

    if (
      role !== 'admin' &&
      !otherAdmins.length
    ) {
      showToast(
        'Impossible de retirer le dernier administrateur.'
      );
      return;
    }

    try {
      const { error } =
        await supabase
          .from('users')
          .update({ role })
          .eq('username', username);

      if (error) throw error;

      await loadData();

      showToast('Rôle mis à jour.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de modifier le rôle.'
      );
    }
  }

  async function resetUserPassword(
    username,
    newPassword
  ) {
    const result = await callAccountFunction({
      action: 'reset-password',
      username,
      password: newPassword,
    });

    if (result.ok) {
      showToast(
        'Mot de passe réinitialisé.'
      );
    } else {
      console.error(result);

      showToast(
        "Impossible de réinitialiser le mot de passe."
      );
    }
  }

  async function deleteUser(username) {
    if (username === session.username) {
      showToast(
        'Tu ne peux pas supprimer ton propre compte.'
      );
      return;
    }

    const target = users.find(
      (u) => u.username === username
    );

    const otherAdmins = users.filter(
      (u) =>
        u.role === 'admin' &&
        u.username !== username
    );

    if (
      target?.role === 'admin' &&
      !otherAdmins.length
    ) {
      showToast(
        'Impossible de supprimer le dernier administrateur.'
      );
      return;
    }

    try {
      const result = await callAccountFunction({
        action: 'delete-user',
        username,
      });

      if (!result.ok) throw new Error(result.error);

      await loadData();

      showToast('Membre supprimé.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer le membre.'
      );
    }
  }

  /* =====================================================
     PROJETS
  ===================================================== */

  async function saveProject(data) {
    if (denied('projects', editingProject ? 'edit' : 'create')) return false;

    try {
      if (editingProject) {
        const { error } =
          await supabase
            .from('projects')
            .update({
              name: data.name,
              description:
                data.description,
              start_date:
                data.startDate ||
                null,
              end_date:
                data.endDate ||
                null,
              status: data.status,
              assignees:
                data.assignees || [],
            })
            .eq(
              'id',
              editingProject.id
            );

        if (error)
          throw error;
      } else {
        const { error } =
          await supabase
            .from('projects')
            .insert({
              id: genId(),
              name: data.name,
              description:
                data.description,
              start_date:
                data.startDate ||
                null,
              end_date:
                data.endDate ||
                null,
              status: data.status,
              color:
                PROJECT_COLORS[
                  projects.length %
                    PROJECT_COLORS.length
                ],
              assignees:
                data.assignees || [],
              created_by:
                session.displayName,
            });

        if (error)
          throw error;
      }

      await loadData();

      setShowProjectForm(false);
      setEditingProject(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer le projet."
      );
    }
  }

  async function deleteProject(id) {
    if (denied('projects', 'delete')) return false;

    try {
      await supabase
        .from('tasks')
        .delete()
        .eq('project_id', id);

      const { error } =
        await supabase
          .from('projects')
          .delete()
          .eq('id', id);

      if (error)
        throw error;

      setSelectedProjectId(null);

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer le projet.'
      );
    }
  }

  /* =====================================================
     TACHES
  ===================================================== */

  async function addTask(
    projectId,
    data
  ) {
    if (denied('projects', 'create')) return false;

    try {
      const { error } =
        await supabase
          .from('tasks')
          .insert({
            id: genId(),
            project_id:
              projectId,
            title:
              data.title,
            due_date:
              data.dueDate ||
              null,
            assignees:
              data.assignees &&
              data.assignees.length
                ? data.assignees
                : [session.displayName],
            status:
              'a_venir',
            created_by:
              session.displayName,
          });

      if (error)
        throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'ajouter la tâche."
      );
    }
  }

  async function updateTask(taskId, data) {
    if (denied('projects', 'edit')) return false;

    try {
      const { error } =
        await supabase
          .from('tasks')
          .update({
            title: data.title,
            due_date: data.dueDate || null,
            status: data.status,
            assignees: data.assignees || [],
          })
          .eq('id', taskId);

      if (error) throw error;

      await loadData();

      setEditingTask(null);

      showToast('Tâche mise à jour.');
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de modifier la tâche."
      );
    }
  }

  async function addTaskComment(taskId, text) {
    if (denied('projects', 'create')) return false;

    try {
      const { error } =
        await supabase
          .from('task_comments')
          .insert({
            id: genId(),
            task_id: taskId,
            author: session.displayName,
            text,
          });

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'ajouter le commentaire."
      );
    }
  }

  async function toggleTaskStatus(
    task
  ) {
    if (denied('projects', 'edit')) return false;

    const index =
      STATUS_ORDER.indexOf(
        task.status
      );

    const next =
      STATUS_ORDER[
        (index + 1) %
          STATUS_ORDER.length
      ];

    try {
      const { error } =
        await supabase
          .from('tasks')
          .update({
            status: next,
          })
          .eq(
            'id',
            task.id
          );

      if (error)
        throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de modifier la tâche.'
      );
    }
  }

  async function deleteTask(id) {
    if (denied('projects', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('tasks')
          .delete()
          .eq('id', id);

      if (error)
        throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer la tâche.'
      );
    }
  }

  /* =====================================================
     CANVAS DE WORKFLOW
  ===================================================== */

  async function createWorkflowBoard(
    projectId,
    name
  ) {
    if (denied('projects', 'create')) return false;

    try {
      const position = workflowBoards.filter(
        (b) => b.projectId === projectId
      ).length;

      const id = genId();

      const { error } =
        await supabase
          .from('workflow_boards')
          .insert({
            id,
            project_id: projectId,
            name,
            position,
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();

      setSelectedBoardId(id);
      setShowWorkflowBoardForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de créer le workflow."
      );
    }
  }

  async function renameWorkflowBoard(
    boardId,
    name
  ) {
    if (denied('projects', 'edit')) return false;

    try {
      const { error } =
        await supabase
          .from('workflow_boards')
          .update({ name })
          .eq('id', boardId);

      if (error) throw error;

      await loadData();

      setShowWorkflowBoardForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de renommer le workflow."
      );
    }
  }

  async function deleteWorkflowBoard(boardId) {
    if (denied('projects', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('workflow_boards')
          .delete()
          .eq('id', boardId);

      if (error) throw error;

      await loadData();

      setSelectedBoardId((current) =>
        current === boardId ? null : current
      );
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer le workflow.'
      );
    }
  }

  function nextWorkflowNodePosition(boardId) {
    const count = workflowNodes.filter(
      (n) => n.boardId === boardId
    ).length;

    const col = count % 4;
    const row = Math.floor(count / 4);

    return {
      x: 40 + col * 230,
      y: 40 + row * 130,
    };
  }

  async function toggleTaskInBoard(
    boardId,
    projectId,
    task
  ) {
    if (denied('projects', 'edit')) return false;

    const existing = workflowNodes.find(
      (n) =>
        n.boardId === boardId &&
        n.taskId === task.id
    );

    if (existing) {
      await removeWorkflowNode(existing.id);
      return;
    }

    try {
      const pos = nextWorkflowNodePosition(
        boardId
      );

      const { error } =
        await supabase
          .from('workflow_nodes')
          .insert({
            id: genId(),
            project_id: projectId,
            board_id: boardId,
            task_id: task.id,
            kind: 'task',
            pos_x: pos.x,
            pos_y: pos.y,
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'ajouter la tâche au canvas."
      );
    }
  }

  async function addWorkflowNote(
    boardId,
    projectId
  ) {
    if (denied('projects', 'create')) return false;

    try {
      const pos = nextWorkflowNodePosition(
        boardId
      );

      const { error } =
        await supabase
          .from('workflow_nodes')
          .insert({
            id: genId(),
            project_id: projectId,
            board_id: boardId,
            kind: 'note',
            content: '',
            pos_x: pos.x,
            pos_y: pos.y,
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'ajouter une note."
      );
    }
  }

  async function updateWorkflowNoteContent(
    nodeId,
    content
  ) {
    if (denied('projects', 'edit')) return false;

    setWorkflowNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? { ...n, content }
          : n
      )
    );

    try {
      const { error } =
        await supabase
          .from('workflow_nodes')
          .update({ content })
          .eq('id', nodeId);

      if (error) throw error;
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer la note."
      );
    }
  }

  async function moveWorkflowNode(
    nodeId,
    posX,
    posY
  ) {
    if (denied('projects', 'edit')) return false;

    setWorkflowNodes((prev) =>
      prev.map((n) =>
        n.id === nodeId
          ? { ...n, posX, posY }
          : n
      )
    );

    try {
      const { error } =
        await supabase
          .from('workflow_nodes')
          .update({
            pos_x: posX,
            pos_y: posY,
          })
          .eq('id', nodeId);

      if (error) throw error;
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer la position."
      );
    }
  }

  async function removeWorkflowNode(nodeId) {
    if (denied('projects', 'delete')) return false;

    const previousNodes = workflowNodes;
    const previousEdges = workflowEdges;

    setWorkflowNodes((prev) =>
      prev.filter((n) => n.id !== nodeId)
    );

    setWorkflowEdges((prev) =>
      prev.filter(
        (e) =>
          e.sourceId !== nodeId &&
          e.targetId !== nodeId
      )
    );

    try {
      const { error } =
        await supabase
          .from('workflow_nodes')
          .delete()
          .eq('id', nodeId);

      if (error) throw error;
    } catch (error) {
      console.error(error);

      setWorkflowNodes(previousNodes);
      setWorkflowEdges(previousEdges);

      showToast(
        'Impossible de retirer cet élément du canvas.'
      );
    }
  }

  async function addWorkflowEdge(
    sourceId,
    targetId,
    boardId
  ) {
    if (denied('projects', 'create')) return false;

    const tempEdge = {
      id: genId(),
      projectId: selectedProjectId,
      boardId,
      sourceId,
      targetId,
    };

    setWorkflowEdges((prev) => [
      ...prev,
      tempEdge,
    ]);

    try {
      const { error } =
        await supabase
          .from('workflow_edges')
          .insert({
            id: tempEdge.id,
            project_id: selectedProjectId,
            board_id: boardId,
            source_id: sourceId,
            target_id: targetId,
          });

      if (error) throw error;
    } catch (error) {
      console.error(error);

      setWorkflowEdges((prev) =>
        prev.filter(
          (e) => e.id !== tempEdge.id
        )
      );

      showToast(
        "Impossible de créer la flèche."
      );
    }
  }

  async function deleteWorkflowEdge(edgeId) {
    if (denied('projects', 'delete')) return false;

    const previousEdges = workflowEdges;

    setWorkflowEdges((prev) =>
      prev.filter((e) => e.id !== edgeId)
    );

    try {
      const { error } =
        await supabase
          .from('workflow_edges')
          .delete()
          .eq('id', edgeId);

      if (error) throw error;
    } catch (error) {
      console.error(error);

      setWorkflowEdges(previousEdges);

      showToast(
        'Impossible de supprimer la flèche.'
      );
    }
  }

  /* =====================================================
     CYCLES RUGBY (ECOLES / SEANCES / EXERCICES)
  ===================================================== */

  async function saveSchool(data) {
    const isEditing = showSchoolForm && typeof showSchoolForm === 'object';
    if (denied('cycles', isEditing ? 'edit' : 'create')) return false;

    const row = {
      name: data.name,
      kind: data.kind || null,
      address: data.address || null,
      contacts: data.contacts || null,
      convention_status: data.conventionStatus || 'aucune',
      convention_sent_on: data.conventionSentOn || null,
      convention_signed_on: data.conventionSignedOn || null,
      convention_valid_until: data.conventionValidUntil || null,
    };

    try {
      if (isEditing) {
        const { error } = await supabase
          .from('schools')
          .update(row)
          .eq('id', showSchoolForm.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('schools').insert({
          id: genId(),
          ...row,
          created_by: session.displayName,
        });

        if (error) throw error;
      }

      await loadData();

      setShowSchoolForm(null);
    } catch (error) {
      console.error(error);

      showToast("Impossible d'enregistrer l'école.");
    }
  }

  async function deleteSchool(id) {
    if (denied('cycles', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('schools')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setSelectedSchoolId(null);
      setSelectedClassId(null);
      setSelectedSessionId(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de supprimer l'école."
      );
    }
  }

  async function saveClass(schoolId, data) {
    if (denied('cycles', showClassForm && typeof showClassForm === 'object' ? 'edit' : 'create')) return false;

    try {
      if (
        showClassForm &&
        typeof showClassForm === 'object'
      ) {
        const { error } =
          await supabase
            .from('school_classes')
            .update({
              name: data.name,
              headcount: data.headcount,
              day_of_week: data.dayOfWeek || null,
              time: data.time || null,
              duration_minutes:
                data.durationMinutes || null,
              teacher: data.teacher || null,
              location: data.location || null,
              notes: data.notes || null,
            })
            .eq('id', showClassForm.id);

        if (error) throw error;
      } else {
        const { error } =
          await supabase
            .from('school_classes')
            .insert({
              id: genId(),
              school_id: schoolId,
              name: data.name,
              headcount: data.headcount,
              day_of_week: data.dayOfWeek || null,
              time: data.time || null,
              duration_minutes:
                data.durationMinutes || null,
              teacher: data.teacher || null,
              location: data.location || null,
              notes: data.notes || null,
              created_by: session.displayName,
            });

        if (error) throw error;
      }

      await loadData();

      setShowClassForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer la classe."
      );
    }
  }

  async function deleteClass(id) {
    if (denied('cycles', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('school_classes')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setSelectedClassId(null);
      setSelectedSessionId(null);
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer la classe.'
      );
    }
  }

  async function saveSession(classId, data) {
    if (denied('cycles', showSessionForm && typeof showSessionForm === 'object' ? 'edit' : 'create')) return false;

    try {
      const isEditing =
        showSessionForm &&
        typeof showSessionForm === 'object';

      const wasFirstSession =
        !isEditing &&
        selectedClassSessions.length === 0;

      if (isEditing) {
        const { error } =
          await supabase
            .from('school_sessions')
            .update({
              session_date: data.date,
              session_time: data.time || null,
              title: data.title || null,
              objective: data.objective || null,
              coach: data.coach || null,
            })
            .eq('id', showSessionForm.id);

        if (error) throw error;
      } else {
        const { error } =
          await supabase
            .from('school_sessions')
            .insert({
              id: genId(),
              class_id: classId,
              session_date: data.date,
              session_time: data.time || null,
              title: data.title || null,
              objective: data.objective || null,
              coach: data.coach || null,
              created_by: session.displayName,
            });

        if (error) throw error;
      }

      await loadData();

      setShowSessionForm(null);

      if (wasFirstSession) {
        const [fy, fm, fd] = data.date
          .split('-')
          .map(Number);

        const nextWeek = new Date(
          fy,
          fm - 1,
          fd + 7
        );

        setAutoScheduleOffer({
          classId,
          startDate: dateToISO(nextWeek),
          time: data.time || null,
        });
      }
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer la séance."
      );
    }
  }

  async function autoScheduleRemainingSessions(
    classId,
    startIso,
    time
  ) {
    if (denied('cycles', 'create')) return false;

    try {
      const cls = schoolClasses.find(
        (c) => c.id === classId
      );

      const existingCount = schoolSessions.filter(
        (s) => s.classId === classId
      ).length;

      const remaining = 6 - existingCount;

      if (remaining <= 0) return;

      const dates = computeAutoSessionDates({
        startIso,
        count: remaining,
      });

      if (dates.length === 0) {
        showToast(
          "Impossible de programmer d'autres séances."
        );
        return;
      }

      const sessionTime =
        time || cls?.time || null;

      const rows = dates.map((date) => ({
        id: genId(),
        class_id: classId,
        session_date: date,
        session_time: sessionTime,
        created_by: session.displayName,
      }));

      const { error } =
        await supabase
          .from('school_sessions')
          .insert(rows);

      if (error) throw error;

      await loadData();

      const duration =
        cls?.durationMinutes || 60;

      const hasConflicts = dates.some((date) =>
        schoolSessions.some(
          (s) =>
            s.classId !== classId &&
            s.date === date &&
            timeRangesOverlap(
              sessionTime,
              duration,
              s.time,
              schoolClasses.find(
                (c) => c.id === s.classId
              )?.durationMinutes || 60
            )
        )
      );

      showToast(
        hasConflicts
          ? `${dates.length} séance(s) programmée(s) — certaines sont en conflit avec une autre classe (affiché en rouge).`
          : `${dates.length} séance(s) programmée(s) automatiquement.`
      );
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de programmer les séances automatiquement.'
      );
    }
  }

  async function deleteSession(id) {
    if (denied('cycles', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('school_sessions')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setSelectedSessionId(null);
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer la séance.'
      );
    }
  }

  async function saveExercise(sessionId, data) {
    if (denied('cycles', showExerciseForm && typeof showExerciseForm === 'object' ? 'edit' : 'create')) return false;

    try {
      if (
        showExerciseForm &&
        typeof showExerciseForm === 'object'
      ) {
        const { error } =
          await supabase
            .from('school_exercises')
            .update({
              title: data.title,
              content: data.content || null,
              duration_minutes:
                data.durationMinutes || null,
              objective: data.objective || null,
              material: data.material || null,
              variant: data.variant || null,
            })
            .eq('id', showExerciseForm.id);

        if (error) throw error;
      } else {
        const { error } =
          await supabase
            .from('school_exercises')
            .insert({
              id: genId(),
              session_id: sessionId,
              title: data.title,
              content: data.content || null,
              duration_minutes:
                data.durationMinutes || null,
              objective: data.objective || null,
              material: data.material || null,
              variant: data.variant || null,
              position: schoolExercises.filter(
                (e) => e.sessionId === sessionId
              ).length,
              created_by: session.displayName,
            });

        if (error) throw error;
      }

      await loadData();

      setShowExerciseForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer l'exercice."
      );
    }
  }

  async function deleteExercise(id) {
    if (denied('cycles', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('school_exercises')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de supprimer l'exercice."
      );
    }
  }

  async function saveSessionReview(sessionId, review) {
    if (denied('cycles', 'edit')) return false;

    try {
      const { error } = await supabase
        .from('school_sessions')
        .update({ review: review || null })
        .eq('id', sessionId);

      if (error) throw error;

      setSchoolSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, review } : s))
      );
      return true;
    } catch (error) {
      console.error(error);
      showToast("Impossible d'enregistrer le bilan.");
      return false;
    }
  }

  // Échange un exercice avec son voisin (ordre du déroulé).
  async function moveSchoolExercise(ordered, index, delta) {
    if (denied('cycles', 'edit')) return false;

    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;

    const next = [...ordered];
    [next[index], next[target]] = [next[target], next[index]];

    try {
      const results = await Promise.all(
        next.map((ex, i) =>
          ex.position === i
            ? null
            : supabase
                .from('school_exercises')
                .update({ position: i })
                .eq('id', ex.id)
        )
      );

      const failed = results.find((r) => r && r.error);
      if (failed) throw failed.error;

      await loadData();
    } catch (error) {
      console.error(error);
      showToast("Impossible de changer l'ordre des exercices.");
    }
  }

  async function uploadSchoolDocument(schoolId, data) {
    if (denied('cycles', 'create')) return false;

    try {
      const ext = data.file.name.includes('.')
        ? data.file.name.split('.').pop().replace(/[^a-zA-Z0-9]/g, '')
        : '';
      const path = `scolaire/${schoolId}/${genId()}${ext ? '.' + ext : ''}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(path, data.file);

      if (uploadError) throw uploadError;

      const { error } = await supabase.from('school_documents').insert({
        id: genId(),
        school_id: schoolId,
        class_id: data.classId || null,
        name: data.name,
        kind: data.kind,
        direction: data.direction,
        doc_date: data.docDate || null,
        storage_path: path,
        mime_type: data.file.type || '',
        size: data.file.size,
        uploaded_by: session.displayName,
      });

      if (error) {
        await supabase.storage.from('documents').remove([path]);
        throw error;
      }

      await loadData();
      setShowSchoolDocForm(null);
      return true;
    } catch (error) {
      console.error(error);
      showToast("Impossible d'ajouter le document.");
      return false;
    }
  }

  async function deleteSchoolDocument(doc) {
    if (denied('cycles', 'delete')) return false;

    try {
      const { error } = await supabase
        .from('school_documents')
        .delete()
        .eq('id', doc.id);

      if (error) throw error;

      if (doc.storagePath) {
        await supabase.storage.from('documents').remove([doc.storagePath]);
      }

      await loadData();
    } catch (error) {
      console.error(error);
      showToast('Impossible de supprimer le document.');
    }
  }

  /* =====================================================
     EDR - SEANCES (CATEGORIES / SEANCES / EXERCICES)
  ===================================================== */

  async function saveCategory(name) {
    if (denied('seances', showCategoryForm && typeof showCategoryForm === 'object' ? 'edit' : 'create')) return false;

    try {
      if (
        showCategoryForm &&
        typeof showCategoryForm === 'object'
      ) {
        const { error } =
          await supabase
            .from('edr_categories')
            .update({ name })
            .eq('id', showCategoryForm.id);

        if (error) throw error;
      } else {
        const { error } =
          await supabase
            .from('edr_categories')
            .insert({
              id: genId(),
              name,
              created_by: session.displayName,
            });

        if (error) throw error;
      }

      await loadData();

      setShowCategoryForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer la catégorie."
      );
    }
  }

  async function deleteCategory(id) {
    if (denied('seances', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('edr_categories')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setSelectedCategoryId(null);
      setSelectedEdrSessionId(null);
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer la catégorie.'
      );
    }
  }

  async function saveEdrSession(categoryId, data) {
    if (denied('seances', showEdrSessionForm && typeof showEdrSessionForm === 'object' ? 'edit' : 'create')) return false;

    try {
      if (
        showEdrSessionForm &&
        typeof showEdrSessionForm === 'object'
      ) {
        const { error } =
          await supabase
            .from('edr_sessions')
            .update({
              session_date: data.date,
              session_time: data.time || null,
            })
            .eq('id', showEdrSessionForm.id);

        if (error) throw error;
      } else {
        const { error } =
          await supabase
            .from('edr_sessions')
            .insert({
              id: genId(),
              category_id: categoryId,
              session_date: data.date,
              session_time: data.time || null,
              created_by: session.displayName,
            });

        if (error) throw error;
      }

      await loadData();

      setShowEdrSessionForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer la séance."
      );
    }
  }

  async function deleteEdrSession(id) {
    if (denied('seances', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('edr_sessions')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setSelectedEdrSessionId(null);
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer la séance.'
      );
    }
  }

  async function saveEdrExercise(sessionId, data) {
    if (denied('seances', showEdrExerciseForm && typeof showEdrExerciseForm === 'object' ? 'edit' : 'create')) return false;

    try {
      if (
        showEdrExerciseForm &&
        typeof showEdrExerciseForm === 'object'
      ) {
        const { error } =
          await supabase
            .from('edr_exercises')
            .update({
              title: data.title,
              content: data.content || null,
            })
            .eq('id', showEdrExerciseForm.id);

        if (error) throw error;
      } else {
        const { error } =
          await supabase
            .from('edr_exercises')
            .insert({
              id: genId(),
              session_id: sessionId,
              title: data.title,
              content: data.content || null,
              created_by: session.displayName,
            });

        if (error) throw error;
      }

      await loadData();

      setShowEdrExerciseForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer l'exercice."
      );
    }
  }

  async function deleteEdrExercise(id) {
    if (denied('seances', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('edr_exercises')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de supprimer l'exercice."
      );
    }
  }

  /* =====================================================
     EVENEMENTS
  ===================================================== */

  async function addEvent(data) {
    if (denied('planning', 'create')) return false;

    try {
      const { error } =
        await supabase
          .from('events')
          .insert({
            id: genId(),
            title: data.title,
            event_date: data.date,
            event_time: data.time || null,
            assignee:
              data.assignee ||
              session.displayName,
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();

      setShowEventForm(false);

      showToast('Événement ajouté.');
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'ajouter l'événement."
      );
    }
  }

  async function deleteEvent(id) {
    if (denied('planning', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('events')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de supprimer l'événement."
      );
    }
  }

  function getMemberColor(displayName) {
    const idx = users.findIndex(
      (u) => u.displayName === displayName
    );

    return MEMBER_COLORS[
      Math.max(0, idx) % MEMBER_COLORS.length
    ];
  }

  /* =====================================================
     CHAT
  ===================================================== */

  async function sendMessage(channel, text) {
    if (!text.trim()) return;

    const id = genId();

    try {
      const { error } =
        await supabase
          .from('messages')
          .insert({
            id,
            channel,
            sender_username:
              session.username,
            sender_display_name:
              session.displayName,
            text: text.trim(),
          });

      if (error) throw error;

      setMessages((prev) => {
        if (prev.some((m) => m.id === id)) {
          return prev;
        }

        return [
          ...prev,
          {
            id,
            channel,
            senderUsername:
              session.username,
            senderDisplayName:
              session.displayName,
            text: text.trim(),
            createdAt:
              new Date().toISOString(),
          },
        ];
      });
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'envoyer le message."
      );
    }
  }

  /* =====================================================
     DOCUMENTS
  ===================================================== */

  async function createFolder(name) {
    if (denied('docs', 'create')) return false;

    try {
      const { error } =
        await supabase
          .from('doc_folders')
          .insert({
            id: genId(),
            name,
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();

      setShowFolderForm(false);

      showToast('Dossier créé.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de créer le dossier.'
      );
    }
  }

  async function deleteFolder(id) {
    if (denied('docs', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('doc_folders')
          .delete()
          .eq('id', id);

      if (error) throw error;

      if (docFolderFilter === id) {
        setDocFolderFilter('all');
      }

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer le dossier.'
      );
    }
  }

  async function uploadDocumentFile({
    file,
    name,
    folderId,
    projectId,
    taskId,
  }) {
    const ext = file.name.includes('.')
      ? file.name
          .split('.')
          .pop()
          .replace(/[^a-zA-Z0-9]/g, '')
      : '';

    const path = `${genId()}${
      ext ? '.' + ext : ''
    }`;

    const { error: uploadError } =
      await supabase.storage
        .from('documents')
        .upload(path, file);

    if (uploadError) throw uploadError;

    const docId = genId();

    const { error } =
      await supabase
        .from('documents')
        .insert({
          id: docId,
          name,
          storage_path: path,
          mime_type: file.type || '',
          size: file.size,
          folder_id: folderId,
          project_id: projectId,
          task_id: taskId,
          uploaded_by: session.displayName,
        });

    if (error) throw error;

    return docId;
  }

  async function uploadDocument({
    file,
    name,
    folderId,
    projectId,
    taskId,
  }) {
    if (denied('docs', 'create')) return false;

    try {
      await uploadDocumentFile({
        file,
        name,
        folderId,
        projectId,
        taskId,
      });

      await loadData();

      setShowDocumentUpload(null);

      showToast('Document ajouté.');
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'ajouter le document."
      );
    }
  }

  async function reclassifyDocument(id, data) {
    if (denied('docs', 'edit')) return false;

    try {
      const { error } =
        await supabase
          .from('documents')
          .update({
            folder_id: data.folderId,
            project_id: data.projectId,
            task_id: data.taskId,
          })
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setReclassifyDoc(null);

      showToast('Document rangé.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de ranger le document.'
      );
    }
  }

  async function deleteDocument(doc) {
    if (denied('docs', 'delete')) return false;

    try {
      await supabase.storage
        .from('documents')
        .remove([doc.storagePath]);

      const { error } =
        await supabase
          .from('documents')
          .delete()
          .eq('id', doc.id);

      if (error) throw error;

      await loadData();

      showToast('Document supprimé.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer le document.'
      );
    }
  }

  function getDocumentUrl(doc) {
    return supabase.storage
      .from('documents')
      .getPublicUrl(doc.storagePath).data
      .publicUrl;
  }

  /* =====================================================
     GESTION PLANNING
  ===================================================== */

  async function ensurePlanningFolder() {
    const existing = docFolders.find(
      (f) =>
        f.name.trim().toLowerCase() === 'planning'
    );

    if (existing) return existing.id;

    const id = genId();

    const { error } =
      await supabase.from('doc_folders').insert({
        id,
        name: 'Planning',
        created_by: session.displayName,
      });

    if (error) throw error;

    return id;
  }

  async function createPlanningWeek({
    userDisplayName,
    date,
  }) {
    if (denied('gestion-planning', 'create')) return false;

    try {
      const { week, year } = getISOWeekYear(
        new Date(date)
      );

      const exists = planningWeeks.some(
        (w) =>
          w.userDisplayName === userDisplayName &&
          w.weekNumber === week &&
          w.year === year
      );

      if (exists) {
        showToast(
          'Cette semaine existe déjà pour cet utilisateur.'
        );
        return;
      }

      const { error } =
        await supabase
          .from('planning_weeks')
          .insert({
            id: genId(),
            user_display_name: userDisplayName,
            week_number: week,
            year,
            status: 'brouillon',
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();

      setShowPlanningWeekForm(false);
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de créer la semaine.'
      );
    }
  }

  async function deletePlanningWeek(id) {
    if (denied('gestion-planning', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('planning_weeks')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setSelectedPlanningWeekId(null);
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer la semaine.'
      );
    }
  }

  async function savePlanningEntry(
    weekId,
    dayIndex,
    data
  ) {
    if (denied('gestion-planning', showPlanningEntryForm && typeof showPlanningEntryForm === 'object' && showPlanningEntryForm.entry ? 'edit' : 'create')) return false;

    try {
      const editingEntry =
        showPlanningEntryForm &&
        typeof showPlanningEntryForm === 'object'
          ? showPlanningEntryForm.entry
          : null;

      if (editingEntry) {
        const { error } =
          await supabase
            .from('planning_entries')
            .update({
              start_time: data.startTime,
              end_time: data.endTime,
              description: data.description,
            })
            .eq('id', editingEntry.id);

        if (error) throw error;
      } else {
        const { error } =
          await supabase
            .from('planning_entries')
            .insert({
              id: genId(),
              week_id: weekId,
              day_index: dayIndex,
              start_time: data.startTime,
              end_time: data.endTime,
              description: data.description,
            });

        if (error) throw error;
      }

      await loadData();

      setShowPlanningEntryForm(null);
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer l'horaire."
      );
    }
  }

  async function deletePlanningEntry(id) {
    if (denied('gestion-planning', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('planning_entries')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de supprimer l'horaire."
      );
    }
  }

  function buildPlanningPdf(week, entries, monday, logo) {
    const doc = new jsPDF({ format: 'a4' });
    const { W } = pdfPageSize(doc);
    const M = 12;
    const width = W - 2 * M;
    const weekLabel = `Semaine ${String(week.weekNumber).padStart(2, '0')} de ${week.year}`;

    const sunday = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + 6
    );
    const fmt = (d) =>
      `${String(d.getDate()).padStart(2, '0')}/${String(
        d.getMonth() + 1
      ).padStart(2, '0')}/${d.getFullYear()}`;

    let y = pdfDrawBanner(doc, {
      logo,
      title: 'Feuille de temps hebdomadaire',
      lines: [
        `${weekLabel} · du ${fmt(monday)} au ${fmt(sunday)}`,
        `Utilisateur : ${week.userDisplayName}`,
      ],
    });

    const cols = [
      { key: 'day', label: 'Jour', w: 34, bold: true },
      { key: 'slot', label: 'Horaire', w: 30 },
      { key: 'desc', label: 'Description', w: width - 34 - 30 - 24 },
      { key: 'dur', label: 'Durée', w: 24, right: true },
    ];

    const rows = [];
    const dayTotals = [];
    let weekTotalMinutes = 0;
    let workedDays = 0;

    DAY_LABELS_FULL.forEach((label, dayIndex) => {
      const dayEntries = entries
        .filter((e) => e.dayIndex === dayIndex)
        .sort((a, b) =>
          (a.startTime || '').localeCompare(b.startTime || '')
        );

      const dayDate = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + dayIndex
      );
      const dayLabel = `${label} ${String(dayDate.getDate()).padStart(
        2,
        '0'
      )}/${String(dayDate.getMonth() + 1).padStart(2, '0')}`;

      if (dayEntries.length === 0) {
        rows.push({
          kind: 'empty',
          cells: { day: dayLabel, slot: '—', desc: 'Aucun horaire', dur: '—' },
        });
        dayTotals.push(0);
        return;
      }

      let dayTotalMinutes = 0;
      dayEntries.forEach((entry, i) => {
        const duration = entryDurationMinutes(entry);
        dayTotalMinutes += duration;
        rows.push({
          cells: {
            day: i === 0 ? dayLabel : '',
            slot: `${entry.startTime || '--:--'} - ${entry.endTime || '--:--'}`,
            desc: entry.description || '',
            dur: formatMinutes(duration),
          },
        });
      });

      if (dayEntries.length > 1) {
        rows.push({
          kind: 'subtotal',
          cells: {
            day: '',
            slot: '',
            desc: `Total ${label.toLowerCase()}`,
            dur: formatMinutes(dayTotalMinutes),
          },
        });
      }

      weekTotalMinutes += dayTotalMinutes;
      if (dayTotalMinutes > 0) workedDays += 1;
      dayTotals.push(dayTotalMinutes);
    });

    y = pdfTable(doc, { x0: M, y, cols, rows });
    y = pdfTotalRow(doc, {
      x0: M,
      y,
      width,
      label: 'TOTAL SEMAINE (lundi au dimanche)',
      value: formatMinutes(weekTotalMinutes),
    });

    const avg = workedDays
      ? formatMinutes(Math.round(weekTotalMinutes / workedDays))
      : '—';
    const busiest = dayTotals.reduce(
      (best, v, i) => (v > best.v ? { v, i } : best),
      { v: 0, i: -1 }
    );

    pdfSummaryBox(doc, {
      x0: M,
      y: y + 7,
      width: 100,
      title: 'Récapitulatif de la semaine',
      items: [
        ['Créneaux saisis', String(entries.length)],
        ['Jours travaillés', `${workedDays} / 7`],
        ['Moyenne par jour travaillé', avg],
        [
          'Journée la plus chargée',
          busiest.i >= 0
            ? `${DAY_LABELS_FULL[busiest.i]} (${formatMinutes(busiest.v)})`
            : '—',
        ],
        ['Total semaine', formatMinutes(weekTotalMinutes)],
      ],
    });

    pdfDrawFooters(doc, {
      moduleLabel: 'Feuille de temps',
      seasonLabel: seasonOf(
        `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-01`
      ),
    });

    return doc;
  }

  // Refait les PDF des semaines déjà validées avec la charte actuelle,
  // en remplaçant le fichier du document existant (même document, même dossier).
  async function refreshPlanningPdfs(weeks) {
    const targets = weeks
      .filter((w) => w.status === 'valide' && w.documentId)
      .map((w) => ({
        week: w,
        doc: documents.find((d) => d.id === w.documentId),
      }))
      .filter((t) => t.doc);

    if (targets.length === 0) {
      showToast('Aucun PDF validé à mettre à jour.');
      return;
    }

    setRefreshingPlanningPdfs(true);
    let done = 0;
    let failed = 0;

    try {
      const logo = await loadUsbLogo();

      for (const { week, doc: oldDoc } of targets) {
        try {
          const monday = getMondayOfISOWeek(week.weekNumber, week.year);
          const weekEntries = planningEntries
            .filter((e) => e.weekId === week.id)
            .sort((a, b) => a.dayIndex - b.dayIndex);
          const pdf = buildPlanningPdf(week, weekEntries, monday, logo);
          const blob = pdf.output('blob');
          const path = `${genId()}.pdf`;

          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(path, blob, { contentType: 'application/pdf' });
          if (uploadError) throw uploadError;

          const { error } = await supabase
            .from('documents')
            .update({
              storage_path: path,
              size: blob.size,
              mime_type: 'application/pdf',
            })
            .eq('id', oldDoc.id);
          if (error) {
            await supabase.storage.from('documents').remove([path]);
            throw error;
          }

          if (oldDoc.storagePath) {
            await supabase.storage
              .from('documents')
              .remove([oldDoc.storagePath]);
          }
          done += 1;
        } catch (error) {
          console.error(error);
          failed += 1;
        }
      }

      await loadData();
    } finally {
      setRefreshingPlanningPdfs(false);
    }

    showToast(
      failed
        ? `${done} PDF mis à jour, ${failed} en échec.`
        : `${done} PDF mis à jour au nouveau format.`
    );
  }

  async function validatePlanningWeek(
    week,
    entries,
    monday
  ) {
    if (denied('gestion-planning', 'edit')) return false;

    try {
      setValidatingPlanningWeek(true);

      const logo = await loadUsbLogo();
      const pdf = buildPlanningPdf(
        week,
        entries,
        monday,
        logo
      );

      const blob = pdf.output('blob');

      const fileName = `Semaine_${String(
        week.weekNumber
      ).padStart(2, '0')}_${
        week.year
      }_${week.userDisplayName.replace(
        /\s+/g,
        '_'
      )}.pdf`;

      const file = new File(
        [blob],
        fileName,
        { type: 'application/pdf' }
      );

      const folderId =
        await ensurePlanningFolder();

      const docId = await uploadDocumentFile({
        file,
        name: fileName,
        folderId,
        projectId: null,
        taskId: null,
      });

      const { error } =
        await supabase
          .from('planning_weeks')
          .update({
            status: 'valide',
            validated_at: new Date().toISOString(),
            document_id: docId,
          })
          .eq('id', week.id);

      if (error) throw error;

      await loadData();

      showToast('Semaine validée et PDF généré.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de valider la semaine.'
      );
    } finally {
      setValidatingPlanningWeek(false);
    }
  }

  /* =====================================================
     EVALUATIONS
  ===================================================== */

  async function createPlayer(data) {
    if (denied('evaluations', 'create')) return false;

    try {
      const id = genId();

      const { error } =
        await supabase
          .from('players')
          .insert({
            id,
            first_name: data.firstName,
            last_name: data.lastName,
            age: data.age,
            category: data.category,
            positions: data.positions,
            height_cm: data.heightCm,
            weight_kg: data.weightKg,
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();

      setShowPlayerForm(false);
      setSelectedPlayerId(id);

      showToast('Joueur créé.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de créer le joueur.'
      );
    }
  }

  async function updatePlayer(id, data) {
    if (denied('evaluations', 'edit')) return false;

    try {
      const { error } =
        await supabase
          .from('players')
          .update({
            first_name: data.firstName,
            last_name: data.lastName,
            age: data.age,
            category: data.category,
            positions: data.positions,
            height_cm: data.heightCm,
            weight_kg: data.weightKg,
          })
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setShowPlayerForm(false);

      showToast('Joueur mis à jour.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de modifier le joueur.'
      );
    }
  }

  async function deletePlayer(id) {
    if (denied('evaluations', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('players')
          .delete()
          .eq('id', id);

      if (error) throw error;

      setSelectedPlayerId(null);

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer le joueur.'
      );
    }
  }

  async function createEvaluation(
    playerId,
    scores,
    priorities = []
  ) {
    if (denied('evaluations', 'create')) return false;

    try {
      // Un éducateur ne crée qu'un avis : c'est un responsable qui
      // compose ensuite l'évaluation (avis global).
      const isOpinion = session.role === 'educateur';

      const { error } =
        await supabase
          .from('evaluations')
          .insert({
            id: genId(),
            player_id: playerId,
            scores: { ...scores, _scale: EVAL_MAX },
            priorities,
            evaluated_by: session.displayName,
            kind: isOpinion ? 'avis' : 'evaluation',
            status: 'en_attente',
            author_id: session.authId || null,
          });

      if (error) throw error;

      await loadData();

      setShowEvaluationForm(false);
      setViewingEvaluationId(null);

      showToast(
        isOpinion
          ? 'Avis envoyé.'
          : 'Évaluation enregistrée.'
      );
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer l'évaluation."
      );
    }
  }

  async function updateEvaluationPriorities(id, priorities) {
    if (denied('evaluations', 'edit')) return false;

    try {
      const { error } =
        await supabase
          .from('evaluations')
          .update({ priorities })
          .eq('id', id);

      if (error) throw error;

      await loadData();

      showToast('Axes de travail enregistrés.');

      return true;
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer les axes de travail."
      );

      return false;
    }
  }

  async function deleteEvaluation(id) {
    if (denied('evaluations', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('evaluations')
          .delete()
          .eq('id', id);

      if (error) throw error;

      setViewingEvaluationId(null);

      await loadData();
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de supprimer l'évaluation."
      );
    }
  }

  // Avis global : devient l'évaluation officielle du joueur, et les
  // avis utilisés sont marqués « pris en compte ».
  async function validateGlobalEvaluation(
    playerId,
    scores,
    priorities,
    opinions
  ) {
    if (denied('evaluations', 'create')) return false;

    if (session.role === 'educateur') {
      showToast(
        "Seul un responsable peut valider l'avis global."
      );
      return false;
    }

    try {
      const now = new Date().toISOString();
      const sourceIds = opinions.map((o) => o.id);

      const { error } =
        await supabase
          .from('evaluations')
          .insert({
            id: genId(),
            player_id: playerId,
            scores: { ...scores, _scale: EVAL_MAX },
            priorities,
            evaluated_by: session.displayName,
            kind: 'evaluation',
            status: 'en_attente',
            author_id: session.authId || null,
            source_ids: sourceIds,
            validated_by: session.displayName,
            validated_at: now,
          });

      if (error) throw error;

      if (sourceIds.length) {
        const { error: updateError } =
          await supabase
            .from('evaluations')
            .update({ status: 'integre' })
            .in('id', sourceIds);

        if (updateError) throw updateError;
      }

      await loadData();

      setComposeOpinions(null);
      setViewingEvaluationId(null);

      showToast('Avis global validé.');
      return true;
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible de valider l'avis global."
      );
      return false;
    }
  }

  /* =====================================================
     FINANCE
  ===================================================== */

  async function createTransaction(data) {
    if (denied('finance', 'create')) return false;

    try {
      let documentId = null;

      if (data.file) {
        documentId = await uploadDocumentFile({
          file: data.file,
          name: data.file.name,
          folderId: null,
          projectId: data.projectId,
          taskId: data.taskId,
        });
      }

      const { error } =
        await supabase
          .from('transactions')
          .insert({
            id: genId(),
            project_id: data.projectId,
            task_id: data.taskId,
            type: data.type,
            amount: data.amount,
            reason: data.reason,
            document_id: documentId,
            created_by: session.displayName,
          });

      if (error) throw error;

      await loadData();

      setShowTransactionForm(null);

      showToast('Mouvement enregistré.');
    } catch (error) {
      console.error(error);

      showToast(
        "Impossible d'enregistrer le mouvement."
      );
    }
  }

  async function updateTransaction(id, data) {
    if (denied('finance', 'edit')) return false;

    try {
      let documentId = data.removeDocument
        ? null
        : undefined;

      if (data.file) {
        documentId = await uploadDocumentFile({
          file: data.file,
          name: data.file.name,
          folderId: null,
          projectId: data.projectId,
          taskId: data.taskId,
        });
      }

      const updates = {
        project_id: data.projectId,
        task_id: data.taskId,
        type: data.type,
        amount: data.amount,
        reason: data.reason,
      };

      if (documentId !== undefined) {
        updates.document_id = documentId;
      }

      const { error } =
        await supabase
          .from('transactions')
          .update(updates)
          .eq('id', id);

      if (error) throw error;

      await loadData();

      setShowTransactionForm(null);

      showToast('Mouvement mis à jour.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de modifier le mouvement.'
      );
    }
  }

  async function deleteTransaction(id) {
    if (denied('finance', 'delete')) return false;

    try {
      const { error } =
        await supabase
          .from('transactions')
          .delete()
          .eq('id', id);

      if (error) throw error;

      await loadData();

      showToast('Mouvement supprimé.');
    } catch (error) {
      console.error(error);

      showToast(
        'Impossible de supprimer le mouvement.'
      );
    }
  }

  /* =====================================================
     NAVIGATION
  ===================================================== */

  // Menu limité aux sections que le compte peut voir.
  const visibleNav = NAV_ITEMS.map((item) => {
    if (!item.children) {
      return item.id === 'home' ||
        sessionCan(session, item.id, 'view')
        ? item
        : null;
    }

    const children = item.children.filter((c) =>
      sessionCan(session, c.id, 'view')
    );

    return children.length ? { ...item, children } : null;
  }).filter(Boolean);

  useEffect(() => {
    if (!session) return;

    const allowed =
      activeTab === 'home' ||
      (activeTab === 'admin'
        ? session.role === 'admin'
        : sessionCan(session, activeTab, 'view'));

    if (!allowed) setActiveTab('home');
  }, [session, activeTab]);

  function can(section, action = 'view') {
    return sessionCan(session, section, action);
  }

  // Garde-fou côté interface ; la vraie protection est en base (RLS).
  function denied(section, action) {
    if (can(section, action)) return false;

    showToast(
      "Ton compte n'a pas ce droit dans cette section."
    );
    return true;
  }

  function goToTab(id) {
    if (
      id !== 'home' &&
      id !== 'admin' &&
      !can(id, 'view')
    ) {
      return;
    }

    setActiveTab(id);
    setSelectedProjectId(null);
    setSelectedDay(null);
    setSelectedPlayerId(null);
    setViewingEvaluationId(null);
    setSelectedSchoolId(null);
    setSelectedClassId(null);
    setSelectedSessionId(null);
    setSelectedCategoryId(null);
    setSelectedEdrSessionId(null);
    setSelectedPlanningWeekId(null);
    setSelectedPlanningWeekGroupKey(null);
    setSidebarOpen(false);
    setShowUserMenu(false);
    window.scrollTo(0, 0);
  }

  function getProject(id) {
    return projects.find(
      (project) =>
        project.id === id
    );
  }

  function getProjectColor(id) {
    const project =
      getProject(id);

    return project
      ? project.color
      : '#999';
  }

  function getSchoolColor(schoolId) {
    const idx = schools.findIndex(
      (s) => s.id === schoolId
    );

    return PROJECT_COLORS[
      Math.max(0, idx) % PROJECT_COLORS.length
    ];
  }

  /* =====================================================
     DONNÉES CALCULÉES
  ===================================================== */

  const selectedProject =
    selectedProjectId
      ? getProject(
          selectedProjectId
        )
      : null;

  useEffect(() => {
    setSelectedBoardId(null);
  }, [selectedProjectId]);

  const selectedProjectTasks =
    selectedProject
      ? tasks.filter(
          (task) =>
            task.projectId ===
            selectedProject.id
        )
      : [];

  const tasksById = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      map[t.id] = t;
    });
    return map;
  }, [tasks]);

  const projectWorkflowNodes = useMemo(
    () =>
      selectedProject
        ? workflowNodes.filter(
            (n) =>
              n.projectId === selectedProject.id
          )
        : [],
    [workflowNodes, selectedProject]
  );

  const projectWorkflowBoards = useMemo(
    () =>
      selectedProject
        ? workflowBoards
            .filter(
              (b) =>
                b.projectId === selectedProject.id
            )
            .sort(
              (a, b) => a.position - b.position
            )
        : [],
    [workflowBoards, selectedProject]
  );

  const selectedBoard =
    projectWorkflowBoards.find(
      (b) => b.id === selectedBoardId
    ) ||
    projectWorkflowBoards[0] ||
    null;

  const boardWorkflowNodes = useMemo(
    () =>
      selectedBoard
        ? workflowNodes.filter(
            (n) => n.boardId === selectedBoard.id
          )
        : [],
    [workflowNodes, selectedBoard]
  );

  const boardWorkflowEdges = useMemo(
    () =>
      selectedBoard
        ? workflowEdges.filter(
            (e) => e.boardId === selectedBoard.id
          )
        : [],
    [workflowEdges, selectedBoard]
  );

  const selectedSchool =
    selectedSchoolId
      ? schools.find(
          (s) => s.id === selectedSchoolId
        )
      : null;

  const selectedSchoolClasses = selectedSchool
    ? schoolClasses
        .filter(
          (c) => c.schoolId === selectedSchool.id
        )
        .sort((a, b) =>
          a.name.localeCompare(b.name)
        )
    : [];

  const selectedSchoolSessionCount = schoolSessions.filter(
    (s) =>
      selectedSchoolClasses.some(
        (c) => c.id === s.classId
      )
  ).length;

  const selectedClass =
    selectedClassId
      ? schoolClasses.find(
          (c) => c.id === selectedClassId
        )
      : null;

  const selectedClassSessions = selectedClass
    ? schoolSessions
        .filter(
          (s) => s.classId === selectedClass.id
        )
        .sort((a, b) =>
          (a.date + (a.time || '')).localeCompare(
            b.date + (b.time || '')
          )
        )
    : [];

  const selectedSession =
    selectedSessionId
      ? schoolSessions.find(
          (s) => s.id === selectedSessionId
        )
      : null;

  const selectedSessionExercises = selectedSession
    ? schoolExercises.filter(
        (e) => e.sessionId === selectedSession.id
      )
    : [];

  const selectedCategory =
    selectedCategoryId
      ? edrCategories.find(
          (c) => c.id === selectedCategoryId
        )
      : null;

  const selectedCategorySessions = selectedCategory
    ? edrSessions
        .filter(
          (s) =>
            s.categoryId === selectedCategory.id
        )
        .sort((a, b) =>
          (a.date + (a.time || '')).localeCompare(
            b.date + (b.time || '')
          )
        )
    : [];

  const selectedEdrSession =
    selectedEdrSessionId
      ? edrSessions.find(
          (s) => s.id === selectedEdrSessionId
        )
      : null;

  const selectedEdrSessionExercises =
    selectedEdrSession
      ? edrExercises.filter(
          (e) =>
            e.sessionId === selectedEdrSession.id
        )
      : [];

  const sortedPlanningWeeks = useMemo(
    () =>
      [...planningWeeks].sort((a, b) => {
        if (a.year !== b.year)
          return b.year - a.year;
        return b.weekNumber - a.weekNumber;
      }),
    [planningWeeks]
  );

  const planningWeekGroups = useMemo(() => {
    const map = new Map();

    sortedPlanningWeeks.forEach((w) => {
      const key = `${w.year}-${w.weekNumber}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          year: w.year,
          weekNumber: w.weekNumber,
          monday: getMondayOfISOWeek(
            w.weekNumber,
            w.year
          ),
          weeks: [],
        });
      }

      map.get(key).weeks.push(w);
    });

    return Array.from(map.values());
  }, [sortedPlanningWeeks]);

  const selectedPlanningWeekGroup =
    selectedPlanningWeekGroupKey
      ? planningWeekGroups.find(
          (g) =>
            g.key === selectedPlanningWeekGroupKey
        ) || null
      : null;

  const selectedPlanningWeek =
    selectedPlanningWeekId
      ? planningWeeks.find(
          (w) => w.id === selectedPlanningWeekId
        )
      : null;

  const selectedPlanningWeekEntries =
    selectedPlanningWeek
      ? planningEntries
          .filter(
            (e) =>
              e.weekId === selectedPlanningWeek.id
          )
          .sort(
            (a, b) => a.dayIndex - b.dayIndex
          )
      : [];

  const selectedPlanningWeekMonday =
    selectedPlanningWeek
      ? getMondayOfISOWeek(
          selectedPlanningWeek.weekNumber,
          selectedPlanningWeek.year
        )
      : null;

  const selectedPlanningWeekTotalMinutes =
    selectedPlanningWeekEntries.reduce(
      (sum, e) => sum + entryDurationMinutes(e),
      0
    );

  const selectedPlanningWeekDays = useMemo(() => {
    if (!selectedPlanningWeekMonday) return [];

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(
        selectedPlanningWeekMonday.getFullYear(),
        selectedPlanningWeekMonday.getMonth(),
        selectedPlanningWeekMonday.getDate() + i
      );

      const iso = `${d.getFullYear()}-${String(
        d.getMonth() + 1
      ).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;

      return { date: d, iso, dayIndex: i };
    });
  }, [selectedPlanningWeekMonday]);

  const planningValidatedDocument =
    selectedPlanningWeek?.documentId
      ? documents.find(
          (d) =>
            d.id === selectedPlanningWeek.documentId
        )
      : null;

  const activeProjectsCount =
    projects.filter(
      (p) =>
        p.status ===
        'en_cours'
    ).length;

  const todoTasksCount =
    tasks.filter(
      (t) =>
        t.status !==
        'termine'
    ).length;

  const overdueTasksCount =
    tasks.filter(
      (t) =>
        t.status !==
          'termine' &&
        t.dueDate &&
        daysBetween(
          t.dueDate
        ) < 0
    ).length;

  const upcomingTasks =
    useMemo(
      () =>
        tasks
          .filter(
            (t) =>
              t.status !==
                'termine' &&
              t.dueDate
          )
          .sort((a, b) =>
            a.dueDate.localeCompare(
              b.dueDate
            )
          )
          .slice(0, 5),
      [tasks]
    );

  const tasksByDate =
    useMemo(() => {
      const result = {};

      tasks.forEach(
        (task) => {
          if (!task.dueDate)
            return;

          if (
            !result[
              task.dueDate
            ]
          ) {
            result[
              task.dueDate
            ] = [];
          }

          result[
            task.dueDate
          ].push(task);
        }
      );

      return result;
    }, [tasks]);

  const eventsByDate =
    useMemo(() => {
      const result = {};

      events.forEach((event) => {
        if (!event.date) return;

        if (!result[event.date]) {
          result[event.date] = [];
        }

        result[event.date].push(event);
      });

      Object.values(result).forEach((list) =>
        list.sort((a, b) =>
          (a.time || '').localeCompare(b.time || '')
        )
      );

      return result;
    }, [events]);

  const visibleTasksByDate =
    useMemo(() => {
      if (!filterMember) return tasksByDate;

      const result = {};

      Object.keys(tasksByDate).forEach((date) => {
        const filtered = tasksByDate[date].filter(
          (task) =>
            task.assignees &&
            task.assignees.includes(filterMember)
        );

        if (filtered.length) {
          result[date] = filtered;
        }
      });

      return result;
    }, [tasksByDate, filterMember]);

  const visibleEventsByDate =
    useMemo(() => {
      if (!filterMember) return eventsByDate;

      const result = {};

      Object.keys(eventsByDate).forEach((date) => {
        const filtered = eventsByDate[date].filter(
          (event) => event.assignee === filterMember
        );

        if (filtered.length) {
          result[date] = filtered;
        }
      });

      return result;
    }, [eventsByDate, filterMember]);

  const schoolSessionsByDate = useMemo(() => {
    const result = {};

    schoolSessions.forEach((s) => {
      if (!s.date) return;

      const cls = schoolClasses.find(
        (c) => c.id === s.classId
      );

      const school = cls
        ? schools.find(
            (sc) => sc.id === cls.schoolId
          )
        : null;

      if (!result[s.date]) {
        result[s.date] = [];
      }

      result[s.date].push({
        id: s.id,
        classId: s.classId,
        className: cls ? cls.name : 'Classe',
        schoolId: cls ? cls.schoolId : null,
        schoolName: school
          ? school.name
          : 'École',
        time: s.time,
      });
    });

    Object.values(result).forEach((list) =>
      list.sort((a, b) =>
        (a.time || '').localeCompare(b.time || '')
      )
    );

    return result;
  }, [schoolSessions, schoolClasses, schools]);

  const classPlanningRows = useMemo(() => {
    const byClass = {};

    schoolSessions.forEach((s) => {
      if (!byClass[s.classId]) {
        byClass[s.classId] = [];
      }

      byClass[s.classId].push(s);
    });

    return Object.keys(byClass)
      .map((classId) => {
        const cls = schoolClasses.find(
          (c) => c.id === classId
        );

        if (!cls) return null;

        const school = schools.find(
          (sc) => sc.id === cls.schoolId
        );

        const sessions = byClass[classId].sort(
          (a, b) =>
            (
              a.date + (a.time || '')
            ).localeCompare(
              b.date + (b.time || '')
            )
        );

        return {
          classId,
          className: cls.name,
          schoolId: cls.schoolId,
          schoolName: school
            ? school.name
            : 'École',
          sessions,
        };
      })
      .filter(Boolean)
      .sort((a, b) =>
        (a.sessions[0]?.date || '').localeCompare(
          b.sessions[0]?.date || ''
        )
      );
  }, [schoolSessions, schoolClasses, schools]);

  const activeChatChannel =
    chatRoom === 'global'
      ? 'global'
      : getDmChannel(
          session?.username,
          chatRoom
        );

  const roomMessages = useMemo(
    () =>
      messages.filter(
        (m) => m.channel === activeChatChannel
      ),
    [messages, activeChatChannel]
  );

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [roomMessages.length, chatRoom]);

  const visibleDocuments = useMemo(() => {
    let list = documents;

    if (docFolderFilter === 'none') {
      list = list.filter((d) => !d.folderId);
    } else if (docFolderFilter !== 'all') {
      list = list.filter(
        (d) => d.folderId === docFolderFilter
      );
    }

    if (docSearch.trim()) {
      const q = docSearch.trim().toLowerCase();
      list = list.filter((d) =>
        d.name.toLowerCase().includes(q)
      );
    }

    const sorted = [...list];

    if (docSort === 'name_asc') {
      sorted.sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    } else if (docSort === 'name_desc') {
      sorted.sort((a, b) =>
        b.name.localeCompare(a.name)
      );
    } else if (docSort === 'oldest') {
      sorted.sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      );
    } else {
      sorted.sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    }

    return sorted;
  }, [
    documents,
    docFolderFilter,
    docSearch,
    docSort,
  ]);

  const selectedPlayer = selectedPlayerId
    ? players.find(
        (p) => p.id === selectedPlayerId
      )
    : null;

  // Évaluations officielles (les avis des éducateurs sont à part).
  const officialEvaluations = useMemo(
    () =>
      evaluations.filter(
        (e) => e.kind !== 'avis'
      ),
    [evaluations]
  );

  const playerOpinions = useMemo(
    () =>
      evaluations
        .filter(
          (e) =>
            e.kind === 'avis' &&
            e.playerId === selectedPlayerId
        )
        .sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        ),
    [evaluations, selectedPlayerId]
  );

  const pendingOpinionsByPlayer = useMemo(() => {
    const map = {};
    evaluations.forEach((e) => {
      if (e.kind === 'avis' && e.status === 'en_attente')
        map[e.playerId] = (map[e.playerId] || 0) + 1;
    });
    return map;
  }, [evaluations]);

  const playerEvaluations = useMemo(
    () =>
      officialEvaluations
        .filter(
          (e) => e.playerId === selectedPlayerId
        )
        .sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        ),
    [officialEvaluations, selectedPlayerId]
  );

  const viewingEvaluation = viewingEvaluationId
    ? playerEvaluations.find(
        (e) => e.id === viewingEvaluationId
      ) || playerEvaluations[0]
    : playerEvaluations[0];

  const visibleTransactions = useMemo(
    () =>
      financeProjectFilter === 'all'
        ? transactions
        : transactions.filter(
            (t) =>
              t.projectId === financeProjectFilter
          ),
    [transactions, financeProjectFilter]
  );

  const financeTotals = (list) => {
    const totalIn = list
      .filter((t) => t.type === 'in')
      .reduce((a, t) => a + t.amount, 0);

    const totalOut = list
      .filter((t) => t.type === 'out')
      .reduce((a, t) => a + t.amount, 0);

    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut,
    };
  };

  const currentNavLabel = getNavLabel(activeTab);

  const todayIsoHome = todayISO();

  const nextEvent = useMemo(
    () =>
      events
        .filter((e) => e.date && e.date >= todayIsoHome)
        .sort((a, b) =>
          (a.date + (a.time || '')).localeCompare(
            b.date + (b.time || '')
          )
        )[0] || null,
    [events, todayIsoHome]
  );

  const weekAgenda = useMemo(() => {
    const limit = dateToISO(
      new Date(Date.now() + 7 * 86400000)
    );
    const items = [];
    events.forEach((e) => {
      if (!e.date || e.date < todayIsoHome || e.date > limit)
        return;
      items.push({
        key: 'e' + e.id,
        kind: 'event',
        date: e.date,
        sort: '1' + e.date + (e.time || ''),
        title: e.title,
        subtitle: [
          e.time ? e.time.slice(0, 5) : null,
          e.assignee || null,
        ]
          .filter(Boolean)
          .join(' · ') || 'Événement',
      });
    });
    tasks.forEach((t) => {
      if (t.status === 'termine' || !t.dueDate) return;
      const late = t.dueDate < todayIsoHome;
      if (!late && t.dueDate > limit) return;
      items.push({
        key: 't' + t.id,
        kind: 'task',
        late,
        date: t.dueDate,
        sort: (late ? '0' : '1') + t.dueDate,
        title: t.title,
        subtitle:
          projects.find((p) => p.id === t.projectId)?.name ||
          'Tâche',
      });
    });
    return items
      .sort((a, b) => a.sort.localeCompare(b.sort))
      .slice(0, 7);
  }, [events, tasks, projects, todayIsoHome]);

  const projectProgress = useMemo(
    () =>
      projects
        .filter((p) => p.status === 'en_cours')
        .slice(0, 5)
        .map((p) => {
          const pt = tasks.filter(
            (t) => t.projectId === p.id
          );
          const done = pt.filter(
            (t) => t.status === 'termine'
          ).length;
          return {
            id: p.id,
            name: p.name,
            total: pt.length,
            done,
            pct: pt.length
              ? Math.round((done / pt.length) * 100)
              : 0,
          };
        }),
    [projects, tasks]
  );

  const now = new Date();

  const todayLabelFR =
    `${DAYS_FULL_FR[now.getDay()]} ` +
    `${now.getDate()} ` +
    `${MONTHS_FR[now.getMonth()]} ` +
    `${now.getFullYear()}`;

  /* =====================================================
     SCOLAIRE : ACCUEIL › ÉCOLE › CLASSE
  ===================================================== */

  function openScolaireClass(schoolId, classId, sessionId = null) {
    setSelectedSchoolId(schoolId);
    setSelectedClassId(classId);
    setSelectedSessionId(sessionId);
    window.scrollTo(0, 0);
  }

  function scolaireClassCycle(classId) {
    const today = todayISO();
    const sessions = sortSchoolSessions(
      schoolSessions.filter((s) => s.classId === classId)
    );
    const next = sessions.find((s) => s.date >= today) || null;
    const done = sessions.filter(
      (s) => s.date < today
    ).length;

    return { sessions, next, done, today };
  }

  function renderScolaireBack(label, onClick) {
    return (
      <button type="button" className="sco-back" onClick={onClick}>
        <ChevronLeft size={14} />
        {label}
      </button>
    );
  }

  function renderScolaireDots(classId) {
    const { sessions, next, today } = scolaireClassCycle(classId);
    const slots = Math.max(SCOLAIRE_CYCLE_LENGTH, sessions.length);

    return (
      <div className="sco-dots">
        {Array.from({ length: slots }, (_, i) => {
          const s = sessions[i];
          const state = s
            ? schoolSessionState(s, next?.id, today)
            : 'empty';

          return (
            <div key={i} className="sco-dot-wrap">
              <span className={`sco-dot sco-dot-${state}`}>{i + 1}</span>
              <span className="sco-dot-date">
                {s ? formatDateMonthFR(s.date) : '—'}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  function renderScolaireHome() {
    const today = todayISO();
    const totalPupils = schoolClasses.reduce(
      (sum, c) => sum + (c.headcount || 0),
      0
    );
    const doneCount = schoolSessions.filter((s) => s.date < today).length;
    const plannedTotal = schoolClasses.reduce(
      (sum, c) =>
        sum +
        Math.max(
          SCOLAIRE_CYCLE_LENGTH,
          schoolSessions.filter((s) => s.classId === c.id).length
        ),
      0
    );
    const columns = Math.max(
      SCOLAIRE_CYCLE_LENGTH,
      ...schoolClasses.map(
        (c) => schoolSessions.filter((s) => s.classId === c.id).length
      )
    );

    const alerts = [];
    schools.forEach((school) => {
      const hasClasses = schoolClasses.some((c) => c.schoolId === school.id);
      const text = hasClasses ? conventionAlert(school) : null;
      if (text) alerts.push({ key: `conv-${school.id}`, tone: 'warn', text, schoolId: school.id });
    });
    const seen = new Set();
    sortSchoolSessions(schoolSessions)
      .filter((s) => s.date >= today)
      .forEach((s) => {
        const conflict = findSessionConflict(s, schoolSessions, schoolClasses);
        if (!conflict) return;
        const key = [s.id, conflict.session.id].sort().join('-');
        if (seen.has(key)) return;
        seen.add(key);
        const cls = schoolClasses.find((c) => c.id === s.classId);
        alerts.push({
          key: `conf-${key}`,
          tone: 'red',
          text: `${formatDateFR(s.date)} : ${cls?.name || 'Classe'} et ${conflict.className} se chevauchent`,
          schoolId: cls?.schoolId,
          classId: cls?.id,
          sessionId: s.id,
        });
      });

    return (
      <div className="sco">
        <div className="sco-head">
          <div>
            <p className="sco-eyebrow">Scolaire · Cycles rugby</p>
            <h1 className="font-display sco-title">Scolaire</h1>
            <p className="sco-sub">
              {plural(schools.length, 'école')} ·{' '}
              {plural(schoolClasses.length, 'classe')} ·{' '}
              {plural(totalPupils, 'élève')} · {doneCount} séance
              {doneCount > 1 ? 's' : ''} faite{doneCount > 1 ? 's' : ''} sur{' '}
              {plannedTotal}
            </p>
          </div>
          {can('cycles', 'create') && (
            <button
              className="btn-primary"
              onClick={() => setShowSchoolForm('new')}
            >
              <Plus size={15} />
              Nouvelle école
            </button>
          )}
        </div>

        {alerts.length > 0 && (
          <div className="sco-alerts">
            {alerts.slice(0, 6).map((a) => (
              <button
                key={a.key}
                type="button"
                className={`sco-alert sco-alert-${a.tone}`}
                onClick={() =>
                  a.classId
                    ? openScolaireClass(a.schoolId, a.classId, a.sessionId)
                    : a.schoolId && setSelectedSchoolId(a.schoolId)
                }
              >
                {a.tone === 'red' ? (
                  <AlertTriangle size={14} />
                ) : (
                  <FileText size={14} />
                )}
                {a.text}
              </button>
            ))}
          </div>
        )}

        {schools.length === 0 ? (
          <div className="sco-box sco-empty">
            <School size={22} />
            <p>
              Aucune école pour l'instant. Commence par ajouter une école,
              puis ses classes : leurs séances apparaîtront ici.
            </p>
          </div>
        ) : (
          <>
            <div className="sco-legend">
              <span><i className="sco-sw sco-cell-done" />Faite</span>
              <span><i className="sco-sw sco-cell-next" />Prochaine</span>
              <span><i className="sco-sw sco-cell-planned" />Programmée</span>
              <span><i className="sco-sw sco-cell-conflict" />Chevauchement</span>
              <span><i className="sco-sw sco-cell-empty" />Sans date</span>
            </div>

            <div className="sco-box sco-table-wrap">
              <table className="sco-table">
                <thead>
                  <tr>
                    <th className="sco-th-class">Classe</th>
                    {Array.from({ length: columns }, (_, i) => (
                      <th key={i}>Séance {i + 1}</th>
                    ))}
                    <th className="sco-th-state" />
                  </tr>
                </thead>
                <tbody>
                  {schools.map((school) => {
                    const classes = schoolClasses
                      .filter((c) => c.schoolId === school.id)
                      .sort((a, b) => a.name.localeCompare(b.name));
                    const pupils = classes.reduce(
                      (sum, c) => sum + (c.headcount || 0),
                      0
                    );
                    const badge = conventionBadge(school);

                    return (
                      <React.Fragment key={school.id}>
                        <tr>
                          <td colSpan={columns + 2} className="sco-school-row">
                            <button
                              type="button"
                              className="sco-school-link"
                              onClick={() => {
                                setSelectedSchoolId(school.id);
                                setSelectedClassId(null);
                                setSelectedSessionId(null);
                                window.scrollTo(0, 0);
                              }}
                            >
                              <span
                                className="sco-swatch"
                                style={{ background: getSchoolColor(school.id) }}
                              />
                              <span className="font-display sco-school-name">
                                {school.name}
                              </span>
                              <span className="sco-muted">
                                {plural(classes.length, 'classe')} ·{' '}
                                {plural(pupils, 'élève')}
                              </span>
                              <span className={`sco-chip sco-chip-${badge.tone}`}>
                                {badge.label}
                              </span>
                              <span className="sco-open">Ouvrir ›</span>
                            </button>
                          </td>
                        </tr>

                        {classes.length === 0 && (
                          <tr className="sco-row">
                            <td colSpan={columns + 2} className="sco-muted sco-row-empty">
                              Aucune classe. Ouvre l'école pour en ajouter.
                            </td>
                          </tr>
                        )}

                        {classes.map((cls) => {
                          const { sessions, next, done } = scolaireClassCycle(cls.id);
                          const finished =
                            sessions.length >= SCOLAIRE_CYCLE_LENGTH && !next;

                          return (
                            <tr key={cls.id} className="sco-row">
                              <td>
                                <button
                                  type="button"
                                  className="sco-class-link"
                                  onClick={() =>
                                    openScolaireClass(school.id, cls.id)
                                  }
                                >
                                  <span className="sco-class-name">{cls.name}</span>
                                  <span className="sco-muted sco-small">
                                    {cls.headcount != null
                                      ? `${cls.headcount} élèves`
                                      : 'Effectif ?'}
                                    {cls.dayOfWeek
                                      ? ` · ${cls.dayOfWeek.slice(0, 3)}. ${cls.time || ''}`
                                      : ''}
                                  </span>
                                </button>
                              </td>
                              {Array.from({ length: columns }, (_, i) => {
                                const s = sessions[i];

                                if (!s) {
                                  return (
                                    <td key={i}>
                                      {can('cycles', 'create') ? (
                                        <button
                                          type="button"
                                          className="sco-cell sco-cell-empty"
                                          onClick={() => {
                                            openScolaireClass(school.id, cls.id);
                                            setShowSessionForm('new');
                                          }}
                                        >
                                          + date
                                        </button>
                                      ) : (
                                        <span className="sco-cell sco-cell-empty">—</span>
                                      )}
                                    </td>
                                  );
                                }

                                const conflict =
                                  s.date >= todayISO() &&
                                  findSessionConflict(s, schoolSessions, schoolClasses);
                                const state = conflict
                                  ? 'conflict'
                                  : schoolSessionState(s, next?.id, todayISO());
                                const exCount = schoolExercises.filter(
                                  (e) => e.sessionId === s.id
                                ).length;

                                return (
                                  <td key={i}>
                                    <button
                                      type="button"
                                      className={`sco-cell sco-cell-${state === 'next' ? 'next' : state}`}
                                      title={
                                        conflict
                                          ? `Chevauche ${conflict.className} à ${conflict.time}`
                                          : s.title || undefined
                                      }
                                      onClick={() =>
                                        openScolaireClass(school.id, cls.id, s.id)
                                      }
                                    >
                                      <span>{formatDateMonthFR(s.date)}</span>
                                      {(state === 'next' || state === 'conflict') && (
                                        <small>
                                          {state === 'conflict'
                                            ? 'chevauchement'
                                            : exCount > 0
                                            ? plural(exCount, 'exercice')
                                            : 'à préparer'}
                                        </small>
                                      )}
                                    </button>
                                  </td>
                                );
                              })}
                              <td
                                className={`sco-state ${finished ? 'sco-state-ok' : ''}`}
                              >
                                {finished
                                  ? 'Terminé'
                                  : `${done}/${Math.max(SCOLAIRE_CYCLE_LENGTH, sessions.length)}`}
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    );
  }

  function renderScolaireDocRow(doc, { showClass = true } = {}) {
    const kind = SCHOOL_DOC_KINDS.find((k) => k.id === doc.kind);
    const dir = SCHOOL_DOC_DIRECTIONS.find((d) => d.id === doc.direction);
    const cls = doc.classId
      ? schoolClasses.find((c) => c.id === doc.classId)
      : null;
    const dateLabel = doc.docDate
      ? `${doc.direction === 'envoye' ? 'envoyé' : doc.direction === 'recu' ? 'reçu' : 'ajouté'} le ${formatDateFR(doc.docDate)}`
      : '';

    return (
      <div key={doc.id} className="sco-doc">
        <span className="sco-doc-icon">
          <FileText size={16} />
        </span>
        <div className="sco-doc-main">
          <a
            className="sco-doc-name"
            href={getDocumentUrl(doc)}
            target="_blank"
            rel="noreferrer"
          >
            {doc.name}
          </a>
          <span className="sco-muted sco-small">
            {[kind?.label, showClass ? (cls ? cls.name : "toute l'école") : null, dateLabel, formatFileSize(doc.size)]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        {dir && (
          <span className={`sco-chip sco-chip-dir-${doc.direction}`}>
            {dir.label}
          </span>
        )}
        <a
          className="icon-btn"
          href={getDocumentUrl(doc)}
          target="_blank"
          rel="noreferrer"
          aria-label="Ouvrir le document"
        >
          <ExternalLink size={14} />
        </a>
        {can('cycles', 'delete') && (
          <button
            className="icon-btn"
            aria-label="Supprimer le document"
            onClick={() =>
              setConfirmState({
                message: `Supprimer le document "${doc.name}" ?`,
                onConfirm: async () => {
                  await deleteSchoolDocument(doc);
                  setConfirmState(null);
                },
              })
            }
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    );
  }

  function renderScolaireSchool() {
    const school = selectedSchool;
    const classes = selectedSchoolClasses;
    const today = todayISO();
    const classIds = new Set(classes.map((c) => c.id));
    const sessions = schoolSessions.filter((s) => classIds.has(s.classId));
    const done = sessions.filter((s) => s.date < today).length;
    const total = classes.reduce(
      (sum, c) =>
        sum +
        Math.max(
          SCOLAIRE_CYCLE_LENGTH,
          sessions.filter((s) => s.classId === c.id).length
        ),
      0
    );
    const pupils = classes.reduce((sum, c) => sum + (c.headcount || 0), 0);
    const docs = schoolDocuments
      .filter((d) => d.schoolId === school.id)
      .sort((a, b) =>
        (b.docDate || b.createdAt || '').localeCompare(a.docDate || a.createdAt || '')
      );
    const badge = conventionBadge(school);
    const conventionDoc = docs.find((d) => d.kind === 'convention');
    const contactLines = (school.contacts || '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    return (
      <div className="sco">
        {renderScolaireBack('Scolaire', () => setSelectedSchoolId(null))}

        <div className="sco-head">
          <div>
            <p className="sco-eyebrow sco-eyebrow-muted">
              <span
                className="sco-swatch"
                style={{ background: getSchoolColor(school.id) }}
              />
              {school.kind || 'École'}
            </p>
            <h1 className="font-display sco-title">{school.name}</h1>
            <p className="sco-sub">
              {plural(classes.length, 'classe')} · {plural(pupils, 'élève')} ·{' '}
              {done} séance{done > 1 ? 's' : ''} faite{done > 1 ? 's' : ''} sur{' '}
              {total}
            </p>
          </div>
          <div className="sco-actions">
            {can('cycles', 'edit') && (
              <button
                className="btn-secondary"
                onClick={() => setShowSchoolForm(school)}
              >
                <Pencil size={13} />
                Modifier l'école
              </button>
            )}
            <button
              className="btn-secondary"
              disabled={classes.length === 0}
              onClick={async () => {
                const logo = await loadUsbLogo();
                const doc = buildSchoolClassesPdf(
                  school,
                  classes,
                  schoolSessions,
                  schoolExercises,
                  logo
                );
                doc.save(sanitizeFileName(`Cycles_${school.name}`) + '.pdf');
              }}
            >
              <FileDown size={13} />
              PDF toutes les classes
            </button>
            {can('cycles', 'delete') && (
              <button
                className="icon-btn"
                aria-label="Supprimer l'école"
                onClick={() =>
                  setConfirmState({
                    message: `Supprimer "${school.name}" ? Ses classes, séances, exercices et documents seront perdus.`,
                    onConfirm: async () => {
                      await deleteSchool(school.id);
                      setConfirmState(null);
                    },
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="sco-split">
          <div>
            <h2 className="font-display sco-h2">Classes</h2>
            <div className="sco-cards">
              {classes.map((cls) => {
                const { next, sessions: cs } = scolaireClassCycle(cls.id);
                const conflict =
                  next && findSessionConflict(next, schoolSessions, schoolClasses);
                const nextEx = next
                  ? schoolExercises.filter((e) => e.sessionId === next.id).length
                  : 0;
                let foot;
                let footTone = '';
                if (conflict) {
                  foot = `Chevauche ${conflict.className} le ${formatDateFR(next.date)}`;
                  footTone = 'red';
                } else if (next) {
                  foot = `Prochaine : ${formatDateMonthFR(next.date)}${next.time ? ` à ${next.time}` : ''} · ${
                    nextEx > 0 ? `${plural(nextEx, 'exercice')} prêt${nextEx > 1 ? 's' : ''}` : 'exercices à prévoir'
                  }`;
                  footTone = nextEx > 0 ? 'yellow' : 'warn';
                } else if (cs.length >= SCOLAIRE_CYCLE_LENGTH) {
                  foot = 'Cycle terminé';
                  footTone = 'ok';
                } else {
                  foot = cs.length === 0 ? 'Aucune séance programmée' : 'Séances suivantes à programmer';
                  footTone = 'muted';
                }

                return (
                  <button
                    key={cls.id}
                    type="button"
                    className="sco-box sco-card"
                    onClick={() => openScolaireClass(school.id, cls.id)}
                  >
                    <span className="sco-card-top">
                      <span>
                        <span className="font-display sco-card-title">{cls.name}</span>
                        <span className="sco-muted sco-small sco-block">
                          {[
                            cls.headcount != null ? `${cls.headcount} élèves` : null,
                            formatClassCreneau(cls),
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Créneau à définir'}
                        </span>
                      </span>
                      <span
                        className="sco-swatch sco-swatch-lg"
                        style={{ background: getSchoolColor(school.id) }}
                      />
                    </span>
                    {renderScolaireDots(cls.id)}
                    <span className={`sco-card-foot sco-tone-${footTone}`}>{foot}</span>
                  </button>
                );
              })}
              {can('cycles', 'create') && (
                <button
                  type="button"
                  className="sco-add-card"
                  onClick={() => setShowClassForm('new')}
                >
                  <Plus size={15} />
                  Ajouter une classe
                </button>
              )}
            </div>
          </div>

          <div className="sco-side">
            <div className="sco-box sco-pad">
              <div className="sco-row-between">
                <p className="scolaire-label">Convention</p>
                <span className={`sco-chip sco-chip-${badge.tone}`}>
                  {badge.label.replace('Convention ', '')}
                </span>
              </div>
              <div className="sco-conv-lines">
                {school.conventionSentOn && (
                  <p>Envoyée le {formatDateFR(school.conventionSentOn)}</p>
                )}
                {school.conventionSignedOn && (
                  <p>Signée le {formatDateFR(school.conventionSignedOn)}</p>
                )}
                {school.conventionValidUntil && (
                  <p className="sco-muted">
                    Valable jusqu'au {formatDateFR(school.conventionValidUntil)}
                  </p>
                )}
                {!school.conventionSentOn &&
                  !school.conventionSignedOn &&
                  !school.conventionValidUntil && (
                    <p className="sco-muted">
                      Aucune date renseignée. Indique où en est la convention
                      avec « Modifier l'école ».
                    </p>
                  )}
              </div>
              <div className="sco-actions sco-mt">
                {conventionDoc ? (
                  <a
                    className="btn-secondary"
                    href={getDocumentUrl(conventionDoc)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <FileText size={13} />
                    Voir la convention
                  </a>
                ) : (
                  can('cycles', 'create') && (
                    <button
                      className="btn-secondary"
                      onClick={() => setShowSchoolDocForm({ kind: 'convention' })}
                    >
                      <Upload size={13} />
                      Ajouter le PDF
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="sco-box sco-pad">
              <p className="scolaire-label">Contacts</p>
              {contactLines.length === 0 && !school.address ? (
                <p className="sco-muted sco-small sco-mt-sm">
                  Aucun contact. Ajoute-les avec « Modifier l'école ».
                </p>
              ) : (
                <div className="sco-contacts">
                  {contactLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                  {school.address && (
                    <p className="sco-muted">{school.address}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="sco-box sco-pad-lg">
          <div className="sco-row-between sco-wrap">
            <div>
              <h2 className="font-display sco-h2 sco-h2-flat">
                Documents échangés avec l'école
              </h2>
              <p className="sco-muted sco-small">
                Convention, projet pédagogique, plannings, listes d'élèves…
                Ils apparaissent aussi dans la fiche de la classe concernée.
              </p>
            </div>
            {can('cycles', 'create') && (
              <button
                className="btn-primary"
                onClick={() => setShowSchoolDocForm({})}
              >
                <Plus size={14} />
                Ajouter un document
              </button>
            )}
          </div>
          {docs.length === 0 ? (
            <p className="sco-muted sco-small sco-mt">Aucun document pour l'instant.</p>
          ) : (
            <div className="sco-mt">{docs.map((d) => renderScolaireDocRow(d))}</div>
          )}
        </div>
      </div>
    );
  }

  function renderScolaireClass() {
    const cls = selectedClass;
    const school =
      selectedSchool || schools.find((s) => s.id === cls.schoolId) || null;
    const { sessions, next, done, today } = scolaireClassCycle(cls.id);
    const shown =
      sessions.find((s) => s.id === selectedSessionId) ||
      next ||
      sessions[sessions.length - 1] ||
      null;
    const shownIndex = shown ? sessions.findIndex((s) => s.id === shown.id) : -1;
    const shownState = shown ? schoolSessionState(shown, next?.id, today) : null;
    const exercises = shown
      ? sortSchoolExercises(schoolExercises.filter((e) => e.sessionId === shown.id))
      : [];
    const slotMinutes = cls.durationMinutes || 60;
    const usedMinutes = exercises.reduce(
      (sum, e) => sum + (e.durationMinutes || 0),
      0
    );
    const conflict =
      shown && findSessionConflict(shown, schoolSessions, schoolClasses);
    const slots = Math.max(SCOLAIRE_CYCLE_LENGTH, sessions.length);
    const missing = SCOLAIRE_CYCLE_LENGTH - sessions.length;
    const docs = schoolDocuments
      .filter(
        (d) =>
          d.schoolId === cls.schoolId && (!d.classId || d.classId === cls.id)
      )
      .sort((a, b) =>
        (b.docDate || b.createdAt || '').localeCompare(a.docDate || a.createdAt || '')
      );
    const materials = exercises
      .map((e) => (e.material || '').trim())
      .filter((m) => m && m !== '—' && m !== '-');
    const segColors = ['#4FA3FF', '#FFED00', '#E8A33D', '#5BD08A', '#C792EA', '#FF8A65'];
    const stateLabel = {
      done: 'Faite',
      next: 'Prochaine séance',
      planned: 'Programmée',
    }[shownState];
    const daysToShown = shown ? daysBetweenISO(today, shown.date) : null;

    let clock = shown?.time || '';

    return (
      <div className="sco">
        {renderScolaireBack(school ? school.name : 'École', () => {
          setSelectedClassId(null);
          setSelectedSessionId(null);
        })}

        <div className="sco-head">
          <div>
            <p className="sco-eyebrow" style={{ color: getSchoolColor(cls.schoolId) }}>
              {school?.name}
            </p>
            <h1 className="font-display sco-title">{cls.name}</h1>
            <p className="sco-sub">
              {[
                cls.headcount != null ? `${cls.headcount} élèves` : null,
                cls.dayOfWeek
                  ? `le ${cls.dayOfWeek}${cls.time ? ` à ${cls.time}` : ''}`
                  : null,
                cls.durationMinutes
                  ? `${formatClassDuration(cls.durationMinutes)} par séance`
                  : null,
                `${done} séance${done > 1 ? 's' : ''} faite${done > 1 ? 's' : ''} sur ${slots}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <div className="sco-actions">
            {can('cycles', 'edit') && (
              <button className="btn-secondary" onClick={() => setShowClassForm(cls)}>
                <Pencil size={13} />
                Modifier la classe
              </button>
            )}
            <button
              className="btn-secondary"
              disabled={sessions.length === 0}
              onClick={async () => {
                const logo = await loadUsbLogo();
                const doc = buildClassSessionsPdf(
                  school,
                  cls,
                  sessions,
                  schoolExercises,
                  logo
                );
                doc.save(
                  sanitizeFileName(`Cycle_${school?.name || ''}_${cls.name}`) + '.pdf'
                );
              }}
            >
              <FileDown size={13} />
              PDF du cycle
            </button>
            {can('cycles', 'delete') && (
              <button
                className="icon-btn"
                aria-label="Supprimer la classe"
                onClick={() =>
                  setConfirmState({
                    message: `Supprimer la classe "${cls.name}" ? Ses séances et exercices seront perdus.`,
                    onConfirm: async () => {
                      await deleteClass(cls.id);
                      setConfirmState(null);
                    },
                  })
                }
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="sco-box sco-stepper">
          {Array.from({ length: slots }, (_, i) => {
            const s = sessions[i];
            if (!s) {
              return (
                <button
                  key={i}
                  type="button"
                  className="sco-step"
                  disabled={!can('cycles', 'create')}
                  onClick={() => setShowSessionForm('new')}
                >
                  <span className="sco-dot sco-dot-empty sco-dot-lg">{i + 1}</span>
                  <span className="sco-step-date">+ date</span>
                </button>
              );
            }
            const state = schoolSessionState(s, next?.id, today);
            const selected = shown && s.id === shown.id;
            return (
              <button
                key={s.id}
                type="button"
                className={`sco-step ${selected ? 'sco-step-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => setSelectedSessionId(s.id)}
              >
                <span className={`sco-dot sco-dot-${state} sco-dot-lg`}>{i + 1}</span>
                <span className="sco-step-date">{formatDateMonthFR(s.date)}</span>
              </button>
            );
          })}
        </div>

        <div className="sco-split sco-split-class">
          <div className="sco-box sco-pad-lg">
            {!shown ? (
              <div className="sco-empty-inline">
                <p className="sco-muted">
                  Aucune séance programmée pour cette classe.
                </p>
                {can('cycles', 'create') && (
                  <button className="btn-primary" onClick={() => setShowSessionForm('new')}>
                    <Plus size={14} />
                    Programmer la première séance
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="sco-row-between sco-wrap sco-align-start">
                  <div>
                    <p className={`sco-eyebrow ${shownState === 'next' ? '' : 'sco-eyebrow-muted'}`}>
                      Séance {shownIndex + 1} sur {slots} · {stateLabel}
                      {shownState === 'next' && daysToShown > 0
                        ? ` · dans ${plural(daysToShown, 'jour')}`
                        : shownState === 'next' && daysToShown === 0
                        ? " · aujourd'hui"
                        : ''}
                    </p>
                    <h2 className="font-display sco-session-title">
                      {shown.title || `Séance du ${formatDateFR(shown.date)}`}
                    </h2>
                    <p className="sco-sub">
                      {[
                        formatDateLongFR(shown.date),
                        shown.time
                          ? `${shown.time} – ${addMinutesToTime(shown.time, slotMinutes)}`
                          : null,
                        cls.location || null,
                        shown.coach ? `encadrant : ${shown.coach}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="sco-actions">
                    {can('cycles', 'edit') && (
                      <button
                        className="btn-secondary"
                        onClick={() => setShowSessionForm(shown)}
                      >
                        <Pencil size={13} />
                        Modifier
                      </button>
                    )}
                    {can('cycles', 'delete') && (
                      <button
                        className="icon-btn"
                        aria-label="Supprimer la séance"
                        onClick={() =>
                          setConfirmState({
                            message: 'Supprimer cette séance ? Ses exercices seront perdus.',
                            onConfirm: async () => {
                              await deleteSession(shown.id);
                              setConfirmState(null);
                            },
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {conflict && (
                  <p className="sco-alert sco-alert-red sco-mt">
                    <AlertTriangle size={14} />
                    Chevauche {conflict.className} à {conflict.time} le même jour.
                  </p>
                )}

                {shown.objective && (
                  <p className="sco-objective">
                    <strong>Objectif :</strong> {shown.objective}
                  </p>
                )}

                {exercises.length > 0 && (
                  <div className="sco-timing">
                    <div className="sco-row-between">
                      <span className="scolaire-label">
                        Déroulé · {usedMinutes} min sur {slotMinutes}
                      </span>
                      <span
                        className={`sco-small sco-strong sco-tone-${
                          usedMinutes === slotMinutes ? 'ok' : usedMinutes > slotMinutes ? 'red' : 'warn'
                        }`}
                      >
                        {usedMinutes === slotMinutes
                          ? 'Créneau rempli'
                          : usedMinutes > slotMinutes
                          ? `${usedMinutes - slotMinutes} min de trop`
                          : `${slotMinutes - usedMinutes} min libres`}
                      </span>
                    </div>
                    <div className="sco-bar">
                      {exercises.map((e, i) =>
                        e.durationMinutes ? (
                          <span
                            key={e.id}
                            title={`${e.title} · ${e.durationMinutes} min`}
                            style={{
                              flex: e.durationMinutes,
                              background: segColors[i % segColors.length],
                            }}
                          />
                        ) : null
                      )}
                      {usedMinutes < slotMinutes && (
                        <span
                          style={{ flex: slotMinutes - usedMinutes, background: 'var(--line)' }}
                        />
                      )}
                    </div>
                  </div>
                )}

                <div className="sco-exercises">
                  {exercises.length === 0 && (
                    <p className="sco-muted sco-small sco-mt">
                      Aucun exercice pour cette séance. Ajoute-les dans l'ordre :
                      les horaires se calculent à partir de leur durée.
                    </p>
                  )}
                  {exercises.map((ex, i) => {
                    const start = clock;
                    clock = clock && ex.durationMinutes
                      ? addMinutesToTime(clock, ex.durationMinutes)
                      : '';
                    return (
                      <div key={ex.id} className="sco-ex">
                        <div className="sco-ex-time">
                          <span className="font-display sco-ex-clock">
                            {start || `${i + 1}.`}
                          </span>
                          <span className="sco-muted sco-small">
                            {ex.durationMinutes ? `${ex.durationMinutes} min` : 'durée ?'}
                          </span>
                          <span
                            className="sco-ex-swatch"
                            style={{ background: segColors[i % segColors.length] }}
                          />
                        </div>
                        <div className="sco-ex-body">
                          <div className="sco-row-between sco-align-start">
                            <h3 className="sco-ex-title">{ex.title}</h3>
                            <div className="sco-ex-tools">
                              {can('cycles', 'edit') && (
                                <>
                                  <button
                                    className="icon-btn"
                                    aria-label="Monter"
                                    disabled={i === 0}
                                    onClick={() => moveSchoolExercise(exercises, i, -1)}
                                  >
                                    <ChevronLeft size={13} style={{ transform: 'rotate(90deg)' }} />
                                  </button>
                                  <button
                                    className="icon-btn"
                                    aria-label="Descendre"
                                    disabled={i === exercises.length - 1}
                                    onClick={() => moveSchoolExercise(exercises, i, 1)}
                                  >
                                    <ChevronRight size={13} style={{ transform: 'rotate(90deg)' }} />
                                  </button>
                                  <button
                                    className="icon-btn"
                                    aria-label="Modifier l'exercice"
                                    onClick={() => {
                                      setSelectedSessionId(shown.id);
                                      setShowExerciseForm(ex);
                                    }}
                                  >
                                    <Pencil size={13} />
                                  </button>
                                </>
                              )}
                              {can('cycles', 'delete') && (
                                <button
                                  className="icon-btn"
                                  aria-label="Supprimer l'exercice"
                                  onClick={() =>
                                    setConfirmState({
                                      message: `Supprimer "${ex.title}" ?`,
                                      onConfirm: async () => {
                                        await deleteExercise(ex.id);
                                        setConfirmState(null);
                                      },
                                    })
                                  }
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                          {ex.objective && (
                            <p className="sco-ex-objective">Objectif : {ex.objective}</p>
                          )}
                          {(ex.content || ex.material || ex.variant) && (
                            <div className="sco-ex-grid">
                              {ex.content && (
                                <div>
                                  <p className="scolaire-label sco-label-sm">Organisation et consignes</p>
                                  <p className="sco-pre">{ex.content}</p>
                                </div>
                              )}
                              {(ex.material || ex.variant) && (
                                <div className="sco-ex-side">
                                  {ex.material && (
                                    <div>
                                      <p className="scolaire-label sco-label-sm">Matériel</p>
                                      <p className="sco-pre">{ex.material}</p>
                                    </div>
                                  )}
                                  {ex.variant && (
                                    <div>
                                      <p className="scolaire-label sco-label-sm">Variante</p>
                                      <p className="sco-pre">{ex.variant}</p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {can('cycles', 'create') && (
                  <button
                    className="sco-add-inline"
                    onClick={() => {
                      setSelectedSessionId(shown.id);
                      setShowExerciseForm('new');
                    }}
                  >
                    <Plus size={14} />
                    Ajouter un exercice
                  </button>
                )}

                <div className="sco-review">
                  <ScolaireReviewEditor
                    value={shown.review}
                    canEdit={can('cycles', 'edit')}
                    onSave={(text) => saveSessionReview(shown.id, text)}
                  />
                </div>
              </>
            )}
          </div>

          <div className="sco-side">
            <div className="sco-box sco-pad">
              <p className="scolaire-label">La classe</p>
              <dl className="sco-facts">
                <dt>Enseignant·e</dt>
                <dd>{cls.teacher || '—'}</dd>
                <dt>Effectif</dt>
                <dd>{cls.headcount != null ? `${cls.headcount} élèves` : '—'}</dd>
                <dt>Créneau</dt>
                <dd>{formatClassCreneau(cls) || '—'}</dd>
                <dt>Lieu</dt>
                <dd>{cls.location || '—'}</dd>
                {cls.notes && (
                  <>
                    <dt>À savoir</dt>
                    <dd className="sco-pre">{cls.notes}</dd>
                  </>
                )}
              </dl>
            </div>

            {missing > 0 && sessions.length > 0 && can('cycles', 'create') && (
              <div className="sco-box sco-pad">
                <p className="scolaire-label">Raccourci</p>
                <p className="sco-strong sco-mt-sm">Programmer les séances restantes</p>
                <p className="sco-muted sco-small sco-mt-xs">
                  Une par semaine après la dernière, en sautant les jours
                  fériés et les vacances scolaires.
                </p>
                <button
                  className="btn-primary sco-mt"
                  onClick={() => {
                    const last = sessions[sessions.length - 1];
                    const [y, m, d] = last.date.split('-').map(Number);
                    setAutoScheduleOffer({
                      classId: cls.id,
                      startDate: dateToISO(new Date(y, m - 1, d + 7)),
                      time: last.time || null,
                    });
                  }}
                >
                  <Calendar size={14} />
                  Programmer {plural(missing, 'séance')}
                </button>
              </div>
            )}

            <div className="sco-box sco-pad">
              <div className="sco-row-between">
                <p className="scolaire-label">Documents</p>
                {can('cycles', 'create') && (
                  <button
                    className="sco-link"
                    onClick={() => setShowSchoolDocForm({ classId: cls.id })}
                  >
                    + Ajouter
                  </button>
                )}
              </div>
              {docs.length === 0 ? (
                <p className="sco-muted sco-small sco-mt-sm">
                  Aucun document pour cette classe ou son école.
                </p>
              ) : (
                <div className="sco-mt-sm sco-docs-compact">
                  {docs.map((d) => renderScolaireDocRow(d, { showClass: false }))}
                </div>
              )}
            </div>

            {shown && (
              <div className="sco-box sco-pad">
                <p className="scolaire-label">
                  Matériel à prévoir · séance {shownIndex + 1}
                </p>
                {materials.length === 0 ? (
                  <p className="sco-muted sco-small sco-mt-sm">
                    Renseigne le matériel dans chaque exercice : la liste se
                    construit ici.
                  </p>
                ) : (
                  <ul className="sco-materials">
                    {materials.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderScolaire() {
    if (selectedClass) return renderScolaireClass();
    if (selectedSchool) return renderScolaireSchool();
    return renderScolaireHome();
  }

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="melee-app">

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');

        :root,
        .melee-app {
          --bg:#0B0B0C;
          --pitch-dark:#FFED00;
          --pitch:#FFED00;
          --pitch-tint:#2A2706;
          --on-pitch:#0B0B0C;
          --chalk:#1C1C1F;
          --ink:#F4F2EA;
          --ink-light:#9A988F;
          --tan:#B08968;
          --tan-text:#D9B48F;
          --tan-tint:#2A211A;
          --amber:#E8A33D;
          --amber-tint:#2E2312;
          --red:#FF6B5E;
          --red-tint:#3A1A17;
          --line:#26262A;
          --white:#141416;
          --sidebar-w:256px;
        }

        html, body {
          background:#0B0B0C;
          margin:0;
        }

        .melee-app {
          font-family:'Inter',sans-serif;
          background:var(--bg);
          color:var(--ink);
          min-height:100vh;
          color-scheme:dark;
          -webkit-font-smoothing:antialiased;
        }

        .melee-app *,
        .melee-app *::before,
        .melee-app *::after {
          box-sizing:border-box;
        }

        .melee-app ::selection {
          background:var(--pitch);
          color:var(--on-pitch);
        }

        .melee-app .font-display {
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          text-transform:uppercase;
          letter-spacing:.03em;
        }

        .melee-app h1.font-display {
          font-size:34px;
          line-height:1.05;
        }

        .melee-app h2.font-display {
          font-weight:600;
          letter-spacing:.06em;
        }

        .melee-app button:disabled {
          opacity:.5;
          cursor:not-allowed;
        }

        /* ---------- Coque : volet latéral + contenu ---------- */

        .melee-app .app-shell {
          min-height:100vh;
        }

        .melee-app .app-sidebar {
          position:fixed;
          top:0;
          bottom:0;
          left:0;
          width:var(--sidebar-w);
          background:var(--bg);
          border-right:1px solid var(--line);
          display:flex;
          flex-direction:column;
          z-index:40;
          overflow-y:auto;
          transition:transform .22s ease;
        }

        .melee-app .sidebar-brand {
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:10px;
          padding:26px 18px 22px;
          margin:0 16px;
          border-bottom:1px solid var(--line);
          background:none;
          border-top:none;
          border-left:none;
          border-right:none;
          color:inherit;
          cursor:pointer;
        }

        .melee-app .sidebar-brand img {
          width:78px;
          height:auto;
          filter:drop-shadow(0 6px 18px rgba(255,237,0,.12));
        }

        .melee-app .brand-name {
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:26px;
          letter-spacing:.16em;
          color:#FFFFFF;
          line-height:1;
        }

        .melee-app .brand-sub {
          font-size:10.5px;
          letter-spacing:.2em;
          text-transform:uppercase;
          color:var(--ink-light);
          margin-top:4px;
          text-align:center;
        }

        .melee-app .sidebar-nav {
          display:flex;
          flex-direction:column;
          gap:2px;
          padding:18px 12px;
        }

        .melee-app .side-link {
          display:flex;
          align-items:center;
          gap:12px;
          width:100%;
          min-height:42px;
          padding:0 14px;
          border-radius:8px;
          border:none;
          background:none;
          color:#C9C7BE;
          font-family:'Inter',sans-serif;
          font-size:14px;
          font-weight:500;
          text-align:left;
          cursor:pointer;
          transition:background .15s, color .15s;
        }

        .melee-app .side-link:hover {
          background:#17171A;
          color:#FFFFFF;
        }

        .melee-app .side-link.active {
          background:var(--pitch);
          color:var(--on-pitch);
          font-weight:600;
        }

        .melee-app .side-link.group-active {
          color:#FFFFFF;
        }

        .melee-app .side-link .chev {
          margin-left:auto;
          opacity:.6;
          transition:transform .15s;
        }

        .melee-app .side-link .chev.open {
          transform:rotate(90deg);
        }

        .melee-app .side-sub {
          display:flex;
          flex-direction:column;
          gap:2px;
          margin:2px 0 6px 26px;
          padding-left:12px;
          border-left:1px solid var(--line);
        }

        .melee-app .side-sub .side-link {
          min-height:36px;
          font-size:13px;
          padding:0 12px;
        }

        .melee-app .sidebar-section {
          font-size:10.5px;
          font-weight:600;
          letter-spacing:.18em;
          text-transform:uppercase;
          color:#6E6C66;
          padding:14px 14px 6px;
        }

        .melee-app .sidebar-foot {
          margin-top:auto;
          padding:14px 12px 18px;
        }

        .melee-app .user-card {
          position:relative;
          display:flex;
          align-items:center;
          gap:10px;
          width:100%;
          padding:10px 12px;
          border:1px solid var(--line);
          border-radius:10px;
          background:#111113;
          color:var(--ink);
          cursor:pointer;
          text-align:left;
          font-family:'Inter',sans-serif;
        }

        .melee-app .avatar {
          width:34px;
          height:34px;
          flex-shrink:0;
          border-radius:50%;
          background:var(--chalk);
          border:1px solid var(--pitch);
          color:var(--pitch);
          display:flex;
          align-items:center;
          justify-content:center;
          font-weight:600;
          font-size:12px;
          letter-spacing:.02em;
        }

        .melee-app .user-menu {
          position:absolute;
          left:12px;
          right:12px;
          bottom:72px;
          background:var(--white);
          border:1px solid var(--line);
          border-radius:10px;
          padding:6px;
          box-shadow:0 12px 32px rgba(0,0,0,.5);
          z-index:5;
        }

        .melee-app .app-body {
          margin-left:var(--sidebar-w);
          min-height:100vh;
          display:flex;
          flex-direction:column;
        }

        .melee-app .app-topbar {
          position:sticky;
          top:0;
          z-index:30;
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          padding:14px 40px;
          background:rgba(11,11,12,.86);
          backdrop-filter:blur(10px);
          -webkit-backdrop-filter:blur(10px);
          border-bottom:1px solid var(--line);
        }

        .melee-app .topbar-title {
          display:flex;
          align-items:center;
          gap:10px;
          min-width:0;
        }

        .melee-app .crumb {
          font-size:12px;
          font-weight:600;
          letter-spacing:.18em;
          text-transform:uppercase;
          color:var(--ink-light);
          white-space:nowrap;
          overflow:hidden;
          text-overflow:ellipsis;
        }

        .melee-app .crumb strong {
          color:var(--ink);
          font-weight:600;
        }

        .melee-app .topbar-logo {
          display:none;
          align-items:center;
          gap:10px;
          background:none;
          border:none;
          padding:0;
          color:inherit;
          cursor:pointer;
        }

        .melee-app .topbar-logo img {
          width:30px;
          height:auto;
        }

        .melee-app .header-icon-btn,
        .melee-app .menu-btn {
          display:inline-flex;
          align-items:center;
          justify-content:center;
          width:40px;
          height:40px;
          border-radius:9px;
          background:var(--white);
          border:1px solid var(--line);
          color:var(--ink);
          cursor:pointer;
        }

        .melee-app .header-icon-btn:hover {
          border-color:#3A3A3F;
        }

        .melee-app .menu-btn {
          display:none;
        }

        .melee-app .app-main {
          width:100%;
          max-width:1200px;
          margin:0 auto;
          padding:32px 40px 80px;
        }

        .melee-app .sidebar-backdrop {
          display:none;
        }

        .melee-app .auth-main {
          max-width:none;
          padding:0;
        }

        @media (max-width: 960px) {
          .melee-app .app-sidebar {
            transform:translateX(-100%);
            box-shadow:none;
          }

          .melee-app .app-sidebar.open {
            transform:none;
            box-shadow:12px 0 40px rgba(0,0,0,.6);
          }

          .melee-app .sidebar-backdrop.open {
            display:block;
            position:fixed;
            inset:0;
            background:rgba(0,0,0,.6);
            z-index:35;
          }

          .melee-app .app-body {
            margin-left:0;
          }

          .melee-app .menu-btn,
          .melee-app .topbar-logo {
            display:inline-flex;
          }

          .melee-app .topbar-title .crumb {
            display:none;
          }

          .melee-app .app-topbar {
            padding:10px 16px;
          }

          .melee-app .app-main {
            padding:22px 16px 80px;
          }

          .melee-app h1.font-display {
            font-size:28px;
          }
        }

        /* ---------- Connexion ---------- */

        .melee-app .auth-screen {
          min-height:100vh;
          display:flex;
          align-items:center;
          justify-content:center;
          padding:32px 16px;
          background:
            radial-gradient(ellipse 60% 50% at 50% 0%, rgba(255,237,0,.08), transparent 70%),
            var(--bg);
        }

        .melee-app .auth-card {
          width:100%;
          max-width:400px;
          display:flex;
          flex-direction:column;
          gap:24px;
        }

        .melee-app .auth-brand {
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:12px;
          text-align:center;
        }

        .melee-app .auth-brand img {
          width:112px;
          height:auto;
        }

        .melee-app .auth-card .modal-card {
          max-width:none !important;
          padding:28px;
        }

        /* ---------- Scolaire ---------- */

        .melee-app .sco { display:flex; flex-direction:column; gap:20px; }
        .melee-app .sco-head { display:flex; justify-content:space-between; align-items:flex-end; gap:16px; flex-wrap:wrap; }
        .melee-app .sco-eyebrow { display:flex; align-items:center; gap:8px; margin:0; font-size:12px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--pitch); }
        .melee-app .sco-eyebrow-muted { color:var(--ink-light); }
        .melee-app h1.font-display.sco-title { margin:6px 0 0; font-size:40px; line-height:1; }
        .melee-app .sco-sub { margin:8px 0 0; font-size:14px; color:var(--ink-light); }
        .melee-app .sco-actions { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
        .melee-app .sco-actions a.btn-secondary { text-decoration:none; }
        .melee-app .sco-back { align-self:flex-start; display:inline-flex; align-items:center; gap:4px; background:none; border:0; padding:4px 0; color:var(--ink-light); font:600 13px Inter,sans-serif; cursor:pointer; }
        .melee-app .sco-back:hover { color:var(--ink); }
        .melee-app .sco-box { background:var(--white); border:1px solid var(--line); border-radius:14px; }
        .melee-app .sco-pad { padding:18px 20px; }
        .melee-app .sco-pad-lg { padding:20px 24px; }
        .melee-app .sco-muted { color:var(--ink-light); }
        .melee-app .sco-small { font-size:12.5px; }
        .melee-app .sco-strong { font-weight:600; }
        .melee-app .sco-block { display:block; }
        .melee-app .sco-mt { margin-top:14px; }
        .melee-app .sco-mt-sm { margin-top:8px; }
        .melee-app .sco-mt-xs { margin-top:4px; }
        .melee-app .sco-row-between { display:flex; justify-content:space-between; align-items:center; gap:12px; }
        .melee-app .sco-wrap { flex-wrap:wrap; }
        .melee-app .sco-align-start { align-items:flex-start; }
        .melee-app .scolaire-label { margin:0; font-size:11.5px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--ink-light); }
        .melee-app .sco-label-sm { font-size:10px; }
        .melee-app .sco-h2 { margin:0 0 12px; font-size:20px; }
        .melee-app .sco-h2-flat { margin:0 0 4px; }
        .melee-app .sco-swatch { width:10px; height:10px; border-radius:3px; display:inline-block; flex-shrink:0; }
        .melee-app .sco-swatch-lg { width:12px; height:12px; margin-top:4px; }
        .melee-app .sco-empty { display:flex; gap:14px; align-items:center; padding:24px; color:var(--ink-light); }
        .melee-app .sco-empty p { margin:0; }
        .melee-app .sco-empty-inline { display:flex; flex-direction:column; align-items:flex-start; gap:12px; }
        .melee-app .sco-empty-inline p { margin:0; }
        .melee-app .sco-pre { margin:3px 0 0; white-space:pre-wrap; }
        .melee-app .sco-link { background:none; border:0; padding:0; color:var(--pitch); font:600 13px Inter,sans-serif; cursor:pointer; }

        .melee-app .sco-chip { display:inline-flex; align-items:center; font-size:10.5px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; padding:4px 8px; border-radius:6px; white-space:nowrap; }
        .melee-app .sco-chip-ok { background:var(--pitch-tint); color:var(--pitch); }
        .melee-app .sco-chip-warn { background:var(--amber-tint); color:var(--amber); }
        .melee-app .sco-chip-red { background:var(--red-tint); color:var(--red); }
        .melee-app .sco-chip-muted { background:var(--chalk); color:var(--ink-light); }
        .melee-app .sco-chip-dir-envoye { background:#1C2A3A; color:#7DBBFF; }
        .melee-app .sco-chip-dir-recu { background:#1A2E22; color:#5BD08A; }
        .melee-app .sco-chip-dir-interne { background:var(--chalk); color:var(--ink-light); }
        .melee-app .sco-tone-ok { color:#5BD08A; }
        .melee-app .sco-tone-yellow { color:var(--pitch); }
        .melee-app .sco-tone-warn { color:var(--amber); }
        .melee-app .sco-tone-red { color:var(--red); }
        .melee-app .sco-tone-muted { color:var(--ink-light); }

        .melee-app .sco-alerts { display:flex; gap:10px; flex-wrap:wrap; }
        .melee-app .sco-alert { display:inline-flex; align-items:center; gap:8px; border:0; border-radius:10px; padding:10px 14px; font:600 13px Inter,sans-serif; text-align:left; cursor:pointer; margin:0; }
        .melee-app p.sco-alert { cursor:default; }
        .melee-app .sco-alert-warn { background:var(--amber-tint); color:var(--amber); }
        .melee-app .sco-alert-red { background:var(--red-tint); color:var(--red); }

        .melee-app .sco-legend { display:flex; flex-wrap:wrap; gap:8px 18px; font-size:12px; color:var(--ink-light); }
        .melee-app .sco-legend span { display:inline-flex; align-items:center; gap:6px; }
        .melee-app .sco-sw { width:14px; height:14px; min-height:0; border-radius:4px; display:inline-block; padding:0; }

        .melee-app .sco-table-wrap { padding:8px 20px 16px; overflow-x:auto; }
        .melee-app .sco-table { width:100%; border-collapse:collapse; min-width:760px; table-layout:fixed; }
        .melee-app .sco-table th { padding:10px 4px 2px; font-size:10.5px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--ink-light); text-align:center; }
        .melee-app .sco-table th.sco-th-class { text-align:left; width:180px; padding-left:0; }
        .melee-app .sco-table th.sco-th-state { width:70px; }
        .melee-app .sco-table td { padding:4px; vertical-align:middle; }
        .melee-app .sco-row { border-top:1px solid var(--line); }
        .melee-app .sco-row td:first-child { padding-left:0; }
        .melee-app .sco-row-empty { padding:10px 0 !important; font-size:13px; }
        .melee-app .sco-school-row { padding:16px 0 6px !important; }
        .melee-app .sco-school-link { display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap; background:none; border:0; padding:4px 0; color:var(--ink); cursor:pointer; text-align:left; }
        .melee-app .sco-school-name { font-size:18px; }
        .melee-app .sco-school-link .sco-muted { font-size:12px; }
        .melee-app .sco-open { color:var(--pitch); font-size:13px; font-weight:600; }
        .melee-app .sco-school-link:hover .sco-school-name { color:var(--pitch); }
        .melee-app .sco-class-link { display:flex; flex-direction:column; align-items:flex-start; gap:2px; background:none; border:0; padding:6px 0; color:var(--ink); cursor:pointer; text-align:left; font-family:Inter,sans-serif; }
        .melee-app .sco-class-name { font-weight:700; font-size:14.5px; }
        .melee-app .sco-class-link:hover .sco-class-name { color:var(--pitch); }
        .melee-app .sco-cell { width:100%; min-height:48px; border-radius:8px; border:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; font:600 13px Inter,sans-serif; line-height:1.2; cursor:pointer; padding:4px; }
        .melee-app .sco-cell small { font-size:10.5px; font-weight:500; opacity:.85; }
        .melee-app .sco-cell-done { background:var(--pitch-tint); color:var(--pitch); }
        .melee-app .sco-cell-next { background:var(--pitch); color:var(--on-pitch); }
        .melee-app .sco-cell-planned { background:var(--chalk); color:var(--ink); }
        .melee-app .sco-cell-conflict { background:var(--red-tint); color:var(--red); }
        .melee-app .sco-cell-empty { background:transparent; border:1px dashed #3a3a40; color:#7c7a73; }
        .melee-app button.sco-cell:hover { filter:brightness(1.15); }
        .melee-app .sco-state { text-align:right; font-size:13px; font-weight:600; color:var(--ink-light); white-space:nowrap; padding-left:10px !important; }
        .melee-app .sco-state-ok { color:#5BD08A; }

        .melee-app .sco-split { display:grid; grid-template-columns:minmax(0,1.75fr) minmax(0,1fr); gap:20px; align-items:start; }
        .melee-app .sco-split-class { grid-template-columns:minmax(0,2fr) minmax(0,1fr); }
        .melee-app .sco-side { display:flex; flex-direction:column; gap:14px; }
        .melee-app .sco-cards { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
        .melee-app .sco-card { display:flex; flex-direction:column; text-align:left; padding:18px; color:var(--ink); cursor:pointer; font-family:Inter,sans-serif; transition:.15s; }
        .melee-app .sco-card:hover { border-color:rgba(255,237,0,.45); transform:translateY(-2px); }
        .melee-app .sco-card-top { display:flex; justify-content:space-between; gap:8px; }
        .melee-app .sco-card-title { font-size:24px; line-height:1; }
        .melee-app .sco-card-foot { margin-top:14px; padding-top:12px; border-top:1px solid var(--line); font-size:13px; font-weight:600; }
        .melee-app .sco-add-card { min-height:150px; border:1px dashed #3a3a40; border-radius:14px; background:transparent; color:var(--ink-light); font:600 14px Inter,sans-serif; display:flex; align-items:center; justify-content:center; gap:8px; cursor:pointer; }
        .melee-app .sco-add-card:hover { color:var(--ink); border-color:var(--ink-light); }
        .melee-app .sco-dots { display:flex; gap:4px; margin-top:16px; }
        .melee-app .sco-dot-wrap { flex:1; display:flex; flex-direction:column; align-items:center; gap:5px; min-width:0; }
        .melee-app .sco-dot { width:32px; height:32px; border-radius:50%; box-sizing:border-box; display:flex; align-items:center; justify-content:center; font:700 15px 'Barlow Condensed',sans-serif; }
        .melee-app .sco-dot-lg { width:40px; height:40px; font-size:18px; }
        .melee-app .sco-dot-done { background:var(--pitch); color:var(--on-pitch); }
        .melee-app .sco-dot-next { background:var(--pitch-tint); color:var(--pitch); border:2px solid var(--pitch); }
        .melee-app .sco-dot-planned { background:var(--chalk); color:var(--ink); border:1px solid #3a3a40; }
        .melee-app .sco-dot-empty { color:#6f6d66; border:1px dashed #6f6d66; }
        .melee-app .sco-dot-date { font-size:11px; color:var(--ink-light); white-space:nowrap; }
        .melee-app .sco-conv-lines { margin-top:10px; font-size:14px; line-height:1.55; }
        .melee-app .sco-conv-lines p, .melee-app .sco-contacts p { margin:0; }
        .melee-app .sco-contacts { margin-top:10px; font-size:14px; line-height:1.6; display:flex; flex-direction:column; gap:4px; }

        .melee-app .sco-doc { display:flex; align-items:center; gap:12px; padding:10px 0; border-top:1px solid var(--line); }
        .melee-app .sco-doc-icon { width:36px; height:36px; border-radius:9px; background:var(--chalk); color:var(--ink-light); display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .melee-app .sco-doc-main { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
        .melee-app .sco-doc-name { color:var(--ink); font-weight:600; font-size:14px; text-decoration:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .melee-app .sco-doc-name:hover { color:var(--pitch); }
        .melee-app .sco-docs-compact .sco-doc { flex-wrap:wrap; }
        .melee-app .sco-docs-compact .sco-doc-icon { width:30px; height:30px; }
        .melee-app .sco-docs-compact .sco-doc-name { font-size:13px; }
        .melee-app .sco-docs-compact .sco-chip,
        .melee-app .sco-docs-compact .icon-btn { display:none; }

        .melee-app .sco-stepper { display:flex; gap:6px; padding:16px 20px; overflow-x:auto; }
        .melee-app .sco-step { flex:1; min-width:64px; display:flex; flex-direction:column; align-items:center; gap:6px; background:none; border:0; border-radius:10px; padding:6px 4px; cursor:pointer; font-family:Inter,sans-serif; }
        .melee-app .sco-step:hover { background:var(--chalk); }
        .melee-app .sco-step-selected { background:var(--chalk); box-shadow:inset 0 -3px 0 var(--pitch); }
        .melee-app .sco-step-date { font-size:12px; font-weight:600; color:var(--ink-light); }
        .melee-app .sco-step-selected .sco-step-date { color:var(--pitch); }
        .melee-app h2.font-display.sco-session-title { margin:6px 0 0; font-size:28px; line-height:1.05; letter-spacing:.03em; }
        .melee-app .sco-objective { margin:14px 0 0; font-size:14px; line-height:1.5; }
        .melee-app .sco-objective strong { color:var(--pitch); }
        .melee-app .sco-timing { margin-top:18px; }
        .melee-app .sco-bar { display:flex; gap:3px; height:10px; border-radius:5px; overflow:hidden; margin-top:8px; }
        .melee-app .sco-exercises { margin-top:10px; }
        .melee-app .sco-ex { display:grid; grid-template-columns:72px minmax(0,1fr); gap:16px; padding:16px 0; border-top:1px solid var(--line); }
        .melee-app .sco-ex-time { display:flex; flex-direction:column; gap:3px; }
        .melee-app .sco-ex-clock { font-size:22px; line-height:1; }
        .melee-app .sco-ex-swatch { width:28px; height:4px; border-radius:2px; margin-top:5px; }
        .melee-app .sco-ex-title { margin:0; font-size:16px; font-weight:700; }
        .melee-app .sco-ex-tools { display:flex; gap:4px; flex-shrink:0; }
        .melee-app .sco-ex-objective { margin:3px 0 0; font-size:13px; font-weight:600; color:var(--pitch); }
        .melee-app .sco-ex-grid { display:grid; grid-template-columns:minmax(0,1.6fr) minmax(0,1fr); gap:16px; margin-top:10px; font-size:13px; line-height:1.5; color:#D6D4CB; }
        .melee-app .sco-ex-side { display:flex; flex-direction:column; gap:10px; }
        .melee-app .sco-add-inline { margin-top:6px; display:inline-flex; align-items:center; gap:8px; padding:10px 14px; border:1px dashed #3a3a40; border-radius:10px; background:transparent; color:var(--ink-light); font:600 13.5px Inter,sans-serif; cursor:pointer; }
        .melee-app .sco-add-inline:hover { color:var(--ink); border-color:var(--ink-light); }
        .melee-app .sco-review { margin-top:20px; padding-top:16px; border-top:1px solid var(--line); }
        .melee-app .sco-facts { display:grid; grid-template-columns:auto 1fr; gap:6px 14px; margin:10px 0 0; font-size:13.5px; }
        .melee-app .sco-facts dt { color:var(--ink-light); }
        .melee-app .sco-facts dd { margin:0; }
        .melee-app .sco-materials { margin:10px 0 0; padding-left:18px; font-size:13.5px; line-height:1.7; }
        .melee-app .scolaire-form-group { border:1px solid var(--line); border-radius:12px; padding:12px; }
        .melee-app .scolaire-form-group-title { margin:0 0 8px; font-size:11.5px; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:var(--pitch); }

        @media (max-width: 960px) {
          .melee-app .sco-split, .melee-app .sco-split-class { grid-template-columns:minmax(0,1fr); }
        }

        @media (max-width: 640px) {
          .melee-app h1.font-display.sco-title { font-size:32px; }
          .melee-app .sco-cards { grid-template-columns:minmax(0,1fr); }
          .melee-app .sco-ex { grid-template-columns:minmax(0,1fr); gap:6px; }
          .melee-app .sco-ex-time { flex-direction:row; align-items:baseline; gap:8px; }
          .melee-app .sco-ex-grid { grid-template-columns:minmax(0,1fr); }
          .melee-app .sco-table-wrap { padding:6px 12px 12px; }
          .melee-app .sco-doc { flex-wrap:wrap; }
        }

        /* ---------- Évaluations ---------- */

        .melee-app .ev-muted {
          font-size:12.5px;
          color:var(--ink-light);
          margin:0;
        }

        .melee-app .ev-stats {
          display:grid;
          grid-template-columns:repeat(4,minmax(0,1fr));
          gap:12px;
          margin-bottom:20px;
        }

        .melee-app .ev-stat-label {
          display:block;
          font-size:11px;
          font-weight:600;
          letter-spacing:.14em;
          text-transform:uppercase;
          color:var(--ink-light);
          margin:0;
        }

        .melee-app .ev-stat-value {
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:34px;
          line-height:1;
          margin:10px 0 0;
        }

        .melee-app .ev-stat-value small {
          font-size:15px;
          font-weight:500;
          color:var(--ink-light);
        }

        .melee-app .ev-stat-accent {
          background:var(--pitch-tint);
          border-color:rgba(255,237,0,.35);
        }

        .melee-app .ev-stat-accent .ev-stat-value {
          color:var(--pitch);
        }

        .melee-app .ev-toolbar {
          display:flex;
          align-items:center;
          gap:10px;
          flex-wrap:wrap;
          margin-bottom:16px;
        }

        .melee-app .ev-search {
          display:flex;
          align-items:center;
          gap:8px;
          flex:1 1 220px;
          max-width:320px;
          background:var(--white);
          border:1px solid var(--line);
          border-radius:9px;
          padding:0 12px;
          color:var(--ink-light);
        }

        .melee-app .ev-search input {
          border:none !important;
          background:transparent !important;
          padding:9px 0 !important;
          box-shadow:none !important;
          outline:none;
          width:100%;
        }

        .melee-app .ev-filter-chips {
          display:flex;
          gap:6px;
          flex-wrap:wrap;
        }

        .melee-app .ev-filter {
          font-family:'Inter',sans-serif;
          font-size:12.5px;
          font-weight:600;
          padding:7px 12px;
          border-radius:999px;
          border:1px solid var(--line);
          background:var(--white);
          color:var(--ink-light);
          cursor:pointer;
          transition:.15s;
        }

        .melee-app .ev-filter:hover {
          color:var(--ink);
        }

        .melee-app .ev-filter.on {
          background:var(--pitch);
          border-color:var(--pitch);
          color:var(--on-pitch);
        }

        .melee-app .ev-pos-select {
          width:auto !important;
          margin-left:auto;
        }

        .melee-app .ev-player-grid {
          display:grid;
          grid-template-columns:repeat(auto-fill,minmax(280px,1fr));
          gap:14px;
        }

        .melee-app .ev-player-card {
          min-width:0;
          overflow:hidden;
          text-align:left;
          font-family:'Inter',sans-serif;
          color:var(--ink);
          background:var(--white);
          border:1px solid var(--line);
          border-radius:14px;
          padding:18px;
          display:flex;
          flex-direction:column;
          gap:14px;
          cursor:pointer;
          transition:.15s;
        }

        .melee-app .ev-player-card:hover {
          transform:translateY(-2px);
          border-color:rgba(255,237,0,.45);
          box-shadow:0 10px 28px rgba(0,0,0,.45);
        }

        .melee-app .ev-player-top {
          display:flex;
          align-items:center;
          gap:12px;
        }

        .melee-app .ev-player-name {
          font-weight:600;
          font-size:15px;
          margin:0 0 2px;
          white-space:nowrap;
          overflow:hidden;
          text-overflow:ellipsis;
        }

        .melee-app .ev-avatar {
          width:42px;
          height:42px;
          flex-shrink:0;
          border-radius:50%;
          background:var(--chalk);
          border:1.5px solid var(--pitch);
          color:var(--pitch);
          display:flex;
          align-items:center;
          justify-content:center;
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:17px;
          letter-spacing:.04em;
        }

        .melee-app .ev-avatar.large {
          width:72px;
          height:72px;
          font-size:28px;
          border-width:2px;
        }

        .melee-app .ev-score-badge {
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:22px;
          min-width:52px;
          height:42px;
          padding:0 8px;
          border-radius:10px;
          display:flex;
          align-items:center;
          justify-content:center;
          background:var(--chalk);
          color:var(--ink-light);
          flex-shrink:0;
        }

        /* ---------- Avis des éducateurs ---------- */

        .melee-app .ev-opinion-values {
          flex-basis:100%;
          display:flex;
          flex-wrap:wrap;
          justify-content:flex-end;
          gap:6px;
          margin-top:-4px;
        }

        .melee-app .ev-opinion-chip {
          font-size:11.5px;
          padding:2px 8px;
          border-radius:999px;
          border:1px solid var(--line);
          color:var(--ink-light);
          white-space:nowrap;
        }

        .melee-app .ev-opinion-chip.high {
          background:var(--pitch-tint);
          color:var(--pitch);
        }

        .melee-app .ev-opinion-chip.low {
          background:var(--red-tint);
          color:var(--red);
        }

        .melee-app .ev-opinion-pill {
          margin-left:auto;
          font-size:11px;
          font-weight:600;
          padding:2px 8px;
          border-radius:999px;
          background:var(--pitch-tint);
          color:var(--pitch);
        }

        .melee-app .ev-opinion-table th,
        .melee-app .ev-opinion-table td {
          padding:6px 8px;
          border-top:1px solid var(--line);
          text-align:center;
        }

        .melee-app .ev-opinion-table td:first-child,
        .melee-app .ev-opinion-table th:first-child {
          text-align:left;
        }

        .melee-app .ev-score-badge.small {
          font-size:17px;
          min-width:44px;
          height:32px;
          border-radius:8px;
        }

        .melee-app .ev-score-badge.high {
          background:var(--pitch);
          color:var(--on-pitch);
        }

        .melee-app .ev-score-badge.mid {
          background:var(--pitch-tint);
          color:var(--pitch);
        }

        .melee-app .ev-score-badge.low {
          background:var(--red-tint);
          color:var(--red);
        }

        .melee-app .ev-pos-list {
          display:flex;
          flex-wrap:wrap;
          gap:6px;
        }

        .melee-app .ev-pos-chip {
          display:inline-flex;
          align-items:center;
          gap:6px;
          font-size:12.5px;
          font-weight:600;
          padding:4px 10px 4px 4px;
          border-radius:999px;
          background:var(--chalk);
          border:1px solid var(--line);
          color:var(--ink);
        }

        .melee-app .ev-pos-chip.small {
          font-size:11.5px;
          padding:3px 9px 3px 3px;
        }

        .melee-app .ev-pos-num {
          display:inline-flex;
          align-items:center;
          justify-content:center;
          min-width:22px;
          height:20px;
          padding:0 5px;
          border-radius:999px;
          background:var(--pitch);
          color:var(--on-pitch);
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:12.5px;
        }

        .melee-app .ev-mini-themes {
          display:grid;
          gap:6px;
        }

        .melee-app .ev-mini-themes {
          grid-template-columns:repeat(5, minmax(0, 1fr));
          row-gap:10px;
        }

        .melee-app .ev-mini-themes > div {
          min-width:0;
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:5px;
        }

        .melee-app .ev-mini-themes span {
          max-width:100%;
          overflow:hidden;
          text-overflow:ellipsis;
          white-space:nowrap;
          font-size:10px;
          font-weight:600;
          letter-spacing:.1em;
          text-transform:uppercase;
          color:var(--ink-light);
        }

        .melee-app .ev-mini-bar {
          width:100%;
          height:34px;
          border-radius:6px;
          background:var(--chalk);
          display:flex;
          align-items:flex-end;
          overflow:hidden;
        }

        .melee-app .ev-mini-bar .ev-bar-fill {
          width:100%;
          border-radius:0;
        }

        .melee-app .ev-player-foot {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:8px;
          margin:0;
          padding-top:12px;
          border-top:1px solid var(--line);
          font-size:12px;
          color:var(--ink-light);
        }

        .melee-app .ev-bar-row {
          display:flex;
          align-items:center;
          gap:10px;
          flex:1;
        }

        .melee-app .ev-bar {
          flex:1;
          height:8px;
          border-radius:999px;
          background:var(--chalk);
          overflow:hidden;
        }

        .melee-app .ev-bar-fill {
          height:100%;
          border-radius:999px;
          background:var(--ink-light);
          transition:width .3s;
        }

        .melee-app .ev-bar-fill.high { background:var(--pitch); }
        .melee-app .ev-bar-fill.mid { background:#C9BB2A; }
        .melee-app .ev-bar-fill.low { background:var(--red); }

        .melee-app .ev-bar-value {
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:18px;
          width:30px;
          text-align:right;
        }

        .melee-app .ev-delta {
          display:inline-flex;
          align-items:center;
          gap:3px;
          font-size:11.5px;
          font-weight:700;
          padding:2px 7px;
          border-radius:999px;
          white-space:nowrap;
        }

        .melee-app .ev-delta.up {
          background:rgba(74,222,128,.12);
          color:#6EE7A0;
        }

        .melee-app .ev-delta.down {
          background:var(--red-tint);
          color:var(--red);
        }

        .melee-app .ev-empty {
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:12px;
          padding:40px 24px;
          text-align:center;
          color:var(--ink-light);
          margin-top:16px;
        }

        .melee-app .ev-empty p {
          margin:0;
        }

        .melee-app .ev-hero {
          display:flex;
          align-items:center;
          gap:20px;
          margin-top:16px;
          flex-wrap:wrap;
          background:linear-gradient(120deg, var(--pitch-tint), var(--white) 55%);
        }

        .melee-app .ev-hero-main {
          flex:1;
          min-width:200px;
          display:flex;
          flex-direction:column;
          gap:8px;
        }

        .melee-app .ev-hero-main h1 {
          margin:0;
        }

        .melee-app .ev-hero-actions {
          display:flex;
          gap:8px;
          align-items:center;
        }

        .melee-app .ev-detail-grid {
          display:flex;
          flex-direction:column;
          gap:16px;
          margin-top:16px;
          min-width:0;
        }

        .melee-app .ev-detail-grid > .panel {
          min-width:0;
        }

        .melee-app .ev-radar-body {
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          justify-content:center;
          gap:8px 32px;
          width:100%;
        }

        .melee-app .ev-radar-chart {
          flex:1 1 320px;
          max-width:460px;
          min-width:0;
        }

        .melee-app .ev-radar-chart svg {
          display:block;
          width:100%;
          margin:0 auto;
        }

        .melee-app .ev-radar-summary {
          flex:1 1 260px;
          max-width:420px;
          min-width:0;
          display:flex;
          flex-direction:column;
          align-items:flex-start;
          gap:6px;
        }

        .melee-app .ev-theme-grid {
          display:grid;
          grid-template-columns:repeat(auto-fill, minmax(min(100%, 300px), 1fr));
          gap:12px;
        }

        .melee-app .ev-radar-panel {
          display:flex;
          flex-direction:column;
          align-items:center;
        }

        .melee-app .ev-radar-panel .panel-head {
          width:100%;
        }

        .melee-app .ev-legend {
          display:inline-flex;
          align-items:center;
          gap:6px;
          font-size:11.5px;
          color:var(--ink-light);
        }

        .melee-app .ev-legend-dash {
          width:16px;
          border-top:1.5px dashed var(--ink-light);
        }

        .melee-app .ev-overall {
          display:flex;
          align-items:baseline;
          gap:6px;
          margin-top:4px;
        }

        .melee-app .ev-overall-value {
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:48px;
          line-height:1;
        }

        .melee-app .ev-overall-value.high { color:var(--pitch); }
        .melee-app .ev-overall-value.low { color:var(--red); }

        .melee-app .ev-insights {
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:10px;
          width:100%;
          margin-top:18px;
        }

        .melee-app .ev-insights > div {
          background:var(--chalk);
          border-radius:10px;
          padding:10px 12px;
          display:flex;
          flex-direction:column;
          gap:4px;
        }

        .melee-app .ev-insights strong {
          font-size:14px;
        }

        .melee-app .ev-theme-detail {
          padding:14px 16px;
          border:1px solid var(--line);
          border-radius:12px;
          background:var(--bg);
          min-width:0;
        }

        .melee-app .ev-theme-detail-head {
          display:flex;
          align-items:center;
          gap:14px;
        }

        .melee-app .ev-theme-detail-head {
          flex-wrap:wrap;
        }

        .melee-app .ev-theme-detail-head > span:first-child {
          flex:1 1 100%;
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:17px;
          letter-spacing:.05em;
          text-transform:uppercase;
        }

        .melee-app .ev-theme-subs {
          display:flex;
          flex-direction:column;
          gap:8px;
          margin-top:12px;
        }

        .melee-app .ev-theme-sub {
          display:grid;
          grid-template-columns:minmax(0,1fr) 56px 22px;
          align-items:center;
          gap:10px;
          font-size:12.5px;
          color:var(--ink-light);
        }

        .melee-app .ev-theme-sub-label {
          min-width:0;
          overflow-wrap:anywhere;
        }

        .melee-app .ev-sub-meter {
          height:5px;
          border-radius:999px;
          background:var(--line);
          overflow:hidden;
          display:block;
        }

        .melee-app .ev-sub-meter i {
          display:block;
          height:100%;
        }

        .melee-app .ev-sub-value {
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:15px;
          text-align:right;
          color:var(--ink);
        }

        .melee-app .ev-sub-value.high { color:var(--pitch); }
        .melee-app .ev-sub-value.low { color:var(--red); }

        .melee-app .ev-dots {
          display:inline-flex;
          gap:3px;
          flex-shrink:0;
        }

        .melee-app .ev-dots i {
          width:7px;
          height:7px;
          border-radius:50%;
          background:var(--line);
        }

        .melee-app .ev-dots i.on { background:var(--ink-light); }
        .melee-app .ev-dots i.on.high { background:var(--pitch); }
        .melee-app .ev-dots i.on.mid { background:#C9BB2A; }
        .melee-app .ev-dots i.on.low { background:var(--red); }

        .melee-app .ev-history-row {
          display:flex;
          align-items:center;
          gap:12px;
          padding:10px;
          margin:0 -10px;
          border-radius:10px;
          cursor:pointer;
          transition:background .15s;
        }

        .melee-app .ev-history-row + .ev-history-row {
          border-top:1px solid var(--line);
        }

        .melee-app .ev-history-row:hover {
          background:var(--chalk);
        }

        .melee-app .ev-history-row.active {
          background:var(--pitch-tint);
          box-shadow:inset 3px 0 0 var(--pitch);
        }

        .melee-app .ev-history-row p {
          margin:0;
        }

        .melee-app .ev-form {
          display:flex;
          flex-direction:column;
          gap:18px;
          margin-top:16px;
        }

        .melee-app .ev-form-grid {
          display:grid;
          grid-template-columns:1fr 1fr;
          gap:12px;
        }

        .melee-app .ev-form-label-row {
          display:flex;
          align-items:baseline;
          justify-content:space-between;
          gap:8px;
          margin-bottom:8px;
        }

        .melee-app .ev-pos-group + .ev-pos-group {
          margin-top:10px;
        }

        .melee-app .ev-pos-group-title {
          font-size:10.5px;
          font-weight:600;
          letter-spacing:.16em;
          text-transform:uppercase;
          color:var(--ink-light);
          margin:0 0 6px;
        }

        .melee-app .ev-pos-picker {
          display:flex;
          flex-wrap:wrap;
          gap:6px;
        }

        .melee-app .ev-pos-option:not(:has(.ev-pos-num)),
        .melee-app .ev-pos-chip:not(:has(.ev-pos-num)) {
          padding-left:12px;
        }

        .melee-app .ev-pos-option {
          display:inline-flex;
          align-items:center;
          gap:7px;
          font-family:'Inter',sans-serif;
          font-size:13px;
          font-weight:500;
          padding:5px 11px 5px 5px;
          min-height:34px;
          border-radius:999px;
          border:1px solid var(--line);
          background:var(--chalk);
          color:var(--ink);
          cursor:pointer;
          transition:.15s;
        }

        .melee-app .ev-pos-option .ev-pos-num {
          background:var(--line);
          color:var(--ink-light);
        }

        .melee-app .ev-pos-option:hover {
          border-color:rgba(255,237,0,.45);
        }

        .melee-app .ev-pos-option.on {
          background:var(--pitch-tint);
          border-color:var(--pitch);
          color:var(--pitch);
          font-weight:600;
        }

        .melee-app .ev-pos-option.on .ev-pos-num {
          background:var(--pitch);
          color:var(--on-pitch);
        }

        .melee-app .ev-eval-modal {
          max-width:620px !important;
          max-height:90vh;
          padding:0 !important;
          display:flex;
          flex-direction:column;
          overflow:hidden;
        }

        .melee-app .ev-eval-modal-head {
          position:relative;
          padding:22px 24px 16px;
          border-bottom:1px solid var(--line);
        }

        .melee-app .ev-eval-modal-head h3 {
          margin:2px 0 0;
        }

        .melee-app .ev-progress-row {
          display:flex;
          align-items:center;
          gap:12px;
          margin-top:14px;
        }

        .melee-app .ev-eval-modal-body {
          padding:16px 24px;
          overflow-y:auto;
          display:flex;
          flex-direction:column;
          gap:12px;
        }

        .melee-app .ev-eval-modal-foot {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          flex-wrap:wrap;
          padding:14px 24px;
          border-top:1px solid var(--line);
          background:var(--bg);
        }

        .melee-app .ev-theme-block {
          border:1px solid var(--line);
          border-radius:12px;
          padding:4px 14px;
          transition:border-color .15s;
        }

        .melee-app .ev-theme-block.done {
          border-color:rgba(255,237,0,.35);
        }

        .melee-app .ev-theme-block-head {
          display:flex;
          align-items:center;
          justify-content:space-between;
          padding:10px 0 6px;
        }

        .melee-app .ev-theme-block-head h4 {
          margin:0;
          font-family:'Barlow Condensed',sans-serif;
          font-size:17px;
          font-weight:700;
          letter-spacing:.06em;
          text-transform:uppercase;
        }

        .melee-app .ev-theme-avg {
          display:inline-flex;
          align-items:center;
          gap:4px;
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:17px;
          color:var(--pitch);
        }

        .melee-app .ev-sub-row {
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          padding:8px 0;
          border-top:1px solid var(--line);
          font-size:13.5px;
        }

        .melee-app .ev-rating {
          display:flex;
          gap:4px;
          flex-shrink:0;
        }

        .melee-app .ev-rating-btn {
          width:32px;
          height:32px;
          border-radius:8px;
          border:1px solid var(--line);
          background:var(--chalk);
          color:var(--ink-light);
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:16px;
          cursor:pointer;
          transition:.12s;
        }

        .melee-app .ev-sub-pos {
          display:inline-block;
          margin-left:8px;
          font-size:11px;
          font-weight:600;
          color:var(--pitch);
          opacity:.8;
        }

        .melee-app .ev-priorities-editor {
          display:flex;
          flex-direction:column;
          gap:8px;
          padding:4px 0 10px;
        }

        .melee-app .ev-priorities-editor .link-btn {
          align-self:flex-start;
        }

        .melee-app .ev-priority-input {
          display:flex;
          align-items:center;
          gap:8px;
        }

        .melee-app .ev-priority-input input {
          flex:1;
        }

        .melee-app .ev-priority-num {
          display:inline-flex;
          align-items:center;
          justify-content:center;
          width:24px;
          height:24px;
          flex-shrink:0;
          border-radius:50%;
          background:var(--pitch);
          color:var(--on-pitch);
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:14px;
        }

        .melee-app .ev-priority-suggestions {
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          gap:6px;
        }

        .melee-app .ev-priority-suggestions .ev-muted {
          width:100%;
        }

        .melee-app .ev-priority-list {
          list-style:none;
          margin:0;
          padding:0;
          display:flex;
          flex-direction:column;
          gap:8px;
        }

        .melee-app .ev-priority-list li {
          display:flex;
          align-items:center;
          gap:12px;
          padding:10px 12px;
          border-radius:10px;
          background:var(--chalk);
          font-size:14px;
        }

        .melee-app .ev-priorities-panel {
          border-color:rgba(255,237,0,.25);
        }

        .melee-app .ev-rating-btn:hover {
          border-color:var(--pitch);
          color:var(--ink);
        }

        .melee-app .ev-rating-btn.on {
          background:var(--pitch-tint);
          border-color:rgba(255,237,0,.5);
          color:var(--pitch);
        }

        .melee-app .ev-rating-btn.current {
          background:var(--pitch);
          border-color:var(--pitch);
          color:var(--on-pitch);
        }

        @media (max-width: 900px) {
          .melee-app .ev-detail-grid {
            grid-template-columns:1fr;
          }
        }

        @media (max-width: 640px) {
          .melee-app .ev-stats {
            grid-template-columns:repeat(2,minmax(0,1fr));
          }

          .melee-app .ev-stat-value {
            font-size:28px;
          }

          .melee-app .ev-pos-select {
            margin-left:0;
            flex:1;
          }

          .melee-app .ev-search {
            max-width:none;
          }

          .melee-app .ev-hero {
            gap:14px;
          }

          .melee-app .ev-hero-actions {
            width:100%;
          }

          .melee-app .ev-hero-actions .btn-primary {
            flex:1;
          }

          .melee-app .ev-theme-subs,
          .melee-app .ev-form-grid {
            grid-template-columns:1fr;
          }

          .melee-app .ev-sub-row {
            flex-direction:column;
            align-items:flex-start;
            gap:6px;
          }

          .melee-app .ev-rating {
            width:100%;
          }

          .melee-app .ev-rating-btn {
            flex:1;
            height:36px;
          }

          .melee-app .ev-eval-modal-head,
          .melee-app .ev-eval-modal-body,
          .melee-app .ev-eval-modal-foot {
            padding-left:16px;
            padding-right:16px;
          }
        }

        /* ---------- Accueil ---------- */

        .melee-app .eyebrow {
          font-size:12px;
          font-weight:600;
          letter-spacing:.2em;
          text-transform:uppercase;
          color:var(--pitch);
        }

        .melee-app .home-hero {
          display:flex;
          align-items:flex-end;
          justify-content:space-between;
          flex-wrap:wrap;
          gap:16px;
          margin-bottom:28px;
        }

        .melee-app .home-hero h1 {
          margin:6px 0 0;
          font-size:46px;
        }

        .melee-app .home-stats {
          display:grid;
          grid-template-columns:repeat(4, minmax(0, 1fr));
          gap:16px;
        }

        .melee-app .stat-card.highlight {
          background:var(--pitch);
          border-color:var(--pitch);
          color:var(--on-pitch);
          cursor:pointer;
          text-align:left;
          font-family:'Inter',sans-serif;
        }

        .melee-app .home-grid {
          display:grid;
          grid-template-columns:minmax(0, 1.4fr) minmax(0, 1fr);
          gap:16px;
          margin-top:16px;
        }

        .melee-app .panel {
          background:var(--white);
          border:1px solid var(--line);
          border-radius:14px;
          padding:22px 24px;
        }

        .melee-app .panel-head {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          margin-bottom:8px;
        }

        .melee-app .panel-head h2 {
          margin:0;
          font-size:20px;
        }

        .melee-app .link-btn {
          background:none;
          border:none;
          color:var(--pitch);
          font-family:'Inter',sans-serif;
          font-size:13px;
          font-weight:600;
          cursor:pointer;
          padding:6px 0;
        }

        .melee-app .link-btn:hover {
          text-decoration:underline;
        }

        .melee-app .agenda-row {
          display:flex;
          align-items:center;
          gap:16px;
          padding:13px 0;
          border-top:1px solid var(--line);
        }

        .melee-app .agenda-date {
          width:46px;
          flex-shrink:0;
          text-align:center;
        }

        .melee-app .agenda-date b {
          display:block;
          font-family:'Barlow Condensed',sans-serif;
          font-weight:700;
          font-size:26px;
          line-height:1;
        }

        .melee-app .agenda-date span {
          font-size:10.5px;
          letter-spacing:.12em;
          text-transform:uppercase;
          color:var(--ink-light);
        }

        .melee-app .agenda-bar {
          width:3px;
          height:36px;
          border-radius:2px;
          flex-shrink:0;
        }

        .melee-app .progress {
          height:6px;
          background:#26262A;
          border-radius:3px;
          overflow:hidden;
        }

        .melee-app .progress > div {
          height:100%;
          background:var(--pitch);
          border-radius:3px;
        }

        .melee-app .quick-grid {
          display:grid;
          grid-template-columns:repeat(4, minmax(0, 1fr));
          gap:12px;
          margin-top:16px;
        }

        .melee-app .quick-tile {
          display:flex;
          align-items:center;
          gap:12px;
          padding:16px;
          border-radius:12px;
          border:1px solid var(--line);
          background:var(--white);
          color:var(--ink);
          font-family:'Inter',sans-serif;
          font-size:14px;
          font-weight:600;
          cursor:pointer;
          text-align:left;
          transition:border-color .15s, transform .15s;
        }

        .melee-app .quick-tile:hover {
          border-color:rgba(255,237,0,.55);
          transform:translateY(-1px);
        }

        .melee-app .quick-tile .qi {
          width:36px;
          height:36px;
          border-radius:9px;
          background:var(--pitch-tint);
          color:var(--pitch);
          display:flex;
          align-items:center;
          justify-content:center;
          flex-shrink:0;
        }

        @media (max-width: 1100px) {
          .melee-app .home-stats,
          .melee-app .quick-grid {
            grid-template-columns:repeat(2, minmax(0, 1fr));
          }

          .melee-app .home-grid {
            grid-template-columns:minmax(0, 1fr);
          }
        }

        @media (max-width: 960px) {
          .melee-app .home-hero h1 {
            font-size:34px;
          }
        }

        .melee-app .chat-drawer-toggle {
          position:fixed;
          top:50%;
          transform:translateY(-50%);
          z-index:70;
          display:flex;
          flex-direction:column;
          align-items:center;
          gap:2px;
          background:var(--pitch);
          color:var(--on-pitch);
          border:none;
          border-radius:8px 0 0 8px;
          padding:12px 6px;
          cursor:pointer;
        }

        .melee-app .chat-drawer {
          position:fixed;
          top:0;
          bottom:0;
          right:0;
          width:340px;
          max-width:88vw;
          background:var(--white);
          border-left:1px solid var(--line);
          box-shadow:-12px 0 40px rgba(0,0,0,.55);
          z-index:65;
          display:flex;
          flex-direction:column;
        }

        .melee-app .stub-dot {
          width:5px;
          height:5px;
          border-radius:50%;
          background:var(--tan);
        }

        .melee-app .pitch-divider {
          position:relative;
          height:1px;
          margin:20px 0;
          background:var(--line);
        }

        .melee-app .pitch-divider::before {
          content:'';
          position:absolute;
          left:0;
          top:-1px;
          width:48px;
          height:3px;
          border-radius:2px;
          background:var(--pitch);
        }

        .melee-app .card,
        .melee-app .stat-card {
          background:var(--white);
          border:1px solid var(--line);
          border-radius:14px;
          padding:18px 20px;
        }

        .melee-app .card {
          cursor:pointer;
          transition:.15s;
        }

        .melee-app .card:hover {
          transform:translateY(-2px);
          border-color:rgba(255,237,0,.45);
          box-shadow:0 10px 28px rgba(0,0,0,.45);
        }

        .melee-app .score {
          font-family:'Barlow Condensed',sans-serif;
          font-size:24px;
          font-weight:700;
          line-height:1.05;
        }

        .melee-app .pill {
          display:inline-flex;
          align-items:center;
          gap:4px;
          padding:2px 9px;
          border-radius:999px;
          font-size:11px;
          font-weight:600;
          text-transform:uppercase;
        }

        .melee-app .btn-primary,
        .melee-app .btn-secondary,
        .melee-app .icon-btn {
          display:inline-flex;
          align-items:center;
          justify-content:center;
          gap:6px;
          cursor:pointer;
        }

        .melee-app .btn-primary {
          background:var(--pitch);
          color:var(--on-pitch);
          font-family:'Inter',sans-serif;
          font-weight:600;
          font-size:14px;
          min-height:40px;
          padding:9px 18px;
          border-radius:9px;
          border:none;
          transition:filter .15s, transform .15s;
        }

        .melee-app .btn-primary:hover:not(:disabled) {
          filter:brightness(1.08);
        }

        .melee-app .btn-secondary {
          background:var(--chalk);
          color:var(--ink);
          font-family:'Inter',sans-serif;
          font-weight:600;
          font-size:14px;
          min-height:40px;
          padding:9px 16px;
          border-radius:9px;
          border:1px solid #2E2E33;
          transition:border-color .15s;
        }

        .melee-app .btn-secondary:hover:not(:disabled) {
          border-color:#45454B;
        }

        .melee-app .icon-btn {
          width:34px;
          height:34px;
          border-radius:8px;
          border:1px solid #2E2E33;
          background:var(--chalk);
          color:var(--ink-light);
        }

        .melee-app .icon-btn:hover:not(:disabled) {
          color:var(--ink);
          border-color:#45454B;
        }

        .melee-app input:not([type]),
        .melee-app input[type=text],
        .melee-app input[type=search],
        .melee-app input[type=email],
        .melee-app input[type=number],
        .melee-app input[type=tel],
        .melee-app input[type=url],
        .melee-app input[type=time],
        .melee-app input[type=month],
        .melee-app input[type=week],
        .melee-app input[type=datetime-local],
        .melee-app input[type=password],
        .melee-app input[type=date],
        .melee-app textarea,
        .melee-app select {
          width:100%;
          border:1px solid #2E2E33;
          border-radius:8px;
          padding:9px 11px;
          font-family:'Inter',sans-serif;
          font-size:14px;
          background:#0F0F11;
          color:var(--ink);
          transition:border-color .15s, box-shadow .15s;
        }

        .melee-app input:focus,
        .melee-app textarea:focus,
        .melee-app select:focus {
          outline:none;
          border-color:var(--pitch);
          box-shadow:0 0 0 3px rgba(255,237,0,.15);
        }

        .melee-app input::placeholder,
        .melee-app textarea::placeholder {
          color:#6E6C66;
        }

        .melee-app label {
          font-size:12px;
          font-weight:600;
          color:var(--ink-light);
          text-transform:uppercase;
          display:block;
          margin-bottom:4px;
        }

        .melee-app .modal-overlay {
          position:fixed;
          inset:0;
          background:rgba(0,0,0,.72);
          backdrop-filter:blur(4px);
          display:flex;
          align-items:center;
          justify-content:center;
          z-index:50;
          padding:16px;
        }

        .melee-app .modal-card {
          position:relative;
          background:var(--white);
          border:1px solid var(--line);
          box-shadow:0 24px 64px rgba(0,0,0,.6);
          border-radius:16px;
          padding:24px;
          width:100%;
          max-width:420px;
          max-height:90vh;
          overflow-y:auto;
        }

        .melee-app .calendar-cell {
          aspect-ratio:1.2;
          border:1px solid var(--line);
          border-radius:8px;
          display:flex;
          flex-direction:column;
          align-items:center;
          padding:4px;
          cursor:pointer;
        }

        .melee-app .dot {
          width:6px;
          height:6px;
          border-radius:50%;
        }

        .melee-app .toast {
          position:fixed;
          bottom:20px;
          right:20px;
          z-index:60;
          background:#B42318;
          color:#FFFFFF;
          box-shadow:0 12px 32px rgba(0,0,0,.5);
          padding:10px 16px;
          border-radius:9px;
          font-size:13px;
        }

        .melee-app .workflow-canvas-block {
          margin-top:10px;
        }

        .melee-app .workflow-board-tabs {
          display:flex;
          align-items:center;
          gap:6px;
          flex-wrap:wrap;
          margin-top:10px;
        }

        .melee-app .workflow-board-tab {
          display:flex;
          align-items:center;
          gap:2px;
          background:var(--white);
          border:1px solid var(--line);
          border-radius:999px;
          padding:2px;
        }

        .melee-app .workflow-board-tab.active {
          border-color:var(--pitch);
          background:var(--pitch-tint);
        }

        .melee-app .workflow-board-tab-label {
          font-size:13px;
          font-weight:600;
          color:var(--ink-light);
          background:none;
          border:none;
          cursor:pointer;
          padding:6px 12px;
          border-radius:999px;
        }

        .melee-app .workflow-board-tab.active .workflow-board-tab-label {
          color:var(--pitch-dark);
        }

        .melee-app .workflow-board-tab-icon {
          width:22px;
          height:22px;
          border-radius:50%;
          border:none;
          background:none;
          color:var(--ink-light);
          cursor:pointer;
          display:flex;
          align-items:center;
          justify-content:center;
        }

        .melee-app .workflow-board-tab-icon:hover {
          background:rgba(0,0,0,.35);
          color:var(--ink);
        }

        .melee-app .workflow-board-tab-add {
          width:30px;
          height:30px;
          border-radius:50%;
          border:1px dashed var(--line);
          background:var(--white);
          color:var(--ink-light);
          cursor:pointer;
          display:flex;
          align-items:center;
          justify-content:center;
        }

        .melee-app .workflow-empty-block {
          margin-top:10px;
          padding:24px;
          border:1px dashed var(--line);
          border-radius:12px;
          text-align:center;
        }

        .melee-app .workflow-toolbar {
          display:flex;
          align-items:center;
          gap:6px;
          margin-bottom:8px;
        }

        .melee-app .workflow-zoom-label {
          font-size:12px;
          font-weight:600;
          color:var(--ink-light);
          min-width:38px;
          text-align:center;
        }

        .melee-app .workflow-connect-hint {
          font-size:12px;
          font-weight:600;
          color:var(--amber);
          margin-left:4px;
        }

        .melee-app .workflow-toolbar-divider {
          width:1px;
          height:22px;
          background:var(--line);
          margin:0 4px;
        }

        .melee-app .workflow-canvas {
          position:relative;
          height:440px;
          border:1px solid var(--line);
          border-radius:12px;
          background-color:#0F0F11;
          background-image:
            linear-gradient(to right, #1B1B1E 1px, transparent 1px),
            linear-gradient(to bottom, #1B1B1E 1px, transparent 1px),
            linear-gradient(to right, #26262A 1px, transparent 1px),
            linear-gradient(to bottom, #26262A 1px, transparent 1px);
          overflow:hidden;
          user-select:none;
        }

        .melee-app .workflow-inner {
          position:absolute;
          top:0;
          left:0;
          transform-origin:0 0;
        }

        .melee-app .workflow-edges-svg {
          position:absolute;
          top:0;
          left:0;
          overflow:visible;
          pointer-events:none;
        }

        .melee-app .workflow-edges-svg .workflow-edge-hit {
          pointer-events:stroke;
        }

        .melee-app .workflow-node {
          position:absolute;
          width:200px;
          background:var(--white);
          border-radius:10px;
          border:1px solid var(--line);
          box-shadow:0 2px 8px rgba(0,0,0,.35);
          padding:10px 12px;
          cursor:grab;
          z-index:2;
        }

        .melee-app .workflow-node.is-dragging {
          cursor:grabbing;
          box-shadow:0 8px 20px rgba(0,0,0,.55);
          z-index:5;
        }

        .melee-app .workflow-node.is-connect-source {
          box-shadow:0 0 0 3px var(--amber), 0 8px 20px rgba(0,0,0,.55);
          z-index:5;
        }

        .melee-app .workflow-node-task {
          border-left:4px solid var(--line);
        }

        .melee-app .workflow-node-note {
          background:var(--amber-tint);
          border-color:var(--amber);
        }

        .melee-app .workflow-node-remove {
          position:absolute;
          top:-8px;
          right:-8px;
          width:18px;
          height:18px;
          border-radius:50%;
          border:1px solid var(--line);
          background:var(--white);
          color:var(--ink-light);
          display:flex;
          align-items:center;
          justify-content:center;
          cursor:pointer;
          z-index:3;
        }

        .melee-app .workflow-node-title {
          font-size:13px;
          font-weight:600;
          color:var(--ink);
          margin-bottom:4px;
        }

        .melee-app .workflow-node-meta {
          display:flex;
          align-items:center;
          gap:6px;
          flex-wrap:wrap;
        }

        .melee-app .workflow-node-due {
          font-size:11px;
          color:var(--ink-light);
        }

        .melee-app .workflow-node-assignees {
          display:flex;
          flex-direction:column;
          gap:2px;
          margin-top:6px;
        }

        .melee-app .workflow-node-assignee {
          display:flex;
          align-items:center;
          gap:5px;
          font-size:11px;
          color:var(--ink-light);
        }

        .melee-app .workflow-node-handle {
          position:absolute;
          width:24px;
          height:24px;
          display:flex;
          align-items:center;
          justify-content:center;
          cursor:crosshair;
          z-index:4;
        }

        .melee-app .workflow-node-handle::after {
          content:'';
          width:12px;
          height:12px;
          border-radius:50%;
          background:var(--pitch-dark);
          border:2px solid var(--white);
          box-shadow:0 0 0 1px var(--pitch-dark);
          transition:transform .12s ease, background .12s ease;
        }

        .melee-app .workflow-node-handle:hover::after {
          transform:scale(1.4);
          background:var(--pitch);
        }

        .melee-app .workflow-node-handle.top {
          top:-12px;
          left:50%;
          transform:translateX(-50%);
        }

        .melee-app .workflow-node-handle.right {
          top:50%;
          right:-12px;
          transform:translateY(-50%);
        }

        .melee-app .workflow-node-handle.bottom {
          bottom:-12px;
          left:50%;
          transform:translateX(-50%);
        }

        .melee-app .workflow-node-handle.left {
          top:50%;
          left:-12px;
          transform:translateY(-50%);
        }

        .melee-app .workflow-note-text {
          font-size:12px;
          color:var(--tan-text);
          white-space:pre-wrap;
          min-height:20px;
          cursor:text;
        }

        .melee-app .workflow-note-textarea {
          width:100%;
          min-height:60px;
          border:none;
          background:transparent;
          font-family:'Inter',sans-serif;
          font-size:12px;
          color:var(--tan-text);
          resize:vertical;
          padding:0;
        }

        .melee-app .workflow-note-textarea:focus {
          outline:none;
        }

        .melee-app .workflow-edge-delete {
          pointer-events:auto;
          width:24px;
          height:24px;
          border-radius:50%;
          border:1px solid var(--red);
          background:var(--white);
          color:var(--red);
          display:flex;
          align-items:center;
          justify-content:center;
          cursor:pointer;
        }

        .melee-app .workflow-empty-hint {
          position:absolute;
          inset:0;
          display:flex;
          align-items:center;
          justify-content:center;
          text-align:center;
          padding:0 40px;
          font-size:13px;
          color:var(--ink-light);
          pointer-events:none;
        }

        .melee-app .icon-btn.active {
          background:var(--pitch-tint);
          color:var(--pitch-dark);
          border-color:var(--pitch);
        }
      `}</style>

      {/* VOLET LATÉRAL */}

      {session && (
        <>
          <aside
            className={`app-sidebar ${
              sidebarOpen ? 'open' : ''
            }`}
          >
            <button
              className="sidebar-brand"
              onClick={() => goToTab('home')}
              aria-label="Retour à l'accueil"
            >
              <img
                src="/logo-club.png"
                alt="Logo US Baumoise Rugby"
              />
              <div>
                <div className="brand-name">MÊLÉE</div>
                <div className="brand-sub">
                  US Baumoise · L'Entente
                </div>
              </div>
            </button>

            <nav className="sidebar-nav">
              {visibleNav.map((item) => {
                if (!item.children) {
                  return (
                    <button
                      key={item.id}
                      className={`side-link ${
                        activeTab === item.id
                          ? 'active'
                          : ''
                      }`}
                      onClick={() =>
                        goToTab(item.id)
                      }
                    >
                      <item.icon size={17} />
                      {item.label}
                      {item.stub && (
                        <span className="stub-dot" />
                      )}
                    </button>
                  );
                }

                const isActiveGroup =
                  item.children.some(
                    (child) =>
                      child.id === activeTab
                  );

                const isOpen =
                  isActiveGroup ||
                  openNavGroups.includes(item.id);

                return (
                  <div key={item.id}>
                    <button
                      className={`side-link ${
                        isActiveGroup
                          ? 'group-active'
                          : ''
                      }`}
                      aria-expanded={isOpen}
                      onClick={() =>
                        setOpenNavGroups((g) =>
                          g.includes(item.id)
                            ? g.filter(
                                (x) => x !== item.id
                              )
                            : [...g, item.id]
                        )
                      }
                    >
                      <item.icon size={17} />
                      {item.label}
                      <ChevronRight
                        size={15}
                        className={`chev ${
                          isOpen ? 'open' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="side-sub">
                        {item.children.map(
                          (child) => (
                            <button
                              key={child.id}
                              className={`side-link ${
                                activeTab ===
                                child.id
                                  ? 'active'
                                  : ''
                              }`}
                              onClick={() =>
                                goToTab(child.id)
                              }
                            >
                              {child.label}
                              {child.stub && (
                                <span className="stub-dot" />
                              )}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {session.role === 'admin' && (
                <>
                  <div className="sidebar-section">
                    Gestion
                  </div>
                  <button
                    className={`side-link ${
                      activeTab === 'admin'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() =>
                      goToTab('admin')
                    }
                  >
                    <Shield size={17} />
                    Administration
                  </button>
                </>
              )}
            </nav>

            <div
              className="sidebar-foot"
              style={{ position: 'relative' }}
            >
              {showUserMenu && (
                <div className="user-menu">
                  <button
                    className="side-link"
                    onClick={handleLogout}
                  >
                    <LogOut size={15} />
                    Se déconnecter
                  </button>
                </div>
              )}

              <button
                className="user-card"
                onClick={() =>
                  setShowUserMenu((v) => !v)
                }
                aria-expanded={showUserMenu}
              >
                <span className="avatar">
                  {initialsOf(session.displayName)}
                </span>
                <span
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {session.displayName}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      color: 'var(--ink-light)',
                    }}
                  >
                    {session.role === 'admin'
                      ? 'Administrateur'
                      : ROLE_LABELS[session.role] ||
                        'Membre'}
                  </span>
                </span>
              </button>
            </div>
          </aside>

          <div
            className={`sidebar-backdrop ${
              sidebarOpen ? 'open' : ''
            }`}
            onClick={() => setSidebarOpen(false)}
          />
        </>
      )}

      <div className={session ? 'app-body' : ''}>
        {session && (
          <header className="app-topbar">
            <div className="topbar-title">
              <button
                className="menu-btn"
                aria-label="Ouvrir le menu"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={18} />
              </button>

              <button
                className="topbar-logo"
                onClick={() => goToTab('home')}
                aria-label="Accueil"
              >
                <img
                  src="/logo-club.png"
                  alt=""
                />
                <span className="brand-name" style={{ fontSize: 20 }}>
                  MÊLÉE
                </span>
              </button>

              <span className="crumb">
                Mêlée
                {currentNavLabel.group && (
                  <> · {currentNavLabel.group}</>
                )}{' '}
                · <strong>{currentNavLabel.label}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                className="header-icon-btn"
                aria-label="Actualiser les données"
                title="Actualiser"
                onClick={async () => {
                  setSyncing(true);
                  await loadData();
                  setSyncing(false);
                }}
              >
                <RefreshCw
                  size={15}
                  className={
                    syncing ? 'animate-spin' : ''
                  }
                />
              </button>
            </div>
          </header>
        )}

      <main className={session ? 'app-main' : 'auth-main'}>
        {!dataLoaded ? (
          <div
            className="flex items-center justify-center"
            style={{
              padding:'120px 0',
              color:'var(--pitch)',
            }}
          >
            <Loader2
              size={30}
              className="animate-spin"
            />
          </div>
        ) : !session ? (
          <div className="auth-screen">
            <div className="auth-card">
              <div className="auth-brand">
                <img
                  src="/logo-club.png"
                  alt="Logo US Baumoise Rugby"
                />
                <div>
                  <div
                    className="brand-name"
                    style={{ fontSize: 40 }}
                  >
                    MÊLÉE
                  </div>
                  <div className="brand-sub">
                    US Baumoise Rugby · L'Entente
                  </div>
                </div>
              </div>

              {needsBootstrap ? (
                <BootstrapAdminForm
                  onCreate={
                    handleBootstrapCreate
                  }
                  busy={authBusy}
                />
              ) : (
                <LoginForm
                  onLogin={handleLogin}
                  busy={authBusy}
                  error={authError}
                />
              )}
            </div>
          </div>
        ) : (
          <>
            {/* ACCUEIL */}

            {activeTab === 'home' && (
              <div>
                <div className="home-hero">
                  <div>
                    <div className="eyebrow">
                      {capitalizeFirst(todayLabelFR)}
                    </div>
                    <h1 className="font-display">
                      Bonjour {session.displayName}
                    </h1>
                  </div>

                  <button
                    className="btn-primary"
                    onClick={() => {
                      goToTab('projects');
                      setEditingProject(null);
                      setShowProjectForm(true);
                    }}
                  >
                    <Plus size={16} />
                    Nouveau projet
                  </button>
                </div>

                <div className="home-stats">
                  <StatCard
                    icon={FolderKanban}
                    label="Projets en cours"
                    value={activeProjectsCount}
                  />

                  <StatCard
                    icon={Clock}
                    label="Tâches à faire"
                    value={todoTasksCount}
                  />

                  <StatCard
                    icon={AlertOctagon}
                    label="En retard"
                    value={overdueTasksCount}
                    danger
                  />

                  <button
                    className="stat-card highlight"
                    onClick={() => goToTab('planning')}
                  >
                    <div
                      className="text-xs font-bold uppercase"
                      style={{ letterSpacing: '0.14em' }}
                    >
                      Prochain rendez-vous
                    </div>
                    {nextEvent ? (
                      <>
                        <p
                          className="score mt-2"
                          style={{ fontSize: 24 }}
                        >
                          {formatAgendaDay(nextEvent.date)}
                          {nextEvent.time
                            ? ` · ${nextEvent.time.slice(0, 5)}`
                            : ''}
                        </p>
                        <p
                          className="text-sm mt-1"
                          style={{
                            fontWeight: 500,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {nextEvent.title}
                        </p>
                      </>
                    ) : (
                      <p
                        className="text-sm mt-2"
                        style={{ fontWeight: 500 }}
                      >
                        Rien de prévu pour l'instant.
                      </p>
                    )}
                  </button>
                </div>

                <div className="home-grid">
                  <section className="panel">
                    <div className="panel-head">
                      <h2 className="font-display">
                        Les 7 prochains jours
                      </h2>
                      <button
                        className="link-btn"
                        onClick={() =>
                          goToTab('planning')
                        }
                      >
                        Voir le planning
                      </button>
                    </div>

                    {weekAgenda.length === 0 ? (
                      <p
                        className="text-sm"
                        style={{
                          color: 'var(--ink-light)',
                          padding: '12px 0',
                        }}
                      >
                        Aucun événement ni échéance
                        cette semaine.
                      </p>
                    ) : (
                      weekAgenda.map((item) => {
                        const d = new Date(
                          item.date + 'T00:00:00'
                        );
                        return (
                          <div
                            key={item.key}
                            className="agenda-row"
                          >
                            <div className="agenda-date">
                              <b>{d.getDate()}</b>
                              <span>
                                {DAYS_FR[(d.getDay() + 6) % 7]}
                              </span>
                            </div>
                            <div
                              className="agenda-bar"
                              style={{
                                background: item.late
                                  ? 'var(--red)'
                                  : item.kind === 'event'
                                  ? 'var(--pitch)'
                                  : '#6E6C66',
                              }}
                            />
                            <div
                              style={{
                                flex: 1,
                                minWidth: 0,
                              }}
                            >
                              <p className="text-sm font-semibold">
                                {item.title}
                              </p>
                              <p
                                className="text-xs"
                                style={{
                                  color: 'var(--ink-light)',
                                  marginTop: 2,
                                }}
                              >
                                {item.subtitle}
                              </p>
                            </div>
                            <span
                              className="pill"
                              style={{
                                background: item.late
                                  ? 'var(--red-tint)'
                                  : item.kind === 'event'
                                  ? 'var(--pitch-tint)'
                                  : 'var(--chalk)',
                                color: item.late
                                  ? 'var(--red)'
                                  : item.kind === 'event'
                                  ? 'var(--pitch)'
                                  : 'var(--ink-light)',
                              }}
                            >
                              {item.late
                                ? 'En retard'
                                : item.kind === 'event'
                                ? 'Événement'
                                : 'Tâche'}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </section>

                  <section className="panel">
                    <div className="panel-head">
                      <h2 className="font-display">
                        Projets en cours
                      </h2>
                      <button
                        className="link-btn"
                        onClick={() =>
                          goToTab('projects')
                        }
                      >
                        Tous les projets
                      </button>
                    </div>

                    {projectProgress.length === 0 ? (
                      <p
                        className="text-sm"
                        style={{
                          color: 'var(--ink-light)',
                          padding: '12px 0',
                        }}
                      >
                        Aucun projet en cours.
                      </p>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 18,
                          marginTop: 10,
                        }}
                      >
                        {projectProgress.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => {
                              goToTab('projects');
                              setSelectedProjectId(p.id);
                            }}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 8,
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              color: 'inherit',
                              textAlign: 'left',
                              cursor: 'pointer',
                              fontFamily: 'inherit',
                            }}
                          >
                            <span
                              style={{
                                display: 'flex',
                                justifyContent:
                                  'space-between',
                                gap: 12,
                                fontSize: 14,
                              }}
                            >
                              <span
                                style={{
                                  fontWeight: 600,
                                }}
                              >
                                {p.name}
                              </span>
                              <span
                                style={{
                                  color: 'var(--ink-light)',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {p.total === 0
                                  ? 'Aucune tâche'
                                  : `${p.done}/${p.total} · ${p.pct} %`}
                              </span>
                            </span>
                            <span
                              className="progress"
                              style={{ display: 'block' }}
                            >
                              <span
                                style={{
                                  display: 'block',
                                  width: `${p.pct}%`,
                                  height: '100%',
                                  background: 'var(--pitch)',
                                  borderRadius: 3,
                                }}
                              />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                <div className="quick-grid">
                  {[
                    { id: 'planning', label: 'Planning', icon: CalendarDays },
                    { id: 'docs', label: 'Documents', icon: FileText },
                    { id: 'finance', label: 'Finance', icon: Wallet },
                    { id: 'minibus', label: "Gestion de l'entente", icon: Bus },
                  ].map((q) => (
                    <button
                      key={q.id}
                      className="quick-tile"
                      onClick={() => goToTab(q.id)}
                    >
                      <span className="qi">
                        <q.icon size={18} />
                      </span>
                      <span style={{ flex: 1 }}>
                        {q.label}
                      </span>
                      <ArrowRight
                        size={16}
                        style={{ color: 'var(--ink-light)' }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* PROJETS */}

            {activeTab === 'projects' &&
              !selectedProject && (
                <div>
                  <div className="flex items-center justify-between">
                    <h1 className="font-display text-2xl">
                      Projets
                    </h1>

                    <button
                      className="btn-primary"
                      onClick={() => {
                        setEditingProject(
                          null
                        );
                        setShowProjectForm(
                          true
                        );
                      }}
                    >
                      <Plus size={15} />
                      Nouveau projet
                    </button>
                  </div>

                  <div className="pitch-divider" />

                  {projects.length === 0 ? (
                    <p
                      className="text-sm"
                      style={{
                        color:
                          'var(--ink-light)',
                      }}
                    >
                      Aucun projet pour
                      l'instant.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {projects.map(
                        (project) => (
                          <ProjectCard
                            key={project.id}
                            project={
                              project
                            }
                            tasks={tasks}
                            getMemberColor={
                              getMemberColor
                            }
                            onClick={() =>
                              setSelectedProjectId(
                                project.id
                              )
                            }
                          />
                        )
                      )}
                    </div>
                  )}
                </div>
              )}

            {/* PROJET */}

            {activeTab === 'projects' &&
              selectedProject && (
                <div>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      setSelectedProjectId(
                        null
                      )
                    }
                  >
                    <ChevronLeft
                      size={14}
                    />
                    Projets
                  </button>

                  <div className="flex items-start justify-between mt-4">
                    <div>
                      <h1 className="font-display text-2xl">
                        {selectedProject.name}
                      </h1>

                      <StatusPill
                        status={
                          selectedProject.status
                        }
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        className="icon-btn"
                        onClick={() => {
                          setEditingProject(
                            selectedProject
                          );
                          setShowProjectForm(
                            true
                          );
                        }}
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        className="icon-btn"
                        onClick={() =>
                          setConfirmState({
                            message:
                              `Supprimer "${selectedProject.name}" ?`,
                            onConfirm:
                              async () => {
                                await deleteProject(
                                  selectedProject.id
                                );

                                setConfirmState(
                                  null
                                );
                              },
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <h2 className="font-display text-lg mt-4">
                    Workflow
                  </h2>

                  <div className="workflow-board-tabs">
                    {projectWorkflowBoards.map(
                      (board) => (
                        <div
                          key={board.id}
                          className={`workflow-board-tab ${
                            selectedBoard?.id ===
                            board.id
                              ? 'active'
                              : ''
                          }`}
                        >
                          <button
                            className="workflow-board-tab-label"
                            onClick={() =>
                              setSelectedBoardId(
                                board.id
                              )
                            }
                          >
                            {board.name}
                          </button>

                          {selectedBoard?.id ===
                            board.id && (
                            <>
                              <button
                                className="workflow-board-tab-icon"
                                title="Renommer"
                                onClick={() =>
                                  setShowWorkflowBoardForm(
                                    board
                                  )
                                }
                              >
                                <Pencil size={11} />
                              </button>

                              <button
                                className="workflow-board-tab-icon"
                                title="Supprimer"
                                onClick={() =>
                                  setConfirmState({
                                    message: `Supprimer le workflow "${board.name}" ? Les bulles et flèches qu'il contient seront perdues.`,
                                    onConfirm:
                                      async () => {
                                        await deleteWorkflowBoard(
                                          board.id
                                        );

                                        setConfirmState(
                                          null
                                        );
                                      },
                                  })
                                }
                              >
                                <Trash2 size={11} />
                              </button>
                            </>
                          )}
                        </div>
                      )
                    )}

                    <button
                      className="workflow-board-tab-add"
                      title="Nouveau workflow"
                      onClick={() =>
                        setShowWorkflowBoardForm(
                          'new'
                        )
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  {projectWorkflowBoards.length ===
                  0 ? (
                    <div className="workflow-empty-block">
                      <p
                        className="text-sm"
                        style={{
                          color: 'var(--ink-light)',
                        }}
                      >
                        Aucun workflow pour ce projet.
                      </p>

                      <button
                        className="btn-secondary mt-2"
                        onClick={() =>
                          setShowWorkflowBoardForm(
                            'new'
                          )
                        }
                      >
                        <Plus size={13} />
                        Créer un workflow
                      </button>
                    </div>
                  ) : (
                    <WorkflowCanvas
                      key={selectedBoard.id}
                      nodes={boardWorkflowNodes}
                      edges={boardWorkflowEdges}
                      tasksById={tasksById}
                      getMemberColor={
                        getMemberColor
                      }
                      onMoveNode={
                        moveWorkflowNode
                      }
                      onAddEdge={(
                        sourceId,
                        targetId
                      ) =>
                        addWorkflowEdge(
                          sourceId,
                          targetId,
                          selectedBoard.id
                        )
                      }
                      onDeleteEdge={
                        deleteWorkflowEdge
                      }
                      onRemoveNode={
                        removeWorkflowNode
                      }
                      onUpdateNoteContent={
                        updateWorkflowNoteContent
                      }
                      onAddNote={() =>
                        addWorkflowNote(
                          selectedBoard.id,
                          selectedProject.id
                        )
                      }
                    />
                  )}

                  {selectedProject.description && (
                    <p className="text-sm mt-3">
                      {
                        selectedProject.description
                      }
                    </p>
                  )}

                  {selectedProject.assignees &&
                    selectedProject.assignees.length >
                      0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {selectedProject.assignees.map(
                          (name) => (
                            <span
                              key={name}
                              className="pill"
                              style={{
                                background:
                                  'var(--chalk)',
                                color: 'var(--ink)',
                              }}
                            >
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  background:
                                    getMemberColor(
                                      name
                                    ),
                                  display:
                                    'inline-block',
                                }}
                              />
                              {name}
                            </span>
                          )
                        )}
                      </div>
                    )}

                  <div className="pitch-divider" />

                  <h2 className="font-display text-lg">
                    Tâches (
                    {
                      selectedProjectTasks.filter(
                        (t) =>
                          t.status ===
                          'termine'
                      ).length
                    }{' '}
                    /{' '}
                    {
                      selectedProjectTasks.length
                    }
                    )
                  </h2>

                  {selectedProjectTasks.map(
                    (task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        getMemberColor={
                          getMemberColor
                        }
                        onToggleStatus={
                          toggleTaskStatus
                        }
                        onDelete={
                          deleteTask
                        }
                        onEdit={
                          setEditingTask
                        }
                        onToggleCanvas={(t) =>
                          setTaskCanvasPicker(t)
                        }
                        isOnCanvas={projectWorkflowNodes.some(
                          (n) =>
                            n.taskId === task.id
                        )}
                      />
                    )
                  )}

                  <TaskQuickAddForm
                    defaultAssignee={
                      session.displayName
                    }
                    users={users}
                    onAdd={(data) =>
                      addTask(
                        selectedProject.id,
                        data
                      )
                    }
                  />

                  <div
                    className="flex items-center justify-between mt-6"
                  >
                    <h2 className="font-display text-lg">
                      Documents
                    </h2>

                    <button
                      className="btn-secondary"
                      onClick={() =>
                        setShowDocumentUpload({
                          projectId:
                            selectedProject.id,
                        })
                      }
                    >
                      <Upload size={13} />
                      Ajouter
                    </button>
                  </div>

                  {documents.filter(
                    (d) =>
                      d.projectId ===
                      selectedProject.id
                  ).length === 0 ? (
                    <p
                      className="text-sm mt-2"
                      style={{
                        color: 'var(--ink-light)',
                      }}
                    >
                      Aucun document lié à ce
                      projet.
                    </p>
                  ) : (
                    documents
                      .filter(
                        (d) =>
                          d.projectId ===
                          selectedProject.id
                      )
                      .map((doc) => (
                        <DocumentRow
                          key={doc.id}
                          doc={doc}
                          folders={docFolders}
                          projects={projects}
                          getDocumentUrl={
                            getDocumentUrl
                          }
                          onReclassify={
                            setReclassifyDoc
                          }
                          onDelete={(d) =>
                            setConfirmState({
                              message: `Supprimer "${d.name}" ?`,
                              onConfirm:
                                async () => {
                                  await deleteDocument(
                                    d
                                  );

                                  setConfirmState(
                                    null
                                  );
                                },
                            })
                          }
                          compact
                        />
                      ))
                  )}

                  <div className="flex items-center justify-between mt-6">
                    <h2 className="font-display text-lg">
                      Finances
                    </h2>

                    <button
                      className="btn-secondary"
                      onClick={() =>
                        setShowTransactionForm({
                          projectId:
                            selectedProject.id,
                        })
                      }
                    >
                      <Plus size={13} />
                      Mouvement
                    </button>
                  </div>

                  {(() => {
                    const projectTransactions =
                      transactions.filter(
                        (t) =>
                          t.projectId ===
                          selectedProject.id
                      );

                    const totals = financeTotals(
                      projectTransactions
                    );

                    if (
                      projectTransactions.length ===
                      0
                    ) {
                      return (
                        <p
                          className="text-sm mt-2"
                          style={{
                            color:
                              'var(--ink-light)',
                          }}
                        >
                          Aucun mouvement pour ce
                          projet.
                        </p>
                      );
                    }

                    return (
                      <>
                        <div
                          className="flex items-center gap-4 mt-2"
                          style={{
                            alignItems: 'center',
                          }}
                        >
                          <DonutChart
                            totalIn={
                              totals.totalIn
                            }
                            totalOut={
                              totals.totalOut
                            }
                            size={110}
                          />

                          <div
                            style={{
                              display: 'flex',
                              flexDirection:
                                'column',
                              gap: 4,
                            }}
                          >
                            <span
                              className="text-xs"
                              style={{
                                color: '#2D6A4F',
                              }}
                            >
                              Rentrées :{' '}
                              {formatCurrency(
                                totals.totalIn
                              )}
                            </span>

                            <span
                              className="text-xs"
                              style={{
                                color:
                                  'var(--red)',
                              }}
                            >
                              Dépenses :{' '}
                              {formatCurrency(
                                totals.totalOut
                              )}
                            </span>
                          </div>
                        </div>

                        {projectTransactions
                          .slice(0, 4)
                          .map((transaction) => (
                            <TransactionRow
                              key={transaction.id}
                              transaction={
                                transaction
                              }
                              projects={projects}
                              tasks={tasks}
                              documents={
                                documents
                              }
                              getDocumentUrl={
                                getDocumentUrl
                              }
                              onEdit={(t) =>
                                setShowTransactionForm(
                                  { existing: t }
                                )
                              }
                              onDelete={(t) =>
                                setConfirmState({
                                  message:
                                    'Supprimer ce mouvement ?',
                                  onConfirm:
                                    async () => {
                                      await deleteTransaction(
                                        t.id
                                      );

                                      setConfirmState(
                                        null
                                      );
                                    },
                                })
                              }
                            />
                          ))}
                      </>
                    );
                  })()}
                </div>
              )}

            {/* PLANNING */}

            {activeTab === 'planning' && (
              <div>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h1 className="font-display text-2xl">
                    Planning
                  </h1>

                  <div className="flex gap-1 flex-wrap">
                    <button
                      className="btn-secondary"
                      onClick={() =>
                        setPlanningView(
                          'calendar'
                        )
                      }
                    >
                      <Calendar size={14} />
                      Calendrier
                    </button>

                    <button
                      className="btn-secondary"
                      onClick={() =>
                        setPlanningView(
                          'semaine'
                        )
                      }
                    >
                      <CalendarDays size={14} />
                      Semaine
                    </button>

                    <button
                      className="btn-secondary"
                      onClick={() =>
                        setPlanningView(
                          'liste'
                        )
                      }
                    >
                      <List size={14} />
                      Liste
                    </button>

                    <button
                      className="btn-primary"
                      onClick={() => {
                        setEventFormDate(
                          selectedDay ||
                            todayISO()
                        );
                        setShowEventForm(
                          true
                        );
                      }}
                    >
                      <Plus size={14} />
                      Événement
                    </button>
                  </div>
                </div>

                <div className="pitch-divider" />

                <MemberLegend
                  users={users}
                  getMemberColor={getMemberColor}
                  filterMember={filterMember}
                  onSelect={setFilterMember}
                />

                {planningView ===
                'calendar' ? (
                  <>
                    <CalendarView
                      monthDate={
                        calendarMonth
                      }
                      tasksByDate={
                        visibleTasksByDate
                      }
                      eventsByDate={
                        visibleEventsByDate
                      }
                      schoolsByDate={
                        schoolSessionsByDate
                      }
                      getProjectColor={
                        getProjectColor
                      }
                      getMemberColor={
                        getMemberColor
                      }
                      getSchoolColor={
                        getSchoolColor
                      }
                      selectedDay={
                        selectedDay
                      }
                      onSelectDay={
                        setSelectedDay
                      }
                      onPrevMonth={() =>
                        setCalendarMonth(
                          new Date(
                            calendarMonth.getFullYear(),
                            calendarMonth.getMonth() -
                              1,
                            1
                          )
                        )
                      }
                      onNextMonth={() =>
                        setCalendarMonth(
                          new Date(
                            calendarMonth.getFullYear(),
                            calendarMonth.getMonth() +
                              1,
                            1
                          )
                        )
                      }
                    />

                    {selectedDay && (
                      <div className="mt-5">
                        {(() => {
                          const dayOff =
                            getDayOffInfo(
                              selectedDay
                            );

                          if (!dayOff) return null;

                          return (
                            <p
                              className="text-sm font-semibold mb-3"
                              style={{
                                color: 'var(--red)',
                                background:
                                  dayOff.type ===
                                  'ferie'
                                    ? 'rgba(178,58,48,0.15)'
                                    : 'rgba(178,58,48,0.08)',
                                borderRadius: 8,
                                padding: '6px 10px',
                              }}
                            >
                              {dayOff.type === 'ferie'
                                ? 'Jour férié'
                                : 'Pas école'}{' '}
                              · {dayOff.label}
                            </p>
                          );
                        })()}

                        <h3 className="font-display">
                          Tâches du{' '}
                          {formatDateFR(
                            selectedDay
                          )}
                        </h3>

                        {(visibleTasksByDate[
                          selectedDay
                        ] || []).map(
                          (task) => (
                            <TaskRow
                              key={task.id}
                              task={task}
                              getMemberColor={
                                getMemberColor
                              }
                              onToggleStatus={
                                toggleTaskStatus
                              }
                              onDelete={
                                deleteTask
                              }
                              onEdit={
                                setEditingTask
                              }
                            />
                          )
                        )}

                        <div className="flex items-center justify-between mt-4">
                          <h3 className="font-display">
                            Événements du{' '}
                            {formatDateFR(
                              selectedDay
                            )}
                          </h3>

                          <button
                            className="btn-secondary"
                            onClick={() => {
                              setEventFormDate(
                                selectedDay
                              );
                              setShowEventForm(
                                true
                              );
                            }}
                          >
                            <Plus size={13} />
                            Ajouter
                          </button>
                        </div>

                        {(visibleEventsByDate[
                          selectedDay
                        ] || []).length ===
                        0 ? (
                          <p
                            className="text-sm mt-2"
                            style={{
                              color:
                                'var(--ink-light)',
                            }}
                          >
                            Aucun événement.
                          </p>
                        ) : (
                          (visibleEventsByDate[
                            selectedDay
                          ] || []).map(
                            (event) => (
                              <div
                                key={event.id}
                                className="flex items-center gap-3 py-2"
                                style={{
                                  borderBottom:
                                    '1px solid var(--line)',
                                }}
                              >
                                <span
                                  className="dot"
                                  style={{
                                    background:
                                      getMemberColor(
                                        event.assignee
                                      ),
                                  }}
                                />

                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">
                                    {event.time && (
                                      <span
                                        style={{
                                          color:
                                            'var(--ink-light)',
                                        }}
                                      >
                                        {
                                          event.time
                                        }{' '}
                                      </span>
                                    )}
                                    {event.title}
                                  </p>

                                  <p
                                    className="text-xs"
                                    style={{
                                      color:
                                        'var(--ink-light)',
                                    }}
                                  >
                                    {event.assignee}
                                  </p>
                                </div>

                                <button
                                  className="icon-btn"
                                  onClick={() =>
                                    deleteEvent(
                                      event.id
                                    )
                                  }
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )
                          )
                        )}

                        {(schoolSessionsByDate[
                          selectedDay
                        ] || []).length > 0 && (
                          <>
                            <h3 className="font-display mt-4">
                              Séances scolaires du{' '}
                              {formatDateFR(
                                selectedDay
                              )}
                            </h3>

                            {schoolSessionsByDate[
                              selectedDay
                            ].map((s) => (
                              <div
                                key={s.id}
                                className="flex items-center gap-3 py-2"
                                style={{
                                  borderBottom:
                                    '1px solid var(--line)',
                                  cursor: 'pointer',
                                }}
                                onClick={() => {
                                  setActiveTab(
                                    'cycles'
                                  );
                                  setSelectedSchoolId(
                                    s.schoolId
                                  );
                                  setSelectedClassId(
                                    s.classId
                                  );
                                  setSelectedSessionId(
                                    s.id
                                  );
                                }}
                              >
                                <span
                                  style={{
                                    width: 8,
                                    height: 8,
                                    transform:
                                      'rotate(45deg)',
                                    background:
                                      getSchoolColor(
                                        s.schoolId
                                      ),
                                    display:
                                      'inline-block',
                                    flexShrink: 0,
                                  }}
                                />

                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">
                                    {s.time && (
                                      <span
                                        style={{
                                          color:
                                            'var(--ink-light)',
                                        }}
                                      >
                                        {s.time}{' '}
                                      </span>
                                    )}
                                    {s.schoolName}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                  </>
                ) : planningView === 'semaine' ? (
                  <WeekView
                    weekAnchor={weekAnchor}
                    tasksByDate={visibleTasksByDate}
                    eventsByDate={visibleEventsByDate}
                    schoolsByDate={
                      schoolSessionsByDate
                    }
                    getProjectColor={
                      getProjectColor
                    }
                    getMemberColor={
                      getMemberColor
                    }
                    getSchoolColor={
                      getSchoolColor
                    }
                    onPrevWeek={() =>
                      setWeekAnchor(
                        new Date(
                          weekAnchor.getFullYear(),
                          weekAnchor.getMonth(),
                          weekAnchor.getDate() - 7
                        )
                      )
                    }
                    onNextWeek={() =>
                      setWeekAnchor(
                        new Date(
                          weekAnchor.getFullYear(),
                          weekAnchor.getMonth(),
                          weekAnchor.getDate() + 7
                        )
                      )
                    }
                    onAddEventDay={(iso) => {
                      setEventFormDate(iso);
                      setShowEventForm(true);
                    }}
                    onDeleteEvent={deleteEvent}
                  />
                ) : (
                  <div>
                    {tasks
                      .filter(
                        (t) =>
                          t.status !==
                            'termine' &&
                          t.dueDate &&
                          (!filterMember ||
                            (t.assignees &&
                              t.assignees.includes(
                                filterMember
                              )))
                      )
                      .sort((a, b) =>
                        a.dueDate.localeCompare(
                          b.dueDate
                        )
                      )
                      .map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          getMemberColor={
                            getMemberColor
                          }
                          onToggleStatus={
                            toggleTaskStatus
                          }
                          onDelete={
                            deleteTask
                          }
                          onEdit={
                            setEditingTask
                          }
                        />
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* CHAT */}

            {/* ADMINISTRATION */}

            {activeTab === 'admin' &&
              session.role === 'admin' && (
                <div>
                  <div className="flex items-center justify-between">
                    <h1 className="font-display text-2xl">
                      Administration
                    </h1>

                    <button
                      className="btn-primary"
                      onClick={() =>
                        setShowUserForm(
                          true
                        )
                      }
                    >
                      <UserPlus size={15} />
                      Nouveau membre
                    </button>
                  </div>

                  <div className="pitch-divider" />

                  {users.map((user) => {
                    const isLastAdmin =
                      user.role ===
                        'admin' &&
                      users.filter(
                        (u) =>
                          u.role ===
                          'admin'
                      ).length === 1;

                    const isSelf =
                      user.username ===
                      session.username;

                    return (
                      <div
                        key={
                          user.username
                        }
                        className="flex items-center justify-between py-3 gap-3"
                        style={{
                          borderBottom:
                            '1px solid var(--line)',
                        }}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">
                            {
                              user.displayName
                            }
                          </p>

                          <p
                            className="text-xs"
                            style={{
                              color:
                                'var(--ink-light)',
                            }}
                          >
                            @
                            {
                              user.username
                            }
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={
                              user.role
                            }
                            disabled={
                              isLastAdmin
                            }
                            onChange={(
                              e
                            ) =>
                              updateUserRole(
                                user.username,
                                e.target
                                  .value
                              )
                            }
                            style={{
                              width: 'auto',
                            }}
                          >
                            <option value="membre">
                              Membre
                            </option>

                            <option value="educateur">
                              Éducateur
                            </option>

                            <option value="admin">
                              Admin
                            </option>
                          </select>

                          {user.role ===
                            'educateur' && (
                            <button
                              className="icon-btn"
                              title="Droits de l'éducateur"
                              onClick={() =>
                                setPermissionsUser(
                                  user
                                )
                              }
                            >
                              <ShieldCheck
                                size={14}
                              />
                            </button>
                          )}

                          <button
                            className="icon-btn"
                            title="Réinitialiser le mot de passe"
                            onClick={() =>
                              setResetPasswordUser(
                                user
                              )
                            }
                          >
                            <KeyRound size={14} />
                          </button>

                          <button
                            className="icon-btn"
                            title="Supprimer le membre"
                            disabled={
                              isSelf ||
                              isLastAdmin
                            }
                            onClick={() =>
                              setConfirmState({
                                message: `Supprimer "${user.displayName}" ?`,
                                onConfirm:
                                  async () => {
                                    await deleteUser(
                                      user.username
                                    );

                                    setConfirmState(
                                      null
                                    );
                                  },
                              })
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <h2 className="font-display text-lg mt-8">
                    Dernières connexions
                  </h2>

                  <div className="pitch-divider" />

                  {loginLog.length === 0 ? (
                    <p
                      className="text-sm"
                      style={{
                        color: 'var(--ink-light)',
                      }}
                    >
                      Aucune connexion enregistrée pour
                      l'instant.
                    </p>
                  ) : (
                    loginLog.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between py-2 gap-3"
                        style={{
                          borderBottom:
                            '1px solid var(--line)',
                        }}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">
                            {entry.display_name ||
                              entry.username ||
                              'Compte inconnu'}
                          </p>

                          <p
                            className="text-xs truncate"
                            style={{
                              color:
                                'var(--ink-light)',
                            }}
                          >
                            {describeDevice(
                              entry.user_agent
                            )}
                          </p>
                        </div>

                        <p
                          className="text-xs shrink-0"
                          style={{
                            color: 'var(--ink-light)',
                          }}
                        >
                          {new Date(
                            entry.at
                          ).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

            {/* GESTION PLANNING */}

            {activeTab === 'gestion-planning' &&
              !selectedPlanningWeekGroup && (
                <div>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h1 className="font-display text-2xl">
                      Gestion planning
                    </h1>

                    <div className="flex gap-2 flex-wrap">
                      {planningWeeks.some(
                        (w) =>
                          w.status === 'valide' &&
                          w.documentId
                      ) && (
                        <button
                          className="btn-secondary"
                          disabled={refreshingPlanningPdfs}
                          onClick={() =>
                            refreshPlanningPdfs(planningWeeks)
                          }
                        >
                          {refreshingPlanningPdfs ? (
                            <Loader2
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <RefreshCw size={15} />
                          )}
                          Mettre à jour les anciens PDF
                        </button>
                      )}

                      <button
                        className="btn-primary"
                        onClick={() =>
                          setShowPlanningWeekForm(true)
                        }
                      >
                        <Plus size={15} />
                        Nouvelle semaine
                      </button>
                    </div>
                  </div>

                  <div className="pitch-divider" />

                  {planningWeekGroups.length ===
                  0 ? (
                    <p
                      className="text-sm mt-2"
                      style={{
                        color: 'var(--ink-light)',
                      }}
                    >
                      Aucune semaine enregistrée
                      pour l'instant.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
                      {planningWeekGroups.map(
                        (group) => {
                          const validatedCount =
                            group.weeks.filter(
                              (w) =>
                                w.status === 'valide'
                            ).length;

                          return (
                            <div
                              key={group.key}
                              className="card"
                              onClick={() =>
                                setSelectedPlanningWeekGroupKey(
                                  group.key
                                )
                              }
                            >
                              <h3 className="font-display text-lg flex items-center gap-2">
                                <UserCog size={16} />
                                Semaine{' '}
                                {String(
                                  group.weekNumber
                                ).padStart(2, '0')}{' '}
                                de {group.year}
                              </h3>

                              <p
                                className="text-xs mt-1"
                                style={{
                                  color:
                                    'var(--ink-light)',
                                }}
                              >
                                {formatWeekRangeFR(
                                  group.monday
                                )}
                              </p>

                              <div className="flex items-center gap-2 mt-2 flex-wrap">
                                <span
                                  className="pill"
                                  style={{
                                    background:
                                      'var(--chalk)',
                                    color:
                                      'var(--ink-light)',
                                  }}
                                >
                                  {group.weeks.length}{' '}
                                  utilisateur
                                  {group.weeks
                                    .length > 1
                                    ? 's'
                                    : ''}
                                </span>

                                {validatedCount >
                                  0 && (
                                  <span
                                    className="pill"
                                    style={{
                                      background:
                                        'var(--pitch-tint)',
                                      color:
                                        'var(--pitch-dark)',
                                    }}
                                  >
                                    {
                                      validatedCount
                                    }{' '}
                                    validée
                                    {validatedCount >
                                    1
                                      ? 's'
                                      : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
              )}

            {activeTab === 'gestion-planning' &&
              selectedPlanningWeekGroup &&
              !selectedPlanningWeek && (
                <div>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      setSelectedPlanningWeekGroupKey(
                        null
                      )
                    }
                  >
                    <ChevronLeft size={14} />
                    Semaines
                  </button>

                  <div className="flex items-center justify-between flex-wrap gap-2 mt-3">
                    <div>
                      <h1 className="font-display text-2xl">
                        Semaine{' '}
                        {String(
                          selectedPlanningWeekGroup.weekNumber
                        ).padStart(2, '0')}{' '}
                        de{' '}
                        {
                          selectedPlanningWeekGroup.year
                        }
                      </h1>

                      <p
                        className="text-sm mt-1"
                        style={{
                          color: 'var(--ink-light)',
                        }}
                      >
                        {formatWeekRangeFR(
                          selectedPlanningWeekGroup.monday
                        )}
                      </p>
                    </div>

                    <button
                      className="btn-primary"
                      onClick={() =>
                        setShowPlanningWeekForm({
                          lockedWeek: {
                            week: selectedPlanningWeekGroup.weekNumber,
                            year: selectedPlanningWeekGroup.year,
                            dateIso: `${selectedPlanningWeekGroup.monday.getFullYear()}-${String(
                              selectedPlanningWeekGroup.monday.getMonth() +
                                1
                            ).padStart(
                              2,
                              '0'
                            )}-${String(
                              selectedPlanningWeekGroup.monday.getDate()
                            ).padStart(2, '0')}`,
                          },
                        })
                      }
                    >
                      <Plus size={15} />
                      Ajouter un utilisateur
                    </button>
                  </div>

                  <div className="pitch-divider" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
                    {selectedPlanningWeekGroup.weeks.map(
                      (week) => {
                        const weekEntries =
                          planningEntries.filter(
                            (e) =>
                              e.weekId === week.id
                          );

                        const totalMinutes =
                          weekEntries.reduce(
                            (sum, e) =>
                              sum +
                              entryDurationMinutes(
                                e
                              ),
                            0
                          );

                        return (
                          <div
                            key={week.id}
                            className="card"
                            onClick={() =>
                              setSelectedPlanningWeekId(
                                week.id
                              )
                            }
                          >
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-display text-lg flex items-center gap-2">
                                <User size={16} />
                                {
                                  week.userDisplayName
                                }
                              </h3>

                              <button
                                className="icon-btn"
                                title="Supprimer"
                                onClick={(e) => {
                                  e.stopPropagation();

                                  setConfirmState({
                                    message: `Supprimer la semaine ${String(
                                      week.weekNumber
                                    ).padStart(
                                      2,
                                      '0'
                                    )} de ${
                                      week.year
                                    } (${
                                      week.userDisplayName
                                    }) ?`,
                                    onConfirm:
                                      async () => {
                                        await deletePlanningWeek(
                                          week.id
                                        );

                                        setConfirmState(
                                          null
                                        );
                                      },
                                  });
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>

                            <div className="flex items-center gap-2 mt-2">
                              <span
                                className="pill"
                                style={{
                                  background:
                                    week.status ===
                                    'valide'
                                      ? 'var(--pitch-tint)'
                                      : 'var(--chalk)',
                                  color:
                                    week.status ===
                                    'valide'
                                      ? 'var(--pitch-dark)'
                                      : 'var(--ink-light)',
                                }}
                              >
                                {week.status ===
                                'valide'
                                  ? 'Validée'
                                  : 'Brouillon'}
                              </span>

                              <span
                                className="text-xs"
                                style={{
                                  color:
                                    'var(--ink-light)',
                                }}
                              >
                                {formatMinutes(
                                  totalMinutes
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

            {activeTab === 'gestion-planning' &&
              selectedPlanningWeek && (
                <div>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      setSelectedPlanningWeekId(
                        null
                      )
                    }
                  >
                    <ChevronLeft size={14} />
                    Semaine{' '}
                    {String(
                      selectedPlanningWeek.weekNumber
                    ).padStart(2, '0')}
                  </button>

                  <div className="flex items-center justify-between flex-wrap gap-2 mt-3">
                    <div>
                      <h1 className="font-display text-2xl">
                        Semaine{' '}
                        {String(
                          selectedPlanningWeek.weekNumber
                        ).padStart(2, '0')}{' '}
                        de{' '}
                        {
                          selectedPlanningWeek.year
                        }
                      </h1>

                      <p
                        className="text-sm mt-1"
                        style={{
                          color: 'var(--ink-light)',
                        }}
                      >
                        {
                          selectedPlanningWeek.userDisplayName
                        }{' '}
                        ·{' '}
                        {selectedPlanningWeekMonday &&
                          formatWeekRangeFR(
                            selectedPlanningWeekMonday
                          )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className="pill"
                        style={{
                          background:
                            selectedPlanningWeek.status ===
                            'valide'
                              ? 'var(--pitch-tint)'
                              : 'var(--chalk)',
                          color:
                            selectedPlanningWeek.status ===
                            'valide'
                              ? 'var(--pitch-dark)'
                              : 'var(--ink-light)',
                        }}
                      >
                        {selectedPlanningWeek.status ===
                        'valide'
                          ? 'Validée'
                          : 'Brouillon'}
                      </span>

                      <button
                        className="icon-btn"
                        title="Supprimer"
                        onClick={() =>
                          setConfirmState({
                            message:
                              'Supprimer cette semaine ?',
                            onConfirm: async () => {
                              await deletePlanningWeek(
                                selectedPlanningWeek.id
                              );

                              setConfirmState(
                                null
                              );
                            },
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="pitch-divider" />

                  {selectedPlanningWeekDays.map(
                    (day) => {
                      const dayEntries =
                        selectedPlanningWeekEntries.filter(
                          (e) =>
                            e.dayIndex ===
                            day.dayIndex
                        );

                      const dayTotal =
                        dayEntries.reduce(
                          (sum, e) =>
                            sum +
                            entryDurationMinutes(
                              e
                            ),
                          0
                        );

                      return (
                        <div
                          key={day.dayIndex}
                          className="mt-3"
                          style={{
                            borderBottom:
                              '1px solid var(--line)',
                            paddingBottom: 12,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-display text-base">
                              {
                                DAY_LABELS_FULL[
                                  day.dayIndex
                                ]
                              }{' '}
                              {formatDateFR(
                                day.iso
                              )}
                            </h3>

                            <div className="flex items-center gap-2">
                              {dayTotal > 0 && (
                                <span
                                  className="text-xs"
                                  style={{
                                    color:
                                      'var(--ink-light)',
                                  }}
                                >
                                  {formatMinutes(
                                    dayTotal
                                  )}
                                </span>
                              )}

                              {selectedPlanningWeek.status !==
                                'valide' && (
                                <button
                                  className="icon-btn"
                                  title="Ajouter un horaire"
                                  onClick={() =>
                                    setShowPlanningEntryForm(
                                      {
                                        dayIndex:
                                          day.dayIndex,
                                        entry: null,
                                      }
                                    )
                                  }
                                >
                                  <Plus size={14} />
                                </button>
                              )}
                            </div>
                          </div>

                          {dayEntries.length ===
                          0 ? (
                            <p
                              className="text-xs mt-1"
                              style={{
                                color:
                                  'var(--ink-light)',
                              }}
                            >
                              Aucun horaire
                            </p>
                          ) : (
                            <div className="mt-1">
                              {dayEntries.map(
                                (entry) => (
                                  <div
                                    key={entry.id}
                                    className="flex items-center justify-between gap-2 py-1"
                                  >
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium">
                                        {
                                          entry.startTime
                                        }{' '}
                                        –{' '}
                                        {
                                          entry.endTime
                                        }
                                        <span
                                          className="text-xs"
                                          style={{
                                            color:
                                              'var(--ink-light)',
                                            marginLeft: 8,
                                          }}
                                        >
                                          {formatMinutes(
                                            entryDurationMinutes(
                                              entry
                                            )
                                          )}
                                        </span>
                                      </p>

                                      {entry.description && (
                                        <p
                                          className="text-xs"
                                          style={{
                                            color:
                                              'var(--ink-light)',
                                          }}
                                        >
                                          {
                                            entry.description
                                          }
                                        </p>
                                      )}
                                    </div>

                                    {selectedPlanningWeek.status !==
                                      'valide' && (
                                      <div className="flex items-center gap-1">
                                        <button
                                          className="icon-btn"
                                          onClick={() =>
                                            setShowPlanningEntryForm(
                                              {
                                                dayIndex:
                                                  day.dayIndex,
                                                entry,
                                              }
                                            )
                                          }
                                        >
                                          <Pencil
                                            size={13}
                                          />
                                        </button>

                                        <button
                                          className="icon-btn"
                                          onClick={() =>
                                            deletePlanningEntry(
                                              entry.id
                                            )
                                          }
                                        >
                                          <Trash2
                                            size={13}
                                          />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}

                  <div className="flex items-center justify-between flex-wrap gap-3 mt-4">
                    <p className="font-display text-lg">
                      Total semaine :{' '}
                      {formatMinutes(
                        selectedPlanningWeekTotalMinutes
                      )}
                    </p>

                    <div className="flex gap-2 flex-wrap">
                    {selectedPlanningWeek.status ===
                    'valide' ? (
                      planningValidatedDocument && (
                        <a
                          className="btn-secondary"
                          href={getDocumentUrl(
                            planningValidatedDocument
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <FileDown size={14} />
                          Voir le PDF
                        </a>
                      )
                    ) : null}

                    {selectedPlanningWeek.status ===
                      'valide' &&
                      planningValidatedDocument && (
                        <button
                          className="btn-secondary"
                          disabled={refreshingPlanningPdfs}
                          onClick={() =>
                            refreshPlanningPdfs([
                              selectedPlanningWeek,
                            ])
                          }
                        >
                          {refreshingPlanningPdfs ? (
                            <Loader2
                              size={14}
                              className="animate-spin"
                            />
                          ) : (
                            <RefreshCw size={14} />
                          )}
                          Mettre à jour le PDF
                        </button>
                      )}

                    {selectedPlanningWeek.status ===
                    'valide' ? null : (
                      <button
                        className="btn-primary"
                        disabled={
                          validatingPlanningWeek ||
                          selectedPlanningWeekEntries.length ===
                            0
                        }
                        onClick={() =>
                          validatePlanningWeek(
                            selectedPlanningWeek,
                            selectedPlanningWeekEntries,
                            selectedPlanningWeekMonday
                          )
                        }
                      >
                        {validatingPlanningWeek ? (
                          <Loader2
                            size={15}
                            className="animate-spin"
                          />
                        ) : (
                          <FileDown size={15} />
                        )}
                        Valider la semaine
                      </button>
                    )}
                    </div>
                  </div>
                </div>
              )}

            {/* DOCUMENTS */}

            {activeTab === 'docs' && (
              <div>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h1 className="font-display text-2xl">
                    Documents
                  </h1>

                  <button
                    className="btn-primary"
                    onClick={() =>
                      setShowDocumentUpload({})
                    }
                  >
                    <Upload size={14} />
                    Ajouter un document
                  </button>
                </div>

                <div className="pitch-divider" />

                <div className="flex gap-2 flex-wrap mb-3">
                  <div
                    style={{
                      position: 'relative',
                      flex: 1,
                      minWidth: 180,
                    }}
                  >
                    <Search
                      size={14}
                      style={{
                        position: 'absolute',
                        left: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--ink-light)',
                      }}
                    />

                    <input
                      style={{ paddingLeft: 32 }}
                      placeholder="Rechercher un document…"
                      value={docSearch}
                      onChange={(e) =>
                        setDocSearch(e.target.value)
                      }
                    />
                  </div>

                  <select
                    style={{ width: 'auto' }}
                    value={docSort}
                    onChange={(e) =>
                      setDocSort(e.target.value)
                    }
                  >
                    <option value="recent">
                      Plus récent
                    </option>
                    <option value="oldest">
                      Plus ancien
                    </option>
                    <option value="name_asc">
                      Nom A → Z
                    </option>
                    <option value="name_desc">
                      Nom Z → A
                    </option>
                  </select>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  <button
                    className="pill"
                    style={{
                      background:
                        docFolderFilter === 'all'
                          ? 'var(--pitch-dark)'
                          : 'var(--chalk)',
                      color:
                        docFolderFilter === 'all'
                          ? 'var(--white)'
                          : 'var(--ink)',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                    onClick={() =>
                      setDocFolderFilter('all')
                    }
                  >
                    Tous
                  </button>

                  <button
                    className="pill"
                    style={{
                      background:
                        docFolderFilter === 'none'
                          ? 'var(--pitch-dark)'
                          : 'var(--chalk)',
                      color:
                        docFolderFilter === 'none'
                          ? 'var(--white)'
                          : 'var(--ink)',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                    onClick={() =>
                      setDocFolderFilter('none')
                    }
                  >
                    Non classé
                  </button>

                  {docFolders.map((folder) => (
                    <span
                      key={folder.id}
                      className="pill"
                      style={{
                        background:
                          docFolderFilter ===
                          folder.id
                            ? 'var(--pitch-dark)'
                            : 'var(--chalk)',
                        color:
                          docFolderFilter ===
                          folder.id
                            ? 'var(--white)'
                            : 'var(--ink)',
                        cursor: 'pointer',
                      }}
                      onClick={() =>
                        setDocFolderFilter(
                          folder.id
                        )
                      }
                    >
                      <Folder size={10} />
                      {folder.name}

                      <X
                        size={10}
                        onClick={(e) => {
                          e.stopPropagation();

                          setConfirmState({
                            message: `Supprimer le dossier "${folder.name}" ? Les documents qu'il contient repasseront en "Non classé".`,
                            onConfirm:
                              async () => {
                                await deleteFolder(
                                  folder.id
                                );

                                setConfirmState(
                                  null
                                );
                              },
                          });
                        }}
                      />
                    </span>
                  ))}

                  <button
                    className="pill"
                    style={{
                      background: 'var(--white)',
                      color: 'var(--ink-light)',
                      border: '1px dashed var(--line)',
                      cursor: 'pointer',
                    }}
                    onClick={() =>
                      setShowFolderForm(true)
                    }
                  >
                    <FolderPlus size={11} />
                    Nouveau dossier
                  </button>
                </div>

                {visibleDocuments.length === 0 ? (
                  <p
                    className="text-sm"
                    style={{
                      color: 'var(--ink-light)',
                    }}
                  >
                    Aucun document.
                  </p>
                ) : (
                  <div>
                    {visibleDocuments.map((doc) => (
                      <DocumentRow
                        key={doc.id}
                        doc={doc}
                        folders={docFolders}
                        projects={projects}
                        getDocumentUrl={
                          getDocumentUrl
                        }
                        onReclassify={
                          setReclassifyDoc
                        }
                        onDelete={(d) =>
                          setConfirmState({
                            message: `Supprimer "${d.name}" ?`,
                            onConfirm:
                              async () => {
                                await deleteDocument(
                                  d
                                );

                                setConfirmState(
                                  null
                                );
                              },
                          })
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* EVALUATIONS */}

            {activeTab === 'evaluations' &&
              !selectedPlayer && (
                <EvaluationsListView
                  players={players}
                  evaluations={officialEvaluations}
                  pendingByPlayer={
                    session.role === 'educateur'
                      ? {}
                      : pendingOpinionsByPlayer
                  }
                  onSelectPlayer={setSelectedPlayerId}
                  onNewPlayer={
                    can('evaluations', 'create')
                      ? () => setShowPlayerForm(true)
                      : null
                  }
                />
              )}

            {activeTab === 'evaluations' &&
              selectedPlayer && (
                <PlayerEvaluationView
                  player={selectedPlayer}
                  evaluations={playerEvaluations}
                  viewingEvaluation={viewingEvaluation}
                  onBack={() =>
                    setSelectedPlayerId(null)
                  }
                  onEdit={() =>
                    setShowPlayerForm(selectedPlayer)
                  }
                  onNewEvaluation={() =>
                    setShowEvaluationForm(true)
                  }
                  onSelectEvaluation={
                    setViewingEvaluationId
                  }
                  onDeletePlayer={() =>
                    setConfirmState({
                      message: `Supprimer ${selectedPlayer.firstName} ${selectedPlayer.lastName} et toutes ses évaluations ?`,
                      onConfirm: async () => {
                        await deletePlayer(
                          selectedPlayer.id
                        );

                        setConfirmState(null);
                      },
                    })
                  }
                  onSavePriorities={
                    updateEvaluationPriorities
                  }
                  opinions={playerOpinions}
                  isReviewer={
                    session.role !== 'educateur'
                  }
                  canCreate={can('evaluations', 'create')}
                  canEdit={can('evaluations', 'edit')}
                  canDelete={can('evaluations', 'delete')}
                  onComposeGlobal={(chosen) =>
                    setComposeOpinions(chosen)
                  }
                  onDeleteOpinion={(id) =>
                    setConfirmState({
                      message: 'Supprimer cet avis ?',
                      onConfirm: async () => {
                        await deleteEvaluation(id);

                        setConfirmState(null);
                      },
                    })
                  }
                  onDeleteEvaluation={(id) =>
                    setConfirmState({
                      message:
                        'Supprimer cette évaluation ?',
                      onConfirm: async () => {
                        await deleteEvaluation(id);

                        setConfirmState(null);
                      },
                    })
                  }
                />
              )}

            {/* FINANCE */}

            {activeTab === 'finance' && (
              <div>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h1 className="font-display text-2xl">
                    Finance
                  </h1>

                  <button
                    className="btn-primary"
                    onClick={() =>
                      setShowTransactionForm({})
                    }
                  >
                    <Plus size={14} />
                    Mouvement
                  </button>
                </div>

                <div className="pitch-divider" />

                <div className="mb-4">
                  <label>Projet</label>
                  <select
                    style={{ width: 'auto' }}
                    value={financeProjectFilter}
                    onChange={(e) =>
                      setFinanceProjectFilter(
                        e.target.value
                      )
                    }
                  >
                    <option value="all">
                      Tous les projets
                    </option>

                    {projects.map((project) => (
                      <option
                        key={project.id}
                        value={project.id}
                      >
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  className="flex items-center gap-6 flex-wrap"
                  style={{ alignItems: 'center' }}
                >
                  <DonutChart
                    totalIn={
                      financeTotals(
                        visibleTransactions
                      ).totalIn
                    }
                    totalOut={
                      financeTotals(
                        visibleTransactions
                      ).totalOut
                    }
                  />

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <TrendingUp
                        size={16}
                        color="#2D6A4F"
                      />
                      <span className="text-sm">
                        Rentrées :{' '}
                        <strong>
                          {formatCurrency(
                            financeTotals(
                              visibleTransactions
                            ).totalIn
                          )}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <TrendingDown
                        size={16}
                        color="var(--red)"
                      />
                      <span className="text-sm">
                        Dépenses :{' '}
                        <strong>
                          {formatCurrency(
                            financeTotals(
                              visibleTransactions
                            ).totalOut
                          )}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pitch-divider" />

                <h2 className="font-display text-lg">
                  Mouvements
                </h2>

                {visibleTransactions.length === 0 ? (
                  <p
                    className="text-sm"
                    style={{
                      color: 'var(--ink-light)',
                    }}
                  >
                    Aucun mouvement pour l'instant.
                  </p>
                ) : (
                  visibleTransactions.map(
                    (transaction) => (
                      <TransactionRow
                        key={transaction.id}
                        transaction={transaction}
                        projects={projects}
                        tasks={tasks}
                        documents={documents}
                        getDocumentUrl={
                          getDocumentUrl
                        }
                        onEdit={(t) =>
                          setShowTransactionForm({
                            existing: t,
                          })
                        }
                        onDelete={(t) =>
                          setConfirmState({
                            message:
                              'Supprimer ce mouvement ?',
                            onConfirm:
                              async () => {
                                await deleteTransaction(
                                  t.id
                                );

                                setConfirmState(
                                  null
                                );
                              },
                          })
                        }
                      />
                    )
                  )
                )}
              </div>
            )}

            {/* GESTION DES DÉPLACEMENTS */}

            {activeTab === 'minibus' && (() => {
              const fuelPrice = fuelSettings?.currentPrice ?? null;
              const isAdmin = session.role === 'admin';
              const refreshAgeH = fuelSettings?.lastRefreshAt
                ? (Date.now() -
                    new Date(fuelSettings.lastRefreshAt).getTime()) /
                  3600000
                : null;
              const priceStale =
                fuelSettings?.priceMode !== 'manual' &&
                (fuelSettings?.lastRefreshOk === false ||
                  refreshAgeH == null ||
                  refreshAgeH > 30);

              const sourceLabel =
                fuelSettings?.priceMode === 'station'
                  ? fuelSettings.stationName || 'Station de référence'
                  : FUEL_SOURCE_LABELS[
                      fuelSettings?.priceMode || 'national'
                    ];

              const historyLabel = (h) => {
                if (h.kind === 'price')
                  return `Nouveau prix : ${formatFuelPrice(h.price)} (${
                    h.source === 'station'
                      ? h.stationName || 'station'
                      : FUEL_SOURCE_LABELS[h.source] || h.source
                  })`;
                if (h.kind === 'manual')
                  return `Prix saisi à la main : ${formatFuelPrice(
                    h.price
                  )}`;
                if (h.kind === 'station')
                  return `Nouvelle station de référence : ${h.details}`;
                return h.details;
              };

              /* ---- Filtres du suivi ---- */

              const f = tripFilters;
              const setF = (patch) =>
                setTripFilters({ ...tripFilters, ...patch });
              const seasons = [
                ...new Set([
                  seasonOf(todayISO()),
                  ...minibusTrips.map((t) => seasonOf(t.tripDate)),
                ]),
              ].sort().reverse();
              const months = [
                ...new Set(
                  [
                    ...minibusTrips.map((t) => t.tripDate.slice(0, 7)),
                    ...(f.period.startsWith('month:') ? [f.period.slice(6)] : []),
                  ]
                ),
              ].sort().reverse();
              const monthLabel = (m) => {
                const [y, mo] = m.split('-');
                return `${capitalizeFirst(MONTHS_FR[Number(mo) - 1])} ${y}`;
              };

              const inPeriod = (t) => {
                if (f.period === 'all') return true;
                if (f.period.startsWith('season:'))
                  return seasonOf(t.tripDate) === f.period.slice(7);
                if (f.period.startsWith('month:'))
                  return t.tripDate.startsWith(f.period.slice(6));
                if (f.period === 'custom')
                  return (
                    (!f.from || t.tripDate >= f.from) &&
                    (!f.to || t.tripDate <= f.to)
                  );
                return true;
              };
              const q = f.search.trim().toLowerCase();
              const filteredTrips = minibusTrips
                .filter(inPeriod)
                .filter(
                  (t) => f.category === 'all' || t.category === f.category
                )
                .filter(
                  (t) => f.vehicle === 'all' || t.vehicle === f.vehicle
                )
                .filter(
                  (t) =>
                    !q ||
                    `${t.arrival} ${t.tripName}`.toLowerCase().includes(q)
                )
                .sort((a, b) =>
                  tripSortAsc
                    ? a.tripDate.localeCompare(b.tripDate)
                    : b.tripDate.localeCompare(a.tripDate)
                );

              const sum = (list, key) =>
                list.reduce((s, t) => s + (Number(t[key]) || 0), 0);
              const stats = {
                count: filteredTrips.length,
                km: sum(filteredTrips, 'kmTotal'),
                fuel: sum(filteredTrips, 'fuelCost'),
                wear: sum(filteredTrips, 'wearCost'),
                total: sum(filteredTrips, 'totalCost'),
                shares: sumTripShares(filteredTrips),
              };

              const periodLabel =
                f.period === 'all'
                  ? 'Toutes les dates'
                  : f.period.startsWith('season:')
                  ? `Saison ${f.period.slice(7)}`
                  : f.period.startsWith('month:')
                  ? monthLabel(f.period.slice(6))
                  : `${f.from ? `Du ${formatDateShortFR(f.from)}` : 'Jusqu’'}${
                      f.to ? ` au ${formatDateShortFR(f.to)}` : ' à aujourd’hui'
                    }`;
              const filtersLabel = [
                f.category !== 'all' && `Catégorie : ${f.category}`,
                f.vehicle !== 'all' &&
                  `Véhicule : Minibus ${MINIBUS_LABELS[f.vehicle].toLowerCase()}`,
                q && `Destination : « ${f.search.trim()} »`,
              ]
                .filter(Boolean)
                .join(' · ');

              // Récapitulatif annuel (par saison), selon les filtres
              // catégorie / véhicule / recherche, sur toutes les dates.
              const recapBase = minibusTrips
                .filter(
                  (t) => f.category === 'all' || t.category === f.category
                )
                .filter(
                  (t) => f.vehicle === 'all' || t.vehicle === f.vehicle
                )
                .filter(
                  (t) =>
                    !q ||
                    `${t.arrival} ${t.tripName}`.toLowerCase().includes(q)
                );
              const recap = [
                ...new Set(recapBase.map((t) => seasonOf(t.tripDate))),
              ]
                .sort()
                .reverse()
                .map((season) => {
                  const list = recapBase.filter(
                    (t) => seasonOf(t.tripDate) === season
                  );
                  return {
                    season,
                    count: list.length,
                    km: sum(list, 'kmTotal'),
                    fuel: sum(list, 'fuelCost'),
                    wear: sum(list, 'wearCost'),
                    total: sum(list, 'totalCost'),
                  };
                });

              const th = {
                padding: '10px 10px',
                textAlign: 'left',
                fontWeight: 600,
                fontSize: 12,
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
                whiteSpace: 'nowrap',
              };
              const td = {
                padding: '9px 10px',
                fontSize: 13,
                borderBottom: '1px solid var(--line)',
                verticalAlign: 'top',
              };
              const num = { textAlign: 'right', whiteSpace: 'nowrap' };

              return (
                <div>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h1 className="font-display text-2xl">
                      Gestion de l'entente
                    </h1>

                    {minibusReady && tripsView === 'suivi' && (
                      <div className="flex gap-2 flex-wrap">
                        <button
                          className="btn-secondary"
                          disabled={pdfBusy}
                          onClick={() =>
                            exportTripsPdf(
                              filteredTrips,
                              periodLabel,
                              filtersLabel
                            )
                          }
                        >
                          {pdfBusy ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <FileDown size={14} />
                          )}
                          Exporter en PDF
                        </button>
                        <button
                          className="btn-primary"
                          onClick={() => setShowMinibusForm({})}
                        >
                          <Plus size={14} />
                          Nouveau déplacement
                        </button>
                      </div>
                    )}
                  </div>

                  {minibusReady && (
                    <div className="flex gap-2 mt-3">
                      {[
                        ['suivi', 'Suivi des déplacements'],
                        ['carburant', 'Carburant et véhicules'],
                      ].map(([id, label]) => (
                        <button
                          key={id}
                          className="btn-secondary"
                          style={{
                            background:
                              tripsView === id ? 'var(--ink)' : 'var(--white)',
                            color:
                              tripsView === id ? 'var(--white)' : 'var(--ink)',
                          }}
                          onClick={() => setTripsView(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="pitch-divider" />

                  {!minibusReady ? (
                    <p
                      className="text-sm"
                      style={{ color: 'var(--red)' }}
                    >
                      Les tables du minibus ne sont pas encore créées
                      dans Supabase.
                    </p>
                  ) : tripsView === 'suivi' ? (
                    <>
                      {/* NAVIGATION MOIS PAR MOIS */}

                      {(() => {
                        const current = f.period.startsWith('month:')
                          ? f.period.slice(6)
                          : null;
                        const shiftMonth = (delta) => {
                          const base = current || todayISO().slice(0, 7);
                          let [yy, mm] = base.split('-').map(Number);
                          if (current) mm += delta;
                          if (mm < 1) {
                            mm = 12;
                            yy -= 1;
                          } else if (mm > 12) {
                            mm = 1;
                            yy += 1;
                          }
                          setF({
                            period: `month:${yy}-${String(mm).padStart(2, '0')}`,
                          });
                        };
                        return (
                          <div
                            className="flex items-center justify-between gap-2 mb-3"
                            style={{
                              background: 'var(--chalk)',
                              color: 'var(--ink)',
                              border: '1px solid var(--line)',
                              borderRadius: 12,
                              padding: '6px 8px',
                            }}
                          >
                            <button
                              className="icon-btn"
                              title="Mois précédent"
                              onClick={() => shiftMonth(-1)}
                            >
                              <ChevronLeft size={18} />
                            </button>
                            <div className="text-center">
                              <div className="font-display text-lg">
                                {current ? monthLabel(current) : periodLabel}
                              </div>
                              {current ? (
                                <button
                                  className="text-xs"
                                  style={{
                                    color: 'var(--pitch)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                  }}
                                  onClick={() => setF({ period: 'all' })}
                                >
                                  Voir toutes les dates
                                </button>
                              ) : (
                                <span className="text-xs" style={{ opacity: 0.7 }}>
                                  Flèches : afficher mois par mois
                                </span>
                              )}
                            </div>
                            <button
                              className="icon-btn"
                              title="Mois suivant"
                              onClick={() => shiftMonth(1)}
                            >
                              <ChevronRight size={18} />
                            </button>
                          </div>
                        );
                      })()}

                      {/* INDICATEURS */}

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <StatCard
                          icon={Bus}
                          label="Déplacements"
                          value={stats.count}
                        />
                        <StatCard
                          icon={TrendingUp}
                          label="Kilomètres"
                          value={formatKm(stats.km)}
                        />
                        <StatCard
                          icon={Wallet}
                          label="Carburant"
                          value={formatCurrency(stats.fuel)}
                        />
                        <StatCard
                          icon={Receipt}
                          label="Coût total"
                          value={formatCurrency(stats.total)}
                        />
                      </div>

                      {/* RÉPARTITION OB / USB (au prorata des effectifs) */}

                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <StatCard
                          icon={Users}
                          label="Part USB"
                          value={formatCurrency(stats.shares.usb)}
                        />
                        <StatCard
                          icon={Users}
                          label="Part OB"
                          value={formatCurrency(stats.shares.ob)}
                        />
                      </div>
                      <p className="text-xs mt-1" style={{ color: 'var(--ink-light)' }}>
                        Coût total de chaque déplacement partagé selon le nombre
                        de personnes OB et USB.
                        {stats.shares.unassigned > 0 &&
                          ` ${formatCurrency(stats.shares.unassigned)} non réparti (effectifs non saisis).`}
                      </p>

                      {/* FILTRES */}

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
                        <div>
                          <label>Période</label>
                          <select
                            value={f.period}
                            onChange={(e) => setF({ period: e.target.value })}
                          >
                            <option value="all">Toutes les dates</option>
                            <optgroup label="Saison sportive">
                              {seasons.map((se) => (
                                <option key={se} value={`season:${se}`}>
                                  Saison {se}
                                </option>
                              ))}
                            </optgroup>
                            {months.length > 0 && (
                              <optgroup label="Mois">
                                {months.map((m) => (
                                  <option key={m} value={`month:${m}`}>
                                    {monthLabel(m)}
                                  </option>
                                ))}
                              </optgroup>
                            )}
                            <option value="custom">Dates personnalisées…</option>
                          </select>
                        </div>
                        <div>
                          <label>Catégorie</label>
                          <select
                            value={f.category}
                            onChange={(e) => setF({ category: e.target.value })}
                          >
                            <option value="all">Toutes</option>
                            {TRIP_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label>Véhicule</label>
                          <select
                            value={f.vehicle}
                            onChange={(e) => setF({ vehicle: e.target.value })}
                          >
                            <option value="all">Les deux minibus</option>
                            {MINIBUS_IDS.map((id) => (
                              <option key={id} value={id}>
                                Minibus {MINIBUS_LABELS[id].toLowerCase()}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label>Destination</label>
                          <input
                            value={f.search}
                            onChange={(e) => setF({ search: e.target.value })}
                            placeholder="Rechercher…"
                          />
                        </div>
                      </div>

                      {f.period === 'custom' && (
                        <div className="grid grid-cols-2 gap-3 mt-3" style={{ maxWidth: 420 }}>
                          <div>
                            <label>Du</label>
                            <input
                              type="date"
                              value={f.from}
                              onChange={(e) => setF({ from: e.target.value })}
                            />
                          </div>
                          <div>
                            <label>Au</label>
                            <input
                              type="date"
                              value={f.to}
                              onChange={(e) => setF({ to: e.target.value })}
                            />
                          </div>
                        </div>
                      )}

                      {/* TABLEAU DE SUIVI */}

                      <div
                        className="mt-4"
                        style={{
                          overflowX: 'auto',
                          border: '1px solid var(--line)',
                          borderRadius: 12,
                          background: 'var(--white)',
                        }}
                      >
                        <table style={{ width: '100%', minWidth: 820, borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ background: '#1A1A1A', color: '#E3B100' }}>
                              <th style={th}>
                                <button
                                  type="button"
                                  className="flex items-center gap-1"
                                  style={{ color: 'inherit', fontWeight: 600, textTransform: 'uppercase' }}
                                  onClick={() => setTripSortAsc(!tripSortAsc)}
                                  title="Trier par date"
                                >
                                  Date {tripSortAsc ? '▲' : '▼'}
                                </button>
                              </th>
                              <th style={th}>Catégorie</th>
                              <th style={th}>Destination</th>
                              <th style={th}>Véhicule</th>
                              <th style={{ ...th, ...num }}>OB</th>
                              <th style={{ ...th, ...num }}>USB</th>
                              <th style={{ ...th, ...num }}>Distance A/R</th>
                              <th style={{ ...th, ...num }}>Carburant</th>
                              <th style={{ ...th, ...num }}>Usure</th>
                              <th style={{ ...th, ...num }}>Total</th>
                              <th style={{ ...th, ...num }}>Part OB</th>
                              <th style={{ ...th, ...num }}>Part USB</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredTrips.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={12}
                                  style={{ ...td, textAlign: 'center', color: 'var(--ink-light)', padding: 24 }}
                                >
                                  Aucun déplacement pour ces filtres.
                                </td>
                              </tr>
                            ) : (
                              filteredTrips.map((t, i) => (
                                <tr
                                  key={t.id}
                                  onClick={() => setViewingTrip(t)}
                                  style={{
                                    cursor: 'pointer',
                                    background: i % 2 ? '#18181B' : 'transparent',
                                  }}
                                >
                                  <td style={{ ...td, whiteSpace: 'nowrap' }}>
                                    {formatDateShortFR(t.tripDate)}
                                  </td>
                                  <td style={td}>
                                    {t.category ? (
                                      <span
                                        className="text-xs font-semibold"
                                        style={{
                                          background: 'var(--pitch-tint)',
                                          color: 'var(--pitch)',
                                          borderRadius: 6,
                                          padding: '2px 8px',
                                          whiteSpace: 'nowrap',
                                        }}
                                      >
                                        {t.category}
                                      </span>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                  <td style={td}>
                                    <p className="font-medium">
                                      {t.tripName || t.arrival}
                                    </p>
                                    {t.tripName && (
                                      <p className="text-xs" style={{ color: 'var(--ink-light)' }}>
                                        {t.arrival}
                                      </p>
                                    )}
                                  </td>
                                  <td style={{ ...td, whiteSpace: 'nowrap' }}>
                                    {MINIBUS_LABELS[t.vehicle] || t.vehicle}
                                  </td>
                                  <td style={{ ...td, ...num }}>
                                    {t.obCount ?? '—'}
                                  </td>
                                  <td style={{ ...td, ...num }}>
                                    {t.usbCount ?? '—'}
                                  </td>
                                  <td style={{ ...td, ...num }}>
                                    {formatKm(t.kmTotal)}
                                  </td>
                                  <td style={{ ...td, ...num }}>
                                    {!isFuelBilled(t)
                                      ? 'Non facturé'
                                      : t.fuelCost != null
                                      ? formatCurrency(t.fuelCost)
                                      : '—'}
                                  </td>
                                  <td style={{ ...td, ...num }}>
                                    {t.wearCost != null ? formatCurrency(t.wearCost) : '—'}
                                  </td>
                                  <td style={{ ...td, ...num, fontWeight: 700 }}>
                                    {formatCurrency(t.totalCost)}
                                  </td>
                                  {(() => {
                                    const sh = computeTripShares(t);
                                    return (
                                      <>
                                        <td style={{ ...td, ...num }}>
                                          {sh.ob != null ? formatCurrency(sh.ob) : '—'}
                                        </td>
                                        <td style={{ ...td, ...num }}>
                                          {sh.usb != null ? formatCurrency(sh.usb) : '—'}
                                        </td>
                                      </>
                                    );
                                  })()}
                                </tr>
                              ))
                            )}
                          </tbody>
                          {filteredTrips.length > 0 && (
                            <tfoot>
                              <tr style={{ background: '#1A1A1A', color: '#FFFFFF' }}>
                                <td style={{ ...td, fontWeight: 700, borderBottom: 'none' }} colSpan={4}>
                                  Total · {stats.count} déplacement{stats.count > 1 ? 's' : ''}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, borderBottom: 'none' }}>
                                  {filteredTrips.reduce((n, t) => n + (t.obCount || 0), 0)}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, borderBottom: 'none' }}>
                                  {filteredTrips.reduce((n, t) => n + (t.usbCount || 0), 0)}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, borderBottom: 'none' }}>
                                  {formatKm(stats.km)}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, borderBottom: 'none' }}>
                                  {formatCurrency(stats.fuel)}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, borderBottom: 'none' }}>
                                  {formatCurrency(stats.wear)}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, color: '#E3B100', borderBottom: 'none' }}>
                                  {formatCurrency(stats.total)}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, borderBottom: 'none' }}>
                                  {formatCurrency(stats.shares.ob)}
                                </td>
                                <td style={{ ...td, ...num, fontWeight: 700, borderBottom: 'none' }}>
                                  {formatCurrency(stats.shares.usb)}
                                </td>
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>

                      {/* RÉCAPITULATIF ANNUEL */}

                      <div className="pitch-divider" />

                      <h2 className="font-display text-lg">
                        Récapitulatif annuel des dépenses de transport
                      </h2>
                      <p className="text-xs mb-2" style={{ color: 'var(--ink-light)' }}>
                        Par saison sportive (juillet à juin)
                        {filtersLabel ? ` · ${filtersLabel}` : ''}.
                      </p>

                      {recap.length === 0 ? (
                        <p className="text-sm" style={{ color: 'var(--ink-light)' }}>
                          Aucun déplacement enregistré.
                        </p>
                      ) : (
                        <div style={{ overflowX: 'auto', border: '1px solid var(--line)', borderRadius: 12, background: 'var(--white)' }}>
                          <table style={{ width: '100%', minWidth: 560, borderCollapse: 'collapse' }}>
                            <thead>
                              <tr style={{ background: 'var(--pitch-tint)' }}>
                                <th style={th}>Saison</th>
                                <th style={{ ...th, ...num }}>Déplacements</th>
                                <th style={{ ...th, ...num }}>Kilomètres</th>
                                <th style={{ ...th, ...num }}>Carburant</th>
                                <th style={{ ...th, ...num }}>Usure</th>
                                <th style={{ ...th, ...num }}>Total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {recap.map((r) => (
                                <tr key={r.season}>
                                  <td style={{ ...td, fontWeight: 600 }}>{r.season}</td>
                                  <td style={{ ...td, ...num }}>{r.count}</td>
                                  <td style={{ ...td, ...num }}>{formatKm(r.km)}</td>
                                  <td style={{ ...td, ...num }}>{formatCurrency(r.fuel)}</td>
                                  <td style={{ ...td, ...num }}>{formatCurrency(r.wear)}</td>
                                  <td style={{ ...td, ...num, fontWeight: 700 }}>{formatCurrency(r.total)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      {/* PRIX DU CARBURANT */}

                      <div className="stat-card">
                        {!fuelReady ? (
                          <p
                            className="text-sm"
                            style={{ color: 'var(--red)' }}
                          >
                            Le suivi du prix du gazole n'est pas encore
                            installé dans Supabase (fichier
                            supabase/deplacements.sql).
                          </p>
                        ) : (
                          <>
                            <div className="flex items-start justify-between flex-wrap gap-3">
                              <div>
                                <span
                                  className="text-xs font-semibold uppercase"
                                  style={{
                                    color: 'var(--ink-light)',
                                    letterSpacing: '0.03em',
                                  }}
                                >
                                  Prix du gazole
                                </span>
                                <p
                                  className="score mt-1"
                                  style={{ fontSize: '30px' }}
                                >
                                  {formatFuelPrice(fuelPrice)}
                                </p>
                                <p className="text-sm font-medium">
                                  {sourceLabel}
                                </p>
                                {fuelSettings?.priceMode ===
                                  'station' && (
                                  <p
                                    className="text-xs"
                                    style={{
                                      color: 'var(--ink-light)',
                                    }}
                                  >
                                    {fuelSettings.stationAddress},{' '}
                                    {fuelSettings.stationCp}{' '}
                                    {fuelSettings.stationCity}
                                  </p>
                                )}
                                <p
                                  className="text-xs mt-1"
                                  style={{
                                    color: 'var(--ink-light)',
                                  }}
                                >
                                  Tarif du{' '}
                                  {formatDateTimeFR(
                                    fuelSettings?.priceDate &&
                                      fuelSettings?.lastRefreshAt &&
                                      new Date(fuelSettings.priceDate) >
                                        new Date(
                                          fuelSettings.lastRefreshAt
                                        )
                                      ? fuelSettings.lastRefreshAt
                                      : fuelSettings?.priceDate
                                  )}{' '}
                                  · Dernière actualisation :{' '}
                                  {formatDateTimeFR(
                                    fuelSettings?.lastRefreshAt
                                  )}
                                </p>
                              </div>

                              <div className="flex gap-2 flex-wrap">
                                <button
                                  className="btn-secondary"
                                  onClick={() => refreshFuelPrice()}
                                  disabled={fuelRefreshing}
                                >
                                  {fuelRefreshing ? (
                                    <Loader2
                                      size={14}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <RefreshCw size={14} />
                                  )}
                                  Actualiser les prix
                                </button>
                                <button
                                  className="btn-secondary"
                                  onClick={() =>
                                    setShowFuelSource(true)
                                  }
                                >
                                  <Search size={14} />
                                  Changer de station
                                </button>
                              </div>
                            </div>

                            {fuelPrice == null && (
                              <p
                                className="text-xs mt-3 flex items-center gap-1"
                                style={{ color: 'var(--red)' }}
                              >
                                <AlertTriangle size={12} />
                                Aucun prix du gazole connu pour le
                                moment. Actualise ou saisis un prix à
                                la main (« Changer de station »).
                              </p>
                            )}

                            {fuelPrice != null && priceStale && (
                              <p
                                className="text-xs mt-3 flex items-center gap-1"
                                style={{ color: 'var(--red)' }}
                              >
                                <AlertTriangle size={12} />
                                Prix non actualisé : la dernière
                                récupération a échoué
                                {fuelSettings?.lastRefreshError
                                  ? ` (${fuelSettings.lastRefreshError})`
                                  : ''}
                                . Le dernier prix connu est utilisé.
                              </p>
                            )}
                          </>
                        )}
                      </div>

                      {/* CARTES DES VÉHICULES */}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                        {minibusVehicles.map((v) => {
                          const perKm = computeCostPerKm(v, fuelPrice);
                          return (
                            <div key={v.id} className="stat-card">
                              <div className="flex items-center justify-between">
                                <span className="font-display text-lg flex items-center gap-2">
                                  <Bus size={16} />
                                  {v.name}
                                </span>
                                {isAdmin && (
                                  <button
                                    className="icon-btn"
                                    title="Modifier la consommation et l'usure"
                                    onClick={() =>
                                      setEditingVehicle(v)
                                    }
                                  >
                                    <Pencil size={14} />
                                  </button>
                                )}
                              </div>
                              {[
                                [
                                  'Consommation',
                                  `${v.consumption.toLocaleString(
                                    'fr-FR'
                                  )} L/100 km · ${v.fuel}`,
                                ],
                                [
                                  'Prix du gazole',
                                  formatFuelPrice(fuelPrice),
                                ],
                                [
                                  'Carburant',
                                  formatPerKm(perKm.fuelPerKm),
                                ],
                                [
                                  'Usure et entretien',
                                  formatPerKm(perKm.wearPerKm),
                                ],
                              ].map(([label, value]) => (
                                <div
                                  key={label}
                                  className="flex justify-between text-sm mt-1"
                                >
                                  <span
                                    style={{
                                      color: 'var(--ink-light)',
                                    }}
                                  >
                                    {label}
                                  </span>
                                  <span>{value}</span>
                                </div>
                              ))}
                              <div
                                className="flex justify-between mt-2 pt-2"
                                style={{
                                  borderTop: '1px solid var(--line)',
                                }}
                              >
                                <strong>Coût total</strong>
                                <strong>
                                  {formatPerKm(perKm.totalPerKm)}
                                </strong>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pitch-divider" />

                      {/* CALCULATEUR */}

                      <h2 className="font-display text-lg mb-2">
                        Calculateur de déplacement
                      </h2>

                      <TripCalculator
                        vehicles={minibusVehicles}
                        fuelPrice={fuelPrice}
                        onSave={(initial) =>
                          setShowMinibusForm({ initial })
                        }
                      />

                      <div className="pitch-divider" />

                      <h2 className="font-display text-lg">
                        Historique des prix et des stations
                      </h2>

                      <div className="mt-2">
                        {fuelHistory.length === 0 ? (
                          <p
                            className="text-sm"
                            style={{ color: 'var(--ink-light)' }}
                          >
                            Aucun historique pour l'instant.
                          </p>
                        ) : (
                          fuelHistory.map((h) => (
                            <div
                              key={h.id}
                              className="py-2"
                              style={{
                                borderBottom: '1px solid var(--line)',
                              }}
                            >
                              <p className="text-sm">{historyLabel(h)}</p>
                              <p
                                className="text-xs"
                                style={{ color: 'var(--ink-light)' }}
                              >
                                {formatDateTimeFR(h.createdAt)}
                                {h.createdBy
                                  ? ` · ${h.createdBy}`
                                  : ' · automatique'}
                                {h.kind === 'price' && h.details
                                  ? ` · ${h.details}`
                                  : ''}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {/* SCOLAIRE : ACCUEIL › ÉCOLE › CLASSE */}

            {activeTab === 'cycles' && renderScolaire()}

            {/* EDR SEANCE : CATEGORIES */}

            {activeTab === 'seances' &&
              !selectedCategory && (
                <div>
                  <div className="flex items-center justify-between">
                    <h1 className="font-display text-2xl">
                      Séance
                    </h1>

                    <button
                      className="btn-primary"
                      onClick={() =>
                        setShowCategoryForm('new')
                      }
                    >
                      <Plus size={15} />
                      Nouvelle catégorie
                    </button>
                  </div>

                  <div className="pitch-divider" />

                  {edrCategories.length === 0 ? (
                    <p
                      className="text-sm"
                      style={{
                        color: 'var(--ink-light)',
                      }}
                    >
                      Aucune catégorie pour
                      l'instant.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {edrCategories.map(
                        (category) => {
                          const sessionCount =
                            edrSessions.filter(
                              (s) =>
                                s.categoryId ===
                                category.id
                            ).length;

                          return (
                            <div
                              key={category.id}
                              className="card"
                              onClick={() =>
                                setSelectedCategoryId(
                                  category.id
                                )
                              }
                            >
                              <h3 className="font-display text-lg flex items-center gap-2">
                                <ClipboardList
                                  size={16}
                                />
                                {category.name}
                              </h3>

                              <p
                                className="text-xs mt-2"
                                style={{
                                  color:
                                    'var(--ink-light)',
                                }}
                              >
                                {sessionCount}{' '}
                                séance
                                {sessionCount > 1
                                  ? 's'
                                  : ''}
                              </p>
                            </div>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
              )}

            {/* EDR SEANCE : CATEGORIE */}

            {activeTab === 'seances' &&
              selectedCategory &&
              !selectedEdrSession && (
                <div>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      setSelectedCategoryId(null)
                    }
                  >
                    <ChevronLeft size={14} />
                    Catégories
                  </button>

                  <div className="flex items-start justify-between mt-4">
                    <h1 className="font-display text-2xl flex items-center gap-2">
                      <ClipboardList size={20} />
                      {selectedCategory.name}
                    </h1>

                    <div className="flex gap-2">
                      <button
                        className="icon-btn"
                        onClick={() =>
                          setShowCategoryForm(
                            selectedCategory
                          )
                        }
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        className="icon-btn"
                        onClick={() =>
                          setConfirmState({
                            message: `Supprimer "${selectedCategory.name}" ? Ses séances et exercices seront perdus.`,
                            onConfirm:
                              async () => {
                                await deleteCategory(
                                  selectedCategory.id
                                );

                                setConfirmState(
                                  null
                                );
                              },
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="pitch-divider" />

                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg">
                      Séances
                    </h2>

                    <button
                      className="btn-secondary"
                      onClick={() =>
                        setShowEdrSessionForm(
                          'new'
                        )
                      }
                    >
                      <Plus size={13} />
                      Séance
                    </button>
                  </div>

                  {selectedCategorySessions.length ===
                  0 ? (
                    <p
                      className="text-sm mt-2"
                      style={{
                        color: 'var(--ink-light)',
                      }}
                    >
                      Aucune séance pour l'instant.
                    </p>
                  ) : (
                    selectedCategorySessions.map(
                      (sess) => {
                        const exCount =
                          edrExercises.filter(
                            (e) =>
                              e.sessionId ===
                              sess.id
                          ).length;

                        return (
                          <div
                            key={sess.id}
                            className="flex items-center gap-3 py-2"
                            style={{
                              borderBottom:
                                '1px solid var(--line)',
                            }}
                          >
                            <div
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 8,
                                background:
                                  'var(--pitch-tint)',
                                display: 'flex',
                                alignItems:
                                  'center',
                                justifyContent:
                                  'center',
                                flexShrink: 0,
                                cursor: 'pointer',
                              }}
                              onClick={() =>
                                setSelectedEdrSessionId(
                                  sess.id
                                )
                              }
                            >
                              <Calendar
                                size={16}
                                color="var(--pitch-dark)"
                              />
                            </div>

                            <div
                              className="flex-1 min-w-0"
                              style={{
                                cursor: 'pointer',
                              }}
                              onClick={() =>
                                setSelectedEdrSessionId(
                                  sess.id
                                )
                              }
                            >
                              <p className="text-sm font-medium">
                                {formatDateFR(
                                  sess.date
                                )}
                              </p>

                              <div className="flex items-center gap-2 flex-wrap mt-1">
                                {sess.time && (
                                  <span
                                    className="text-xs"
                                    style={{
                                      color:
                                        'var(--ink-light)',
                                    }}
                                  >
                                    {sess.time}
                                  </span>
                                )}

                                <span
                                  className="text-xs"
                                  style={{
                                    color:
                                      'var(--ink-light)',
                                  }}
                                >
                                  {exCount}{' '}
                                  exercice
                                  {exCount > 1
                                    ? 's'
                                    : ''}
                                </span>
                              </div>
                            </div>

                            <button
                              className="icon-btn"
                              onClick={() =>
                                setShowEdrSessionForm(
                                  sess
                                )
                              }
                            >
                              <Pencil size={14} />
                            </button>

                            <button
                              className="icon-btn"
                              onClick={() =>
                                setConfirmState({
                                  message:
                                    'Supprimer cette séance ? Ses exercices seront perdus.',
                                  onConfirm:
                                    async () => {
                                      await deleteEdrSession(
                                        sess.id
                                      );

                                      setConfirmState(
                                        null
                                      );
                                    },
                                })
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        );
                      }
                    )
                  )}
                </div>
              )}

            {/* EDR SEANCE : SEANCE */}

            {activeTab === 'seances' &&
              selectedEdrSession && (
                <div>
                  <button
                    className="btn-secondary"
                    onClick={() =>
                      setSelectedEdrSessionId(null)
                    }
                  >
                    <ChevronLeft size={14} />
                    {selectedCategory
                      ? selectedCategory.name
                      : 'Catégorie'}
                  </button>

                  <div className="flex items-start justify-between mt-4">
                    <div>
                      <h1 className="font-display text-2xl">
                        Séance du{' '}
                        {formatDateFR(
                          selectedEdrSession.date
                        )}
                      </h1>

                      {selectedEdrSession.time && (
                        <p
                          className="text-sm mt-1"
                          style={{
                            color:
                              'var(--ink-light)',
                          }}
                        >
                          {selectedEdrSession.time}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        className="icon-btn"
                        onClick={() =>
                          setShowEdrSessionForm(
                            selectedEdrSession
                          )
                        }
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        className="icon-btn"
                        onClick={() =>
                          setConfirmState({
                            message:
                              'Supprimer cette séance ? Ses exercices seront perdus.',
                            onConfirm:
                              async () => {
                                await deleteEdrSession(
                                  selectedEdrSession.id
                                );

                                setConfirmState(
                                  null
                                );
                              },
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="pitch-divider" />

                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg">
                      Exercices
                    </h2>

                    <button
                      className="btn-secondary"
                      onClick={() =>
                        setShowEdrExerciseForm(
                          'new'
                        )
                      }
                    >
                      <Plus size={13} />
                      Exercice
                    </button>
                  </div>

                  {selectedEdrSessionExercises.length ===
                  0 ? (
                    <p
                      className="text-sm mt-2"
                      style={{
                        color: 'var(--ink-light)',
                      }}
                    >
                      Aucun exercice pour l'instant.
                    </p>
                  ) : (
                    <div
                      className="flex flex-col gap-3 mt-2"
                    >
                      {selectedEdrSessionExercises.map(
                        (ex) => (
                          <div
                            key={ex.id}
                            className="card"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-display text-base flex items-center gap-2">
                                <BookOpen
                                  size={15}
                                />
                                {ex.title}
                              </h3>

                              <div className="flex gap-1">
                                <button
                                  className="icon-btn"
                                  onClick={() =>
                                    setShowEdrExerciseForm(
                                      ex
                                    )
                                  }
                                >
                                  <Pencil
                                    size={13}
                                  />
                                </button>

                                <button
                                  className="icon-btn"
                                  onClick={() =>
                                    setConfirmState({
                                      message: `Supprimer "${ex.title}" ?`,
                                      onConfirm:
                                        async () => {
                                          await deleteEdrExercise(
                                            ex.id
                                          );

                                          setConfirmState(
                                            null
                                          );
                                        },
                                    })
                                  }
                                >
                                  <Trash2
                                    size={13}
                                  />
                                </button>
                              </div>
                            </div>

                            {ex.content && (
                              <p
                                className="text-sm mt-2"
                                style={{
                                  whiteSpace:
                                    'pre-wrap',
                                  color:
                                    'var(--ink-light)',
                                }}
                              >
                                {ex.content}
                              </p>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}
          </>
        )}
      </main>
      </div>

      {/* CHAT (tiroir latéral) */}

      {session && (
        <>
          <button
            className="chat-drawer-toggle"
            style={{
              right: chatDrawerOpen ? 340 : 0,
            }}
            onClick={() =>
              setChatDrawerOpen((v) => !v)
            }
          >
            {chatDrawerOpen ? (
              <ChevronRight size={14} />
            ) : (
              <ChevronLeft size={14} />
            )}
            <MessageSquare size={13} />
          </button>

          {chatDrawerOpen && (
            <div className="chat-drawer">
              <div
                className="flex items-center justify-between"
                style={{
                  padding: '12px 14px',
                  borderBottom:
                    '1px solid var(--line)',
                }}
              >
                <span
                  className="font-display"
                  style={{
                    textTransform: 'uppercase',
                    letterSpacing: '.06em',
                    fontSize: 14,
                  }}
                >
                  Chat
                </span>

                <button
                  className="icon-btn"
                  onClick={() =>
                    setChatDrawerOpen(false)
                  }
                >
                  <X size={14} />
                </button>
              </div>

              <div
                className="flex gap-1"
                style={{
                  padding: '8px 10px',
                  borderBottom:
                    '1px solid var(--line)',
                  overflowX: 'auto',
                }}
              >
                <button
                  className="nav-tab"
                  style={{
                    justifyContent: 'flex-start',
                    borderBottom: 'none',
                    borderRadius: 8,
                    background:
                      chatRoom === 'global'
                        ? 'var(--pitch-tint)'
                        : 'transparent',
                    color:
                      chatRoom === 'global'
                        ? 'var(--pitch-dark)'
                        : 'var(--ink-light)',
                  }}
                  onClick={() =>
                    setChatRoom('global')
                  }
                >
                  <MessageSquare size={14} />
                  Général
                </button>

                {users
                  .filter(
                    (u) =>
                      u.username !==
                      session.username
                  )
                  .map((user) => (
                    <button
                      key={user.username}
                      className="nav-tab"
                      style={{
                        justifyContent:
                          'flex-start',
                        borderBottom: 'none',
                        borderRadius: 8,
                        background:
                          chatRoom ===
                          user.username
                            ? 'var(--pitch-tint)'
                            : 'transparent',
                        color:
                          chatRoom ===
                          user.username
                            ? 'var(--pitch-dark)'
                            : 'var(--ink-light)',
                      }}
                      onClick={() =>
                        setChatRoom(
                          user.username
                        )
                      }
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: isOnline(
                            user
                          )
                            ? 'var(--pitch)'
                            : 'var(--line)',
                          display:
                            'inline-block',
                        }}
                      />
                      {user.displayName}
                    </button>
                  ))}
              </div>

              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {roomMessages.length === 0 ? (
                  <p
                    className="text-sm"
                    style={{
                      color: 'var(--ink-light)',
                    }}
                  >
                    Aucun message pour l'instant.
                  </p>
                ) : (
                  roomMessages.map((m) => {
                    const mine =
                      m.senderUsername ===
                      session.username;

                    return (
                      <div
                        key={m.id}
                        style={{
                          alignSelf: mine
                            ? 'flex-end'
                            : 'flex-start',
                          maxWidth: '85%',
                        }}
                      >
                        {chatRoom === 'global' &&
                          !mine && (
                            <p
                              className="text-xs"
                              style={{
                                color:
                                  getMemberColor(
                                    m.senderDisplayName
                                  ),
                              }}
                            >
                              {
                                m.senderDisplayName
                              }
                            </p>
                          )}

                        <div
                          style={{
                            background: mine
                              ? 'var(--pitch-dark)'
                              : 'var(--chalk)',
                            color: mine
                              ? 'var(--white)'
                              : 'var(--ink)',
                            borderRadius: 10,
                            padding: '8px 12px',
                          }}
                        >
                          <p className="text-sm">
                            {m.text}
                          </p>
                        </div>

                        <p
                          className="text-xs mt-1"
                          style={{
                            color:
                              'var(--ink-light)',
                            textAlign: mine
                              ? 'right'
                              : 'left',
                          }}
                        >
                          {formatTime(
                            new Date(m.createdAt)
                          )}
                        </p>
                      </div>
                    );
                  })
                )}

                <div ref={chatEndRef} />
              </div>

              <div
                className="flex gap-2"
                style={{
                  padding: 10,
                  borderTop:
                    '1px solid var(--line)',
                }}
              >
                <input
                  style={{ flex: 1 }}
                  placeholder="Écrire un message…"
                  value={chatDraft}
                  onChange={(e) =>
                    setChatDraft(e.target.value)
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      sendMessage(
                        activeChatChannel,
                        chatDraft
                      );
                      setChatDraft('');
                    }
                  }}
                />

                <button
                  className="btn-primary"
                  onClick={() => {
                    sendMessage(
                      activeChatChannel,
                      chatDraft
                    );
                    setChatDraft('');
                  }}
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL PROJET */}

      {showProjectForm && (
        <ProjectFormModal
          initial={editingProject}
          users={users}
          onSubmit={saveProject}
          onCancel={() => {
            setShowProjectForm(
              false
            );
            setEditingProject(null);
          }}
        />
      )}

      {/* NOUVEAU MEMBRE */}

      {showUserForm && (
        <UserFormModal
          existingUsernames={users.map(
            (u) => u.username
          )}
          onCreate={createUser}
          onCancel={() =>
            setShowUserForm(false)
          }
        />
      )}

      {/* DROITS D'UN EDUCATEUR */}

      {permissionsUser && (
        <PermissionsModal
          user={permissionsUser}
          onSave={(permissions) =>
            updateUserPermissions(
              permissionsUser.username,
              permissions
            )
          }
          onCancel={() =>
            setPermissionsUser(null)
          }
        />
      )}

      {/* REINITIALISATION MOT DE PASSE */}

      {resetPasswordUser && (
        <ResetPasswordModal
          user={resetPasswordUser}
          onConfirm={async (
            newPassword
          ) => {
            await resetUserPassword(
              resetPasswordUser.username,
              newPassword
            );

            setResetPasswordUser(null);
          }}
          onCancel={() =>
            setResetPasswordUser(null)
          }
        />
      )}

      {/* NOUVEL EVENEMENT */}

      {showEventForm && (
        <EventFormModal
          initialDate={eventFormDate}
          users={users}
          defaultAssignee={
            session.displayName
          }
          onSubmit={addEvent}
          onCancel={() =>
            setShowEventForm(false)
          }
        />
      )}

      {/* MODIFIER TACHE */}

      {editingTask && (
        <TaskEditModal
          task={editingTask}
          users={users}
          comments={taskComments.filter(
            (c) => c.taskId === editingTask.id
          )}
          taskDocuments={documents.filter(
            (d) => d.taskId === editingTask.id
          )}
          linkableDocuments={documents.filter(
            (d) =>
              d.projectId === editingTask.projectId &&
              d.taskId !== editingTask.id
          )}
          getDocumentUrl={getDocumentUrl}
          onSave={updateTask}
          onAddComment={addTaskComment}
          onLinkDocument={(docId) =>
            reclassifyDocument(docId, {
              folderId:
                documents.find(
                  (d) => d.id === docId
                )?.folderId || null,
              projectId: editingTask.projectId,
              taskId: editingTask.id,
            })
          }
          onUnlinkDocument={(docId) =>
            reclassifyDocument(docId, {
              folderId:
                documents.find(
                  (d) => d.id === docId
                )?.folderId || null,
              projectId: editingTask.projectId,
              taskId: null,
            })
          }
          onOpenDocumentUpload={() => {
            setShowDocumentUpload({
              projectId: editingTask.projectId,
              taskId: editingTask.id,
            });
            setEditingTask(null);
          }}
          taskCost={transactions.find(
            (t) => t.taskId === editingTask.id
          )}
          onOpenCostForm={(existingCost) => {
            setShowTransactionForm({
              existing: existingCost || null,
              projectId: editingTask.projectId,
              taskId: editingTask.id,
              type: 'out',
            });
            setEditingTask(null);
          }}
          onRemoveCost={(id) =>
            deleteTransaction(id)
          }
          onCancel={() => setEditingTask(null)}
        />
      )}

      {/* NOUVEAU DOSSIER */}

      {showFolderForm && (
        <FolderFormModal
          onSubmit={createFolder}
          onCancel={() => setShowFolderForm(false)}
        />
      )}

      {/* WORKFLOW : NOUVEAU / RENOMMER */}

      {showWorkflowBoardForm && (
        <WorkflowBoardFormModal
          initial={
            typeof showWorkflowBoardForm ===
            'object'
              ? showWorkflowBoardForm
              : null
          }
          onSubmit={(name) =>
            typeof showWorkflowBoardForm ===
            'object'
              ? renameWorkflowBoard(
                  showWorkflowBoardForm.id,
                  name
                )
              : createWorkflowBoard(
                  selectedProject.id,
                  name
                )
          }
          onCancel={() =>
            setShowWorkflowBoardForm(null)
          }
        />
      )}

      {/* WORKFLOW : PLACER UNE TACHE */}

      {taskCanvasPicker && (
        <TaskCanvasPickerModal
          task={taskCanvasPicker}
          boards={projectWorkflowBoards}
          nodesForTask={projectWorkflowNodes.filter(
            (n) =>
              n.taskId === taskCanvasPicker.id
          )}
          onToggleBoard={(boardId) =>
            toggleTaskInBoard(
              boardId,
              selectedProject.id,
              taskCanvasPicker
            )
          }
          onClose={() =>
            setTaskCanvasPicker(null)
          }
        />
      )}

      {/* CYCLES RUGBY : ECOLE / SEANCE / EXERCICE */}

      {showSchoolForm && (
        <SchoolFormModal
          initial={
            typeof showSchoolForm === 'object'
              ? showSchoolForm
              : null
          }
          onSubmit={saveSchool}
          onCancel={() =>
            setShowSchoolForm(null)
          }
        />
      )}

      {showClassForm && (
        <ClassFormModal
          initial={
            typeof showClassForm === 'object'
              ? showClassForm
              : null
          }
          onSubmit={(data) =>
            saveClass(selectedSchool.id, data)
          }
          onCancel={() =>
            setShowClassForm(null)
          }
        />
      )}

      {showSessionForm && (
        <SessionFormModal
          initial={
            typeof showSessionForm === 'object'
              ? showSessionForm
              : null
          }
          defaultTime={selectedClass?.time || ''}
          onSubmit={(data) =>
            saveSession(
              selectedClass.id,
              data
            )
          }
          onCancel={() =>
            setShowSessionForm(null)
          }
        />
      )}

      {autoScheduleOffer && (
        <AutoScheduleOfferModal
          remaining={
            6 -
            schoolSessions.filter(
              (s) =>
                s.classId ===
                autoScheduleOffer.classId
            ).length
          }
          onConfirm={async () => {
            const offer = autoScheduleOffer;
            setAutoScheduleOffer(null);

            await autoScheduleRemainingSessions(
              offer.classId,
              offer.startDate,
              offer.time
            );
          }}
          onCancel={() =>
            setAutoScheduleOffer(null)
          }
        />
      )}

      {showExerciseForm && (
        <ExerciseFormModal
          initial={
            typeof showExerciseForm === 'object'
              ? showExerciseForm
              : null
          }
          onSubmit={(data) =>
            saveExercise(
              selectedSession.id,
              data
            )
          }
          onCancel={() =>
            setShowExerciseForm(null)
          }
        />
      )}

      {showSchoolDocForm && selectedSchool && (
        <SchoolDocumentFormModal
          classes={selectedSchoolClasses}
          defaultClassId={showSchoolDocForm.classId || ''}
          defaultKind={showSchoolDocForm.kind}
          onSubmit={(data) =>
            uploadSchoolDocument(selectedSchool.id, data)
          }
          onCancel={() => setShowSchoolDocForm(null)}
        />
      )}

      {/* EDR SEANCE : CATEGORIE / SEANCE / EXERCICE */}

      {showCategoryForm && (
        <CategoryFormModal
          initial={
            typeof showCategoryForm === 'object'
              ? showCategoryForm
              : null
          }
          onSubmit={saveCategory}
          onCancel={() =>
            setShowCategoryForm(null)
          }
        />
      )}

      {showEdrSessionForm && (
        <EdrSessionFormModal
          initial={
            typeof showEdrSessionForm === 'object'
              ? showEdrSessionForm
              : null
          }
          onSubmit={(data) =>
            saveEdrSession(
              selectedCategory.id,
              data
            )
          }
          onCancel={() =>
            setShowEdrSessionForm(null)
          }
        />
      )}

      {showEdrExerciseForm && (
        <EdrExerciseFormModal
          initial={
            typeof showEdrExerciseForm ===
            'object'
              ? showEdrExerciseForm
              : null
          }
          onSubmit={(data) =>
            saveEdrExercise(
              selectedEdrSession.id,
              data
            )
          }
          onCancel={() =>
            setShowEdrExerciseForm(null)
          }
        />
      )}

      {/* GESTION PLANNING : SEMAINE / HORAIRE */}

      {showPlanningWeekForm && (
        <PlanningWeekFormModal
          users={users}
          lockedWeek={
            typeof showPlanningWeekForm === 'object'
              ? showPlanningWeekForm.lockedWeek
              : null
          }
          onSubmit={createPlanningWeek}
          onCancel={() =>
            setShowPlanningWeekForm(false)
          }
        />
      )}

      {showPlanningEntryForm && (
        <PlanningEntryFormModal
          dayLabel={
            DAY_LABELS_FULL[
              showPlanningEntryForm.dayIndex
            ]
          }
          initial={
            showPlanningEntryForm.entry || null
          }
          onSubmit={(data) =>
            savePlanningEntry(
              selectedPlanningWeek.id,
              showPlanningEntryForm.dayIndex,
              data
            )
          }
          onCancel={() =>
            setShowPlanningEntryForm(null)
          }
        />
      )}

      {/* AJOUTER UN DOCUMENT */}

      {showDocumentUpload && (
        <DocumentUploadModal
          folders={docFolders}
          projects={projects}
          tasks={tasks}
          initialFolderId={
            docFolderFilter !== 'all' &&
            docFolderFilter !== 'none'
              ? docFolderFilter
              : null
          }
          initialProjectId={
            showDocumentUpload.projectId || null
          }
          initialTaskId={
            showDocumentUpload.taskId || null
          }
          onSubmit={uploadDocument}
          onCancel={() =>
            setShowDocumentUpload(null)
          }
        />
      )}

      {/* RANGER UN DOCUMENT */}

      {reclassifyDoc && (
        <DocumentReclassifyModal
          document={reclassifyDoc}
          folders={docFolders}
          projects={projects}
          tasks={tasks}
          onSubmit={reclassifyDocument}
          onCancel={() => setReclassifyDoc(null)}
        />
      )}

      {/* NOUVEAU JOUEUR */}

      {showPlayerForm && (
        <PlayerFormModal
          initial={
            showPlayerForm === true
              ? null
              : showPlayerForm
          }
          onSubmit={(data) =>
            showPlayerForm === true
              ? createPlayer(data)
              : updatePlayer(
                  showPlayerForm.id,
                  data
                )
          }
          onCancel={() =>
            setShowPlayerForm(false)
          }
        />
      )}

      {/* NOUVELLE EVALUATION */}

      {composeOpinions && selectedPlayer && (() => {
        const draft = composeGlobalFromOpinions(
          composeOpinions
        );

        return (
          <EvaluationFormModal
            mode="global"
            player={selectedPlayer}
            opinions={composeOpinions}
            initialScores={draft.scores}
            initialPriorities={draft.priorities}
            onSubmit={(scores, priorities) =>
              validateGlobalEvaluation(
                selectedPlayer.id,
                scores,
                priorities,
                composeOpinions
              )
            }
            onCancel={() => setComposeOpinions(null)}
          />
        );
      })()}

      {showEvaluationForm && selectedPlayer && (
        <EvaluationFormModal
          mode={
            session.role === 'educateur'
              ? 'avis'
              : 'evaluation'
          }
          player={selectedPlayer}
          onSubmit={(scores, priorities) =>
            createEvaluation(
              selectedPlayer.id,
              scores,
              priorities
            )
          }
          onCancel={() =>
            setShowEvaluationForm(false)
          }
        />
      )}

      {/* MOUVEMENT FINANCE */}

      {showTransactionForm && (
        <TransactionFormModal
          existing={
            showTransactionForm.existing || null
          }
          initialProjectId={
            showTransactionForm.projectId || null
          }
          initialTaskId={
            showTransactionForm.taskId || null
          }
          initialType={
            showTransactionForm.type || null
          }
          projects={projects}
          tasks={tasks}
          onSubmit={(data) =>
            showTransactionForm.existing
              ? updateTransaction(
                  showTransactionForm.existing.id,
                  data
                )
              : createTransaction(data)
          }
          onCancel={() =>
            setShowTransactionForm(null)
          }
        />
      )}

      {/* TRAJET MINIBUS */}

      {showMinibusForm && (
        <MinibusTripFormModal
          key={showMinibusForm.existing?.id || showMinibusForm.duplicateFrom?.id || 'new'}
          existing={showMinibusForm.existing || null}
          duplicateFrom={showMinibusForm.duplicateFrom || null}
          initial={showMinibusForm.initial || null}
          vehicles={minibusVehicles}
          fuelPrice={fuelSettings?.currentPrice ?? null}
          onSubmit={(data) =>
            showMinibusForm.existing
              ? updateMinibusTrip(
                  showMinibusForm.existing.id,
                  data
                )
              : createMinibusTrip(data)
          }
          onCancel={() => setShowMinibusForm(null)}
        />
      )}

      {/* DÉTAIL D'UN DÉPLACEMENT */}

      {viewingTrip && (
        <TripDetailModal
          trip={viewingTrip}
          onCancel={() => setViewingTrip(null)}
          onEdit={() => {
            setShowMinibusForm({ existing: viewingTrip });
            setViewingTrip(null);
          }}
          onDuplicate={() => {
            setShowMinibusForm({ duplicateFrom: viewingTrip });
            setViewingTrip(null);
          }}
          onDelete={() => {
            const trip = viewingTrip;
            setConfirmState({
              message: `Supprimer le déplacement « ${
                trip.tripName || trip.arrival
              } » ? Cette action est définitive.`,
              onConfirm: async () => {
                await deleteMinibusTrip(trip.id);
                setConfirmState(null);
                setViewingTrip(null);
              },
            });
          }}
        />
      )}

      {/* PARAMÈTRES D'UN MINIBUS */}

      {editingVehicle && (
        <VehicleParamsModal
          vehicle={editingVehicle}
          onSubmit={(params) =>
            saveVehicleParams(editingVehicle.id, params)
          }
          onCancel={() => setEditingVehicle(null)}
        />
      )}

      {/* SOURCE DU PRIX DU GAZOLE */}

      {showFuelSource && (
        <FuelSourceModal
          settings={fuelSettings}
          onSubmit={saveFuelSource}
          onCancel={() => setShowFuelSource(false)}
        />
      )}

      {/* CONFIRMATION */}

      {confirmState && (
        <ConfirmDialog
          title="Confirmer"
          message={
            confirmState.message
          }
          onConfirm={
            confirmState.onConfirm
          }
          onCancel={() =>
            setConfirmState(null)
          }
        />
      )}

      {/* TOAST */}

      {toast && (
        <div className="toast">
          {toast.message}
        </div>
      )}
    </div>
  );
}