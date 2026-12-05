const SOURCE_FILE = "kofi-request-sheet.csv";
const SUPABASE_URL = "https://hzppgiusaxrnnasiwmfy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_lHh--_GW_D9ghuyM-y2AAw_X7UJJv14";
const database = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const pageParams = new URLSearchParams(window.location.search);
const DEMO_ACCESS_TOKEN = pageParams.get("access") || "";
const initialTestTime = parseDate(pageParams.get("at")) || new Date();
const initialVisitTime = addHours(initialTestTime, 25);

const viewTitles = {
  overview: "Repair overview",
  requests: "Repair queue",
  tenant: "Report a repair",
  visits: "Visit planning",
  gus: "Gus morning list",
  approvals: "Owner approvals",
  data: "Data backup",
};

const state = {
  activeView: "overview",
  jobs: [],
  sourceLabel: "Connecting to shared database…",
  databaseReady: false,
  canEdit: false,
  saving: false,
  formDirty: false,
  deferredRender: false,
  modalReturnFocus: null,
  search: "",
  statusFilter: "all",
  selectedJobId: null,
  tenantReceipt: null,
  testTime: datetimeLocalValue(initialTestTime),
  scheduleDraft: {
    date: dateInputValue(initialVisitTime),
    time: timeInputValue(initialVisitTime),
    window: "2 hours",
    notice: datetimeLocalValue(initialTestTime),
  },
  lastReply: null,
};

const fallbackJobs = [
  {
    id: "90",
    reported: "2026-11-09 07:42",
    channel: "email",
    building: "41 Harlow St",
    unit: "6",
    tenant: "Tasha Morrison",
    what: "leak under my bathroom sink, dripping into the cabinet",
    type: "plumbing",
    tenantUrgent: "",
    priority: "normal",
    landlord: "Helen Marsh",
    quote: "",
    landlordOk: "",
    visits: "11-13 no one home, left a note",
    nextVisit: "",
    noticeSent: "",
    done: "",
    notes: "",
  },
  {
    id: "100",
    reported: "2026-11-16 18:05",
    channel: "voicemail",
    building: "41 Harlow St",
    unit: "6",
    tenant: "Tasha Morrison",
    what: "calling again about my sink leak, bucket's filling up",
    type: "plumbing",
    tenantUrgent: "",
    priority: "normal",
    landlord: "Helen Marsh",
    quote: "",
    landlordOk: "",
    visits: "",
    nextVisit: "",
    noticeSent: "",
    done: "",
    notes: "",
  },
  {
    id: "113",
    reported: "2026-11-23 20:02",
    channel: "email",
    building: "41 Harlow St",
    unit: "6",
    tenant: "Tasha Morrison",
    what: "sorry to bother you again, still leaking under the sink",
    type: "plumbing",
    tenantUrgent: "",
    priority: "normal",
    landlord: "Helen Marsh",
    quote: "",
    landlordOk: "",
    visits: "",
    nextVisit: "",
    noticeSent: "",
    done: "",
    notes: "",
  },
  {
    id: "50",
    reported: "2026-09-29 10:30",
    channel: "email",
    building: "9 Juniper Lane",
    unit: "3",
    tenant: "Earl Langille",
    what: "bathroom fan and wiring",
    type: "electrical",
    tenantUrgent: "",
    priority: "normal",
    landlord: "Patricia Sampson",
    quote: "520",
    landlordOk: "asked 10-02, no reply (chased 10-09, 10-23, 11-13)",
    visits: "10-01 in, quoted $520",
    nextVisit: "",
    noticeSent: "",
    done: "",
    notes: "waiting on Sampson",
  },
  {
    id: "65",
    reported: "2026-10-15 22:17",
    channel: "email",
    building: "22 Pinehill Dr",
    unit: "7",
    tenant: "Alicia Joudrey",
    what: "two of my heaters don't come on",
    type: "heat",
    tenantUrgent: "",
    priority: "normal",
    landlord: "Roland Fougere",
    quote: "380",
    landlordOk: "asked 10-20, no reply (chased 10-27, 11-10)",
    visits: "10-19 in, quoted $380",
    nextVisit: "",
    noticeSent: "",
    done: "",
    notes: "waiting on Fougere. Lent a space heater",
  },
  {
    id: "106",
    reported: "2026-11-19 10:30",
    channel: "email",
    building: "22 Pinehill Dr",
    unit: "4",
    tenant: "Wendell Simms",
    what: "fridge not cooling, food going off",
    type: "appliance",
    tenantUrgent: "",
    priority: "normal",
    landlord: "Roland Fougere",
    quote: "450",
    landlordOk: "asked 11-24, no reply",
    visits: "11-23 in, quoted $450",
    nextVisit: "",
    noticeSent: "",
    done: "",
    notes: "waiting on Fougere",
  },
  {
    id: "114",
    reported: "2026-11-25 09:10",
    channel: "phone",
    building: "12 Cove St",
    unit: "5",
    tenant: "Jordan Kirby",
    what: "kitchen tap dripping nonstop",
    type: "plumbing",
    tenantUrgent: "",
    priority: "",
    landlord: "Helen Marsh",
    quote: "",
    landlordOk: "",
    visits: "",
    nextVisit: "2026-12-04",
    noticeSent: "",
    done: "",
    notes: "",
  },
];

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function displayJobId(value) {
  const id = String(value || "");
  return id.startsWith("R-") && id.length > 12 ? `R-${id.slice(2, 10).toUpperCase()}` : id;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    const next = text[index + 1];
    if (character === '"' && inQuotes && next === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      inQuotes = !inQuotes;
    } else if (character === "," && !inQuotes) {
      row.push(value);
      value = "";
    } else if ((character === "\n" || character === "\r") && !inQuotes) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(value);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      value = "";
    } else {
      value += character;
    }
  }

  if (value.length || row.length) {
    row.push(value);
    rows.push(row);
  }
  return rows;
}

function csvToObjects(text) {
  const rows = parseCsv(text);
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((header) => header.trim().toLowerCase());
  const records = rows.slice(1).map((cells) =>
    Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? ""])),
  );
  return { headers, records };
}

function normalizeJob(row, index = 0) {
  return {
    id: String(row.req || row.id || ""),
    reported: row.reported || "",
    channel: row.channel || "",
    building: row.building || row.address || "",
    unit: String(row.unit || ""),
    tenant: row.tenant || "Tenant name not recorded",
    what: row.what_they_said || row.what || row.issue || "",
    type: row.type || "other",
    tenantUrgent: row.tenant_urgent || row.tenant_said_urgent || row.tenantUrgent || "",
    priority: row.priority || "",
    landlord: row.landlord || "",
    quote: row.quote || "",
    landlordOk: row.landlord_ok || row.landlordOk || "",
    visits: row.gus_visits || row.visits || "",
    nextVisit: row.next_visit || row.nextVisit || "",
    noticeSent: row.notice_sent || row.noticeSent || "",
    done: row.done || "",
    notes: row.notes || "",
    pets: row.pets || "",
    accessPermission: row.access_permission || row.accessPermission || "",
    mergedInto: row.merged_into || row.mergedInto || "",
    sourceReports: Array.isArray(row.source_reports)
      ? row.source_reports
      : Array.isArray(row.sourceReports)
        ? row.sourceReports
        : [String(row.req || row.id || "")].filter(Boolean),
    visitTime: row.visit_time || row.visitTime || "",
    tenantStatus: row.tenant_status || row.tenantStatus || "",
    duplicateReviewed: Boolean(row.duplicate_reviewed ?? row.duplicateReviewed),
  };
}

async function readSuppliedJobs() {
  try {
    const response = await fetch(SOURCE_FILE, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load supplied CSV");
    const text = await response.text();
    const { records } = csvToObjects(text);
    if (!records.length) throw new Error("Supplied CSV is empty");
    return records.map(normalizeJob);
  } catch {
    return fallbackJobs.map(normalizeJob);
  }
}

function jobToDatabaseRow(job) {
  return {
    id: job.id ? String(job.id) : null,
    reported: toStoredTimestamp(job.reported) || new Date().toISOString(),
    channel: job.channel || "not recorded",
    building: job.building || "Not recorded",
    unit: String(job.unit || "Not recorded"),
    tenant: job.tenant || "Tenant name not recorded",
    what: job.what || "Problem not recorded",
    type: job.type || "other",
    tenant_urgent: job.tenantUrgent || "",
    priority: job.priority || "",
    landlord: job.landlord || "",
    quote: job.quote === "" || job.quote === null ? null : Number(job.quote),
    landlord_ok: job.landlordOk || "",
    visits: job.visits || "",
    next_visit: job.nextVisit ? dateOnly(job.nextVisit) : null,
    notice_sent: job.noticeSent ? toStoredTimestamp(job.noticeSent) : null,
    done: job.done ? dateOnly(job.done) : null,
    notes: job.notes || "",
    pets: job.pets || "",
    access_permission: job.accessPermission || "",
    merged_into: job.mergedInto || null,
    source_reports: job.sourceReports?.length
      ? job.sourceReports.map(String).filter(Boolean)
      : job.id
        ? [String(job.id)]
        : [],
    visit_time: job.visitTime || "",
    tenant_status: job.tenantStatus || "",
    duplicate_reviewed: Boolean(job.duplicateReviewed),
  };
}

async function checkDemoAccess() {
  if (!DEMO_ACCESS_TOKEN) return false;
  const { data, error } = await database.rpc("demo_has_access", {
    access_token: DEMO_ACCESS_TOKEN,
  });
  if (error) return false;
  return data === true;
}

async function loadDatabaseData() {
  const { data, error } = await database.from("repairs").select("*").order("reported", { ascending: true });
  if (error) throw error;
  state.jobs = data.map(normalizeJob);
  state.databaseReady = true;
  state.sourceLabel = `Shared database · ${state.jobs.length} rows · ${state.canEdit ? "private edit" : "read only"}`;
}

async function saveWorkspace(jobs = state.jobs) {
  if (!state.canEdit) throw new Error("Open the private Friday link to make changes.");
  const records = Array.isArray(jobs) ? jobs : [jobs];
  state.saving = true;
  try {
    const savedJobs = [];
    for (const job of records) {
      const { data, error } = await database.rpc("demo_save_repair", {
        access_token: DEMO_ACCESS_TOKEN,
        repair_row: jobToDatabaseRow(job),
      });
      if (error) throw error;
      const saved = normalizeJob(Array.isArray(data) ? data[0] : data);
      savedJobs.push(saved);
      const index = state.jobs.findIndex((item) => item.id === job.id);
      if (index >= 0) state.jobs[index] = saved;
    }
    state.databaseReady = true;
    state.sourceLabel = `Shared database · ${state.jobs.length} rows · private edit`;
    return savedJobs;
  } finally {
    state.saving = false;
  }
}

async function createRepair(job) {
  const [saved] = await saveWorkspace([job]);
  if (!saved) throw new Error("The shared database did not return the new repair.");
  const existingIndex = state.jobs.findIndex((item) => item.id === saved.id);
  if (existingIndex >= 0) state.jobs[existingIndex] = saved;
  else state.jobs.push(saved);
  return saved;
}

function renderAfterDatabaseChange() {
  renderActiveView();
  if (state.activeView === "requests") renderQueueTable();
}

function updateShellCounts() {
  const dataState = document.querySelector("#data-state");
  const openCount = document.querySelector("#open-count");
  const approvalCount = document.querySelector("#approval-count");
  if (dataState) dataState.textContent = state.sourceLabel;
  if (openCount) openCount.textContent = metrics().distinctOpen;
  if (approvalCount) approvalCount.textContent = metrics().pendingApprovals;
}

function applyRealtimePayload(payload) {
  const incoming = payload.new?.id ? normalizeJob(payload.new) : null;
  const oldId = String(payload.old?.id || "");
  const currentIndex = incoming
    ? state.jobs.findIndex((job) => job.id === incoming.id)
    : state.jobs.findIndex((job) => job.id === oldId);
  if (payload.eventType === "DELETE") {
    if (currentIndex >= 0) state.jobs.splice(currentIndex, 1);
  } else if (incoming && currentIndex >= 0) {
    state.jobs[currentIndex] = incoming;
  } else if (incoming) {
    state.jobs.push(incoming);
  }
  state.jobs.sort((a, b) => String(a.reported).localeCompare(String(b.reported)));
  state.sourceLabel = `Shared database · ${state.jobs.length} rows · ${state.canEdit ? "private edit" : "read only"}`;
}

let realtimeRenderTimer = null;
function scheduleRealtimeRender() {
  clearTimeout(realtimeRenderTimer);
  realtimeRenderTimer = setTimeout(() => {
    const modalOpen = Boolean(document.querySelector("#modal-root .modal"));
    if (state.formDirty || modalOpen) {
      state.deferredRender = true;
      updateShellCounts();
      return;
    }
    renderAfterDatabaseChange();
  }, 160);
}

function flushDeferredRender() {
  if (!state.deferredRender) return;
  state.deferredRender = false;
  renderAfterDatabaseChange();
}

function subscribeToDatabase() {
  database
    .channel("repairs-live")
    .on("postgres_changes", { event: "*", schema: "public", table: "repairs" }, (payload) => {
      applyRealtimePayload(payload);
      scheduleRealtimeRender();
      if (payload.eventType === "INSERT" && payload.new?.channel === "web form" && state.activeView !== "tenant") {
        showToast("New tenant request received", `Repair #${displayJobId(payload.new.id)} appeared in the shared queue.`);
      }
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        state.databaseReady = true;
        state.sourceLabel = `Shared database · ${state.jobs.length} rows · ${state.canEdit ? "private edit" : "read only"}`;
        updateShellCounts();
      }
      if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) {
        state.sourceLabel = "Shared database connection interrupted";
        updateShellCounts();
      }
    });
}

function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  const text = String(value).trim();
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(text) ? `${text}T12:00:00` : text.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
}

function addHours(value, hours) {
  const date = value instanceof Date ? new Date(value.getTime()) : parseDate(value);
  if (!date) return new Date();
  date.setTime(date.getTime() + Number(hours || 0) * 3600000);
  return date;
}

function dateInputValue(value) {
  const date = value instanceof Date ? value : parseDate(value);
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function timeInputValue(value) {
  const date = value instanceof Date ? value : parseDate(value);
  if (!date) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function datetimeLocalValue(value) {
  const date = value instanceof Date ? value : parseDate(value);
  if (!date) return "";
  return `${dateInputValue(date)}T${timeInputValue(date)}`;
}

function toStoredTimestamp(value) {
  const date = value instanceof Date ? value : parseDate(value);
  if (!date) return null;
  return date.toISOString();
}

function tenantVisitStatus(job) {
  const status = normalizeText(effectiveRecord(job).tenantStatus || job.tenantStatus || "");
  if (status === "confirmed") return { label: "Tenant confirmed", tone: "green" };
  if (status === "pending confirmation" || status === "pending") {
    return { label: "Awaiting tenant confirmation", tone: "amber" };
  }
  if (status === "reschedule") return { label: "Tenant asked to reschedule", tone: "blue" };
  if (status === "completed") return { label: "Visit completed", tone: "green" };
  return null;
}

function dateOnly(value) {
  return dateInputValue(value);
}

function daysBetween(startValue, endValue) {
  const start = parseDate(startValue);
  const end = parseDate(endValue);
  if (!start || !end) return null;
  const startDay = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  return Math.max(0, Math.round((endDay - startDay) / 86400000));
}

function median(values) {
  const clean = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!clean.length) return 0;
  const middle = Math.floor(clean.length / 2);
  return clean.length % 2 ? clean[middle] : (clean[middle - 1] + clean[middle]) / 2;
}

function asOfDate() {
  const testMoment = parseDate(state.testTime);
  if (testMoment) return testMoment;
  const dates = state.jobs
    .flatMap((job) => [parseDate(job.reported), parseDate(job.done)])
    .filter(Boolean)
    .sort((a, b) => b - a);
  return dates[0] || new Date();
}

function displayDate(value, options = {}) {
  const date = parseDate(value);
  if (!date) return "Not recorded";
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: options.year ? "numeric" : undefined,
  }).format(date);
}

function displayDateTime(value) {
  const date = parseDate(value);
  if (!date) return "Not recorded";
  return new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function displayTestDateTime(value) {
  const date = parseDate(value);
  if (!date) return "Test time not set";
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function incidentKey(job) {
  const describedTenant = normalizeText(job.what).match(/\bwriting for ([a-z0-9]+)/)?.[1] || "";
  const tenantKey = describedTenant || normalizeText(job.tenant).replace(/\bper gus\b/g, "").trim().split(" ")[0] || "";
  const key = [job.building, job.unit, tenantKey, job.type].map(normalizeText).join("|");
  return key.replaceAll("|", "") ? key : `job-${job.id}`;
}

function statedMoment() {
  return parseDate(state.testTime) || new Date();
}

function markerValue(job, name) {
  return markerValues(job, name).at(-1) || "";
}

function markerValues(job, name) {
  const pattern = new RegExp(`\\[${name}=([^\\]]+)\\]`, "gi");
  return [...String(job?.notes || "").matchAll(pattern)].map((match) => match[1]);
}

function mutableRecordFields(job) {
  return {
    priority: job.priority || "",
    quote: job.quote ?? "",
    landlordOk: job.landlordOk || "",
    visits: job.visits || "",
    tenantStatus: job.tenantStatus || "",
    done: job.done || "",
  };
}

function stateHistoryNote(job) {
  return `[STATE_PREVIOUS|AT=${state.testTime}|DATA=${encodeURIComponent(JSON.stringify(mutableRecordFields(job)))}]`;
}

function effectiveRecord(job, moment = statedMoment()) {
  const record = mutableRecordFields(job);
  const pattern = /\[STATE_PREVIOUS\|AT=([^|]+)\|DATA=([^\]]+)\]/g;
  [...String(job?.notes || "").matchAll(pattern)]
    .map((match) => {
      try {
        return { at: parseDate(match[1]), data: JSON.parse(decodeURIComponent(match[2])) };
      } catch {
        return null;
      }
    })
    .filter((entry) => entry?.at && entry.at > moment)
    .sort((a, b) => b.at - a.at)
    .forEach((entry) => Object.assign(record, entry.data));
  return applySourceTimeline(job, record, moment);
}

function monthDayMoment(job, value) {
  const match = String(value || "").match(/(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = parseDate(job.reported)?.getFullYear() || statedMoment().getFullYear();
  return new Date(year, Number(match[1]) - 1, Number(match[2]), 0, 0, 0, 0);
}

function applySourceTimeline(job, record, moment) {
  const visits = String(record.visits || "")
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean);
  record.visits = visits
    .filter((entry) => {
      const eventDate = monthDayMoment(job, entry);
      return !eventDate || eventDate <= moment;
    })
    .join("; ");

  if (record.quote) {
    const quotedEntry = visits.find((entry) => /quoted/i.test(entry));
    const quotedAt = monthDayMoment(job, quotedEntry);
    if (quotedAt && quotedAt > moment) record.quote = "";
  }

  const askedMatch = String(record.landlordOk || "").match(/asked\s+(\d{2}-\d{2})/i);
  const askedAt = monthDayMoment(job, askedMatch?.[1]);
  if (askedAt && askedAt > moment) {
    record.landlordOk = "";
  } else if (askedMatch) {
    const decisionMatch = String(record.landlordOk).match(/(?:OK|declined)\s+(\d{2}-\d{2})/i);
    const decisionAt = monthDayMoment(job, decisionMatch?.[1]);
    if (decisionAt && decisionAt > moment) record.landlordOk = `asked ${askedMatch[1]}, no reply`;
  }
  return record;
}

function reportedByStatedTime(job) {
  const reported = parseDate(job.reported);
  return !reported || reported <= statedMoment();
}

function completedMoment(job) {
  const exact = parseDate(markerValue(job, "COMPLETED_AT"));
  if (exact) return exact;
  const done = effectiveRecord(job).done;
  if (!done) return null;
  const date = parseDate(done);
  if (!date) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(done).trim())) date.setHours(23, 59, 59, 999);
  return date;
}

function isDoneAsOf(job, moment = statedMoment()) {
  const completed = completedMoment(job);
  return Boolean(completed && completed <= moment);
}

function isMergedAsOf(job, moment = statedMoment()) {
  if (!job.mergedInto) return false;
  const merged = parseDate(markerValue(job, "MERGED_AT"));
  return !merged || merged <= moment;
}

function jobsAsOfStatedTime() {
  return state.jobs.filter(reportedByStatedTime);
}

function openJobs() {
  return jobsAsOfStatedTime().filter((job) => !isDoneAsOf(job) && !isMergedAsOf(job));
}

const followupPattern =
  /following up|calling again|still waiting|still only|nobody.?s come|same problem|sorry to bother.*again|writing for.*still|still leaking|still broken|it.?s back|it started again|this is happening again|happening again|back again/i;

function priorMatchingRows(job) {
  const reported = parseDate(job.reported);
  if (!reported) return [];
  return state.jobs
    .filter(
      (candidate) =>
        candidate.id !== job.id &&
        incidentKey(candidate) === incidentKey(job) &&
        parseDate(candidate.reported) &&
        parseDate(candidate.reported) < reported,
    )
    .sort((a, b) => parseDate(a.reported) - parseDate(b.reported));
}

function isConservativeFollowup(job) {
  const reviewedAt = parseDate(markerValue(job, "DUPLICATE_REVIEWED_AT"));
  const reviewedAsOf = Boolean(job.duplicateReviewed && (!reviewedAt || reviewedAt <= statedMoment()));
  return (
    !isDoneAsOf(job) &&
    !isMergedAsOf(job) &&
    !reviewedAsOf &&
    followupPattern.test(job.what) &&
    priorMatchingRows(job).length > 0
  );
}

function duplicateGroup(job) {
  if (!job || isDoneAsOf(job) || isMergedAsOf(job) || !reportedByStatedTime(job)) return [];
  const sameIncident = jobsAsOfStatedTime().filter(
    (candidate) =>
      !isDoneAsOf(candidate) &&
      !isMergedAsOf(candidate) &&
      incidentKey(candidate) === incidentKey(job),
  );
  const hasOpenFollowup = sameIncident.some(isConservativeFollowup);
  return hasOpenFollowup ? sameIncident : [];
}

function hasPendingOwner(job) {
  const record = effectiveRecord(job);
  if (!record.quote || Number(record.quote) <= 300) return false;
  return !/\bOK\b/i.test(record.landlordOk) && !/declined/i.test(record.landlordOk);
}

function ownerBlocksWork(job) {
  const record = effectiveRecord(job);
  return Number(record.quote) > 300 && !/\bOK\b/i.test(record.landlordOk);
}

function scheduleHistory(job) {
  const pattern = /\[SCHEDULE_PREVIOUS\|AT=([^|]+)\|DATE=([^|]*)\|TIME=([^|]*)\|NOTICE=([^\]]*)\]/g;
  return [...String(job?.notes || "").matchAll(pattern)].map((match) => ({
    at: parseDate(match[1]),
    date: match[2] === "NONE" ? "" : match[2],
    time: match[3] === "NONE" ? "" : match[3],
    notice: match[4] === "NONE" ? "" : match[4],
  }));
}

function effectiveSchedule(job, moment = statedMoment()) {
  const schedule = {
    date: job.nextVisit || "",
    time: job.visitTime || "",
    notice: job.noticeSent || "",
  };
  scheduleHistory(job)
    .filter((entry) => entry.at && entry.at > moment)
    .sort((a, b) => b.at - a.at)
    .forEach((entry) => {
      schedule.date = entry.date;
      schedule.time = entry.time;
      schedule.notice = entry.notice;
    });
  return schedule;
}

function scheduleHistoryNote(job) {
  return `[SCHEDULE_PREVIOUS|AT=${state.testTime}|DATE=${job.nextVisit || "NONE"}|TIME=${job.visitTime || "NONE"}|NOTICE=${job.noticeSent || "NONE"}]`;
}

function validWrittenNotice(job, moment = statedMoment()) {
  const schedule = effectiveSchedule(job, moment);
  if (!schedule.date || !schedule.notice) return false;
  const notice = parseDate(schedule.notice);
  const visit = parseDate(`${dateOnly(schedule.date)}T${schedule.time || "09:00"}`);
  if (!notice || !visit) return false;
  return visit.getTime() - notice.getTime() >= 86400000;
}

function kestrelEmergencyReason(job) {
  const type = normalizeText(job?.type);
  const description = normalizeText(job?.what);
  if (type === "water coming in") return "water coming in";
  if (type === "no heat") return "no heat";
  if (type === "no power") return "no power";
  if (type === "lockout") return "lockout";
  if (/\b(?:locked out|lockout)\b/.test(description)) return "lockout";
  if (/\b(?:no|without) (?:heat|heating)\b|\bfurnace (?:is )?(?:off|out|not working)\b/.test(description)) return "no heat";
  if (/\bno (?:power|electricity)\b|\bpower (?:is )?(?:out|off)\b/.test(description)) return "no power";
  if (/\b(?:water|rain)\b.{0,35}\b(?:coming|pouring|running|leaking)\b.{0,20}\b(?:in|into|through)\b/.test(description)) {
    return "water coming in";
  }
  return "";
}

function isKestrelEmergency(job) {
  return normalizeText(effectiveRecord(job).priority) === "emergency" && Boolean(kestrelEmergencyReason(job));
}

function nextBusinessDay(value) {
  const date = parseDate(value);
  if (!date) return null;
  do {
    date.setDate(date.getDate() + 1);
  } while (date.getDay() === 0 || date.getDay() === 6);
  date.setHours(17, 0, 0, 0);
  return date;
}

function responseDue(job) {
  return isKestrelEmergency(job) ? parseDate(job.reported) : nextBusinessDay(job.reported);
}

function displayBusinessDeadline(job) {
  const due = responseDue(job);
  if (!due) return "Response time not available";
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(due);
}

function hasRecordedResponse(job) {
  const schedule = effectiveSchedule(job);
  const record = effectiveRecord(job);
  const responseRecorded = markerValues(job, "RESPONDED_AT")
    .map(parseDate)
    .some((value) => value && value <= statedMoment());
  return Boolean(schedule.date || record.visits || record.quote || record.landlordOk || responseRecorded);
}

function stageFor(job) {
  const schedule = effectiveSchedule(job);
  const record = effectiveRecord(job);
  if (isDoneAsOf(job)) return { key: "complete", label: "Complete", tone: "green" };
  if (!String(record.priority || "").trim()) return { key: "review", label: "Needs review", tone: "purple" };
  if (isKestrelEmergency(job)) return { key: "emergency", label: "Emergency · on-call", tone: "red" };
  if (duplicateGroup(job).length > 1) return { key: "duplicate", label: "Possible duplicate", tone: "red" };
  if (hasPendingOwner(job)) return { key: "approval", label: "Waiting on owner", tone: "amber" };
  if (ownerBlocksWork(job)) return { key: "declined", label: "Owner declined", tone: "red" };
  if (schedule.date && !validWrittenNotice(job)) return { key: "notice", label: "Needs written notice", tone: "red" };
  if (schedule.date) return { key: "scheduled", label: "Scheduled", tone: "green" };
  if (record.tenantStatus === "reschedule") return { key: "reschedule", label: "Needs reschedule", tone: "blue" };
  return { key: "open", label: "Needs next action", tone: "blue" };
}

function nextActionFor(job) {
  const stage = stageFor(job);
  const schedule = effectiveSchedule(job);
  if (stage.key === "review") return `Kofi assesses priority; normal response due ${displayBusinessDeadline(job)}`;
  if (stage.key === "emergency") return `Gus on-call alert prepared for same-day response: ${kestrelEmergencyReason(job)}`;
  if (stage.key === "duplicate") return `Kofi reviews ${duplicateGroup(job).length} reports before any merge`;
  if (stage.key === "approval") {
    const quote = effectiveRecord(job).quote;
    return `Waiting for ${job.landlord || "owner"} on ${quote ? `$${quote}` : "quote"}`;
  }
  if (stage.key === "declined") return "Owner declined this repair; do not order parts or schedule this plan";
  if (stage.key === "notice") return "Record 24 hours’ written notice before Gus attends";
  if (stage.key === "scheduled") {
    const visitCopy = `Visit ${displayDate(schedule.date)}${schedule.time ? ` at ${schedule.time}` : ""}`;
    const tenantStatus = tenantVisitStatus(job);
    if (tenantStatus?.label === "Tenant confirmed") return `${visitCopy} · tenant confirmed`;
    if (tenantStatus?.label === "Awaiting tenant confirmation") return `${visitCopy} · awaiting tenant confirmation`;
    return visitCopy;
  }
  if (stage.key === "reschedule") return "Kofi chooses the next visit time";
  if (!hasRecordedResponse(job)) {
    const due = responseDue(job);
    return due && statedMoment() > due
      ? `Response overdue since ${displayBusinessDeadline(job)}`
      : `Respond by ${displayBusinessDeadline(job)} (next business day)`;
  }
  return "Choose and record the next action";
}

function metrics() {
  const asOfJobs = jobsAsOfStatedTime();
  const completedNormal = asOfJobs.filter(
    (job) => isDoneAsOf(job) && normalizeText(effectiveRecord(job).priority) === "normal" && parseDate(job.reported),
  );
  const normalDays = completedNormal.map((job) => daysBetween(job.reported, completedMoment(job)));
  const failedPattern = /no one home|tenant not expecting me|could not get in|dog,\s*couldn.?t go in/i;
  const failedAccessJobs = asOfJobs.filter((job) => failedPattern.test(effectiveRecord(job).visits));
  const withFailed = completedNormal
    .filter((job) => failedPattern.test(effectiveRecord(job).visits))
    .map((job) => daysBetween(job.reported, completedMoment(job)));
  const withoutFailed = completedNormal
    .filter((job) => !failedPattern.test(effectiveRecord(job).visits))
    .map((job) => daysBetween(job.reported, completedMoment(job)));
  const emergencies = asOfJobs.filter((job) => normalizeText(effectiveRecord(job).priority) === "emergency");
  const emergenciesWithinDay = emergencies.filter(emergencyRespondedSameDay);
  const open = openJobs();
  const duplicateSets = new Map();
  open.forEach((job) => {
    const group = duplicateGroup(job);
    if (group.length > 1) {
      const key = group.map((item) => item.id).sort().join("|");
      duplicateSets.set(key, group.length);
    }
  });
  const duplicateReduction = [...duplicateSets.values()].reduce((sum, length) => sum + length - 1, 0);
  const distinctOpen = Math.max(0, open.length - duplicateReduction);
  const pendingApprovals = asOfJobs.filter(hasPendingOwner);
  return {
    completedNormal: completedNormal.length,
    normalMedian: median(normalDays),
    normalWithinTwo: normalDays.filter((days) => days <= 2).length,
    failedAccessRows: failedAccessJobs.length,
    failedMedian: median(withFailed),
    noFailedMedian: median(withoutFailed),
    emergencies: emergencies.length,
    emergenciesWithinDay: emergenciesWithinDay.length,
    distinctOpen,
    openRows: open.length,
    pendingApprovals: pendingApprovals.length,
  };
}

function emergencyRespondedSameDay(job) {
  const reported = parseDate(job.reported);
  if (!reported) return false;
  const respondedSameDay = markerValues(job, "RESPONDED_AT")
    .map(parseDate)
    .some((value) => value && value <= statedMoment() && dateOnly(value) === dateOnly(reported));
  if (respondedSameDay) return true;
  const completed = completedMoment(job);
  if (/on[\s-]?call/i.test(effectiveRecord(job).visits)) {
    return Boolean(completed && completed <= statedMoment() && dateOnly(completed) === dateOnly(reported));
  }
  return Boolean(completed && completed <= statedMoment() && dateOnly(completed) === dateOnly(reported));
}

function ownerAskedDate(job) {
  const match = String(effectiveRecord(job).landlordOk).match(/asked\s+(\d{2})-(\d{2})/i);
  if (!match) return null;
  const year = parseDate(job.reported)?.getFullYear() || 2026;
  return new Date(year, Number(match[1]) - 1, Number(match[2]), 12);
}

function ownerOkDate(job) {
  const match = String(effectiveRecord(job).landlordOk).match(/OK\s+(\d{2})-(\d{2})/i);
  if (!match) return null;
  const year = parseDate(job.reported)?.getFullYear() || 2026;
  return new Date(year, Number(match[1]) - 1, Number(match[2]), 12);
}

function approvalStats() {
  const quoted = jobsAsOfStatedTime().filter((job) => Number(effectiveRecord(job).quote) > 300);
  const pending = quoted.filter(hasPendingOwner);
  const repliedDays = quoted
    .map((job) => {
      const asked = ownerAskedDate(job);
      const ok = ownerOkDate(job);
      return asked && ok ? daysBetween(asked, ok) : null;
    })
    .filter((value) => value !== null);
  const completedCycles = quoted
    .filter(isDoneAsOf)
    .map((job) => daysBetween(job.reported, completedMoment(job)));
  return {
    quoted,
    pending,
    replyAverage: repliedDays.length
      ? (repliedDays.reduce((sum, value) => sum + value, 0) / repliedDays.length).toFixed(1)
      : "0",
    completedMedian: median(completedCycles),
  };
}

function renderShell() {
  document.body.className = "";
  document.body.innerHTML = `
    <a class="skip-link" href="#main-content">Skip to content</a>
    <div class="app">
      <aside class="sidebar" id="main-nav" aria-label="Main navigation">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">K</div>
          <div><strong>Kestrel</strong><span>Repair Desk</span></div>
        </div>
        <nav class="nav">
          ${navButton("overview", "⌂", "Overview")}
          ${navButton("requests", "≡", "Repair queue", "open-count")}
          ${navButton("tenant", "＋", "Report a repair")}
          ${navButton("visits", "✦", "Visit planning")}
          ${navButton("gus", "☀", "Gus morning list")}
          ${navButton("approvals", "$", "Owner approvals", "approval-count")}
          ${navButton("data", "⇩", "Data backup")}
        </nav>
        <div class="scope-card">
          <strong>${state.canEdit ? "Private Friday workspace" : "Public read-only view"}</strong>
          <p>${state.canEdit ? "This private link can update shared demonstration records." : "Use the private Friday link to complete tasks or change records."} No real messages are sent.</p>
        </div>
        <div class="profile">
          <div class="avatar" aria-hidden="true">KM</div>
          <div><strong>Kofi Mensah</strong><span>${state.canEdit ? "Private edit access" : "Viewing only"}</span></div>
        </div>
      </aside>
      <button class="nav-backdrop" type="button" data-action="close-nav" aria-label="Close navigation"></button>
      <div class="shell">
        <header class="topbar">
          <button class="mobile-menu" type="button" aria-label="Open navigation" aria-controls="main-nav" aria-expanded="false">☰</button>
          <div class="page-heading"><p class="eyebrow">One workspace · enter each request once</p><h1 id="page-title"></h1></div>
          <div class="topbar-actions">
            <label class="test-clock">
              <span>Test date & time</span>
              <input id="test-time" type="datetime-local" value="${escapeHtml(state.testTime)}" aria-describedby="test-time-help" />
              <small id="test-time-help">Use the time stated in the task</small>
            </label>
            <span class="data-state" id="data-state"></span>
            <button class="button-quiet" type="button" data-action="download-csv">Export CSV</button>
            ${state.canEdit ? `<button class="button" type="button" data-action="new-request">Add request</button>` : `<span class="access-pill">Read only</span>`}
          </div>
        </header>
        <main id="main-content"><div id="view-container"></div></main>
      </div>
    </div>
    <div id="modal-root"></div>
    <div class="toast-region" aria-live="polite" aria-atomic="true"></div>
  `;
}

function navButton(view, icon, label, countId = "") {
  return `
    <button class="nav-button" type="button" data-view="${view}">
      <span class="nav-icon" aria-hidden="true">${icon}</span>
      <span>${label}</span>
      ${countId ? `<span class="nav-badge" id="${countId}">0</span>` : ""}
    </button>
  `;
}

function renderActiveView() {
  const title = document.querySelector("#page-title");
  const container = document.querySelector("#view-container");
  if (!title || !container) return;
  title.textContent = viewTitles[state.activeView];
  document.querySelectorAll(".nav-button").forEach((button) => {
    const active = button.dataset.view === state.activeView;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  document.querySelector("#data-state").textContent = state.sourceLabel;
  document.querySelector("#open-count").textContent = metrics().distinctOpen;
  document.querySelector("#approval-count").textContent = metrics().pendingApprovals;

  const views = {
    overview: renderOverview,
    requests: renderRequests,
    tenant: renderTenantForm,
    visits: renderVisits,
    gus: renderGusMorningList,
    approvals: renderApprovals,
    data: renderData,
  };
  container.innerHTML = `<section class="view active">${views[state.activeView]()}</section>`;
}

function renderAccessRequired(title, copy) {
  return `
    <div class="panel access-panel">
      <div class="access-lock" aria-hidden="true">⌁</div>
      <p class="eyebrow">Protected shared workspace</p>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(copy)}</p>
      <p class="access-help">For Friday, open the private link supplied by the builder. The access code is already inside that link, so there is no login or setup.</p>
    </div>
  `;
}

function renderOverview() {
  const values = metrics();
  const owner = approvalStats();
  const actions = overviewActions();
  return `
    <section class="role-start" aria-labelledby="role-start-title">
      <div>
        <p class="eyebrow">Start your task</p>
        <h2 id="role-start-title">Who are you acting as?</h2>
        <p>Choose your Kestrel person. No login, password or email inbox is needed.</p>
      </div>
      <div class="role-grid">
        ${roleStartButton("tenant", "T", "Tenant", "Report a repair")}
        ${roleStartButton("requests", "K", "Kofi", "Review the repair queue")}
        ${roleStartButton("gus", "G", "Gus", "Read the morning list")}
        ${roleStartButton("approvals", "M", "Marie", "Check owner delays")}
      </div>
    </section>
    <div class="banner">
      <div class="banner-icon" aria-hidden="true">!</div>
      <div>
        <strong>Written notice is a required visit check</strong>
        <p>Gus must see that 24 hours’ written notice was sent. Tenant confirmation is tracked separately.</p>
      </div>
      <button class="button-text" type="button" data-view="visits">Plan a visit →</button>
    </div>
    <div class="metric-grid" aria-label="Repair metrics">
      ${metricCard("Distinct open jobs", values.distinctOpen, `${values.openRows} open rows before possible duplicates are grouped`, "↗")}
      ${metricCard("Normal repair time", `${values.normalMedian} days`, `report-to-done median; ${values.normalWithinTwo}/${values.completedNormal} within 2 days`, "◷")}
      ${metricCard("Rows with failed access", values.failedAccessRows, "no one home, not expecting Gus, or dog", "⌂")}
      ${metricCard("Emergency response", `${values.emergenciesWithinDay} / ${values.emergencies}`, "same-day response recorded", "✓")}
    </div>
    <div class="dashboard-grid">
      <article class="panel panel-pad">
        <div class="panel-heading">
          <div><p class="eyebrow">Start here</p><h2>Jobs needing a next action</h2></div>
          <button class="button-text" type="button" data-view="requests">See the full queue →</button>
        </div>
        <div class="action-list">
          ${actions.length ? actions.map(renderOverviewAction).join("") : `<p style="padding-top:18px">No open actions in this workspace.</p>`}
        </div>
      </article>
      <aside class="panel panel-pad">
        <div class="panel-heading"><div><p class="eyebrow">What the records show</p><h2>Separate the reasons for waiting</h2></div></div>
        <div class="breakdown">
          ${breakdownRow("Repairs with failed access", `${values.failedMedian} day median`, values.failedMedian, Math.max(values.failedMedian, owner.completedMedian, 1))}
          ${breakdownRow("No recorded failed access", `${values.noFailedMedian} day median`, values.noFailedMedian, Math.max(values.failedMedian, owner.completedMedian, 1))}
          ${breakdownRow("Completed quoted repairs", `${owner.completedMedian} day median`, owner.completedMedian, Math.max(values.failedMedian, owner.completedMedian, 1))}
        </div>
        <div class="evidence-note"><span>i</span><p>The 10-day figure measures the tenant’s full wait from report to done. Failed access and owner approval remain visible instead of being removed.</p></div>
      </aside>
    </div>
  `;
}

function roleStartButton(view, initial, person, task) {
  return `
    <button class="role-card" type="button" data-view="${view}">
      <span class="role-initial" aria-hidden="true">${initial}</span>
      <span><strong>${person}</strong><small>${task}</small></span>
      <span class="role-arrow" aria-hidden="true">→</span>
    </button>
  `;
}

function metricCard(label, value, note, symbol) {
  return `
    <article class="metric-card">
      <div class="metric-label"><span>${escapeHtml(label)}</span><span class="metric-symbol" aria-hidden="true">${symbol}</span></div>
      <strong class="metric-value">${escapeHtml(value)}</strong>
      <p>${escapeHtml(note)}</p>
    </article>
  `;
}

function breakdownRow(label, valueLabel, value, maximum) {
  const width = Math.max(5, Math.round((Number(value) / Number(maximum || 1)) * 100));
  return `
    <div class="breakdown-row">
      <header><span>${escapeHtml(label)}</span><strong>${escapeHtml(valueLabel)}</strong></header>
      <div class="track"><span style="width:${width}%"></span></div>
    </div>
  `;
}

function overviewActions() {
  const jobs = openJobs();
  const duplicate =
    jobs.find((job) => job.id === "90" && duplicateGroup(job).length > 1) ||
    jobs.find((job) => duplicateGroup(job).length > 1);
  const review = jobs.find((job) => !effectiveRecord(job).priority);
  const pending = jobs
    .filter(hasPendingOwner)
    .sort((a, b) => (ownerAskedDate(a) || asOfDate()) - (ownerAskedDate(b) || asOfDate()))[0];
  const notice = jobs.find((job) => job.nextVisit && !validWrittenNotice(job));
  const selected = [duplicate, review, pending, notice].filter(Boolean);
  return [...new Map(selected.map((job) => [job.id, job])).values()].slice(0, 4);
}

function renderOverviewAction(job) {
  const stage = stageFor(job);
  const action = !state.canEdit
    ? "view-job"
    : stage.key === "duplicate"
      ? "review-duplicate"
      : stage.key === "approval"
        ? "owner-brief"
        : stage.key === "notice"
          ? "schedule-job"
          : stage.key === "review"
            ? "review-priority"
            : "view-job";
  return `
    <div class="action-row">
      <div class="job-number">${escapeHtml(displayJobId(job.id))}</div>
      <div>
        <div class="action-title"><strong>${escapeHtml(job.tenant)} · ${escapeHtml(job.what)}</strong><span class="badge ${stage.tone}">${stage.label}</span></div>
        <p>${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)}</p>
        <div class="action-meta"><span>Reported ${displayDate(job.reported)}</span><span>${escapeHtml(nextActionFor(job))}</span></div>
      </div>
      <button class="small-button" type="button" data-action="${action}" data-id="${escapeHtml(job.id)}">Open</button>
    </div>
  `;
}

function renderRequests() {
  return `
    <div class="section-intro">
      <div>
        <p class="eyebrow">One request entered once</p>
        <h2>Repair queue</h2>
        <p>Blank priority never removes a request. Possible matches are flagged, and Kofi decides whether to merge them.</p>
      </div>
      <div class="section-actions">
        <button class="button-quiet" type="button" data-action="filter-duplicates">Possible duplicates</button>
        ${state.canEdit ? `<button class="button" type="button" data-action="new-request">Add request</button>` : ""}
      </div>
    </div>
    <div class="filter-bar">
      <label class="search"><span class="sr-only">Search repairs</span><input id="queue-search" type="search" value="${escapeHtml(state.search)}" placeholder="Search tenant, building or problem" /></label>
      <label><span class="sr-only">Filter by stage</span>
        <select id="queue-filter">
          ${filterOption("all", "All open jobs")}
          ${filterOption("emergency", "Emergency · on-call")}
          ${filterOption("review", "Needs review")}
          ${filterOption("duplicate", "Possible duplicates")}
          ${filterOption("approval", "Waiting on owner")}
          ${filterOption("notice", "Needs written notice")}
          ${filterOption("scheduled", "Scheduled")}
          ${filterOption("open", "Needs next action")}
        </select>
      </label>
      <div class="filter-count"><strong id="queue-count">0</strong> rows shown</div>
    </div>
    <div class="table-wrap" id="queue-table-container"></div>
  `;
}

function filterOption(value, label) {
  return `<option value="${value}" ${state.statusFilter === value ? "selected" : ""}>${label}</option>`;
}

function renderQueueTable() {
  const container = document.querySelector("#queue-table-container");
  if (!container) return;
  const query = normalizeText(state.search);
  const jobs = openJobs()
    .filter((job) => {
      const haystack = normalizeText([job.id, job.tenant, job.building, job.unit, job.what, job.type].join(" "));
      const stage = stageFor(job);
      return (!query || haystack.includes(query)) && (state.statusFilter === "all" || stage.key === state.statusFilter);
    })
    .sort((a, b) => {
      const rank = { emergency: 0, review: 1, duplicate: 2, approval: 3, notice: 4, reschedule: 5, open: 6, scheduled: 7 };
      return (rank[stageFor(a).key] ?? 9) - (rank[stageFor(b).key] ?? 9) || String(a.reported).localeCompare(String(b.reported));
    });

  container.innerHTML = `
    <table>
      <thead><tr><th scope="col">Job</th><th scope="col">Tenant and issue</th><th scope="col">Stage</th><th scope="col">Age</th><th scope="col">Next action</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
      <tbody>
        ${jobs.length ? jobs.map(renderQueueRow).join("") : `<tr><td colspan="6">No open requests match this filter.</td></tr>`}
      </tbody>
    </table>
  `;
  const count = document.querySelector("#queue-count");
  if (count) count.textContent = jobs.length;
}

function renderQueueRow(job) {
  const stage = stageFor(job);
  const visitStatus = tenantVisitStatus(job);
  const age = daysBetween(job.reported, asOfDate());
  const ageLabel = age === null ? "Not available" : `${age} ${age === 1 ? "day" : "days"}`;
  const action = !state.canEdit
    ? "view-job"
    : stage.key === "duplicate"
      ? "review-duplicate"
      : stage.key === "approval"
        ? "owner-brief"
        : stage.key === "review"
          ? "review-priority"
          : "view-job";
  return `
    <tr>
      <td class="queue-id" data-label="Job"><strong>#${escapeHtml(displayJobId(job.id))}</strong></td>
      <td class="job-cell" data-label="Tenant and issue"><strong>${escapeHtml(job.tenant)}</strong><span>${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)} · ${escapeHtml(job.what)}</span></td>
      <td class="stage-cell" data-label="Stage"><span class="badge ${stage.tone}">${stage.label}</span>${
        visitStatus ? `<span class="badge ${visitStatus.tone}" style="margin-left:6px">${escapeHtml(visitStatus.label)}</span>` : ""
      }</td>
      <td class="age-cell" data-label="Age"><strong>${ageLabel}</strong><span>since reported</span></td>
      <td class="next-cell" data-label="Next action">${escapeHtml(nextActionFor(job))}</td>
      <td class="queue-action"><div class="row-actions"><button class="small-button" type="button" data-action="${action}" data-id="${escapeHtml(job.id)}">${state.canEdit && ["duplicate", "review"].includes(stage.key) ? "Review" : "Open"}</button></div></td>
    </tr>
  `;
}

function renderTenantForm() {
  if (!state.canEdit) {
    return renderAccessRequired("Private link required to submit a repair", "The public page can be viewed safely, but it cannot add or change shared records.");
  }
  if (state.tenantReceipt) {
    const receipt =
      typeof state.tenantReceipt === "object"
        ? state.tenantReceipt
        : { id: state.tenantReceipt, emergency: false, reason: "", due: "" };
    return `
      <div class="panel success-panel ${receipt.emergency ? "emergency-receipt" : ""}">
        <div class="success-mark">${receipt.emergency ? "!" : "✓"}</div>
        <p class="eyebrow">${receipt.emergency ? "Emergency rule matched" : "Request received in this demonstration"}</p>
        <h2>${receipt.emergency ? "Gus on-call alert prepared" : `Reference #${escapeHtml(displayJobId(receipt.id))}`}</h2>
        <p>${
          receipt.emergency
            ? `Reference #${escapeHtml(displayJobId(receipt.id))} was added once to Kofi’s queue as “Emergency · on-call” for a same-day response because it reports ${escapeHtml(receipt.reason)}. This is simulated; no real alert was sent.`
            : `The request appeared once in Kofi’s queue as “Needs review.” Kestrel’s normal-response deadline is ${escapeHtml(receipt.due || "the next business day")}. No real message was sent.`
        }</p>
        <button class="button" type="button" data-action="another-tenant-report">Report another problem</button>
      </div>
    `;
  }
  return `
    <div class="section-intro">
      <div><p class="eyebrow">Optional tenant channel</p><h2>Report a repair</h2><p>This form adds one request directly to Kofi’s queue. Phone and voicemail remain available for tenants who cannot use it.</p></div>
      <span class="badge purple">No account or app download</span>
    </div>
    ${renderTenantVisitActions()}
    <div class="form-layout">
      <form class="panel form-card" id="tenant-report-form">
        <header><h2>Tell Kestrel what is wrong</h2><p>For this simulated tool, use demonstration information only.</p></header>
        <div class="form-grid">
          <label class="field">Your name<input name="tenant" required autocomplete="name" placeholder="Example: Tasha Morrison" /></label>
          <label class="field">Best contact method<select name="contact"><option>Phone</option><option>Email</option><option>Text</option></select></label>
          <label class="field">Building address<input name="building" required placeholder="Example: 41 Harlow St" /></label>
          <label class="field">Unit<input name="unit" required placeholder="Example: 6" /></label>
          <label class="field">Type of problem<select name="type"><optgroup label="Emergency — same-day on-call"><option value="water coming in">Water coming into the home</option><option value="no heat">No heat anywhere</option><option value="no power">No power</option><option value="lockout">Locked out</option></optgroup><optgroup label="Other repairs"><option value="plumbing" selected>Plumbing</option><option value="heat">Heating problem, but some heat remains</option><option value="electrical">Electrical problem, but some power remains</option><option value="appliance">Appliance</option><option value="door/lock">Door or lock repair, but not locked out</option><option value="pests">Pests</option><option value="other">Other</option></optgroup></select></label>
          <label class="field">Pets at the unit?<select name="pets"><option value="No pets reported">No</option><option value="Pet at unit">Yes</option><option value="Not answered">Prefer not to say</option></select></label>
          <label class="field full">What is happening?<textarea name="what" required placeholder="Describe the problem and where it is"></textarea></label>
          <div class="info-note emergency-rule-note field full"><span>!</span><p><strong>Emergency rule:</strong> Water coming in, no heat, no power or a lockout goes straight to Gus’s simulated on-call list for a same-day response.</p></div>
          <fieldset class="field full" style="border:0;padding:0;margin:0">
            <legend>May Gus enter if nobody is home?</legend>
            <div class="radio-line">
              <label class="radio-card"><input type="radio" name="access" value="Yes, permission recorded" required /> Yes</label>
              <label class="radio-card"><input type="radio" name="access" value="No, arrange access" required /> No</label>
              <label class="radio-card"><input type="radio" name="access" value="Kofi must confirm" required /> Call me first</label>
            </div>
          </fieldset>
        </div>
        <div class="form-actions"><button class="button" type="submit">Send repair request</button></div>
      </form>
      <aside class="panel channel-card">
        <div class="channel-card-heading">
          <div class="channel-heading-icon" aria-hidden="true">${channelIcon("routes")}</div>
          <div><p class="eyebrow">Other ways to report</p><h2>The form is not the only route</h2></div>
        </div>
        <p class="channel-intro">Tenants can still use the reporting method that works for them. Kofi records each problem once in the same shared queue.</p>
        <div class="channel-list">
          ${channelRow("phone", "Phone", "Kofi records the call directly in the queue.")}
          ${channelRow("voicemail", "Voicemail", "Kofi listens, then adds it to the same queue.")}
          ${channelRow("email", "Email", "The email is kept as the original source.")}
          ${channelRow("emergency", "Emergency line", "For water coming in, no heat, no power or lockout.", true)}
        </div>
        <div class="channel-note"><span aria-hidden="true">${channelIcon("check")}</span><p>Whichever route is used, the repair appears in one place and does not need to be typed twice.</p></div>
      </aside>
    </div>
  `;
}

function renderTenantVisitActions() {
  const scheduled = openJobs()
    .map((job) => ({ job, schedule: effectiveSchedule(job) }))
    .filter(({ job, schedule }) => schedule.date && validWrittenNotice(job) && dateOnly(schedule.date) >= dateOnly(state.testTime))
    .sort((a, b) => `${a.schedule.date}T${a.schedule.time || "09:00"}`.localeCompare(`${b.schedule.date}T${b.schedule.time || "09:00"}`));
  const resultJob = state.jobs.find((job) => job.id === state.selectedJobId);
  const result = state.lastReply
    ? `<div class="tenant-action-result"><strong>${
        state.lastReply === "confirm" ? "Visit confirmed" : state.lastReply === "cancel" ? "Cancellation recorded" : "Change requested"
      }</strong><p>${
        state.lastReply === "confirm"
          ? "Kofi can see “Tenant confirmed” on this repair in the queue and repair details."
          : `Kofi will rebook the existing repair.${gusAlertPreparedAsOf(resultJob) ? " Gus’s exception alert was prepared because his morning list had already been sent." : " No extra Gus text was needed before the morning list."}`
      }</p></div>`
    : "";
  if (!scheduled.length && !result) return "";
  return `
    <section class="panel tenant-visits" aria-labelledby="tenant-visits-title">
      <div>
        <p class="eyebrow">Already have a visit?</p>
        <h2 id="tenant-visits-title">Confirm, change or cancel</h2>
        <p>Choose the matching demonstration visit. The change stays on the same repair.</p>
      </div>
      ${result}
      <div class="tenant-visit-list">
        ${scheduled
          .map(
            ({ job, schedule }) => `
              <article>
                <div><strong>${escapeHtml(job.tenant)}</strong><span>${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)}</span></div>
                <div><strong>${escapeHtml(displayDate(schedule.date))} · ${escapeHtml(schedule.time || "09:00")}</strong><span>${escapeHtml(job.what)}</span></div>
                <div class="tenant-visit-actions">
                  <button class="small-button" type="button" data-action="tenant-reply" data-reply="confirm" data-id="${escapeHtml(job.id)}">Confirm</button>
                  <button class="small-button" type="button" data-action="tenant-reply" data-reply="change" data-id="${escapeHtml(job.id)}">Change</button>
                  <button class="small-button" type="button" data-action="tenant-reply" data-reply="cancel" data-id="${escapeHtml(job.id)}">Cancel</button>
                </div>
              </article>
            `,
          )
          .join("")}
      </div>
    </section>
  `;
}

function channelIcon(name) {
  const icons = {
    routes: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h4v4H5zM15 5h4v4h-4zM10 15h4v4h-4zM7 9v2a2 2 0 0 0 2 2h2m6-4v2a2 2 0 0 1-2 2h-2"/></svg>`,
    phone: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.2 3.8 10 8.1 7.7 9.5a14.6 14.6 0 0 0 6.8 6.8l1.4-2.3 4.3 1.8v3a2 2 0 0 1-2 2A15 15 0 0 1 3.2 5.8a2 2 0 0 1 2-2h3Z"/></svg>`,
    voicemail: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6.5" cy="12" r="3.5"/><circle cx="17.5" cy="12" r="3.5"/><path d="M6.5 15.5h11"/></svg>`,
    email: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>`,
    emergency: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4.5 6v5.3c0 4.7 3.2 8.1 7.5 9.7 4.3-1.6 7.5-5 7.5-9.7V6L12 3Z"/><path d="M12 8v7m-3.5-3.5h7"/></svg>`,
    check: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>`,
  };
  return icons[name] || icons.routes;
}

function channelRow(icon, title, copy, urgent = false) {
  return `<div class="channel-row ${urgent ? "emergency" : ""}"><span class="channel-icon">${channelIcon(icon)}</span><div class="channel-copy"><strong>${title}</strong><span>${copy}</span></div>${urgent ? `<span class="channel-tag">Urgent</span>` : ""}</div>`;
}

function renderVisits() {
  if (!state.canEdit) {
    return renderAccessRequired("Private link required to plan visits", "Visit schedules and message previews can only be changed from the protected Friday workspace.");
  }
  const candidates = openJobs().filter((job) => !ownerBlocksWork(job) && String(effectiveRecord(job).priority || "").trim());
  if (!state.selectedJobId || !candidates.some((job) => job.id === state.selectedJobId)) {
    state.selectedJobId = candidates.find((job) => job.id === "90")?.id || candidates[0]?.id || null;
  }
  const job = state.jobs.find((item) => item.id === state.selectedJobId);
  if (!job) return `<div class="panel panel-pad"><h2>No repair is ready to schedule</h2><p>Owner approval jobs remain paused.</p></div>`;
  const notice = scheduleNoticeStatus();
  const preview = messagePreview(job);
  return `
    <div class="section-intro">
      <div><p class="eyebrow">Simple messages · no Gus app</p><h2>Plan a visit</h2><p>Kofi schedules the job once. The tenant gets the visit details, and Gus receives one morning list plus an urgent cancellation text only when needed.</p></div>
      <span class="badge purple">Messages are simulated</span>
    </div>
    <div class="schedule-layout">
      <form class="panel schedule-card" id="schedule-form">
        <div class="panel-heading">
          <div><p class="eyebrow">Selected repair</p><h2>${escapeHtml(job.tenant)} · ${escapeHtml(job.what)}</h2></div>
          <span class="badge ${stageFor(job).tone}">${stageFor(job).label}</span>
        </div>
        <div class="form-grid">
          <label class="field full">Repair<select id="schedule-job-select">${candidates.map((candidate) => `<option value="${escapeHtml(candidate.id)}" ${candidate.id === job.id ? "selected" : ""}>#${escapeHtml(displayJobId(candidate.id))} · ${escapeHtml(candidate.tenant)} · ${escapeHtml(candidate.what)}</option>`).join("")}</select></label>
        </div>
        <div class="job-summary">
          <div><span>Address</span><strong>${escapeHtml(job.building)}, Unit ${escapeHtml(job.unit)}</strong></div>
          <div><span>Access</span><strong>${escapeHtml(job.accessPermission || "Kofi must confirm")}</strong></div>
          <div><span>Pets</span><strong>${escapeHtml(job.pets || "Not recorded")}</strong></div>
          <div><span>Last visit</span><strong>${escapeHtml(effectiveRecord(job).visits || "No visit recorded")}</strong></div>
        </div>
        <div class="form-grid">
          <label class="field">Visit date<input id="visit-date" type="date" required value="${escapeHtml(state.scheduleDraft.date)}" /></label>
          <label class="field">Start time<input id="visit-time" type="time" required value="${escapeHtml(state.scheduleDraft.time)}" /></label>
          <label class="field">Arrival window<select id="visit-window"><option ${state.scheduleDraft.window === "1 hour" ? "selected" : ""}>1 hour</option><option ${state.scheduleDraft.window === "2 hours" ? "selected" : ""}>2 hours</option><option ${state.scheduleDraft.window === "Morning" ? "selected" : ""}>Morning</option><option ${state.scheduleDraft.window === "Afternoon" ? "selected" : ""}>Afternoon</option></select></label>
          <label class="field">Written notice sent<input id="notice-time" type="datetime-local" required value="${escapeHtml(state.scheduleDraft.notice)}" /><small>This records the date; it does not replace Kofi’s notice paperwork.</small></label>
        </div>
        <div class="notice-check ${notice.valid ? "valid" : ""}" id="notice-check">
          <span aria-hidden="true">${notice.valid ? "✓" : "!"}</span>
          <div><strong>${notice.title}</strong><p>${notice.copy}</p></div>
        </div>
        <div class="form-actions"><button class="button" type="submit">Save schedule and prepare messages</button></div>
      </form>
      <div class="message-column">
        ${messageCard("T", job.tenant, "Tenant visit message", preview.tenant, false)}
        ${messageCard("G", "Gus", "One morning text", preview.gus, true)}
        ${state.lastReply ? renderReplyResult(state.lastReply) : ""}
      </div>
    </div>
  `;
}

function renderGusMorningList() {
  const testMoment = parseDate(state.testTime);
  const testDay = dateOnly(testMoment);
  const morningMoment = parseDate(`${testDay}T08:00`);
  const snapshotMoment = testMoment && morningMoment && testMoment < morningMoment ? testMoment : morningMoment;
  const onCall = openJobs()
    .filter(
      (job) =>
        isKestrelEmergency(job) &&
        dateOnly(job.reported) === testDay &&
        (!testMoment || !parseDate(job.reported) || parseDate(job.reported) <= testMoment),
    )
    .sort((a, b) => String(a.reported).localeCompare(String(b.reported)));
  const cancellations = cancellationAlertsForDay(testDay);
  const cancelledIds = new Set(cancellations.map(({ job }) => job.id));
  const scheduled = jobsAsOfStatedTime()
    .filter(
      (job) =>
        (!parseDate(job.reported) || !snapshotMoment || parseDate(job.reported) <= snapshotMoment) &&
        !isDoneAsOf(job, snapshotMoment) &&
        !isMergedAsOf(job, snapshotMoment),
    )
    .map((job) => ({ job, schedule: effectiveSchedule(job, snapshotMoment) }))
    .filter(({ schedule }) => schedule.date && dateOnly(schedule.date) === testDay)
    .sort((a, b) => String(a.schedule.time || "09:00").localeCompare(String(b.schedule.time || "09:00")));
  const ready = scheduled.filter(({ job }) => validWrittenNotice(job, snapshotMoment));
  const actionableReady = ready.filter(({ job }) => !cancelledIds.has(job.id));
  const held = scheduled.filter(({ job }) => !validWrittenNotice(job, snapshotMoment) && !cancelledIds.has(job.id));
  const nextJob = actionableReady.find(({ schedule }) => {
    const visit = parseDate(`${testDay}T${schedule.time || "09:00"}`);
    return visit && testMoment && visit >= testMoment;
  });

  return `
    <div class="section-intro">
      <div>
        <p class="eyebrow">One morning text · no Gus login</p>
        <h2>Gus’s morning list</h2>
        <p>This is the information Gus receives by text. He only needs the time, address, unit and problem.</p>
      </div>
      <span class="badge purple">${escapeHtml(displayTestDateTime(state.testTime))}</span>
    </div>
    <div class="gus-layout">
      <section class="phone-preview" aria-labelledby="gus-text-title">
        <div class="phone-top"><span>Messages</span><strong>Gus</strong><span>Now</span></div>
        <div class="phone-body">
          ${
            onCall.length
              ? `<div class="on-call-alert"><strong>ON-CALL · SAME DAY</strong><div>${onCall.map(gusOnCallLine).join("")}</div><small>${onCall.length} simulated emergency alert${onCall.length === 1 ? "" : "s"}</small></div>`
              : ""
          }
          ${
            cancellations.length
              ? `<div class="gus-exception-alert"><strong>CHANGE AFTER MORNING LIST</strong>${cancellations.map(gusCancellationLine).join("")}<small>Simulated exception text · do not attend the cancelled visit</small></div>`
              : ""
          }
          <div class="gus-bubble">
            <strong id="gus-text-title">Morning Gus · ${escapeHtml(displayDate(testDay, { year: true }))}</strong>
            ${
              ready.length
                ? `<div class="gus-text-jobs">${ready.map((entry) => gusTextLine(entry, entry.job.id === nextJob?.job.id, cancelledIds.has(entry.job.id))).join("")}</div>`
                : `<p>No visits have been released for this day.</p>`
            }
          </div>
          <p class="delivered-note">${testMoment >= morningMoment ? "Morning list fixed at 8:00 a.m." : "Morning list preview for 8:00 a.m."} · no real SMS sent</p>
        </div>
      </section>
      <aside class="panel morning-rules">
        <p class="eyebrow">Kestrel check</p>
        <h2>${onCall.length ? `${onCall.length} on-call · ` : ""}${actionableReady.length} visit${actionableReady.length === 1 ? "" : "s"} ready${cancellations.length ? ` · ${cancellations.length} changed` : ""}</h2>
        <ul class="rule-list">
          <li><span>✓</span>Water coming in, no heat, no power and lockouts go to the same-day on-call list.</li>
          <li><span>✓</span>Only visits with 24 hours’ written notice appear in his text.</li>
          <li><span>✓</span>The list is ordered by visit time.</li>
          <li><span>✓</span>Gus does not enter updates or open an email inbox.</li>
        </ul>
        ${
          held.length
            ? `<div class="held-notice"><strong>${held.length} repair${held.length === 1 ? " is" : "s are"} held back</strong><p>Kofi must record valid written notice before ${held.length === 1 ? "it is" : "they are"} released to Gus.</p></div>`
            : `<div class="ready-notice"><strong>All scheduled visits passed the notice check</strong></div>`
        }
      </aside>
    </div>
  `;
}

function gusTextLine({ job, schedule }, isNext, isCancelled = false) {
  return `
    <div class="gus-text-line ${isNext ? "next" : ""} ${isCancelled ? "cancelled" : ""}">
      <span>${escapeHtml(schedule.time || "09:00")}</span>
      <div>
        <strong>${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)}</strong>
        <p>${escapeHtml(job.what)}</p>
      </div>
      ${isCancelled ? `<em>Cancelled</em>` : isNext ? `<em>Next</em>` : ""}
    </div>
  `;
}

function cancellationAlertsForDay(day) {
  const pattern = /\[VISIT_CANCELLED\|AT=([^|]+)\|DATE=([^|]+)\|TIME=([^|]+)\|AFTER_MORNING=(true|false)(?:\|KIND=([^\]]+))?\]/g;
  return jobsAsOfStatedTime()
    .flatMap((job) =>
      [...String(job.notes || "").matchAll(pattern)].map((match) => ({
        job,
        at: parseDate(match[1]),
        date: match[2],
        time: match[3] === "NONE" ? "" : match[3],
        afterMorning: match[4] === "true",
        kind: match[5] || "cancel",
      })),
    )
    .filter((entry) => entry.afterMorning && entry.date === day && entry.at && entry.at <= statedMoment())
    .sort((a, b) => a.at - b.at);
}

function gusCancellationLine({ job, time, kind }) {
  return `
    <article>
      <strong>${escapeHtml(time || "Visit time not recorded")} · ${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)}</strong>
      <p>${kind === "change" ? "Tenant needs another time." : "Tenant cancelled the visit."} Kofi will rebook it.</p>
    </article>
  `;
}

function gusOnCallLine(job) {
  return `
    <article>
      <span>${escapeHtml(displayDateTime(job.reported))}</span>
      <strong>${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)}</strong>
      <p>${escapeHtml(job.what)}</p>
    </article>
  `;
}

function scheduleNoticeStatus() {
  const notice = parseDate(state.scheduleDraft.notice);
  const visit = parseDate(`${state.scheduleDraft.date}T${state.scheduleDraft.time}`);
  if (!notice || !visit) return { valid: false, title: "Add the notice and visit times", copy: "The visit cannot be released to Gus yet." };
  const hours = (visit - notice) / 3600000;
  if (hours < 24) return { valid: false, title: "Less than 24 hours’ written notice", copy: `${Math.max(0, Math.floor(hours))} hours are recorded. Choose a later visit or an earlier notice time.` };
  return { valid: true, title: "Written-notice check passed", copy: `${Math.floor(hours)} hours between the recorded written notice and visit.` };
}

function messagePreview(job) {
  const visit = parseDate(`${state.scheduleDraft.date}T${state.scheduleDraft.time}`);
  const start = visit
    ? new Intl.DateTimeFormat("en-CA", { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(visit)
    : "the selected time";
  let windowCopy = state.scheduleDraft.window;
  if (/^\d/.test(windowCopy) && visit) {
    const end = new Date(visit);
    end.setHours(end.getHours() + Number(windowCopy[0]));
    windowCopy = `${new Intl.DateTimeFormat("en-CA", { hour: "numeric", minute: "2-digit" }).format(visit)}–${new Intl.DateTimeFormat("en-CA", { hour: "numeric", minute: "2-digit" }).format(end)}`;
  }
  return {
    tenant: `Hi ${job.tenant.split(" ")[0]}, Kestrel has scheduled Gus for ${start}${/^\d/.test(state.scheduleDraft.window) ? ` (${windowCopy})` : `, ${windowCopy.toLowerCase()}`}. Reply CONFIRM, CHANGE or CANCEL.`,
    gus: `Morning Gus. ${state.scheduleDraft.time} · ${job.building}, Unit ${job.unit} · ${job.what}. 24-hour written notice recorded.`,
  };
}

function messageCard(initial, title, subtitle, copy, gus) {
  return `
    <article class="message-card">
      <div class="message-head"><div class="message-avatar ${gus ? "gus" : ""}">${initial}</div><div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(subtitle)}</span></div><span class="simulation">SIMULATED</span></div>
      <div class="message-body">
        <div class="bubble"><p id="${gus ? "gus-preview" : "tenant-preview"}">${escapeHtml(copy)}</p><small>Preview</small></div>
        ${gus ? "" : `<div class="message-actions"><button class="small-button" type="button" data-action="tenant-reply" data-reply="confirm">Confirm</button><button class="small-button" type="button" data-action="tenant-reply" data-reply="change">Need another time</button><button class="small-button" type="button" data-action="tenant-reply" data-reply="cancel">Cancel visit</button></div>`}
      </div>
      ${gus ? `<div class="morning-rule"><span>✓</span><p>Gus receives one morning list. A cancellation after that list is the only immediate exception text.</p></div>` : ""}
    </article>
  `;
}

function renderReplyResult(reply) {
  const job = state.jobs.find((item) => item.id === state.selectedJobId);
  const alerted = gusAlertPreparedAsOf(job);
  const copy =
    reply === "confirm"
      ? ["Tenant confirmed", "Kofi can see “Tenant confirmed” on this repair. Written notice remains a separate check."]
      : alerted
        ? [
            reply === "cancel" ? "Cancellation exception created" : "Change exception created",
            "Kofi will rebook the same job, and Gus’s immediate exception text was prepared because his morning list had already been sent.",
          ]
        : [
            reply === "cancel" ? "Cancellation recorded" : "Kofi must reschedule",
            "The change is on the same job row. It happened before the morning list, so no extra Gus text was needed.",
          ];
  return `<div class="info-note"><span>✓</span><div><strong>${copy[0]}</strong><p>${copy[1]}</p></div></div>`;
}

function gusAlertPreparedAsOf(job) {
  return markerValues(job, "LAST_GUS_ALERT")
    .map(parseDate)
    .some((value) => value && value <= statedMoment());
}

function renderApprovals() {
  const stats = approvalStats();
  return `
    <div class="section-intro">
      <div><p class="eyebrow">Visibility, not automatic approval</p><h2>Owner approvals</h2><p>Repairs over $300 wait for owner approval. Marie makes the difficult call; Kofi records the result on the existing job.</p></div>
      <span class="badge grey">${stats.quoted.length} quoted jobs in current records</span>
    </div>
    <div class="approval-summary">
      <article><span>Awaiting owner response</span><strong>${stats.pending.length}</strong><p>still open in current records</p></article>
      <article><span>Average recorded reply</span><strong>${stats.replyAverage} days</strong><p>for owners who replied</p></article>
      <article><span>Completed quoted cycle</span><strong>${stats.completedMedian} days</strong><p>median report-to-done time</p></article>
    </div>
    <div class="approval-list">
      ${stats.pending.length ? stats.pending.sort((a, b) => (ownerAskedDate(a) || asOfDate()) - (ownerAskedDate(b) || asOfDate())).map(renderApprovalItem).join("") : `<div class="panel panel-pad"><h2>No owner replies are outstanding</h2></div>`}
    </div>
    <div class="info-note" style="margin-top:16px"><span>i</span><p>This screen cannot approve spending, force an owner to reply, or apply private management agreements. Sending real emails is outside this version.</p></div>
  `;
}

function renderApprovalItem(job) {
  const asked = ownerAskedDate(job);
  const wait = asked ? daysBetween(asked, asOfDate()) : "—";
  const record = effectiveRecord(job);
  return `
    <article class="approval-item">
      <div><span class="badge red">${wait} days without a recorded reply</span><h3>${escapeHtml(job.what)}</h3><p>${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)} · ${escapeHtml(job.tenant)}</p></div>
      <div class="approval-facts">
        <div><span>Amount</span><strong>$${escapeHtml(record.quote)}</strong></div>
        <div><span>Landlord</span><strong>${escapeHtml(job.landlord || "Not recorded")}</strong></div>
        <div><span>Asked</span><strong>${asked ? displayDate(asked) : "Not recorded"}</strong></div>
        <div><span>Latest record</span><strong>${escapeHtml(record.landlordOk || "No reply")}</strong></div>
      </div>
      <div class="approval-buttons">
        <button class="small-button" type="button" data-action="owner-brief" data-id="${escapeHtml(job.id)}">Marie’s call brief</button>
        ${state.canEdit ? `<button class="small-button" type="button" data-action="owner-decision" data-id="${escapeHtml(job.id)}">Kofi records result</button>` : ""}
      </div>
    </article>
  `;
}

function renderData() {
  return `
    <div class="section-intro">
      <div><p class="eyebrow">Protected shared records</p><h2>Download a demonstration backup</h2><p>Exporting is safe. Bulk import and reset are disabled in the shared Friday version so one visitor cannot erase another user’s work.</p></div>
      <span class="badge green">${state.jobs.length} rows loaded</span>
    </div>
    <div class="data-layout">
      <section class="panel form-card">
        <header><h2>Current shared demonstration data</h2><p>The download includes the current queue and workflow fields. It does not contact Kestrel or use a paid service.</p></header>
        <div class="backup-card">
          <div class="backup-icon" aria-hidden="true">⇩</div>
          <div><strong>${state.jobs.length} repair records</strong><span>CSV backup prepared from the shared database</span></div>
          <button class="button" type="button" data-action="download-csv">Download CSV</button>
        </div>
      </section>
      <aside class="panel channel-card">
        <p class="eyebrow">Data safety</p><h2>No shared-data reset in the public app</h2>
        <ul class="rule-list">
          <li><span>✓</span>The normal public link is read only.</li>
          <li><span>✓</span>The private Friday link allows the required user tasks.</li>
          <li><span>✓</span>Bulk import and reset are unavailable to visitors.</li>
          <li><span>✓</span>Only simulated demonstration records are stored.</li>
          <li><span>✓</span>CSV export does not change the database.</li>
        </ul>
      </aside>
    </div>
  `;
}

function openModal(content, small = false) {
  const root = document.querySelector("#modal-root");
  state.modalReturnFocus = document.activeElement;
  root.innerHTML = `
    <div class="modal-backdrop" data-action="close-modal">
      <section class="modal ${small ? "small" : ""}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button class="modal-close" type="button" data-action="close-modal" aria-label="Close dialog">×</button>
        ${content}
      </section>
    </div>
  `;
  document.querySelector(".app")?.setAttribute("inert", "");
  document.body.style.overflow = "hidden";
  setTimeout(() => root.querySelector(".modal-close")?.focus(), 20);
}

function closeModal() {
  document.querySelector("#modal-root").innerHTML = "";
  document.querySelector(".app")?.removeAttribute("inert");
  document.body.style.overflow = "";
  state.formDirty = false;
  const returnTarget = state.modalReturnFocus;
  state.modalReturnFocus = null;
  if (returnTarget?.isConnected) returnTarget.focus();
  flushDeferredRender();
}

function openNewRequest() {
  if (!state.canEdit) {
    showToast("Private link required", "Open the private Friday link to add a repair.", "error");
    return;
  }
  openModal(`
    <p class="eyebrow">Office intake · one entry</p>
    <h2 id="modal-title">Add a repair request</h2>
    <p class="modal-subtitle">Use this for phone, voicemail, email or a message passed on by Gus. Priority can be assessed later.</p>
    <form id="office-request-form">
      <div class="form-grid">
        <label class="field">Tenant<input name="tenant" required /></label>
        <label class="field">Source<select name="channel"><option>phone</option><option>voicemail</option><option>email</option><option>text-to-Gus</option><option>web form</option></select></label>
        <label class="field">Building<input name="building" required /></label>
        <label class="field">Unit<input name="unit" required /></label>
        <label class="field">Problem type<select name="type"><optgroup label="Emergency — same-day on-call"><option value="water coming in">water coming in</option><option value="no heat">no heat</option><option value="no power">no power</option><option value="lockout">lockout</option></optgroup><optgroup label="Other repairs"><option value="plumbing" selected>plumbing</option><option value="heat">heat — some heat remains</option><option value="electrical">electrical — some power remains</option><option value="appliance">appliance</option><option value="door/lock">door/lock — not locked out</option><option value="pests">pests</option><option value="other">other</option></optgroup></select></label>
        <label class="field">Priority<select name="priority"><option value="">Needs review</option><option value="normal">Normal</option><option value="emergency">Emergency</option></select></label>
        <label class="field">Pets<select name="pets"><option value="">Not recorded</option><option>No pets reported</option><option>Pet at unit</option></select></label>
        <label class="field">Entry permission<select name="access"><option value="">Not recorded</option><option>Yes, permission recorded</option><option>No, arrange access</option><option>Kofi must confirm</option></select></label>
        <label class="field full">What the tenant said<textarea name="what" required></textarea></label>
      </div>
      <div class="modal-actions"><button class="button-quiet" type="button" data-action="close-modal">Cancel</button><button class="button" type="submit">Check and save once</button></div>
    </form>
  `);
}

function openJob(jobId) {
  const job = state.jobs.find((item) => item.id === String(jobId));
  if (!job) return;
  const stage = stageFor(job);
  const schedule = effectiveSchedule(job);
  const record = effectiveRecord(job);
  const visitStatus = tenantVisitStatus(job);
  openModal(`
    <p class="eyebrow">Repair #${escapeHtml(displayJobId(job.id))}</p>
    <h2 id="modal-title">${escapeHtml(job.tenant)} · ${escapeHtml(job.what)}</h2>
    <p class="modal-subtitle">${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)}</p>
    <div class="job-summary">
      <div><span>Stage</span><strong>${stage.label}</strong></div>
      <div><span>Priority</span><strong>${escapeHtml(record.priority || "Needs review")}</strong></div>
      <div><span>Source</span><strong>${escapeHtml(job.channel || "Not recorded")}</strong></div>
      <div><span>Reported</span><strong>${displayDateTime(job.reported)}</strong></div>
      <div><span>Response deadline</span><strong>${isKestrelEmergency(job) ? "Same day" : escapeHtml(displayBusinessDeadline(job))}</strong></div>
      <div><span>Pets</span><strong>${escapeHtml(job.pets || "Not recorded")}</strong></div>
      <div><span>Entry permission</span><strong>${escapeHtml(job.accessPermission || "Not recorded")}</strong></div>
      <div><span>Next visit</span><strong>${schedule.date ? `${escapeHtml(displayDate(schedule.date))} · ${escapeHtml(schedule.time || "09:00")}` : "Not scheduled"}</strong></div>
      <div><span>Tenant reply</span><strong>${visitStatus ? escapeHtml(visitStatus.label) : "Not recorded"}</strong></div>
      <div><span>Last result</span><strong>${escapeHtml(record.visits || "No visit result recorded")}</strong></div>
    </div>
    <div class="info-note"><span>→</span><p><strong>Next action:</strong> ${escapeHtml(nextActionFor(job))}</p></div>
    ${ownerBlocksWork(job) ? `<div class="held-notice"><strong>Owner approval blocks work over $300</strong><p>Do not plan another visit, order parts or mark this repair complete until approval is recorded.</p></div>` : ""}
    <div class="modal-actions">
      <button class="button-quiet" type="button" data-action="close-modal">Close</button>
      ${state.canEdit && !record.priority ? `<button class="button" type="button" data-action="review-priority" data-id="${escapeHtml(job.id)}">Review priority</button>` : ""}
      ${state.canEdit && record.priority && !ownerBlocksWork(job) ? `<button class="button" type="button" data-action="schedule-job" data-id="${escapeHtml(job.id)}">Plan visit</button>` : ""}
      ${state.canEdit && record.priority && !ownerBlocksWork(job) ? `<button class="button" type="button" data-action="record-visit-result" data-id="${escapeHtml(job.id)}">Record visit result</button>` : ""}
    </div>
  `);
}

function openPriorityReview(jobId) {
  if (!state.canEdit) {
    showToast("Private link required", "Open the private Friday link to review priority.", "error");
    return;
  }
  const job = state.jobs.find((item) => item.id === String(jobId));
  if (!job) return;
  const priority = effectiveRecord(job).priority;
  openModal(`
    <p class="eyebrow">Kofi reviews · request stays visible</p>
    <h2 id="modal-title">Set priority for ${escapeHtml(job.tenant)}</h2>
    <p class="modal-subtitle">${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)} · ${escapeHtml(job.what)}</p>
    <form id="priority-review-form" data-id="${escapeHtml(job.id)}">
      <div class="form-grid">
        <label class="field full">Priority
          <select name="priority" required>
            <option value="">Choose after review</option>
            <option value="normal" ${normalizeText(priority) === "normal" ? "selected" : ""}>Normal</option>
            <option value="emergency" ${normalizeText(priority) === "emergency" ? "selected" : ""}>Emergency</option>
          </select>
        </label>
        <label class="field full">Review note
          <textarea name="note" placeholder="Optional reason or next step"></textarea>
        </label>
      </div>
      <div class="info-note"><span>i</span><p>Until Kofi chooses, the request remains open as “Needs review.” It is never dropped.</p></div>
      <div class="modal-actions"><button class="button-quiet" type="button" data-action="close-modal">Cancel</button><button class="button" type="submit">Save priority</button></div>
    </form>
  `, true);
}

function openVisitResult(jobId) {
  if (!state.canEdit) {
    showToast("Private link required", "Open the private Friday link to record a visit result.", "error");
    return;
  }
  const job = state.jobs.find((item) => item.id === String(jobId));
  if (!job) return;
  const quote = effectiveRecord(job).quote;
  openModal(`
    <p class="eyebrow">Kofi updates the existing repair</p>
    <h2 id="modal-title">Record Gus’s visit result</h2>
    <p class="modal-subtitle">${escapeHtml(job.building)} · Unit ${escapeHtml(job.unit)} · ${escapeHtml(job.what)}</p>
    <form id="visit-result-form" data-id="${escapeHtml(job.id)}">
      <div class="form-grid">
        <label class="field">Result
          <select name="result" required>
            <option value="completed">Repair completed</option>
            <option value="no-access">Could not get in</option>
            <option value="part-needed">Part or quote needed</option>
            <option value="unfinished">Not finished — rebook</option>
          </select>
        </label>
        <label class="field">Date<input name="date" type="date" required value="${escapeHtml(dateOnly(state.testTime))}" /></label>
        <label class="field">Quote amount, if known<input name="quote" type="number" min="0" step="0.01" value="${escapeHtml(quote || "")}" placeholder="Example: 320" /></label>
        <label class="field full">Short result<textarea name="note" required placeholder="Example: Nobody home; left a door note"></textarea></label>
      </div>
      <div class="info-note"><span>i</span><p>This updates the same repair. A failed visit returns to Kofi for rebooking; a completed job receives its done date.</p></div>
      <div class="modal-actions"><button class="button-quiet" type="button" data-action="close-modal">Cancel</button><button class="button" type="submit">Save visit result</button></div>
    </form>
  `);
}

function openDuplicateReview(jobId) {
  const job = state.jobs.find((item) => item.id === String(jobId));
  const group = duplicateGroup(job);
  if (!job || group.length < 2) {
    showToast("No open match remains", "This request is not currently in a duplicate group.");
    return;
  }
  const canonical = [...group]
    .filter((item) => !isDoneAsOf(item))
    .sort((a, b) => String(a.reported).localeCompare(String(b.reported)))[0];
  openModal(`
    <p class="eyebrow">Kofi decides · no automatic merge</p>
    <h2 id="modal-title">${escapeHtml(canonical.tenant)} · possible repeat reports</h2>
    <p class="modal-subtitle">These rows share the tenant, building, unit and problem type. Read the original words before deciding.</p>
    <div class="duplicate-list">
      ${group
        .sort((a, b) => String(a.reported).localeCompare(String(b.reported)))
        .map(
          (item) => `
            <article class="duplicate-row">
              <span>#${escapeHtml(displayJobId(item.id))} · ${displayDate(item.reported)}</span>
              <div><strong>${item.id === canonical.id ? "Keep as the open job" : isDoneAsOf(item) ? "Earlier completed record" : `${escapeHtml(item.channel)} report`}</strong><p>${escapeHtml(item.what)}</p></div>
            </article>
          `,
        )
        .join("")}
    </div>
    <div class="info-note" style="margin-top:14px"><span>i</span><p>Merging keeps every source message in the job history. Nothing is deleted.</p></div>
    <div class="modal-actions">${state.canEdit ? `<button class="button-quiet" type="button" data-action="keep-group-separate" data-id="${escapeHtml(canonical.id)}">Keep separate</button>` : `<button class="button-quiet" type="button" data-action="close-modal">Close</button>`}${state.canEdit ? `<button class="button" type="button" data-action="merge-group" data-id="${escapeHtml(canonical.id)}">Approve merge into #${escapeHtml(displayJobId(canonical.id))}</button>` : ""}</div>
  `);
}

async function keepGroupSeparate(canonicalId) {
  const canonical = state.jobs.find((job) => job.id === String(canonicalId));
  const group = duplicateGroup(canonical);
  if (!canonical || group.length < 2) return;
  const updates = group.map((job) => ({
    ...job,
    duplicateReviewed: true,
    notes: [job.notes, `[DUPLICATE_REVIEWED_AT=${state.testTime}]`, "Kofi reviewed this possible match and kept the repairs separate."]
      .filter(Boolean)
      .join(" | "),
  }));
  await saveWorkspace(updates);
  closeModal();
  renderActiveView();
  if (state.activeView === "requests") renderQueueTable();
  showToast("Repairs kept separate", "Kofi’s decision was saved, so this match will not keep returning.");
}

async function mergeGroup(canonicalId) {
  const canonical = state.jobs.find((job) => job.id === String(canonicalId));
  const group = duplicateGroup(canonical);
  if (!canonical || group.length < 2) return;
  canonical.sourceReports = [...new Set(group.flatMap((job) => job.sourceReports?.length ? job.sourceReports : [job.id]))];
  canonical.duplicateReviewed = true;
  canonical.notes = [canonical.notes, `[MERGED_AT=${state.testTime}]`, `[DUPLICATE_REVIEWED_AT=${state.testTime}]`, ...group.filter((job) => job.id !== canonical.id).map((job) => `${job.reported} ${job.channel}: ${job.what}`)]
    .filter(Boolean)
    .join(" | ");
  group.forEach((job) => {
    if (job.id !== canonical.id && !isDoneAsOf(job)) {
      job.mergedInto = canonical.id;
      job.notes = [job.notes, `[MERGED_AT=${state.testTime}]`].filter(Boolean).join(" | ");
    }
  });
  await saveWorkspace(group);
  closeModal();
  renderActiveView();
  if (state.activeView === "requests") renderQueueTable();
  showToast("Merge approved by Kofi", `${group.length} reports now appear in one job history. Source messages were kept.`);
}

function ownerBrief(jobId) {
  const job = state.jobs.find((item) => item.id === String(jobId));
  if (!job) return;
  const asked = ownerAskedDate(job);
  const quote = effectiveRecord(job).quote;
  openModal(`
    <p class="eyebrow">Marie’s phone brief</p>
    <h2 id="modal-title">${escapeHtml(job.landlord || "Owner")} · $${escapeHtml(quote)}</h2>
    <p class="modal-subtitle">Marie asked for the job, amount, landlord and date requested. She is not required to type notes after the call.</p>
    <div class="job-summary">
      <div><span>Job</span><strong>#${escapeHtml(displayJobId(job.id))} · ${escapeHtml(job.what)}</strong></div>
      <div><span>Tenant</span><strong>${escapeHtml(job.tenant)}</strong></div>
      <div><span>Property</span><strong>${escapeHtml(job.building)}, Unit ${escapeHtml(job.unit)}</strong></div>
      <div><span>Approval asked</span><strong>${asked ? displayDate(asked) : "Not recorded"}</strong></div>
    </div>
    <div class="info-note"><span>i</span><p>After Marie passes on the result, Kofi records it on this existing job. No second list is created.</p></div>
    <div class="modal-actions"><button class="button" type="button" data-action="close-modal">Close brief</button></div>
  `, true);
}

function ownerDecision(jobId) {
  if (!state.canEdit) {
    showToast("Private link required", "Open the private Friday link to record an owner result.", "error");
    return;
  }
  const job = state.jobs.find((item) => item.id === String(jobId));
  if (!job) return;
  openModal(`
    <p class="eyebrow">Kofi records the result</p>
    <h2 id="modal-title">${escapeHtml(job.landlord || "Owner")} · repair #${escapeHtml(displayJobId(job.id))}</h2>
    <p class="modal-subtitle">Update the existing repair once. Marie does not need another form.</p>
    <form id="owner-decision-form" data-id="${escapeHtml(job.id)}">
      <div class="form-grid">
        <label class="field">Decision<select name="decision"><option value="approved">Approved</option><option value="declined">Declined</option><option value="no reply">No reply after call</option></select></label>
        <label class="field">Date<input name="date" type="date" required value="${escapeHtml(dateOnly(state.testTime))}" /></label>
        <label class="field full">Short update<textarea name="note" placeholder="Only what Kofi needs for the next action"></textarea></label>
      </div>
      <div class="modal-actions"><button class="button-quiet" type="button" data-action="close-modal">Cancel</button><button class="button" type="submit">Save on this job</button></div>
    </form>
  `, true);
}

async function addRequest(values, channelOverride = "") {
  const now = toStoredTimestamp(state.testTime || new Date());
  const emergencyReason = kestrelEmergencyReason({ type: values.type, what: values.what });
  const requestedPriority = values.priority || "";
  const priority = emergencyReason ? "emergency" : requestedPriority === "emergency" ? "" : requestedPriority;
  const notes = [
    values.contact ? `Preferred contact: ${values.contact}` : "",
    emergencyReason ? `[RESPONDED_AT=${state.testTime}]` : "",
    emergencyReason ? `Emergency rule matched: ${emergencyReason}. Simulated Gus on-call alert prepared for same-day response.` : "",
    requestedPriority === "emergency" && !emergencyReason
      ? "Emergency was selected, but the report did not match Kestrel's four emergency conditions; priority needs review."
      : "",
  ]
    .filter(Boolean)
    .join(" | ");
  const job = normalizeJob({
    req: "",
    reported: now,
    channel: channelOverride || values.channel || "web form",
    building: values.building,
    unit: values.unit,
    tenant: values.tenant,
    what_they_said: values.what,
    type: values.type || "other",
    tenant_said_urgent: emergencyReason ? "yes" : "",
    priority,
    pets: values.pets || "",
    access_permission: values.access || "",
    notes,
  });
  return createRepair(job);
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

async function saveVisitResult(job, values) {
  const priorRecord = effectiveRecord(job);
  const resultingQuote = values.quote === "" ? Number(priorRecord.quote || 0) : Number(values.quote);
  if (values.result === "completed" && resultingQuote > 300 && !/\bOK\b/i.test(priorRecord.landlordOk)) {
    throw new Error("Owner approval must be recorded before completing work over $300.");
  }
  const updated = { ...job, ...effectiveRecord(job), ...{
    nextVisit: effectiveSchedule(job).date,
    visitTime: effectiveSchedule(job).time,
    noticeSent: effectiveSchedule(job).notice,
  } };
  const resultLabels = {
    completed: "completed",
    "no-access": "could not get in",
    "part-needed": "part or quote needed",
    unfinished: "not finished",
  };
  const visitEntry = `${values.date.slice(5)} ${resultLabels[values.result]}: ${values.note}`;
  const completedAt = values.date === dateOnly(state.testTime) ? state.testTime : `${values.date}T23:59`;
  updated.notes = [
    updated.notes,
    stateHistoryNote(job),
    scheduleHistoryNote(job),
    `[RESPONDED_AT=${state.testTime}]`,
    values.result === "completed" ? `[COMPLETED_AT=${completedAt}]` : "",
  ]
    .filter(Boolean)
    .join(" | ");
  updated.visits = [updated.visits, visitEntry].filter(Boolean).join("; ");
  updated.nextVisit = "";
  updated.visitTime = "";
  updated.noticeSent = "";
  if (values.quote !== "") {
    updated.quote = values.quote;
    if (Number(values.quote) > 300 && !updated.landlordOk) {
      updated.landlordOk = `asked ${values.date.slice(5)}, no reply`;
      updated.notes = [updated.notes, "Simulated owner approval request prepared; no real email was sent."].filter(Boolean).join(" | ");
    }
  }
  if (values.result === "completed") {
    updated.done = values.date;
    updated.tenantStatus = "completed";
  } else {
    updated.done = "";
    updated.tenantStatus = "reschedule";
  }
  await saveWorkspace([updated]);
  return updated;
}

async function scheduleSelectedJob() {
  const job = state.jobs.find((item) => item.id === state.selectedJobId);
  if (!job) return;
  const notice = scheduleNoticeStatus();
  if (!notice.valid) {
    showToast("Schedule not released", "Record at least 24 hours between written notice and the visit.");
    return;
  }
  const prior = effectiveSchedule(job);
  const sameVisit =
    dateOnly(prior.date) === state.scheduleDraft.date &&
    String(prior.time || "") === String(state.scheduleDraft.time || "");
  const keepConfirmation = sameVisit && normalizeText(effectiveRecord(job).tenantStatus) === "confirmed";
  const updated = {
    ...job,
    ...effectiveRecord(job),
    notes: [job.notes, stateHistoryNote(job), scheduleHistoryNote(job), `[RESPONDED_AT=${state.testTime}]`].filter(Boolean).join(" | "),
    nextVisit: state.scheduleDraft.date,
    noticeSent: state.scheduleDraft.notice,
    visitTime: state.scheduleDraft.time,
    tenantStatus: keepConfirmation ? "confirmed" : "pending confirmation",
  };
  await saveWorkspace([updated]);
  renderActiveView();
  showToast(
    "Schedule saved once",
    keepConfirmation
      ? "Tenant confirmation kept for the same visit. Message previews were prepared. No real SMS was sent."
      : "Tenant and Gus message previews were prepared. No real SMS was sent.",
  );
}

async function handleTenantReply(reply) {
  const job = state.jobs.find((item) => item.id === state.selectedJobId);
  if (!job) return;
  const schedule = effectiveSchedule(job);
  const updated = {
    ...job,
    ...effectiveRecord(job),
    nextVisit: schedule.date,
    visitTime: schedule.time,
    noticeSent: schedule.notice,
  };
  state.lastReply = reply;
  if (reply === "confirm") {
    updated.tenantStatus = "confirmed";
    updated.notes = [updated.notes, stateHistoryNote(job)].filter(Boolean).join(" | ");
  } else {
    const visitDay = schedule.date ? dateOnly(schedule.date) : "";
    const morning = visitDay ? parseDate(`${visitDay}T08:00`) : null;
    const morningSchedule = morning ? effectiveSchedule(job, morning) : { date: "" };
    const wasOnMorningList = Boolean(
      morning &&
      morningSchedule.date &&
      dateOnly(morningSchedule.date) === visitDay &&
      validWrittenNotice(job, morning),
    );
    const afterMorning = Boolean(morning && statedMoment() >= morning && wasOnMorningList);
    updated.notes = [
      updated.notes,
      stateHistoryNote(job),
      scheduleHistoryNote(job),
      `[VISIT_CANCELLED|AT=${state.testTime}|DATE=${visitDay || "NONE"}|TIME=${schedule.time || "NONE"}|AFTER_MORNING=${afterMorning ? "true" : "false"}|KIND=${reply}]`,
      afterMorning ? `[LAST_GUS_ALERT=${state.testTime}]` : "",
    ]
      .filter(Boolean)
      .join(" | ");
    updated.tenantStatus = "reschedule";
    updated.nextVisit = "";
    updated.visitTime = "";
    updated.noticeSent = "";
  }
  await saveWorkspace([updated]);
  renderActiveView();
  showToast(
    reply === "confirm" ? "Visit confirmed" : reply === "cancel" ? "Cancellation recorded" : "Change requested",
    reply === "confirm"
      ? "Kofi can see “Tenant confirmed” on the repair queue and repair details."
      : gusAlertPreparedAsOf(updated)
        ? "Kofi will rebook it, and Gus’s post-morning exception alert was prepared."
        : "Kofi will rebook it on the existing repair before the morning list is sent.",
  );
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function downloadCsv() {
  const headers = [
    "req",
    "reported",
    "channel",
    "building",
    "unit",
    "tenant",
    "what_they_said",
    "type",
    "tenant_said_urgent",
    "priority",
    "landlord",
    "quote",
    "landlord_ok",
    "gus_visits",
    "next_visit",
    "notice_sent",
    "done",
    "notes",
    "pets",
    "access_permission",
    "merged_into",
    "source_reports",
    "visit_time",
    "tenant_status",
    "duplicate_reviewed",
  ];
  const lines = [
    headers.join(","),
    ...state.jobs.map((job) =>
      [
        job.id,
        job.reported,
        job.channel,
        job.building,
        job.unit,
        job.tenant,
        job.what,
        job.type,
        job.tenantUrgent,
        job.priority,
        job.landlord,
        job.quote,
        job.landlordOk,
        job.visits,
        job.nextVisit,
        job.noticeSent,
        job.done,
        job.notes,
        job.pets,
        job.accessPermission,
        job.mergedInto,
        (job.sourceReports || []).join("|"),
        job.visitTime,
        job.tenantStatus,
        job.duplicateReviewed ? "true" : "false",
      ]
        .map(csvCell)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "kestrel-repair-workspace.csv";
  link.click();
  URL.revokeObjectURL(url);
  showToast("CSV prepared", "The current shared demo data was downloaded.");
}

function showToast(title, message, type = "success") {
  const region = document.querySelector(".toast-region");
  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "error" : ""}`;
  toast.innerHTML = `<span aria-hidden="true">${type === "error" ? "!" : "✓"}</span><div><strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p></div>`;
  region.appendChild(toast);
  setTimeout(() => toast.remove(), 4800);
}

function setMobileNav(open) {
  const sidebar = document.querySelector(".sidebar");
  const menuButton = document.querySelector(".mobile-menu");
  const backdrop = document.querySelector(".nav-backdrop");
  if (!sidebar || !menuButton) return;
  const mobile = window.matchMedia("(max-width: 980px)").matches;
  const wasOpen = sidebar.classList.contains("open");
  const shouldOpen = mobile && open;
  sidebar.classList.toggle("open", shouldOpen);
  backdrop?.classList.toggle("open", shouldOpen);
  menuButton.setAttribute("aria-expanded", String(shouldOpen));
  menuButton.setAttribute("aria-label", shouldOpen ? "Close navigation" : "Open navigation");
  sidebar.toggleAttribute("aria-hidden", mobile && !shouldOpen);
  sidebar.inert = mobile && !shouldOpen;
  if (shouldOpen) sidebar.querySelector(".nav-button")?.focus();
  else if (wasOpen && mobile) menuButton.focus();
}

function switchView(view) {
  if (!viewTitles[view]) return;
  state.activeView = view;
  state.lastReply = null;
  state.formDirty = false;
  setMobileNav(false);
  renderActiveView();
  if (view === "requests") renderQueueTable();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", async (event) => {
  if (event.target.classList.contains("modal-backdrop")) {
    closeModal();
    return;
  }
  const button = event.target.closest("button");
  if (!button) return;
  const view = button.dataset.view;
  const action = button.dataset.action;
  if (view) {
    switchView(view);
    return;
  }
  if (!action) return;

  if (action === "new-request") openNewRequest();
  if (action === "close-nav") setMobileNav(false);
  if (action === "close-modal") {
    closeModal();
  }
  if (action === "view-job") openJob(button.dataset.id);
  if (action === "review-duplicate") openDuplicateReview(button.dataset.id);
  if (action === "review-priority") openPriorityReview(button.dataset.id);
  if (action === "record-visit-result") openVisitResult(button.dataset.id);
  if (action === "keep-group-separate") {
    try {
      await keepGroupSeparate(button.dataset.id);
    } catch (error) {
      showToast("Could not save the review", error.message || "Check the shared database connection.", "error");
    }
  }
  if (action === "merge-group") {
    try {
      await mergeGroup(button.dataset.id);
    } catch (error) {
      showToast("Could not save the merge", error.message || "Check the shared database connection.", "error");
    }
  }
  if (action === "schedule-job") {
    if (!state.canEdit) {
      showToast("Private link required", "Open the private Friday link to plan a visit.", "error");
      return;
    }
    state.selectedJobId = String(button.dataset.id);
    closeModal();
    switchView("visits");
  }
  if (action === "owner-brief") ownerBrief(button.dataset.id);
  if (action === "owner-decision") ownerDecision(button.dataset.id);
  if (action === "filter-duplicates") {
    state.statusFilter = "duplicate";
    renderActiveView();
    renderQueueTable();
  }
  if (action === "another-tenant-report") {
    state.tenantReceipt = null;
    renderActiveView();
  }
  if (action === "tenant-reply") {
    if (button.dataset.id) state.selectedJobId = String(button.dataset.id);
    try {
      await handleTenantReply(button.dataset.reply);
    } catch (error) {
      showToast("Could not save the tenant reply", error.message || "Check the shared database connection.", "error");
    }
  }
  if (action === "download-csv") downloadCsv();
});

document.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const submitButton = event.submitter;
  if (submitButton?.disabled || state.saving) return;
  if (submitButton) submitButton.disabled = true;
  if (form.id === "office-request-form") {
    try {
      const job = await addRequest(formValues(form));
      const matches = duplicateGroup(job).length - 1;
      state.formDirty = false;
      closeModal();
      switchView("requests");
      showToast(
        isKestrelEmergency(job) ? "Emergency routed to on-call" : "Request entered once",
        isKestrelEmergency(job)
          ? `Same-day Gus alert prepared for ${kestrelEmergencyReason(job)}. No real alert was sent.`
          : matches > 0
            ? `${matches} possible open match${matches === 1 ? "" : "es"} flagged for Kofi.`
            : "It is visible as Needs review until Kofi assesses priority.",
      );
    } catch (error) {
      showToast("Could not save the request", error.message || "Check the shared database connection.", "error");
    }
  }
  if (form.id === "tenant-report-form") {
    try {
      const job = await addRequest(formValues(form), "web form");
      state.tenantReceipt = {
        id: job.id,
        emergency: isKestrelEmergency(job),
        reason: kestrelEmergencyReason(job),
        due: displayBusinessDeadline(job),
      };
      state.formDirty = false;
      renderActiveView();
    } catch (error) {
      showToast("Could not send the request", error.message || "Check the shared database connection.", "error");
    }
  }
  if (form.id === "schedule-form") {
    try {
      await scheduleSelectedJob();
      state.formDirty = false;
    } catch (error) {
      showToast("Could not save the schedule", error.message || "Check the shared database connection.", "error");
    }
  }
  if (form.id === "priority-review-form") {
    const job = state.jobs.find((item) => item.id === form.dataset.id);
    if (!job) return;
    const values = formValues(form);
    const emergencyReason = kestrelEmergencyReason(job);
    if (values.priority === "emergency" && !emergencyReason) {
      showToast("Not a Kestrel emergency", "Only water coming in, no heat, no power or a lockout can be marked Emergency.", "error");
      if (submitButton?.isConnected) submitButton.disabled = false;
      return;
    }
    const updatedJob = {
      ...job,
      ...effectiveRecord(job),
      priority: emergencyReason ? "emergency" : values.priority,
      notes: values.note
        ? [job.notes, stateHistoryNote(job), `[RESPONDED_AT=${state.testTime}]`, `Priority reviewed: ${emergencyReason ? "emergency" : values.priority}. ${values.note}`].filter(Boolean).join(" | ")
        : [job.notes, stateHistoryNote(job), `[RESPONDED_AT=${state.testTime}]`].filter(Boolean).join(" | "),
    };
    try {
      await saveWorkspace([updatedJob]);
      state.formDirty = false;
      closeModal();
      renderActiveView();
      if (state.activeView === "requests") renderQueueTable();
      showToast("Priority saved", `Repair #${displayJobId(job.id)} remains visible as ${emergencyReason ? "emergency" : values.priority}.`);
    } catch (error) {
      showToast("Could not save priority", error.message || "Check the shared database connection.", "error");
    }
  }
  if (form.id === "visit-result-form") {
    const job = state.jobs.find((item) => item.id === form.dataset.id);
    if (!job) return;
    const values = formValues(form);
    try {
      await saveVisitResult(job, values);
      state.formDirty = false;
      closeModal();
      renderActiveView();
      if (state.activeView === "requests") renderQueueTable();
      showToast(
        values.result === "completed" ? "Repair marked complete" : "Visit result saved",
        values.result === "completed"
          ? `Done date ${displayDate(values.date)} was saved on the existing repair.`
          : "The repair remains open for Kofi’s next action.",
      );
    } catch (error) {
      showToast("Could not save the visit result", error.message || "Check the shared database connection.", "error");
    }
  }
  if (form.id === "owner-decision-form") {
    const job = state.jobs.find((item) => item.id === form.dataset.id);
    if (!job) return;
    const values = formValues(form);
    const updatedJob = { ...job, ...effectiveRecord(job) };
    const date = displayDate(values.date);
    const asked = ownerAskedDate(job);
    const askedCopy = asked ? `asked ${String(asked.getMonth() + 1).padStart(2, "0")}-${String(asked.getDate()).padStart(2, "0")}` : "approval";
    updatedJob.landlordOk =
      values.decision === "approved"
        ? `${askedCopy}, OK ${values.date.slice(5)}`
        : values.decision === "declined"
          ? `${askedCopy}, declined ${values.date.slice(5)}`
          : `${askedCopy}, no reply after Marie call ${values.date.slice(5)}`;
    updatedJob.notes = [job.notes, stateHistoryNote(job), values.note ? `${date}: ${values.note}` : ""].filter(Boolean).join(" | ");
    try {
      await saveWorkspace([updatedJob]);
      state.formDirty = false;
      closeModal();
      renderActiveView();
      showToast("Owner result saved on the job", "No second list or Marie data-entry task was created.");
    } catch (error) {
      showToast("Could not save the owner result", error.message || "Check the shared database connection.", "error");
    }
  }
  if (submitButton?.isConnected) submitButton.disabled = false;
});

document.addEventListener("input", (event) => {
  if (event.target.closest("form") && event.target.id !== "queue-search") state.formDirty = true;
  if (event.target.id === "queue-search") {
    state.search = event.target.value;
    renderQueueTable();
  }
  if (["visit-date", "visit-time", "visit-window", "notice-time"].includes(event.target.id)) {
    if (event.target.id === "visit-date") state.scheduleDraft.date = event.target.value;
    if (event.target.id === "visit-time") state.scheduleDraft.time = event.target.value;
    if (event.target.id === "visit-window") state.scheduleDraft.window = event.target.value;
    if (event.target.id === "notice-time") state.scheduleDraft.notice = event.target.value;
    const job = state.jobs.find((item) => item.id === state.selectedJobId);
    const noticeBox = document.querySelector("#notice-check");
    const tenantPreview = document.querySelector("#tenant-preview");
    const gusPreview = document.querySelector("#gus-preview");
    if (noticeBox) {
      const notice = scheduleNoticeStatus();
      noticeBox.classList.toggle("valid", notice.valid);
      noticeBox.innerHTML = `<span aria-hidden="true">${notice.valid ? "✓" : "!"}</span><div><strong>${escapeHtml(notice.title)}</strong><p>${escapeHtml(notice.copy)}</p></div>`;
    }
    if (job && tenantPreview && gusPreview) {
      const preview = messagePreview(job);
      tenantPreview.textContent = preview.tenant;
      gusPreview.textContent = preview.gus;
    }
  }
});

document.addEventListener("change", (event) => {
  if (event.target.closest("form")) state.formDirty = true;
  if (event.target.id === "test-time") {
    const testMoment = parseDate(event.target.value);
    if (!testMoment) return;
    const visit = addHours(testMoment, 25);
    state.testTime = datetimeLocalValue(testMoment);
    const scenarioUrl = new URL(window.location.href);
    scenarioUrl.searchParams.set("at", state.testTime);
    window.history.replaceState({}, "", scenarioUrl);
    state.scheduleDraft = {
      ...state.scheduleDraft,
      date: dateInputValue(visit),
      time: timeInputValue(visit),
      notice: datetimeLocalValue(testMoment),
    };
    state.lastReply = null;
    renderActiveView();
    if (state.activeView === "requests") renderQueueTable();
  }
  if (event.target.id === "queue-filter") {
    state.statusFilter = event.target.value;
    renderQueueTable();
  }
  if (event.target.id === "schedule-job-select") {
    state.selectedJobId = event.target.value;
    state.lastReply = null;
    renderActiveView();
  }
});

document.addEventListener("keydown", (event) => {
  const modal = document.querySelector("#modal-root .modal");
  if (event.key === "Escape" && modal) {
    closeModal();
    return;
  }
  if (event.key === "Tab" && modal) {
    const focusable = [...modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

document.addEventListener("DOMContentLoaded", async () => {
  state.canEdit = await checkDemoAccess();
  renderShell();
  document.querySelector(".mobile-menu").addEventListener("click", () => {
    const open = document.querySelector(".mobile-menu").getAttribute("aria-expanded") !== "true";
    setMobileNav(open);
  });
  window.addEventListener("resize", () => setMobileNav(false));
  setMobileNav(false);
  try {
    await loadDatabaseData();
  } catch (error) {
    state.jobs = await readSuppliedJobs();
    state.databaseReady = false;
    state.sourceLabel = "Shared database unavailable · changes will not save";
    showToast("Shared database unavailable", error.message || "The app is showing read-only demonstration data.", "error");
  }
  renderActiveView();
  if (state.activeView === "requests") renderQueueTable();
  subscribeToDatabase();
});
