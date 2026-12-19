export const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const RELATIONSHIP_OPTIONS = [
  "Father",
  "Mother",
  "Brother",
  "Sister",
  "Spouse",
  "Son",
  "Daughter",
  "Cousin",
  "Relative",
  "Friend",
];

export const USER_STATUS_OPTIONS = [
  "active",
  "on-leave",
  "suspended",
  "in-active",
];

export const STAFF_TYPE_OPTIONS = [
  "Permanent",
  "Contract",
  "Contract Staff",
  "Volunteer",
];

export const BLOOD_GROUP_OPTIONS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

export const GENOTYPE_OPTIONS = ["AA", "AS", "AC", "SS", "SC"];

export function normalizeEmail(email) {
  return String(email || "")
    .trim()
    .toLowerCase()
    .replace(/ /g, "");
}

export function isContractValid(startDate, endDate) {
  if (!startDate || !endDate) return false;
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return false;
  }
  end.setHours(23, 59, 59, 999);
  return now >= start && now <= end;
}

/**
 * Compute timeline progress (0..100%) and remaining/elapsed days for a contract term.
 */
export function getContractProgress(startDate, endDate) {
  if (!startDate || !endDate) {
    return { percent: 0, daysRemaining: 0, totalDays: 0, statusLabel: "Unknown" };
  }
  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { percent: 0, daysRemaining: 0, totalDays: 0, statusLabel: "Invalid dates" };
  }
  end.setHours(23, 59, 59, 999);

  const totalMs = Math.max(1, end.getTime() - start.getTime());
  const elapsedMs = now.getTime() - start.getTime();
  const percent = Math.min(100, Math.max(0, Math.round((elapsedMs / totalMs) * 100)));
  const totalDays = Math.max(1, Math.ceil(totalMs / (1000 * 60 * 60 * 24)));
  const remainingMs = end.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));

  if (now < start) {
    const daysToStart = Math.ceil((start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return {
      percent: 0,
      daysRemaining: totalDays,
      totalDays,
      statusLabel: `Starts in ${daysToStart} day${daysToStart === 1 ? "" : "s"}`,
    };
  }

  if (now > end) {
    return {
      percent: 100,
      daysRemaining: 0,
      totalDays,
      statusLabel: "Term completed",
    };
  }

  return {
    percent,
    daysRemaining,
    totalDays,
    statusLabel: `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} remaining`,
  };
}

export function getAgeFromDob(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const diff = Date.now() - birth.getTime();
  const age = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
  return age >= 0 && age < 130 ? age : null;
}

export function formatDateShort(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatCurrency(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return "$0.00";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(num);
}

/**
 * Compute Monday-Sunday bounds + ISO-like week number without mutating dates unexpectedly.
 */
export function computeWeekBounds(dateInput) {
  const base = dateInput ? new Date(dateInput) : new Date();
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : new Date(base);
  const dayOfWeek = safeBase.getDay() === 0 ? 7 : safeBase.getDay();

  const monday = new Date(safeBase);
  monday.setDate(safeBase.getDate() - dayOfWeek + 1);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const firstJan = new Date(monday.getFullYear(), 0, 1);
  const dayNr = Math.ceil((monday - firstJan) / (24 * 60 * 60 * 1000));
  const week = Math.max(1, Math.ceil((dayNr + firstJan.getDay()) / 7));

  return {
    first: monday.toISOString().split("T")[0],
    last: sunday.toISOString().split("T")[0],
    week: String(week),
  };
}

/**
 * Check if a nested contact object (NextOfKin / EmergencyContact) is populated.
 * Backend schema requires all 4 fields if the sub-document is provided.
 */
export function isContactComplete(contact) {
  if (!contact) return false;
  return Boolean(
    contact.name?.trim() &&
      contact.phone?.trim() &&
      contact.address?.trim() &&
      contact.relationship?.trim(),
  );
}

export function hasAnyContactField(contact) {
  if (!contact) return false;
  return Boolean(
    contact.name?.trim() ||
      contact.phone?.trim() ||
      contact.address?.trim() ||
      contact.relationship?.trim(),
  );
}

/**
 * Strip immutable/server-managed fields and empty password before PATCH /api/user/update_user/:id
 */
export function sanitizeUserUpdatePayload(userObj) {
  const payload = { ...userObj };
  delete payload._id;
  delete payload.__v;
  delete payload.date_created;

  if (!payload.password || !String(payload.password).trim()) {
    delete payload.password;
  }

  if (payload.email) {
    payload.email = normalizeEmail(payload.email);
  }

  if (!hasAnyContactField(payload.NextOfKin)) {
    delete payload.NextOfKin;
  }
  if (!hasAnyContactField(payload.EmergencyContact)) {
    delete payload.EmergencyContact;
  }

  return payload;
}

export function getStatusBadgeVariant(status) {
  if (status === "active") return "aurelia-badge--valid";
  if (status === "on-leave" || status === "suspended")
    return "aurelia-badge--warning";
  return "aurelia-badge--alert";
}
