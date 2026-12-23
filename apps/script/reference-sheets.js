/**
 * Apps Script-compatible reference-sheet adapter boundary.
 *
 * This file is intentionally API-free. It validates and plans a deterministic
 * export before any future Drive or Sheets service call is added.
 */
const REFERENCE_SHEET_SCHEMA_VERSION = 1;
const REFERENCE_SHEET_MIME_TYPE = 'application/vnd.google-apps.spreadsheet';
const REFERENCE_SHEET_TAB_SPECS = Object.freeze({
  Careers: { key: 'careerId', generated: false },
  Activities: { key: 'activityId', generated: false },
  ShipGroups: { key: 'groupId', generated: true },
  Ships: { key: 'typeId', generated: true },
  ShipBonuses: { key: 'bonusId', generated: true },
  ShipRequirements: { key: 'requirementId', generated: true },
  ShipActivities: { key: 'shipActivityId', generated: false },
  BonusTaxonomy: { key: 'bonusId', generated: false },
  Modules: { key: 'typeId', generated: true },
  Fittings: { key: 'fitId', generated: false },
  FittingModules: { key: 'fitModuleId', generated: false },
  Skills: { key: 'skillId', generated: true },
  SkillPrerequisites: { key: 'prerequisiteId', generated: true },
  Sources: { key: 'sourceId', generated: false },
  SyncHistory: { key: 'syncId', generated: true },
  Configuration: { key: 'settingId', generated: false },
});
const REFERENCE_SHEET_PRIVATE_FIELD_PATTERN = /(?:access|refresh)?token|clientsecret|password|authorization|jwt|privatekey/i;

function referenceSheetIsRecord_(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function referenceSheetCanonicalValue_(value) {
  if (Array.isArray(value)) return value.map(referenceSheetCanonicalValue_);
  if (!referenceSheetIsRecord_(value)) return value;
  const result = {};
  Object.keys(value).sort().forEach((key) => { result[key] = referenceSheetCanonicalValue_(value[key]); });
  return result;
}

function referenceSheetValidateRows_(tabName, rows) {
  const spec = REFERENCE_SHEET_TAB_SPECS[tabName];
  const errors = [];
  if (!spec) return { valid: false, errors: [`Unknown reference tab: ${tabName}`] };
  if (!Array.isArray(rows)) return { valid: false, errors: ['Rows must be an array'] };
  const seen = {};
  rows.forEach((row, index) => {
    const prefix = `${tabName} row ${index + 1}`;
    if (!referenceSheetIsRecord_(row)) {
      errors.push(`${prefix} must be an object`);
      return;
    }
    Object.keys(row).forEach((field) => {
      if (REFERENCE_SHEET_PRIVATE_FIELD_PATTERN.test(field)) errors.push(`${prefix} contains a prohibited private field: ${field}`);
    });
    const key = row[spec.key];
    if (typeof key !== 'string' && typeof key !== 'number') errors.push(`${prefix} is missing stable key ${spec.key}`);
    else if (String(key).trim() === '') errors.push(`${prefix} has an empty stable key ${spec.key}`);
    else if (seen[String(key)]) errors.push(`${prefix} duplicates stable key ${spec.key}=${key}`);
    else seen[String(key)] = true;
    if (row.sourceUrl !== undefined && (typeof row.sourceUrl !== 'string' || !/^https?:\/\/[^\s]+$/i.test(row.sourceUrl))) {
      errors.push(`${prefix} sourceUrl must use http or https`);
    }
  });
  return { valid: errors.length === 0, errors };
}

function referenceSheetRevision_(tabName, rows) {
  const validation = referenceSheetValidateRows_(tabName, rows);
  if (!validation.valid) throw new Error(validation.errors.join('; '));
  const spec = REFERENCE_SHEET_TAB_SPECS[tabName];
  const canonicalRows = rows.map(referenceSheetCanonicalValue_).sort((left, right) => {
    const leftKey = String(left[spec.key]);
    const rightKey = String(right[spec.key]);
    return leftKey < rightKey ? -1 : leftKey > rightKey ? 1 : 0;
  });
  return JSON.stringify({ schemaVersion: REFERENCE_SHEET_SCHEMA_VERSION, tabName, rows: canonicalRows });
}

/**
 * Build a write plan from desired rows and previously stored revisions.
 * `currentRevisions` is metadata, not Sheet content; unchanged tabs are
 * skipped so repeated exports do not duplicate or rewrite data unnecessarily.
 */
function buildReferenceSheetWritePlan_(desiredRowsByTab, currentRevisions) {
  const desired = desiredRowsByTab || {};
  const current = currentRevisions || {};
  const tabNames = Object.keys(desired).sort();
  const changedTabs = [];
  const skippedTabs = [];
  const tabs = {};
  tabNames.forEach((tabName) => {
    const revision = referenceSheetRevision_(tabName, desired[tabName]);
    const spec = REFERENCE_SHEET_TAB_SPECS[tabName];
    const plan = { revision, generated: spec.generated, rows: desired[tabName] };
    tabs[tabName] = plan;
    if (current[tabName] === revision) skippedTabs.push(tabName);
    else changedTabs.push(tabName);
  });
  return { schemaVersion: REFERENCE_SHEET_SCHEMA_VERSION, changedTabs, skippedTabs, tabs };
}

function referenceSheetCellValue_(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  return JSON.stringify(referenceSheetCanonicalValue_(value));
}

/**
 * Turn validated objects into a stable header row plus Sheets-compatible
 * values. The stable key is first; remaining public fields are alphabetical.
 */
function referenceSheetTable_(tabName, rows) {
  const validation = referenceSheetValidateRows_(tabName, rows);
  if (!validation.valid) throw new Error(validation.errors.join('; '));
  const spec = REFERENCE_SHEET_TAB_SPECS[tabName];
  const fields = {};
  rows.forEach((row) => Object.keys(row).forEach((field) => { fields[field] = true; }));
  const headers = [spec.key].concat(Object.keys(fields).filter((field) => field !== spec.key).sort());
  const values = [headers];
  rows.slice().sort((left, right) => String(left[spec.key]).localeCompare(String(right[spec.key]))).forEach((row) => {
    values.push(headers.map((header) => referenceSheetCellValue_(row[header])));
  });
  return { headers, values };
}

function referenceSheetPrivateFolder_(services, folderId) {
  if (!folderId) throw new Error('Reference sheet folder ID is required');
  if (!services?.drive?.getFolderById || !services.drive.Access?.PRIVATE) throw new Error('Drive private-folder verification is unavailable');
  const folder = services.drive.getFolderById(folderId);
  if (!folder || typeof folder.getSharingAccess !== 'function' || folder.getSharingAccess() !== services.drive.Access.PRIVATE) {
    throw new Error('Reference sheet folder must have private sharing access');
  }
  return folder;
}

function referenceSheetTarget_(services, folder, name) {
  if (!services?.drive?.getFileById || !services?.spreadsheetApp?.openById || !services.spreadsheetApp.create) {
    throw new Error('Drive and Sheets services are required');
  }
  const files = folder.getFilesByName(name);
  let file = null;
  if (files.hasNext()) {
    file = files.next();
    if (files.hasNext()) throw new Error(`Multiple reference spreadsheets named ${name}`);
    if (file.getMimeType() !== REFERENCE_SHEET_MIME_TYPE) throw new Error(`Reference file ${name} is not a Google Sheet`);
    return { spreadsheet: services.spreadsheetApp.openById(file.getId()), created: false };
  }
  const spreadsheet = services.spreadsheetApp.create(name, 1, 1);
  const createdFile = services.drive.getFileById(spreadsheet.getId());
  createdFile.moveTo(folder);
  return { spreadsheet, created: true };
}

/**
 * Apply a validated plan through injected Drive/Sheets services. Dependency
 * injection keeps local tests offline and prevents this module from touching a
 * real owner Drive folder until a caller explicitly supplies the services.
 */
function writeReferenceSheetExport_(desiredRowsByTab, currentRevisions, services, options) {
  const plan = buildReferenceSheetWritePlan_(desiredRowsByTab, currentRevisions);
  const folder = referenceSheetPrivateFolder_(services, options?.folderId);
  const target = referenceSheetTarget_(services, folder, options?.spreadsheetName || 'EVE Career Manager Reference Data');
  const writtenTabs = [];
  const errors = [];
  plan.changedTabs.forEach((tabName) => {
    try {
      const sheet = target.spreadsheet.getSheetByName(tabName) || target.spreadsheet.insertSheet(tabName);
      const table = referenceSheetTable_(tabName, plan.tabs[tabName].rows);
      sheet.clearContents();
      sheet.getRange(1, 1, table.values.length, table.headers.length).setValues(table.values);
      writtenTabs.push(tabName);
    } catch (error) {
      errors.push({ tabName, message: String(error?.message || error) });
    }
  });
  return {
    schemaVersion: plan.schemaVersion,
    spreadsheetId: target.spreadsheet.getId(),
    spreadsheetUrl: target.spreadsheet.getUrl(),
    created: target.created,
    changedTabs: plan.changedTabs,
    skippedTabs: plan.skippedTabs,
    writtenTabs,
    errors,
    revisions: Object.keys(plan.tabs).reduce((result, tabName) => {
      result[tabName] = plan.tabs[tabName].revision;
      return result;
    }, {}),
  };
}
